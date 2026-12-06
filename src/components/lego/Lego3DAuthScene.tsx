import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import * as THREE from 'three';
import type { LegoAuthMode } from './LegoAuthScene';
import {
  createContactShadow,
  createDisposableBag,
  createLegoBrick,
  createLegoStudioContext,
  createMinifig,
  createRoundedRectShape,
  createSignCardMesh,
  disposeBag,
  scheduleNextFrame,
} from './lego3dPrimitives';

interface Lego3DAuthSceneProps {
  mode: LegoAuthMode;
  activeField?: string | null;
  filledCount?: number;
  typingPulse?: number;
  className?: string;
  ariaLabel?: string;
}

export const Lego3DAuthScene: React.FC<Lego3DAuthSceneProps> = ({
  mode,
  activeField = null,
  filledCount = 0,
  typingPulse = 0,
  className = 'w-full max-w-[380px] h-[240px]',
  ariaLabel = 'Animated 3D LEGO mentor pointing to authentication steps',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const stateRef = useRef({
    mode,
    activeField,
    filledCount,
    typingPulse,
    reduced: Boolean(prefersReduced),
    lastPulse: typingPulse,
    impulse: 0,
  });

  useEffect(() => {
    const prevPulse = stateRef.current.lastPulse;
    if (typingPulse !== prevPulse) {
      stateRef.current.impulse = 1.0;
      stateRef.current.lastPulse = typingPulse;
    }
    stateRef.current.mode = mode;
    stateRef.current.activeField = activeField;
    stateRef.current.filledCount = filledCount;
    stateRef.current.typingPulse = typingPulse;
    stateRef.current.reduced = Boolean(prefersReduced);
  }, [mode, activeField, filledCount, typingPulse, prefersReduced]);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createLegoStudioContext(container, ariaLabel, 'lego-3d-auth-canvas', 31);
    if (!studio) return;

    const { renderer, scene, camera, isSoftwareGl, maxAnisotropy } = studio;
    const bag = createDisposableBag();

    camera.position.set(0.15, 1.55, 6.35);
    camera.lookAt(0.15, 1.15, 0);

    const stage = new THREE.Group();
    scene.add(stage);

    const shadow = createContactShadow(4.1, 1.8, bag, 0.52);
    shadow.position.set(0.1, 0.004, 0.1);
    stage.add(shadow);

    // 1. Bespectacled Blazer & Blue-Tie LEGO Guide on Left
    const fig = createMinifig(
      {
        outfit: 'suit',
        pose: 'standing',
        expression: 'happy',
        glasses: true,
        tie: true,
        lanyard: true,
        sneakers: false,
        suitColor: 0x1c2536,
        hoodColor: 0x1867f2,
        pantsColor: 0x262d3d,
        maxAnisotropy,
      },
      bag
    );
    fig.root.position.set(-1.02, 0.02, 0.22);
    fig.root.rotation.y = 0.28;
    stage.add(fig.root);

    // 2. Three Pulsing Bright-Blue Radial Action Rays on Far Left
    const rayShape = createRoundedRectShape(0.32, 0.085, 0.04);
    const rayGeo = new THREE.ExtrudeGeometry(rayShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    rayGeo.center();
    const rayMat = new THREE.MeshPhysicalMaterial({
      color: 0x1867f2,
      roughness: 0.24,
      clearcoat: 0.6,
      emissive: 0x1452c4,
      emissiveIntensity: 0.18,
    });
    bag.geometries.push(rayGeo);
    bag.materials.push(rayMat);

    const rayConfigs: { x: number; y: number; rz: number }[] = [
      { x: -1.74, y: 2.02, rz: -0.45 },
      { x: -1.86, y: 1.68, rz: 0.05 },
      { x: -1.72, y: 1.34, rz: 0.48 },
    ];
    const raysGroup = new THREE.Group();
    stage.add(raysGroup);
    const rays = rayConfigs.map((cfg) => {
      const m = new THREE.Mesh(rayGeo, rayMat);
      m.position.set(cfg.x, cfg.y, 0.16);
      m.rotation.z = cfg.rz;
      raysGroup.add(m);
      return m;
    });

    // 3. Crisp 3D Rounded Login / Signup / Recovery Card Plaque on Right (matching bottom-left style!)
    const cardPlaque = createSignCardMesh(
      1.78,
      2.35,
      (ctx, w, h) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);

        // Subtle card inset border
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 6;
        ctx.strokeRect(18, 18, w - 36, h - 36);

        // Blue Avatar Circle Top
        ctx.fillStyle = '#1867F2';
        ctx.beginPath();
        ctx.arc(w / 2, 118, 52, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(w / 2, 104, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(w / 2, 146, 26, Math.PI, 0);
        ctx.fill();

        // Title
        const heading =
          mode === 'signup'
            ? 'Sign Up'
            : mode === 'forgot' || mode === 'reset'
            ? 'Recover'
            : mode === 'success'
            ? 'Ready!'
            : 'Login';
        ctx.fillStyle = '#1E293B';
        ctx.font = '800 54px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(heading, w / 2, 232);

        // Input Bars
        ctx.fillStyle = '#F8FAFC';
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(54, 278, w - 108, 64, 16);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.roundRect(54, 366, w - 108, 64, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#64748B';
        ctx.font = '600 24px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(mode === 'signup' ? 'Student Details' : 'Email or Username', 82, 318);
        ctx.fillText(mode === 'forgot' ? 'Recovery Email' : 'Password', 82, 406);

        // Primary Blue Action Pill
        ctx.fillStyle = '#1867F2';
        ctx.beginPath();
        ctx.roundRect(54, 466, w - 108, 68, 18);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 28px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(heading, w / 2, 509);
      },
      bag,
      maxAnisotropy,
      0xf8fafc
    );
    cardPlaque.position.set(0.74, 1.24, -0.08);
    cardPlaque.rotation.y = -0.1;
    stage.add(cardPlaque);

    // 4. Stacked Reactive Progress Bricks beside Card (1 per filled field!)
    const progressBricks: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) {
      const col = i % 2 === 0 ? 0x1867f2 : 0x60a5fa;
      const brick = createLegoBrick(2, 1, col, 0.25, bag, 0.26, 0.2, true);
      brick.position.set(1.78, 0.04 + i * 0.24, 0.25);
      brick.scale.setScalar(0.001);
      brick.visible = false;
      stage.add(brick);
      progressBricks.push(brick);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const startTime = performance.now();
    let lastFrameTime = startTime;
    let timerId = 0;
    let disposed = false;
    let markedReady = false;

    const applyPose = (elapsed: number, dt: number) => {
      const s = stateRef.current;
      const reduced = s.reduced;
      const t = reduced ? 0.35 : elapsed;

      s.impulse = Math.max(0, s.impulse - dt * 2.8);
      const kick = reduced ? 0 : Math.sin(s.impulse * Math.PI);
      const isPassword = Boolean(s.activeField && s.activeField.toLowerCase().includes('pass'));

      // Stage gentle presentation angle + card emphasis
      stage.rotation.y = reduced ? -0.04 : -0.04 + Math.sin(t * 0.6) * 0.06;

      // Blink & Expression
      const blinkCycle = t % 4.0;
      const blink = !reduced && blinkCycle > 3.76 && blinkCycle < 3.9;
      fig.setFace(isPassword ? 'focused' : 'happy', blink);

      // Character Pointing Arm + Head Reaction to Field Entry
      if (s.mode === 'success') {
        fig.leftArmPivot.rotation.set(-2.4, 0, -0.45);
        fig.rightArmPivot.rotation.set(-2.4, 0, 0.45);
        fig.headGroup.rotation.set(-0.06, Math.sin(t * 3) * 0.12, 0);
      } else {
        // Right arm (viewer's right side) points outward right toward Login card!
        fig.rightArmPivot.rotation.set(
          -1.08 - kick * 0.22 + Math.sin(t * 2.1) * 0.06,
          -0.12,
          0.95 + kick * 0.14
        );
        // Left arm either resting at side OR slightly raised when typing password
        fig.leftArmPivot.rotation.set(
          isPassword ? -1.35 - kick * 0.15 : -0.1 + Math.sin(t * 1.6) * 0.04,
          0,
          isPassword ? -0.22 : -0.14
        );
        fig.headGroup.rotation.x = kick * 0.1 + Math.sin(t * 1.5) * 0.03;
        fig.headGroup.rotation.y = isPassword ? -0.22 : 0.18 + Math.sin(t * 1.1) * 0.06 + kick * 0.08;
      }

      // Action rays pulse strongly on typing
      const rayPulse = 1 + kick * 0.32 + Math.sin(t * 3.4) * 0.08;
      rays.forEach((ray, idx) => {
        const cfg = rayConfigs[idx];
        const boost = 1 + kick * 0.22;
        ray.scale.set(rayPulse, 1 + kick * 0.15, 1);
        ray.position.x = cfg.x - (boost - 1) * 0.35;
      });
      rayMat.emissiveIntensity = 0.18 + kick * 0.45;

      // Animate stacked LEGO bricks matching filledCount
      const targetCount = Math.min(6, Math.max(0, s.filledCount));
      progressBricks.forEach((b, idx) => {
        const active = idx < targetCount;
        if (active) {
          b.visible = true;
          const nextScale = b.scale.x + (1 - b.scale.x) * Math.min(1, dt * 10 + (reduced ? 1 : 0));
          b.scale.setScalar(nextScale);
          b.rotation.y = Math.sin(t * 1.6 + idx) * 0.08;
        } else {
          const nextScale = b.scale.x + (0.001 - b.scale.x) * Math.min(1, dt * 12 + (reduced ? 1 : 0));
          b.scale.setScalar(nextScale);
          if (nextScale < 0.04) b.visible = false;
        }
      });

      // Subtle card lift when focused
      cardPlaque.position.y = 1.24 + (s.activeField ? 0.04 : 0) + kick * 0.03;
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastFrameTime) * 0.001));
      lastFrameTime = now;
      const elapsed = (now - startTime) * 0.001;

      applyPose(elapsed, dt);
      renderer.render(scene, camera);

      if (!markedReady) {
        markedReady = true;
        setReady(true);
      }

      if (stateRef.current.reduced) return;

      scheduleNextFrame(
        renderer,
        isSoftwareGl,
        () => disposed,
        (id) => {
          timerId = id;
        },
        tick
      );
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(timerId);
      clearTimeout(timerId);
      disposeBag(bag);
      studio.cleanup();
    };
  }, [ariaLabel, mode]);

  return (
    <div
      data-testid="lego-3d-auth"
      data-ready={ready ? 'true' : 'false'}
      data-active-field={activeField || ''}
      data-filled-count={filledCount}
      data-typing-pulse={typingPulse}
      className={`bg-transparent ${className}`}
    >
      <div ref={mountRef} className="w-full h-full bg-transparent" />
    </div>
  );
};
