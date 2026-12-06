import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface Lego3DCelebrationProps {
  className?: string;
}

function detectSoftwareWebGL(): boolean {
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

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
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

function createTrapezoidTorsoGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const bw = 0.56;
  const tw = 0.44;
  const h = 0.72;
  const r = 0.05;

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
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

function createHandClawGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const outer = 0.135;
  const inner = 0.08;
  const startAngle = Math.PI * 0.28;
  const endAngle = Math.PI * 1.72;

  shape.absarc(0, 0, outer, startAngle, endAngle, false);
  shape.absarc(0, 0, inner, endAngle, startAngle, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.center();
  return geo;
}

function createHappyFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#E6C697';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle rosy celebration cheek blush
    ctx.fillStyle = 'rgba(218, 128, 102, 0.26)';
    ctx.beginPath();
    ctx.ellipse(196, 152, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(316, 152, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cheerful curved smiling eyes (centered on front UV x=256)
    ctx.strokeStyle = '#3B281E';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Left eye arch
    ctx.beginPath();
    ctx.moveTo(205, 114);
    ctx.quadraticCurveTo(222, 92, 239, 114);
    ctx.stroke();

    // Right eye arch
    ctx.beginPath();
    ctx.moveTo(273, 114);
    ctx.quadraticCurveTo(290, 92, 307, 114);
    ctx.stroke();

    // Joyful eyebrows
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(203, 86);
    ctx.quadraticCurveTo(222, 74, 240, 84);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(272, 84);
    ctx.quadraticCurveTo(290, 74, 309, 86);
    ctx.stroke();

    // Wide cheering smile with bright teeth highlight
    ctx.fillStyle = '#3B281E';
    ctx.beginPath();
    ctx.moveTo(212, 146);
    ctx.quadraticCurveTo(256, 158, 300, 146);
    ctx.quadraticCurveTo(290, 198, 256, 198);
    ctx.quadraticCurveTo(222, 198, 212, 146);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(222, 153);
    ctx.quadraticCurveTo(256, 162, 290, 153);
    ctx.quadraticCurveTo(286, 173, 256, 174);
    ctx.quadraticCurveTo(226, 173, 222, 153);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 120);
    grad.addColorStop(0, 'rgba(92, 64, 51, 0.34)');
    grad.addColorStop(0.55, 'rgba(92, 64, 51, 0.14)');
    grad.addColorStop(1, 'rgba(92, 64, 51, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLegoBrick(
  studCols: number,
  studRows: number,
  colorHex: number,
  roughness: number,
  sharedStudGeo: THREE.CylinderGeometry,
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] },
  pitch = 0.44,
  height = 0.36
): THREE.Group {
  const group = new THREE.Group();
  const w = studCols * pitch;
  const d = studRows * pitch;

  const shape = createRoundedRectShape(w, d, 0.045);
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 8,
  });
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.computeBoundingBox();
  if (bodyGeo.boundingBox) {
    const minY = bodyGeo.boundingBox.min.y;
    bodyGeo.translate(0, -minY, 0);
  }

  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness,
    metalness: 0.05,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
  });
  disposables.geometries.push(bodyGeo);
  disposables.materials.push(mat);

  const bodyMesh = new THREE.Mesh(bodyGeo, mat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  const topY = bodyGeo.boundingBox ? bodyGeo.boundingBox.max.y : height + 0.04;
  for (let c = 0; c < studCols; c++) {
    for (let r = 0; r < studRows; r++) {
      const stud = new THREE.Mesh(sharedStudGeo, mat);
      stud.position.set(
        (c - (studCols - 1) / 2) * pitch,
        topY + 0.045,
        (r - (studRows - 1) / 2) * pitch
      );
      stud.castShadow = true;
      stud.receiveShadow = true;
      group.add(stud);
    }
  }

  return group;
}

export const Lego3DCelebration: React.FC<Lego3DCelebrationProps> = ({ className = '' }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const prefersReducedRef = useRef(Boolean(prefersReduced));
  prefersReducedRef.current = Boolean(prefersReduced);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const disposables: {
      geometries: THREE.BufferGeometry[];
      materials: THREE.Material[];
      textures: THREE.Texture[];
    } = { geometries: [], materials: [], textures: [] };

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.background = 'transparent';
    renderer.domElement.setAttribute('data-testid', 'lego-3d-canvas');
    renderer.domElement.setAttribute(
      'aria-label',
      '3D celebrating LEGO engineer character standing on a brick podium'
    );
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const width = Math.max(240, container.clientWidth || 360);
    const height = Math.max(220, container.clientHeight || 280);
    renderer.setSize(width, height, false);

    const scene = new THREE.Scene();
    scene.background = null;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    disposables.textures.push(envTex);
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0.35, 2.15, 6.2);
    camera.lookAt(0, 1.35, 0);

    // 3-Point Warm/Cool Studio Lighting Rig (calibrated to avoid washing out #F7F3EB backdrop)
    const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x5c4033, 0.6);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e2, 1.45);
    keyLight.position.set(4.5, 7.5, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -3;
    keyLight.shadow.camera.right = 3;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbbe8ff, 0.55);
    fillLight.position.set(-4.2, 3.2, 3.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.75);
    rimLight.position.set(-2.2, 4.5, -4.5);
    scene.add(rimLight);

    // Shared Stud Geometry
    const sharedStudGeo = new THREE.CylinderGeometry(0.125, 0.13, 0.095, 20);
    disposables.geometries.push(sharedStudGeo);

    // Root Diorama Stage (bottom-centered at y=0)
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Soft transparent contact shadow disc right below podium
    const shadowTex = createContactShadowTexture();
    disposables.textures.push(shadowTex);
    const shadowPlaneGeo = new THREE.PlaneGeometry(3.4, 2.4);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    disposables.geometries.push(shadowPlaneGeo);
    disposables.materials.push(shadowPlaneMat);
    const contactShadow = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    contactShadow.position.y = 0.005;
    stageGroup.add(contactShadow);

    // 1. 3D Studded Brick Podium (4x2 warm earth brown base)
    const podiumGroup = createLegoBrick(
      4,
      2,
      0x75573f,
      0.58,
      sharedStudGeo,
      disposables,
      0.52,
      0.34
    );
    podiumGroup.position.y = 0.02;
    stageGroup.add(podiumGroup);

    const podiumTopBox = new THREE.Box3().setFromObject(podiumGroup);
    const podiumTopY = podiumTopBox.max.y - 0.06;

    // 2. 3D LEGO Minifigure (pivoted cleanly above podium)
    const minifigGroup = new THREE.Group();
    minifigGroup.position.y = podiumTopY;
    stageGroup.add(minifigGroup);

    // ABS Materials with deliberate roughness variation (>= 0.25 diff across parts)
    const legMat = new THREE.MeshPhysicalMaterial({
      color: 0x348ab3,
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.6,
      clearcoatRoughness: 0.18,
    });
    const hipMat = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.56,
      metalness: 0.05,
    });
    const torsoMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.02,
      clearcoat: 0.45,
      clearcoatRoughness: 0.24,
    });
    const badgeMat = new THREE.MeshPhysicalMaterial({
      color: 0x4a9fc4,
      roughness: 0.18,
      metalness: 0.1,
      clearcoat: 0.75,
    });
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6c697,
      roughness: 0.36,
      metalness: 0.02,
      clearcoat: 0.35,
    });
    const capMat = new THREE.MeshPhysicalMaterial({
      color: 0x348ab3,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });
    disposables.materials.push(legMat, hipMat, torsoMat, badgeMat, skinMat, capMat);

    // Legs & Feet
    const legsGroup = new THREE.Group();
    minifigGroup.add(legsGroup);

    const footGeo = new THREE.BoxGeometry(0.36, 0.14, 0.44);
    const legColGeo = new THREE.BoxGeometry(0.36, 0.56, 0.32);
    const hipBarGeo = new THREE.BoxGeometry(0.84, 0.16, 0.36);
    const hipCenterGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.34, 16);
    hipCenterGeo.rotateZ(Math.PI / 2);
    disposables.geometries.push(footGeo, legColGeo, hipBarGeo, hipCenterGeo);

    [-0.23, 0.23].forEach((xPos) => {
      const foot = new THREE.Mesh(footGeo, legMat);
      foot.position.set(xPos, 0.07, 0.05);
      foot.castShadow = true;
      foot.receiveShadow = true;
      legsGroup.add(foot);

      const legCol = new THREE.Mesh(legColGeo, legMat);
      legCol.position.set(xPos, 0.42, -0.01);
      legCol.castShadow = true;
      legCol.receiveShadow = true;
      legsGroup.add(legCol);
    });

    const hipBar = new THREE.Mesh(hipBarGeo, hipMat);
    hipBar.position.set(0, 0.76, -0.01);
    hipBar.castShadow = true;
    legsGroup.add(hipBar);

    const hipPin = new THREE.Mesh(hipCenterGeo, hipMat);
    hipPin.position.set(0, 0.76, -0.01);
    legsGroup.add(hipPin);

    // Upper Body Group (bounces slightly independently on celebration)
    const upperBody = new THREE.Group();
    upperBody.position.y = 0.84;
    minifigGroup.add(upperBody);

    // Torso
    const torsoGeo = createTrapezoidTorsoGeometry();
    disposables.geometries.push(torsoGeo);
    const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
    torsoMesh.position.set(0, 0.4, -0.01);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    upperBody.add(torsoMesh);

    // Raised 3D chest badge brick
    const chestBadgeGeo = new THREE.BoxGeometry(0.36, 0.16, 0.06);
    const chestStripeGeo = new THREE.BoxGeometry(0.62, 0.055, 0.04);
    disposables.geometries.push(chestBadgeGeo, chestStripeGeo);
    const chestBadge = new THREE.Mesh(chestBadgeGeo, badgeMat);
    chestBadge.position.set(0, 0.44, 0.255);
    upperBody.add(chestBadge);

    const chestStripe = new THREE.Mesh(chestStripeGeo, hipMat);
    chestStripe.position.set(0, 0.22, 0.255);
    upperBody.add(chestStripe);

    // Neck cylinder
    const neckGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.14, 20);
    disposables.geometries.push(neckGeo);
    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.set(0, 0.84, -0.01);
    upperBody.add(neck);

    // Cheering Arms + C-Clamp Hands
    const shoulderGeo = new THREE.SphereGeometry(0.13, 16, 16);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.12, 0.22, 0.05),
      new THREE.Vector3(0.22, 0.46, 0.12),
    ]);
    const armTubeGeo = new THREE.TubeGeometry(armCurve, 14, 0.105, 14, false);
    const wristGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.12, 12);
    const handClawGeo = createHandClawGeometry();
    disposables.geometries.push(shoulderGeo, armTubeGeo, wristGeo, handClawGeo);

    // Left Arm (holding up 3D Sky-Blue LEGO Trophy Brick)
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.54, 0.66, -0.01);
    upperBody.add(leftArmPivot);

    const lShoulder = new THREE.Mesh(shoulderGeo, torsoMat);
    leftArmPivot.add(lShoulder);

    const lArmMesh = new THREE.Mesh(armTubeGeo, torsoMat);
    lArmMesh.scale.x = -1;
    lArmMesh.castShadow = true;
    leftArmPivot.add(lArmMesh);

    const lWrist = new THREE.Mesh(wristGeo, skinMat);
    lWrist.position.set(-0.23, 0.51, 0.14);
    lWrist.rotation.z = 0.25;
    leftArmPivot.add(lWrist);

    const lHand = new THREE.Mesh(handClawGeo, skinMat);
    lHand.position.set(-0.26, 0.62, 0.16);
    lHand.rotation.set(Math.PI / 2, 0.15, 0.4);
    lHand.castShadow = true;
    leftArmPivot.add(lHand);

    // Trophy 2x1 LEGO Brick in Left Hand!
    const trophyBrick = createLegoBrick(
      2,
      1,
      0x4a9fc4,
      0.16,
      sharedStudGeo,
      disposables,
      0.26,
      0.22
    );
    trophyBrick.position.set(-0.28, 0.72, 0.18);
    trophyBrick.rotation.set(0.15, 0.35, 0.14);
    leftArmPivot.add(trophyBrick);

    // Right Arm (raised waving triumphantly)
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.54, 0.66, -0.01);
    upperBody.add(rightArmPivot);

    const rShoulder = new THREE.Mesh(shoulderGeo, torsoMat);
    rightArmPivot.add(rShoulder);

    const rArmMesh = new THREE.Mesh(armTubeGeo, torsoMat);
    rArmMesh.castShadow = true;
    rightArmPivot.add(rArmMesh);

    const rWrist = new THREE.Mesh(wristGeo, skinMat);
    rWrist.position.set(0.23, 0.51, 0.14);
    rWrist.rotation.z = -0.25;
    rightArmPivot.add(rWrist);

    const rHand = new THREE.Mesh(handClawGeo, skinMat);
    rHand.position.set(0.26, 0.62, 0.16);
    rHand.rotation.set(Math.PI / 2, -0.15, -0.4);
    rHand.castShadow = true;
    rightArmPivot.add(rHand);

    // 3D LEGO Head + Face Texture + Cap
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.14, 0.0);
    upperBody.add(headGroup);

    const faceTex = createHappyFaceTexture(renderer.capabilities.getMaxAnisotropy());
    disposables.textures.push(faceTex);

    // Lathe profile for authentic curved LEGO head shoulders/chin
    const headPoints = [
      new THREE.Vector2(0.0, -0.27),
      new THREE.Vector2(0.22, -0.27),
      new THREE.Vector2(0.32, -0.22),
      new THREE.Vector2(0.34, -0.11),
      new THREE.Vector2(0.34, 0.14),
      new THREE.Vector2(0.31, 0.24),
      new THREE.Vector2(0.22, 0.28),
      new THREE.Vector2(0.0, 0.28),
    ];
    const headGeo = new THREE.LatheGeometry(headPoints, 32);
    // Rotate 180deg so UV x=0.5 (phi=PI) faces +Z directly toward the camera
    headGeo.rotateY(Math.PI);
    const headMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.4,
      clearcoatRoughness: 0.22,
    });
    disposables.geometries.push(headGeo);
    disposables.materials.push(headMat);

    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    // Top Head Stud
    const headStudGeo = new THREE.CylinderGeometry(0.15, 0.155, 0.1, 20);
    disposables.geometries.push(headStudGeo);
    const headStud = new THREE.Mesh(headStudGeo, skinMat);
    headStud.position.y = 0.31;
    headGroup.add(headStud);

    // 3D Engineer Cap (Dome + Brim)
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.22, 0);
    capGroup.rotation.x = -0.08;
    headGroup.add(capGroup);

    const capDomeGeo = new THREE.SphereGeometry(0.365, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.54);
    const capRimGeo = new THREE.TorusGeometry(0.355, 0.03, 10, 28);
    capRimGeo.rotateX(Math.PI / 2);

    const brimShape = new THREE.Shape();
    brimShape.absarc(0, 0, 0.36, 0, Math.PI, false);
    brimShape.closePath();
    const brimGeo = new THREE.ExtrudeGeometry(brimShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    brimGeo.rotateX(Math.PI / 2);
    brimGeo.translate(0, 0.025, 0.14);

    disposables.geometries.push(capDomeGeo, capRimGeo, brimGeo);

    const capDome = new THREE.Mesh(capDomeGeo, capMat);
    capDome.scale.set(1.0, 0.72, 1.0);
    capDome.castShadow = true;
    capGroup.add(capDome);

    const capBand = new THREE.Mesh(capRimGeo, capMat);
    capBand.position.y = 0.01;
    capGroup.add(capBand);

    const capBrim = new THREE.Mesh(brimGeo, capMat);
    capBrim.castShadow = true;
    capGroup.add(capBrim);

    // 3. Orbiting 3D LEGO Confetti Bricks (real studded mini bricks)
    const confettiConfigs = [
      { pos: [-1.82, 1.95, -0.1], color: 0x348ab3, cols: 2, rows: 1, phase: 0.0, speed: 1.4 },
      { pos: [1.55, 2.25, 0.25], color: 0x6ec3e8, cols: 1, rows: 1, phase: 1.1, speed: 1.7 },
      { pos: [-1.62, 1.05, -0.25], color: 0x5c4033, cols: 1, rows: 1, phase: 2.3, speed: 1.3 },
      { pos: [1.62, 1.2, -0.15], color: 0x75573f, cols: 2, rows: 1, phase: 3.1, speed: 1.5 },
      { pos: [-0.95, 2.95, -0.35], color: 0x6ec3e8, cols: 1, rows: 1, phase: 4.2, speed: 1.8 },
      { pos: [1.08, 2.85, -0.25], color: 0x348ab3, cols: 1, rows: 1, phase: 5.0, speed: 1.6 },
    ];

    const confettiItems = confettiConfigs.map((cfg) => {
      const brick = createLegoBrick(
        cfg.cols,
        cfg.rows,
        cfg.color,
        0.22,
        sharedStudGeo,
        disposables,
        0.22,
        0.16
      );
      brick.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      stageGroup.add(brick);
      return {
        mesh: brick,
        baseX: cfg.pos[0],
        baseY: cfg.pos[1],
        baseZ: cfg.pos[2],
        phase: cfg.phase,
        speed: cfg.speed,
      };
    });

    // ResizeObserver for crisp responsive viewport updates
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(220, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Pre-warm shaders on hardware GPUs (never on software WebGL per threejs skill)
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Software-WebGL paced animation loop (uses performance.now to avoid THREE.Clock deprecation)
    const startTime = performance.now();
    let frameId = 0;
    let disposed = false;
    let markedReady = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const applyPose = (elapsed: number) => {
      const reduced = prefersReducedRef.current;
      const t = reduced ? 0.45 : elapsed;

      // Subtle charismatic 3D showcase turntable sway + celebratory bounce
      stageGroup.rotation.y = reduced ? -0.14 : Math.sin(t * 0.9) * 0.24 - 0.1;

      const hop = reduced ? 0 : Math.abs(Math.sin(t * 2.8)) * 0.08;
      minifigGroup.position.y = podiumTopY + hop;
      contactShadow.scale.setScalar(1 - hop * 0.65);

      upperBody.rotation.z = reduced ? 0 : Math.sin(t * 2.2) * 0.04;
      headGroup.rotation.y = reduced ? 0.06 : Math.sin(t * 1.4) * 0.12;
      headGroup.rotation.z = reduced ? 0 : Math.sin(t * 2.4) * 0.05;

      // Joyful arm cheers
      leftArmPivot.rotation.z = reduced ? 0.15 : 0.18 + Math.sin(t * 4.2) * 0.14;
      leftArmPivot.rotation.x = reduced ? -0.12 : -0.12 + Math.cos(t * 3.1) * 0.08;

      rightArmPivot.rotation.z = reduced ? -0.18 : -0.18 - Math.sin(t * 4.2 + 0.6) * 0.16;
      rightArmPivot.rotation.x = reduced ? -0.12 : -0.12 + Math.sin(t * 3.1) * 0.08;

      // Orbiting 3D LEGO confetti bricks
      for (let i = 0; i < confettiItems.length; i++) {
        const item = confettiItems[i];
        item.mesh.position.y = item.baseY + Math.sin(t * item.speed + item.phase) * 0.14;
        item.mesh.position.x = item.baseX + Math.cos(t * 0.8 + item.phase) * 0.06;
        item.mesh.rotation.x = t * 0.9 + item.phase;
        item.mesh.rotation.y = t * 1.2 + item.phase;
      }
    };

    const tick = () => {
      if (disposed) return;
      const elapsed = (performance.now() - startTime) * 0.001;
      applyPose(elapsed);
      renderer.render(scene, camera);

      if (!markedReady) {
        markedReady = true;
        setSceneReady(true);
      }

      if (prefersReducedRef.current) {
        // Static accessible frame for reduced-motion users
        return;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();

      disposables.geometries.forEach((g) => g.dispose());
      disposables.materials.forEach((m) => m.dispose());
      disposables.textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      data-testid="lego-3d-celebration"
      data-ready={sceneReady ? 'true' : 'false'}
      className={`relative mx-auto w-full max-w-[360px] sm:max-w-[420px] h-[250px] sm:h-[290px] bg-transparent ${className}`}
    >
      <div ref={mountRef} className="w-full h-full bg-transparent" />
    </div>
  );
};
