import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { TIRE_COMPOUNDS } from '../utils/f1ManagerData';

function buildTrackRibbonGeometry(curve, segments, halfWidth, yOffset = 0, uvRepeat = 60) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = (i % segments) / segments;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const leftPt = pt.clone().addScaledVector(right, -halfWidth);
    const rightPt = pt.clone().addScaledVector(right, halfWidth);

    positions.push(leftPt.x, leftPt.y + yOffset, leftPt.z);
    positions.push(rightPt.x, rightPt.y + yOffset, rightPt.z);

    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, (i / segments) * uvRepeat);
    uvs.push(1, (i / segments) * uvRepeat);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createKerbTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 32, 64, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1d1f24';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle tarmac grain
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 24 + Math.floor(Math.random() * 20);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // White track edge lines + subtle racing rubber
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fillRect(4, 0, 5, 256);
  ctx.fillRect(247, 0, 5, 256);

  ctx.fillStyle = 'rgba(10,10,12,0.35)';
  ctx.fillRect(72, 0, 112, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildF1CarMesh(primaryHex, secondaryHex, accentHex, tireHex) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primaryHex),
    metalness: 0.45,
    roughness: 0.25,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(secondaryHex || '#161618'),
    metalness: 0.25,
    roughness: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex || '#ffffff'),
    metalness: 0.4,
    roughness: 0.3,
  });

  // Floor & bargeboard
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 3.6), carbonMat);
  floor.position.set(0, 0.14, 0);
  floor.castShadow = true;
  group.add(floor);

  // Sculpted Monocoque + Nose Cone (+Z is forward)
  const monocoque = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 2.3), bodyMat);
  monocoque.position.set(0, 0.34, -0.15);
  monocoque.castShadow = true;
  group.add(monocoque);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 1.25), bodyMat);
  nose.position.set(0, 0.26, 1.45);
  nose.rotation.x = 0.08;
  nose.castShadow = true;
  group.add(nose);

  // Sidepods
  const sidepodGeo = new THREE.BoxGeometry(0.34, 0.28, 1.45);
  const leftPod = new THREE.Mesh(sidepodGeo, bodyMat);
  leftPod.position.set(-0.42, 0.29, -0.18);
  const rightPod = new THREE.Mesh(sidepodGeo, bodyMat);
  rightPod.position.set(0.42, 0.29, -0.18);
  group.add(leftPod, rightPod);

  // Engine Cover Fin
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 1.05), accentMat);
  fin.position.set(0, 0.58, -0.65);
  group.add(fin);

  // Halo + Driver Helmet
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16, Math.PI), carbonMat);
  halo.rotation.y = Math.PI / 2;
  halo.position.set(0, 0.48, 0.25);
  group.add(halo);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), accentMat);
  helmet.position.set(0, 0.52, 0.12);
  group.add(helmet);

  // Front Wing
  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.42), carbonMat);
  frontWing.position.set(0, 0.16, 1.92);
  group.add(frontWing);

  const frontFlap = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.05, 0.18), bodyMat);
  frontFlap.position.set(0, 0.21, 1.82);
  frontFlap.rotation.x = 0.2;
  group.add(frontFlap);

  // Rear Wing + DRS Flap (pivoted for Active Aero)
  const wingPylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.2), carbonMat);
  wingPylon.position.set(0, 0.52, -1.72);
  group.add(wingPylon);

  const rearWingMain = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.06, 0.3), carbonMat);
  rearWingMain.position.set(0, 0.76, -1.75);
  group.add(rearWingMain);

  const drsFlap = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.05, 0.18), bodyMat);
  drsFlap.position.set(0, 0.84, -1.8);
  group.add(drsFlap);

  // ERS / Rain Tail Light
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.06), tailLightMat);
  tailLight.position.set(0, 0.26, -1.88);
  group.add(tailLight);

  // 4 Wheels + Pirelli Colored Sidewall Rings
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.28, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 });
  const ringGeo = new THREE.TorusGeometry(0.21, 0.024, 6, 18);
  ringGeo.rotateY(Math.PI / 2);
  const tireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(tireHex) });

  const wheelPositions = [
    [-0.72, 0.28, 1.25],
    [0.72, 0.28, 1.25],
    [-0.74, 0.28, -1.25],
    [0.74, 0.28, -1.25],
  ];

  wheelPositions.forEach(([wx, wy, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(wx, wy, wz);
    wheel.castShadow = true;
    const ring = new THREE.Mesh(ringGeo, tireMat);
    ring.position.set(wx > 0 ? 0.145 : -0.145, 0, 0);
    wheel.add(ring);
    group.add(wheel);
  });

  group.scale.set(0.92, 0.92, 0.92);
  return { group, drsFlap, tireMat, tailLightMat };
}

export default function F1Manager3DViewport({
  raceState,
  focusedCarId,
  cameraMode,
  onSelectCar,
}) {
  const mountRef = useRef(null);
  const raceStateRef = useRef(raceState);
  const focusedIdRef = useRef(focusedCarId);
  const cameraModeRef = useRef(cameraMode);
  const [labels, setLabels] = useState([]);

  raceStateRef.current = raceState;
  focusedIdRef.current = focusedCarId;
  cameraModeRef.current = cameraMode;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !raceState?.circuit) return;

    const circuit = raceState.circuit;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(circuit.skyHorizon);
    scene.fog = new THREE.FogExp2(circuit.skyHorizon, circuit.night ? 0.0042 : 0.0032);

    const camera = new THREE.PerspectiveCamera(
      52,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      600
    );
    camera.position.set(0, 65, 95);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = circuit.night ? 1.25 : 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(
      circuit.night ? 0x3b4d7a : 0xdbeafe,
      circuit.night ? 0x0f172a : 0x334155,
      circuit.night ? 0.85 : 1.05
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      circuit.night ? 0xc7d2fe : 0xfffbeb,
      circuit.night ? 1.35 : 1.9
    );
    sunLight.position.set(60, 95, 45);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 260;
    const d = 95;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    // Ground Terrain
    const groundGeo = new THREE.PlaneGeometry(520, 520);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(circuit.groundColor),
      roughness: 0.92,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = -0.35;
    ground.receiveShadow = true;
    scene.add(ground);

    // Build Closed Track Spline
    const controlPts = circuit.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(controlPts, true, 'catmullrom', 0.45);

    const asphaltTex = createAsphaltTexture();
    asphaltTex.repeat.set(1, 55);
    const asphaltMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.72,
      metalness: 0.12,
    });
    const roadGeo = buildTrackRibbonGeometry(curve, 260, 4.4, 0.02, 55);
    const roadMesh = new THREE.Mesh(roadGeo, asphaltMat);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // FIA Red/White Kerb Aprons
    const kerbTex = createKerbTexture();
    kerbTex.repeat.set(1, 140);
    const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.6 });
    const kerbGeo = buildTrackRibbonGeometry(curve, 260, 5.15, -0.02, 140);
    const kerbMesh = new THREE.Mesh(kerbGeo, kerbMat);
    kerbMesh.receiveShadow = true;
    scene.add(kerbMesh);

    // Start / Finish Gantry + 5 Red Lights
    const startPt = curve.getPointAt(0);
    const startTan = curve.getTangentAt(0).normalize();
    const startAngle = Math.atan2(startTan.x, startTan.z);
    const gantryGroup = new THREE.Group();
    gantryGroup.position.copy(startPt);
    gantryGroup.rotation.y = startAngle;

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.6, roughness: 0.35 });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.2, 0.6), pillarMat);
    leftPillar.position.set(-5.2, 2.6, 0);
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.2, 0.6), pillarMat);
    rightPillar.position.set(5.2, 2.6, 0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.9, 1.1), pillarMat);
    bridge.position.set(0, 5.0, 0);
    gantryGroup.add(leftPillar, rightPillar, bridge);

    const lightPods = [];
    for (let i = 0; i < 5; i++) {
      const podMat = new THREE.MeshBasicMaterial({ color: 0x3f3f46 });
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), podMat);
      pod.position.set(-1.6 + i * 0.8, 4.45, 0.6);
      gantryGroup.add(pod);
      lightPods.push(podMat);
    }
    scene.add(gantryGroup);

    // Grandstands & Trackside Floodlight Towers
    const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xecc846, roughness: 0.4 });
    [0.05, 0.32, 0.65].forEach((tPos) => {
      const pt = curve.getPointAt(tPos);
      const tan = curve.getTangentAt(tPos).normalize();
      const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
      const stand = new THREE.Group();
      stand.position.copy(pt).addScaledVector(right, 11.5);
      stand.rotation.y = Math.atan2(tan.x, tan.z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.2, 16), standMat);
      base.position.y = 1.6;
      base.castShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.35, 16.4), roofMat);
      roof.position.y = 3.8;
      stand.add(base, roof);
      scene.add(stand);
    });

    if (circuit.night) {
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 });
      const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
      for (let i = 0; i < 8; i++) {
        const pt = curve.getPointAt(i / 8);
        const tan = curve.getTangentAt(i / 8).normalize();
        const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
        const polePos = pt.clone().addScaledVector(right, -9.5);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 14, 8), poleMat);
        pole.position.set(polePos.x, polePos.y + 7, polePos.z);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 0.8), glowMat);
        lamp.position.set(polePos.x, polePos.y + 14.2, polePos.z);
        scene.add(pole, lamp);
      }
    }

    // 3D Rain Particle System
    const rainCount = 900;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 180;
      rainPositions[i * 3 + 1] = Math.random() * 55;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 180;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.45,
      transparent: true,
      opacity: 0.0,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    scene.add(rainPoints);

    // Build all 22 F1 Cars
    const carMeshes = new Map();
    raceState.cars.forEach((car) => {
      const compColor = TIRE_COMPOUNDS[car.compound]?.color || '#eab308';
      const meshObj = buildF1CarMesh(car.primary, car.secondary, car.accent, compColor);
      scene.add(meshObj.group);
      carMeshes.set(car.id, meshObj);
    });

    // Camera smooth state
    const smoothCamPos = new THREE.Vector3(0, 48, 85);
    const smoothLookAt = new THREE.Vector3(0, 0, 0);

    // Trackside broadcast camera anchors
    const tvCameras = [0.06, 0.28, 0.55, 0.82].map((t) => {
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
      return pt.clone().addScaledVector(right, 15).add(new THREE.Vector3(0, 10, 0));
    });

    let animId = 0;
    let lastLabelSync = 0;

    const animate = (now) => {
      animId = requestAnimationFrame(animate);
      const state = raceStateRef.current;
      if (!state) return;

      // Update wet asphalt sheen dynamically
      asphaltMat.roughness = THREE.MathUtils.lerp(0.76, 0.18, state.trackWetness);
      asphaltMat.metalness = THREE.MathUtils.lerp(0.12, 0.65, state.trackWetness);

      // Update 5 Red Start Lights
      lightPods.forEach((mat, idx) => {
        if (state.status === 'LIGHTS' && idx < state.lightsCount) {
          mat.color.setHex(0xff1111);
        } else {
          mat.color.setHex(0x27272a);
        }
      });

      // Rain animation
      const isRaining = state.weather === 'LIGHT_RAIN' || state.weather === 'HEAVY_RAIN';
      rainMat.opacity = state.weather === 'HEAVY_RAIN' ? 0.65 : state.weather === 'LIGHT_RAIN' ? 0.3 : 0.0;
      if (isRaining) {
        const posArr = rainGeo.attributes.position.array;
        const speed = state.weather === 'HEAVY_RAIN' ? 1.45 : 0.85;
        for (let i = 0; i < rainCount; i++) {
          posArr[i * 3 + 1] -= speed;
          if (posArr[i * 3 + 1] < 0) posArr[i * 3 + 1] = 55;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      // Position every car along spline
      let focusCar = state.cars.find((c) => c.id === focusedIdRef.current) || state.cars[0];
      let focusPos = new THREE.Vector3();
      let focusTan = new THREE.Vector3(0, 0, 1);

      state.cars.forEach((car) => {
        const obj = carMeshes.get(car.id);
        if (!obj) return;

        const t = ((car.totalProgress % 1) + 1) % 1;
        const pt = curve.getPointAt(t);
        const tan = curve.getTangentAt(t).normalize();
        const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();

        const pitOffset = car.inPit ? -5.8 : car.laneOffset;
        const worldPos = pt.clone().addScaledVector(right, pitOffset);
        obj.group.position.copy(worldPos);
        obj.group.lookAt(worldPos.clone().add(tan));

        // Tire compound color & DRS flap visual
        const compHex = TIRE_COMPOUNDS[car.compound]?.color || '#eab308';
        obj.tireMat.color.set(compHex);
        obj.drsFlap.rotation.x = car.drsActive ? -0.55 : 0.05;
        obj.tailLightMat.color.setHex(isRaining || car.ersMode === 'HARVEST' ? 0xff2222 : 0x550000);

        if (car.id === focusCar?.id) {
          focusPos.copy(worldPos);
          focusTan.copy(tan);
        }
      });

      // Camera Rig
      const mode = cameraModeRef.current;
      if (mode === 'HELI') {
        const desired = focusPos.clone().addScaledVector(focusTan, -18).add(new THREE.Vector3(0, 16, 0));
        smoothCamPos.lerp(desired, 0.08);
        smoothLookAt.lerp(focusPos.clone().addScaledVector(focusTan, 6), 0.12);
        camera.position.copy(smoothCamPos);
        camera.lookAt(smoothLookAt);
      } else if (mode === 'ONBOARD') {
        const desired = focusPos.clone().addScaledVector(focusTan, -1.2).add(new THREE.Vector3(0, 1.35, 0));
        smoothCamPos.lerp(desired, 0.28);
        smoothLookAt.lerp(focusPos.clone().addScaledVector(focusTan, 18).add(new THREE.Vector3(0, 0.6, 0)), 0.3);
        camera.position.copy(smoothCamPos);
        camera.lookAt(smoothLookAt);
      } else if (mode === 'TV') {
        let nearest = tvCameras[0];
        let minDist = Infinity;
        tvCameras.forEach((camAnchor) => {
          const dist = camAnchor.distanceTo(focusPos);
          if (dist < minDist) {
            minDist = dist;
            nearest = camAnchor;
          }
        });
        smoothCamPos.lerp(nearest, 0.06);
        smoothLookAt.lerp(focusPos, 0.12);
        camera.position.copy(smoothCamPos);
        camera.lookAt(smoothLookAt);
      } else if (mode === '2D') {
        smoothCamPos.lerp(new THREE.Vector3(0, 138, 0.01), 0.1);
        smoothLookAt.lerp(new THREE.Vector3(0, 0, 0), 0.1);
        camera.position.copy(smoothCamPos);
        camera.lookAt(smoothLookAt);
      }

      renderer.render(scene, camera);

      // Update projected HTML driver tags (~15fps to avoid React overhead)
      if (now - lastLabelSync > 66) {
        lastLabelSync = now;
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextLabels = [];

        state.cars.forEach((car) => {
          if (cameraModeRef.current === 'ONBOARD' && car.id === focusCar?.id) return;
          if (!car.isPlayer && car.position > 6 && car.id !== focusCar?.id) return;
          const obj = carMeshes.get(car.id);
          if (!obj) return;
          const proj = obj.group.position.clone().add(new THREE.Vector3(0, 1.5, 0)).project(camera);
          if (proj.z > 1 || proj.z < -1) return;
          const sx = (proj.x * 0.5 + 0.5) * w;
          const sy = (-proj.y * 0.5 + 0.5) * h;
          if (sx < 10 || sx > w - 10 || sy < 10 || sy > h - 10) return;

          nextLabels.push({
            id: car.id,
            code: car.code,
            pos: car.position,
            color: car.primary,
            isPlayer: car.isPlayer,
            isFocused: car.id === focusCar?.id,
            x: sx,
            y: sy,
          });
        });

        setLabels(nextLabels);
      }
    };

    animId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      renderer.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      roadGeo.dispose();
      asphaltMat.dispose();
      asphaltTex.dispose();
      kerbGeo.dispose();
      kerbMat.dispose();
      kerbTex.dispose();
      rainGeo.dispose();
      rainMat.dispose();
    };
  }, [raceState?.circuit?.id]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: '14px', background: '#09090b' }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
      {/* Floating Projected Car Badges */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        {labels.map((lbl) => (
          <button
            key={lbl.id}
            type="button"
            onClick={() => onSelectCar?.(lbl.id)}
            style={{
              position: 'absolute',
              left: `${lbl.x}px`,
              top: `${lbl.y}px`,
              transform: 'translate(-50%, -100%)',
              pointerEvents: 'auto',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '2px 7px',
              borderRadius: '6px',
              fontSize: '10px',
              fontWeight: 800,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              letterSpacing: '0.04em',
              background: lbl.isFocused ? '#ecc846' : 'rgba(15, 16, 20, 0.86)',
              color: lbl.isFocused ? '#111827' : '#f8fafc',
              border: `1.5px solid ${lbl.isPlayer ? '#ecc846' : lbl.color}`,
              boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '99px', background: lbl.color }} />
            <span>P{lbl.pos}</span>
            <span>{lbl.code}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
