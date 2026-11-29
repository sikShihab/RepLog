import * as THREE from "three";

export type BodyGender = "male" | "female";

export type MuscleGroupId =
  | "chest"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "back"
  | "abs"
  | "glutes"
  | "quads"
  | "hamstrings"
  | "calves";

export interface MuscleMeshEntry {
  id: MuscleGroupId;
  mesh: THREE.Mesh;
  mat: THREE.MeshPhysicalMaterial;
}

export interface HumanRigResult {
  group: THREE.Group;
  muscleMeshes: MuscleMeshEntry[];
  disposables: Array<{ dispose: () => void }>;
}

interface AnatomicalSlice {
  y: number;
  zOffset?: number;
  rx: number;
  rzFront: number;
  rzBack: number;
  squareness?: number;
  grooveFront?: number;
  grooveBack?: number;
  bilateralFront?: number;
  bilateralBack?: number;
}

interface LimbStation {
  pos: [number, number, number];
  rx: number;
  rz: number;
}

/**
 * Generates a continuous, smooth-normal lofted mesh from anatomical cross-sections.
 * Supports asymmetric front/back depth, superellipse ribcage/pelvis shaping,
 * bilateral chest/glute contours, and sternum/spinal furrows.
 */
function createLoftedBodyGeometry(
  slices: AnatomicalSlice[],
  radialSegs = 36,
  capBottom = true,
  capTop = true
): THREE.BufferGeometry {
  const ringCount = slices.length;
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < ringCount; r += 1) {
    const s = slices[r];
    const vCoord = r / Math.max(1, ringCount - 1);
    const p = s.squareness ?? 2.0;
    const zOff = s.zOffset ?? 0;
    const gFront = s.grooveFront ?? 0;
    const gBack = s.grooveBack ?? 0;
    const biFront = s.bilateralFront ?? 0;
    const biBack = s.bilateralBack ?? 0;

    for (let c = 0; c < cols; c += 1) {
      const uCoord = c / radialSegs;
      const theta = uCoord * Math.PI * 2;
      const ca = Math.cos(theta);
      const sa = Math.sin(theta);

      const u = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p);
      const v = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p);

      let x = u * s.rx;
      const baseRz = sa >= 0 ? s.rzFront : s.rzBack;
      let z = v * baseRz + zOff;

      if (sa > 0) {
        if (biFront > 0) {
          const lobe = Math.pow(Math.sin(theta * 2), 2);
          z += lobe * biFront * sa;
        }
        if (gFront > 0) {
          z -= Math.pow(sa, 5) * gFront;
        }
      } else if (sa < 0) {
        const negSa = -sa;
        if (biBack > 0) {
          const lobe = Math.pow(Math.sin(theta * 2), 2);
          z -= lobe * biBack * negSa;
        }
        if (gBack > 0) {
          z += Math.pow(negSa, 5) * gBack;
        }
      }

      // Guard seam continuity
      if (c === radialSegs) {
        const firstIdx = r * cols * 3;
        x = positions[firstIdx];
        z = positions[firstIdx + 2];
      }

      positions.push(x, s.y, z);
      uvs.push(uCoord, vCoord);
    }
  }

  for (let r = 0; r < ringCount - 1; r += 1) {
    for (let c = 0; c < radialSegs; c += 1) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }

  if (capBottom && ringCount > 0) {
    const first = slices[0];
    const centerIdx = positions.length / 3;
    positions.push(0, first.y, first.zOffset ?? 0);
    uvs.push(0.5, 0);
    for (let c = 0; c < radialSegs; c += 1) {
      indices.push(centerIdx, c + 1, c);
    }
  }

  if (capTop && ringCount > 0) {
    const last = slices[ringCount - 1];
    const base = (ringCount - 1) * cols;
    const centerIdx = positions.length / 3;
    positions.push(0, last.y, last.zOffset ?? 0);
    uvs.push(0.5, 1);
    for (let c = 0; c < radialSegs; c += 1) {
      indices.push(centerIdx, base + c, base + c + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lofts a continuous organic limb (arms, legs, ponytail) along a 3D Catmull-Rom curve
 * with smoothly interpolated elliptical cross-sections.
 */
function createLoftedLimbGeometry(
  stations: LimbStation[],
  longitudinalSegs = 28,
  radialSegs = 22,
  capEnds = true
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    stations.map((s) => new THREE.Vector3(...s.pos)),
    false,
    "catmullrom",
    0.45
  );

  const rxCurve = new THREE.SplineCurve(
    stations.map((s, idx) => new THREE.Vector2(idx / (stations.length - 1), s.rx))
  );
  const rzCurve = new THREE.SplineCurve(
    stations.map((s, idx) => new THREE.Vector2(idx / (stations.length - 1), s.rz))
  );

  const frames = curve.computeFrenetFrames(longitudinalSegs, false);
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Reference world forward vector to prevent Frenet twist artifacts on straight limbs
  const worldZ = new THREE.Vector3(0, 0, 1);
  const tangent = new THREE.Vector3();
  const sideAxis = new THREE.Vector3();
  const frontAxis = new THREE.Vector3();
  const pt = new THREE.Vector3();

  for (let i = 0; i <= longitudinalSegs; i += 1) {
    const t = i / longitudinalSegs;
    curve.getPointAt(t, pt);
    tangent.copy(frames.tangents[i]).normalize();

    // Build stable orthonormal frame relative to anatomical front (+Z)
    sideAxis.crossVectors(worldZ, tangent);
    if (sideAxis.lengthSq() < 1e-4) {
      sideAxis.set(1, 0, 0);
    } else {
      sideAxis.normalize();
    }
    frontAxis.crossVectors(tangent, sideAxis).normalize();

    const rx = Math.max(0.004, rxCurve.getPoint(t).y);
    const rz = Math.max(0.004, rzCurve.getPoint(t).y);

    for (let c = 0; c < cols; c += 1) {
      const u = c / radialSegs;
      const theta = u * Math.PI * 2;
      const ca = Math.cos(theta);
      const sa = Math.sin(theta);

      const vx = pt.x + sideAxis.x * ca * rx + frontAxis.x * sa * rz;
      const vy = pt.y + sideAxis.y * ca * rx + frontAxis.y * sa * rz;
      const vz = pt.z + sideAxis.z * ca * rx + frontAxis.z * sa * rz;

      positions.push(vx, vy, vz);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < longitudinalSegs; i += 1) {
    for (let c = 0; c < radialSegs; c += 1) {
      const a = i * cols + c;
      const b = a + 1;
      const d = (i + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  if (capEnds) {
    const startPt = curve.getPointAt(0);
    const startCenter = positions.length / 3;
    positions.push(startPt.x, startPt.y, startPt.z);
    uvs.push(0.5, 0);
    for (let c = 0; c < radialSegs; c += 1) {
      indices.push(startCenter, c, c + 1);
    }

    const endPt = curve.getPointAt(1);
    const base = longitudinalSegs * cols;
    const endCenter = positions.length / 3;
    positions.push(endPt.x, endPt.y, endPt.z);
    uvs.push(0.5, 1);
    for (let c = 0; c < radialSegs; c += 1) {
      indices.push(endCenter, base + c + 1, base + c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Deforms a sphere geometry organically along local axes for natural muscle bellies
 * (e.g., teardrop pecs, tapered delts, contoured glutes).
 */
function createSculptedMuscleBellGeometry(
  radius: number,
  widthSegs: number,
  heightSegs: number,
  taperY = 0,
  flattenBack = 0,
  pinchTop = 0
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const ny = y / Math.max(0.001, radius); // -1..1

    if (taperY !== 0) {
      const factor = 1 + ny * taperY;
      x *= Math.max(0.45, factor);
      z *= Math.max(0.5, factor);
    }
    if (pinchTop > 0 && ny > 0) {
      x *= 1 - ny * pinchTop;
    }
    if (flattenBack > 0 && z < 0) {
      z *= 1 - flattenBack;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

interface PhysiqueSpec {
  heightScale: number;
  shoulderX: number;
  elbowX: number;
  wristX: number;
  hipX: number;
  kneeX: number;
  ankleX: number;
  torsoSlices: AnatomicalSlice[];
  headSlices: AnatomicalSlice[];
  armRx: [number, number, number, number]; // shoulder, upper, elbow, wrist
  armRz: [number, number, number, number];
  legRx: [number, number, number, number, number]; // hip, midThigh, knee, calf, ankle
  legRz: [number, number, number, number, number];
  pecScale: [number, number, number];
  pecPos: [number, number, number];
  deltScale: [number, number, number];
  bicepR: number;
  tricepR: number;
  latScale: [number, number, number];
  absWidth: number;
  gluteScale: [number, number, number];
  gluteOffset: [number, number, number];
  quadR: number;
  hamR: number;
  calfR: number;
}

const MALE_SPEC: PhysiqueSpec = {
  heightScale: 1.0,
  shoulderX: 0.228,
  elbowX: 0.274,
  wristX: 0.302,
  hipX: 0.106,
  kneeX: 0.102,
  ankleX: 0.105,
  torsoSlices: [
    { y: 0.87, zOffset: -0.012, rx: 0.145, rzFront: 0.088, rzBack: 0.104, squareness: 2.1, grooveBack: 0.015 },
    { y: 0.93, zOffset: -0.015, rx: 0.162, rzFront: 0.098, rzBack: 0.122, squareness: 2.2, bilateralBack: 0.022, grooveBack: 0.024 },
    { y: 1.01, zOffset: -0.008, rx: 0.160, rzFront: 0.104, rzBack: 0.118, squareness: 2.25, bilateralBack: 0.016, grooveBack: 0.018 },
    { y: 1.09, zOffset: 0.004, rx: 0.148, rzFront: 0.102, rzBack: 0.098, squareness: 2.2, grooveFront: 0.008, grooveBack: 0.014 },
    { y: 1.18, zOffset: 0.010, rx: 0.146, rzFront: 0.104, rzBack: 0.096, squareness: 2.25, grooveFront: 0.010, grooveBack: 0.015 },
    { y: 1.28, zOffset: 0.008, rx: 0.164, rzFront: 0.112, rzBack: 0.104, squareness: 2.3, grooveFront: 0.010, grooveBack: 0.016 },
    { y: 1.38, zOffset: 0.003, rx: 0.188, rzFront: 0.122, rzBack: 0.114, squareness: 2.35, bilateralFront: 0.016, grooveFront: 0.014, grooveBack: 0.016 },
    { y: 1.46, zOffset: 0.0, rx: 0.202, rzFront: 0.125, rzBack: 0.116, squareness: 2.4, bilateralFront: 0.020, grooveFront: 0.014, grooveBack: 0.015 },
    { y: 1.52, zOffset: -0.004, rx: 0.184, rzFront: 0.104, rzBack: 0.102, squareness: 2.25, grooveFront: 0.008, grooveBack: 0.010 },
    { y: 1.555, zOffset: -0.006, rx: 0.108, rzFront: 0.070, rzBack: 0.072, squareness: 2.0 },
    { y: 1.60, zOffset: 0.0, rx: 0.062, rzFront: 0.058, rzBack: 0.060, squareness: 2.0 },
    { y: 1.66, zOffset: 0.006, rx: 0.057, rzFront: 0.055, rzBack: 0.058, squareness: 2.0 }
  ],
  headSlices: [
    { y: 1.655, zOffset: 0.008, rx: 0.052, rzFront: 0.056, rzBack: 0.052, squareness: 2.0 },
    { y: 1.682, zOffset: 0.020, rx: 0.064, rzFront: 0.088, rzBack: 0.054, squareness: 2.25 },
    { y: 1.720, zOffset: 0.014, rx: 0.074, rzFront: 0.096, rzBack: 0.082, squareness: 2.15 },
    { y: 1.765, zOffset: 0.008, rx: 0.078, rzFront: 0.098, rzBack: 0.096, squareness: 2.05 },
    { y: 1.812, zOffset: 0.002, rx: 0.074, rzFront: 0.092, rzBack: 0.098, squareness: 2.0 },
    { y: 1.852, zOffset: -0.002, rx: 0.058, rzFront: 0.074, rzBack: 0.082, squareness: 2.0 },
    { y: 1.878, zOffset: -0.004, rx: 0.024, rzFront: 0.030, rzBack: 0.034, squareness: 2.0 }
  ],
  armRx: [0.064, 0.055, 0.044, 0.033],
  armRz: [0.066, 0.058, 0.044, 0.029],
  legRx: [0.086, 0.078, 0.056, 0.057, 0.037],
  legRz: [0.090, 0.082, 0.058, 0.060, 0.040],
  pecScale: [1.18, 0.78, 0.62],
  pecPos: [0.094, 1.435, 0.114],
  deltScale: [1.05, 1.18, 1.02],
  bicepR: 0.044,
  tricepR: 0.042,
  latScale: [1.12, 1.05, 0.62],
  absWidth: 0.044,
  gluteScale: [1.0, 1.08, 0.85],
  gluteOffset: [0.078, 0.945, -0.092],
  quadR: 0.066,
  hamR: 0.060,
  calfR: 0.050
};

const FEMALE_SPEC: PhysiqueSpec = {
  heightScale: 0.945,
  shoulderX: 0.192,
  elbowX: 0.236,
  wristX: 0.264,
  hipX: 0.116,
  kneeX: 0.092,
  ankleX: 0.092,
  torsoSlices: [
    { y: 0.86, zOffset: -0.015, rx: 0.152, rzFront: 0.086, rzBack: 0.110, squareness: 2.0, grooveBack: 0.016 },
    { y: 0.93, zOffset: -0.020, rx: 0.174, rzFront: 0.096, rzBack: 0.132, squareness: 2.0, bilateralBack: 0.030, grooveBack: 0.026 },
    { y: 1.02, zOffset: -0.010, rx: 0.166, rzFront: 0.098, rzBack: 0.120, squareness: 2.0, bilateralBack: 0.018, grooveBack: 0.020 },
    { y: 1.12, zOffset: 0.008, rx: 0.124, rzFront: 0.092, rzBack: 0.090, squareness: 2.0, grooveFront: 0.006, grooveBack: 0.014 },
    { y: 1.20, zOffset: 0.012, rx: 0.115, rzFront: 0.092, rzBack: 0.086, squareness: 2.0, grooveFront: 0.008, grooveBack: 0.014 },
    { y: 1.30, zOffset: 0.010, rx: 0.134, rzFront: 0.104, rzBack: 0.094, squareness: 2.05, grooveFront: 0.008, grooveBack: 0.014 },
    { y: 1.40, zOffset: 0.006, rx: 0.156, rzFront: 0.130, rzBack: 0.102, squareness: 2.05, bilateralFront: 0.032, grooveFront: 0.020, grooveBack: 0.013 },
    { y: 1.47, zOffset: 0.002, rx: 0.164, rzFront: 0.114, rzBack: 0.104, squareness: 2.1, bilateralFront: 0.018, grooveFront: 0.012, grooveBack: 0.012 },
    { y: 1.525, zOffset: -0.002, rx: 0.148, rzFront: 0.090, rzBack: 0.092, squareness: 2.05, grooveFront: 0.006 },
    { y: 1.56, zOffset: -0.004, rx: 0.088, rzFront: 0.060, rzBack: 0.062, squareness: 2.0 },
    { y: 1.605, zOffset: 0.0, rx: 0.049, rzFront: 0.048, rzBack: 0.050, squareness: 2.0 },
    { y: 1.665, zOffset: 0.006, rx: 0.046, rzFront: 0.046, rzBack: 0.048, squareness: 2.0 }
  ],
  headSlices: [
    { y: 1.66, zOffset: 0.008, rx: 0.044, rzFront: 0.048, rzBack: 0.046, squareness: 2.0 },
    { y: 1.685, zOffset: 0.020, rx: 0.053, rzFront: 0.080, rzBack: 0.048, squareness: 1.95 },
    { y: 1.722, zOffset: 0.014, rx: 0.066, rzFront: 0.090, rzBack: 0.078, squareness: 1.98 },
    { y: 1.765, zOffset: 0.008, rx: 0.071, rzFront: 0.093, rzBack: 0.092, squareness: 2.0 },
    { y: 1.810, zOffset: 0.002, rx: 0.068, rzFront: 0.088, rzBack: 0.094, squareness: 2.0 },
    { y: 1.848, zOffset: -0.002, rx: 0.053, rzFront: 0.070, rzBack: 0.078, squareness: 2.0 },
    { y: 1.872, zOffset: -0.004, rx: 0.022, rzFront: 0.028, rzBack: 0.032, squareness: 2.0 }
  ],
  armRx: [0.052, 0.044, 0.036, 0.027],
  armRz: [0.054, 0.046, 0.036, 0.024],
  legRx: [0.084, 0.074, 0.051, 0.051, 0.032],
  legRz: [0.088, 0.078, 0.054, 0.054, 0.035],
  pecScale: [1.02, 0.84, 0.68],
  pecPos: [0.078, 1.425, 0.122],
  deltScale: [0.88, 1.04, 0.88],
  bicepR: 0.035,
  tricepR: 0.033,
  latScale: [0.92, 0.96, 0.56],
  absWidth: 0.036,
  gluteScale: [1.10, 1.12, 0.98],
  gluteOffset: [0.084, 0.94, -0.106],
  quadR: 0.060,
  hamR: 0.055,
  calfR: 0.044
};

function buildHandMesh(
  side: number,
  wristPos: [number, number, number],
  scaleFactor: number,
  skinMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  castShadow: boolean
): THREE.Group {
  const handGroup = new THREE.Group();
  handGroup.position.set(...wristPos);
  handGroup.rotation.z = side * -0.06;
  handGroup.rotation.y = side * 0.14;

  // Sculpted palm + tapered finger mitt
  const handGeo = createLoftedLimbGeometry(
    [
      { pos: [0, 0.01, 0], rx: 0.028 * scaleFactor, rz: 0.017 * scaleFactor },
      { pos: [0, -0.045 * scaleFactor, 0.005], rx: 0.035 * scaleFactor, rz: 0.015 * scaleFactor },
      { pos: [0, -0.105 * scaleFactor, 0.012], rx: 0.031 * scaleFactor, rz: 0.012 * scaleFactor },
      { pos: [0, -0.165 * scaleFactor, 0.016], rx: 0.019 * scaleFactor, rz: 0.008 * scaleFactor }
    ],
    14,
    14,
    true
  );
  const palmMesh = new THREE.Mesh(handGeo, skinMat);
  palmMesh.castShadow = castShadow;
  handGroup.add(palmMesh);
  disposables.push(handGeo);

  // Sculpted thumb angled slightly forward/inward
  const thumbGeo = createLoftedLimbGeometry(
    [
      { pos: [-side * 0.022 * scaleFactor, -0.022 * scaleFactor, 0.012], rx: 0.012 * scaleFactor, rz: 0.012 * scaleFactor },
      { pos: [-side * 0.034 * scaleFactor, -0.058 * scaleFactor, 0.026], rx: 0.010 * scaleFactor, rz: 0.010 * scaleFactor },
      { pos: [-side * 0.036 * scaleFactor, -0.088 * scaleFactor, 0.034], rx: 0.007 * scaleFactor, rz: 0.007 * scaleFactor }
    ],
    10,
    10,
    true
  );
  const thumbMesh = new THREE.Mesh(thumbGeo, skinMat);
  thumbMesh.castShadow = castShadow;
  handGroup.add(thumbMesh);
  disposables.push(thumbGeo);

  return handGroup;
}

function buildFootMesh(
  side: number,
  ankleX: number,
  scaleFactor: number,
  skinMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  castShadow: boolean
): THREE.Group {
  const footGroup = new THREE.Group();
  footGroup.position.set(side * ankleX, 0, 0);
  footGroup.rotation.y = side * -0.11; // Natural subtle outward toe stance

  const footGeo = createLoftedLimbGeometry(
    [
      { pos: [0, 0.036, -0.058 * scaleFactor], rx: 0.031 * scaleFactor, rz: 0.032 * scaleFactor },
      { pos: [0, 0.038, -0.015 * scaleFactor], rx: 0.036 * scaleFactor, rz: 0.038 * scaleFactor },
      { pos: [0, 0.028, 0.055 * scaleFactor], rx: 0.044 * scaleFactor, rz: 0.027 * scaleFactor },
      { pos: [0, 0.020, 0.118 * scaleFactor], rx: 0.043 * scaleFactor, rz: 0.019 * scaleFactor },
      { pos: [0, 0.015, 0.162 * scaleFactor], rx: 0.030 * scaleFactor, rz: 0.013 * scaleFactor }
    ],
    18,
    16,
    true
  );
  const footMesh = new THREE.Mesh(footGeo, skinMat);
  footMesh.castShadow = castShadow;
  footMesh.receiveShadow = true;
  footGroup.add(footMesh);
  disposables.push(footGeo);

  // Smooth ankle bridge connecting shin at y=0.075 down into heel/instep
  const ankleBridgeGeo = createLoftedLimbGeometry(
    [
      { pos: [0, 0.088, -0.004], rx: 0.034 * scaleFactor, rz: 0.036 * scaleFactor },
      { pos: [0, 0.055, 0.004], rx: 0.034 * scaleFactor, rz: 0.038 * scaleFactor },
      { pos: [0, 0.030, 0.018], rx: 0.036 * scaleFactor, rz: 0.034 * scaleFactor }
    ],
    10,
    14,
    true
  );
  const bridgeMesh = new THREE.Mesh(ankleBridgeGeo, skinMat);
  bridgeMesh.castShadow = castShadow;
  footGroup.add(bridgeMesh);
  disposables.push(ankleBridgeGeo);

  return footGroup;
}

function buildHeadDetails(
  gender: BodyGender,
  skinMat: THREE.Material,
  hairMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  castShadow: boolean
): THREE.Group {
  const details = new THREE.Group();

  // Subtle nose bridge & tip
  const noseGeo = createLoftedLimbGeometry(
    [
      { pos: [0, 1.772, 0.095], rx: 0.009, rz: 0.008 },
      { pos: [0, 1.748, 0.112], rx: 0.010, rz: 0.012 },
      { pos: [0, 1.734, 0.116], rx: 0.011, rz: 0.010 }
    ],
    10,
    12,
    true
  );
  const noseMesh = new THREE.Mesh(noseGeo, skinMat);
  details.add(noseMesh);
  disposables.push(noseGeo);

  // Subtle sculpted ears
  [-1, 1].forEach((side) => {
    const earGeo = new THREE.SphereGeometry(0.022, 12, 12);
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * (gender === "male" ? 0.078 : 0.071), 1.755, 0.002);
    ear.scale.set(0.38, 1.25, 0.68);
    ear.rotation.z = side * -0.1;
    details.add(ear);
    disposables.push(earGeo);
  });

  if (gender === "male") {
    // Athletic short cropped hair cap
    const hairGeo = createLoftedBodyGeometry(
      [
        { y: 1.765, zOffset: -0.014, rx: 0.078, rzFront: 0.086, rzBack: 0.098, squareness: 2.05 },
        { y: 1.815, zOffset: -0.004, rx: 0.079, rzFront: 0.097, rzBack: 0.104, squareness: 2.05 },
        { y: 1.856, zOffset: 0.0, rx: 0.063, rzFront: 0.082, rzBack: 0.088, squareness: 2.0 },
        { y: 1.886, zOffset: 0.004, rx: 0.032, rzFront: 0.045, rzBack: 0.044, squareness: 2.0 }
      ],
      28,
      false,
      true
    );
    const hairCap = new THREE.Mesh(hairGeo, hairMat);
    hairCap.castShadow = castShadow;
    details.add(hairCap);
    disposables.push(hairGeo);
  } else {
    // Sleek fitted hair cap + high athletic ponytail
    const hairGeo = createLoftedBodyGeometry(
      [
        { y: 1.755, zOffset: -0.016, rx: 0.073, rzFront: 0.084, rzBack: 0.096, squareness: 2.0 },
        { y: 1.810, zOffset: -0.004, rx: 0.073, rzFront: 0.093, rzBack: 0.100, squareness: 2.0 },
        { y: 1.852, zOffset: -0.002, rx: 0.058, rzFront: 0.076, rzBack: 0.084, squareness: 2.0 },
        { y: 1.880, zOffset: -0.002, rx: 0.026, rzFront: 0.034, rzBack: 0.038, squareness: 2.0 }
      ],
      28,
      false,
      true
    );
    const hairCap = new THREE.Mesh(hairGeo, hairMat);
    hairCap.castShadow = castShadow;
    details.add(hairCap);
    disposables.push(hairGeo);

    // Ponytail tie knot + flowing curved tail
    const tieGeo = new THREE.TorusGeometry(0.022, 0.007, 10, 18);
    const tieMesh = new THREE.Mesh(tieGeo, hairMat);
    tieMesh.position.set(0, 1.805, -0.098);
    tieMesh.rotation.x = 0.45;
    details.add(tieMesh);
    disposables.push(tieGeo);

    const tailGeo = createLoftedLimbGeometry(
      [
        { pos: [0, 1.805, -0.096], rx: 0.022, rz: 0.022 },
        { pos: [0, 1.790, -0.145], rx: 0.030, rz: 0.026 },
        { pos: [0, 1.715, -0.168], rx: 0.026, rz: 0.022 },
        { pos: [0, 1.625, -0.162], rx: 0.016, rz: 0.014 },
        { pos: [0, 1.560, -0.148], rx: 0.007, rz: 0.007 }
      ],
      20,
      14,
      true
    );
    const tailMesh = new THREE.Mesh(tailGeo, hairMat);
    tailMesh.castShadow = castShadow;
    details.add(tailMesh);
    disposables.push(tailGeo);
  }

  return details;
}

export function buildHumanMuscleRig(
  gender: BodyGender,
  isSoftwareGl: boolean
): HumanRigResult {
  const spec = gender === "male" ? MALE_SPEC : FEMALE_SPEC;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(spec.heightScale);
  root.add(bodyGroup);

  const castShadow = !isSoftwareGl;
  const disposables: Array<{ dispose: () => void }> = [];
  const muscleMeshes: MuscleMeshEntry[] = [];

  // Smooth matte athletic studio mannequin skin material (subtle warm sheen, dark obsidian slate)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: gender === "male" ? 0x262b38 : 0x2a2d3c,
    roughness: 0.56,
    metalness: 0.1,
    sheen: 0.42,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0x6e7899),
    clearcoat: 0.14,
    clearcoatRoughness: 0.55
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x151820,
    roughness: 0.68,
    metalness: 0.12
  });

  disposables.push(skinMat, hairMat);

  // 1. Continuous Lofted Torso + Neck
  const torsoGeo = createLoftedBodyGeometry(spec.torsoSlices, 38, true, true);
  const torsoMesh = new THREE.Mesh(torsoGeo, skinMat);
  torsoMesh.castShadow = castShadow;
  torsoMesh.receiveShadow = true;
  bodyGroup.add(torsoMesh);
  disposables.push(torsoGeo);

  // 2. Continuous Lofted Head + Jaw + Hair & Facial Silhouette
  const headGeo = createLoftedBodyGeometry(spec.headSlices, 34, true, true);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = castShadow;
  bodyGroup.add(headMesh);
  disposables.push(headGeo);

  const headDetails = buildHeadDetails(gender, skinMat, hairMat, disposables, castShadow);
  bodyGroup.add(headDetails);

  // 3. Continuous Left & Right Arms + Hands
  const armScale = gender === "male" ? 1.0 : 0.86;
  [-1, 1].forEach((side) => {
    const wristPos: [number, number, number] = [side * spec.wristX, 0.945, 0.056];
    const armGeo = createLoftedLimbGeometry(
      [
        { pos: [side * (spec.shoulderX * 0.72), 1.495, -0.006], rx: spec.armRx[0] * 1.12, rz: spec.armRz[0] * 1.12 },
        { pos: [side * spec.shoulderX, 1.465, -0.004], rx: spec.armRx[0], rz: spec.armRz[0] },
        { pos: [side * (spec.shoulderX + 0.025), 1.335, 0.0], rx: spec.armRx[1], rz: spec.armRz[1] },
        { pos: [side * spec.elbowX, 1.195, -0.005], rx: spec.armRx[2], rz: spec.armRz[2] },
        { pos: [side * (spec.elbowX + 0.018), 1.075, 0.026], rx: spec.armRx[2] * 1.06, rz: spec.armRz[2] * 1.02 },
        { pos: wristPos, rx: spec.armRx[3], rz: spec.armRz[3] }
      ],
      30,
      20,
      true
    );
    const armMesh = new THREE.Mesh(armGeo, skinMat);
    armMesh.castShadow = castShadow;
    armMesh.receiveShadow = true;
    bodyGroup.add(armMesh);
    disposables.push(armGeo);

    const hand = buildHandMesh(side, wristPos, armScale, skinMat, disposables, castShadow);
    bodyGroup.add(hand);
  });

  // 4. Continuous Left & Right Legs + Grounded Feet
  const footScale = gender === "male" ? 1.0 : 0.88;
  [-1, 1].forEach((side) => {
    const legGeo = createLoftedLimbGeometry(
      [
        { pos: [side * spec.hipX, 0.935, -0.010], rx: spec.legRx[0], rz: spec.legRz[0] },
        { pos: [side * ((spec.hipX + spec.kneeX) * 0.52), 0.725, 0.004], rx: spec.legRx[1], rz: spec.legRz[1] },
        { pos: [side * spec.kneeX, 0.515, 0.012], rx: spec.legRx[2], rz: spec.legRz[2] },
        { pos: [side * ((spec.kneeX + spec.ankleX) * 0.5), 0.345, -0.012], rx: spec.legRx[3], rz: spec.legRz[3] },
        { pos: [side * spec.ankleX, 0.165, -0.008], rx: spec.legRx[4] * 1.15, rz: spec.legRz[4] * 1.18 },
        { pos: [side * spec.ankleX, 0.075, -0.004], rx: spec.legRx[4], rz: spec.legRz[4] }
      ],
      32,
      22,
      true
    );
    const legMesh = new THREE.Mesh(legGeo, skinMat);
    legMesh.castShadow = castShadow;
    legMesh.receiveShadow = true;
    bodyGroup.add(legMesh);
    disposables.push(legGeo);

    const foot = buildFootMesh(side, spec.ankleX, footScale, skinMat, disposables, castShadow);
    bodyGroup.add(foot);
  });

  // 5. Interactive Embedded Anatomical Muscle Plates (layer 1 raycasted)
  const addMusclePlate = (
    id: MuscleGroupId,
    geometry: THREE.BufferGeometry,
    position: [number, number, number],
    rotation: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] = [1, 1, 1]
  ) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x8b7be8,
      roughness: 0.32,
      metalness: 0.14,
      clearcoat: 0.5,
      clearcoatRoughness: 0.24,
      sheen: 0.3,
      sheenColor: new THREE.Color(0xd8f255),
      emissive: 0x3b2f88,
      emissiveIntensity: 0.32
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.scale.set(...scale);
    mesh.castShadow = castShadow;
    mesh.layers.enable(1);
    mesh.userData.muscleId = id;
    bodyGroup.add(mesh);
    muscleMeshes.push({ id, mesh, mat });
    disposables.push(geometry, mat);
  };

  // Chest Pectorals (contoured & fitted tightly onto torso)
  [-1, 1].forEach((side) => {
    const pecGeo = createSculptedMuscleBellGeometry(0.092, 22, 18, 0.22, 0.35, 0.15);
    addMusclePlate(
      "chest",
      pecGeo,
      [side * spec.pecPos[0], spec.pecPos[1], spec.pecPos[2]],
      [0.14, side * -0.18, side * -0.08],
      spec.pecScale
    );
  });

  // Deltoids (3-headed shoulder wrap)
  [-1, 1].forEach((side) => {
    const deltGeo = createSculptedMuscleBellGeometry(0.076, 20, 18, 0.35, 0.08, 0.18);
    addMusclePlate(
      "shoulders",
      deltGeo,
      [side * (spec.shoulderX + 0.008), 1.468, -0.003],
      [0.05, 0, side * -0.26],
      spec.deltScale
    );
  });

  // Biceps (anterior upper arm) & Triceps (posterior upper arm)
  [-1, 1].forEach((side) => {
    const armMidX = (spec.shoulderX + 0.025 + spec.elbowX) * 0.5;
    const bicepGeo = createSculptedMuscleBellGeometry(spec.bicepR, 16, 16, 0.1, 0.28, 0.12);
    addMusclePlate(
      "biceps",
      bicepGeo,
      [side * armMidX, 1.325, 0.032],
      [0.08, 0, side * 0.14],
      [0.95, 2.25, 0.85]
    );

    const tricepGeo = createSculptedMuscleBellGeometry(spec.tricepR, 16, 16, -0.18, 0.25, 0.1);
    addMusclePlate(
      "triceps",
      tricepGeo,
      [side * (armMidX + 0.004), 1.33, -0.034],
      [-0.06, 0, side * 0.14],
      [0.95, 2.2, 0.82]
    );
  });

  // Lats & Upper Back (V-taper wings + traps)
  [-1, 1].forEach((side) => {
    const latGeo = createSculptedMuscleBellGeometry(0.084, 20, 18, 0.32, 0.38, 0.16);
    addMusclePlate(
      "back",
      latGeo,
      [side * (gender === "male" ? 0.105 : 0.086), 1.385, -0.092],
      [-0.1, side * 0.18, side * 0.26],
      [spec.latScale[0], spec.latScale[1] * 1.45, spec.latScale[2]]
    );

    // Upper trapezius collar
    const trapGeo = createSculptedMuscleBellGeometry(0.055, 16, 14, -0.25, 0.25, 0.2);
    addMusclePlate(
      "back",
      trapGeo,
      [side * (gender === "male" ? 0.072 : 0.058), 1.54, -0.048],
      [0.32, side * 0.22, side * -0.42],
      [1.05, 1.3, 0.65]
    );
  });

  // Rectus Abdominis (6-pack contoured plates) + Obliques
  for (let row = 0; row < 3; row += 1) {
    const rowY = 1.295 - row * 0.078;
    const rowZ = row === 0 ? 0.106 : row === 1 ? 0.102 : 0.098;
    [-1, 1].forEach((side) => {
      const abGeo = createSculptedMuscleBellGeometry(0.034, 14, 12, 0, 0.4, 0);
      addMusclePlate(
        "abs",
        abGeo,
        [side * spec.absWidth, rowY, rowZ],
        [0.08, side * -0.12, 0],
        [1.08, 0.88, 0.56]
      );
    });
  }

  // Gluteus Maximus (anatomical posterior hip curve)
  [-1, 1].forEach((side) => {
    const gluteGeo = createSculptedMuscleBellGeometry(0.094, 20, 18, -0.14, 0.32, 0.08);
    addMusclePlate(
      "glutes",
      gluteGeo,
      [side * spec.gluteOffset[0], spec.gluteOffset[1], spec.gluteOffset[2]],
      [-0.12, side * 0.16, 0],
      spec.gluteScale
    );
  });

  // Quads & Hamstrings (aligned accurately to male vs female Q-angle femur slope!)
  const femurAngleZ = Math.atan2(spec.kneeX - spec.hipX, 0.42);
  const thighMidX = (spec.hipX + spec.kneeX) * 0.5;
  [-1, 1].forEach((side) => {
    const quadGeo = createSculptedMuscleBellGeometry(spec.quadR, 18, 18, 0.22, 0.28, 0.08);
    addMusclePlate(
      "quads",
      quadGeo,
      [side * thighMidX, 0.725, 0.036],
      [0.03, 0, side * femurAngleZ],
      [1.05, 2.45, 0.82]
    );

    const hamGeo = createSculptedMuscleBellGeometry(spec.hamR, 18, 18, 0.18, 0.28, 0.08);
    addMusclePlate(
      "hamstrings",
      hamGeo,
      [side * thighMidX, 0.725, -0.042],
      [-0.02, 0, side * femurAngleZ],
      [1.0, 2.35, 0.78]
    );
  });

  // Calves (Gastrocnemius diamond heads)
  const shinMidX = (spec.kneeX + spec.ankleX) * 0.5;
  [-1, 1].forEach((side) => {
    const calfGeo = createSculptedMuscleBellGeometry(spec.calfR, 16, 16, 0.35, 0.25, 0.1);
    addMusclePlate(
      "calves",
      calfGeo,
      [side * shinMidX, 0.355, -0.026],
      [-0.04, 0, 0],
      [0.98, 2.35, 0.85]
    );
  });

  return {
    group: root,
    muscleMeshes,
    disposables
  };
}
