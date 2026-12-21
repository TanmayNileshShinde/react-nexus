import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createSculptedF1Car } from '../../utils/f1CarMesh';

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
    const carObj = createSculptedF1Car({ primary, secondary, accent, tireHex: '#ef4444' });
    carObj.group.scale.set(1.16, 1.16, 1.16);
    materialsRef.current = {
      bodyMat: carObj.materials.bodyMat,
      carbonMat: carObj.materials.carbonMat,
      accentMat: carObj.materials.accentMat,
      ringMat,
      rimLight,
    };

    stageGroup.add(carObj.group);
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
