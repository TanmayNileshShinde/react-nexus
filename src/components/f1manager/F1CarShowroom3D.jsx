import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function F1CarShowroom3D({
  primary = '#ff8000',
  secondary = '#141416',
  accent = '#38bdf8',
  height = 240,
}) {
  const mountRef = useRef(null);
  const materialsRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a0c11');

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(4.6, 2.3, 5.2);
    camera.lookAt(0, 0.45, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio Lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x09090b, 1.1);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(new THREE.Color(primary), 4.0, 18);
    rimLight.position.set(-4, 2.5, -3.5);
    scene.add(rimLight);

    // Turntable Platform
    const stageGroup = new THREE.Group();
    const discGeo = new THREE.CylinderGeometry(3.2, 3.35, 0.14, 48);
    const discMat = new THREE.MeshStandardMaterial({ color: 0x141720, metalness: 0.7, roughness: 0.25 });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.y = -0.07;
    stageGroup.add(disc);

    const ringGeo = new THREE.TorusGeometry(3.15, 0.035, 8, 64);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(primary) });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.02;
    stageGroup.add(ring);

    // Sculpted 2026 F1 Car
    const car = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(primary), metalness: 0.55, roughness: 0.22 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(secondary), metalness: 0.3, roughness: 0.5 });
    const accentMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(accent), metalness: 0.45, roughness: 0.25 });

    materialsRef.current = { bodyMat, carbonMat, accentMat, ringMat, rimLight };

    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 4.3), carbonMat);
    floor.position.y = 0.15;
    car.add(floor);

    const monocoque = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.4, 2.7), bodyMat);
    monocoque.position.set(0, 0.39, -0.2);
    car.add(monocoque);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.25, 1.55), bodyMat);
    nose.position.set(0, 0.3, 1.75);
    nose.rotation.x = 0.08;
    car.add(nose);

    const leftPod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 1.75), bodyMat);
    leftPod.position.set(-0.5, 0.34, -0.25);
    const rightPod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 1.75), bodyMat);
    rightPod.position.set(0.5, 0.34, -0.25);
    car.add(leftPod, rightPod);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 1.3), accentMat);
    stripe.position.set(0, 0.66, -0.78);
    car.add(stripe);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 10, 20, Math.PI), carbonMat);
    halo.rotation.y = Math.PI / 2;
    halo.position.set(0, 0.56, 0.3);
    car.add(halo);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), accentMat);
    helmet.position.set(0, 0.6, 0.14);
    car.add(helmet);

    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 0.52), carbonMat);
    frontWing.position.set(0, 0.17, 2.3);
    const frontFlap = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.24), accentMat);
    frontFlap.position.set(0, 0.23, 2.18);
    frontFlap.rotation.x = 0.22;
    car.add(frontWing, frontFlap);

    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.54, 0.24), carbonMat);
    pylon.position.set(0, 0.62, -2.05);
    const rearMain = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.07, 0.36), carbonMat);
    rearMain.position.set(0, 0.9, -2.08);
    const rearFlap = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 0.22), bodyMat);
    rearFlap.position.set(0, 1.0, -2.14);
    car.add(pylon, rearMain, rearFlap);

    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.34, 24);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 });
    const tireRingGeo = new THREE.TorusGeometry(0.25, 0.028, 8, 24);
    tireRingGeo.rotateY(Math.PI / 2);
    const tireRingMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    [
      [-0.86, 0.34, 1.5],
      [0.86, 0.34, 1.5],
      [-0.88, 0.34, -1.5],
      [0.88, 0.34, -1.5],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      const r = new THREE.Mesh(tireRingGeo, tireRingMat);
      r.position.set(wx > 0 ? 0.175 : -0.175, 0, 0);
      w.add(r);
      car.add(w);
    });

    stageGroup.add(car);
    scene.add(stageGroup);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      stageGroup.rotation.y += 0.008;
      renderer.render(scene, camera);
    };
    animId = requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.dispose();
    };
  }, []);

  // Live-update livery colors without recreating WebGL context
  useEffect(() => {
    const mats = materialsRef.current;
    if (!mats) return;
    mats.bodyMat.color.set(primary);
    mats.carbonMat.color.set(secondary);
    mats.accentMat.color.set(accent);
    mats.ringMat.color.set(primary);
    mats.rimLight.color.set(primary);
  }, [primary, secondary, accent]);

  return (
    <div style={{ position: 'relative', width: '100%', height, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)' }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
      <div className="f1-mono" style={{ position: 'absolute', bottom: 8, left: 10, fontSize: 10, color: '#94b5c4', background: 'rgba(8,9,12,0.75)', padding: '3px 8px', borderRadius: 4 }}>
        2026 ACTIVE-AERO CHASSIS · 3D SHOWROOM
      </div>
    </div>
  );
}
