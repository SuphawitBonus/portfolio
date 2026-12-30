// Draws 12,146 dots, one for each death in the data, and moves them between four arrangements.
// Plain WebGL: one buffer of points. While nothing moves, nothing is drawn.
import data from "./data.json";

export type Label = { x: number; y: number; text: string; note?: string; align?: "left" | "up"; faint?: boolean };
/** What goes on top of the dots, in CSS pixels of the canvas. */
export type Overlay = { labels: Label[]; river?: string };
export type Words = {
  years: string[];
  /** Same order as `kinds` in data.json: motorcycle, car, on foot, other, not recorded. */
  kinds: string[];
  incomplete: string;
  apart: string;
  /** Same order as PLACES. */
  places: string[];
  number: (n: number) => string;
};
export type Dots = { show(i: number): void; run(v: boolean): void; dispose(): void };

const N = data.years.reduce((a, b) => a + b, 0);
/** The last two years are still being filled in by the source. */
const COMPLETE = data.years.length - 2;
const DRAWN = data.areas.reduce((s, v, i) => (i % 3 === 2 ? s + v : s), 0);

/** Names on the map, to read it by: x and y in km like the areas. */
const PLACES = [[100.607, 13.913], [100.86, 13.862], [100.497, 13.754], [100.78, 13.724], [100.43, 13.625]].map(([lng, lat]) => [(lng - 100.2) * 108.14, (14 - lat) * 110.62]);

const MOVE = 1.5, LATE = 0.55; // seconds a dot travels, and how long the last one waits before leaving
const STEP = 4; // x, y, tone (0 white – 1 blue), alpha

type Area = { x: number; y: number; w: number; h: number };
type Plan = { to: Float32Array; size: number; overlay: Overlay };

/** Seeded random numbers, so everyone sees the same picture. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Which dot takes which place: a different shuffle each time, because the totals do not say who is who. */
function shuffled(seed: number) {
  const rand = rng(seed), a = Uint16Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const ORDER = [1, 2, 3, 4].map(shuffled);

function plan(scene: number, stage: Area, area: Area, text: Area, words: Words): Plan {
  const to = new Float32Array(N * STEP), order = ORDER[scene];
  let n = 0;
  const put = (x: number, y: number, tone: number, alpha: number) => to.set([x, y, tone, alpha], order[n++] * STEP);
  const labels: Label[] = [];

  if (scene === 0) {
    // everyone, spread evenly over the whole stage except behind the text, so that nobody is hidden
    const rand = rng(7), shake = 0.8 * Math.sqrt((stage.w * stage.h) / N), edge = 14;
    for (let i = 0; n < N; i++) {
      const x = stage.x + ((0.5 + i * 0.7548776662) % 1) * stage.w + (rand() - 0.5) * shake, y = stage.y + ((0.5 + i * 0.5698402909) % 1) * stage.h + (rand() - 0.5) * shake;
      if (x > text.x - edge && x < text.x + text.w + edge && y > text.y - edge && y < text.y + text.h + edge) continue;
      put(x, y, rand() * 0.6, 0.3 + 0.65 * rand() ** 2);
    }
    return { to, size: 2, overlay: { labels } };
  }

  if (scene === 1) {
    // one column for each year
    const pitch = area.w / data.years.length, foot = 22, head = 20, tall = area.h - foot - head, most = Math.max(...data.years);
    let gap = 1.6;
    while (Math.ceil(most / Math.floor((pitch * 0.82) / (gap + 0.05))) * (gap + 0.05) <= tall) gap += 0.05;
    const across = Math.floor((pitch * 0.82) / gap), base = area.y + area.h - foot, wide = pitch >= 34;
    data.years.forEach((count, y) => {
      const mid = area.x + (y + 0.5) * pitch, done = y < COMPLETE;
      for (let i = 0; i < count; i++) put(mid + ((i % across) - (across - 1) / 2) * gap, base - (Math.floor(i / across) + 0.5) * gap, 0.35, done ? 0.95 : 0.38);
      if (wide || y % 5 === 0) labels.push({ x: mid, y: base + 12, text: words.years[y], faint: true });
      if (wide) labels.push({ x: mid, y: base - Math.ceil(count / across) * gap - 10, text: words.number(count) });
    });
    // on narrow screens the note stands upright over the last column, the only place it fits
    const top = (y: number) => base - Math.ceil(data.years[y] / across) * gap;
    labels.push(wide ? { x: area.x + (COMPLETE + 1) * pitch, y: top(COMPLETE) - 28, text: words.incomplete, faint: true } : { x: area.x + (COMPLETE + 1.5) * pitch, y: top(COMPLETE + 1) - 6, text: words.incomplete, faint: true, align: "up" });
    return { to, size: gap * 0.74, overlay: { labels } };
  }

  if (scene === 2) {
    // one disc for each kind of vehicle; every dot has the same room, so the discs can be compared by size
    const narrow = area.w < 560, [bike, car, foot, other, none] = data.kinds;
    const radius = (k: number, gap: number) => gap * Math.sqrt(k / Math.PI);
    const disc = (count: number, x: number, y: number, gap: number, tone: number, alpha: number) => {
      const c = gap / Math.sqrt(Math.PI);
      for (let i = 0; i < count; i++) {
        const r = c * Math.sqrt(i + 0.5), a = i * 2.399963;
        put(x + r * Math.cos(a), y + r * Math.sin(a), tone, alpha);
      }
    };
    const aside = narrow ? 0 : 150, below = narrow ? 118 : 48;
    const big = radius(bike, 1) + radius(none, 1);
    const gap = Math.min((area.w - aside - (narrow ? 12 : 40)) / (2 * big), (area.h - below) / (2 * radius(none, 1)), 4.4);
    const R = radius(none, gap), r = radius(bike, gap), wide = 2 * (R + r) + aside + (narrow ? 12 : 40);
    const x0 = area.x + (area.w - wide) / 2, cy = area.y + (area.h - below) / 2;
    const note = (k: number) => words.number(data.kinds[k]);
    disc(bike, x0 + r, cy, gap, 1, 1);
    labels.push({ x: x0 + r, y: cy + R + 18, text: words.kinds[0], note: note(0) });
    [car, foot, other].forEach((count, i) => {
      const s = radius(count, gap);
      const x = narrow ? area.x + (area.w * (i + 0.5)) / 3 : x0 + 2 * r + 20 + radius(car, gap);
      const y = narrow ? cy + R + 62 : cy + (i - 1) * Math.max(64, 2.6 * radius(car, gap));
      disc(count, x, y, gap, 0, 0.95);
      labels.push(narrow ? { x, y: y + radius(car, gap) + 16, text: words.kinds[i + 1], note: note(i + 1) } : { x: x + s + 10, y, text: words.kinds[i + 1], note: note(i + 1), align: "left" });
    });
    const nx = x0 + wide - R;
    disc(none, nx, cy, gap, 0, 0.36);
    labels.push({ x: nx, y: cy + R + 18, text: words.kinds[4], note: note(4) });
    return { to, size: gap * 0.74, overlay: { labels } };
  }

  // the map, with the deaths that cannot be placed kept apart underneath
  const rand = rng(23), apart = N - DRAWN, xs = data.areas.filter((_, i) => i % 3 === 0), ys = data.areas.filter((_, i) => i % 3 === 1);
  const pad = data.cell, left = Math.min(...xs) - pad, top = Math.min(...ys) - pad, kw = Math.max(...xs) + pad - left, kh = Math.max(...ys) + pad - top;
  const gap = area.w < 480 ? 2.3 : 2.9, across = Math.floor(area.w / gap), strip = Math.ceil(apart / across) * gap, foot = strip + 34;
  const k = Math.min(area.w / kw, (area.h - foot) / kh);
  const X = (x: number) => area.x + (area.w - kw * k) / 2 + (x - left) * k, Y = (y: number) => area.y + (area.h - foot - kh * k) / 2 + (y - top) * k;
  for (let i = 0; i < data.areas.length; i += 3) {
    for (let j = 0; j < data.areas[i + 2]; j++) {
      // anywhere inside the area: the exact spot is not in the data
      const a = rand() * 2 * Math.PI, d = 0.56 * data.cell * Math.sqrt(rand());
      put(X(data.areas[i] + d * Math.cos(a)), Y(data.areas[i + 1] + d * Math.sin(a)), 0.25, 0.8);
    }
  }
  words.places.forEach((text, i) => labels.push({ x: X(PLACES[i][0]), y: Y(PLACES[i][1]), text }));
  const sy = area.y + area.h - strip;
  for (let i = 0; i < apart; i++) put(area.x + ((i % across) + 0.5) * gap, sy + (Math.floor(i / across) + 0.5) * gap, 0, 0.3);
  labels.push({ x: area.x, y: sy - 13, text: words.apart, note: words.number(apart), align: "left" });
  const river = data.river.map((l) => l.map((v, i) => (i % 2 ? `${Y(v).toFixed(1)}` : `${i ? "L" : "M"}${X(v).toFixed(1)} `)).join("")).join("");
  return { to, size: area.w < 480 ? 1.6 : 2.1, overlay: { labels, river } };
}

const VERTEX = `
attribute vec4 dot_; uniform vec2 stage; uniform mediump float size; varying vec4 paint;
void main(){
  gl_Position = vec4(dot_.x/stage.x*2.-1., 1.-dot_.y/stage.y*2., 0., 1.);
  gl_PointSize = size + 1.;
  paint = vec4(mix(vec3(.90,.94,1.), vec3(.47,.65,1.), dot_.z), dot_.w);
}`;
const FRAGMENT = `
precision mediump float; uniform mediump float size; varying vec4 paint;
void main(){
  float edge = clamp((size+1.)*(.5-length(gl_PointCoord-.5)), 0., 1.);
  gl_FragColor = vec4(paint.rgb, 1.)*paint.a*edge;
}`;

/** Throws when WebGL is not available. */
export function createDots(
  canvas: HTMLCanvasElement,
  { words, calm, area, onOverlay }: { words: Words; calm: boolean; area: () => { space: Area; text: Area }; onOverlay: (o: Overlay) => void },
): Dots {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) throw new Error("no WebGL");
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "shader failed");
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  const place = gl.getAttribLocation(program, "dot_"), uStage = gl.getUniformLocation(program, "stage"), uSize = gl.getUniformLocation(program, "size");
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const now = new Float32Array(N * STEP), from = new Float32Array(N * STEP);
  const rand = rng(41), wait = Float32Array.from({ length: N }, () => rand() * LATE);
  gl.bufferData(gl.ARRAY_BUFFER, now, gl.DYNAMIC_DRAW);

  let w = 0, h = 0, dpr = 1, scene = 0, running = false, raf = 0, last = 0;
  let next: Plan | null = null, size = 2, sizeFrom = 2;
  let clock = 0, moved = 0; // seconds of drifting, and seconds since the last change of scene

  const step = () => {
    if (!next) return;
    const { to } = next, throwBy = Math.min(w, h) * 0.13, f = 5.2 / Math.max(w, h), t = clock;
    for (let i = 0, p = 0; i < N; i++, p += STEP) {
      const k = Math.min(1, Math.max(0, (moved - wait[i]) / MOVE)), e = k < 0.5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2;
      let x = from[p] + (to[p] - from[p]) * e, y = from[p + 1] + (to[p + 1] - from[p + 1]) * e;
      // on the way, and all the time in the first scene, the dots are carried by a slow current
      const push = Math.sin(Math.PI * k) * throwBy + (scene === 0 ? 11 * e * Math.min(1, Math.max(0, Math.min(x, w - x, y, h - y) / 30)) : 0); // less near the edge, which stays straight
      if (push > 0.01 && !calm) {
        const u = x * f, v = y * f;
        const a = Math.cos(2.1 * u + 1.3 * v + 0.21 * t), b = Math.cos(2.6 * v - 1.4 * u - 0.17 * t), c = Math.cos(3.3 * u - 0.8 * v + 0.13 * t);
        x += (push * (1.3 * a + 1.82 * b - 0.36 * c)) / 3;
        y -= (push * (2.1 * a - 0.98 * b + 1.49 * c)) / 3;
      }
      now[p] = x;
      now[p + 1] = y;
      now[p + 2] = from[p + 2] + (to[p + 2] - from[p + 2]) * e;
      now[p + 3] = from[p + 3] + (to[p + 3] - from[p + 3]) * e;
    }
    size = sizeFrom + (next.size - sizeFrom) * Math.min(1, moved / MOVE);
  };
  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uStage, w, h);
    gl.uniform1f(uSize, size * dpr);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, now);
    gl.drawArrays(gl.POINTS, 0, N);
  };
  const moving = () => moved < MOVE + LATE;
  const frame = (time: number) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (time - last) / 1000 : 0);
    last = time;
    moved += dt;
    if (running) clock += dt;
    step();
    draw();
    wake();
  };
  /** Keeps drawing only while there is something to see move. */
  const wake = () => {
    if (!raf && w && (moving() || (scene === 0 && running && !calm))) raf = requestAnimationFrame(frame);
    else if (!raf) last = 0;
  };
  const settle = () => {
    moved = MOVE + LATE;
    step();
    draw();
  };
  const lay = () => {
    const { space, text } = area();
    next = plan(scene, { x: 0, y: 0, w, h }, space, text, words);
    onOverlay(next.overlay);
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || (r.width === w && r.height === h)) return;
    const first = !w;
    w = r.width;
    h = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    lay();
    from.set(next!.to);
    if (first && !calm) for (let p = 3; p < from.length; p += STEP) from[p] = 0; // the first picture fades in
    sizeFrom = next!.size;
    if (first && !calm) {
      moved = 0;
      wake();
    } else settle();
  };
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);

  return {
    show(i) {
      if (i === scene) return;
      scene = i;
      if (!w) return;
      from.set(now);
      sizeFrom = size;
      lay();
      moved = 0;
      if (calm) settle();
      else wake();
    },
    run(v) {
      running = v;
      wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      watch.disconnect();
    },
  };
}
