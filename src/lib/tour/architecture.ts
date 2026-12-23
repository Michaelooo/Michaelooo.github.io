import * as THREE from 'three';
import {
  DOOR_HEIGHT,
  DOOR_HINGE,
  DOOR_WIDTH,
  WALL_H,
  WALL_T,
  type AtmosphereMode,
} from './floorplan';
import {
  createDustSpriteTexture,
  createFloorStoneTexture,
  createPlaqueTexture,
  createSunbeamTexture,
} from './textures';

export interface AtmospherePalette {
  bg: number;
  fogNear: number;
  fogFar: number;
  wallFill: number;
  wallAlt: number;
  trimFill: number;
  edgeColor: number;
  edgeOpacity: number;
  edgeSoftOpacity: number;
  beamColor: number;
  beamOpacity: number;
  sunPatchColor: number;
  sunPatchOpacity: number;
  dustColor: number;
  dustOpacity: number;
  secretGlowOpacity: number;
}

const PALETTES: Record<AtmosphereMode, AtmospherePalette> = {
  daylight: {
    bg: 0xf5f3ee,
    fogNear: 15,
    fogFar: 46,
    wallFill: 0xfaf8f3,
    wallAlt: 0xf1ece2,
    trimFill: 0xe6e0d3,
    edgeColor: 0x181715,
    edgeOpacity: 0.42,
    edgeSoftOpacity: 0.18,
    beamColor: 0xfff4d6,
    beamOpacity: 0.24,
    sunPatchColor: 0xfff8e4,
    sunPatchOpacity: 0.34,
    dustColor: 0xe8c47a,
    dustOpacity: 0.65,
    secretGlowOpacity: 0.28,
  },
  golden: {
    bg: 0xecdec8,
    fogNear: 13,
    fogFar: 40,
    wallFill: 0xf4e8d4,
    wallAlt: 0xe8d7bd,
    trimFill: 0xd6c1a0,
    edgeColor: 0x352513,
    edgeOpacity: 0.44,
    edgeSoftOpacity: 0.20,
    beamColor: 0xffc76a,
    beamOpacity: 0.38,
    sunPatchColor: 0xffd185,
    sunPatchOpacity: 0.42,
    dustColor: 0xffc45a,
    dustOpacity: 0.85,
    secretGlowOpacity: 0.46,
  },
  blueprint: {
    bg: 0x0d213d,
    fogNear: 13,
    fogFar: 44,
    wallFill: 0x10294a,
    wallAlt: 0x0e2441,
    trimFill: 0x16355c,
    edgeColor: 0xa8d4ff,
    edgeOpacity: 0.64,
    edgeSoftOpacity: 0.28,
    beamColor: 0x6ec3ff,
    beamOpacity: 0.22,
    sunPatchColor: 0x4ca8ff,
    sunPatchOpacity: 0.20,
    dustColor: 0x9cd4ff,
    dustOpacity: 0.78,
    secretGlowOpacity: 0.38,
  },
};

export interface MuseumArchitecture {
  floorMesh: THREE.Mesh;
  edgeMat: THREE.LineBasicMaterial;
  edgeSoftMat: THREE.LineBasicMaterial;
  doorPivot: THREE.Group;
  update: (t: number, dt: number, doorOpenFactor: number, idleOn: boolean) => void;
  setAtmosphere: (mode: AtmosphereMode, instant?: boolean) => void;
}

export function buildMuseumArchitecture(scene: THREE.Scene): MuseumArchitecture {
  const initPal = PALETTES.daylight;
  scene.background = new THREE.Color(initPal.bg);
  const fog = new THREE.Fog(initPal.bg, initPal.fogNear, initPal.fogFar);
  scene.fog = fog;

  const wallMat = new THREE.MeshBasicMaterial({ color: initPal.wallFill });
  const wallAltMat = new THREE.MeshBasicMaterial({ color: initPal.wallAlt });
  const trimMat = new THREE.MeshBasicMaterial({ color: initPal.trimFill });
  const edgeMat = new THREE.LineBasicMaterial({ color: initPal.edgeColor, transparent: true, opacity: initPal.edgeOpacity });
  const edgeSoftMat = new THREE.LineBasicMaterial({ color: initPal.edgeColor, transparent: true, opacity: initPal.edgeSoftOpacity });

  function addEdges(mesh: THREE.Mesh, soft = false, angle = 22) {
    const line = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), soft ? edgeSoftMat : edgeMat);
    mesh.add(line);
  }

  function addBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material = wallMat,
    softEdge = false,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    addEdges(mesh, softEdge);
    parent.add(mesh);
    return mesh;
  }

  // Real Romanesque semicircular archway extruded from a single clean closed Shape
  function addArchWall(
    cx: number,
    cz: number,
    totalW: number,
    openingW: number,
    archH: number,
    depth: number,
    rotY = 0,
    wallH = WALL_H,
    mat: THREE.Material = wallMat,
  ) {
    const halfW = totalW / 2;
    const r = openingW / 2;
    const springY = Math.max(0.2, archH - r);

    const shape = new THREE.Shape();
    shape.moveTo(-halfW, 0);
    shape.lineTo(-r, 0);
    shape.lineTo(-r, springY);
    shape.absarc(0, springY, r, Math.PI, 0, true);
    shape.lineTo(r, 0);
    shape.lineTo(halfW, 0);
    shape.lineTo(halfW, wallH);
    shape.lineTo(-halfW, wallH);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 28,
    });
    geo.translate(0, 0, -depth / 2);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, 0, cz);
    mesh.rotation.y = rotY;
    addEdges(mesh, false, 20);
    scene.add(mesh);

    // Subtle cornice cap along the top of the arch wall
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.08, 0.16, depth + 0.18), trimMat);
    cornice.position.set(cx, wallH + 0.08, cz);
    cornice.rotation.y = rotY;
    addEdges(cornice, true);
    scene.add(cornice);

    // Recessed arch molding imposts on both jambs
    [-r - 0.12, r + 0.12].forEach((offset) => {
      const imp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, depth + 0.14), trimMat);
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);
      imp.position.set(cx + offset * cos, springY, cz - offset * sin);
      imp.rotation.y = rotY;
      addEdges(imp, true);
      scene.add(imp);
    });
  }

  function addSolidWall(cx: number, cz: number, w: number, d: number, h = WALL_H, mat = wallMat) {
    addBox(scene, w, h, d, cx, h / 2, cz, mat);
    // Stepped baseboard & cornice crown molding
    addBox(scene, w + 0.05, 0.2, d + 0.05, cx, 0.1, cz, trimMat, true);
    addBox(scene, w + 0.06, 0.16, d + 0.06, cx, h - 0.08, cz, trimMat, true);
  }

  function addPilaster(x: number, z: number, h = WALL_H) {
    addBox(scene, 0.42, h, 0.42, x, h / 2, z, wallAltMat, false);
    addBox(scene, 0.56, 0.22, 0.56, x, 0.11, z, trimMat, true);
    addBox(scene, 0.58, 0.18, 0.58, x, h - 0.09, z, trimMat, true);
  }

  function addAlcoveFrame(cx: number, cz: number, w: number, rotY = 0) {
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    grp.rotation.y = rotY;
    addBox(grp, 0.12, 3.05, 0.12, -w / 2, 1.525, 0, trimMat, true);
    addBox(grp, 0.12, 3.05, 0.12, w / 2, 1.525, 0, trimMat, true);
    addBox(grp, w + 0.18, 0.12, 0.14, 0, 3.05, 0, trimMat, true);
    addBox(grp, w + 0.18, 0.08, 0.12, 0, 1.0, 0, trimMat, true);
    scene.add(grp);
  }

  // Stone floor textures per atmosphere
  const floorTextures: Record<AtmosphereMode, THREE.CanvasTexture> = {
    daylight: createFloorStoneTexture('daylight'),
    golden: createFloorStoneTexture('golden'),
    blueprint: createFloorStoneTexture('blueprint'),
  };
  const floorMat = new THREE.MeshBasicMaterial({ map: floorTextures.daylight });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(36, 48), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, -5);
  scene.add(floorMesh);

  // Subtle floor inlaid brass-ink aisle runner leading toward the North Archive Colonnade
  const runnerMat = new THREE.MeshBasicMaterial({ color: 0xe6dfd1 });
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 29), runnerMat);
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0, 0.004, -5.0);
  addEdges(runner, true);
  scene.add(runner);

  // ================= ENTRANCE VESTIBULE (x:-3.2..3.2, z:10.5..14.6) =================
  addSolidWall(0, 14.6, 6.8, WALL_T);
  addSolidWall(-3.2, 12.55, WALL_T, 4.3);
  addSolidWall(3.2, 12.55, WALL_T, 4.3);
  // Grand Romanesque entrance arch opening into Sunlit Rotunda
  addArchWall(0, 10.5, 10.6, 4.1, 3.95, WALL_T, 0);
  // Vestibule ceiling coffer
  addBox(scene, 6.8, 0.2, 4.4, 0, WALL_H + 0.1, 12.6, wallAltMat, true);

  // ================= CENTRAL SUNLIT ROTUNDA (x:-5.2..5.2, z:-3.5..10.5) =================
  // Flanking walls between vestibule arch & pavilions (sealed seamlessly to z=±4.2 and z=10.5)
  addSolidWall(-5.2, 6.275, WALL_T, 8.45);
  addSolidWall(5.2, 6.275, WALL_T, 8.45);
  addSolidWall(-5.2, -3.125, WALL_T, 2.25);
  addSolidWall(5.2, -3.125, WALL_T, 2.25);

  // Arched portals into Left & Right Pavilions
  addArchWall(-5.2, 0, 4.2, 3.2, 3.65, WALL_T, Math.PI / 2);
  addArchWall(5.2, 0, 4.2, 3.2, 3.65, WALL_T, Math.PI / 2);

  // Corner fluted pilasters in Rotunda
  [[-4.95, 10.25], [4.95, 10.25], [-4.95, -3.25], [4.95, -3.25]].forEach(([x, z]) => addPilaster(x, z));

  // Decorative wing signage plaques above arches
  const leftSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.56),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('AI 展厅', 'LEFT PAVILION · 3 WORKS', '#146340', [], { w: 420, h: 110 }),
    }),
  );
  leftSign.position.set(-4.98, 4.08, 0);
  leftSign.rotation.y = Math.PI / 2;
  scene.add(leftSign);

  const rightSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.56),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('效率与街机', 'RIGHT PAVILION · 3 WORKS', '#1d5bff', [], { w: 420, h: 110 }),
    }),
  );
  rightSign.position.set(4.98, 4.08, 0);
  rightSign.rotation.y = -Math.PI / 2;
  scene.add(rightSign);

  // ================= LEFT & RIGHT PAVILIONS =================
  // Left Wing (x:-13.5..-5.2, z:-4.2..4.2)
  addSolidWall(-13.5, 0, WALL_T, 8.7, WALL_H, wallAltMat);
  addSolidWall(-9.35, -4.2, 8.6, WALL_T);
  addSolidWall(-9.35, 4.2, 8.6, WALL_T);
  // Subtle recessed alcoves framing Left Wing exhibits
  addAlcoveFrame(-9.4, -3.96, 2.5, 0);
  addAlcoveFrame(-13.26, 0.0, 2.6, Math.PI / 2);
  addAlcoveFrame(-9.4, 3.96, 2.5, Math.PI);
  [-11.5, -7.5].forEach((rx) => addBox(scene, 0.24, 0.18, 8.2, rx, WALL_H + 0.09, 0, trimMat, true));

  // Right Wing (x:5.2..13.5, z:-4.2..4.2)
  addSolidWall(13.5, 0, WALL_T, 8.7, WALL_H, wallAltMat);
  addSolidWall(9.35, -4.2, 8.6, WALL_T);
  addSolidWall(9.35, 4.2, 8.6, WALL_T);
  addAlcoveFrame(9.4, -3.96, 2.5, 0);
  addAlcoveFrame(13.26, 0.0, 2.6, -Math.PI / 2);
  addAlcoveFrame(9.4, 3.96, 2.5, Math.PI);
  [7.5, 11.5].forEach((rx) => addBox(scene, 0.24, 0.18, 8.2, rx, WALL_H + 0.09, 0, trimMat, true));

  // ================= NORTH ARCHIVE COLONNADE (x:-4.4..4.4, z:-18.5..-3.5) =================
  addArchWall(0, -3.5, 10.6, 5.2, 4.15, WALL_T, 0);
  const archPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.72),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('十年档案长廊', 'ARCHIVE COLONNADE · 2016–2026', '#181715', [], { w: 512, h: 120 }),
    }),
  );
  archPlaque.position.set(0, 4.15, -3.26);
  scene.add(archPlaque);

  addSolidWall(-4.4, -11.0, WALL_T, 15.2, WALL_H, wallAltMat);
  addSolidWall(4.4, -11.0, WALL_T, 15.2, WALL_H, wallAltMat);

  // 4 Rhythmic Romanesque Rib Arches repeating down the Archive Corridor
  [-6.2, -9.8, -13.4, -16.8].forEach((az) => {
    addArchWall(0, az, 8.5, 5.4, 4.08, 0.28, 0, WALL_H, wallAltMat);
  });

  // ================= SECRET CHAMBER & HINGED DOOR =================
  addArchWall(0, -18.5, 9.0, DOOR_WIDTH, DOOR_HEIGHT + 0.35, WALL_T, 0);
  addSolidWall(-4.0, -21.5, WALL_T, 6.2, WALL_H, wallAltMat);
  addSolidWall(4.0, -21.5, WALL_T, 6.2, WALL_H, wallAltMat);
  addSolidWall(0, -24.5, 8.2, WALL_T, WALL_H, wallAltMat);
  addBox(scene, 8.0, 0.2, 6.0, 0, WALL_H + 0.1, -21.5, wallAltMat, true);

  // Hinged paneled door leaf
  const doorPivot = new THREE.Group();
  doorPivot.position.set(DOOR_HINGE.x, 0, DOOR_HINGE.z);
  addBox(doorPivot, DOOR_WIDTH, DOOR_HEIGHT, 0.12, DOOR_WIDTH / 2, DOOR_HEIGHT / 2, 0, trimMat);
  // Inset recessed moldings on door face
  addBox(doorPivot, 1.32, 0.92, 0.15, DOOR_WIDTH / 2, 0.85, 0, wallAltMat, true);
  addBox(doorPivot, 1.32, 0.92, 0.15, DOOR_WIDTH / 2, 2.02, 0, wallAltMat, true);
  // Brass handle
  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xc97a10 }),
  );
  handle.position.set(DOOR_WIDTH - 0.24, 1.24, 0.11);
  doorPivot.add(handle);

  const doorPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.44),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('无名小门', '走近自动推开', '#d94826', [], { w: 280, h: 108, bg: '#f7efe0' }),
    }),
  );
  doorPlaque.position.set(DOOR_WIDTH / 2, 2.02, 0.085);
  doorPivot.add(doorPlaque);
  scene.add(doorPivot);

  // Warm golden interior spill trapezoid spreading across corridor floor as door opens
  const spillMat = new THREE.MeshBasicMaterial({
    color: 0xffc66b,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const spillShape = new THREE.Shape();
  spillShape.moveTo(-0.85, 0);
  spillShape.lineTo(0.85, 0);
  spillShape.lineTo(1.75, 4.4);
  spillShape.lineTo(-1.75, 4.4);
  spillShape.closePath();
  const spillMesh = new THREE.Mesh(new THREE.ShapeGeometry(spillShape), spillMat);
  spillMesh.rotation.x = Math.PI / 2;
  spillMesh.position.set(0, 0.012, -18.5);
  scene.add(spillMesh);

  // ================= TOWERING CENTRAL SKYLIGHT ROTUNDA DOME =================
  const domeGrp = new THREE.Group();
  domeGrp.position.set(0, WALL_H, 5.0);
  // 16-sided coffered drum collar
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(4.85, 4.95, 1.05, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: initPal.wallAlt, side: THREE.DoubleSide }),
  );
  drum.position.y = 0.52;
  addEdges(drum, true, 16);
  domeGrp.add(drum);

  // 8 radial curved ribs sweeping up toward open skylight oculus
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const ribCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(Math.cos(angle) * 4.8, 1.0, Math.sin(angle) * 4.8),
      new THREE.Vector3(Math.cos(angle) * 3.85, 2.55, Math.sin(angle) * 3.85),
      new THREE.Vector3(Math.cos(angle) * 2.1, 3.25, Math.sin(angle) * 2.1),
    );
    const ribGeo = new THREE.TubeGeometry(ribCurve, 14, 0.11, 4, false);
    const ribMesh = new THREE.Mesh(ribGeo, trimMat);
    addEdges(ribMesh, true, 24);
    domeGrp.add(ribMesh);
  }
  // Open circular skylight oculus ring
  const oculus = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.18, 8, 32), trimMat);
  oculus.rotation.x = Math.PI / 2;
  oculus.position.y = 3.25;
  addEdges(oculus, true, 22);
  domeGrp.add(oculus);

  // Subtle floor ring echoing the dome above
  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(3.65, 3.82, 48),
    new THREE.MeshBasicMaterial({ color: 0xc97a10, transparent: true, opacity: 0.25, side: THREE.DoubleSide }),
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.set(0, 0.008, 5.2);
  scene.add(floorRing);

  // Suspended kinetic brass-and-paper orbital astrolabe inside the oculus light shaft
  const astrolabe = new THREE.Group();
  astrolabe.position.set(0, 2.05, 0);
  const brassMat = new THREE.MeshBasicMaterial({ color: 0xc97a10 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.028, 6, 42), brassMat);
  ring1.rotation.x = 0.55;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.022, 6, 36), edgeMat);
  ring2.rotation.y = 0.8;
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.02, 6, 28), brassMat);
  ring3.rotation.z = 0.6;
  const bob = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), brassMat);
  addEdges(bob, true);
  // Suspension wire up to oculus
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.2, 6), edgeSoftMat);
  wire.position.y = 1.1;
  astrolabe.add(ring1, ring2, ring3, bob, wire);
  domeGrp.add(astrolabe);
  scene.add(domeGrp);

  // ================= VOLUMETRIC SUNBEAMS & SUN PATCHES =================
  const beamTex = createSunbeamTexture();
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: initPal.beamColor,
    transparent: true,
    opacity: initPal.beamOpacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const patchMat = new THREE.MeshBasicMaterial({
    color: initPal.sunPatchColor,
    transparent: true,
    opacity: initPal.sunPatchOpacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  function addSunShaft(x: number, z: number, width: number, height: number, tiltZ = 0.24) {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(width, height), beamMat);
    shaft.position.set(x, height * 0.48, z);
    shaft.rotation.z = tiltZ;
    shaft.rotation.y = 0.2;
    scene.add(shaft);

    const crossShaft = new THREE.Mesh(new THREE.PlaneGeometry(width, height), beamMat);
    crossShaft.position.set(x, height * 0.48, z);
    crossShaft.rotation.z = tiltZ;
    crossShaft.rotation.y = 0.2 + Math.PI / 2;
    scene.add(crossShaft);

    const patch = new THREE.Mesh(new THREE.CircleGeometry(width * 0.42, 28), patchMat);
    patch.rotation.x = -Math.PI / 2;
    patch.scale.set(1.35, 0.9, 1);
    patch.position.set(x + Math.sin(tiltZ) * 2.2, 0.01, z + 0.4);
    scene.add(patch);
  }

  addSunShaft(0, 5.2, 3.8, 8.2, 0.2);
  addSunShaft(0, -8.2, 2.3, 5.8, 0.22);
  addSunShaft(0, -14.8, 2.3, 5.8, 0.22);

  // ================= FLOATING SUNLIT DUST MOTES =================
  const DUST_COUNT = 148;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustBaseY = new Float32Array(DUST_COUNT);
  const dustPhase = new Float32Array(DUST_COUNT);
  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < DUST_COUNT; i++) {
    const inRotunda = i < 96;
    const x = inRotunda ? (rand() - 0.5) * 8.2 : (rand() - 0.5) * 5.2;
    const y = 0.7 + rand() * 5.8;
    const z = inRotunda ? 1.0 + rand() * 8.5 : -17.5 + rand() * 14.0;
    dustPositions[i * 3] = x;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = z;
    dustBaseY[i] = y;
    dustPhase[i] = rand() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: createDustSpriteTexture(),
    color: initPal.dustColor,
    size: 0.14,
    transparent: true,
    opacity: initPal.dustOpacity,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // Smooth atmosphere interpolation state
  let curMode: AtmosphereMode = 'daylight';
  let targetPal = PALETTES.daylight;
  const tmpColor = new THREE.Color();

  const curColors = {
    bg: new THREE.Color(initPal.bg),
    wall: new THREE.Color(initPal.wallFill),
    wallAlt: new THREE.Color(initPal.wallAlt),
    trim: new THREE.Color(initPal.trimFill),
    edge: new THREE.Color(initPal.edgeColor),
    beam: new THREE.Color(initPal.beamColor),
    patch: new THREE.Color(initPal.sunPatchColor),
    dust: new THREE.Color(initPal.dustColor),
    runner: new THREE.Color(0xe6dfd1),
  };

  function setAtmosphere(mode: AtmosphereMode, instant = false) {
    curMode = mode;
    targetPal = PALETTES[mode];
    floorMat.map = floorTextures[mode];
    floorMat.needsUpdate = true;

    if (instant) {
      curColors.bg.setHex(targetPal.bg);
      curColors.wall.setHex(targetPal.wallFill);
      curColors.wallAlt.setHex(targetPal.wallAlt);
      curColors.trim.setHex(targetPal.trimFill);
      curColors.edge.setHex(targetPal.edgeColor);
      curColors.beam.setHex(targetPal.beamColor);
      curColors.patch.setHex(targetPal.sunPatchColor);
      curColors.dust.setHex(targetPal.dustColor);
      curColors.runner.setHex(mode === 'blueprint' ? 0x173963 : mode === 'golden' ? 0xe0ccb0 : 0xe6dfd1);
      edgeMat.opacity = targetPal.edgeOpacity;
      edgeSoftMat.opacity = targetPal.edgeSoftOpacity;
      beamMat.opacity = targetPal.beamOpacity;
      patchMat.opacity = targetPal.sunPatchOpacity;
      dustMat.opacity = targetPal.dustOpacity;
      fog.near = targetPal.fogNear;
      fog.far = targetPal.fogFar;
      applyColors();
    }
  }

  function applyColors() {
    (scene.background as THREE.Color).copy(curColors.bg);
    fog.color.copy(curColors.bg);
    wallMat.color.copy(curColors.wall);
    wallAltMat.color.copy(curColors.wallAlt);
    trimMat.color.copy(curColors.trim);
    edgeMat.color.copy(curColors.edge);
    edgeSoftMat.color.copy(curColors.edge);
    beamMat.color.copy(curColors.beam);
    patchMat.color.copy(curColors.patch);
    dustMat.color.copy(curColors.dust);
    runnerMat.color.copy(curColors.runner);
  }

  function update(t: number, dt: number, doorOpenFactor: number, idleOn: boolean) {
    // Interpolate atmosphere colors smoothly
    const lerpK = Math.min(1, dt * 4.5);
    curColors.bg.lerp(tmpColor.setHex(targetPal.bg), lerpK);
    curColors.wall.lerp(tmpColor.setHex(targetPal.wallFill), lerpK);
    curColors.wallAlt.lerp(tmpColor.setHex(targetPal.wallAlt), lerpK);
    curColors.trim.lerp(tmpColor.setHex(targetPal.trimFill), lerpK);
    curColors.edge.lerp(tmpColor.setHex(targetPal.edgeColor), lerpK);
    curColors.beam.lerp(tmpColor.setHex(targetPal.beamColor), lerpK);
    curColors.patch.lerp(tmpColor.setHex(targetPal.sunPatchColor), lerpK);
    curColors.dust.lerp(tmpColor.setHex(targetPal.dustColor), lerpK);
    const runnerTarget = curMode === 'blueprint' ? 0x173963 : curMode === 'golden' ? 0xe0ccb0 : 0xe6dfd1;
    curColors.runner.lerp(tmpColor.setHex(runnerTarget), lerpK);

    edgeMat.opacity += (targetPal.edgeOpacity - edgeMat.opacity) * lerpK;
    edgeSoftMat.opacity += (targetPal.edgeSoftOpacity - edgeSoftMat.opacity) * lerpK;
    beamMat.opacity += (targetPal.beamOpacity - beamMat.opacity) * lerpK;
    patchMat.opacity += (targetPal.sunPatchOpacity - patchMat.opacity) * lerpK;
    dustMat.opacity += (targetPal.dustOpacity - dustMat.opacity) * lerpK;
    fog.near += (targetPal.fogNear - fog.near) * lerpK;
    fog.far += (targetPal.fogFar - fog.far) * lerpK;
    applyColors();

    // Warm golden light spills out onto the corridor floor as the secret door swings inward
    spillMat.opacity = doorOpenFactor * targetPal.secretGlowOpacity;
    spillMesh.scale.y = 0.2 + doorOpenFactor * 0.8;

    // Gentle kinetic astrolabe & drifting dust motes
    if (idleOn) {
      ring1.rotation.y = t * 0.26;
      ring2.rotation.x = t * 0.34;
      ring3.rotation.y = -t * 0.42;
      bob.rotation.y = t * 0.55;

      const posAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < DUST_COUNT; i++) {
        posAttr.setY(i, dustBaseY[i] + Math.sin(t * 0.48 + dustPhase[i]) * 0.28);
      }
      posAttr.needsUpdate = true;
    }
  }

  return {
    floorMesh,
    edgeMat,
    edgeSoftMat,
    doorPivot,
    update,
    setAtmosphere,
  };
}
