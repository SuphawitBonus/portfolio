// The water in the tank as a small grid of currents. The visitor pushes it; fish, plants, bubbles and light follow.
// It is flat (left–right, up–down), because the camera looks almost straight at the tank.
import * as THREE from "three";
import { TANK } from "./size";

const NX = 36, NY = 28, CELL = (2 * TANK.R) / NX; // the cells are square: 2R / 36 ≈ WATER / 28
/** Fastest current, in world units a second. */
const MAX = 3;
/** Share of the speed lost each second. */
const LOSS = 0.85;
const at = (i: number, j: number) => j * NX + i;
const { clamp } = THREE.MathUtils;

/** Shader code: `push(vec2)` is the current at a world position. Needs `uniform sampler2D flow`. */
export const PUSH = `
  uniform sampler2D flow;
  vec2 push(vec2 w){ return (texture2D(flow, vec2(w.x/${(2 * TANK.R).toFixed(2)} + .5, w.y/${TANK.WATER.toFixed(2)})).rg*255. - 128.)/127.*${MAX.toFixed(1)}; }
`;

const still = () => {
  const t = new THREE.DataTexture(new Uint8Array(NX * NY * 2).fill(128), NX, NY, THREE.RGFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};
/** For plants that stand in no tank (the opening). */
export const noFlow = still;

export function makeWater() {
  let u = new Float32Array(NX * NY), v = new Float32Array(NX * NY), u2 = new Float32Array(NX * NY), v2 = new Float32Array(NX * NY);
  const p = new Float32Array(NX * NY), div = new Float32Array(NX * NY), map = still(), pixels = map.image.data as Uint8Array;
  let energy = 0;

  /** Between the four nearest cells. x and y in cells. */
  const mix = (f: Float32Array, x: number, y: number) => {
    x = clamp(x, 0, NX - 1.001);
    y = clamp(y, 0, NY - 1.001);
    const i = x | 0, j = y | 0, a = x - i, b = y - j, k = at(i, j);
    return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + NX] * (1 - a) + f[k + NX + 1] * a) * b;
  };
  const col = (x: number) => (x + TANK.R) / CELL - 0.5, row = (y: number) => y / CELL - 0.5;

  return {
    map,
    /** How much the water moves, 0–1. */
    get stir() {
      return Math.min(1, energy * 2.2);
    },
    /** Current at a world position. */
    read(x: number, y: number, out: { x: number; y: number }) {
      const i = col(x), j = row(y);
      if (energy === 0 || i < 0 || j < 0 || i > NX - 1 || j > NY - 1) out.x = out.y = 0;
      else [out.x, out.y] = [mix(u, i, j), mix(v, i, j)];
      return out;
    },
    /** Something passes through the water from one point to another with a speed (sx, sy). */
    stroke(x0: number, y0: number, x1: number, y1: number, sx: number, sy: number) {
      const s = Math.hypot(sx, sy), k = s > MAX ? MAX / s : 1, size = 0.3 / CELL;
      const ax = col(x0), ay = row(y0), bx = col(x1) - ax, by = row(y1) - ay, len = bx * bx + by * by || 1;
      for (let j = 1; j < NY - 1; j++)
        for (let i = 1; i < NX - 1; i++) {
          const near = clamp(((i - ax) * bx + (j - ay) * by) / len, 0, 1), dx = i - ax - near * bx, dy = j - ay - near * by;
          const g = 0.7 * Math.exp(-(dx * dx + dy * dy) / (size * size));
          if (g < 0.01) continue;
          u[at(i, j)] += (sx * k - u[at(i, j)]) * g;
          v[at(i, j)] += (sy * k - v[at(i, j)]) * g;
        }
      energy = Math.max(energy, 0.01);
    },
    step(dt: number) {
      if (energy === 0) return;
      const keep = Math.exp(-dt * LOSS), back = dt / CELL;
      // the currents carry themselves along …
      for (let j = 1; j < NY - 1; j++)
        for (let i = 1; i < NX - 1; i++) {
          const k = at(i, j), x = i - u[k] * back, y = j - v[k] * back;
          u2[k] = mix(u, x, y) * keep;
          v2[k] = mix(v, x, y) * keep;
        }
      [u, u2, v, v2] = [u2, u, v2, v];
      // … and water cannot pile up, so it has to turn round: this makes the whirls
      for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) div[at(i, j)] = (u[at(i + 1, j)] - u[at(i - 1, j)] + v[at(i, j + 1)] - v[at(i, j - 1)]) / 2;
      for (let n = 0; n < 16; n++) {
        for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) p[at(i, j)] = (p[at(i - 1, j)] + p[at(i + 1, j)] + p[at(i, j - 1)] + p[at(i, j + 1)] - div[at(i, j)]) / 4;
        for (let i = 0; i < NX; i++) [p[at(i, 0)], p[at(i, NY - 1)]] = [p[at(i, 1)], p[at(i, NY - 2)]];
        for (let j = 0; j < NY; j++) [p[at(0, j)], p[at(NX - 1, j)]] = [p[at(1, j)], p[at(NX - 2, j)]];
      }
      let sum = 0;
      for (let j = 1; j < NY - 1; j++)
        for (let i = 1; i < NX - 1; i++) {
          const k = at(i, j);
          u[k] -= (p[k + 1] - p[k - 1]) / 2;
          v[k] -= (p[k + NX] - p[k - NX]) / 2;
          sum += Math.hypot(u[k], v[k]);
          pixels[k * 2] = 128 + clamp(u[k] / MAX, -1, 1) * 127;
          pixels[k * 2 + 1] = 128 + clamp(v[k] / MAX, -1, 1) * 127;
        }
      energy = sum / (NX * NY);
      if (energy < 0.004) {
        energy = 0;
        for (const f of [u, v, u2, v2, p]) f.fill(0);
        pixels.fill(128);
      }
      map.needsUpdate = true;
    },
  };
}
export type Water = ReturnType<typeof makeWater>;

/** Small bubbles left behind by whatever moves through the water. */
export function makeFizz() {
  const N = 90, pos = new Float32Array(N * 3).fill(-50), left = new Float32Array(N), c = { x: 0, y: 0 };
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mesh = new THREE.Points(g, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, color: "#e6fdff" }));
  mesh.frustumCulled = false;
  let next = 0;
  return {
    mesh,
    add(x: number, y: number) {
      const i = next++ % N, px = x + (Math.random() - 0.5) * 0.22, room = Math.sqrt(Math.max(0, (TANK.R - 0.12) ** 2 - px * px));
      pos.set([px, y + (Math.random() - 0.5) * 0.22, room * (0.25 + Math.random() * 0.7)], i * 3);
      left[i] = 1.2 + Math.random() * 1.8;
    },
    update(dt: number, water: Water) {
      for (let i = 0; i < N; i++) {
        if (left[i] <= 0) continue;
        const k = i * 3;
        water.read(pos[k], pos[k + 1], c);
        pos[k] = clamp(pos[k] + c.x * dt, -TANK.R + 0.1, TANK.R - 0.1);
        pos[k + 1] += (c.y + 0.32 + 0.2 * (i % 3)) * dt;
        if ((left[i] -= dt) <= 0 || pos[k + 1] > TANK.WATER) {
          left[i] = 0;
          pos[k + 1] = -50;
        }
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}
