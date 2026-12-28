import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

// BASE_URL keeps the model and decoder paths valid under a sub-path
// (for example on GitHub Pages: /ParkEase/website/).
const BASE_URL = import.meta.env.BASE_URL;
const CAR_MODEL_URL = `${BASE_URL}models/ferrari.glb`;
const CAR_LENGTH = 4.45;

// One row of bays. The car sits in A-04.
const BAY_STATUS = {
  free: { color: 0x2ee6a6, emissive: 3.0, glow: 0.5 },
  reserved: { color: 0x4d9fff, emissive: 2.2, glow: 0.36 },
  occupied: { color: 0xff5d52, emissive: 0.8, glow: 0.14 },
  you: { color: 0x5cc8ff, emissive: 1.8, glow: 0.2 },
};

const BAYS = [
  { code: 'A-01', x: -8.1, status: 'occupied' },
  { code: 'A-02', x: -5.4, status: 'free' },
  { code: 'A-03', x: -2.7, status: 'free' },
  { code: 'A-04', x: 0, status: 'you' },
  { code: 'A-05', x: 2.7, status: 'free' },
  { code: 'A-06', x: 5.4, status: 'occupied' },
  { code: 'A-07', x: 8.1, status: 'free' },
  { code: 'A-08', x: 10.8, status: 'reserved' },
];

// Camera path. Each key frame is a beat in the page story, pinned to the
// scroll position of its section (at = page scroll progress).
const KEYFRAMES = [
  { at: 0.0, p: [8.6, 2.25, 10.2], t: [0.4, 0.85, 0] }, // hero wide
  { at: 0.135, p: [5.4, 1.3, 7.0], t: [0.2, 0.85, 0] }, // story: three-quarter
  { at: 0.27, p: [6.9, 1.0, 2.5], t: [0.9, 0.7, 0] }, // how: front, headlights
  { at: 0.41, p: [0.6, 9.0, 11.0], t: [-3.3, 0.2, 0] }, // bays: high over A-04 and A-05, right of the bay card
  { at: 0.56, p: [-7.4, 1.4, 5.6], t: [0.2, 0.9, 0] }, // operators: rear three-quarter
  { at: 0.69, p: [-10.6, 5.4, 13.2], t: [1.4, 0.5, -0.4] }, // region: wide over the full row
  { at: 0.86, p: [-2.4, 4.6, 13.5], t: [2.6, 0.5, 0] }, // close: pull back
];

function makeAsphaltTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e131c';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 24000; i += 1) {
    const v = 16 + Math.random() * 46;
    ctx.fillStyle = `rgba(${v},${v + 4},${v + 10},${0.25 + Math.random() * 0.45})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 1.7, 1 + Math.random() * 1.7);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeRoughnessTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a8a8a8';
  ctx.fillRect(0, 0, size, size);
  // Wet patches: dark = glossy.
  for (let i = 0; i < 26; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 26 + Math.random() * 86;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(24,24,24,0.92)');
    g.addColorStop(0.55, 'rgba(40,40,40,0.55)');
    g.addColorStop(1, 'rgba(168,168,168,0)');
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.45 + Math.random() * 0.5);
    ctx.translate(-x, -y);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 8000; i += 1) {
    const v = 110 + Math.random() * 120;
    ctx.fillStyle = `rgba(${v},${v},${v},0.25)`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function makeHorizonTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, 'rgba(46,110,180,0.55)');
  g.addColorStop(0.35, 'rgba(26,62,120,0.28)');
  g.addColorStop(1, 'rgba(5,8,15,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildCar(glowTex) {
  const car = new THREE.Group();

  const paint = new THREE.MeshPhysicalMaterial({
    color: 0x0e3359,
    metalness: 0.62,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.07,
    envMapIntensity: 0.85,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x04070d,
    metalness: 0.45,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.7,
  });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, metalness: 0.1, roughness: 0.85 });
  const rim = new THREE.MeshStandardMaterial({ color: 0xc8d2de, metalness: 0.95, roughness: 0.22, envMapIntensity: 1.4 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xd8ecff, emissiveIntensity: 3.6, roughness: 0.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x330607, emissive: 0xff2d2d, emissiveIntensity: 3.4, roughness: 0.3 });

  // Body: a rounded side profile, extruded across the width.
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-2.18, 0.34);
  bodyShape.lineTo(2.12, 0.34);
  bodyShape.quadraticCurveTo(2.32, 0.42, 2.26, 0.72);
  bodyShape.quadraticCurveTo(2.2, 0.9, 1.5, 0.94);
  bodyShape.lineTo(0.95, 0.96);
  bodyShape.quadraticCurveTo(0.6, 1.0, 0.32, 1.32);
  bodyShape.quadraticCurveTo(0.1, 1.42, -0.2, 1.42);
  bodyShape.lineTo(-0.9, 1.4);
  bodyShape.quadraticCurveTo(-1.35, 1.36, -1.78, 1.04);
  bodyShape.lineTo(-2.1, 0.98);
  bodyShape.quadraticCurveTo(-2.26, 0.95, -2.26, 0.7);
  bodyShape.lineTo(-2.18, 0.34);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.78,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.09,
    bevelSegments: 4,
    curveSegments: 16,
  });
  bodyGeo.translate(0, 0, -0.89);
  const body = new THREE.Mesh(bodyGeo, paint);
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Glass canopy: wider than the body shell so it shows as a dark glass roof.
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(1.04, 1.0);
  cabinShape.lineTo(0.36, 1.38);
  cabinShape.quadraticCurveTo(0.1, 1.48, -0.2, 1.48);
  cabinShape.lineTo(-0.9, 1.46);
  cabinShape.lineTo(-1.74, 1.08);
  cabinShape.closePath();
  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.84,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  cabinGeo.translate(0, 0, -0.92);
  const canopy = new THREE.Mesh(cabinGeo, glassMat);
  car.add(canopy);

  // Wheels.
  const tireGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.26, 32);
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.225, 0.225, 0.275, 24);
  rimGeo.rotateX(Math.PI / 2);
  for (const x of [-1.38, 1.4]) {
    for (const z of [-0.88, 0.88]) {
      const wheel = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, rubber);
      tire.castShadow = true;
      wheel.add(tire, new THREE.Mesh(rimGeo, rim));
      wheel.position.set(x, 0.37, z);
      car.add(wheel);
    }
  }

  // Light bars.
  const headBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 1.26), headMat);
  headBar.position.set(2.29, 0.79, 0);
  car.add(headBar);

  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, 1.3), tailMat);
  tailBar.position.set(-2.3, 0.88, 0);
  car.add(tailBar);

  // Headlight glow sprites and tail glow.
  for (const z of [-0.52, 0.52]) {
    const spriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xd8ecff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.set(2.36, 0.79, z);
    sprite.scale.setScalar(1.5);
    car.add(sprite);

    // Spot light for each headlight.
    const spot = new THREE.SpotLight(0xd9ecff, 55, 28, 0.42, 0.72, 1.4);
    spot.position.set(2.35, 0.76, z);
    spot.target.position.set(14, 0.05, z * 2.4);
    car.add(spot, spot.target);

    // Faint volumetric cone so the beam reads in the haze.
    const coneGeo = new THREE.ConeGeometry(1.15, 8, 28, 1, true);
    coneGeo.rotateZ(Math.PI / 2);
    coneGeo.translate(4, 0, 0);
    const cone = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: 0xcfe6ff,
        transparent: true,
        opacity: 0.032,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      })
    );
    cone.position.set(2.3, 0.76, z);
    cone.rotation.y = z > 0 ? -0.13 : 0.13;
    cone.rotation.z = -0.04;
    car.add(cone);
  }

  const tailGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff3b3b,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tailGlow.position.set(-2.38, 0.88, 0);
  tailGlow.scale.set(2.4, 1.1, 1);
  car.add(tailGlow);

  // Teal underglow.
  const underLight = new THREE.PointLight(0x2ee6a6, 5, 4.5, 1.6);
  underLight.position.set(0, 0.12, 0);
  car.add(underLight);

  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 3.2),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0x2ee6a6,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.02;
  car.add(pool);

  return car;
}

function buildDeck(scene, { asphaltTex, roughTex, glowTex, horizonTex }) {
  // Ground.
  asphaltTex.repeat.set(9, 9);
  roughTex.repeat.set(9, 9);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshStandardMaterial({
      color: 0x10151f,
      map: asphaltTex,
      roughnessMap: roughTex,
      roughness: 1,
      metalness: 0.35,
      envMapIntensity: 0.9,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Bay markings.
  const lineMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b6, roughness: 0.7, metalness: 0.1 });
  const lineGeo = new THREE.BoxGeometry(0.07, 0.012, 5.0);
  const backGeo = new THREE.BoxGeometry(2.58, 0.012, 0.07);
  const pulses = [];

  for (let i = 0; i < BAYS.length; i += 1) {
    const bay = BAYS[i];
    const style = BAY_STATUS[bay.status];

    for (const side of [-1.28, 1.28]) {
      const line = new THREE.Mesh(lineGeo, lineMat);
      line.position.set(bay.x + side, 0.012, 0);
      scene.add(line);
    }
    const back = new THREE.Mesh(backGeo, lineMat);
    back.position.set(bay.x, 0.012, -2.5);
    scene.add(back);

    // Status strip at the open end of each bay.
    const stripMat = new THREE.MeshStandardMaterial({
      color: style.color,
      emissive: style.color,
      emissiveIntensity: style.emissive,
      roughness: 0.4,
    });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.03, 0.16), stripMat);
    strip.position.set(bay.x, 0.02, 2.42);
    scene.add(strip);

    // Light pool on the wet deck.
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 1.7),
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color: style.color,
        transparent: true,
        opacity: style.glow,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(bay.x, 0.016, 2.3);
    scene.add(glow);

    pulses.push({
      status: bay.status,
      glowMat: glow.material,
      stripMat,
      baseGlow: style.glow,
      baseEmissive: style.emissive,
      phase: i * 0.9,
    });
  }

  // Barrier wall behind the bays.
  const concrete = new THREE.MeshStandardMaterial({ color: 0x161d2a, roughness: 0.92, metalness: 0.05 });
  const barrier = new THREE.Mesh(new THREE.BoxGeometry(46, 1.1, 0.2), concrete);
  barrier.position.set(2, 0.55, -4.4);
  barrier.castShadow = true;
  barrier.receiveShadow = true;
  scene.add(barrier);

  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(46, 0.05, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xcfe4ff, emissive: 0x7fb2ff, emissiveIntensity: 1.2, roughness: 0.4 })
  );
  rail.position.set(2, 1.12, -4.4);
  scene.add(rail);

  // Pillars.
  const pillarGeo = new THREE.BoxGeometry(0.52, 4.8, 0.52);
  for (const x of [-10.8, -5.4, 0, 5.4, 10.8, 16.2]) {
    const pillar = new THREE.Mesh(pillarGeo, concrete);
    pillar.position.set(x, 2.4, -3.6);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    scene.add(pillar);
  }

  // Overhead light bars.
  const barMat = new THREE.MeshStandardMaterial({ color: 0xdbe9ff, emissive: 0xbcd6ff, emissiveIntensity: 3.4, roughness: 0.4 });
  for (const x of [-8.1, -2.7, 2.7, 8.1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 0.22), barMat);
    bar.position.set(x, 4.35, -2.6);
    scene.add(bar);
  }

  // Far city silhouettes.
  const cityMat = new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.95, metalness: 0 });
  for (let i = 0; i < 46; i += 1) {
    const w = 2 + Math.random() * 4;
    const h = 5 + Math.random() * 18;
    const d = 2 + Math.random() * 3;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cityMat);
    b.position.set(-46 + Math.random() * 92, h / 2 - 0.5, -24 - Math.random() * 22);
    scene.add(b);
  }

  // City bokeh lights.
  const COUNT = 280;
  const pos = new Float32Array(COUNT * 3);
  const col = new Float32Array(COUNT * 3);
  const palette = [
    new THREE.Color(0xffd9a0),
    new THREE.Color(0x8fbcff),
    new THREE.Color(0xffffff),
    new THREE.Color(0x2ee6a6),
  ];
  for (let i = 0; i < COUNT; i += 1) {
    pos[i * 3] = -50 + Math.random() * 100;
    pos[i * 3 + 1] = 1.5 + Math.random() * 20;
    pos[i * 3 + 2] = -48 + Math.random() * 23;
    const c = palette[Math.floor(Math.random() * palette.length)];
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  const bokehGeo = new THREE.BufferGeometry();
  bokehGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  bokehGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const bokeh = new THREE.Points(
    bokehGeo,
    new THREE.PointsMaterial({
      size: 0.9,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      fog: false,
    })
  );
  scene.add(bokeh);

  // Horizon haze.
  const horizon = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 34),
    new THREE.MeshBasicMaterial({
      map: horizonTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  horizon.position.set(0, 9, -56);
  scene.add(horizon);

  // Dust motes in the light.
  const DUST = 460;
  const dpos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i += 1) {
    dpos[i * 3] = -14 + Math.random() * 30;
    dpos[i * 3 + 1] = 0.2 + Math.random() * 5.5;
    dpos[i * 3 + 2] = -6 + Math.random() * 14;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      size: 0.045,
      map: glowTex,
      color: 0xbcd6ff,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  scene.add(dust);

  return { pulses, dust };
}

// Real GLB car (Ferrari 458 model by vicent091036, from the three.js examples).
// Clone it, fit it to the bay, repaint it, and add the lights we control.
function buildModelCar(source, glowTex, { paintColor, headlights }) {
  const wrap = new THREE.Group();
  const model = source.clone(true);

  // Put the long axis on X.
  let box = new THREE.Box3().setFromObject(model);
  let size = box.getSize(new THREE.Vector3());
  if (size.z > size.x) {
    model.rotation.y = Math.PI / 2;
    model.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(model);
    size = box.getSize(new THREE.Vector3());
  }

  // Centre it, sit it on the deck, and scale it to the bay length.
  const center = box.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -box.min.y, -center.z);
  const inner = new THREE.Group();
  inner.add(model);
  inner.scale.setScalar(CAR_LENGTH / size.x);
  // The model's nose points down -X. Turn it so every car faces +X (the gate).
  inner.rotation.y = Math.PI;
  wrap.add(inner);

  const paint = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    metalness: 0.62,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.05,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x03050a,
    metalness: 0.35,
    roughness: 0.09,
    clearcoat: 0.6,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.45,
  });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xb9c4d2, metalness: 0.95, roughness: 0.24, envMapIntensity: 1.3 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, metalness: 0.1, roughness: 0.85 });
  // Smoked headlight covers. The raw model ships them as pale grey glass,
  // which turns into a white blob under the night lights.
  const lens = new THREE.MeshPhysicalMaterial({ color: 0x121c2a, metalness: 0.55, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1 });
  const tailLens = new THREE.MeshStandardMaterial({ color: 0x2a0607, emissive: 0xff2d2d, emissiveIntensity: 1.2, roughness: 0.25, metalness: 0.3 });
  const darkTrim = new THREE.MeshStandardMaterial({ color: 0x11141b, metalness: 0.35, roughness: 0.62 });

  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const n = (o.name || '').toLowerCase();
    if (n.includes('body') || n.includes('blue')) o.material = paint;
    else if (n.includes('lights_red')) o.material = tailLens;
    else if (n.includes('interior') || n.includes('carpet') || n.includes('carbon') || n.includes('leather')) o.material = darkTrim;
    else if (n.includes('light') || n.includes('led')) o.material = lens;
    else if (n.includes('glass')) o.material = glass;
    else if (n.includes('rim') || n.includes('trim') || n.includes('chrome') || n.includes('metal') || n.includes('yellow') || n.includes('centre') || n.includes('brake') || n.includes('nut')) o.material = chrome;
    else if (n.includes('tire') || n.includes('tyre') || n.includes('wheel') || n.includes('plastic') || n.includes('grill')) o.material = rubber;
  });

  const half = CAR_LENGTH / 2;

  if (headlights) {
    for (const z of [-0.58, 0.58]) {
      const spot = new THREE.SpotLight(0xd9ecff, 26, 28, 0.42, 0.72, 1.4);
      spot.position.set(half + 0.02, 0.7, z);
      spot.target.position.set(half + 12, 0.05, z * 2.4);
      wrap.add(spot, spot.target);
    }

    const tailGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: 0xff3b3b, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    tailGlow.position.set(-half - 0.06, 0.8, 0);
    tailGlow.scale.set(2.0, 0.95, 1);
    wrap.add(tailGlow);

    const underLight = new THREE.PointLight(0x2ee6a6, 5, 4.5, 1.6);
    underLight.position.set(0, 0.12, 0);
    wrap.add(underLight);

    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 3.2),
      new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2ee6a6, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.02;
    wrap.add(pool);
  }

  return wrap;
}

export function createParkingScene(canvas, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Cars and lights are static, so bake the shadow map once instead of every frame.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05080f);
  scene.fog = new THREE.FogExp2(0x060a12, 0.022);

  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 220);

  // Studio-style environment for paint and glass reflections.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.42;

  // Lights.
  scene.add(new THREE.HemisphereLight(0x2a3f66, 0x05070b, 0.5));

  const moon = new THREE.DirectionalLight(0x9db8ff, 1.3);
  moon.position.set(-7, 10, -4);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.left = -12;
  moon.shadow.camera.right = 14;
  moon.shadow.camera.top = 8;
  moon.shadow.camera.bottom = -8;
  moon.shadow.camera.near = 1;
  moon.shadow.camera.far = 30;
  moon.shadow.bias = -0.0005;
  scene.add(moon);

  const tealRim = new THREE.PointLight(0x2ee6a6, 26, 14, 1.8);
  tealRim.position.set(-3.4, 2.4, -2.6);
  scene.add(tealRim);

  const coolRim = new THREE.PointLight(0x4d9fff, 18, 14, 1.8);
  coolRim.position.set(4.4, 2.0, 3.4);
  scene.add(coolRim);

  const warmPractical = new THREE.PointLight(0xffd9a0, 22, 16, 1.8);
  warmPractical.position.set(2.2, 3.6, -1.4);
  scene.add(warmPractical);

  const textures = {
    asphaltTex: makeAsphaltTexture(),
    roughTex: makeRoughnessTexture(),
    glowTex: makeGlowTexture(),
    horizonTex: makeHorizonTexture(),
  };

  const { pulses, dust } = buildDeck(scene, textures);

  // Cars: one hero car in A-04 and two parked cars in the taken bays.
  const carRoot = new THREE.Group();
  scene.add(carRoot);

  let loader = null;
  try {
    loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath(`${BASE_URL}draco/`);
    loader.setDRACOLoader(draco);
  } catch {
    loader = null;
  }

  if (loader) {
    loader.load(
      CAR_MODEL_URL,
      (gltf) => {
        if (disposed) return;
        const hero = buildModelCar(gltf.scene, textures.glowTex, { paintColor: 0x0e3359, headlights: true });
        hero.position.set(0, 0, 0.15);
        carRoot.add(hero);

        const parkedA = buildModelCar(gltf.scene, textures.glowTex, { paintColor: 0x2b3442, headlights: false });
        parkedA.position.set(-8.1, 0, 0.15);
        carRoot.add(parkedA);

        const parkedB = buildModelCar(gltf.scene, textures.glowTex, { paintColor: 0x8e9aad, headlights: false });
        parkedB.position.set(5.4, 0, 0.15);
        carRoot.add(parkedB);
        renderer.shadowMap.needsUpdate = true;
        // Reduced motion has no tick loop, so draw the cars into the static frame.
        if (reduced) {
          applyCamera();
          renderFrame();
        }
      },
      undefined,
      (err) => {
        // Fallback: the in-code car, so the deck never stays empty.
        console.warn('ParkEase car model failed to load, using the simple car.', err);
        if (disposed) return;
        const fallback = buildCar(textures.glowTex);
        fallback.position.set(0, 0, 0.15);
        carRoot.add(fallback);
        renderer.shadowMap.needsUpdate = true;
        if (reduced) {
          applyCamera();
          renderFrame();
        }
      }
    );
  }

  // State.
  let progress = 0.06;
  let targetProgress = 0.06;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  let raf = 0;
  let last = performance.now();
  let elapsed = 0;
  let disposed = false;

  function sampleCamera(t, outPos, outTarget) {
    const clamped = Math.min(Math.max(t, 0), 1);
    const lastIdx = KEYFRAMES.length - 1;

    if (clamped <= KEYFRAMES[0].at || clamped >= KEYFRAMES[lastIdx].at) {
      const k = clamped <= KEYFRAMES[0].at ? KEYFRAMES[0] : KEYFRAMES[lastIdx];
      outPos.set(k.p[0], k.p[1], k.p[2]);
      outTarget.set(k.t[0], k.t[1], k.t[2]);
      return;
    }

    let i = 0;
    while (i < lastIdx - 1 && clamped > KEYFRAMES[i + 1].at) i += 1;
    const a = KEYFRAMES[i];
    const b = KEYFRAMES[i + 1];
    const u = (clamped - a.at) / (b.at - a.at);
    const s = u * u * u * (u * (u * 6 - 15) + 10);
    outPos.set(
      a.p[0] + (b.p[0] - a.p[0]) * s,
      a.p[1] + (b.p[1] - a.p[1]) * s,
      a.p[2] + (b.p[2] - a.p[2]) * s
    );
    outTarget.set(
      a.t[0] + (b.t[0] - a.t[0]) * s,
      a.t[1] + (b.t[1] - a.t[1]) * s,
      a.t[2] + (b.t[2] - a.t[2]) * s
    );
  }

  function applyCamera() {
    sampleCamera(progress, camPos, camTarget);
    camera.position.copy(camPos);
    camera.position.x += pointer.x * 0.4;
    camera.position.y += pointer.y * -0.2;
    camera.lookAt(camTarget);
  }

  function renderFrame() {
    renderer.render(scene, camera);
  }

  function onPointerMove(e) {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }

  function tick(now) {
    if (disposed) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;

    progress += (targetProgress - progress) * 0.07;
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    applyCamera();

    // Bay status pulse: open bays breathe gently.
    for (const p of pulses) {
      if (p.status !== 'free' && p.status !== 'reserved') continue;
      const wave = 0.5 + 0.5 * Math.sin(elapsed * 1.5 + p.phase);
      p.glowMat.opacity = p.baseGlow * (0.72 + 0.5 * wave);
      p.stripMat.emissiveIntensity = p.baseEmissive * (0.78 + 0.4 * wave);
    }

    // Drifting dust.
    const pos = dust.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      let y = pos.getY(i) - dt * 0.05;
      if (y < 0.1) y = 5.6;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    renderFrame();
    raf = requestAnimationFrame(tick);
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (reduced) {
      applyCamera();
      renderFrame();
    }
  }

  window.addEventListener('resize', handleResize);
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  applyCamera();

  if (reduced) {
    renderFrame();
  } else {
    raf = requestAnimationFrame(tick);
  }

  return {
    setProgress(p) {
      targetProgress = Math.min(Math.max(p, 0), 1);
      if (reduced) {
        progress = targetProgress;
        applyCamera();
        renderFrame();
      }
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      pmrem.dispose();
      envTexture.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            for (const key of Object.keys(m)) {
              const v = m[key];
              if (v && v.isTexture) v.dispose();
            }
            m.dispose();
          }
        }
      });
      renderer.dispose();
    },
  };
}
