// Draws a scene small and turns it into pixel art. Shared by the tank (scene.ts) and the opening (opening.ts).
import * as THREE from "three";

export const FAR = 30;

type Uniforms = Record<string, THREE.IUniform>;
type Look = {
  /** Extra uniforms, declared by `head`. */
  uniforms?: Uniforms;
  head?: string;
  /** Shader code that moves `at`, the place (in pixels) the picture is read from. */
  bend?: string;
  /** Shader code that paints what is behind the models; sets `o` (colour) and `cover` (0–1). `c.a` is 0 where there is no model, `d` is the depth. */
  back: string;
  /** Shader code that runs after the glow, just before the colours are reduced. */
  last?: string;
};

/** Outlines from depth, soft glow, the background, then fewer colours with an ordered dither. */
const pixelPass = ({ uniforms = {}, head = "", bend = "", back, last = "" }: Look) =>
  new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    uniforms: { img: { value: null }, dep: { value: null }, res: { value: new THREE.Vector2(1, 1) }, night: { value: 0 }, ...uniforms },
    vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `
      uniform sampler2D img, dep; uniform vec2 res; uniform float night;
      ${head}
      vec2 at;
      float D(vec2 o){ return texture2D(dep, (at + o)/res).r; }
      float b2(vec2 a){ a = floor(a); return fract(a.x/2. + a.y*a.y*.75); }
      float b4(vec2 a){ return b2(.5*a)*.25 + b2(a); }
      vec3 srgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); }
      void main(){
        at = gl_FragCoord.xy;
        ${bend}
        vec4 c = texture2D(img, at/res);
        float d = D(vec2(0.)), cover = c.a, dith = b4(gl_FragCoord.xy) - .47;
        float gap = max(max(D(vec2(1.,0.)), D(vec2(-1.,0.))), max(D(vec2(0.,1.)), D(vec2(0.,-1.)))) - d;
        c.rgb *= mix(1., mix(.58, .5, night), step(.3/${FAR.toFixed(1)}, gap));
        vec3 glow = vec3(0.);
        for(int i=0;i<16;i++){ float a = float(i)*2.4, r = 1.5 + float(i)*.62;
          glow += max(texture2D(img, (at + r*vec2(cos(a), sin(a)))/res).rgb - .95, 0.) * (1. - float(i)/18.); }
        glow *= .13;
        vec3 o = srgb(c.rgb);
        ${back}
        o += srgb(glow) * mix(.0, .8, night);
        cover = max(cover, max(glow.r, max(glow.g, glow.b)) * night);
        ${last}
        o = floor(clamp(o, 0., 1.)*15. + .5 + dith*.75)/15.;
        gl_FragColor = vec4(o*cover, cover);
      }`,
  });

export function makePixelView(canvas: HTMLCanvasElement, look: Look) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4) });
  const pass = pixelPass(look), screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pass), screenCam = new THREE.Camera();
  screen.frustumCulled = false;
  pass.uniforms.img.value = target.texture;
  pass.uniforms.dep.value = target.depthTexture;
  const front = new THREE.Scene(); // drawn straight to the canvas: the finished picture, and anything in front of it
  front.add(screen);

  return {
    renderer,
    front,
    u: pass.uniforms as Uniforms,
    /** Fits the canvas to a box and returns height / width. One art pixel is a whole number of device pixels, so the edges stay hard. */
    size(width: number, height: number, across: number) {
      const dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.round((width * dpr) / across));
      const w = Math.ceil((width * dpr) / k), h = Math.ceil((height * dpr) / k);
      renderer.setSize(w, h, false);
      target.setSize(w, h);
      pass.uniforms.res.value.set(w, h);
      canvas.style.width = `${(w * k) / dpr}px`;
      canvas.style.height = `${(h * k) / dpr}px`;
      return h / w;
    },
    render(scene: THREE.Scene, camera: THREE.Camera) {
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(front, screenCam);
    },
    dispose(scene: THREE.Scene) {
      for (const s of [scene, front])
        s.traverse((o) => {
          if (o instanceof THREE.DirectionalLight) o.shadow.map?.dispose();
          if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
          o.geometry.dispose();
          for (const m of [o.material].flat() as THREE.Material[]) {
            if ("map" in m && m.map instanceof THREE.Texture) m.map.dispose();
            m.dispose();
          }
        });
      target.depthTexture?.dispose();
      target.dispose();
      renderer.dispose();
    },
  };
}
