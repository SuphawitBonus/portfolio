// Builds components/lives/data.json, the totals behind "One dot, one life".
//   node scripts/build-lives.mjs <bangkok-road-deaths.csv> <river.json>
//
// The CSV is NeXT-Traffic/analysis/data/bangkok-road-deaths.csv (Department of Disease Control, data.go.th).
// The river is the Overpass result for way["waterway"="river"]["name:en"="Chao Phraya River"] (© OpenStreetMap contributors).
//
// Only totals leave this script. Years, vehicles and places are counted separately, so no two facts about one
// person can be joined, and a place is an area about 1 km across holding at least MIN deaths. A death too far from
// any such area is counted in `sparse` instead of being drawn somewhere it did not happen.
import { readFileSync, writeFileSync } from "node:fs";

const CELL = 1; // km between the centres of neighbouring areas
const REACH = 2; // km an area with too few deaths may be moved to join another
const MIN = 3; // same rule as the live map: never show an area with fewer deaths than this
const [csv, riverFile] = process.argv.slice(2);

const [head, ...lines] = readFileSync(csv, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/);
const cols = head.split(",");
const rows = lines.map((l) => {
  const v = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((s) => s.replace(/,$/, "").replace(/^"|"$/g, ""));
  return Object.fromEntries(cols.map((c, i) => [c, v[i] ?? ""]));
});

const km = (lat, lng) => [(lng - 100.2) * 108.14, (14 - lat) * 110.62];
const count = (keys) => keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map());

const years = [...count(rows.map((r) => Number(r.year_th)))].sort((a, b) => a[0] - b[0]);
const KIND = { รถจักรยานยนต์: 0, รถยนต์: 1, คนเดินเท้า: 2, ไม่ระบุพาหนะ: 4 }; // 3 is every other vehicle
const kinds = [0, 0, 0, 0, 0];
for (const r of rows) kinds[KIND[r.vehicle] ?? 3]++;

// the same cleaning as the notebook and the live map: swapped columns are put right, points outside the frame are dropped
const places = rows.flatMap((r) => {
  if (!r.lat.trim() || !r.lng.trim()) return [];
  let lat = Number(r.lat), lng = Number(r.lng);
  if (lat > 90 && lng < 90) [lat, lng] = [lng, lat];
  return lat >= 13.4 && lat <= 14 && lng >= 100.2 && lng <= 100.95 ? [km(lat, lng)] : [];
});

// hexagon grid, then areas with too few deaths join the nearest area that has enough
const H = (CELL * Math.sqrt(3)) / 2;
const centre = (key) => {
  const [c, r] = key.split(",").map(Number);
  return [(c + (r & 1) / 2) * CELL, r * H];
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cellOf = (p) => {
  let best = "", d = Infinity;
  const r0 = Math.round(p[1] / H);
  for (let r = r0 - 1; r <= r0 + 1; r++) {
    const c = Math.round(p[0] / CELL - (r & 1) / 2), k = `${c},${r}`, e = dist(p, centre(k));
    if (e < d) [best, d] = [k, e];
  }
  return best;
};
const raw = count(places.map(cellOf));
const enough = [...raw].filter(([, n]) => n >= MIN).map(([k]) => k);
const cells = new Map(enough.map((k) => [k, raw.get(k)]));
let moved = 0, sparse = 0;
for (const [k, n] of raw) {
  if (n >= MIN) continue;
  const to = enough.reduce((a, b) => (dist(centre(k), centre(b)) < dist(centre(k), centre(a)) ? b : a));
  if (dist(centre(k), centre(to)) > REACH) sparse += n;
  else {
    cells.set(to, cells.get(to) + n);
    moved += n;
  }
}

// the river: ways joined where they touch, then thinned to the bends that show at this size
const ways = JSON.parse(readFileSync(riverFile, "utf8")).elements.map((e) => e.geometry.map((g) => km(g.lat, g.lon)));
const chains = [];
while (ways.length) {
  let line = ways.pop();
  for (let i = 0; i < ways.length; i++) {
    const w = ways[i], near = (a, b) => dist(a, b) < 0.02;
    if (near(line.at(-1), w[0])) line = [...line, ...w.slice(1)];
    else if (near(line.at(-1), w.at(-1))) line = [...line, ...w.toReversed().slice(1)];
    else if (near(line[0], w.at(-1))) line = [...w, ...line.slice(1)];
    else if (near(line[0], w[0])) line = [...w.toReversed(), ...line.slice(1)];
    else continue;
    ways.splice(i, 1);
    i = -1;
  }
  chains.push(line);
}
const thin = (l) => {
  if (l.length < 3) return l;
  const [a, b] = [l[0], l.at(-1)], len = dist(a, b) || 1e-9;
  let at = 0, far = 0;
  l.forEach((p, i) => {
    const d = dist(a, b) < 0.01 ? dist(a, p) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len;
    if (d > far) [at, far] = [i, d];
  });
  return far < 0.06 ? [a, b] : [...thin(l.slice(0, at + 1)).slice(0, -1), ...thin(l.slice(at))];
};
const length = (l) => l.slice(1).reduce((s, p, i) => s + dist(l[i], p), 0);
const river = chains.filter((l) => length(l) > 2).map((l) => thin(l).flatMap((p) => p.map((v) => Math.round(v * 100) / 100)));

const data = {
  years: years.map(([, n]) => n),
  kinds,
  cell: CELL,
  sparse,
  // x, y (km from the north-west corner), deaths
  areas: [...cells].flatMap(([k, n]) => [...centre(k).map((v) => Math.round(v * 100) / 100), n]),
  river,
};
writeFileSync(new URL("../components/lives/data.json", import.meta.url), JSON.stringify(data));

const sum = (a) => a.reduce((x, y) => x + y, 0);
console.log({ rows: rows.length, years: sum(data.years), kinds, located: places.length, drawn: sum([...cells.values()]), sparse, moved, areas: cells.size, smallest: Math.min(...cells.values()) });
