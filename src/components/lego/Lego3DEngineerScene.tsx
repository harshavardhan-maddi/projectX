import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import * as THREE from 'three';
import {
  createBeanbagChair,
  createBooksAndMug,
  createContactShadow,
  createDisposableBag,
  createLaptopMesh,
  createLegoStudioContext,
  createMinifig,
  createRoundedRectShape,
  createSignCardMesh,
  createSpinnerRing3D,
  disposeBag,
  scheduleNextFrame,
} from './lego3dPrimitives';

interface Lego3DEngineerSceneProps {
  className?: string;
  ariaLabel?: string;
  showBufferingPill?: boolean;
}

export const Lego3DEngineerScene: React.FC<Lego3DEngineerSceneProps> = ({
  className = 'w-full max-w-[360px] h-[220px]',
  ariaLabel = '3D LEGO builder relaxing in a blue beanbag chair with laptop while buffering',
  showBufferingPill = true,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const prefersReducedRef = useRef(Boolean(prefersReduced));
  prefersReducedRef.current = Boolean(prefersReduced);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createLegoStudioContext(container, ariaLabel, 'lego-3d-loader-canvas', 31);
    if (!studio) return;

    const { renderer, scene, camera, isSoftwareGl, maxAnisotropy } = studio;
    const bag = createDisposableBag();

    camera.position.set(0.28, 2.02, 6.55);
    camera.lookAt(0.18, 1.08, 0);

    const stage = new THREE.Group();
    scene.add(stage);

    // Subtle ground contact shadow only (no box / no card background)
    const contactShadow = createContactShadow(4.2, 2.0, bag, 0.58);
    contactShadow.position.set(-0.05, 0.004, 0.1);
    stage.add(contactShadow);

    // 1. Cobalt-Blue Beanbag Chair
    const beanbag = createBeanbagChair(bag);
    beanbag.position.set(-0.42, 0.02, -0.08);
    beanbag.rotation.y = 0.42;
    stage.add(beanbag);

    // 2. Reclined LEGO Figure (hoodie + inner blue hood + curly hair + sneakers)
    const fig = createMinifig(
      {
        outfit: 'hoodie',
        pose: 'reclined',
        expression: 'waiting',
        lanyard: true,
        sneakers: true,
        hoodColor: 0x1565f0,
        suitColor: 0x1c1f26,
        pantsColor: 0x262930,
        maxAnisotropy,
      },
      bag
    );
    fig.root.position.set(-0.4, 0.18, 0.02);
    fig.root.rotation.y = 0.52;
    fig.upperBody.rotation.x = -0.26;
    fig.leftLegPivot.rotation.x = -1.32;
    fig.rightLegPivot.rotation.x = -1.24;
    stage.add(fig.root);

    // Right arm bent supporting cheek/chin in thoughtful buffering pose
    fig.rightArmPivot.rotation.set(-1.35, 0.15, -0.78);
    // Left arm supporting laptop on lap
    fig.leftArmPivot.rotation.set(-0.85, -0.25, 0.35);

    // 3. Dark Slate Laptop Resting on Lap
    const laptop = createLaptopMesh(bag, true);
    laptop.group.position.set(0.28, 0.78, 0.46);
    laptop.group.rotation.set(0.08, -0.45, -0.05);
    stage.add(laptop.group);

    // 4. Stack of 3 Books (Blue/White/Blue) + White Coffee Mug on Bottom-Left
    const { group: booksGroup, mug } = createBooksAndMug(bag);
    booksGroup.position.set(-1.58, 0.02, 0.52);
    booksGroup.rotation.y = 0.25;
    stage.add(booksGroup);

    // 5. Two Blue Floating Thought/Motion Wedges Top-Left of Head
    const wedgeShape = createRoundedRectShape(0.11, 0.28, 0.04);
    const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    wedgeGeo.center();
    const wedgeMat = new THREE.MeshPhysicalMaterial({
      color: 0x1565f0,
      roughness: 0.24,
      clearcoat: 0.6,
    });
    bag.geometries.push(wedgeGeo);
    bag.materials.push(wedgeMat);

    const wedgeA = new THREE.Mesh(wedgeGeo, wedgeMat);
    wedgeA.position.set(-1.26, 2.04, 0.05);
    wedgeA.rotation.z = 0.52;
    stage.add(wedgeA);

    const wedgeB = new THREE.Mesh(wedgeGeo, wedgeMat);
    wedgeB.position.set(-1.42, 1.72, 0.05);
    wedgeB.rotation.z = 1.05;
    wedgeB.scale.setScalar(0.82);
    stage.add(wedgeB);

    // 6. Floating 3D Rotating 10-Pill Blue Spinner Ring (Top-Right above Laptop)
    const spinner = createSpinnerRing3D(bag, 10);
    spinner.group.position.set(1.22, 2.08, 0.14);
    spinner.group.scale.setScalar(0.92);
    stage.add(spinner.group);

    // 7. Optional Crisp 3D "Buffering..." Pill Badge below Spinner (clear of laptop lid)
    let pillBadge: THREE.Group | null = null;
    if (showBufferingPill) {
      pillBadge = createSignCardMesh(
        1.32,
        0.38,
        (ctx, w, h) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#143D73';
          ctx.font = '800 76px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('Buffering...', w / 2, h / 2 + 3);
        },
        bag,
        maxAnisotropy,
        0x1565f0
      );
      pillBadge.position.set(1.22, 1.28, 0.18);
      stage.add(pillBadge);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const startTime = performance.now();
    let timerId = 0;
    let disposed = false;
    let markedReady = false;
    const baseColor = new THREE.Color();
    const brightBlue = new THREE.Color(0x1463f3);
    const paleBlue = new THREE.Color(0xc5e1ff);

    const applyPose = (elapsed: number) => {
      const reduced = prefersReducedRef.current;
      const t = reduced ? 0.4 : elapsed;

      // Gentle 3D presentation float
      stage.rotation.y = reduced ? -0.08 : -0.06 + Math.sin(t * 0.65) * 0.08;

      // Subtle breathing, head tilt & occasional blink
      fig.upperBody.rotation.x = -0.26 + Math.sin(t * 1.6) * 0.025;
      fig.headGroup.rotation.z = Math.sin(t * 1.3) * 0.05 - 0.08;
      fig.headGroup.rotation.y = -0.1 + Math.sin(t * 0.9) * 0.07;

      const blinkCycle = t % 3.6;
      const shouldBlink = !reduced && blinkCycle > 3.38 && blinkCycle < 3.54;
      fig.setFace('waiting', shouldBlink);

      // Gentle foot tap & laptop bob
      fig.rightLegPivot.rotation.x = -1.24 + Math.sin(t * 2.8) * 0.035;
      laptop.group.position.y = 0.78 + Math.sin(t * 1.6) * 0.015;
      mug.rotation.y = Math.sin(t * 0.8) * 0.08;

      // Floating blue thought ticks bob
      wedgeA.position.y = 2.04 + Math.sin(t * 2.4) * 0.06;
      wedgeB.position.y = 1.72 + Math.cos(t * 2.4) * 0.05;

      // Sequential 3D pill spinner glow chase + smooth spin
      const count = spinner.pillMaterials.length;
      const activePos = reduced ? 0 : (t * 7.5) % count;
      for (let i = 0; i < count; i++) {
        const dist = (i - activePos + count) % count;
        const fade = Math.max(0, Math.min(1, dist / (count - 1)));
        baseColor.copy(brightBlue).lerp(paleBlue, fade);
        spinner.pillMaterials[i].color.copy(baseColor);
        spinner.pillMaterials[i].emissiveIntensity = 0.1 + (1 - fade) * 0.42;
      }
      spinner.group.position.y = 2.08 + Math.sin(t * 2.0) * 0.04;

      if (pillBadge) {
        pillBadge.position.y = 1.28 + Math.cos(t * 1.8) * 0.025;
      }
    };

    const tick = () => {
      if (disposed) return;
      const elapsed = (performance.now() - startTime) * 0.001;
      applyPose(elapsed);
      renderer.render(scene, camera);

      if (!markedReady) {
        markedReady = true;
        setReady(true);
      }

      if (prefersReducedRef.current) return;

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
  }, [ariaLabel, showBufferingPill]);

  return (
    <div
      data-testid="lego-3d-loader"
      data-ready={ready ? 'true' : 'false'}
      className={`bg-transparent ${className}`}
    >
      <div ref={mountRef} className="w-full h-full bg-transparent" />
    </div>
  );
};
