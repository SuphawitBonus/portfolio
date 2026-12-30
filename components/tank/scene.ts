// Runs the tank: small render, pixel-art pass, swimming, and what the visitor can click.
import * as THREE from "three";
import type { Betta } from "./cast";
import { makeBetta, makeGarden, makeHologram, makeRoom, makeTank } from "./models";
import { FAR, makePixelView } from "./pixel";
import { FLOOR, TANK } from "./size";
import { makeFizz, makeWater, PUSH, type Water } from "./water";

export type TankHandle = {
  select(i: number): void;
  setNight(v: boolean): void;
  setPlaying(v: boolean): void;
  dispose(): void;
};

type Options = { cast: Betta[]; night: boolean; playing: boolean; onSelect(i: number): void; onReady(): void };

const FPS = 30;
const VIEW = 9.2; // width of the world that fits in the picture
const TILT = 0.27; // how far the camera looks down
const { lerp, clamp } = THREE.MathUtils;
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const v = new THREE.Vector3();

class Swimmer {
  fish: ReturnType<typeof makeBetta>;
  hit: THREE.Mesh;
  light: THREE.PointLight;
  pos: THREE.Vector3;
  vel = new THREE.Vector3(0.2, 0, 0);
  target = new THREE.Vector3();
  left = 0;
  side = 1;
  yaw: number;
  pitch = 0;
  roll = 0;
  phase: number;
  speed: number[] = [];
  constructor(sp: Betta, readonly i: number) {
    this.fish = makeBetta(sp);
    this.fish.group.scale.setScalar(0.78);
    this.pos = new THREE.Vector3(Math.cos(i * 1.7) * 0.9, 0.9 + i * 0.42, Math.sin(i * 1.7) * 0.9);
    this.yaw = i * 2;
    this.phase = i * 7;
    this.light = new THREE.PointLight(sp.fin, 0, 2.2, 1.5);
    this.hit = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.fish.group.add(this.light, this.hit);
  }
  update(dt: number, chosen: boolean, food: THREE.Vector3 | null, all: Swimmer[], yaw: number, current: THREE.Vector3) {
    this.left -= dt;
    let pace = 0.36;
    if (food) {
      this.target.copy(food);
      pace = 0.85;
      this.left = 0;
    } else if (this.left < 0 || this.pos.distanceTo(this.target) < 0.3) {
      if (chosen) {
        // the chosen fish crosses the front of the tank, side on to the visitor
        this.side = -this.side;
        this.target.set(this.side * 0.75, 1.15 + Math.random() * 0.75, 0.95).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -yaw);
      } else {
        const a = Math.random() * 6.283, r = 0.75 + Math.random() * 0.45;
        this.target.set(Math.cos(a) * r, 0.8 + Math.random() * (TANK.WATER - 1.3), Math.sin(a) * r);
      }
      this.left = 4 + Math.random() * 4;
    }
    const want = this.target.clone().sub(this.pos);
    want.y *= 0.8;
    want.setLength(pace).addScaledVector(current, 0.5);
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > 1.12) want.addScaledVector(v.set(this.pos.x, 0, this.pos.z), (-(r - 1.12) * 5) / r);
    const cx = this.pos.x + 0.28, cz = this.pos.z + 0.45, c = Math.hypot(cx, cz) + 0.01; // keep off the chedi
    if (c < 0.75 && this.pos.y < 2.1) want.addScaledVector(v.set(cx, 0, cz), ((0.75 - c) * 2.4) / c);
    for (const o of all) {
      if (o === this) continue;
      const d = v.copy(this.pos).sub(o.pos).length();
      if (d < 0.95) want.addScaledVector(v, ((0.95 - d) * (chosen ? 0.4 : 1.3)) / (d + 0.01));
    }
    this.vel.lerp(want, damp(1.7, dt));
    this.pos.addScaledVector(this.vel, dt).addScaledVector(current, dt * 0.55); // carried off, then it swims back
    const r2 = Math.hypot(this.pos.x, this.pos.z);
    if (r2 > 1.26) {
      this.pos.x *= 1.26 / r2;
      this.pos.z *= 1.26 / r2;
    }
    this.pos.y = clamp(this.pos.y, 0.72, TANK.WATER - 0.34);
    const s = this.vel.length(), to = Math.atan2(-this.vel.z, this.vel.x);
    this.yaw += Math.atan2(Math.sin(to - this.yaw), Math.cos(to - this.yaw)) * damp(3, dt);
    this.pitch = lerp(this.pitch, clamp(this.vel.y / (s + 0.1), -0.6, 0.6) * 0.8, damp(3, dt));
    this.roll = lerp(this.roll, clamp((current.x + current.z) * 0.3, -0.5, 0.5), damp(4, dt));
    this.phase += dt * (1 + Math.min(1, current.length()));
    this.fish.group.position.copy(this.pos);
    this.fish.group.rotation.set(this.roll, this.yaw, this.pitch, "YZX");
    this.fish.swim(this.phase, clamp(s * 1.1, 0.15, 1));
  }
}

/** Bubbles from the bed and dust in the light. */
function makeSpecks() {
  const N = 64, seed = Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random()]), pos = new Float32Array(N * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size: 1, sizeAttenuation: false, color: "#d9fbff" }), mesh = new THREE.Points(g, mat);
  mesh.frustumCulled = false;
  const vents = [[-1.0, 0.2], [1.05, 0.05], [0.2, 1.15]], off = new Float32Array(N * 2), push = { x: 0, y: 0 };
  return {
    mesh,
    /** `off` is how far the current has carried each speck; it drifts back when the water is calm. */
    update(t: number, dt: number, water: Water, yaw: number) {
      const cos = Math.cos(yaw), sin = Math.sin(yaw), keep = Math.exp(-dt * 0.5);
      seed.forEach(([a, b, c], i) => {
        const vent = vents[i % 3], k = (b + t * (i < 34 ? 0.1 + c * 0.06 : 0.012)) % 1, w = a * 6.283 + t * 0.03, r = Math.sqrt(c) * 1.5;
        const [x, y, z] = i < 34 ? [vent[0] + Math.sin(t * 2 + c * 20) * 0.05 + (c - 0.5) * 0.12, 0.35 + k * (TANK.WATER - 0.4), vent[1] + Math.cos(t * 1.7 + c * 9) * 0.05] : [Math.cos(w) * r, 0.5 + k * (TANK.WATER - 0.6), Math.sin(w) * r];
        water.read(x * cos + z * sin + off[i * 2], y + off[i * 2 + 1], push);
        const dx = (off[i * 2] = clamp((off[i * 2] + push.x * dt) * keep, -1.2, 1.2)), dy = (off[i * 2 + 1] = clamp((off[i * 2 + 1] + push.y * dt) * keep, -1, 1));
        const px = x + dx * cos, pz = z + dx * sin, out = Math.max(1, Math.hypot(px, pz) / (TANK.R - 0.1));
        pos.set([px / out, clamp(y + dy, 0.3, TANK.WATER - 0.03), pz / out], i * 3);
      });
      g.attributes.position.needsUpdate = true;
    },
  };
}

/** Moving water bends what is seen through it, by whole pixels. `eye`: width of the view, height of its middle, 1 / cos(tilt). */
const BEND = `
        vec2 w = vec2((at.x/res.x - .5)*eye.x, eye.y + (at.y - res.y*.5)*eye.x/res.x*eye.z);
        at += floor(push(w)*2.6*smoothstep(${TANK.R.toFixed(2)}, ${(TANK.R - 0.3).toFixed(2)}, abs(w.x)) + .5);`;

/** The sun or moon behind the tank; the rest of the card shows through. */
const BACK = `
        if(cover < .5){
          vec2 q = (gl_FragCoord.xy - res*vec2(.5, .56))/res.x;
          float disc = step(length(q), .3 + dith*.012);
          vec3 day = mix(vec3(1.,1.,1.), vec3(.74,.85,1.), smoothstep(.3,-.2,q.y)), moon = mix(vec3(.20,.30,.66), vec3(.09,.13,.36), smoothstep(.3,-.2,q.y));
          o = mix(day, moon, night); cover = disc;
          vec2 s = floor(gl_FragCoord.xy/3.); float star = step(.9965, fract(sin(dot(s, vec2(12.98,78.23)))*43758.5)) * night * (1.-disc) * step(length(fract(gl_FragCoord.xy/3.)-.5), .3);
          o = mix(o, vec3(.8,.9,1.), star); cover = max(cover, star*.8);
        }`;

export function createTank(canvas: HTMLCanvasElement, opt: Options): TankHandle {
  const water = makeWater(), flow = { value: water.map }, mid = FLOOR + 2.75;
  const view = makePixelView(canvas, { uniforms: { flow, eye: { value: new THREE.Vector3(VIEW, mid, 1 / Math.cos(TILT)) } }, head: `uniform vec3 eye;${PUSH}`, bend: BEND, back: BACK }), { renderer } = view;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;

  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, FAR);
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 });
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.03;
  sun.position.set(-4, 8, 7);
  const world = new THREE.Group(), turning = new THREE.Group(); // only the tank turns; the room stays
  scene.add(hemi, sun, world);

  const room = makeRoom(), tank = makeTank(), garden = makeGarden(), specks = makeSpecks(), holo = makeHologram(opt.cast.map((c) => c.icon));
  const fizz = makeFizz();
  garden.flow.value = tank.u.flow.value = water.map;
  turning.add(garden.group, specks.mesh);
  world.add(fizz.mesh, room.group, tank.group, turning, holo.group);
  holo.group.position.y = TANK.H + 0.92;
  const lamp = new THREE.PointLight("#ffab4a", 0, 2.4, 1.3), cast = new THREE.PointLight("#ffffff", 0, 4, 1.4);
  lamp.position.set(-0.1, 0.8, 0.35);
  cast.position.set(0, TANK.H + 0.7, 0.4);
  turning.add(lamp);
  world.add(cast);
  const fish = opt.cast.map((c, i) => new Swimmer(c, i));
  fish.forEach((f) => turning.add(f.fish.group));
  const glassHit = new THREE.Mesh(new THREE.CylinderGeometry(TANK.R, TANK.R, TANK.H, 20), new THREE.MeshBasicMaterial({ visible: false }));
  glassHit.position.y = TANK.H / 2;
  const holoHit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
  holoHit.position.copy(holo.group.position);
  world.add(glassHit, holoHit);

  let t = 30, selected = 0, night = opt.night ? 1 : 0, nightTo = night, playing = opt.playing, onScreen = true, yaw = 0, spin = 0, raf = 0, last = 0, ready = false, tick = 0;
  const glow = opt.cast.map((_, i) => (i === selected ? 1 : 0));
  const tint = new THREE.Color(opt.cast[0].fin), tintTo = opt.cast.map((c) => new THREE.Color(c.fin));
  let pellets: THREE.Mesh[] = [];
  const pelletGeo = new THREE.IcosahedronGeometry(0.045, 0), pelletMat = new THREE.MeshBasicMaterial({ color: "#ffd77a" });

  const DAY = { sky: new THREE.Color("#f2f8ff"), ground: new THREE.Color("#8fa8d0"), sun: new THREE.Color("#fff3dc") };
  const NIGHT = { sky: new THREE.Color("#6f8ae0"), ground: new THREE.Color("#1c2658"), sun: new THREE.Color("#8fb0ff") };

  /** The current at a place in the turning part of the tank, in that part's own directions. */
  const now = new THREE.Vector3(), c = { x: 0, y: 0 };
  function current(p: THREE.Vector3) {
    water.read(p.x * Math.cos(yaw) + p.z * Math.sin(yaw), p.y, c);
    return now.set(c.x * Math.cos(yaw), c.y, c.x * Math.sin(yaw));
  }

  function step(dt: number) {
    t += dt;
    water.step(dt);
    fizz.update(dt, water);
    for (const p of pellets) {
      const wet = p.position.y < TANK.WATER;
      p.position.y -= dt * (wet ? 0.26 : 1.5);
      if (!wet) continue;
      p.position.addScaledVector(current(p.position), dt * 0.8);
      const r = Math.hypot(p.position.x, p.position.z) / (TANK.R - 0.15);
      if (r > 1) p.position.set(p.position.x / r, p.position.y, p.position.z / r);
      p.position.y = Math.min(p.position.y, TANK.WATER - 0.02);
    }
    for (const f of fish) {
      let near: THREE.Vector3 | null = null, best = 9;
      for (const p of pellets) {
        const d = p.position.distanceTo(f.pos);
        if (d < 0.42) p.userData.eaten = true;
        else if (d < best && p.position.y < TANK.WATER) [best, near] = [d, p.position];
      }
      f.update(dt, f.i === selected, near, fish, yaw, current(f.pos));
    }
    pellets = pellets.filter((p) => {
      const keep = !p.userData.eaten && p.position.y > 0.4;
      if (!keep) turning.remove(p);
      return keep;
    });
    if ((tick -= dt) < 0) {
      tick = 0.12;
      for (const f of fish) {
        f.speed.push(clamp(f.vel.length() / 0.85, 0, 1));
        if (f.speed.length > 38) f.speed.shift();
      }
    }
  }

  function draw(dt: number) {
    const ease = (rate: number) => (playing ? damp(rate, dt) : 1);
    night += (nightTo - night) * ease(3);
    if (Math.abs(nightTo - night) < 0.004) night = nightTo;
    tint.lerp(tintTo[selected], ease(5));
    hemi.color.copy(DAY.sky).lerp(NIGHT.sky, night);
    hemi.groundColor.copy(DAY.ground).lerp(NIGHT.ground, night);
    hemi.intensity = lerp(1.9, 0.8, night);
    sun.color.copy(DAY.sun).lerp(NIGHT.sun, night);
    sun.intensity = lerp(2.1, 0.6, night);
    garden.lamp.color.setScalar(lerp(0.9, 2, night));
    lamp.intensity = lerp(0.6, 3.4, night);
    fish.forEach((f, i) => {
      glow[i] += ((i === selected ? 1 : 0) - glow[i]) * ease(4);
      f.light.intensity = lerp(0.1, 0.9, night) + glow[i] * lerp(0.4, 2, night);
      f.fish.mat.emissiveIntensity = 0.18 + 0.2 * night + 0.15 * glow[i];
      f.fish.finMat.color.setScalar(lerp(0.95, 0.72 + 0.5 * glow[i], night));
    });
    holo.shapes.forEach((m, i) => (m.visible = i === selected));
    const shape = holo.shapes[selected];
    shape.rotation.y = 0.55 * Math.sin(t * 0.7); // sways, so the picture can always be read
    shape.position.y = 0.05 + 0.04 * Math.sin(t * 1.3);
    holo.u.t.value = tank.u.t.value = garden.time.value = t;
    holo.u.lit.value.copy(tint);
    const bright = tint.r * 0.21 + tint.g * 0.72 + tint.b * 0.07; // pale colours are darkened by day, or they vanish on the light sky
    holo.u.power.value = lerp(0.85 * Math.min(1, 0.3 / bright), 1.75, night);
    tank.u.lit.value.copy(tint);
    cast.color.copy(tint);
    cast.intensity = lerp(0.5, 3, night);
    tank.u.night.value = view.u.night.value = night;
    const stir = (tank.u.stir.value = water.stir);
    garden.floating.position.y = 0.015 * Math.sin(t * 1.1) + 0.05 * stir * Math.sin(t * 5);
    garden.floating.rotation.set(0.035 * stir * Math.sin(t * 4.3), 0, 0.035 * stir * Math.cos(t * 3.7));
    (room.screen.material as THREE.MeshBasicMaterial).color.setScalar(lerp(1, 1.1, night));
    room.draw(opt.cast, selected, fish[selected].speed, t, lerp(1, 1.25, night));
    specks.update(t, dt, water, yaw);
    turning.rotation.y = yaw;
    view.render(scene, camera);
    if (!ready) {
      ready = true;
      opt.onReady();
    }
  }

  function resize() {
    const box = canvas.parentElement!.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const half = VIEW / 2, tall = half * view.size(box.width, box.height, 320);
    Object.assign(camera, { left: -half, right: half, top: tall, bottom: -tall });
    camera.position.set(0, mid + 12 * Math.sin(TILT), 12 * Math.cos(TILT));
    camera.lookAt(0, mid, 0);
    camera.updateProjectionMatrix();
    if (!running()) draw(0);
  }

  const running = () => playing && onScreen && !document.hidden;
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const dt = (now - last) / 1000;
    if (dt < 1 / FPS - 0.004) return;
    last = now;
    const d = Math.min(dt, 0.06);
    if (!drag) yaw += spin * d;
    spin *= Math.exp(-d * 3);
    step(d);
    draw(d);
  }
  function wake() {
    cancelAnimationFrame(raf);
    if (running()) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  }

  /* ---------- pointer: tap a betta or the screen to choose, tap the water to feed, drag to turn, pass through the water to stir it ---------- */
  let drag: { x: number; far: number } | null = null;
  const ray = new THREE.Raycaster();
  function under(e: PointerEvent): { pick: number } | { water: THREE.Vector3 } | null {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera);
    world.updateMatrixWorld();
    const s = ray.intersectObject(room.screen)[0];
    if (s?.uv) {
      const i = room.block(s.uv.x, s.uv.y);
      return i >= 0 && i < fish.length ? { pick: i } : null;
    }
    if (ray.intersectObject(holoHit)[0]) return { pick: (selected + 1) % fish.length };
    const f = ray.intersectObjects(fish.map((x) => x.hit))[0];
    if (f) return { pick: fish.findIndex((x) => x.hit === f.object) };
    const w = ray.intersectObject(glassHit)[0];
    return w ? { water: turning.worldToLocal(w.point.clone()) } : null;
  }
  /** Where the pointer was; the water is pushed from there to where it is now. */
  let was: { x: number; y: number; at: number } | null = null;
  function stir(e: PointerEvent) {
    const from = was;
    was = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    if (!from || !running()) return;
    const dt = (e.timeStamp - from.at) / 1000, dx = e.clientX - from.x, dy = from.y - e.clientY; // scrolling under a resting mouse gives no distance
    if (dt <= 0 || dt > 0.15 || !(dx || dy)) return;
    const b = canvas.getBoundingClientRect(), unit = VIEW / b.width, up = unit / Math.cos(TILT);
    const x = (e.clientX - b.left - b.width / 2) * unit, y = mid + (b.top + b.height / 2 - e.clientY) * up;
    if (Math.abs(x) > TANK.R || y < 0.1 || y > TANK.WATER) return;
    const sx = (dx * unit) / dt, sy = (dy * up) / dt;
    water.stroke(x - dx * unit, y - dy * up, x, y, sx * 0.6, sy * 0.6);
    if (Math.hypot(sx, sy) > 1.5) fizz.add(x, y);
  }
  const events = new AbortController(), on = { signal: events.signal };
  canvas.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, far: 0 };
    was = { x: e.clientX, y: e.clientY, at: e.timeStamp };
  }, on);
  canvas.addEventListener("pointermove", (e) => {
    stir(e);
    if (!drag) {
      canvas.style.cursor = under(e) ? "pointer" : "grab";
      return;
    }
    const dx = e.clientX - drag.x;
    drag.x = e.clientX;
    drag.far += Math.abs(dx);
    if (drag.far > 6) {
      if (!canvas.hasPointerCapture(e.pointerId)) canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
      yaw += dx * 0.008;
      spin = dx * 0.12;
      if (!running()) draw(0);
    }
  }, on);
  canvas.addEventListener("pointerup", (e) => {
    if (drag && drag.far <= 6) {
      const u = under(e);
      if (u && "pick" in u) opt.onSelect(u.pick);
      else if (u && running()) {
        const k = Math.min(1, 1.1 / Math.hypot(u.water.x, u.water.z));
        for (let i = 0; i < 4 && pellets.length < 20; i++) {
          const p = new THREE.Mesh(pelletGeo, pelletMat);
          p.position.set(u.water.x * k + (Math.random() - 0.5) * 0.3, TANK.WATER + 0.15 + i * 0.1, u.water.z * k + (Math.random() - 0.5) * 0.3);
          turning.add(p);
          pellets.push(p);
        }
      }
    }
    drag = null;
  }, on);
  for (const type of ["pointercancel", "pointerleave"] as const) canvas.addEventListener(type, () => (drag = was = null), on);
  document.addEventListener("visibilitychange", wake, on);
  const seen = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    wake();
  });
  seen.observe(canvas);
  const sized = new ResizeObserver(resize);
  sized.observe(canvas.parentElement!);

  for (let i = 0; i < 260; i++) step(1 / 30); // start with the koi already spread out
  resize();
  wake();

  return {
    select(i) {
      selected = i;
      fish[i].left = 0;
      if (!running()) draw(0);
    },
    setNight(v) {
      nightTo = v ? 1 : 0;
      if (!running()) draw(0);
    },
    setPlaying(v) {
      playing = v;
      wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      events.abort();
      seen.disconnect();
      sized.disconnect();
      view.dispose(scene);
      water.map.dispose();
      pelletGeo.dispose();
      pelletMat.dispose();
    },
  };
}
