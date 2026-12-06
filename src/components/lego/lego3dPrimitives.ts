import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface DisposableBag {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

export function createDisposableBag(): DisposableBag {
  return { geometries: [], materials: [], textures: [] };
}

export function disposeBag(bag: DisposableBag): void {
  bag.geometries.forEach((g) => g.dispose());
  bag.materials.forEach((m) => m.dispose());
  bag.textures.forEach((t) => t.dispose());
}

export function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface LegoStudioContext {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
  cleanup: () => void;
}

export function createLegoStudioContext(
  container: HTMLElement,
  ariaLabel: string,
  testId: string,
  fov = 33
): LegoStudioContext | null {
  const isSoftwareGl = detectSoftwareWebGL();
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
  } catch {
    return null;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.background = 'transparent';
  renderer.domElement.setAttribute('data-testid', testId);
  renderer.domElement.setAttribute('aria-label', ariaLabel);

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const width = Math.max(140, container.clientWidth || 320);
  const height = Math.max(100, container.clientHeight || 220);
  renderer.setSize(width, height, false);

  const scene = new THREE.Scene();
  scene.background = null;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.6;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 50);

  // Studio 3-point warm/cool lighting
  const hemiLight = new THREE.HemisphereLight(0xd9f0ff, 0x6f5a4a, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff8ef, 1.5);
  keyLight.position.set(4.5, 7.5, 5.8);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.camera.left = -4.2;
  keyLight.shadow.camera.right = 4.2;
  keyLight.shadow.camera.top = 4.2;
  keyLight.shadow.camera.bottom = -2.5;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xc8e7ff, 0.68);
  fillLight.position.set(-4.5, 3.2, 4.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffffff, 0.75);
  rimLight.position.set(-1.5, 4.8, -5.0);
  scene.add(rimLight);

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(120, container.clientWidth);
    const h = Math.max(90, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });
  resizeObserver.observe(container);

  return {
    renderer,
    scene,
    camera,
    isSoftwareGl,
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    cleanup: () => {
      resizeObserver.disconnect();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}

export function scheduleNextFrame(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  getDisposed: () => boolean,
  setTimer: (id: number) => void,
  tick: () => void
): void {
  if (!isSoftwareGl) {
    setTimer(requestAnimationFrame(tick));
    return;
  }
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || typeof gl.fenceSync !== 'function') {
    setTimer(window.setTimeout(tick, 75));
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    if (getDisposed()) {
      if (sync) gl.deleteSync(sync);
      return;
    }
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      setTimer(window.setTimeout(poll, 5));
    } else {
      if (sync) gl.deleteSync(sync);
      setTimer(window.setTimeout(tick, 70));
    }
  };
  setTimer(window.setTimeout(poll, 5));
}

export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

export function createLegoBrick(
  studCols: number,
  studRows: number,
  colorHex: number,
  roughness: number,
  bag: DisposableBag,
  pitch = 0.42,
  height = 0.3,
  includeStuds = true
): THREE.Group {
  const group = new THREE.Group();
  const w = studCols * pitch;
  const d = studRows * pitch;

  const shape = createRoundedRectShape(w, d, 0.04);
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 8,
  });
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.computeBoundingBox();
  if (bodyGeo.boundingBox) {
    bodyGeo.translate(0, -bodyGeo.boundingBox.min.y, 0);
  }

  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness,
    metalness: 0.05,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });
  bag.geometries.push(bodyGeo);
  bag.materials.push(mat);

  const bodyMesh = new THREE.Mesh(bodyGeo, mat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  if (includeStuds) {
    const studGeo = new THREE.CylinderGeometry(pitch * 0.26, pitch * 0.27, 0.075, 16);
    bag.geometries.push(studGeo);
    const topY = bodyGeo.boundingBox ? bodyGeo.boundingBox.max.y : height + 0.04;
    for (let c = 0; c < studCols; c++) {
      for (let r = 0; r < studRows; r++) {
        const stud = new THREE.Mesh(studGeo, mat);
        stud.position.set(
          (c - (studCols - 1) / 2) * pitch,
          topY + 0.032,
          (r - (studRows - 1) / 2) * pitch
        );
        stud.castShadow = true;
        stud.receiveShadow = true;
        group.add(stud);
      }
    }
  }

  return group;
}

export function createContactShadow(
  width: number,
  depth: number,
  bag: DisposableBag,
  opacity = 0.55
): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 64, 12, 128, 64, 118);
    grad.addColorStop(0, 'rgba(30, 38, 52, 0.34)');
    grad.addColorStop(0.6, 'rgba(30, 38, 52, 0.11)');
    grad.addColorStop(1, 'rgba(30, 38, 52, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  bag.textures.push(tex);

  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity,
  });
  bag.geometries.push(geo);
  bag.materials.push(mat);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.005;
  return mesh;
}

export type LegoExpression = 'happy' | 'focused' | 'waiting' | 'worried' | 'puzzled';
export type LegoOutfit = 'hoodie' | 'suit';
export type LegoPose = 'standing' | 'seated' | 'reclined';

export interface MinifigOptions {
  outfit: LegoOutfit;
  pose: LegoPose;
  expression: LegoExpression;
  glasses?: boolean;
  lanyard?: boolean;
  tie?: boolean;
  sneakers?: boolean;
  hoodColor?: number;
  suitColor?: number;
  shirtColor?: number;
  pantsColor?: number;
  maxAnisotropy?: number;
}

export interface ArticulatedMinifig {
  root: THREE.Group;
  upperBody: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  setFace: (expression: LegoExpression, blink?: boolean) => void;
}

function paintLegoFace(
  ctx: CanvasRenderingContext2D,
  expression: LegoExpression,
  blink: boolean
): void {
  ctx.fillStyle = '#FFD32A';
  ctx.fillRect(0, 0, 512, 256);

  const lx = 224;
  const rx = 288;
  const ey = 108;

  // Brows
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (expression === 'worried') {
    ctx.moveTo(lx - 14, ey - 20);
    ctx.lineTo(lx + 10, ey - 28);
    ctx.moveTo(rx - 10, ey - 28);
    ctx.lineTo(rx + 14, ey - 20);
  } else if (expression === 'waiting' || expression === 'puzzled') {
    ctx.moveTo(lx - 14, ey - 24);
    ctx.lineTo(lx + 12, ey - 26);
    ctx.moveTo(rx - 12, ey - 26);
    ctx.lineTo(rx + 14, ey - 22);
  } else {
    ctx.moveTo(lx - 13, ey - 25);
    ctx.quadraticCurveTo(lx, ey - 31, lx + 12, ey - 25);
    ctx.moveTo(rx - 12, ey - 25);
    ctx.quadraticCurveTo(rx, ey - 31, rx + 13, ey - 25);
  }
  ctx.stroke();

  // Eyes
  if (blink) {
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(lx - 11, ey);
    ctx.lineTo(lx + 11, ey);
    ctx.moveTo(rx - 11, ey);
    ctx.lineTo(rx + 11, ey);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(lx, ey, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rx, ey, 11.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(lx - 3.5, ey - 4, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rx - 3.5, ey - 4, 3.6, 0, Math.PI * 2);
    ctx.fill();

    if (expression === 'waiting') {
      // Slightly drooping upper eyelids like the reference buffering figure
      ctx.fillStyle = '#FFD32A';
      ctx.fillRect(lx - 13, ey - 14, 26, 7);
      ctx.fillRect(rx - 13, ey - 14, 26, 7);
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lx - 12, ey - 7);
      ctx.lineTo(lx + 12, ey - 7);
      ctx.moveTo(rx - 12, ey - 7);
      ctx.lineTo(rx + 12, ey - 7);
      ctx.stroke();
    }
  }

  // Mouth
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (expression === 'happy') {
    ctx.moveTo(226, 148);
    ctx.quadraticCurveTo(256, 174, 286, 148);
  } else if (expression === 'worried') {
    ctx.moveTo(230, 162);
    ctx.quadraticCurveTo(256, 145, 282, 162);
  } else if (expression === 'waiting') {
    ctx.moveTo(234, 155);
    ctx.lineTo(278, 152);
  } else if (expression === 'puzzled') {
    ctx.moveTo(234, 156);
    ctx.quadraticCurveTo(256, 148, 278, 157);
  } else {
    ctx.moveTo(230, 150);
    ctx.quadraticCurveTo(256, 166, 282, 150);
  }
  ctx.stroke();
}

function createTorsoGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const bw = 0.46;
  const tw = 0.37;
  const h = 0.62;
  const r = 0.045;

  shape.moveTo(-bw + r, -h / 2);
  shape.lineTo(bw - r, -h / 2);
  shape.quadraticCurveTo(bw, -h / 2, bw, -h / 2 + r);
  shape.lineTo(tw, h / 2 - r);
  shape.quadraticCurveTo(tw, h / 2, tw - r, h / 2);
  shape.lineTo(-tw + r, h / 2);
  shape.quadraticCurveTo(-tw, h / 2, -tw, h / 2 - r);
  shape.lineTo(-bw, -h / 2 + r);
  shape.quadraticCurveTo(-bw, -h / 2, -bw + r, -h / 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

function createHandClawGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.11, Math.PI * 0.28, Math.PI * 1.72, false);
  shape.absarc(0, 0, 0.064, Math.PI * 1.72, Math.PI * 0.28, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.center();
  return geo;
}

function buildCurlyHairGroup(bag: DisposableBag): THREE.Group {
  const hairGroup = new THREE.Group();
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b1c20,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.24,
  });
  bag.materials.push(hairMat);

  const crownGeo = new THREE.SphereGeometry(0.32, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62);
  bag.geometries.push(crownGeo);
  const crown = new THREE.Mesh(crownGeo, hairMat);
  crown.position.set(0, 0.14, -0.02);
  crown.scale.set(1.06, 0.85, 1.08);
  crown.castShadow = true;
  hairGroup.add(crown);

  const curlGeo = new THREE.SphereGeometry(0.115, 12, 10);
  bag.geometries.push(curlGeo);

  const curlPositions: [number, number, number, number][] = [
    [-0.18, 0.32, 0.16, 1.15],
    [-0.02, 0.36, 0.19, 1.25],
    [0.14, 0.34, 0.16, 1.1],
    [0.24, 0.27, 0.07, 1.05],
    [-0.25, 0.26, 0.06, 1.05],
    [-0.28, 0.13, -0.05, 0.98],
    [0.28, 0.13, -0.05, 0.98],
    [-0.22, 0.24, -0.18, 1.08],
    [0.0, 0.28, -0.22, 1.15],
    [0.22, 0.24, -0.18, 1.08],
    [-0.12, 0.1, -0.26, 0.95],
    [0.12, 0.1, -0.26, 0.95],
  ];

  for (const [x, y, z, sc] of curlPositions) {
    const c = new THREE.Mesh(curlGeo, hairMat);
    c.position.set(x, y, z);
    c.scale.setScalar(sc);
    c.castShadow = true;
    hairGroup.add(c);
  }
  return hairGroup;
}

export function createMinifig(options: MinifigOptions, bag: DisposableBag): ArticulatedMinifig {
  const root = new THREE.Group();

  const skinColor = 0xffd32a;
  const jacketColor = options.suitColor ?? (options.outfit === 'hoodie' ? 0x1d2026 : 0x1e2533);
  const pantsColor = options.pantsColor ?? 0x262a33;
  const blueColor = options.hoodColor ?? 0x1a6dff;
  const whiteColor = options.shirtColor ?? 0xf6f8fc;

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.45,
  });
  const jacketMat = new THREE.MeshPhysicalMaterial({
    color: jacketColor,
    roughness: 0.42,
    metalness: 0.05,
    clearcoat: 0.25,
  });
  const pantsMat = new THREE.MeshPhysicalMaterial({
    color: pantsColor,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.22,
  });
  const blueMat = new THREE.MeshPhysicalMaterial({
    color: blueColor,
    roughness: 0.26,
    metalness: 0.06,
    clearcoat: 0.45,
  });
  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: whiteColor,
    roughness: 0.3,
    metalness: 0.02,
    clearcoat: 0.35,
  });
  const glassFrameMat = new THREE.MeshPhysicalMaterial({
    color: 0x111318,
    roughness: 0.2,
    metalness: 0.15,
    clearcoat: 0.7,
  });
  bag.materials.push(skinMat, jacketMat, pantsMat, blueMat, whiteMat, glassFrameMat);

  // Hip & Legs
  const hipGeo = new THREE.BoxGeometry(0.68, 0.16, 0.32);
  const legGeo = new THREE.BoxGeometry(0.28, 0.56, 0.28);
  const shoeGeo = new THREE.BoxGeometry(0.29, 0.13, 0.36);
  const soleGeo = new THREE.BoxGeometry(0.3, 0.055, 0.37);
  bag.geometries.push(hipGeo, legGeo, shoeGeo, soleGeo);

  const hip = new THREE.Mesh(hipGeo, pantsMat);
  hip.position.set(0, 0.62, 0);
  hip.castShadow = true;
  root.add(hip);

  const makeLeg = (xPos: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xPos, 0.56, 0);
    root.add(pivot);

    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(0, -0.28, 0);
    leg.castShadow = true;
    pivot.add(leg);

    const shoe = new THREE.Mesh(shoeGeo, options.sneakers ? blueMat : pantsMat);
    shoe.position.set(0, -0.5, 0.05);
    shoe.castShadow = true;
    pivot.add(shoe);

    if (options.sneakers) {
      const sole = new THREE.Mesh(soleGeo, whiteMat);
      sole.position.set(0, -0.55, 0.05);
      pivot.add(sole);
    }

    return pivot;
  };

  const leftLegPivot = makeLeg(-0.18);
  const rightLegPivot = makeLeg(0.18);

  if (options.pose === 'seated' || options.pose === 'reclined') {
    leftLegPivot.rotation.x = -Math.PI / 2 + 0.08;
    rightLegPivot.rotation.x = -Math.PI / 2 + 0.08;
  }

  // Upper body
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.7, 0);
  root.add(upperBody);

  const torsoGeo = createTorsoGeo();
  bag.geometries.push(torsoGeo);
  const torso = new THREE.Mesh(torsoGeo, jacketMat);
  torso.position.set(0, 0.32, 0);
  torso.castShadow = true;
  upperBody.add(torso);

  // Shirt / Hoodie V panel on front chest
  const shirtGeo = new THREE.BoxGeometry(0.24, 0.48, 0.05);
  bag.geometries.push(shirtGeo);
  const shirt = new THREE.Mesh(shirtGeo, whiteMat);
  shirt.position.set(0, 0.34, 0.18);
  upperBody.add(shirt);

  if (options.outfit === 'hoodie') {
    // Blue hood collar around neck
    const hoodGeo = new THREE.TorusGeometry(0.24, 0.085, 10, 22);
    bag.geometries.push(hoodGeo);
    const hood = new THREE.Mesh(hoodGeo, blueMat);
    hood.rotation.x = Math.PI / 2 - 0.18;
    hood.position.set(0, 0.63, -0.02);
    hood.castShadow = true;
    upperBody.add(hood);
  }

  if (options.tie) {
    const tieTopGeo = new THREE.BoxGeometry(0.08, 0.32, 0.03);
    bag.geometries.push(tieTopGeo);
    const tie = new THREE.Mesh(tieTopGeo, blueMat);
    tie.position.set(0, 0.34, 0.21);
    upperBody.add(tie);
  }

  if (options.lanyard) {
    const strapGeo = new THREE.BoxGeometry(0.032, 0.36, 0.024);
    const badgeGeo = new THREE.BoxGeometry(0.13, 0.17, 0.032);
    bag.geometries.push(strapGeo, badgeGeo);

    if (options.tie) {
      // Pocket ID badge beside tie so tie and lanyard never clip
      const pocketBadge = new THREE.Mesh(badgeGeo, blueMat);
      pocketBadge.position.set(-0.15, 0.29, 0.208);
      upperBody.add(pocketBadge);
    } else {
      const sL = new THREE.Mesh(strapGeo, blueMat);
      sL.position.set(-0.075, 0.44, 0.202);
      sL.rotation.z = -0.18;
      upperBody.add(sL);

      const sR = new THREE.Mesh(strapGeo, blueMat);
      sR.position.set(0.075, 0.44, 0.202);
      sR.rotation.z = 0.18;
      upperBody.add(sR);

      const badge = new THREE.Mesh(badgeGeo, blueMat);
      badge.position.set(0, 0.2, 0.214);
      upperBody.add(badge);
    }
  }

  // Arms
  const shoulderGeo = new THREE.SphereGeometry(0.105, 12, 12);
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.22, 0.06),
    new THREE.Vector3(0, -0.44, 0.12),
  ]);
  const armGeo = new THREE.TubeGeometry(armCurve, 10, 0.088, 12, false);
  const handGeo = createHandClawGeo();
  bag.geometries.push(shoulderGeo, armGeo, handGeo);

  const makeArm = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.54, 0);
    upperBody.add(pivot);

    const shoulder = new THREE.Mesh(shoulderGeo, jacketMat);
    pivot.add(shoulder);

    const arm = new THREE.Mesh(armGeo, jacketMat);
    arm.castShadow = true;
    pivot.add(arm);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(0, -0.5, 0.16);
    hand.rotation.set(Math.PI / 2, 0, 0);
    hand.castShadow = true;
    pivot.add(hand);

    return pivot;
  };

  const leftArmPivot = makeArm(-0.42);
  const rightArmPivot = makeArm(0.42);

  // Neck + Head
  const neckGeo = new THREE.CylinderGeometry(0.13, 0.135, 0.1, 16);
  bag.geometries.push(neckGeo);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, 0.68, 0);
  upperBody.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0);
  upperBody.add(headGroup);

  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 512;
  faceCanvas.height = 256;
  const faceCtx = faceCanvas.getContext('2d');
  let currentExpr = options.expression;
  let currentBlink = false;
  if (faceCtx) {
    paintLegoFace(faceCtx, currentExpr, false);
  }
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = Math.min(8, options.maxAnisotropy ?? 4);
  faceTex.needsUpdate = true;
  bag.textures.push(faceTex);

  const setFace = (expression: LegoExpression, blink = false) => {
    if (expression === currentExpr && blink === currentBlink) return;
    currentExpr = expression;
    currentBlink = blink;
    if (faceCtx) {
      paintLegoFace(faceCtx, expression, blink);
      faceTex.needsUpdate = true;
    }
  };

  const headPoints = [
    new THREE.Vector2(0.0, -0.22),
    new THREE.Vector2(0.19, -0.22),
    new THREE.Vector2(0.275, -0.17),
    new THREE.Vector2(0.29, -0.08),
    new THREE.Vector2(0.29, 0.12),
    new THREE.Vector2(0.265, 0.19),
    new THREE.Vector2(0.18, 0.23),
    new THREE.Vector2(0.0, 0.23),
  ];
  const headGeo = new THREE.LatheGeometry(headPoints, 28);
  headGeo.rotateY(Math.PI);
  const headMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: faceTex,
    roughness: 0.26,
    metalness: 0.02,
    clearcoat: 0.42,
  });
  const headStudGeo = new THREE.CylinderGeometry(0.12, 0.125, 0.075, 16);
  bag.geometries.push(headGeo, headStudGeo);
  bag.materials.push(headMat);

  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const headStud = new THREE.Mesh(headStudGeo, skinMat);
  headStud.position.y = 0.26;
  headGroup.add(headStud);

  headGroup.add(buildCurlyHairGroup(bag));

  if (options.glasses) {
    // Open hollow rectangular spectacles frames so eyes are clearly visible
    const makeFrame = (cx: number) => {
      const g = new THREE.Group();
      const fw = 0.16;
      const fh = 0.115;
      const t = 0.022;
      const d = 0.028;
      const hBar = new THREE.BoxGeometry(fw, t, d);
      const vBar = new THREE.BoxGeometry(t, fh, d);
      bag.geometries.push(hBar, vBar);

      const top = new THREE.Mesh(hBar, glassFrameMat);
      top.position.y = fh / 2 - t / 2;
      const bot = new THREE.Mesh(hBar, glassFrameMat);
      bot.position.y = -fh / 2 + t / 2;
      const l = new THREE.Mesh(vBar, glassFrameMat);
      l.position.x = -fw / 2 + t / 2;
      const r = new THREE.Mesh(vBar, glassFrameMat);
      r.position.x = fw / 2 - t / 2;

      g.add(top, bot, l, r);
      g.position.set(cx, 0.035, 0.295);
      return g;
    };

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.022, 0.028), glassFrameMat);
    bag.geometries.push(bridge.geometry);
    bridge.position.set(0, 0.045, 0.295);

    headGroup.add(makeFrame(-0.095), makeFrame(0.095), bridge);
  }

  return {
    root,
    upperBody,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    setFace,
  };
}

export function createLaptopMesh(bag: DisposableBag, darkShell = true): {
  group: THREE.Group;
  lidPivot: THREE.Group;
} {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: darkShell ? 0x525760 : 0x9aa2ad,
    roughness: 0.34,
    metalness: 0.28,
    clearcoat: 0.35,
  });
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.7 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const logoMat = new THREE.MeshStandardMaterial({ color: 0xd0d6df, roughness: 0.4 });
  bag.materials.push(shellMat, keyMat, glowMat, logoMat);

  const baseGeo = new THREE.BoxGeometry(0.84, 0.055, 0.58);
  const lidGeo = new THREE.BoxGeometry(0.84, 0.54, 0.045);
  const screenGeo = new THREE.PlaneGeometry(0.76, 0.46);
  const tileGeo = new THREE.BoxGeometry(0.055, 0.055, 0.01);
  bag.geometries.push(baseGeo, lidGeo, screenGeo, tileGeo);

  const base = new THREE.Mesh(baseGeo, shellMat);
  base.castShadow = true;
  group.add(base);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.025, -0.27);
  lidPivot.rotation.x = -0.32;
  group.add(lidPivot);

  const lid = new THREE.Mesh(lidGeo, shellMat);
  lid.position.set(0, 0.27, 0);
  lid.castShadow = true;
  lidPivot.add(lid);

  const screen = new THREE.Mesh(screenGeo, glowMat);
  screen.position.set(0, 0.27, 0.025);
  lidPivot.add(screen);

  // Subtle 4-square grid badge on back of lid like reference image
  const offsets: [number, number][] = [
    [-0.036, 0.036],
    [0.036, 0.036],
    [-0.036, -0.036],
    [0.036, -0.036],
  ];
  for (const [ox, oy] of offsets) {
    const t = new THREE.Mesh(tileGeo, logoMat);
    t.position.set(ox, 0.27 + oy, -0.024);
    lidPivot.add(t);
  }

  return { group, lidPivot };
}

export function createBeanbagChair(bag: DisposableBag): THREE.Group {
  const group = new THREE.Group();
  const bagMat = new THREE.MeshPhysicalMaterial({
    color: 0x1668f3,
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.22,
  });
  bag.materials.push(bagMat);

  const baseGeo = new THREE.SphereGeometry(0.95, 24, 18);
  const backGeo = new THREE.SphereGeometry(0.84, 22, 16);
  const sideGeo = new THREE.SphereGeometry(0.45, 16, 12);
  bag.geometries.push(baseGeo, backGeo, sideGeo);

  const base = new THREE.Mesh(baseGeo, bagMat);
  base.scale.set(1.15, 0.56, 1.05);
  base.position.set(0, 0.36, 0.05);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const back = new THREE.Mesh(backGeo, bagMat);
  back.scale.set(1.06, 0.96, 0.72);
  back.position.set(-0.08, 0.78, -0.35);
  back.rotation.x = -0.22;
  back.castShadow = true;
  group.add(back);

  const leftPouf = new THREE.Mesh(sideGeo, bagMat);
  leftPouf.scale.set(0.9, 0.7, 1.1);
  leftPouf.position.set(-0.68, 0.42, 0.14);
  leftPouf.castShadow = true;
  group.add(leftPouf);

  const rightPouf = new THREE.Mesh(sideGeo, bagMat);
  rightPouf.scale.set(0.9, 0.7, 1.1);
  rightPouf.position.set(0.66, 0.38, 0.2);
  rightPouf.castShadow = true;
  group.add(rightPouf);

  return group;
}

export function createBooksAndMug(bag: DisposableBag): {
  group: THREE.Group;
  mug: THREE.Group;
} {
  const group = new THREE.Group();
  const blueMat = new THREE.MeshPhysicalMaterial({ color: 0x1a6dff, roughness: 0.35, clearcoat: 0.3 });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf7f9fc, roughness: 0.26, clearcoat: 0.4 });
  bag.materials.push(blueMat, whiteMat);

  const bookGeo = new THREE.BoxGeometry(0.62, 0.11, 0.46);
  bag.geometries.push(bookGeo);

  const colors = [blueMat, whiteMat, blueMat];
  colors.forEach((mat, i) => {
    const b = new THREE.Mesh(bookGeo, mat);
    b.position.set(i === 1 ? 0.02 : 0, 0.06 + i * 0.115, 0);
    b.rotation.y = (i - 1) * 0.07;
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
  });

  // Coffee Mug on top
  const mug = new THREE.Group();
  mug.position.set(0, 0.36, 0);
  group.add(mug);

  const cupGeo = new THREE.CylinderGeometry(0.15, 0.14, 0.28, 18);
  const handleGeo = new THREE.TorusGeometry(0.085, 0.024, 10, 16, Math.PI);
  const emblemGeo = new THREE.BoxGeometry(0.08, 0.08, 0.02);
  bag.geometries.push(cupGeo, handleGeo, emblemGeo);

  const cup = new THREE.Mesh(cupGeo, whiteMat);
  cup.position.y = 0.14;
  cup.castShadow = true;
  mug.add(cup);

  const handle = new THREE.Mesh(handleGeo, whiteMat);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(-0.15, 0.14, 0);
  mug.add(handle);

  const emblem = new THREE.Mesh(emblemGeo, blueMat);
  emblem.position.set(0, 0.14, 0.145);
  emblem.rotation.z = Math.PI / 4;
  mug.add(emblem);

  return { group, mug };
}

export function createSpinnerRing3D(bag: DisposableBag, pillCount = 10): {
  group: THREE.Group;
  pillMaterials: THREE.MeshPhysicalMaterial[];
  pills: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const pillShape = createRoundedRectShape(0.11, 0.26, 0.052);
  const pillGeo = new THREE.ExtrudeGeometry(pillShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  });
  pillGeo.center();
  bag.geometries.push(pillGeo);

  const pillMaterials: THREE.MeshPhysicalMaterial[] = [];
  const pills: THREE.Mesh[] = [];
  const radius = 0.46;

  for (let i = 0; i < pillCount; i++) {
    const angle = (i / pillCount) * Math.PI * 2;
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x1a6dff,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.65,
      emissive: 0x0b3a94,
      emissiveIntensity: 0.15,
    });
    bag.materials.push(mat);
    pillMaterials.push(mat);

    const mesh = new THREE.Mesh(pillGeo, mat);
    mesh.position.set(Math.sin(angle) * radius, Math.cos(angle) * radius, 0);
    mesh.rotation.z = -angle;
    mesh.castShadow = true;
    group.add(mesh);
    pills.push(mesh);
  }

  return { group, pillMaterials, pills };
}

export function createSignCardMesh(
  width: number,
  height: number,
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  bag: DisposableBag,
  maxAnisotropy = 4,
  frameColor = 0xffffff,
  topStudColor?: number
): THREE.Group {
  const group = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round(512 * (height / width));
  const ctx = c.getContext('2d');
  if (ctx) {
    drawFn(ctx, c.width, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  bag.textures.push(tex);

  const slabShape = createRoundedRectShape(width, height, 0.12);
  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 8,
  });
  slabGeo.center();
  const slabMat = new THREE.MeshPhysicalMaterial({
    color: frameColor,
    roughness: 0.28,
    clearcoat: 0.45,
  });
  const faceGeo = new THREE.PlaneGeometry(width - 0.12, height - 0.12);
  const faceMat = new THREE.MeshBasicMaterial({ map: tex });
  bag.geometries.push(slabGeo, faceGeo);
  bag.materials.push(slabMat, faceMat);

  const slab = new THREE.Mesh(slabGeo, slabMat);
  slab.castShadow = true;
  slab.receiveShadow = true;
  group.add(slab);

  const face = new THREE.Mesh(faceGeo, faceMat);
  face.position.z = 0.072;
  group.add(face);

  if (topStudColor !== undefined) {
    const capStrip = createLegoBrick(3, 1, topStudColor, 0.28, bag, Math.min(0.42, width / 3.2), 0.12, true);
    capStrip.position.set(0, height / 2 - 0.02, 0);
    group.add(capStrip);
  }

  return group;
}

export function createOpenCardboardBox(bag: DisposableBag): THREE.Group {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.85, metalness: 0.02 });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x8b6334, roughness: 0.92 });
  bag.materials.push(boxMat, innerMat);

  const wallThick = 0.035;
  const w = 0.88;
  const h = 0.56;
  const d = 0.72;

  const baseGeo = new THREE.BoxGeometry(w, wallThick, d);
  const fbGeo = new THREE.BoxGeometry(w, h, wallThick);
  const lrGeo = new THREE.BoxGeometry(wallThick, h, d);
  const flapFBGeo = new THREE.BoxGeometry(w * 0.96, 0.24, wallThick);
  const flapLRGeo = new THREE.BoxGeometry(wallThick, 0.24, d * 0.96);
  bag.geometries.push(baseGeo, fbGeo, lrGeo, flapFBGeo, flapLRGeo);

  const bottom = new THREE.Mesh(baseGeo, innerMat);
  bottom.position.y = wallThick / 2;
  group.add(bottom);

  const front = new THREE.Mesh(fbGeo, boxMat);
  front.position.set(0, h / 2, d / 2);
  front.castShadow = true;
  group.add(front);

  const back = new THREE.Mesh(fbGeo, innerMat);
  back.position.set(0, h / 2, -d / 2);
  back.castShadow = true;
  group.add(back);

  const left = new THREE.Mesh(lrGeo, boxMat);
  left.position.set(-w / 2, h / 2, 0);
  left.castShadow = true;
  group.add(left);

  const right = new THREE.Mesh(lrGeo, boxMat);
  right.position.set(w / 2, h / 2, 0);
  right.castShadow = true;
  group.add(right);

  const flapFront = new THREE.Mesh(flapFBGeo, boxMat);
  flapFront.position.set(0, h + 0.05, d / 2 + 0.09);
  flapFront.rotation.x = 0.9;
  group.add(flapFront);

  const flapBack = new THREE.Mesh(flapFBGeo, boxMat);
  flapBack.position.set(0, h + 0.07, -d / 2 - 0.07);
  flapBack.rotation.x = -0.65;
  group.add(flapBack);

  const flapLeft = new THREE.Mesh(flapLRGeo, boxMat);
  flapLeft.position.set(-w / 2 - 0.09, h + 0.06, 0);
  flapLeft.rotation.z = 0.92;
  group.add(flapLeft);

  const flapRight = new THREE.Mesh(flapLRGeo, boxMat);
  flapRight.position.set(w / 2 + 0.09, h + 0.06, 0);
  flapRight.rotation.z = -0.92;
  group.add(flapRight);

  return group;
}

export function createBlueArmchair(bag: DisposableBag): THREE.Group {
  const group = new THREE.Group();
  const seat = createLegoBrick(3, 2, 0x1a6dff, 0.34, bag, 0.44, 0.42, false);
  const back = createLegoBrick(3, 1, 0x1a6dff, 0.34, bag, 0.44, 0.9, false);
  back.position.set(0, 0.38, -0.3);
  const armL = createLegoBrick(1, 2, 0x4b5563, 0.38, bag, 0.24, 0.56, false);
  armL.position.set(-0.72, 0.14, 0.04);
  const armR = createLegoBrick(1, 2, 0x4b5563, 0.38, bag, 0.24, 0.56, false);
  armR.position.set(0.72, 0.14, 0.04);
  group.add(seat, back, armL, armR);
  return group;
}

export function createCautionBarricade(bag: DisposableBag, maxAnisotropy = 4): THREE.Group {
  const group = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#18181B';
    for (let x = -64; x < 300; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 24, 0);
      ctx.lineTo(x + 48, 64);
      ctx.lineTo(x + 24, 64);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  bag.textures.push(tex);

  const railGeo = new THREE.BoxGeometry(1.5, 0.28, 0.09);
  const railMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.4 });
  bag.geometries.push(railGeo);
  bag.materials.push(railMat);

  const legL = createLegoBrick(1, 1, 0x1a6dff, 0.3, bag, 0.34, 0.72, true);
  legL.position.set(-0.56, 0, 0);
  const legR = createLegoBrick(1, 1, 0x1a6dff, 0.3, bag, 0.34, 0.72, true);
  legR.position.set(0.56, 0, 0);

  const rail = new THREE.Mesh(railGeo, railMat);
  rail.position.set(0, 0.56, 0.05);
  rail.castShadow = true;

  group.add(legL, legR, rail);
  return group;
}

export function createLogoutDoorway(bag: DisposableBag, maxAnisotropy = 4): THREE.Group {
  const group = new THREE.Group();
  const leftPillar = createLegoBrick(1, 1, 0x1a6dff, 0.28, bag, 0.34, 2.52, false);
  leftPillar.position.set(-0.82, 0, 0);
  const rightPillar = createLegoBrick(1, 1, 0x1a6dff, 0.28, bag, 0.34, 2.52, false);
  rightPillar.position.set(0.82, 0, 0);
  const lintel = createLegoBrick(5, 1, 0x1a6dff, 0.28, bag, 0.4, 0.38, true);
  lintel.position.set(0, 2.48, 0);

  const innerGeo = new THREE.PlaneGeometry(1.3, 2.46);
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 });
  bag.geometries.push(innerGeo);
  bag.materials.push(innerMat);
  const backdrop = new THREE.Mesh(innerGeo, innerMat);
  backdrop.position.set(0, 1.24, -0.14);

  const headerSign = createSignCardMesh(
    1.22,
    0.36,
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1565D8';
      ctx.strokeStyle = '#1565D8';
      ctx.lineWidth = 10;
      ctx.strokeRect(48, 34, 48, h - 68);
      ctx.beginPath();
      ctx.moveTo(76, h / 2);
      ctx.lineTo(122, h / 2);
      ctx.lineTo(106, h / 2 - 18);
      ctx.moveTo(122, h / 2);
      ctx.lineTo(106, h / 2 + 18);
      ctx.stroke();

      ctx.fillStyle = '#1F2937';
      ctx.font = '800 72px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('Logout', 148, h / 2 + 4);
    },
    bag,
    maxAnisotropy,
    0xffffff
  );
  headerSign.position.set(0, 2.68, 0.22);

  // Small potted plant beside left post
  const potGeo = new THREE.CylinderGeometry(0.18, 0.13, 0.26, 16);
  const potMat = new THREE.MeshPhysicalMaterial({ color: 0x3b82f6, roughness: 0.4 });
  const leafGeo = new THREE.ConeGeometry(0.11, 0.34, 8);
  const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x2e9e4f, roughness: 0.4 });
  bag.geometries.push(potGeo, leafGeo);
  bag.materials.push(potMat, leafMat);

  const plantGroup = new THREE.Group();
  plantGroup.position.set(-1.26, 0, 0.24);
  const pot = new THREE.Mesh(potGeo, potMat);
  pot.position.y = 0.13;
  pot.castShadow = true;
  plantGroup.add(pot);

  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    leaf.position.set(Math.cos(ang) * 0.08, 0.36, Math.sin(ang) * 0.08);
    leaf.rotation.z = -Math.cos(ang) * 0.45;
    leaf.rotation.x = Math.sin(ang) * 0.45;
    plantGroup.add(leaf);
  }

  group.add(backdrop, leftPillar, rightPillar, lintel, headerSign, plantGroup);
  return group;
}

export function createBriefcase(bag: DisposableBag): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x18181b, roughness: 0.35, clearcoat: 0.4 });
  bag.materials.push(mat);
  const bodyGeo = new THREE.BoxGeometry(0.14, 0.32, 0.44);
  const handleGeo = new THREE.BoxGeometry(0.06, 0.09, 0.16);
  bag.geometries.push(bodyGeo, handleGeo);
  const body = new THREE.Mesh(bodyGeo, mat);
  body.position.y = -0.16;
  body.castShadow = true;
  const handle = new THREE.Mesh(handleGeo, mat);
  handle.position.y = 0.03;
  g.add(body, handle);
  return g;
}
