import * as THREE from 'three';
import {
  EXHIBIT_POS,
  STELE_COORDS,
  type ArchiveYearSummary,
  type InteractiveTarget,
} from './floorplan';
import {
  createContactShadowTexture,
  createLlmTerminalController,
  createPlaqueTexture,
  createRadioDialTexture,
  createRssScreenTexture,
  createScantronTexture,
  createSiftCardTexture,
  createTankLcdController,
  type LiveCanvasTexture,
} from './textures';

export interface OrigamiRitual {
  launch: (origin: THREE.Vector3, camera: THREE.PerspectiveCamera, instant: boolean, onComplete: () => void) => void;
  update: (dt: number) => void;
  isFlying: () => boolean;
}

export interface MuseumSculptures {
  interactables: THREE.Object3D[];
  origamiOrigin: THREE.Vector3;
  setHovered: (targetId: string | null) => void;
  update: (t: number, dt: number, idleOn: boolean) => void;
  origami: OrigamiRitual;
}

function createOrigamiPlane(scene: THREE.Scene): OrigamiRitual {
  // 6 vertices forming 4 double-sided paper triangles:
  // 0 = nose, 1 = tail-center spine, 2 = left wing root, 3 = right wing root, 4 = left wing tip, 5 = right wing tip
  const flat = new Float32Array([
    0.0, 0.0, -0.34,   // 0 nose (top edge center)
    0.0, 0.0, 0.34,    // 1 tail center
    -0.08, 0.0, 0.34,  // 2 inner left
    0.08, 0.0, 0.34,   // 3 inner right
    -0.38, 0.0, 0.30,  // 4 left tip
    0.38, 0.0, 0.30,   // 5 right tip
  ]);
  const folded = new Float32Array([
    0.0, 0.02, -0.44,   // 0 sharp nose
    0.0, -0.10, 0.34,   // 1 lowered keel spine
    -0.03, 0.04, 0.34,  // 2 left crease raised
    0.03, 0.04, 0.34,   // 3 right crease raised
    -0.29, 0.14, 0.34,  // 4 left wing swept up
    0.29, 0.14, 0.34,   // 5 right wing swept up
  ]);

  const current = new Float32Array(flat.length);
  current.set(folded);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(current, 3));
  geo.setIndex([
    0, 2, 1,
    0, 1, 3,
    0, 4, 2,
    0, 3, 5,
  ]);
  geo.computeVertexNormals();

  const mat = new THREE.MeshBasicMaterial({
    color: 0xfbf4e4,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);

  // Crease wireframe so the fold silhouette stays crisp in every atmosphere
  const lineGeo = new THREE.BufferGeometry();
  const linePos = new Float32Array(12 * 3);
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x181715, transparent: true, opacity: 0.58 });
  const creases = new THREE.LineSegments(lineGeo, lineMat);
  mesh.add(creases);

  mesh.visible = false;
  scene.add(mesh);

  function setFold(f: number) {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < current.length; i++) {
      current[i] = flat[i] + (folded[i] - flat[i]) * f;
    }
    pos.needsUpdate = true;

    // Update crease line segments
    const edges = [
      [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [4, 2],
    ];
    let idx = 0;
    for (const [a, b] of edges) {
      linePos[idx++] = current[a * 3];
      linePos[idx++] = current[a * 3 + 1];
      linePos[idx++] = current[a * 3 + 2];
      linePos[idx++] = current[b * 3];
      linePos[idx++] = current[b * 3 + 1];
      linePos[idx++] = current[b * 3 + 2];
    }
    (lineGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }

  let flying = false;
  let elapsed = 0;
  const DURATION = 1.32;
  let p0 = new THREE.Vector3();
  let p1 = new THREE.Vector3();
  let p2 = new THREE.Vector3();
  let p3 = new THREE.Vector3();
  let doneCb: (() => void) | null = null;
  const tmpPt = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  function cubicBezier(t: number, out: THREE.Vector3) {
    const u = 1 - t;
    out.set(0, 0, 0)
      .addScaledVector(p0, u * u * u)
      .addScaledVector(p1, 3 * u * u * t)
      .addScaledVector(p2, 3 * u * t * t)
      .addScaledVector(p3, t * t * t);
    return out;
  }

  return {
    launch(origin, camera, instant, onComplete) {
      if (instant) {
        onComplete();
        return;
      }
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).normalize();

      p0.copy(origin);
      p3.copy(camera.position).addScaledVector(forward, 1.05).add(new THREE.Vector3(0, -0.05, 0));
      p1.copy(p0).add(new THREE.Vector3(0, 1.45, 0)).addScaledVector(right, 0.8);
      p2.copy(p3).add(new THREE.Vector3(0, 0.55, 0)).addScaledVector(right, -0.55);

      flying = true;
      elapsed = 0;
      doneCb = onComplete;
      setFold(1);
      mesh.position.copy(p0);
      mesh.scale.setScalar(0.9);
      mesh.visible = true;
    },
    update(dt) {
      if (!flying) return;
      elapsed += dt;
      const rawT = Math.min(1, elapsed / DURATION);
      // Smooth ease-out arc
      const t = 1 - Math.pow(1 - rawT, 2.3);
      cubicBezier(t, tmpPt);
      mesh.position.copy(tmpPt);

      if (rawT < 0.96) {
        cubicBezier(Math.min(1, t + 0.04), tmpLook);
        mesh.lookAt(tmpLook);
      }

      // Unfold smoothly from dart (1) to flat stationery letter (0) in mid-air!
      const unfoldStart = 0.42;
      const fold = rawT < unfoldStart ? 1 : Math.max(0, 1 - (rawT - unfoldStart) / (1 - unfoldStart));
      setFold(fold);
      mesh.scale.setScalar(0.85 + rawT * 0.45);

      if (rawT >= 1) {
        flying = false;
        mesh.visible = false;
        const cb = doneCb;
        doneCb = null;
        if (cb) cb();
      }
    },
    isFlying: () => flying,
  };
}

export function buildMuseumSculptures(
  scene: THREE.Scene,
  edgeMat: THREE.LineBasicMaterial,
  edgeSoftMat: THREE.LineBasicMaterial,
  archiveYears: ArchiveYearSummary[],
): MuseumSculptures {
  const shadowTex = createContactShadowTexture();
  const interactables: THREE.Object3D[] = [];
  const hoverRings = new Map<string, THREE.MeshBasicMaterial>();
  const liveTextures: LiveCanvasTexture[] = [];

  function addEdges(mesh: THREE.Mesh, soft = false, angle = 22) {
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), soft ? edgeSoftMat : edgeMat));
  }

  function addBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    color: number,
    x: number,
    y: number,
    z: number,
    soft = false,
  ): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
    m.position.set(x, y, z);
    addEdges(m, soft);
    parent.add(m);
    return m;
  }

  function addShadow(x: number, z: number, sx: number, sz: number) {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sz),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, 0.008, z);
    scene.add(s);
  }

  function tagTarget(obj: THREE.Object3D, target: InteractiveTarget) {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.target = target;
        interactables.push(child);
      }
    });
  }

  function createPlinth(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    rotY: number,
    accentHex: string,
    title: string,
    sub: string,
    round = false,
    id: string,
  ): THREE.Group {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;

    if (round) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.56, w * 0.62, 0.14, 32), new THREE.MeshBasicMaterial({ color: 0xe6e0d4 }));
      base.position.y = 0.07;
      addEdges(base, true);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.52, h - 0.14, 32), new THREE.MeshBasicMaterial({ color: 0xfaf8f3 }));
      body.position.y = 0.14 + (h - 0.14) / 2;
      addEdges(body);
      grp.add(base, body);
      addShadow(x, z, w * 2.2, w * 2.2);
    } else {
      addBox(grp, w + 0.18, 0.14, d + 0.18, 0xe6e0d4, 0, 0.07, 0, true);
      addBox(grp, w, h - 0.14, d, 0xfaf8f3, 0, 0.14 + (h - 0.14) / 2, 0);
      addShadow(x, z, w * 2.0, d * 2.0);
    }

    // Crisp front plaque nameplate
    const plaqueW = Math.min(0.92, w * 0.72);
    const plaqueH = plaqueW * 0.42;
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, plaqueH),
      new THREE.MeshBasicMaterial({ map: createPlaqueTexture(title, sub, accentHex, [], { w: 420, h: 176 }) }),
    );
    plaque.position.set(0, h * 0.62, (round ? w * 0.51 : d / 2) + 0.016);
    grp.add(plaque);

    // Subtle floor halo ring illuminated on hover
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentHex),
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const haloR = round ? w * 0.74 : Math.max(w, d) * 0.78;
    const halo = new THREE.Mesh(new THREE.RingGeometry(haloR, haloR + 0.11, 36), ringMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.018;
    grp.add(halo);
    hoverRings.set(id, ringMat);

    scene.add(grp);
    return grp;
  }

  // ==================== 1. CENTER ROTUNDA: LAUGH FM ====================
  const radioPlinth = createPlinth(
    EXHIBIT_POS['laugh-fm'].x,
    EXHIBIT_POS['laugh-fm'].z,
    1.75,
    1.75,
    1.04,
    0,
    '#c97a10',
    '笑点电台',
    'LAUGH FM · 5,194 CORPUS',
    true,
    'laugh-fm',
  );
  const radio = new THREE.Group();
  radio.position.set(0, 1.04, 0);
  addBox(radio, 1.18, 0.62, 0.48, 0xf7efe0, 0, 0.31, 0);
  // Warm walnut outer frame trim
  addBox(radio, 1.24, 0.08, 0.52, 0x7c4f0d, 0, 0.63, 0, true);
  // Illuminated FM Dial Texture
  const dialFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.24),
    new THREE.MeshBasicMaterial({ map: createRadioDialTexture() }),
  );
  dialFace.position.set(-0.18, 0.37, 0.246);
  radio.add(dialFace);
  // Oscillating crimson needle
  const radioNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.22, 0.03), new THREE.MeshBasicMaterial({ color: 0xd94826 }));
  radioNeedle.position.set(-0.18, 0.37, 0.258);
  radio.add(radioNeedle);
  // Speaker grille rings
  const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 24), new THREE.MeshBasicMaterial({ color: 0xe8dcc2 }));
  grille.rotation.x = Math.PI / 2;
  grille.position.set(0.35, 0.31, 0.23);
  addEdges(grille, true);
  radio.add(grille);
  // Brass rotary tuning knobs
  [-0.36, -0.02].forEach((kx) => {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 18), new THREE.MeshBasicMaterial({ color: 0xc97a10 }));
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.14, 0.26);
    addEdges(knob, true);
    radio.add(knob);
  });
  // Telescopic antenna
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.85, 8), new THREE.MeshBasicMaterial({ color: 0x56524a }));
  ant.position.set(0.42, 0.96, -0.08);
  ant.rotation.z = -0.22;
  radio.add(ant);
  // Concentric acoustic ripple rings pulsing around the radio
  const waveRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const wr = new THREE.Mesh(
      new THREE.RingGeometry(0.66, 0.7, 42),
      new THREE.MeshBasicMaterial({ color: 0xc97a10, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }),
    );
    wr.rotation.x = -Math.PI / 2;
    wr.position.y = 0.015;
    radio.add(wr);
    waveRings.push(wr);
  }
  radioPlinth.add(radio);
  tagTarget(radioPlinth, {
    id: 'laugh-fm',
    slot: 'laugh-fm',
    label: '笑点电台',
    hint: '点击切台试听冷笑话',
    stopIdx: 0,
    standPos: { x: 0, z: 9.0 },
    lookAt: { x: 0, z: 5.2 },
  });

  // ==================== 2. LEFT WING: LLM-USAGE ====================
  const llmPlinth = createPlinth(
    EXHIBIT_POS['llm-usage'].x,
    EXHIBIT_POS['llm-usage'].z,
    1.55,
    1.1,
    0.96,
    Math.PI * 0.25,
    '#146340',
    'llm-usage',
    'CLI QUOTA MONITOR',
    false,
    'llm-usage',
  );
  const llmCtrl = createLlmTerminalController();
  liveTextures.push(llmCtrl);
  const llmGrp = new THREE.Group();
  llmGrp.position.set(0, 0.96, 0);
  // Monolith screen bezel
  addBox(llmGrp, 1.12, 0.76, 0.14, 0x202224, 0, 0.44, -0.14);
  const llmScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.66),
    new THREE.MeshBasicMaterial({ map: llmCtrl.texture }),
  );
  llmScreen.position.set(0, 0.44, -0.064);
  llmGrp.add(llmScreen);
  // 5 miniature translucent rising pigment bars in front
  const llmCols = [0x146340, 0x1d5bff, 0x2a7a68, 0xc97a10, 0x5f5b53];
  const llmHs = [0.32, 0.22, 0.14, 0.26, 0.10];
  const llmBars: THREE.Mesh[] = [];
  llmCols.forEach((col, i) => {
    const m = addBox(llmGrp, 0.12, 1, 0.12, col, -0.34 + i * 0.17, 0.1, 0.22, true);
    m.userData.baseH = llmHs[i];
    m.scale.y = llmHs[i];
    m.position.y = llmHs[i] / 2;
    llmBars.push(m);
  });
  llmPlinth.add(llmGrp);
  tagTarget(llmPlinth, {
    id: 'llm-usage',
    slot: 'llm-usage',
    label: 'llm-usage',
    hint: '点击切换 5 家模型额度',
    stopIdx: 1,
    standPos: { x: -7.1, z: -0.5 },
    lookAt: { x: -9.4, z: -2.5 },
  });

  // ==================== 3. LEFT WING: CC-NOTIFY ====================
  const notifyPlinth = createPlinth(
    EXHIBIT_POS['cc-notify'].x,
    EXHIBIT_POS['cc-notify'].z,
    1.35,
    1.05,
    0.96,
    Math.PI / 2,
    '#1f8a5b',
    'cc-notify',
    'PRESENCE GATE · BARK',
    false,
    'cc-notify',
  );
  const notifyGrp = new THREE.Group();
  notifyGrp.position.set(0, 0.96, 0);
  addBox(notifyGrp, 1.0, 0.28, 0.62, 0xf2efe8, 0, 0.14, 0);
  [-0.28, 0, 0.28].forEach((ox, i) => {
    addBox(notifyGrp, 0.14, 0.24, 0.2, i === 2 ? 0xd94826 : 0x1f8a5b, ox, 0.36, 0, true);
  });
  // Brass guard bar
  addBox(notifyGrp, 0.92, 0.035, 0.035, 0xc97a10, 0, 0.34, 0.22, true);
  const notifyDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x1f8a5b }),
  );
  notifyDot.position.set(0, 0.68, -0.05);
  notifyGrp.add(notifyDot);
  const notifyRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.018, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0x1f8a5b, transparent: true, opacity: 0.55 }),
  );
  notifyRing.position.set(0, 0.68, -0.05);
  notifyGrp.add(notifyRing);
  notifyPlinth.add(notifyGrp);
  tagTarget(notifyPlinth, {
    id: 'cc-notify',
    slot: 'cc-notify',
    label: 'cc-notify',
    hint: '点击拨动三道在场关卡',
    stopIdx: 2,
    standPos: { x: -8.3, z: 0.0 },
    lookAt: { x: -11.6, z: 0.0 },
  });

  // ==================== 4. LEFT WING: CLAUDE CERTIFICATIONS ====================
  const certPlinth = createPlinth(
    EXHIBIT_POS['claude-certifications'].x,
    EXHIBIT_POS['claude-certifications'].z,
    1.4,
    1.05,
    0.92,
    Math.PI * 0.75,
    '#c97a10',
    'Claude 认证答题卡',
    '151 QUESTIONS · MOCK',
    false,
    'claude-certifications',
  );
  const certGrp = new THREE.Group();
  certGrp.position.set(0, 0.92, 0);
  // Drafting lectern board with authentic scantron CanvasTexture
  const board = addBox(certGrp, 0.96, 0.06, 0.72, 0xf7efe0, 0, 0.28, 0);
  board.rotation.x = 0.48;
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.66),
    new THREE.MeshBasicMaterial({ map: createScantronTexture() }),
  );
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = 0.036;
  board.add(sheet);
  // Hovering hexagonal 2B pencil
  const pencil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.56, 6),
    new THREE.MeshBasicMaterial({ color: 0xe3b12d }),
  );
  pencil.position.set(0.28, 0.56, 0.14);
  pencil.rotation.z = 0.72;
  pencil.rotation.x = 0.28;
  addEdges(pencil, true);
  certGrp.add(pencil);
  certPlinth.add(certGrp);
  tagTarget(certPlinth, {
    id: 'claude-certifications',
    slot: 'claude-certifications',
    label: 'Claude 认证答题卡',
    hint: '点击红笔批改模拟题',
    stopIdx: 3,
    standPos: { x: -7.1, z: 0.5 },
    lookAt: { x: -9.4, z: 2.5 },
  });

  // ==================== 5. RIGHT WING: CHROME-RSS ====================
  const rssPlinth = createPlinth(
    EXHIBIT_POS['chrome-rss'].x,
    EXHIBIT_POS['chrome-rss'].z,
    1.55,
    1.1,
    0.96,
    -Math.PI * 0.25,
    '#1d5bff',
    'chrome-rss',
    'MV3 3-PANE READER',
    false,
    'chrome-rss',
  );
  const rssGrp = new THREE.Group();
  rssGrp.position.set(0, 0.96, 0);
  const leftLeaf = addBox(rssGrp, 0.36, 0.7, 0.05, 0xfaf8f3, -0.52, 0.36, 0.08);
  leftLeaf.rotation.y = 0.36;
  addBox(rssGrp, 0.76, 0.76, 0.06, 0xffffff, 0, 0.39, 0);
  const rssFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.48),
    new THREE.MeshBasicMaterial({ map: createRssScreenTexture() }),
  );
  rssFace.position.set(0, 0.41, 0.036);
  rssGrp.add(rssFace);
  const rightLeaf = addBox(rssGrp, 0.36, 0.7, 0.05, 0xf2efe8, 0.52, 0.36, 0.08);
  rightLeaf.rotation.y = -0.36;
  rssPlinth.add(rssGrp);
  tagTarget(rssPlinth, {
    id: 'chrome-rss',
    slot: 'chrome-rss',
    label: 'chrome-rss',
    hint: '点击切换原文 / AI 摘要 / 双语',
    stopIdx: 4,
    standPos: { x: 7.1, z: -0.5 },
    lookAt: { x: 9.4, z: -2.5 },
  });

  // ==================== 6. RIGHT WING: SIFT ====================
  const siftPlinth = createPlinth(
    EXHIBIT_POS['chrome-side-tabs'].x,
    EXHIBIT_POS['chrome-side-tabs'].z,
    1.45,
    1.05,
    0.96,
    -Math.PI / 2,
    '#1d5bff',
    'Sift 标签管家',
    'AI TAB TRIAGE · CHROME',
    false,
    'chrome-side-tabs',
  );
  const siftGrp = new THREE.Group();
  siftGrp.position.set(0, 0.96, 0);
  const siftCards: THREE.Mesh[] = [];
  const siftSpecs = [
    { title: 'Astro 5 Content Docs', tag: '保留', tone: '#146340', y: 0.24, z: -0.22 },
    { title: 'PR #128 Diff Review', tag: '保留', tone: '#1f8a5b', y: 0.42, z: -0.08 },
    { title: 'Figma · 680 MB 吃内存', tag: '释放内存', tone: '#d94826', y: 0.60, z: 0.06 },
    { title: '10分钟看完冷门悬疑片', tag: '摸鱼', tone: '#c97a10', y: 0.78, z: 0.20 },
  ];
  siftSpecs.forEach((spec, i) => {
    const tex = createSiftCardTexture(spec.title, spec.tag, spec.tone);
    const card = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.4, 0.032),
      [
        new THREE.MeshBasicMaterial({ color: 0xebe7de }),
        new THREE.MeshBasicMaterial({ color: 0xebe7de }),
        new THREE.MeshBasicMaterial({ color: 0xebe7de }),
        new THREE.MeshBasicMaterial({ color: 0xebe7de }),
        new THREE.MeshBasicMaterial({ map: tex }),
        new THREE.MeshBasicMaterial({ color: 0xfaf8f3 }),
      ],
    );
    card.position.set((i - 1.5) * 0.04, spec.y, spec.z);
    card.userData.baseY = spec.y;
    addEdges(card, true);
    siftGrp.add(card);
    siftCards.push(card);
  });
  siftPlinth.add(siftGrp);
  tagTarget(siftPlinth, {
    id: 'chrome-side-tabs',
    slot: 'chrome-side-tabs',
    label: 'Sift 标签管家',
    hint: '点击体验一键 AI 分类',
    stopIdx: 5,
    standPos: { x: 8.3, z: 0.0 },
    lookAt: { x: 11.6, z: 0.0 },
  });

  // ==================== 7. RIGHT WING: STEEL DAWN ====================
  const tankPlinth = createPlinth(
    EXHIBIT_POS['steel-dawn'].x,
    EXHIBIT_POS['steel-dawn'].z,
    1.35,
    1.05,
    0.92,
    -Math.PI * 0.75,
    '#d94826',
    '钢铁黎明',
    'STEEL DAWN · MINI LCD',
    false,
    'steel-dawn',
  );
  const tankCtrl = createTankLcdController();
  liveTextures.push(tankCtrl);
  const tankGrp = new THREE.Group();
  tankGrp.position.set(0, 0.92, 0);
  const consoleBody = addBox(tankGrp, 0.78, 0.94, 0.28, 0xc3ccb7, 0, 0.5, 0);
  consoleBody.rotation.x = -0.2;
  const lcdScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.44),
    new THREE.MeshBasicMaterial({ map: tankCtrl.texture }),
  );
  lcdScreen.position.set(0, 0.16, 0.148);
  consoleBody.add(lcdScreen);
  // Tactile D-pad & crimson fire button
  addBox(consoleBody, 0.2, 0.06, 0.06, 0x22201c, -0.18, -0.22, 0.15, true);
  addBox(consoleBody, 0.06, 0.2, 0.06, 0x22201c, -0.18, -0.22, 0.15, true);
  const fireBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.07, 18), new THREE.MeshBasicMaterial({ color: 0xd94826 }));
  fireBtn.rotation.x = Math.PI / 2;
  fireBtn.position.set(0.2, -0.2, 0.15);
  addEdges(fireBtn, true);
  consoleBody.add(fireBtn);
  tankPlinth.add(tankGrp);
  tagTarget(tankPlinth, {
    id: 'steel-dawn',
    slot: 'steel-dawn',
    label: '钢铁黎明',
    hint: '点击打开迷你坦克机开炮',
    stopIdx: 6,
    standPos: { x: 7.1, z: 0.5 },
    lookAt: { x: 9.4, z: 2.5 },
  });

  // ==================== 8. ARCHIVE COLONNADE STELES (2016–2026) ====================
  STELE_COORDS.forEach((coord, i) => {
    const summary = archiveYears[i];
    if (!summary) return;
    const h = 2.05 + Math.min(summary.count, 25) * 0.048;
    const stele = new THREE.Group();
    stele.position.set(coord.x, 0, coord.z);

    // Stepped stone plinth + vertical archive monolith
    addBox(stele, 1.05, 0.18, 1.05, 0xe6e0d4, 0, 0.09, 0, true);
    addBox(stele, 0.86, h, 0.86, 0xfaf8f3, 0, 0.18 + h / 2, 0);
    // Subtle dark cap
    addBox(stele, 0.96, 0.12, 0.96, 0x2a2825, 0, 0.24 + h, 0, true);
    addShadow(coord.x, coord.z, 2.0, 2.0);

    const accent = i === 5 ? '#d94826' : i % 2 === 0 ? '#181715' : '#1d5bff';
    const tex = createPlaqueTexture(
      summary.year,
      `${summary.count} 篇归档笔记`,
      accent,
      summary.posts.slice(0, 2).map((p) => p.title),
      { w: 512, h: 330 },
    );
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.50),
      new THREE.MeshBasicMaterial({ map: tex }),
    );
    face.position.set(coord.side === 'left' ? 0.44 : -0.44, 1.56, 0);
    face.rotation.y = coord.side === 'left' ? Math.PI / 2 : -Math.PI / 2;
    stele.add(face);

    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accent),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.84, 24), ringMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.018;
    stele.add(halo);
    hoverRings.set(`stele-${summary.year}`, ringMat);

    scene.add(stele);
    tagTarget(stele, {
      id: `stele-${summary.year}`,
      slot: 'archive',
      year: summary.year,
      label: `${summary.year} 年归档碑`,
      hint: `${summary.count} 篇真实文章 · 点击翻阅`,
      stopIdx: i < 3 ? 7 : 8,
      standPos: { x: 0, z: coord.z },
      lookAt: { x: coord.x, z: coord.z },
    });
  });

  // ==================== 9. SECRET LAB DESK & BRASS ORIGAMI BOX ====================
  const labDesk = new THREE.Group();
  labDesk.position.set(EXHIBIT_POS['lab-desk'].x, 0, EXHIBIT_POS['lab-desk'].z);
  addBox(labDesk, 2.8, 0.14, 1.15, 0xe8dfd0, 0, 0.86, 0);
  // Four slender architect table legs
  [[-1.2, -0.44], [1.2, -0.44], [-1.2, 0.44], [1.2, 0.44]].forEach(([lx, lz]) => {
    addBox(labDesk, 0.1, 0.8, 0.1, 0x35322d, lx, 0.4, lz, true);
  });
  addShadow(EXHIBIT_POS['lab-desk'].x, EXHIBIT_POS['lab-desk'].z, 4.4, 2.6);

  // Brass Origami Slip Box centerpiece
  const boxGrp = new THREE.Group();
  boxGrp.position.set(0, 0.93, 0);
  addBox(boxGrp, 0.68, 0.36, 0.5, 0xc97a10, 0, 0.18, 0);
  addBox(boxGrp, 0.72, 0.08, 0.54, 0xf7efe0, 0, 0.38, 0, true);
  const boxLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.24),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('抽一张纸笺', 'ORIGAMI SLIP', '#d94826', [], { w: 320, h: 138, bg: '#fcfbf8' }),
    }),
  );
  boxLabel.position.set(0, 0.18, 0.26);
  boxGrp.add(boxLabel);

  // Floating folded hint plane hovering lightly above the brass box
  const miniDart = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.36, 4),
    new THREE.MeshBasicMaterial({ color: 0xfbf4e4 }),
  );
  miniDart.rotation.x = -Math.PI / 2.6;
  miniDart.position.set(0, 0.68, 0);
  addEdges(miniDart, true);
  boxGrp.add(miniDart);
  labDesk.add(boxGrp);

  const boxHaloMat = new THREE.MeshBasicMaterial({ color: 0xd94826, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
  const boxHalo = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.62, 32), boxHaloMat);
  boxHalo.rotation.x = -Math.PI / 2;
  boxHalo.position.y = 0.94;
  labDesk.add(boxHalo);
  hoverRings.set('origami-box', boxHaloMat);

  tagTarget(boxGrp, {
    id: 'origami-box',
    slot: 'slip',
    isOrigamiBox: true,
    label: '随机纸条抽签盒',
    hint: '点击放飞 3D 折纸 · 拆开冷笑话或旧笔记',
    stopIdx: 9,
    standPos: { x: 0, z: -19.2 },
    lookAt: { x: 0, z: -21.8 },
    originY: 1.55,
  });

  // Flanking 3 lab miniature artifacts
  const labSideLeft = addBox(labDesk, 0.42, 0.26, 0.32, 0x1d5bff, -0.95, 1.06, -0.05, true);
  const labSideRight = addBox(labDesk, 0.42, 0.26, 0.32, 0x146340, 0.95, 1.06, -0.05, true);
  const labTarget: InteractiveTarget = {
    id: 'secret-lab',
    slot: 'lab',
    label: '小实验工作台',
    hint: '点击浏览 3 个独立小实验',
    stopIdx: 9,
    standPos: { x: 0, z: -19.2 },
    lookAt: { x: 0, z: -21.8 },
  };
  tagTarget(labSideLeft, labTarget);
  tagTarget(labSideRight, labTarget);

  const labPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 0.42),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('小实验工坊', '3 LABS + ORIGAMI DRAW', '#181715', [], { w: 420, h: 168 }),
    }),
  );
  labPlaque.position.set(0, 0.56, 0.59);
  labDesk.add(labPlaque);
  scene.add(labDesk);

  // Morphing 3D Origami Plane Ritual
  const origami = createOrigamiPlane(scene);
  let activeHoverId: string | null = null;

  return {
    interactables,
    origamiOrigin: new THREE.Vector3(EXHIBIT_POS['lab-desk'].x, 1.62, EXHIBIT_POS['lab-desk'].z),
    setHovered(targetId) {
      activeHoverId = targetId;
    },
    update(t, dt, idleOn) {
      origami.update(dt);

      hoverRings.forEach((mat, id) => {
        const want = id === activeHoverId ? 0.65 : id === 'origami-box' ? 0.16 : 0.0;
        mat.opacity += (want - mat.opacity) * Math.min(1, dt * 8);
      });

      if (!idleOn) return;

      // Live canvas screens (llm-usage terminal & steel-dawn mini pixel tank)
      for (const lt of liveTextures) {
        lt.update(t, dt);
      }

      // Laugh FM needle sweep & acoustic ripples
      radioNeedle.position.x = -0.18 + Math.sin(t * 1.4) * 0.24;
      waveRings.forEach((wr, i) => {
        const phase = (t * 0.55 + i * 0.5) % 1;
        wr.scale.setScalar(0.85 + phase * 0.8);
        (wr.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - phase) * 0.32);
      });

      // llm-usage miniature bars
      llmBars.forEach((b, i) => {
        const h = (b.userData.baseH as number) * (0.86 + 0.2 * Math.sin(t * 1.7 + i * 1.1));
        b.scale.y = h;
        b.position.y = h / 2;
      });

      // cc-notify halo pulse
      const pulse = 1 + Math.sin(t * 2.8) * 0.16;
      notifyRing.scale.setScalar(pulse);

      // Claude Cert hovering pencil
      pencil.position.y = 0.56 + Math.sin(t * 2.1) * 0.04;

      // Sift layered cards floating
      siftCards.forEach((c, i) => {
        c.position.y = (c.userData.baseY as number) + Math.sin(t * 1.6 + i * 0.9) * 0.032;
      });

      // Secret lab floating dart hint
      miniDart.position.y = 0.68 + Math.sin(t * 2.2) * 0.06;
      miniDart.rotation.y = t * 0.7;
    },
    origami,
  };
}
