// Everything in the tank is modelled here in code: no downloaded models or pictures.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Betta } from "./cast";
import { FLOOR, TANK } from "./size";
import { PUSH } from "./water";

/** Seeded random numbers, so the garden looks the same on every visit. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(11);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)];
const { lerp, clamp } = THREE.MathUtils;

type V3 = [number, number, number];
type Paint = string | ((x: number, y: number, z: number, ny: number) => string);
type Place = { at?: V3; turn?: V3; size?: number | V3; vary?: number };

/** Collects painted shapes and merges them into one mesh, so the whole garden costs a few draw calls. */
class Builder {
  private parts: THREE.BufferGeometry[] = [];
  add(shape: THREE.BufferGeometry, paint: Paint, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, vary = 0.1 }: Place = {}) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    for (const name of Object.keys(g.attributes)) if (name !== "position") g.deleteAttribute(name);
    const s: V3 = typeof size === "number" ? [size, size, size] : size;
    // colours are chosen before the shape is moved, so a paint function can use its own coordinates
    g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i += 3) {
      const mid = (k: "getX" | "getY" | "getZ") => (p[k](i) + p[k](i + 1) + p[k](i + 2)) / 3;
      c.set(typeof paint === "string" ? paint : paint(mid("getX"), mid("getY"), mid("getZ"), n.getY(i))).multiplyScalar(1 + (rand() - 0.5) * 2 * vary);
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, "YXZ")), new THREE.Vector3(...s)));
    this.parts.push(g);
    return this;
  }
  mesh(material: THREE.Material, shadow = true) {
    const g = mergeGeometries(this.parts);
    g.computeVertexNormals();
    this.parts.forEach((x) => x.dispose());
    const m = new THREE.Mesh(g, material);
    m.castShadow = m.receiveShadow = shadow;
    return m;
  }
}

const painted = (side: THREE.Side = THREE.FrontSide) => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side });
const box = new THREE.BoxGeometry(1, 1, 1);
const stone = new THREE.IcosahedronGeometry(1, 0);
const lathe = (pts: [number, number][], n: number) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const tube = (pts: V3[], r: number, taper = 0.35) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), N = 22, M = 6;
  const g = new THREE.TubeGeometry(curve, N, r, M), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    curve.getPointAt(i / N, c);
    for (let j = 0; j <= M; j++) {
      const k = i * (M + 1) + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(lerp(1, taper, i / N) * (0.9 + 0.18 * Math.sin(i * 1.7))).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  return g;
};
/** A leaf standing on its base, one unit tall. */
const blade = (w: number, curve: number) => {
  const g = new THREE.PlaneGeometry(w, 1, 1, 5).translate(0, 0.5, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) * Math.sin(Math.PI * clamp(0.18 + y * 0.8, 0, 1)));
    p.setZ(i, curve * y * y);
  }
  return g;
};

const pixels = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!, map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  const px = (color: string, a: number, b: number, w2 = 1, h2 = 1) => {
    x.fillStyle = color;
    x.fillRect(a, b, w2, h2);
  };
  return { map, px };
};

/** Lotus petals for the base, drawn pixel by pixel in the manner of blue-and-white ware. */
function petalBand() {
  const { map, px } = pixels(16, 16), gold = "#f0bd55";
  px("#142a78", 0, 0, 16, 16);
  px(gold, 0, 0, 16);
  px(gold, 0, 15, 16);
  for (let y = 2; y < 14; y++) {
    const w = Math.round(6 * Math.sqrt(Math.max(0, 1 - ((y - 13) / 12) ** 2)));
    px("#f3f7ff", 8 - w, y, w * 2);
    if (w > 1) px("#4f86ee", 8 - w + 1, y, w * 2 - 2);
    if (w > 3 && y > 6) px("#f3f7ff", 8 - w + 3, y, w * 2 - 6);
    if (w > 4 && y > 9) px(gold, 8 - w + 4, y, w * 2 - 8);
  }
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.set(20, 1);
  return map;
}

const bed = (x: number, z: number) => 0.24 + 0.09 * Math.sin(x * 2.6 + 1) * Math.cos(z * 2.2) + 0.12 * Math.max(0, -z);

/** Sunken bell-shaped chedi, leaning a little. */
function chedi() {
  const b = new Builder();
  const moss = (base: string) => (_x: number, _y: number, _z: number, ny: number) => (ny > 0.35 && rand() < 0.75 ? pick(["#5f9d3a", "#7dbb45"]) : rand() < 0.12 ? "#6b8f4a" : base);
  b.add(lathe([[0.66, 0], [0.66, 0.12], [0.57, 0.12], [0.57, 0.24], [0.49, 0.24], [0.49, 0.36], [0.44, 0.38], [0.42, 0.46], [0.39, 0.64], [0.33, 0.82], [0.25, 0.95], [0.17, 1.0]], 14), moss("#d6a56c"), { vary: 0.09 });
  b.add(box, moss("#d6a56c"), { at: [0, 1.08, 0], size: [0.36, 0.16, 0.36] });
  b.add(lathe([[0.15, 1.16], [0.16, 1.22], [0.12, 1.24], [0.13, 1.31], [0.1, 1.33], [0.11, 1.4], [0.08, 1.42], [0.085, 1.49], [0.05, 1.53], [0.03, 1.8], [0, 2.02]], 8), "#e9bd6d", { vary: 0.08 });
  return b.mesh(painted());
}

export function makeGarden() {
  const g = new THREE.Group(), R = TANK.R - 0.06, land = new Builder(), leaves = new Builder(), glow = new Builder();

  // bed of soil: a wavy top, and a side that shows its layers through the glass
  const top = new THREE.RingGeometry(0.001, R, 36, 9).rotateX(-Math.PI / 2), tp = top.attributes.position;
  for (let i = 0; i < tp.count; i++) tp.setY(i, bed(tp.getX(i), tp.getZ(i)));
  land.add(top, () => pick(["#6f8a45", "#7d6a45", "#8a7450", "#5f8f45"]), { vary: 0.08 });
  const side = new THREE.CylinderGeometry(R, R, 0.3, 36, 4, true), sp = side.attributes.position;
  for (let i = 0; i < sp.count; i++) sp.setY(i, ((sp.getY(i) + 0.15) / 0.3) * bed(sp.getX(i), sp.getZ(i)));
  land.add(side, (_x, y) => (y > 0.18 ? "#8a7450" : y > 0.1 ? "#6b5138" : "#54402f"), { vary: 0.07 });

  const temple = chedi();
  temple.position.set(-0.28, 0.2, -0.45);
  temple.rotation.set(0.04, 0.3, 0.09);
  g.add(temple);
  for (const a of [-0.55, 0.5, 1.6]) glow.add(new THREE.CircleGeometry(0.085, 6), "#ffbe5c", { at: [-0.28 + Math.sin(a) * 0.45, 0.76, -0.45 + Math.cos(a) * 0.45], turn: [0, a, 0], size: [1, 1.7, 1], vary: 0 });

  const bark = (_x: number, _y: number, _z: number, ny: number) => (ny > 0.4 && rand() < 0.6 ? "#6aa53f" : pick(["#8a5230", "#7a4426", "#6a3a22"]));
  land.add(tube([[1.2, 0.1, 0.3], [0.98, 0.75, 0.35], [0.6, 1.2, -0.05], [0.72, 1.8, -0.5], [0.35, 2.25, -0.75], [-0.3, 2.6, -0.7]], 0.15), bark);
  land.add(tube([[0.75, 1.05, 0.15], [1.1, 1.45, -0.05], [1.25, 1.95, -0.35], [1.1, 2.4, -0.5]], 0.085), bark);
  land.add(tube([[-1.3, 0.15, 0.15], [-1.05, 0.62, 0.45], [-0.55, 0.62, 0.8], [0.0, 0.3, 1.0]], 0.09), bark);

  const disc = (r0: number, r1: number) => {
    const a = rand() * 6.283, r = Math.sqrt(lerp(r0 * r0, r1 * r1, rand()));
    return [Math.cos(a) * r, Math.sin(a) * r] as const;
  };
  for (let i = 0; i < 26; i++) {
    const [x, z] = disc(0.6, 1.5), s = 0.08 + rand() * 0.13;
    land.add(stone, pick(["#8d93a8", "#6f7690", "#a59a90"]), { at: [x, bed(x, z) + s * 0.2, z], size: [s, s * 0.75, s], turn: [rand(), rand() * 6, 0] });
  }
  for (let i = 0; i < 22; i++) { // tall ribbon grass behind
    const a = Math.PI + (rand() - 0.5) * 3.4, r = 1.25 + rand() * 0.3, x = Math.sin(a) * r, z = Math.cos(a) * r;
    leaves.add(blade(0.12, 0), pick(["#2f8f52", "#4bab57", "#7fc653", "#257a5a"]), { at: [x, bed(x, z), z], turn: [0, a + rand() - 0.5, 0], size: [1, 1.1 + rand() * 1.15, 1], vary: 0.06 });
  }
  for (let c = 0; c < 12; c++) { // tufts
    const [cx, cz] = disc(0.95, 1.48);
    for (let i = 0; i < 7; i++) leaves.add(blade(0.2, 0.25), pick(["#9adf52", "#5fb544", "#c9ec6a"]), { at: [cx, bed(cx, cz), cz], turn: [0.25 + rand() * 0.7, (i / 7) * 6.28 + rand(), 0], size: 0.22 + rand() * 0.2 });
  }
  const bushes: [number, number, number, string[]][] = [[-1.2, 0.7, 0.6, ["#ff5a8a", "#e0315f", "#ff90ae"]], [1.3, 0.62, 0.72, ["#ff9145", "#f0602f", "#ffc05a"]], [-1.42, -0.25, 1.05, ["#c65ae0", "#e58cf0", "#8d3bb0"]], [0.45, 1.35, 0.34, ["#ff5a8a", "#ff90ae", "#c42a58"]]];
  for (const [cx, cz, h, colors] of bushes)
    for (let i = 0; i < 34; i++) leaves.add(blade(0.55, 0.25), pick(colors), { at: [cx + (rand() - 0.5) * 0.24, bed(cx, cz) + rand() * h, cz + (rand() - 0.5) * 0.2], turn: [0.6 + rand() * 0.7, rand() * 6.28, 0], size: 0.15 + rand() * 0.12 });
  for (let i = 0; i < 60; i++) { // ferns on the branch
    const k = rand();
    leaves.add(blade(0.4, 0.3), pick(["#9adf52", "#4bab57", "#c9ec6a", "#2f8f52"]), { at: [lerp(0.6, -0.3, k) + (rand() - 0.5) * 0.22, lerp(1.75, 2.55, k) + 0.05, lerp(-0.4, -0.72, k) + (rand() - 0.5) * 0.22], turn: [0.6 + rand() * 1.4, rand() * 6.28, 0], size: 0.14 + rand() * 0.16 });
  }
  g.add(land.mesh(painted(THREE.DoubleSide)));

  // leaves sway: the further from the ground, the more they move; a current in the water bends them too
  const time = { value: 0 }, flow = { value: null as THREE.Texture | null }, leafMat = painted(THREE.DoubleSide);
  leafMat.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.uniforms.flow = flow;
    s.vertexShader = `uniform float uTime;\n${PUSH}\n` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      transformed.x += sin(uTime * 1.1 + position.x * 2.5 + position.y * 2.2) * .05 * position.y;
      vec2 bend = push((modelMatrix * vec4(position, 1.)).xy) * clamp(position.y - .3, 0., .9);
      transformed += vec3(bend * vec2(.34, .12), 0.) * mat3(modelMatrix);`);
  };
  g.add(leaves.mesh(leafMat));

  // lotus leaves and flowers on the surface
  const pads = new Builder(), W = TANK.WATER;
  for (const [x, z, s] of [[0.95, 0.85, 0.34], [-1.0, 0.8, 0.3], [0.1, 1.32, 0.24], [-1.3, -0.3, 0.3], [1.25, -0.4, 0.32], [0.2, -1.2, 0.3]] as const) {
    const t = rand() * 6, pad = (r: number) => new THREE.CircleGeometry(r, 12, t, 5.7).rotateX(-Math.PI / 2);
    pads.add(pad(s), "#3f8a5a", { at: [x, W + 0.02, z], vary: 0.05 }).add(pad(s * 0.82), pick(["#6fc068", "#86d074"]), { at: [x, W + 0.035, z], vary: 0.06 });
  }
  const petal = new THREE.SphereGeometry(1, 5, 4);
  for (const [x, z, s, c] of [[0.62, 0.95, 1.15, ["#ffb3cd", "#f0709a"]], [-1.02, 0.62, 0.95, ["#ffffff", "#cfe0ff"]]] as const) {
    ([[8, 0.95, 0.2, 0], [6, 0.5, 0.13, 0.05], [4, 0.2, 0.07, 0.08]] as const).forEach(([n, open, r, y], layer) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + layer * 0.4;
        pads.add(petal, (_x, py) => (py > 0.1 ? c[0] : c[1]), { at: [x + Math.sin(a) * r * s, W + (0.14 + y) * s, z + Math.cos(a) * r * s], turn: [open, a, 0], size: [0.085 * s, 0.17 * s, 0.035 * s], vary: 0.05 });
      }
    });
    pads.add(stone, "#ffd257", { at: [x, W + 0.16 * s, z], size: 0.075 * s });
  }
  const floating = pads.mesh(painted(THREE.DoubleSide), false);
  g.add(floating);

  const lamp = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  g.add(glow.mesh(lamp, false));
  return { group: g, time, flow, lamp, floating };
}

/* ---------- glass, base, lid ---------- */

export function makeTank() {
  const { R, H, WATER } = TANK, g = new THREE.Group(), gold = "#eeb64a", white = "#eef3fb";
  const b = new Builder();
  b.add(lathe([[0.001, FLOOR], [1.5, FLOOR], [1.54, FLOOR + 0.08], [1.3, FLOOR + 0.2], [1.3, FLOOR + 0.3], [1.8, FLOOR + 0.46], [1.95, FLOOR + 0.52]], 44), white, { vary: 0.012 });
  b.add(lathe([[1.27, FLOOR + 0.2], [1.36, FLOOR + 0.25], [1.27, FLOOR + 0.3]], 44), gold, { vary: 0.03 });
  b.add(lathe([[1.94, FLOOR + 0.48], [2.0, FLOOR + 0.52], [1.96, FLOOR + 0.57]], 44), gold, { vary: 0.03 });
  b.add(lathe([[1.96, -0.03], [2.0, 0.02], [1.96, 0.09], [R, 0.12]], 44), gold, { vary: 0.03 });
  const lid = new Builder();
  lid.add(lathe([[R - 0.04, H - 0.1], [R + 0.12, H - 0.08], [R + 0.16, H + 0.02], [R + 0.1, H + 0.14], [R - 0.12, H + 0.2], [1.25, H + 0.2], [1.22, H + 0.12], [0.001, H + 0.12]], 44), (x, _y, z) => (Math.hypot(x, z) < 1.2 ? "#173056" : white), { vary: 0.012 });
  lid.add(lathe([[R + 0.13, H - 0.04], [R + 0.2, H], [R + 0.13, H + 0.04]], 44), gold, { vary: 0.03 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.965, 1.965, 0.43, 60, 1, true), new THREE.MeshLambertMaterial({ map: petalBand() }));
  band.position.y = -0.225;
  band.receiveShadow = true;
  g.add(b.mesh(painted(THREE.DoubleSide)), lid.mesh(painted(THREE.DoubleSide), false), band);

  const u = { t: { value: 0 }, night: { value: 0 }, lit: { value: new THREE.Color("#ffffff") }, stir: { value: 0 }, flow: { value: null as THREE.Texture | null } };
  const vertex = "varying vec3 n, p; void main(){ n = normalMatrix * normal; p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
  const shade = (geo: THREE.BufferGeometry, fragmentShader: string, more: THREE.ShaderMaterialParameters) => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vertex, fragmentShader: `uniform float t, night, stir; uniform vec3 lit; varying vec3 n, p;\n${PUSH}\n${fragmentShader}`, ...more }));
    g.add(m);
    return m;
  };
  // far side of the water, with slanting light
  const level = (WATER - H / 2).toFixed(3);
  shade(new THREE.CylinderGeometry(R - 0.02, R - 0.02, H, 44, 1, true), `
    void main(){ float k = smoothstep(${(-H / 2).toFixed(2)}, ${level}, p.y);
      vec3 water = mix(mix(vec3(.02,.17,.32), vec3(.10,.52,.66), k), mix(vec3(.004,.016,.06), vec3(.015,.09,.19), k), night);
      vec3 air = mix(vec3(.55,.75,.92), vec3(.03,.045,.13), night);
      float x = p.x + p.y*.28 + push(vec2(p.x, p.y + ${(H / 2).toFixed(2)})).x*.3, ray = smoothstep(.55, 1., sin(x*3.1 + t*.13)) * .6 + smoothstep(.75, 1., sin(x*7.3 - t*.21)) * .5;
      water += mix(vec3(.10,.22,.22), vec3(.03,.10,.16), night) * ray * k;
      gl_FragColor = vec4(p.y < ${level} ? water : air, 1.); }`, { side: THREE.BackSide }).position.y = H / 2;
  // near side: a rim of light and two reflections
  const glass = shade(new THREE.CylinderGeometry(R, R, H - 0.1, 60, 1, true), `
    void main(){ float x = normalize(n).x, a = pow(abs(x), 7.) * .55;
      a += (smoothstep(.05, .04, abs(x + .7)) * .34 + smoothstep(.016, .012, abs(x + .59)) * .3 + smoothstep(.02, .015, abs(x - .82)) * .26) * smoothstep(-1.4, .4, p.y);
      gl_FragColor = vec4(mix(vec3(.88,.97,1.), vec3(.45,.72,1.), night), a); }`, { transparent: true, depthWrite: false });
  glass.position.y = H / 2;
  glass.renderOrder = 10;
  // surface
  const surface = shade(new THREE.CircleGeometry(R - 0.03, 44).rotateX(-Math.PI / 2), `
    void main(){ float r = length(p.xz), h = sin(p.x*5.+t*.9) + sin(p.z*6.-t*.7+p.x*2.) + sin((p.x+p.z)*4.+t*.5) + stir*1.6*sin(p.x*9.-t*6.+p.z*3.);
      float a = .2 + .45*smoothstep(1.7, 1.8, h) + .75*step(${(R - 0.1).toFixed(2)} + .02*sin(atan(p.z,p.x)*7.+t*1.5), r);
      gl_FragColor = vec4(mix(vec3(.75,.97,1.), vec3(.25,.6,.9), night), min(a, .9)); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  surface.position.y = WATER;
  surface.renderOrder = 5;
  // projector rings on the lid
  shade(new THREE.CircleGeometry(1.2, 40).rotateX(-Math.PI / 2), `
    void main(){ float r = length(p.xz), ring = step(.8, fract(r*4. - t*.35)), ray = step(.9, fract(atan(p.z,p.x)*2.546)) * step(.45, r);
      gl_FragColor = vec4(mix(vec3(.05,.10,.2), vec3(.012,.025,.07), night) + lit * (ring*.55 + ray*.25 + .5*exp(-r*2.6)), 1.); }`, {}).position.y = H + 0.125;
  return { group: g, u };
}

/* ---------- what stands beside the tank ---------- */

/** Floor tiles, a small server rack with blinking lights, and a screen that follows the chosen fish. */
export function makeRoom() {
  const g = new THREE.Group(), b = new Builder(), y = FLOOR;
  b.add(box, "#c3d4ee", { at: [0, y - 0.13, 0.1], size: [8.3, 0.24, 4.1], vary: 0.01 });
  for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) b.add(box, (i + j) % 2 ? "#dfe9f8" : "#cbdaf1", { at: [-3.78 + i * 0.688, y, -1.6 + j * 0.68], size: [0.688, 0.02, 0.68], vary: 0.015 });
  // rack
  const rx = -3.15, rz = 0.1;
  b.add(box, "#2b3a63", { at: [rx, y + 1.15, rz], size: [1.15, 2.3, 0.95], vary: 0.03 });
  b.add(box, "#4a5d92", { at: [rx, y + 2.33, rz], size: [1.22, 0.07, 1.02], vary: 0.02 });
  for (let i = 0; i < 6; i++) {
    b.add(box, "#151f3d", { at: [rx, y + 0.3 + i * 0.35, rz + 0.48], size: [0.98, 0.27, 0.04], vary: 0.03 });
    for (let k = 0; k < 4; k++) b.add(box, "#33467c", { at: [rx + 0.06 + k * 0.1, y + 0.3 + i * 0.35, rz + 0.51], size: [0.045, 0.17, 0.02], vary: 0.03 });
  }
  // plant on the rack
  b.add(lathe([[0.001, 0], [0.15, 0], [0.2, 0.24], [0.001, 0.24]], 8), "#f2f6fd", { at: [rx - 0.2, y + 2.37, rz] });
  for (let i = 0; i < 16; i++) b.add(blade(0.35, 0.5), pick(["#5fb544", "#8ed04e", "#3c9a56"]), { at: [rx - 0.2, y + 2.58, rz], turn: [0.2 + rand() * 0.9, rand() * 6.28, 0], size: 0.36 + rand() * 0.2 });
  // screen stand and cables
  const sx = 3.1;
  b.add(lathe([[0.001, 0], [0.42, 0], [0.38, 0.09], [0.001, 0.09]], 14), "#33467c", { at: [sx, y, 0.1] });
  b.add(box, "#4a5d92", { at: [sx, y + 0.45, 0.05], size: [0.1, 0.8, 0.1] });
  b.add(box, "#2b3a63", { at: [sx, y + 1.95, 0.1], turn: [0, -0.2, 0], size: [1.62, 2.2, 0.12], vary: 0.02 });
  b.add(tube([[rx + 0.5, y + 0.15, 0.3], [-2.3, y + 0.05, 0.8], [-1.9, y + 0.05, 0.9], [-1.4, y + 0.12, 0.7]], 0.045, 1), "#33467c");
  b.add(tube([[1.4, y + 0.12, 0.7], [1.9, y + 0.05, 1.0], [2.5, y + 0.05, 0.7], [sx - 0.2, y + 0.08, 0.2]], 0.045, 1), "#33467c");
  g.add(b.mesh(painted(THREE.DoubleSide)));

  const lights = Array.from({ length: 6 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.07), new THREE.MeshBasicMaterial({ map: pixels(7, 1).map }));
    m.position.set(rx - 0.26, y + 0.3 + i * 0.35, rz + 0.512);
    g.add(m);
    return m;
  });
  const leds = lights.map((m) => {
    const c = (m.material.map as THREE.CanvasTexture).image as HTMLCanvasElement;
    return { m, x: c.getContext("2d")! };
  });
  const view = pixels(44, 60), screen = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.045), new THREE.MeshBasicMaterial({ map: view.map }));
  screen.position.set(sx + 0.015, y + 1.95, 0.172);
  screen.rotation.y = -0.2;
  g.add(screen);

  return {
    group: g,
    screen,
    /** Which of the four blocks at the foot of the screen is at this texture position, or -1. */
    block: (u: number, v: number) => {
      const x = u * 44, yy = (1 - v) * 60;
      return yy > 47 && x > 2 && x < 42 ? Math.floor((x - 2) / 10) : -1;
    },
    draw(cast: Betta[], chosen: number, speed: number[], t: number, bright: number) {
      const { px } = view, c = cast[chosen];
      px("#0a1430", 0, 0, 44, 60);
      for (let j = 1; j < 60; j += 3) px("#0f1c40", 0, j, 44);
      px("#0f1f4a", 9, 3 + Math.floor((t * 9) % 26), 26);
      c.icon.forEach((row, j) => [...row].forEach((v, i) => v === "#" && px(c.fin, 11 + i * 2, 4 + j * 2, 2, 2)));
      px("#2a4a8a", 3, 44, 38);
      speed.slice(-38).forEach((v, i) => {
        const h = Math.max(1, Math.round(v * 13));
        px("#1d3f7d", 3 + i, 44 - h, 1, h);
        px("#a9d4ff", 3 + i, 44 - h);
      });
      cast.forEach((k, i) => {
        px(i === chosen ? "#f3f7ff" : "#1c2f60", 2 + i * 10, 48, 9, 9);
        px(k.fin, 4 + i * 10, 50, 5, 5);
      });
      view.map.needsUpdate = true;
      leds.forEach(({ m, x }, i) => {
        for (let k = 0; k < 7; k++) {
          const on = k % 2 === 0 && Math.sin(t * (2 + ((i * 7 + k * 3) % 5)) + i * 2 + k) > -0.2;
          x.fillStyle = on ? ["#6dffb0", "#7fc4ff", "#ffd257"][(i + k / 2) % 3] : "#151f3d";
          x.fillRect(k, 0, 1, 1);
        }
        (m.material.map as THREE.Texture).needsUpdate = true;
        m.material.color.setScalar(bright);
      });
    },
  };
}

/* ---------- bettas ---------- */

function bodyGeometry(sp: Betta) {
  const N = 16, M = 10, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const back = new THREE.Color(sp.body), belly = new THREE.Color(sp.belly), face = new THREE.Color(sp.body).multiplyScalar(0.45), c = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const s = i / N, h = i === 0 ? 0.012 : 0.17 * Math.pow(Math.sin(Math.PI * clamp(s * 0.8 + 0.1, 0, 1)), 0.85) * (s > 0.75 ? lerp(1, 0.72, (s - 0.75) * 4) : 1);
    for (let j = 0; j < M; j++) {
      const a = (j / M) * 6.283;
      pos.push(0.5 - s, Math.cos(a) * h + 0.015 * Math.sin(s * 3), Math.sin(a) * h * 0.55);
      c.copy(belly).lerp(back, clamp(Math.cos(a) * 0.7 + 0.55, 0, 1));
      if (s < 0.22) c.lerp(face, 0.6 * (1 - s / 0.22));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + ((j + 1) % M);
    idx.push(a, a + M, b, b, a + M, b + M);
  }
  return build(pos, col, idx);
}
function build(pos: number[], col: number[], idx: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** Fins are fans of rays growing out of a base line. `flex` says how much the water moves each point. */
function finGeometry(sp: Betta) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], flex: number[] = [];
  const inner = new THREE.Color(sp.body), mid = new THREE.Color(sp.fin), tip = new THREE.Color(sp.tip), c = new THREE.Color();
  const fan = (f: { from: [number, number]; to: [number, number]; a0: number; a1: number; rays: number; len: (u: number) => number; spike?: number; z?: number }) => {
    const V = 6, start = pos.length / 3, { spike = sp.spike, z = 0 } = f;
    for (let i = 0; i <= f.rays; i++) {
      const u = i / f.rays, a = THREE.MathUtils.degToRad(lerp(f.a0, f.a1, u)), L = f.len(u) * (i % 2 ? 1 : 1 - spike);
      for (let k = 0; k <= V; k++) {
        const v = k / V;
        pos.push(lerp(f.from[0], f.to[0], u) + Math.cos(a) * L * v, lerp(f.from[1], f.to[1], u) + Math.sin(a) * L * v, z * v);
        if (v < 0.5) c.copy(inner).lerp(mid, v / 0.5);
        else c.copy(mid).lerp(tip, Math.pow((v - 0.5) / 0.5, 1.5));
        if (i % 2 === 0) c.multiplyScalar(0.7); // visible rays
        col.push(c.r, c.g, c.b);
        flex.push(v, u);
        if (i < f.rays && k < V) {
          const p = start + i * (V + 1) + k;
          idx.push(p, p + 1, p + V + 1, p + 1, p + V + 2, p + V + 1);
        }
      }
    }
  };
  const S = Math.sin;
  fan({ from: [-0.46, 0.07], to: [-0.46, -0.06], a0: 98, a1: 262, rays: 18, len: (u) => 0.56 + 0.12 * S(u * Math.PI) }); // tail
  fan({ from: [0.1, 0.14], to: [-0.36, 0.09], a0: 118, a1: 128, rays: 10, len: (u) => 0.2 + 0.34 * S(Math.min(1, u * 1.15) * 1.75) }); // back
  fan({ from: [0.14, -0.13], to: [-0.42, -0.07], a0: 262, a1: 226, rays: 12, len: (u) => 0.16 + 0.42 * Math.pow(u, 0.7) }); // belly
  for (const z of [0.05, -0.05]) fan({ from: [0.24, -0.13], to: [0.19, -0.14], a0: 268, a1: 250, rays: 2, spike: 0, z, len: () => 0.4 });
  for (const z of [0.17, -0.17]) fan({ from: [0.2, 0.02], to: [0.18, -0.06], a0: 170, a1: 225, rays: 4, spike: 0, z, len: () => 0.17 });
  return { g: build(pos, col, idx), flex };
}

export function makeBetta(sp: Betta) {
  const group = new THREE.Group(), body = bodyGeometry(sp), { g: fins, flex } = finGeometry(sp);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: sp.fin, emissiveIntensity: 0.2 });
  const finMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  for (const m of [new THREE.Mesh(body, mat), new THREE.Mesh(fins, finMat)]) {
    m.frustumCulled = false;
    group.add(m);
  }
  const white = new THREE.MeshBasicMaterial({ color: "#fffbe8" }), black = new THREE.MeshBasicMaterial({ color: "#0a0a18" });
  for (const s of [1, -1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 7, 5), white), pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 4), black);
    eye.position.set(0.36, 0.035, s * 0.055);
    pupil.position.set(0.372, 0.035, s * 0.082);
    group.add(eye, pupil);
  }
  const parts = [{ g: body, rest: body.attributes.position.array.slice(), flex: null as number[] | null }, { g: fins, rest: fins.attributes.position.array.slice(), flex }];
  /** Bend the body and let the fins trail. `effort` 0–1 is how hard the fish is swimming. */
  const swim = (t: number, effort: number) => {
    const w = 3.2 + effort * 6, amp = 0.05 + effort * 0.1;
    for (const p of parts) {
      const a = p.g.attributes.position.array;
      for (let i = 0, k = 0; i < a.length; i += 3, k += 2) {
        const x = p.rest[i], back = Math.max(0, 0.45 - x);
        let y = p.rest[i + 1], z = p.rest[i + 2] + amp * back * back * Math.sin(x * 3.4 + t * w);
        if (p.flex) {
          const v = p.flex[k], u = p.flex[k + 1];
          z += v * v * (0.075 * Math.sin(u * 13 + t * 3.1 + v * 2.5) + 0.05 * Math.sin(u * 5 - t * 1.9));
          y += v * v * 0.05 * Math.sin(t * 1.7 + u * 4);
          a[i] = x - v * v * effort * 0.08;
        }
        a[i + 1] = y;
        a[i + 2] = z;
      }
      p.g.attributes.position.needsUpdate = true;
    }
    body.computeVertexNormals();
  };
  swim(0, 0.3);
  return { group, mat, finMat, swim };
}

/* ---------- hologram ---------- */

/** The chosen project's picture as glowing blocks in a cone of light. Gaps between scan lines are cut out, not faded. */
export function makeHologram(icons: string[][]) {
  const g = new THREE.Group(), u = { t: { value: 0 }, lit: { value: new THREE.Color() }, power: { value: 1 } }, S = 0.105;
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: "varying vec3 n; varying float y; void main(){ n = normalMatrix * normal; y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform float t, power; uniform vec3 lit; varying vec3 n; varying float y;
      void main(){ if(mod(floor(gl_FragCoord.y) + floor(t*5.), 4.) < 1.) discard;
        float sweep = smoothstep(.1, .0, abs(fract(y*.7 - t*.22) - .5)); gl_FragColor = vec4(lit * power * (.55 + .45*abs(normalize(n).z) + sweep*.5), 1.); }`,
  });
  const shapes = icons.map((rows) => {
    const parts: THREE.BufferGeometry[] = [];
    rows.forEach((row, j) => [...row].forEach((v, i) => v === "#" && parts.push(new THREE.BoxGeometry(S, S, S * 1.6).translate((i - (row.length - 1) / 2) * S, ((rows.length - 1) / 2 - j) * S, 0))));
    const m = new THREE.Mesh(mergeGeometries(parts), mat);
    parts.forEach((p) => p.dispose());
    m.visible = false;
    g.add(m);
    return m;
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.5, 1.15, 32, 1, true), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: "varying float y; void main(){ y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform float power; uniform vec3 lit; varying float y; float b2(vec2 a){ a = floor(a); return fract(a.x/2. + a.y*a.y*.75); }
      void main(){ if(b2(.5*gl_FragCoord.xy)*.25 + b2(gl_FragCoord.xy) > .42*(1.-y)) discard; gl_FragColor = vec4(lit * power, 1.); }`,
  }));
  beam.position.y = -0.12;
  g.add(beam);
  return { group: g, u, shapes };
}
