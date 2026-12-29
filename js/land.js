/* A small tortoise and a big mountain, on a winter morning, with a lake that moves when you touch it. One landscape, two views: the foot (top of the page) and the summit (the end). */
import { T, reduce, phone, makeRenderer, drawTex, play, lathe } from './kit.js';

/* ---- noise ---- */
const P = new Uint8Array(512); { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const grad = (h, x, y) => { const a = h / 256 * 6.2832; return Math.cos(a) * x + Math.sin(a) * y; }, fade = t => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t;
function noise(x, y) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = P[(X & 255) + P[Y & 255]], b = P[((X + 1) & 255) + P[Y & 255]], c = P[(X & 255) + P[(Y + 1) & 255]], d = P[((X + 1) & 255) + P[(Y + 1) & 255]], fu = fade(u); return 1.5 * mix(mix(grad(a, u, v), grad(b, u - 1, v), fu), mix(grad(c, u, v - 1), grad(d, u - 1, v - 1), fu), fade(v)); }
const fbm = (x, y, n = 5) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y); x = x * 2.03 + 7; y = y * 2.03 + 3; a *= .5; } return s; };
const ridge = (x, y, n = 7) => { let s = 0, a = .55, w = 1; for (let i = 0; i < n; i++) { let r = 1 - Math.abs(noise(x, y)); r *= r * w; w = Math.min(1, r * 1.6); s += r * a; x = x * 2.05 + 5; y = y * 2.05 + 9; a *= .48; } return s; };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* the one big mountain, and lower neighbours */
const PEAK = [15, -64], TOP = [[16, -64, 24.5, 23], [-34, -92, 15, 27], [52, -88, 18, 24], [-8, -108, 14, 24], [-66, -84, 13, 26], [84, -110, 18, 30]];
function height(x, z) {
  const wx = x + fbm(x * .05, z * .05, 3) * 7, wz = z + fbm(x * .05 + 40, z * .05, 3) * 7; let h = 0;
  for (const [a, b, H, W] of TOP) { const d = Math.hypot(wx - a, (wz - b) * 1.05) / W; h = Math.max(h, H * Math.pow(Math.max(0, 1 - d * .72), 1.55)); }
  return h * (.5 + .66 * ridge(x * .06, z * .06)) + smooth(2, 12, h) * (ridge(x * .21, z * .21, 4) - .5) * 2.2 + fbm(x * .09, z * .09) * 1.5 - 2.5 - 3 * smooth(-46, -30, z);
}
const knoll = (x, z) => .32 * noise(x * .22, z * .3 + 4) + .06 * noise(x * 1.3, z * 1.3) - .02 * x * -1 - Math.pow(Math.max(0, 5 - z), 2) * .34 - Math.pow(Math.max(0, Math.abs(x) - 12), 2) * .02;
/* the summit view stands on a small flat top of rock */
const crown = (x, z) => { const d = Math.hypot(x * .8, (z - 5.4) * 1.1); return .16 * noise(x * .9 + 3, z * .9) + .07 * noise(x * 2.7, z * 2.7) - Math.pow(Math.max(0, d - 1.7), 1.3) * .5 * (.7 + .8 * ridge(x * .3, z * .3, 4)); };

function grid(w, d, nx, nz, cx, cz, fn, paint) {
  const g = new T.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, fn(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const n = g.attributes.normal, c = new Float32Array(p.count * 3), col = new T.Color(); for (let i = 0; i < p.count; i++) { paint(col, p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); col.toArray(c, i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
}
const C = h => new T.Color(h), ROCK = C(0x7d7a87), DARK = C(0x55525f), MOSS = C(0x55704f), HEATHER = C(0x86699f), PALE = C(0xe6e2ec), GRASS = C(0x4f6a48);
function paintFar(c, x, y, z, ny) { const k = fbm(x * .16, z * .16, 4), e = fbm(x * .5, z * .5, 3) * .12; c.copy(DARK).lerp(ROCK, smooth(-.4, .5, k)); c.lerp(MOSS, smooth(.6, .85, ny) * (1 - smooth(1, 6, y + k * 5)) * .8); c.lerp(HEATHER, smooth(.05, .35, fbm(x * .11 + 9, z * .11, 4)) * (1 - smooth(1, 8, y)) * .6); c.lerp(PALE, smooth(.44, .66, ny + e) * (.25 + .75 * smooth(-1, 7, y + k * 6))); }
const paintNear = (c, x, y, z, ny) => { c.set(0x9d98ab).lerp(PALE, .55 + .45 * smooth(-.3, .3, noise(x * .6, z * .6))).lerp(GRASS, .45 * smooth(.15, .5, noise(x * .9, z * .9))); };
const paintTop = (c, x, y, z, ny) => { c.copy(DARK).lerp(ROCK, .5 + .5 * noise(x * 1.3, z * 1.3)); c.lerp(PALE, smooth(.7, .93, ny + .1 * noise(x * 3, z * 3)) * .95); };

const grit = () => { const S = 256, t = drawTex(S, S, g => { const im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = x / S * 8, b = y / S * 8, u = x / S, v = y / S, f = (p, q) => fbm(p, q, 5), h = f(a, b) * (1 - u) * (1 - v) + f(a - 8, b) * u * (1 - v) + f(a, b - 8) * (1 - u) * v + f(a - 8, b - 8) * u * v, k = 128 + h * 230; im.data.set([k, k, k, 255], (y * S + x) * 4); } g.putImageData(im, 0, 0); }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };

/* ---- the tortoise ---- */
export function tortoise() {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const skin = new T.MeshStandardMaterial({ color: 0x8d9078, roughness: .85 }), shellM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), rimM = new T.MeshStandardMaterial({ color: 0x8f8566, roughness: .7 });
  const add = (geo, m, to, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  /* scutes: a row along the spine and one down each side, each a raised plate with a dark seam */
  const s = new T.SphereGeometry(1, 72, 40, 0, Math.PI * 2, 0, Math.PI / 2), p = s.attributes.position, c = new Float32Array(p.count * 3), v = new T.Vector3(), col = new T.Color(), seeds = [];
  for (let i = -2; i <= 2; i++) seeds.push([i * .39, 1, 0]); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) seeds.push([(i - 1.5) * .45, .55, q * .75]); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; seeds.push([Math.cos(a) * 1.05, .02, Math.sin(a) * 1.05]); }
  const sv = seeds.map(q => new T.Vector3(...q).normalize());
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let a = 9, b = 9; for (const q of sv) { const d = v.distanceTo(q); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const e = smooth(0, .14, b - a), k = 1 + .07 * e - .02; p.setXYZ(i, v.x * .5 * k, v.y * .34 * k, v.z * .38 * k); col.set(0x2f3a2c).lerp(new T.Color(0x71835a), e).lerp(new T.Color(0xb0a878), smooth(.26, 0, a) * .55); col.toArray(c, i * 3); }
  s.setAttribute('color', new T.BufferAttribute(c, 3)); s.computeVertexNormals(); add(s, shellM, body, 0, .2);
  const rim = add(new T.TorusGeometry(.5, .035, 10, 60), rimM, body, 0, .205); rim.rotation.x = Math.PI / 2; rim.scale.set(1, .77, 1);
  const under = add(new T.SphereGeometry(.47, 32, 12, 0, 6.3, Math.PI / 2, Math.PI / 2), rimM, body, 0, .2); under.scale.set(1, .2, .74);
  const neck = new T.Group(); neck.position.set(.42, .22, 0); body.add(neck);
  const n = add(new T.CapsuleGeometry(.075, .2, 6, 16), skin, neck, .1, .05); n.rotation.z = -1.0;
  const head = new T.Group(); head.position.set(.24, .14, 0); neck.add(head); add(new T.SphereGeometry(.105, 24, 18), skin, head).scale.set(1.25, .9, .9); add(new T.SphereGeometry(.06, 18, 12), skin, head, .1, -.02).scale.set(1, .8, 1.05);
  const eye = new T.MeshStandardMaterial({ color: 0x111014, roughness: .1 }); for (const q of [-1, 1]) add(new T.SphereGeometry(.02, 12, 10), eye, head, .07, .03, q * .082);
  const tail = add(new T.ConeGeometry(.035, .16, 10), skin, body, -.54, .13); tail.rotation.z = 1.9;
  const legs = [[.3, .25], [.3, -.25], [-.3, .25], [-.3, -.25]].map(([x, z], i) => { const l = new T.Group(); l.position.set(x, .2, z); body.add(l); const m = add(new T.CapsuleGeometry(.075, .12, 6, 14), skin, l, 0, -.1); m.scale.set(1, 1, .9); add(new T.SphereGeometry(.082, 14, 10), skin, l, .015, -.175).scale.set(1.15, .45, 1); l.userData.k = [0, Math.PI, Math.PI * 1.5, Math.PI * .5][i]; return l; });
  g.userData.pose = (w, go, look) => { for (const l of legs) { const a = w + l.userData.k; l.rotation.z = Math.sin(a) * .5 * go; l.position.y = .2 + Math.max(0, Math.cos(a)) * .035 * go; } body.position.y = .025 + Math.sin(w * 2) * .006 * go; body.rotation.x = Math.sin(w) * .035 * go; neck.rotation.z = look * .42 + Math.sin(w * 2) * .03 * go; head.rotation.z = look * .2; };
  g.userData.pose(0, 0, 0); return g;
}

const VIEW = {
  foot: { sky: ['#1c1a29', '#332f49', '#544d6e', '#a79fb9', '#dcd6e0'], fog: 0xaaa3b6, near: 16, far: 150, sun: [-46, 24, -22], sunC: 0xffe6da, power: 4.6, hemi: [0xaeb0d4, 0x5c6466, 1.3], fov: 33 },
  top: { sky: ['#2c2940', '#4d4767', '#7d7596', '#c6bccd', '#ebe4e8'], fog: 0xd3c5cf, near: 8, far: 120, sun: [-34, 16, -40], sunC: 0xffe2c4, power: 4.6, hemi: [0xcfc4e4, 0x5e6e5a, 1.35], fov: 30 }
};

export function land(canvas, view) {
  const V = VIEW[view], foot = view === 'foot', renderer = makeRenderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(V.fov, 1, .1, 400);
  scene.fog = new T.Fog(V.fog, V.near, V.far);
  { const deg = foot ? [0, 3.4, 7, 13, 24] : [0, 4, 9, 14, 24], tex = drawTex(8, 1024, (g, w, h) => { const f = g.createLinearGradient(0, h / 2, 0, 0); [...V.sky].reverse().forEach((c, i) => f.addColorStop(deg[i] / 90, c)); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = V.sky[4]; g.fillRect(0, h / 2, w, h / 2); }); scene.add(new T.Mesh(new T.SphereGeometry(330, 32, 256), new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, toneMapped: false, depthWrite: false }))); }
  scene.add(new T.HemisphereLight(...V.hemi)); const fill = new T.DirectionalLight(0xd9cdf0, foot ? .9 : 1.1); fill.position.set(-6, 7, 16); scene.add(fill);
  const sun = new T.DirectionalLight(V.sunC, V.power); sun.position.set(...V.sun).add(new T.Vector3(8, 0, -60)); sun.target.position.set(8, 0, -60); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 50, bottom: -50, near: 1, far: 190 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .25; sun.shadow.radius = 3; scene.add(sun, sun.target); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const bump = grit(), stone = (rep, deep = 2.6) => { const t = bump.clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, bumpMap: t, bumpScale: deep }); };
  const N = phone ? 230 : 420, far = new T.Mesh(grid(210, 104, N, Math.round(N * .62), 4, -78, height, paintFar), stone(26)); far.castShadow = far.receiveShadow = true; scene.add(far); if (!foot) far.position.set(6, -17, -6);
  const ground = foot ? knoll : crown, near = new T.Mesh(foot ? grid(34, 13, 220, 90, 0, 7.5, knoll, paintNear) : grid(15, 11, 190, 140, 0, 4, crown, paintTop), stone(foot ? 30 : 5, foot ? .5 : 1.6)); scene.add(near);

  /* grass and heather on the near ground, moved by the wind */
  const wind = { value: 0 }, blade = new T.ConeGeometry(.0085, 1, 3, 3).translate(0, .5, 0), M = foot ? (phone ? 7000 : 17000) : 2600; { const n = blade.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); const q = blade.attributes.position, bc = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) bc.fill(.5 + .65 * q.getY(i), i * 3, i * 3 + 3); blade.setAttribute('color', new T.BufferAttribute(bc, 3)); }
  const bm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide }); bm.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*.9+instanceMatrix[3][2]*.6; transformed.x+=position.y*position.y*(sin(wind+ph)*.09+sin(wind*2.3+ph*2.)*.035); transformed.xz*=1.-position.y*.0;'); };
  const grass = new T.InstancedMesh(blade, bm, M), o = new T.Object3D(), c = new T.Color(); let k = 0, seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < M * 12 && k < M; i++) {
    const x = foot ? (R() - .5) * 26 : (R() - .5) * 9, z = foot ? 4 + R() * 7 : 3 + R() * 5, y = ground(x, z), clump = noise(x * .9, z * .9); if (R() > .22 + clump * 1.5 || (!foot && y < -1.3)) continue;
    const path = foot ? smooth(.12, .5, Math.abs(z - 6 - .3 * Math.sin(x * .5))) : smooth(.3, .9, Math.hypot(x, z - 5.4)), h = (foot ? .09 + R() * .15 + Math.max(0, clump) * .2 : .06 + R() * .1) * (.25 + .75 * path);
    o.position.set(x, y - .01, z); o.rotation.set((R() - .5) * .7, R() * 6, (R() - .5) * .7); o.scale.set(1, h, 1); o.updateMatrix(); grass.setMatrixAt(k, o.matrix); const frost = R() < .45, heather = noise(x * .55 + 20, z * .55) > .12 && R() < .6; c.set(heather ? 0x9f8fba : frost ? 0xb9c2bd : 0x71856a).offsetHSL((R() - .5) * .03, 0, (R() - .5) * .1); grass.setColorAt(k++, c);
  }
  grass.count = k; grass.frustumCulled = false; scene.add(grass);
  const rocks = foot ? [[-3.4, 5.2, .3], [-2.9, 5.5, .14], [4.4, 4.7, .3], [4.9, 5, .16], [-5.4, 4.6, .4]] : [[-1.5, 5.1, .2], [1.35, 5.9, .13], [1.7, 5.2, .26]];
  for (const [x, z, r] of rocks) { const g = new T.IcosahedronGeometry(1, 5), p = g.attributes.position, cc = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), q = 1 + .34 * noise(a * 1.4 + x * 3, b * 1.4 + d) + .1 * noise(a * 4, d * 4 + b * 3); p.setXYZ(i, a * q * 1.25, b * q * .75, d * q); paintTop(c, a * 2 + x, 0, d * 2, b > .55 ? .98 : .5); c.toArray(cc, i * 3); } g.setAttribute('color', new T.BufferAttribute(cc, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, stone(2)); m.scale.setScalar(r); m.position.set(x, ground(x, z) + r * .25, z); scene.add(m); }

  /* mist lying in the valley */
  const soft = drawTex(256, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = w * (.22 + .56 * ((i * .618) % 1)), y = h * (.4 + .2 * ((i * .37) % 1)), r = h * (.18 + .2 * ((i * .73) % 1)), f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(255,255,255,.2)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); } });
  const mist = Array.from({ length: foot ? 15 : 24 }, (_, i) => { const u = (i * .618) % 1, d = foot ? 26 + i * 5 : 5 + i * 4.6, m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: soft, color: foot ? 0xd2c8d6 : 0xf2e8ea, transparent: true, depthWrite: false, opacity: foot ? .42 : .8, fog: false })), w = 20 + d * 1.1; m.scale.set(w, w * (foot ? .2 : .3), 1); m.position.set((u - .5) * (24 + d * 1.1), foot ? -.9 + d * .034 : -3.4 - d * .11, -d); m.userData = { x: m.position.x, s: .1 + u * .16, k: u * 6 }; m.renderOrder = 100 - i; scene.add(m); return m; });
  if (foot) { const pts = new Float32Array(150 * 3); for (let i = 0; i < 150; i++) { const a = (R() - .5) * 1.5, b = .2 + R() * .3; pts.set([Math.sin(a) * 300, Math.sin(b) * 300 + 14, -Math.cos(a) * 300], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pts, 3)); scene.add(new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: .5, fog: false }))); }

  /* the lake: a real mirror, bent by slow waves and by rings where the pointer or a finger goes */
  const LEVEL = -1.7, rings = Array.from({ length: 10 }, () => new T.Vector4(0, 0, -99, 0)); let water, mirror, eye2, ringAt = 0;
  if (foot) {
    mirror = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: phone ? 0 : 2 }); eye2 = new T.PerspectiveCamera();
    water = new T.Mesh(new T.PlaneGeometry(260, 90).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { map: { value: mirror.texture }, proj: { value: new T.Matrix4() }, time: { value: 0 }, rings: { value: rings }, fogC: { value: new T.Color(V.fog) }, deep: { value: new T.Color(0x3a3654) } },
      vertexShader: 'uniform mat4 proj; varying vec4 vP; varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vP=proj*w; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform sampler2D map; uniform float time; uniform vec4 rings[10]; uniform vec3 fogC, deep; varying vec4 vP; varying vec3 vW;
        vec2 wave(vec2 p, vec2 d, float f, float s){ return d*cos(dot(p,d)*f+time*s); }
        void main(){ vec2 p=vW.xz, n=vec2(0.); float dist=length(vW-cameraPosition);
          n+=wave(p,vec2(.8,.6),1.1,.5)*.35+wave(p,vec2(-.35,.94),1.9,.7)*.3+wave(p+n*.6,vec2(.97,-.24),3.3,.9)*.2+wave(p-n*.4,vec2(.1,1.),5.1,1.3)*.16;
          n*=.0075*smoothstep(2.,14.,dist)+.004; float shine=0.;
          for(int i=0;i<10;i++){ vec2 q=p-rings[i].xy; q.y*=.8; float a=time-rings[i].z, d=length(q)+.001, e=d-a*2.6; float k=rings[i].w*exp(-e*e*.9)*exp(-a*.75)*step(0.,a); float w=cos(e*4.2)*k; n+=q/d*w*.045; shine+=w*k; }
          vec2 uv=vP.xy/vP.w; uv+=vec2(n.x,n.y*1.9); vec3 r=texture2D(map,uv).rgb;
          float fres=mix(.62,.97,smoothstep(5.,34.,dist)); vec3 c=mix(deep,r,fres); c+=vec3(.9,.86,1.)*max(0.,shine)*.09; c=mix(c,fogC,smoothstep(30.,95.,dist)*.5);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    water.position.set(0, LEVEL, -40); scene.add(water);
    const ray = new T.Raycaster(), hit = new T.Vector3(), flat = new T.Plane(new T.Vector3(0, 1, 0), -LEVEL), v2 = new T.Vector2(); let last = 0, lx = 0, lz = 0;
    const touch = (e, big) => { const q = canvas.getBoundingClientRect(); if (e.clientY > q.bottom || reduce) return; v2.set((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2); ray.setFromCamera(v2, cam); if (!ray.ray.intersectPlane(flat, hit) || hit.z < -38 || hit.z > 4) return; if (!big && (t - last < .16 || Math.hypot(hit.x - lx, hit.z - lz) < .5)) return; last = t; lx = hit.x; lz = hit.z; rings[ringAt++ % 10].set(hit.x, hit.z, t, big ? 1.5 : .6); };
    addEventListener('pointermove', e => touch(e, false), { passive: true }); addEventListener('pointerdown', e => touch(e, true), { passive: true });
  }
  const clip = new T.Plane(new T.Vector3(0, 1, 0), -LEVEL + .02), fwd = new T.Vector3();
  function reflect() {
    cam.updateMatrixWorld(); eye2.projectionMatrix.copy(cam.projectionMatrix); eye2.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    cam.getWorldDirection(fwd); eye2.position.copy(cam.position); eye2.position.y = 2 * LEVEL - cam.position.y; eye2.up.set(0, 1, 0).applyQuaternion(cam.quaternion); eye2.up.y *= -1; eye2.lookAt(eye2.position.x + fwd.x, eye2.position.y - fwd.y, eye2.position.z + fwd.z); eye2.updateMatrixWorld();
    water.material.uniforms.proj.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(eye2.projectionMatrix).multiply(eye2.matrixWorldInverse); water.material.uniforms.time.value = t;
    const off = [water, near, grass, small, snow]; off.forEach(o => (o.visible = false)); renderer.clippingPlanes = [clip]; renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, eye2); renderer.setRenderTarget(null); renderer.clippingPlanes = []; off.forEach(o => (o.visible = true));
  }

  /* snowfall */
  const F = phone ? 260 : 620, fp = new Float32Array(F * 3), fv = Array.from({ length: F }, (_, i) => { fp.set([(R() - .5) * 26, R() * 11 - 2, 11 - R() * 26], i * 3); return [.25 + R() * .4, R() * 6.28, .1 + R() * .25]; }), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(fp, 3));
  const snow = new T.Points(sg, new T.PointsMaterial({ map: drawTex(32, 32, g => { const f = g.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(.4, 'rgba(255,255,255,.7)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 32, 32); }), size: .07, transparent: true, depthWrite: false, opacity: .85, fog: false })); snow.frustumCulled = false; scene.add(snow);
  function fall(dt) { for (let i = 0; i < F; i++) { const v = fv[i]; fp[i * 3 + 1] -= v[0] * dt; fp[i * 3] += Math.sin(t * .5 + v[1]) * v[2] * dt + .08 * dt; if (fp[i * 3 + 1] < -2) { fp[i * 3 + 1] = 9; fp[i * 3] = (R() - .5) * 26; } } sg.attributes.position.needsUpdate = true; }

  const small = tortoise(); scene.add(small); const blob = new T.Mesh(new T.PlaneGeometry(1.7, 1.15), new T.MeshBasicMaterial({ map: drawTex(64, 64, (g, w) => { const f = g.createRadialGradient(32, 32, 4, 32, 32, 32); f.addColorStop(0, 'rgba(18,14,28,.75)'); f.addColorStop(1, 'rgba(18,14,28,0)'); g.fillStyle = f; g.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false })); blob.rotation.x = -Math.PI / 2; small.add(blob); blob.position.y = .03;
  const S = foot ? .5 : .62; small.scale.setScalar(S);
  let t = 0, px = 0, py = 0, mx = 0, my = 0, tall = false, D = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });
  function place() {
    const roll = foot ? Math.min(1, scrollY / innerHeight) : 0;
    if (foot) { /* it walks a while, stops, looks up at the mountain, and carries on */
      const cyc = t % 26, w = cyc < 19 ? cyc : 19, n = Math.floor(t / 26), go = smooth(0, 1, cyc) * (1 - smooth(18, 19, cyc)), look = smooth(19, 21, cyc) * (1 - smooth(24.5, 26, cyc)), from = tall ? -.1 : .9, x = Math.min(from + (n * 19 + w) * .045 + roll * .6, tall ? 1.1 : 3.6), stop = x >= (tall ? 1.1 : 3.6), z = 6 + .3 * Math.sin(x * .5), y = ground(x, z);
      small.position.set(x, y, z); small.rotation.set(0, .32, Math.atan2(ground(x + .3, z) - ground(x - .3, z), .6)); small.userData.pose(x * 26, stop ? 0 : go, stop ? 1 : look);
    } else { small.position.set(tall ? 0 : .55, ground(tall ? 0 : .55, 5.4), 5.4); small.rotation.set(0, .5, 0); small.userData.pose(0, 0, .75 + Math.sin(t * .5) * .1); }
    px += (mx - px) * .03; py += (my - py) * .03;
    if (foot) { cam.position.set((tall ? .25 : 0) + px * .7, 1.9 + roll * 1.2 - py * .15, (tall ? 15.4 : 14.2) - roll * .8); cam.lookAt((tall ? 4.6 : 0) + px * .5, 1.9 + D, -20); }
    else { cam.position.set(px * .8, .95 - py * .2, tall ? 14.5 : 12.6); cam.lookAt(px * .3, .95 + D, 0); }
  }
  function draw() { wind.value = t * 1.3; for (const m of mist) m.position.x = m.userData.x + Math.sin(t * .05 * (1 + m.userData.s) + m.userData.k) * 3; place(); if (foot) reflect(); renderer.render(scene, cam); }
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); if (mirror) { const q = renderer.getPixelRatio() * (phone ? .5 : .6); mirror.setSize(Math.round(w * q), Math.round(h * q)); } cam.aspect = w / h; tall = cam.aspect < .8; cam.fov = tall ? 34 : V.fov; D = foot ? (tall ? 1.2 : -.1) : (tall ? .9 : .55); cam.updateProjectionMatrix(); }
  size(); if (reduce) t = foot ? 21.5 : 0; draw(); canvas.classList.add('on');
  new ResizeObserver(() => { size(); draw(); }).observe(canvas);
  play(canvas, renderer, dt => { t += dt; fall(dt); draw(); });
  return { ring: (x, z, a) => rings[ringAt++ % 10].set(x, z, t - a, 1.5), set: v => { t = v; draw(); }, scene, cam };
}
