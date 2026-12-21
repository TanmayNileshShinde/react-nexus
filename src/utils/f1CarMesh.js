import * as THREE from 'three';

/**
 * Builds a sleek, aerodynamic 2026 Formula 1 3D car mesh with:
 * - Sculpted tapered nosecone & Coke-bottle engine cover
 * - Curved sidepods with carbon radiator intakes
 * - Multi-element swept front wing & curved rear wing with endplates + DRS flap
 * - Airbox T-Cam, Halo, driver helmet with visor, glowing tail/ERS light
 * - 4 independently rotatable wheels (front pair inside steering pivots)
 */
export function createSculptedF1Car({ primary = '#ff8000', secondary = '#141416', accent = '#ffffff', tireHex = '#eab308' }) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primary),
    metalness: 0.58,
    roughness: 0.22,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(secondary || '#131418'),
    metalness: 0.35,
    roughness: 0.52,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accent || '#ffffff'),
    metalness: 0.45,
    roughness: 0.26,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    metalness: 0.9,
    roughness: 0.1,
  });

  // 1. Venturi Underfloor & Diffuser
  const floorShape = new THREE.Shape();
  floorShape.moveTo(-0.72, -1.75);
  floorShape.lineTo(0.72, -1.75);
  floorShape.lineTo(0.78, 0.35);
  floorShape.lineTo(0.45, 1.35);
  floorShape.lineTo(-0.45, 1.35);
  floorShape.lineTo(-0.78, 0.35);
  floorShape.closePath();

  const floorGeo = new THREE.ExtrudeGeometry(floorShape, { depth: 0.06, bevelEnabled: false });
  floorGeo.rotateX(Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, carbonMat);
  floor.position.y = 0.17;
  floor.castShadow = true;
  group.add(floor);

  // 2. Sculpted Monocoque & Tapered Nosecone (+Z forward)
  const noseGeo = new THREE.CylinderGeometry(0.14, 0.28, 1.65, 16);
  noseGeo.rotateX(Math.PI / 2);
  noseGeo.scale(1.05, 0.65, 1);
  const nose = new THREE.Mesh(noseGeo, bodyMat);
  nose.position.set(0, 0.3, 1.38);
  nose.rotation.x = 0.07;
  nose.castShadow = true;
  group.add(nose);

  const tubGeo = new THREE.CylinderGeometry(0.28, 0.26, 1.5, 16);
  tubGeo.rotateX(Math.PI / 2);
  tubGeo.scale(1.05, 0.78, 1);
  const tub = new THREE.Mesh(tubGeo, bodyMat);
  tub.position.set(0, 0.36, 0.05);
  tub.castShadow = true;
  group.add(tub);

  // Coke-bottle rear engine cover tapering cleanly to gearbox
  const coverGeo = new THREE.ConeGeometry(0.29, 1.55, 16);
  coverGeo.rotateX(-Math.PI / 2);
  coverGeo.scale(0.95, 0.92, 1);
  const cover = new THREE.Mesh(coverGeo, bodyMat);
  cover.position.set(0, 0.4, -1.15);
  cover.castShadow = true;
  group.add(cover);

  // Shark Fin & Airbox T-Cam
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 1.05), accentMat);
  fin.position.set(0, 0.64, -0.78);
  group.add(fin);

  const airbox = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.32, 12), carbonMat);
  airbox.rotation.x = Math.PI / 2;
  airbox.position.set(0, 0.64, -0.18);
  group.add(airbox);

  const tCam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.08), accentMat);
  tCam.position.set(0, 0.84, -0.18);
  group.add(tCam);

  // 3. Sculpted Sidepods with Dark Radiator Intakes
  [-1, 1].forEach((side) => {
    const podGeo = new THREE.CylinderGeometry(0.12, 0.24, 1.65, 14);
    podGeo.rotateX(-Math.PI / 2);
    podGeo.scale(1.1, 0.72, 1);
    const pod = new THREE.Mesh(podGeo, bodyMat);
    pod.position.set(side * 0.44, 0.31, -0.22);
    pod.rotation.y = side * -0.07;
    pod.castShadow = true;
    group.add(pod);

    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), carbonMat);
    intake.position.set(side * 0.47, 0.34, 0.56);
    group.add(intake);
  });

  // 4. Halo + Driver Helmet & Visor
  const haloArch = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 20, Math.PI), carbonMat);
  haloArch.rotation.y = Math.PI / 2;
  haloArch.position.set(0, 0.51, 0.26);
  group.add(haloArch);

  const haloStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8), carbonMat);
  haloStem.rotation.x = -0.75;
  haloStem.position.set(0, 0.48, 0.46);
  group.add(haloStem);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 16), accentMat);
  helmet.position.set(0, 0.53, 0.14);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.138, 12, 12, 0, Math.PI * 2, 0.35, 0.55), visorMat);
  visor.position.set(0, 0.53, 0.15);
  group.add(helmet, visor);

  // 5. Swept Multi-Element Front Wing + Endplates
  const fwMain = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.045, 0.34), carbonMat);
  fwMain.position.set(0, 0.15, 2.12);
  const fwFlap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.2), accentMat);
  fwFlap.position.set(0, 0.2, 2.02);
  fwFlap.rotation.x = 0.22;
  group.add(fwMain, fwFlap);

  [-0.84, 0.84].forEach((ex) => {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.42), bodyMat);
    endplate.position.set(ex, 0.24, 2.08);
    group.add(endplate);
  });

  // 6. Rear Wing + Endplates + DRS Flap
  const rwPylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.18), carbonMat);
  rwPylon.position.set(0, 0.54, -1.85);
  const rwMain = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.05, 0.26), carbonMat);
  rwMain.position.set(0, 0.78, -1.88);
  const drsFlap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.045, 0.18), bodyMat);
  drsFlap.position.set(0, 0.86, -1.94);
  group.add(rwPylon, rwMain, drsFlap);

  [-0.55, 0.55].forEach((ex) => {
    const rwEnd = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.42), bodyMat);
    rwEnd.position.set(ex, 0.62, -1.88);
    group.add(rwEnd);
  });

  // 7. Tail / Rain / ERS Light
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.06), tailLightMat);
  tailLight.position.set(0, 0.27, -1.96);
  group.add(tailLight);

  // 8. Suspension Arms + 4 Spinning Wheels with Pirelli Sidewall Rings
  const wheelGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.3, 24);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x16171b, roughness: 0.72, metalness: 0.15 });
  const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.31, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x333742, metalness: 0.8, roughness: 0.25 });
  const ringGeo = new THREE.TorusGeometry(0.24, 0.025, 8, 24);
  ringGeo.rotateY(Math.PI / 2);
  const tireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(tireHex) });

  const wheels = [];
  const frontSteerPivots = [];

  const wheelDefs = [
    { x: -0.78, y: 0.31, z: 1.32, front: true },
    { x: 0.78, y: 0.31, z: 1.32, front: true },
    { x: -0.8, y: 0.31, z: -1.32, front: false },
    { x: 0.8, y: 0.31, z: -1.32, front: false },
  ];

  wheelDefs.forEach(({ x, y, z, front }) => {
    // Suspension wishbone
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.08), carbonMat);
    arm.position.set(x * 0.56, y, z);
    group.add(arm);

    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wheel.add(rim);

    const ring = new THREE.Mesh(ringGeo, tireMat);
    ring.position.set(x > 0 ? 0.156 : -0.156, 0, 0);
    wheel.add(ring);

    pivot.add(wheel);
    group.add(pivot);
    wheels.push(wheel);
    if (front) frontSteerPivots.push(pivot);
  });

  return {
    group,
    drsFlap,
    tireMat,
    tailLightMat,
    wheels,
    frontSteerPivots,
    materials: { bodyMat, carbonMat, accentMat },
  };
}
