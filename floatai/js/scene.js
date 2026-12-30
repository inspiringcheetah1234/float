// The opening story, in real-time 3D.
// 801 tiles and 16 readable cards drift weightlessly (the mess), are pulled into three plates, and the camera
// lands on the one angle where those plates are exactly the Float mark. Then the mark opens into three layers.
//
// The scene has two inputs only: p (0..1, mess -> mark) and q (0..1, mark -> layers). main.js derives both from scroll.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, ramp, smooth, easeInOut, easeOut, backOut, window4, seeded, hex, mixRgb, rgb } from './util.js';
import * as art from './cards.js';

// ---- Geometry of the logo. The mark is 178 units wide in assets/logo.svg; a plate of side 4 has a diagonal of 5.657. ----
const S = 4;
const UNIT = (S * Math.SQRT2) / 178;
const ELEV = Math.asin(73 / 178);                 // the camera height at which a square plate becomes the logo's diamond
const LOGO_Y = [0, -38, -80.5].map((v) => (v * UNIT) / Math.cos(ELEV));
const LOGO_MID = (-36 * UNIT) / Math.cos(ELEV);   // vertical middle of the whole mark
const PLATES = [{ n: 16, k: 1 }, { n: 16, k: 1 }, { n: 17, k: 67 / 89 }];  // tiles per side, size in the logo
const BAND = 4;                                   // the lower two plates show as an L, four tiles wide
const LOCKUP = 537;                               // full lockup width in logo units

const NIGHT = hex('#081627'), BLUE = hex('#1e73be'), DEEP = hex('#0f2a47');
const col = (h) => new THREE.Color(h);

function roundedBox(seg, r, w = 1, h = 1, d = 1) {
  const n = seg * 2 + 1, geo = new THREE.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed();
  const pos = geo.attributes.position, nor = geo.attributes.normal, half = 0.5 / n;
  const inner = new THREE.Vector3(w, h, d).multiplyScalar(0.5).subScalar(r), v = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); s.set(Math.sign(v.x), Math.sign(v.y), Math.sign(v.z));
    v.set(v.x - s.x * half, v.y - s.y * half, v.z - s.z * half).normalize();
    pos.setXYZ(i, inner.x * s.x + v.x * r, inner.y * s.y + v.y * r, inner.z * s.z + v.z * r);
    nor.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}

export function createScene({ canvas, stage, small }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // A phone screen has fewer pixels to fill than a laptop, so it can draw at its own full sharpness (3x on most phones).
  const sharp = Math.min(devicePixelRatio || 1, small ? 3 : 2), softest = Math.min(sharp, small ? 2 : 1.25);
  let dpr = sharp;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x081627, 8, 34);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);

  // ---- Light: a softbox overhead, a blue wall on the left, a dim floor. Baked once into a reflection map. ----
  {
    const room = new THREE.Scene();
    const wall = (c, i, w, h, x, y, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(i), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
    };
    room.background = col('#0d2440');
    wall('#ffffff', 7, 9, 5, 2, 9, 3); wall('#4fa3ea', 5, 5, 9, -9, 1, 2); wall('#ffffff', 1.6, 4, 4, 8, 2, 6); wall('#1e73be', 1.5, 16, 6, 0, -8, 0);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(room, 0.04).texture; pm.dispose();
    scene.environmentIntensity = 0.85;
  }
  const sun = new THREE.DirectionalLight(0xffffff, 1.45);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 7, bottom: -7, near: 0.5, far: 34 });
  scene.add(sun, sun.target);

  // Material shared by the tiles and the solid plates. uFlat turns it into plain white, which is how the logo is drawn.
  const uFlat = { value: 0 };
  const flatWhite = (m) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uFlat = uFlat;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlat;')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), uFlat);');
    };
    return m;
  };

  // ---- Tiles ----
  const rnd = seeded(20260), tiles = [];
  const palette = ['#ffffff', '#ffffff', '#cfe4f7', '#8fc1ee', '#1e73be', '#1e73be', '#2b5f92', '#1b3e63', '#1b3e63'].map(col);
  /** A resting place in the mess: a wide, deep cloud that keeps clear of the headline. */
  const scatter = (near) => {
    for (;;) {
      const x = (rnd() * 2 - 1) * 13, y = (rnd() * 2 - 1) * 7, z = near ? lerp(-4, 9, rnd()) : lerp(-15, 10, Math.pow(rnd(), 0.8));
      const d = 15 - z, nx = x / (d * 0.64), ny = y / (d * 0.364);
      if (Math.hypot(x, y) < 0.9) continue;                             // leave the camera's own path open
      if (small ? (ny < 0.12 && z > -4) : (nx < 0.12 && Math.abs(ny) < 0.85 && z > -3)) continue;
      return [x, y, z];
    }
  };
  PLATES.forEach(({ n }, j) => {
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const c = scatter(false), big = rnd();
      tiles.push({
        j, hx: (a + 0.5) / n - 0.5, hz: (b + 0.5) / n - 0.5, s: 1 / n,
        inL: j === 0 || a < BAND || b >= n - BAND,
        // how far a tile sits from the visible L: used to fill the plate outwards from it when the mark opens
        fill: j === 0 ? 0 : Math.max(0, Math.min(a - BAND + 1, n - BAND - b)) / (n - BAND),
        c, cr: Math.hypot(c[0], c[2]), ct: Math.atan2(c[2], c[0]),
        dim: [0.12 + big * 0.42, 0.03 + rnd() * 0.09, 0.12 + rnd() * 0.42],
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3)),
        axis: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), spin: (rnd() - 0.5) * 0.5,
        ph: rnd() * 6.3, delay: rnd(), arc: (rnd() - 0.4) * 3, color: palette[(rnd() * palette.length) | 0],
      });
    }
  });
  const tileMat = flatWhite(new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.05 }));
  const mesh = new THREE.InstancedMesh(roundedBox(1, 0.07, 1, 1, 1), tileMat, tiles.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.receiveShadow = true;
  tiles.forEach((t, i) => mesh.setColorAt(i, t.color));
  scene.add(mesh);

  // ---- Solid plates: they fill the hairline gaps between tiles at the moment the mark appears. ----
  const solids = PLATES.map(({ n }, j) => {
    const w = BAND / n, sh = new THREE.Shape();
    // Shape y is flipped to -z when the extrusion is laid flat
    const pts = j === 0 ? [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]] : [[0.5, -0.5], [0.5, w - 0.5], [w - 0.5, w - 0.5], [w - 0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]];
    pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); m.visible = false; scene.add(m); return m;
  });

  // ---- Readable cards ----
  const texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const cards = art.messCards().slice(0, small ? 11 : 16).map(([c, w0], i, all) => {
    const w = w0 * (small ? 0.58 : 1), h = (w * c.height) / c.width;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture(c), transparent: true, side: THREE.DoubleSide, depthWrite: true, alphaTest: 0.4 }));
    // spaced along the camera's way in, so that one after another they drift past close enough to read
    const z = lerp(small ? 8.4 : 10.2, -3.5, i / (all.length - 1)), side = i % 2 ? -1 : 1;
    let x = side * (0.95 + rnd() * 1.5), y = (rnd() * 2 - 1) * 1.35;
    const half = (15 - z) * 0.364;                                          // half the height of the view at this depth
    if (small) { y = half * (0.3 + ((i * 0.37) % 1) * 0.5); x = side * half * (0.06 + rnd() * 0.26); }
    else if (z > 5) { x = 1.7 + rnd() * 2.1; y = (i % 3 - 1) * 1.55; }
    if (!small && z <= 5 && side < 0) y = 0.25 + rnd() * 1.1;             // the caption sits bottom left
    scene.add(m);
    const late = small ? (y - h / 2 - w * 0.12) / half < 0.3 : (x - w / 2) / ((15 - z) * 0.64) < 0.16;   // would sit behind the headline: arrives after it
    return { m, x, y, z, late, rx: (rnd() - 0.5) * 0.4, ry: (rnd() - 0.5) * 0.7 - side * 0.12, rz: (rnd() - 0.5) * 0.45, ph: rnd() * 6, home: tiles[(rnd() * 256) | 0], delay: i / all.length };
  });

  // ---- Dust, for depth ----
  const dust = (() => {
    const n = small ? 160 : 320, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([(rnd() * 2 - 1) * 14, (rnd() * 2 - 1) * 8, lerp(-14, 13, rnd())], i * 3);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const p = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.PointsMaterial({ size: 0.09, map: new THREE.CanvasTexture(c), color: '#8fc1ee', transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(p); return p;
  })();

  // ---- What sits on each layer ----
  const layers = [0, 1, 2].map(() => { const g = new THREE.Group(); scene.add(g); return { g, items: [], blocks: [] }; });
  const side = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 });
  const whiteSide = side('#e8f1f9'), inkSide = side('#0b1f36'), paleSide = side('#a9cdee'), blueSide = side('#1e73be');
  /** A raised block with a drawn face. base = height of whatever it stands on. */
  const put = (j, { x, z, w, d, h = 0.12, base = 0, face, mat = whiteSide }) => {
    const g = new THREE.Group(), b = new THREE.Mesh(roundedBox(2, Math.min(0.045, h / 2.2), w, h, d), mat);
    b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
    if (face) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.07, d - 0.07), new THREE.MeshStandardMaterial({ map: texture(face), roughness: 0.75, envMapIntensity: 0.42 }));
      f.rotation.x = -Math.PI / 2; f.position.y = h + 0.004; f.receiveShadow = true; g.add(f);
    }
    g.position.set(x, base, z); layers[j].g.add(g); layers[j].items.push({ g, y: base });
    return g;
  };
  // 1. What customers see: a site, its products, an ad
  put(0, { x: -0.38, z: -0.2, w: 2.9, d: 3.1, h: 0.1, face: art.siteFace(2.83, 3.03) });
  put(0, { x: 0.48, z: -0.92, w: 0.92, d: 1.05, h: 0.14, base: 0.1, mat: paleSide, face: art.product(0.85, 0.98, 'Kurta', 'Rs 4,900', '#8fc1ee') });
  put(0, { x: -1.35, z: -0.18, w: 0.72, d: 0.27, h: 0.12, base: 0.1, mat: blueSide, face: art.label(0.65, 0.2, 'Shop now', { size: 25 }) });
  ['Shirt|Rs 3,200|#cfe4f7', 'Kameez|Rs 6,500|#1e73be', 'Long kurta|Rs 7,800|#a9cdee'].forEach((s, i) => { const [a, b, c] = s.split('|'); put(0, { x: -1.32 + i * 0.94, z: 0.75, w: 0.84, d: 0.95, h: 0.1, base: 0.1, face: art.product(0.77, 0.88, a, b, c) }); });
  put(0, { x: 1.53, z: 0.72, w: 0.8, d: 1.6, h: 0.3, mat: inkSide, face: art.adFace(0.73, 1.53) });
  // 2. What answers them: one conversation
  [['Salam! Are you open on Sunday?', '2:14 am', 0, -0.4, 2.9, 0.66, -1.44], ['Walaikum salam! Yes, 12 to 11. Which outlet is closest to you?', 'AI receptionist, 2:14 am', 1, 0.3, 3.0, 0.86, -0.56],
    ['DHA. Do you have this in medium?', '2:15 am', 0, -0.4, 2.9, 0.66, 0.36], ['Yes, five left. Shall I keep one for you?', 'AI receptionist, 2:15 am', 1, 0.3, 3.0, 0.86, 1.24],
  ].forEach(([m, t, mine, x, w, d, z]) => put(1, { x, z, w, d, h: mine ? 0.24 : 0.13, mat: mine ? inkSide : whiteSide, face: art.chatFace(w - 0.07, d - 0.07, m, t, mine) }));
  // 3. What runs the place: sales, stock, money, staff
  [0.45, 0.62, 0.5, 0.86, 0.72, 1.05, 1.4].forEach((h, i) => { const g = put(2, { x: -1.56 + i * 0.52, z: -1.35, w: 0.36, d: 0.42, h, mat: i === 6 ? whiteSide : paleSide }); layers[2].blocks.push(g); });
  put(2, { x: 0, z: -0.28, w: 3.5, d: 0.72, h: 0.12, face: art.stockFace(3.43, 0.65) });
  [['Sales today', 'Rs 184,500', 1, -1.04, 1.42], ['To collect', 'Rs 48,000', 0, 0.33, 1.2], ['Staff in', '14 of 15', 0, 1.42, 0.88]].forEach(([a, b, k, x, w]) => put(2, { x, z: 0.98, w, d: 0.88, h: k ? 0.26 : 0.14, mat: k ? inkSide : whiteSide, face: art.kpiFace(w - 0.07, 0.81, a, b, k) }));
  // Signals that run down through the layers: a sale at the top becomes a number at the bottom
  const lanes = [[-1.82, 1.82], [1.86, -1.86], [1.86, 1.86], [-1.86, -1.86]].map(([x, z]) => {
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), new THREE.MeshBasicMaterial({ color: '#8fc1ee', transparent: true, opacity: 0.5, fog: false }));
    const dots = [0, 0.5].map((o) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); scene.add(m); return { m, o }; });
    scene.add(line); return { x, z, line, dots };
  });

  // ---- Per-frame state ----
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Z = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), D = new THREE.Vector3();
  const plateOn = col('#1e73be'), plateOff = col('#123a63');
  let W = 1, H = 1, aspect = 1, lockPx = 0, slow = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  function resize() {
    W = stage.clientWidth; H = stage.clientHeight; aspect = W / H;
    lockPx = Math.min(W * (aspect < 1 ? 0.84 : 0.7), 1040, H * 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = aspect;
  }

  /** Draws one frame. t: seconds. intro: 0..1 time-based opening burst. Returns where the wordmark belongs, in px. */
  function render({ p, q, t, dt, intro }) {
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 4); pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 4);

    // Beats
    const gather = ramp(p, 0.36, 0.68), toIso = easeInOut(ramp(p, 0.42, 0.72));
    const open = easeInOut(ramp(q, 0.0, 0.13));
    const flat = smooth(ramp(p, 0.68, 0.77)) * (1 - smooth(ramp(q, 0, 0.07)));
    const blue = smooth(ramp(p, 0.71, 0.79)) * (1 - smooth(ramp(q, 0.01, 0.13)));
    const f = [window4(q, 0.08, 0.15, 0.32, 0.38), window4(q, 0.32, 0.38, 0.56, 0.62), window4(q, 0.56, 0.62, 0.8, 0.86)];
    const all = smooth(ramp(q, 0.8, 0.88)), focus = f[1] + 2 * f[2] + all;     // which layer the camera is on
    const burst = (1 - easeOut(clamp((intro - 0.14) / 0.86))) * (1 - ramp(p, 0, 0.12)), whole = ramp(burst, 0.93, 1);
    const cam = Math.max(toIso, smooth(ramp(burst, 0.05, 1)));                 // the opening uses the logo's camera angle too

    // Background, shared by the page and the fog
    const bg = mixRgb(mixRgb(NIGHT, DEEP, open * 0.55), BLUE, blue);
    stage.style.setProperty('--bg', rgb(bg)); stage.style.setProperty('--glow', String((1 - blue) * 0.9));
    scene.fog.color.setRGB(bg[0] / 255, bg[1] / 255, bg[2] / 255, THREE.SRGBColorSpace);

    // Camera: everything is expressed as "how tall is the view at the target", so a dolly-zoom is one curve
    const markPx = (lockPx * 178) / LOCKUP;
    const hMess = lerp(10.92, 3.7, smooth(ramp(p, 0.03, 0.44))), hMark = (H * S * Math.SQRT2) / markPx;
    const use = aspect < 1 ? 1 : 0.56, hLayer = Math.max(aspect < 1 ? 9.2 : 5.3, 5.4 / (aspect * use)), hAll = Math.max(10.4, 6.2 / (aspect * use));
    let viewH = Math.exp(lerp(Math.log(hMess), Math.log(hMark), cam));
    viewH = lerp(viewH, lerp(hLayer, hAll, all), open);
    const fov = lerp(lerp(40, 5, easeOut(cam)), 22, open), elev = lerp(lerp(0.02, ELEV, cam), lerp(0.8, 0.52, all), open);
    const dist = viewH / (2 * Math.tan((fov * Math.PI) / 360));
    // gaps between layers once open; layers above the one in focus lift out of the way
    const gap = lerp(2.3, 2.0, all), lift = [f[1] * 3.4 + f[2] * 5.6, f[2] * 3.6, 0];
    const py = [0, 1, 2].map((j) => lerp(LOGO_Y[j], -j * gap + lift[j] * (1 - all), open));
    const lookY = lerp(lerp(0, LOGO_MID, cam), lerp(-focus * gap, -gap, all) + 0.15, open);
    camera.fov = fov; camera.position.set(0, lookY + Math.sin(elev) * dist, Math.cos(elev) * dist); camera.lookAt(0, lookY, 0);
    camera.near = Math.max(0.1, dist - 30); camera.far = dist + 60;
    const hx0 = aspect < 1 ? 0 : burst * W * 0.22, hy0 = aspect < 1 ? -burst * H * 0.2 : 0;   // the opening mark sits beside the headline
    const shiftX = hx0 + lerp(-(179.5 / LOCKUP) * lockPx * easeInOut(ramp(p, 0.72, 0.84)), aspect < 1 ? 0 : W * 0.2, open), shiftY = hy0 + lerp(0, aspect < 1 ? -H * 0.17 : 0, open);
    camera.setViewOffset(W, H, -shiftX, -shiftY, W, H);
    const deep = lerp(-7, 6, Math.max(cam, open)); scene.fog.near = dist + deep; scene.fog.far = dist + deep + 26;
    sun.position.set(-3.5, lookY + 11, 5); sun.target.position.set(0, lookY - 1, 0);

    const yaw = Math.PI / 4 - open * lerp(lerp(0.46, 0.56, clamp(focus)), 0.1, all) + Math.sin(t * 0.35) * 0.025 * open + pointer.x * 0.06 * open;
    Q2.setFromAxisAngle(Y, yaw); const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const flush = Math.max(flat, whole), th = lerp(0.16, 0.004, flush), size = PLATES.map(({ k }) => S * lerp(k, 1, open));
    const lit = [0, 1, 2].map((j) => clamp(Math.max(f[j], all, 1 - open)));

    // Tiles
    for (let i = 0; i < tiles.length; i++) {
      const o = tiles[i], g = smooth(clamp((gather - o.delay * 0.45) / 0.55)), m = Math.max(g, burst > 0 ? smooth(clamp(burst * 1.25 - o.delay * 0.25)) : 0);
      const hx = o.hx * size[o.j], hz = o.hz * size[o.j], X = hx * cy + hz * sy, Zz = -hx * sy + hz * cy;
      if (m >= 0.9999) { P.set(X, py[o.j], Zz); Q.copy(Q2); }
      else {
        const hr = Math.hypot(X, Zz), ha = Math.atan2(Zz, X); let da = ha - o.ct; da = Math.atan2(Math.sin(da), Math.cos(da)) + 1.9;
        const r = lerp(o.cr, hr, m), a = o.ct + da * m, near = (o.c[2] + 15) / 25;
        P.set(Math.cos(a) * r, lerp(o.c[1] + Math.sin(t * 0.5 + o.ph) * 0.22, py[o.j], m) + Math.sin(m * Math.PI) * o.arc, Math.sin(a) * r);
        P.x += (Math.sin(t * 0.33 + o.ph * 2) * 0.2 - pointer.x * 0.9 * near) * (1 - m); P.y += pointer.y * 0.6 * near * (1 - m);
        Q.setFromAxisAngle(o.axis, t * o.spin).multiply(o.q).slerp(Q2, m);
      }
      // tiles outside the L are gone by the time the mark appears, and fill the plate again as it opens
      const vis = o.inL ? 1 : Math.max(1 - ramp(Math.max(gather, burst), 0.55, 0.95), backOut(ramp(open, 0.35 + o.fill * 0.35, 0.6 + o.fill * 0.4)));
      const foot = o.s * size[o.j] * lerp(0.93, 1.004, flush) * Math.max(0.0001, vis);
      Z.set(lerp(o.dim[0], foot, m) * (m < 1 ? Math.max(vis, 0.0001) ** (1 - m) : 1), lerp(o.dim[1], th, m), lerp(o.dim[2], foot, m) * (m < 1 ? Math.max(vis, 0.0001) ** (1 - m) : 1));
      mesh.setMatrixAt(i, M.compose(P, Q, Z));
      mesh.setColorAt(i, C.copy(o.color).lerp(D2C(lit[o.j]), m * m * m));
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    uFlat.value = Math.max(flat, burst > 0.02 ? smooth(burst) : 0);
    solids.forEach((s, j) => { s.visible = flush > 0.55; if (s.visible) { s.position.set(0, py[j], 0); s.quaternion.copy(Q2); s.scale.set(size[j], th * lerp(0.4, 1.05, ramp(flush, 0.55, 1)), size[j]); s.material.color.setScalar(1); } });

    // Cards
    for (const c of cards) {
      const m = smooth(clamp((gather - c.delay * 0.35) / 0.5)), hx = c.home.hx * S, hz = c.home.hz * S, grow = smooth(clamp(intro * 1.6 - 0.5 - c.delay * 0.3)) * (c.late ? smooth(ramp(p, 0.05, 0.14)) : 1);
      c.m.visible = m < 0.98 && grow > 0.01; if (!c.m.visible) continue;
      const float = Math.sin(t * 0.6 + c.ph) * 0.09;
      c.m.position.set(lerp(c.x - pointer.x * 0.35, hx * cy + hz * sy, m), lerp(c.y + float + pointer.y * 0.25, py[0], m) + Math.sin(m * Math.PI) * 1.2, lerp(c.z, -hx * sy + hz * cy, m));
      c.m.rotation.set(lerp(c.rx + float * 0.6, -1.4, m), lerp(c.ry + Math.sin(t * 0.4 + c.ph) * 0.12, yaw, m), lerp(c.rz, 0, m));
      c.m.scale.setScalar(grow * lerp(1, 0.08, easeInOut(m)));
      c.m.material.opacity = smooth(ramp(D.copy(c.m.position).distanceTo(camera.position), 0.5, 1.5));
    }
    dust.material.opacity = 0.7 * (1 - toIso) * Math.min(1, intro * 1.5); dust.visible = dust.material.opacity > 0.01;
    dust.position.set(-pointer.x * 0.5, ((t * 0.12) % 1) * 0.6 + pointer.y * 0.3, 0);

    // Layer contents: blocks land one after another as their layer comes into focus, and stay for the last view
    const shown = [Math.max(f[0], all, ramp(q, 0.1, 0.17)), Math.max(f[1], ramp(q, 0.34, 0.42)), ramp(q, 0.58, 0.66)];
    layers.forEach(({ g, items, blocks }, j) => {
      g.visible = shown[j] > 0.001; if (!g.visible) return;
      g.position.set(0, py[j] + th / 2, 0); g.quaternion.copy(Q2);
      items.forEach((it, i) => {
        const k = clamp((shown[j] * (1 + items.length * 0.12) - i * 0.12) / 0.75), e = k <= 0 ? 0.0001 : Math.max(0.0001, backOut(k));
        it.g.visible = k > 0; it.g.scale.set(lerp(0.6, 1, e), e, lerp(0.6, 1, e)); it.g.position.y = it.y + (1 - easeOut(k)) * 1.3;
      });
      blocks.forEach((b, i) => { b.scale.y *= 1 + Math.sin(t * 1.4 + i * 0.9) * 0.045; });
    });
    const sig = all; lanes.forEach(({ x, z, line, dots }, n) => {
      const X = x * cy + z * sy, Zz = -x * sy + z * cy, top = py[0], len = top - py[2];
      line.visible = sig > 0.01; line.position.set(X, top - len / 2, Zz); line.scale.set(1, len * sig, 1);
      dots.forEach(({ m, o }) => { m.visible = sig > 0.6; m.position.set(X, top - ((t * 0.28 + o + n * 0.23) % 1) * len, Zz); });
    });
    renderer.shadowMap.autoUpdate = open > 0.02;      // toggling castShadow instead would recompile every shader mid-scroll

    renderer.render(scene, camera);

    // If the device really can't keep up (under 24 fps), lower the resolution a step, but never far enough to look blurry.
    // A steady 30 fps doesn't count: that is how phones run in Low Power Mode, and fewer pixels would not change it.
    if (dt > 0.042) slow++; else slow = Math.max(0, slow - 0.5);
    if (slow > 50 && dpr > softest) { dpr = Math.max(softest, dpr * 0.85); slow = 0; resize(); }

    const u = lockPx / LOCKUP;
    return { x: W / 2 - lockPx / 2, y: H / 2 - 72.5 * u, w: lockPx, show: smooth(ramp(p, 0.79, 0.86)) * (1 - smooth(ramp(q, 0, 0.05))) };
  }
  const tmp = new THREE.Color(); const D2C = (k) => tmp.copy(plateOff).lerp(plateOn, k);

  resize();
  // Compile every shader and upload every texture now, on the first frame, so nothing hitches later
  layers.forEach(({ g }) => g.traverse((o) => { if (o.material?.map) renderer.initTexture(o.material.map); }));
  cards.forEach((c) => renderer.initTexture(c.m.material.map));
  render({ p: 1, q: 0.95, t: 0, dt: 0, intro: 1 }); render({ p: 1, q: 0, t: 0, dt: 0, intro: 1 });
  return { render, resize, pointer, renderer, setQuality(v) { dpr = v; resize(); } };
}
