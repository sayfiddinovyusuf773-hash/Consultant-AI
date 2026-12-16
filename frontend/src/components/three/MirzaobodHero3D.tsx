import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useApp } from '../../context/AppContext';

function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export const MirzaobodHero3D: React.FC = () => {
  const { theme, t } = useApp();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!hasWebGLSupport()) {
      setFallbackMode(true);
      return;
    }

    const isMobile = window.innerWidth < 768;
    const width = container.clientWidth || 600;
    const height = container.clientHeight || 380;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFallbackMode(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 4.2, 9.2);
    camera.lookAt(0, 0.4, 0);

    // Theme-responsive lighting
    const ambient = new THREE.AmbientLight(theme === 'dark' ? 0x6ee7b7 : 0xffffff, theme === 'dark' ? 0.85 : 1.15);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(theme === 'dark' ? 0x38bdf8 : 0xfef3c7, theme === 'dark' ? 1.4 : 1.7);
    dirLight.position.set(6, 10, 6);
    scene.add(dirLight);

    const emeraldPoint = new THREE.PointLight(0x10b981, theme === 'dark' ? 3.2 : 1.4, 22);
    emeraldPoint.position.set(-4, 4, 3);
    scene.add(emeraldPoint);

    const hubGroup = new THREE.Group();
    scene.add(hubGroup);

    // Conceptual District Hexagonal Base
    const baseGeo = new THREE.CylinderGeometry(3.6, 4.1, 0.35, 6);
    const baseMat = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? 0x072219 : 0x059669,
      metalness: 0.45,
      roughness: 0.35,
      transparent: true,
      opacity: 0.9,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.3;
    hubGroup.add(baseMesh);

    const gridRingGeo = new THREE.TorusGeometry(3.9, 0.035, 10, 48);
    const gridRingMat = new THREE.MeshBasicMaterial({
      color: theme === 'dark' ? 0x34d399 : 0x0284c7,
      transparent: true,
      opacity: 0.55,
    });
    const gridRing = new THREE.Mesh(gridRingGeo, gridRingMat);
    gridRing.rotation.x = Math.PI / 2;
    gridRing.position.y = -0.1;
    hubGroup.add(gridRing);

    // Conceptual Investment Pillars representing Mirzaobod Sectors
    const pillarMat = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? 0x10b981 : 0x0ea5e9,
      metalness: 0.6,
      roughness: 0.25,
      emissive: theme === 'dark' ? 0x064e3b : 0x0369a1,
      emissiveIntensity: theme === 'dark' ? 0.55 : 0.15,
    });

    const sectorHeights = [1.8, 1.3, 2.3, 1.1, 1.6, 2.0];
    const pillars: THREE.Mesh[] = [];
    sectorHeights.forEach((h, idx) => {
      const angle = (idx / sectorHeights.length) * Math.PI * 2;
      const radius = 2.05;
      const geo = new THREE.BoxGeometry(0.62, h, 0.62);
      const mesh = new THREE.Mesh(geo, pillarMat);
      mesh.position.set(Math.cos(angle) * radius, h / 2 - 0.1, Math.sin(angle) * radius);
      hubGroup.add(mesh);
      pillars.push(mesh);
    });

    // Central Core Prism (CONSULTANT AI Core)
    const coreGeo = new THREE.OctahedronGeometry(0.95, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? 0x38bdf8 : 0x10b981,
      metalness: 0.75,
      roughness: 0.15,
      emissive: theme === 'dark' ? 0x0284c7 : 0x059669,
      emissiveIntensity: 0.6,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 1.6;
    hubGroup.add(coreMesh);

    // Lightweight particle orbit
    const particleCount = isMobile ? 45 : 110;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 2.6 + Math.random() * 2.2;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = Math.random() * 3.2;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }
    const partGeo = new THREE.BufferGeometry();
    partGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const partMat = new THREE.PointsMaterial({
      color: theme === 'dark' ? 0x6ee7b7 : 0x0284c7,
      size: 0.07,
      transparent: true,
      opacity: 0.75,
    });
    const particles = new THREE.Points(partGeo, partMat);
    hubGroup.add(particles);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.9;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.5;
    };
    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 600;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      const elapsed = clock.getElapsedTime();
      if (!reducedMotion) {
        hubGroup.rotation.y = elapsed * 0.16 + pointerX * 0.45;
        coreMesh.rotation.y = -elapsed * 0.65;
        coreMesh.position.y = 1.65 + Math.sin(elapsed * 1.8) * 0.14;
        camera.position.x += (pointerX * 1.1 - camera.position.x) * 0.05;
        camera.position.y += (4.2 - pointerY * 0.7 - camera.position.y) * 0.05;
        camera.lookAt(0, 0.6, 0);
      }
      renderer.render(scene, camera);
      if (!reducedMotion) {
        animId = requestAnimationFrame(renderFrame);
      }
    };
    renderFrame();

    return () => {
      cancelAnimationFrame(animId);
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      baseGeo.dispose();
      baseMat.dispose();
      gridRingGeo.dispose();
      gridRingMat.dispose();
      pillarMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      partGeo.dispose();
      partMat.dispose();
      renderer.dispose();
    };
  }, [theme]);

  if (fallbackMode) {
    return (
      <div className="relative h-[340px] sm:h-[400px] rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-forest-900/80 via-navy-800/80 to-emerald-900/70 p-6 flex flex-col justify-end overflow-hidden shadow-premium">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(16,185,129,0.28),transparent_65%)]" />
        <div className="relative z-10 text-xs font-semibold text-emerald-300">
          {t.hero3DFallback}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[340px] sm:h-[410px] rounded-3xl border border-emerald-400/25 dark:border-emerald-400/30 bg-gradient-to-br from-emerald-50/70 via-sky-50/70 to-white/60 dark:from-[#04140f]/80 dark:via-[#08152b]/80 dark:to-[#0c3629]/70 overflow-hidden shadow-premium">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
        <span className="rounded-xl bg-white/85 dark:bg-navy-950/85 backdrop-blur px-3 py-1.5 text-[11px] font-semibold text-forest-900 dark:text-emerald-300 border border-emerald-500/25">
          {t.hero3DCaption}
        </span>
      </div>
    </div>
  );
};
