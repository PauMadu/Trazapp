// Escena 3D del hero: un móvil genérico (sin marca) con capturas reales de la app en la pantalla.
// Three.js puro, cargado bajo demanda (import dinámico) para no tocar la carga inicial de la página.
import {
  ACESFilmicToneMapping, AdditiveBlending, CanvasTexture, DirectionalLight, ExtrudeGeometry, Group,
  MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Scene, Shape, ShapeGeometry, SRGBColorSpace, Texture, TextureLoader, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Pose del móvil en cada parada del recorrido (k = 0 hero, 1 fichar, 2 parte, 3 material). */
const POSES = [
  { ry: -0.42, rx: 0.1, rz: 0.035, x: 0, y: 0 },
  { ry: 0.3, rx: 0.06, rz: -0.02, x: 0, y: 0.02 },
  { ry: -0.28, rx: 0.08, rz: 0.025, x: 0, y: 0 },
  { ry: 0.16, rx: 0.03, rz: -0.015, x: 0, y: 0.02 },
];
/** Qué pantalla se ve en cada parada (índice de `screens`). */
const SCREEN_AT = [0, 0, 1, 2];

// Proporciones de un móvil actual; la pantalla tiene la relación exacta de las capturas (390 × 844).
const W = 0.84;
const H = 1.74;
const DEPTH = 0.07;
const BEVEL = 0.014;
const SCREEN_W = 0.77;
const SCREEN_H = SCREEN_W * (844 / 390);

export interface PhoneScene {
  /** Recorrido continuo entre paradas (0 … 3). */
  setProgress(k: number): void;
  /** Cursor normalizado (−1 … 1); 0,0 = centrado. */
  setPointer(x: number, y: number): void;
  setActive(active: boolean): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Plano con esquinas redondeadas y UV 0…1, para que la captura encaje entera. */
function screenGeometry() {
  const g = new ShapeGeometry(roundedRect(SCREEN_W, SCREEN_H, 0.085), 24);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / SCREEN_W + 0.5, pos.getY(i) / SCREEN_H + 0.5);
  return g;
}

/** Sombra de contacto falsa: un degradado radial en un plano (lo más barato y convincente, PDF cap. 7). */
function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(17,24,39,0.55)');
  g.addColorStop(0.5, 'rgba(17,24,39,0.18)');
  g.addColorStop(1, 'rgba(17,24,39,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

const smooth = (a: number, b: number, t: number) => MathUtils.smoothstep(t, a, b);

export async function createPhoneScene(canvas: HTMLCanvasElement, screens: string[], onReady: () => void): Promise<PhoneScene> {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 640 ? 1.75 : 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envMap;
  const camera = new PerspectiveCamera(26, 4 / 5, 0.1, 50);
  camera.position.set(0, 0.02, 4.75);

  const key = new DirectionalLight('#ffffff', 1.6);
  key.position.set(2.5, 3, 4);
  scene.add(key);

  // --- Móvil ---------------------------------------------------------------------------------------
  const rig = new Group(); // cursor y recorrido
  const phone = new Group(); // flotación suave
  rig.add(phone);
  scene.add(rig);

  const bodyGeo = new ExtrudeGeometry(roundedRect(W - BEVEL * 2, H - BEVEL * 2, 0.115), {
    depth: DEPTH, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 5, curveSegments: 28,
  });
  bodyGeo.translate(0, 0, -DEPTH / 2);
  const glassMat = new MeshPhysicalMaterial({ color: '#0b0f14', roughness: 0.18, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06 });
  const frameMat = new MeshStandardMaterial({ color: '#2b3038', roughness: 0.32, metalness: 0.85 });
  const body = new Mesh(bodyGeo, [glassMat, frameMat]); // grupo 0: tapas (frontal y trasera), 1: cantos
  phone.add(body);

  // Botones laterales (volumen a la izquierda, encendido a la derecha)
  const btnGeo = new ExtrudeGeometry(roundedRect(0.02, 1, 0.009), { depth: 0.03, bevelEnabled: false, curveSegments: 8 });
  btnGeo.rotateY(Math.PI / 2);
  for (const [x, y, h] of [[W / 2 + 0.004, 0.36, 0.2], [-W / 2 - 0.026, 0.42, 0.12], [-W / 2 - 0.026, 0.24, 0.12]]) {
    const b = new Mesh(btnGeo, frameMat);
    b.scale.set(1, h, 1);
    b.position.set(x, y, 0);
    phone.add(b);
  }

  const zFront = DEPTH / 2 + BEVEL + 0.0006;
  const screenGeo = screenGeometry();
  const loader = new TextureLoader();
  const textures: Texture[] = await Promise.all(
    screens.map((src) => loader.loadAsync(src).then((t) => {
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return t;
    })),
  );
  // Dos capas para fundir una pantalla con la siguiente; sin tone mapping para que la captura sea fiel.
  const screenA = new Mesh(screenGeo, new MeshBasicMaterial({ map: textures[0], toneMapped: false }));
  const screenB = new Mesh(screenGeo, new MeshBasicMaterial({ map: textures[0], toneMapped: false, transparent: true, opacity: 0 }));
  screenA.position.z = zFront;
  screenB.position.z = zFront + 0.0004;
  phone.add(screenA, screenB);

  // Reflejo del cristal: solo suma brillos del entorno, no oscurece la captura.
  const reflect = new Mesh(screenGeo, new MeshStandardMaterial({
    color: '#000000', roughness: 0.12, metalness: 1, envMapIntensity: 0.55, transparent: true, blending: AdditiveBlending, depthWrite: false,
  }));
  reflect.position.z = zFront + 0.0008;
  phone.add(reflect);

  // Cámara frontal (perforación pequeña)
  const cam = new Mesh(new ShapeGeometry(roundedRect(0.028, 0.028, 0.014), 12), new MeshBasicMaterial({ color: '#05070a' }));
  cam.position.set(0, SCREEN_H / 2 - 0.019, zFront + 0.0012);
  phone.add(cam);

  const shadowMat = new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.9 });
  const shadow = new Mesh(new PlaneGeometry(1.5, 0.42), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -H / 2 - 0.11, 0);
  scene.add(shadow);

  // --- Estado y bucle ------------------------------------------------------------------------------
  let k = 0;
  let px = 0;
  let py = 0;
  const cur = { ...POSES[0], px: 0, py: 0, k: 0 };
  let active = true;
  let last = performance.now();
  let lastKey = '';
  let lastInput = performance.now();
  let idle = 1; // amplitud de la flotación: se apaga sin actividad para dejar de redibujar
  let shownA = -1;
  let shownB = -1;

  function pose(kk: number) {
    const i = Math.min(Math.floor(kk), POSES.length - 2);
    const t = smooth(0, 1, kk - i); // cada tramo con su propio ease
    const a = POSES[i];
    const b = POSES[i + 1];
    return { ry: MathUtils.lerp(a.ry, b.ry, t), rx: MathUtils.lerp(a.rx, b.rx, t), rz: MathUtils.lerp(a.rz, b.rz, t), x: MathUtils.lerp(a.x, b.x, t), y: MathUtils.lerp(a.y, b.y, t) };
  }

  function tick(now: number) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    // Todo se amortigua (dt) para que el movimiento «se asiente» igual a 60 o 120 Hz.
    cur.k = MathUtils.damp(cur.k, k, 7, dt);
    cur.px = MathUtils.damp(cur.px, px, 4, dt);
    cur.py = MathUtils.damp(cur.py, py, 4, dt);
    const p = pose(cur.k);
    // Un giro extra a mitad de cada tramo da sensación de «pasar página».
    const swing = Math.sin(Math.PI * (cur.k % 1)) * (cur.k < 1 ? 0 : 0.22) * (Math.floor(cur.k) % 2 ? -1 : 1);
    rig.rotation.set(p.rx - cur.py * 0.12, p.ry + swing + cur.px * 0.22, p.rz);
    rig.position.set(p.x, p.y, 0);
    idle = MathUtils.damp(idle, now - lastInput < 4000 ? 1 : 0, 1.5, dt);
    phone.position.y = Math.sin(now / 1400) * 0.025 * idle;
    phone.rotation.z = Math.sin(now / 2100) * 0.008 * idle;
    shadowMat.opacity = 0.85 - phone.position.y * 3;

    // Pantalla: fundido entre la de la parada actual y la siguiente.
    const i = Math.min(Math.floor(cur.k), POSES.length - 2);
    const from = SCREEN_AT[i];
    const to = SCREEN_AT[i + 1];
    const mix = from === to ? 0 : smooth(0.35, 0.65, cur.k - i);
    if (shownA !== from) { (screenA.material as MeshBasicMaterial).map = textures[from]; shownA = from; }
    if (shownB !== to) { (screenB.material as MeshBasicMaterial).map = textures[to]; shownB = to; }
    (screenB.material as MeshBasicMaterial).opacity = mix;

    // Solo se dibuja si algo ha cambiado de verdad (ahorra batería cuando la página está quieta).
    const stateKey = [rig.rotation.x, rig.rotation.y, rig.position.y, phone.position.y, mix].map((v) => v.toFixed(4)).join();
    if (stateKey !== lastKey) {
      renderer.render(scene, camera);
      lastKey = stateKey;
    }
  }

  function loop() { renderer.setAnimationLoop(active ? tick : null); }

  renderer.compile(scene, camera);
  tick(performance.now());
  onReady();
  loop();

  return {
    setProgress(v) { k = MathUtils.clamp(v, 0, POSES.length - 1); lastInput = performance.now(); },
    setPointer(x, y) { px = x; py = y; lastInput = performance.now(); },
    setActive(v) {
      if (v === active) return;
      active = v;
      last = lastInput = performance.now();
      loop();
    },
    resize(width, height) {
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      lastKey = '';
    },
    dispose() {
      renderer.setAnimationLoop(null);
      scene.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) m.dispose();
        }
      });
      textures.forEach((t) => t.dispose());
      shadowMat.map?.dispose();
      envMap.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
