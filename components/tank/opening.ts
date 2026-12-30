// The opening, about three and a half seconds: water floods a dark window, the four bettas swim past and leave the name
// behind them, then the water drains away and the page is there.
import * as THREE from "three";
import { CAST } from "./cast";
import { makeBetta, makeGarden } from "./models";
import { FAR, makePixelView } from "./pixel";
import { noFlow } from "./water";

const END = 3.6, DRAIN = 2.75, CROSSING = 1.35;
/** When each betta enters; the first and third bring in the two lines of the name. */
const ENTER = [0.62, 0.86, 0.8, 1.0];
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (k: number) => k * k * (3 - 2 * k);
const { lerp } = THREE.MathUtils;

const WATER = {
  uniforms: { t: { value: 0 }, level: { value: 0 }, drain: { value: 0 } },
  head: "uniform float t, level, drain;",
  back: `
    vec2 p = gl_FragCoord.xy/res; float wide = p.x*res.x/res.y, deep = 1. - p.y;
    vec3 water = mix(mix(vec3(.80,.95,1.), vec3(.52,.82,.96), smoothstep(0., .55, deep)), vec3(.20,.52,.82), smoothstep(.45, 1.1, deep));
    water = mix(water, mix(vec3(.12,.29,.58), vec3(.03,.07,.21), smoothstep(-.1, .9, deep)), night);
    float x = wide*4. + p.y*1.6, ray = smoothstep(.5, 1., sin(x*1.3 + t*.4))*.6 + smoothstep(.7, 1., sin(x*3.1 - t*.6))*.5;
    water += mix(vec3(.12,.09,.05), vec3(.06,.12,.20), night) * ray * p.y;
    o = c.a < .5 ? water : mix(o, water, smoothstep(.33, .56, d)*.62); // far things fade into the water
    cover = 1.;`,
  last: `
    float above = p.y - level - .011*sin(wide*9. + t*6.) - .007*sin(wide*19. - t*8.);
    if(above > 0.){ o = mix(vec3(.094,.165,.388), vec3(.039,.071,.188), p.y); cover = 1. - drain; }
    else o = mix(o, vec3(.93,.99,1.), max(step(-.012, above)*.95, smoothstep(-.09, 0., above + dith*.05)*.45));`,
};

/** Bubbles: some rise on their own, the rest are left behind by the bettas. Worked out from the time alone. */
function makeBubbles(from: number, to: number, rows: number[]) {
  const N = 210, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute("seed", new THREE.BufferAttribute(Float32Array.from({ length: N * 4 }, () => Math.random()), 4));
  const u = { t: WATER.uniforms.t, level: { value: 0 }, big: { value: 1 }, ink: { value: new THREE.Color("#f2ffff") }, enter: { value: ENTER }, row: { value: rows } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: u,
    depthTest: false,
    vertexShader: `attribute vec4 seed; uniform float t, level, big, enter[4], row[4]; varying float size;
      void main(){ float x = seed.x, y = fract(seed.y + t*(.16 + .3*seed.z)); bool on = true;
        if(seed.w > .3){ int i = int(mod(floor(seed.w*400.), 4.)); // where and when this betta passed
          float age = t - enter[i] - ${CROSSING.toFixed(2)}*(x - (${from.toFixed(3)}))/${(to - from).toFixed(3)} - .08;
          y = row[i] + (seed.y - .5)*.1 + age*(.05 + .16*seed.z); on = age > 0. && age < .5 + seed.z*.7; }
        x += .006*sin(t*7. + seed.y*30.);
        size = big*(2. + floor(seed.z*seed.z*6.));
        gl_Position = on && y < level - .02 ? vec4(vec2(x, y)*2. - 1., 0., 1.) : vec4(9., 9., 0., 1.); gl_PointSize = size; }`,
    fragmentShader: `uniform vec3 ink; varying float size;
      void main(){ vec2 q = gl_PointCoord - .5; float r = length(q); if(r > .52 || (size > 4. && r < .3 && length(q + vec2(.12, .12)) > .12)) discard; gl_FragColor = vec4(ink, 1.); }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 2;
  return { m, u };
}

/** Sand from edge to edge, so the garden does not look like an island. */
function makeSand() {
  const g = new THREE.PlaneGeometry(26, 9, 90, 30).rotateX(-Math.PI / 2).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const shades = ["#c9b184", "#c2aa7b", "#cfb88b", "#bfa878"];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, 0.16 * Math.sin(x * 1.1 + 1) * Math.cos(z * 0.9) + 0.07 * Math.sin(x * 2.7 + z * 2));
    if (i % 3 === 0) c.set(shades[Math.floor(Math.random() * 4)]);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
}

type Options = {
  night: boolean;
  /** Middle of each line of the name, in px from the top. */
  lines: [number, number];
  /** How far each line is shown (px from the left), and where the water surface is (px from the top). */
  name(shown: [number, number], surface: number): void;
  onStart(): void;
  onOpen(): void;
  onEnd(): void;
};

export function playIntro(canvas: HTMLCanvasElement, opt: Options) {
  const W = canvas.parentElement!.clientWidth, H = canvas.parentElement!.clientHeight, wide = W >= 1024;
  const view = makePixelView(canvas, WATER), ratio = view.size(W, H, wide ? 440 : 300);
  const across = wide ? 8.4 : 4.4, tall = across * ratio, unit = W / across; // px per unit of the world
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-across / 2, across / 2, tall / 2, -tall / 2, 1, FAR);
  camera.position.z = 12;
  view.u.night.value = opt.night ? 1 : 0;

  const hemi = new THREE.HemisphereLight(opt.night ? "#6f8ae0" : "#f2f8ff", opt.night ? "#1c2658" : "#8fa8d0", opt.night ? 1 : 2);
  const sun = new THREE.DirectionalLight(opt.night ? "#8fb0ff" : "#fff3dc", opt.night ? 0.8 : 2);
  sun.position.set(-3, 8, 6);
  scene.add(hemi, sun);

  // the bed of the tank along the bottom, tipped towards the viewer; it stands on the side the name leaves free
  const bed = new THREE.Group(), garden = makeGarden(), more = garden.group.clone();
  garden.floating.visible = false;
  garden.flow.value = noFlow();
  garden.lamp.color.setScalar(opt.night ? 1.5 : 0.9);
  const lamp = new THREE.PointLight("#ffab4a", opt.night ? 2.2 : 0.8, 4, 1.3);
  lamp.position.set(-0.1, 0.8, 0.35);
  garden.group.add(lamp);
  garden.group.scale.setScalar(wide ? 1.35 : 1.15);
  garden.group.position.set(wide ? 2.1 : 0.35, -0.2, -0.6);
  // the same plants again further back, without the chedi, its lights and the lotus
  [more.children[0], more.children[more.children.length - 1], more.children[more.children.length - 2]].forEach((o) => more.remove(o));
  more.scale.setScalar(wide ? 0.72 : 0.7);
  more.rotation.y = 2.4;
  more.position.set(wide ? -2.7 : -1.7, -0.2, -2.2);
  bed.add(garden.group, more, makeSand());
  bed.rotation.x = 0.16;
  bed.position.y = -tall / 2 + 0.45;
  scene.add(bed);

  const [one, two] = opt.lines, apart = Math.max(two - one, unit * 0.8), rows = [one, one - apart, two, two + apart];
  const from = -1.1 / across, to = 1 + 1.3 / across; // out of sight on both sides, as a share of the width
  const fish = Object.values(CAST).map((c) => makeBetta(c));
  fish.forEach((f) => {
    f.mat.emissiveIntensity = opt.night ? 0.42 : 0.22;
    f.finMat.color.setScalar(opt.night ? 1.05 : 0.95);
    scene.add(f.group);
  });
  const bubbles = makeBubbles(from, to, rows.map((y) => 1 - y / H));
  bubbles.u.big.value = wide ? 1.3 : 1;
  if (opt.night) bubbles.u.ink.value.set("#5b86d8").convertLinearToSRGB(); // dim, so the name stays easy to read
  view.front.add(bubbles.m);

  let time = 0, last = 0, raf = 0, open = false;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    time += dt;
    const out = clamp01((time - DRAIN) / (END - DRAIN));
    const level = time < DRAIN ? lerp(-0.05, 1.12, smooth(clamp01(time / 0.95))) : lerp(1.05, -0.05, Math.pow(out, 1.6));
    view.u.t.value = garden.time.value = time;
    view.u.level.value = bubbles.u.level.value = level;
    view.u.drain.value = time < DRAIN ? 0 : 1;

    const at = fish.map((f, i) => {
      const x = lerp(from, to, clamp01((time - ENTER[i]) / CROSSING)), sway = Math.sin(time * 5 + i * 2);
      f.group.position.set((x - 0.5) * across, (0.5 - rows[i] / H) * tall + 0.07 * sway, 3 + (i % 2) * 0.8);
      f.group.rotation.set(0, 0.3 * Math.sin(time * 3 + i * 1.7), 0.09 * Math.cos(time * 5 + i * 2), "YZX");
      f.swim(time * 1.6 + i * 7, 0.95);
      return x * W - 0.3 * unit;
    });
    opt.name([at[0], at[2]], (1 - level) * H);

    view.render(scene, camera);
    if (!dt) opt.onStart();
    if (!open && time > DRAIN) {
      open = true;
      opt.onOpen();
    }
    if (time >= END) {
      cancelAnimationFrame(raf);
      opt.onEnd();
    }
  }
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    view.dispose(scene);
  };
}
