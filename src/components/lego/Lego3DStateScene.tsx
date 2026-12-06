import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import * as THREE from 'three';
import {
  createBlueArmchair,
  createBriefcase,
  createCautionBarricade,
  createContactShadow,
  createDisposableBag,
  createLaptopMesh,
  createLegoBrick,
  createLegoStudioContext,
  createLogoutDoorway,
  createMinifig,
  createOpenCardboardBox,
  createRoundedRectShape,
  createSignCardMesh,
  disposeBag,
  scheduleNextFrame,
} from './lego3dPrimitives';

export type Lego3DStateVariant = 'not-found' | 'nothing-here' | 'logged-out' | 'zero-updates';

interface Lego3DStateSceneProps {
  variant: Lego3DStateVariant;
  className?: string;
  ariaLabel?: string;
}

export const Lego3DStateScene: React.FC<Lego3DStateSceneProps> = ({
  variant,
  className = 'w-full max-w-[380px] h-[230px]',
  ariaLabel = 'Animated 3D LEGO illustration',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const prefersReducedRef = useRef(Boolean(prefersReduced));
  prefersReducedRef.current = Boolean(prefersReduced);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createLegoStudioContext(
      container,
      ariaLabel,
      `lego-3d-state-${variant}-canvas`,
      32
    );
    if (!studio) return;

    const { renderer, scene, camera, isSoftwareGl, maxAnisotropy } = studio;
    const bag = createDisposableBag();

    camera.position.set(0.15, 1.75, 6.45);
    camera.lookAt(0.1, 1.15, 0);

    const stage = new THREE.Group();
    scene.add(stage);

    const shadow = createContactShadow(4.4, 2.0, bag, 0.52);
    shadow.position.set(0, 0.004, 0.1);
    stage.add(shadow);

    let animateScene: (t: number, reduced: boolean) => void = () => {};

    if (variant === 'not-found') {
      // 1. Caution barricade clearly visible behind left shoulder
      const barricade = createCautionBarricade(bag, maxAnisotropy);
      barricade.position.set(-1.68, 0.02, -0.35);
      barricade.rotation.y = 0.22;
      stage.add(barricade);

      // 2. Worried blazer + lanyard LEGO figure scratching head on left
      const fig = createMinifig(
        {
          outfit: 'suit',
          pose: 'standing',
          expression: 'worried',
          lanyard: true,
          sneakers: true,
          suitColor: 0x1c212b,
          hoodColor: 0x1867f2,
          pantsColor: 0x262a33,
          maxAnisotropy,
        },
        bag
      );
      fig.root.position.set(-0.92, 0.02, 0.28);
      fig.root.rotation.y = 0.2;
      stage.add(fig.root);

      // Left arm down at side, right arm elbow outward scratching side of curly hair
      fig.leftArmPivot.rotation.set(0.08, 0, -0.18);
      fig.rightArmPivot.rotation.set(-2.45, 0, 0.36);

      // 3. Sculpted 3D Blue "?" Marks above head (no rectangular card wrapper!)
      const qMat = new THREE.MeshPhysicalMaterial({
        color: 0x1867f2,
        roughness: 0.22,
        clearcoat: 0.65,
      });
      bag.materials.push(qMat);
      const qCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.1, 0.16, 0),
        new THREE.Vector3(-0.04, 0.26, 0),
        new THREE.Vector3(0.09, 0.24, 0),
        new THREE.Vector3(0.1, 0.12, 0),
        new THREE.Vector3(0.0, 0.03, 0),
        new THREE.Vector3(0.0, -0.05, 0),
      ]);
      const qTubeGeo = new THREE.TubeGeometry(qCurve, 16, 0.042, 10, false);
      const qDotGeo = new THREE.SphereGeometry(0.046, 12, 10);
      bag.geometries.push(qTubeGeo, qDotGeo);

      const makeSculptedQ = (scale: number) => {
        const g = new THREE.Group();
        const hook = new THREE.Mesh(qTubeGeo, qMat);
        const dot = new THREE.Mesh(qDotGeo, qMat);
        dot.position.set(0, -0.14, 0);
        g.add(hook, dot);
        g.scale.setScalar(scale);
        return g;
      };

      const qLeft = makeSculptedQ(1.05);
      qLeft.position.set(-1.12, 2.48, 0.22);
      qLeft.rotation.z = 0.18;
      stage.add(qLeft);

      const qRight = makeSculptedQ(0.85);
      qRight.position.set(-0.42, 2.42, 0.22);
      qRight.rotation.z = -0.24;
      stage.add(qRight);

      // 4. Tall angled 404 Error Page Not Found brick easel on right
      const easel = createSignCardMesh(
        1.85,
        2.35,
        (ctx, w, h) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);

          ctx.fillStyle = '#1867F2';
          ctx.fillRect(0, 0, w, 40);

          ctx.fillStyle = '#1867F2';
          ctx.font = '900 176px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('404', w / 2, 240);

          ctx.fillStyle = '#18181B';
          ctx.font = '800 84px system-ui, -apple-system, sans-serif';
          ctx.fillText('Error', w / 2, 345);

          ctx.fillStyle = '#334155';
          ctx.font = '700 44px system-ui, -apple-system, sans-serif';
          ctx.fillText('Page Not Found', w / 2, 425);

          ctx.fillStyle = '#1867F2';
          ctx.beginPath();
          ctx.roundRect(116, 485, w - 232, 82, 22);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 34px system-ui, -apple-system, sans-serif';
          ctx.fillText('Go Home', w / 2, 538);
        },
        bag,
        maxAnisotropy,
        0xffffff,
        0x1867f2
      );
      easel.position.set(0.88, 1.24, 0.02);
      easel.rotation.set(-0.08, -0.14, 0);
      stage.add(easel);

      animateScene = (t, reduced) => {
        stage.rotation.y = reduced ? -0.04 : -0.04 + Math.sin(t * 0.65) * 0.08;
        fig.rightArmPivot.rotation.x = -2.45 + Math.sin(t * 5.2) * 0.14;
        fig.headGroup.rotation.z = Math.sin(t * 2.1) * 0.07;
        fig.headGroup.rotation.y = 0.12 + Math.sin(t * 1.4) * 0.08;
        const blink = !reduced && t % 3.5 > 3.3 && t % 3.5 < 3.45;
        fig.setFace('worried', blink);

        qLeft.position.y = 2.48 + Math.sin(t * 2.4) * 0.08;
        qLeft.rotation.z = 0.18 + Math.sin(t * 1.8) * 0.1;
        qRight.position.y = 2.42 + Math.cos(t * 2.2) * 0.08;
      };
    } else if (variant === 'logged-out') {
      // 1. Blue Doorway + Potted Plant
      const doorway = createLogoutDoorway(bag, maxAnisotropy);
      doorway.position.set(-0.4, 0.02, -0.2);
      stage.add(doorway);

      // 2. Cheerful Suit-and-Tie LEGO Character with Briefcase Walking Out & Waving
      const fig = createMinifig(
        {
          outfit: 'suit',
          pose: 'standing',
          expression: 'happy',
          tie: true,
          sneakers: false,
          suitColor: 0x1e293b,
          hoodColor: 0x1867f2,
          pantsColor: 0x262f42,
          maxAnisotropy,
        },
        bag
      );
      fig.root.position.set(-0.42, 0.04, 0.36);
      fig.root.rotation.y = 0.22;
      stage.add(fig.root);

      const briefcase = createBriefcase(bag);
      briefcase.position.set(0, -0.56, 0.14);
      fig.leftArmPivot.add(briefcase);

      // 3. White "You have been logged out!" Sign Plaque on Right
      const loggedOutSign = createSignCardMesh(
        1.55,
        1.32,
        (ctx, w, h) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);

          // Green Check Circle
          ctx.fillStyle = '#16A34A';
          ctx.beginPath();
          ctx.arc(w / 2, 118, 48, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 12;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(w / 2 - 20, 120);
          ctx.lineTo(w / 2 - 4, 136);
          ctx.lineTo(w / 2 + 24, 102);
          ctx.stroke();

          ctx.fillStyle = '#1E293B';
          ctx.font = '800 44px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('You have', w / 2, 232);
          ctx.fillText('been logged out!', w / 2, 290);
        },
        bag,
        maxAnisotropy,
        0xffffff
      );
      loggedOutSign.position.set(1.12, 1.38, 0.26);
      loggedOutSign.rotation.y = -0.12;
      stage.add(loggedOutSign);

      animateScene = (t, reduced) => {
        stage.rotation.y = reduced ? -0.05 : -0.05 + Math.sin(t * 0.6) * 0.07;

        // Gentle walking stride out the door + cheerful goodbye wave outward
        const stride = reduced ? 0.22 : Math.sin(t * 3.0) * 0.24;
        fig.leftLegPivot.rotation.x = stride;
        fig.rightLegPivot.rotation.x = -stride;
        fig.leftArmPivot.rotation.set(0.18 - stride * 0.5, 0, -0.22);

        // Right arm raised waving cleanly outward beside shoulder
        fig.rightArmPivot.rotation.set(-2.15, 0, 0.62 + Math.sin(t * 6.5) * 0.24);
        fig.headGroup.rotation.y = 0.06 + Math.sin(t * 1.6) * 0.08;
        const blink = !reduced && t % 3.8 > 3.55 && t % 3.8 < 3.7;
        fig.setFace('happy', blink);

        loggedOutSign.position.y = 1.42 + Math.sin(t * 1.8) * 0.04;
      };
    } else if (variant === 'zero-updates') {
      // 1. Bright Blue LEGO Armchair on Left
      const armchair = createBlueArmchair(bag);
      armchair.position.set(-0.98, 0.02, -0.06);
      armchair.rotation.y = 0.35;
      stage.add(armchair);

      // 2. Bespectacled LEGO Character Sitting Calmly Holding Tablet
      const fig = createMinifig(
        {
          outfit: 'suit',
          pose: 'seated',
          expression: 'happy',
          glasses: true,
          lanyard: true,
          sneakers: true,
          suitColor: 0x1c212b,
          hoodColor: 0x1867f2,
          pantsColor: 0x333945,
          maxAnisotropy,
        },
        bag
      );
      fig.root.position.set(-0.98, 0.38, 0.06);
      fig.root.rotation.y = 0.35;
      stage.add(fig.root);

      fig.leftArmPivot.rotation.set(-0.95, 0.22, 0.32);
      fig.rightArmPivot.rotation.set(-0.95, -0.22, -0.32);

      // Tablet held in both hands
      const tabletGeo = new THREE.BoxGeometry(0.56, 0.4, 0.05);
      const tabletMat = new THREE.MeshPhysicalMaterial({ color: 0x1f2937, roughness: 0.3, clearcoat: 0.4 });
      bag.geometries.push(tabletGeo);
      bag.materials.push(tabletMat);
      const tablet = new THREE.Mesh(tabletGeo, tabletMat);
      tablet.position.set(-0.82, 1.18, 0.62);
      tablet.rotation.set(-0.6, 0.35, 0);
      stage.add(tablet);

      // 3. Stack of 3 Blue Books Bottom-Right
      const bookGeo = new THREE.BoxGeometry(0.6, 0.11, 0.44);
      const bookMat = new THREE.MeshPhysicalMaterial({ color: 0x1867f2, roughness: 0.35, clearcoat: 0.35 });
      bag.geometries.push(bookGeo);
      bag.materials.push(bookMat);
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Mesh(bookGeo, bookMat);
        b.position.set(1.58, 0.06 + i * 0.115, 0.35);
        b.rotation.y = (i - 1) * 0.14;
        b.castShadow = true;
        stage.add(b);
      }

      // 4. White "Zero Updates / You're all caught up!" Display Plaque
      const zeroSign = createSignCardMesh(
        1.85,
        1.85,
        (ctx, w, h) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);

          // Blue Bell Icon
          ctx.fillStyle = '#1867F2';
          ctx.beginPath();
          ctx.arc(w / 2 - 14, 130, 56, Math.PI, 0);
          ctx.lineTo(w / 2 + 54, 210);
          ctx.lineTo(w / 2 - 82, 210);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.arc(w / 2 - 14, 218, 18, 0, Math.PI);
          ctx.fill();

          // Red/Coral Crossed-Out Circle Badge
          ctx.fillStyle = '#EA580C';
          ctx.beginPath();
          ctx.arc(w / 2 + 38, 178, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(w / 2 + 38, 178, 18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(w / 2 + 25, 165);
          ctx.lineTo(w / 2 + 51, 191);
          ctx.stroke();

          ctx.fillStyle = '#1E293B';
          ctx.font = '800 54px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Zero Updates', w / 2, 315);

          ctx.fillStyle = '#475569';
          ctx.font = '600 32px system-ui, -apple-system, sans-serif';
          ctx.fillText("You're all caught up!", w / 2, 376);

          // Friendly smiley circle bottom
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(w / 2, 444, 26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(w / 2 - 9, 438, 3.5, 0, Math.PI * 2);
          ctx.arc(w / 2 + 9, 438, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(w / 2, 446, 11, 0.2, Math.PI - 0.2);
          ctx.stroke();
        },
        bag,
        maxAnisotropy,
        0xffffff
      );
      zeroSign.position.set(0.88, 1.48, -0.18);
      zeroSign.rotation.y = -0.1;
      stage.add(zeroSign);

      animateScene = (t, reduced) => {
        stage.rotation.y = reduced ? -0.04 : -0.04 + Math.sin(t * 0.6) * 0.07;
        fig.rightLegPivot.rotation.x = -Math.PI / 2 + 0.08 + Math.sin(t * 2.4) * 0.05;
        fig.headGroup.rotation.x = 0.08 + Math.sin(t * 1.4) * 0.03;
        fig.headGroup.rotation.y = -0.05 + Math.sin(t * 0.9) * 0.06;
        const blink = !reduced && t % 4.1 > 3.85 && t % 4.1 < 4.0;
        fig.setFace('happy', blink);
        zeroSign.position.y = 1.48 + Math.sin(t * 1.6) * 0.03;
      };
    } else {
      // 'nothing-here' (Top-Center of reference image!)
      // 1. White Counter with Blue Top Trim
      const counterBase = createLegoBrick(4, 2, 0xf8fafc, 0.35, bag, 0.44, 0.72, false);
      counterBase.position.set(-0.75, 0.02, 0.05);
      const counterTrim = createLegoBrick(4, 2, 0x1867f2, 0.28, bag, 0.44, 0.1, false);
      counterTrim.position.set(-0.75, 0.74, 0.05);
      stage.add(counterBase, counterTrim);

      // 2. Curly-Haired LEGO Builder Leaning Chin on Hand Behind Counter
      const fig = createMinifig(
        {
          outfit: 'suit',
          pose: 'seated',
          expression: 'puzzled',
          lanyard: false,
          suitColor: 0x1c212b,
          pantsColor: 0x262a33,
          maxAnisotropy,
        },
        bag
      );
      fig.root.position.set(-0.88, 0.46, -0.35);
      fig.root.rotation.y = 0.25;
      stage.add(fig.root);

      fig.rightArmPivot.rotation.set(-1.35, 0.18, -0.78);
      fig.leftArmPivot.rotation.set(-0.75, -0.2, 0.25);

      // 3. Silver/Grey Open Laptop on Counter
      const laptop = createLaptopMesh(bag, false);
      laptop.group.position.set(-1.12, 0.88, 0.26);
      laptop.group.rotation.y = 0.45;
      stage.add(laptop.group);

      // 4. Open Brown Cardboard Box on Front-Right
      const box = createOpenCardboardBox(bag);
      box.position.set(1.18, 0.02, 0.45);
      box.rotation.y = -0.18;
      stage.add(box);

      // 5. Floating Dashed Empty Document Icon + Two Blue Exclamation Lines Top
      const docTile = createSignCardMesh(
        0.72,
        0.86,
        (ctx, w, h) => {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(0, 0, w, h);
          ctx.setLineDash([18, 12]);
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 10;
          ctx.strokeRect(24, 24, w - 48, h - 48);
          ctx.setLineDash([]);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(72, 130, w - 144, 24);
          ctx.fillRect(72, 185, w - 190, 24);
          ctx.fillRect(72, 240, w - 160, 24);
        },
        bag,
        maxAnisotropy,
        0xe2e8f0
      );
      docTile.position.set(-0.18, 2.38, -0.2);
      docTile.rotation.z = 0.06;
      stage.add(docTile);

      const tickShape = createRoundedRectShape(0.08, 0.24, 0.035);
      const tickGeo = new THREE.ExtrudeGeometry(tickShape, { depth: 0.04, bevelEnabled: false });
      tickGeo.center();
      const tickMat = new THREE.MeshPhysicalMaterial({ color: 0x1867f2, roughness: 0.28 });
      bag.geometries.push(tickGeo);
      bag.materials.push(tickMat);
      const tick1 = new THREE.Mesh(tickGeo, tickMat);
      tick1.position.set(0.55, 2.52, -0.15);
      tick1.rotation.z = -0.5;
      const tick2 = new THREE.Mesh(tickGeo, tickMat);
      tick2.position.set(0.68, 2.32, -0.15);
      tick2.rotation.z = -0.9;
      stage.add(tick1, tick2);

      // 6. Crisp Rounded White "Nothing Here! / Try something else." Sign on Right
      const nothingSign = createSignCardMesh(
        1.78,
        1.18,
        (ctx, w, h) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);

          ctx.fillStyle = '#1E293B';
          ctx.font = '800 66px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Nothing', w / 2, 128);
          ctx.fillText('Here!', w / 2, 202);

          ctx.fillStyle = '#475569';
          ctx.font = '600 32px system-ui, -apple-system, sans-serif';
          ctx.fillText('Try something else.', w / 2, 276);
        },
        bag,
        maxAnisotropy,
        0xffffff
      );
      nothingSign.position.set(1.02, 1.56, -0.1);
      nothingSign.rotation.y = -0.08;
      stage.add(nothingSign);

      animateScene = (t, reduced) => {
        stage.rotation.y = reduced ? -0.04 : -0.04 + Math.sin(t * 0.65) * 0.08;
        fig.headGroup.rotation.z = -0.08 + Math.sin(t * 1.4) * 0.04;
        fig.headGroup.rotation.y = 0.08 + Math.sin(t * 1.1) * 0.06;
        const blink = !reduced && t % 3.6 > 3.4 && t % 3.6 < 3.55;
        fig.setFace('puzzled', blink);

        docTile.position.y = 2.38 + Math.sin(t * 2.1) * 0.07;
        tick1.position.y = 2.52 + Math.cos(t * 2.4) * 0.05;
        tick2.position.y = 2.32 + Math.sin(t * 2.4) * 0.05;
        nothingSign.position.y = 1.56 + Math.sin(t * 1.7) * 0.025;
      };
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const startTime = performance.now();
    let timerId = 0;
    let disposed = false;
    let markedReady = false;

    const tick = () => {
      if (disposed) return;
      const elapsed = (performance.now() - startTime) * 0.001;
      const reduced = prefersReducedRef.current;
      animateScene(reduced ? 0.35 : elapsed, reduced);
      renderer.render(scene, camera);

      if (!markedReady) {
        markedReady = true;
        setReady(true);
      }

      if (reduced) return;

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
  }, [variant, ariaLabel]);

  return (
    <div
      data-testid={`lego-3d-state-${variant}`}
      data-ready={ready ? 'true' : 'false'}
      className={`bg-transparent ${className}`}
    >
      <div ref={mountRef} className="w-full h-full bg-transparent" />
    </div>
  );
};
