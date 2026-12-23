import * as THREE from 'three';
import {
  StaticBatcher,
  block,
  contactTexture,
  enamel,
  place,
  print,
  solid,
} from './materials';
import type { SoundKind } from './sound';
import {
  createCertSheetController,
  createQuotaDisplayController,
  createRssFolioController,
  createTankLcdController,
  folio,
  paper,
  radioFace,
  randomSequence,
} from './textures';

function walnutGrain() {
  const rand = randomSequence(204);
  return paper(512, 256, c => {
    c.fillStyle = '#754529';
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 820; i++) {
      const y = rand() * 256;
      c.strokeStyle = rand() > .5 ? '#2e190f39' : '#ffc58523';
      c.lineWidth = .2 + rand();
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(170, y + rand() * 9, 325, y - 4, 512, y + rand() * 3);
      c.stroke();
    }
  });
}

function foldedNote(parent: THREE.Object3D) {
  const material = enamel(0xffecd0, 9);
  material.side = THREE.DoubleSide;
  const slip = place(parent, new THREE.Group(), 0, .78, 0);
  const folds = [-1, 1].map(side => {
    const half = place(slip, new THREE.Group());
    const page = solid(half, new THREE.PlaneGeometry(.48, .66), material, side * .24);
    if (side > 0) {
      solid(page, new THREE.CircleGeometry(.06, 24), enamel(0xaf3821), .092, .16, .003);
      const b = new StaticBatcher();
      const inkLine = enamel(0x73533a);
      for (let j = 0; j < 4; j++) b.addBox(inkLine, .25, .007, .004, 0, -.025 - j * .041, .004);
      b.flush(page);
    }
    return half;
  });
  const crease = block(slip, enamel(0xd8b98a), .008, .66, .004, 0, 0, .003);
  return {
    slip,
    open(fraction: number) {
      folds.forEach((half, i) => { half.rotation.y = (i ? -1 : 1) * (1 - fraction) * 1.14; });
      crease.visible = fraction > .55;
    },
  };
}

export function buildMuseumSculptures(pedestals: Array<THREE.Group | null>) {
  const chalk = enamel(0xe9ddc0, 35);
  const ink = enamel(0x242523, 24, 0x272521);
  const brass = enamel(0xb98947, 54, 0xffe3bf);
  const aluminum = enamel(0xb7b3a8, 75, 0xfff4de);
  const oxide = enamel(0xb7371e, 38);
  const walnut = enamel(0xffffff, 17);
  walnut.map = walnutGrain();
  const shadowMat = new THREE.MeshBasicMaterial({ map: contactTexture(), transparent: true, depthWrite: false });

  const turnState: Array<{ cur: number; target: number; grp: THREE.Group }> = [];
  const pieces = pedestals.map((base, index) => {
    if (!base) return null;
    const object = place(base, new THREE.Group());
    object.userData.index = index;
    const sb = new StaticBatcher();
    sb.addDecal(shadowMat, 2.02, index === 0 ? .91 : 1.24, .025, .003, 0);
    sb.flush(object);
    turnState[index] = { cur: 0, target: 0, grp: object };
    return object;
  });

  // Compact knurled knob (batcher-free so dials/buttons stay individually interactive)
  function dial(parent: THREE.Group, x: number, y: number, z: number, r: number, face = chalk) {
    const axis = place(parent, new THREE.Group(), x, y, z);
    axis.rotation.x = Math.PI / 2;
    const b = new StaticBatcher();
    b.addCylinder(ink, r * 1.09, .019, 0, .01, 0);
    b.addCylinder(brass, r, .075, 0, .048, 0);
    b.addCylinder(face, r * .88, .013, 0, .091, 0);
    b.addBox(ink, .008, .005, r * .41, 0, .099, -r * .58);
    b.flush(axis);
    return axis;
  }

  // ==================== 0. 笑点电台 (Radio + 3 expanding 3D acoustic wave rings) ====================
  const radio = pieces[0]!;
  const radioBody = place(radio, new THREE.Group());
  {
    const b = new StaticBatcher();
    for (const side of [-1, 1]) {
      b.addBox(ink, .22, .067, .32, side * .57, .036, 0, .02, 1);
      b.addCylinder(brass, .023, .26, side * .44, 1.026, -.038);
    }
    b.addBox(walnut, 1.75, .88, .52, 0, .5, 0, .091, 2);
    b.addBox(brass, 1.634, .743, .044, 0, .5, .26, .02, 1);
    b.addBox(ink, 1.601, .717, .022, 0, .5, .282, .01, 1);
    b.addBox(walnut, .93, .072, .073, 0, 1.164, -.038, .032, 1);
    const antM = new THREE.Matrix4()
      .makeRotationZ(-.45)
      .setPosition(.673, .934, -.131);
    b.addCylinder(brass, .033, .088, 0, .037, 0, .033, undefined, antM);
    b.addCylinder(aluminum, .009, .61, 0, .378, 0, .014, undefined, antM);
    b.addCylinder(brass, .017, .032, 0, .694, 0, .017, undefined, antM);
    b.flush(radioBody);
  }
  print(radioBody, radioFace(), 1.58, .693, 0, .5, .295);
  const needle = block(radioBody, oxide, .012, .167, .006, .27, .59, .3);
  dial(radioBody, .189, .306, .298, .087);
  const tuner = dial(radioBody, .478, .306, .298, .109);

  // 3 concentric expanding 3D acoustic wave rings from speaker grille
  const radioWaves = [0, 1, 2].map(() => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xd9a053,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = solid(radioBody, new THREE.TorusGeometry(.28, .011, 6, 36), mat, -.35, .5, .32);
    return { ring, mat, age: 99 };
  });
  let waveSlot = 0;

  // ==================== 1. llm-usage (CRT + luminous emerald scan-bar) ====================
  const meter = pieces[1]!;
  {
    const b = new StaticBatcher();
    b.addBox(ink, 1.23, .118, .53, 0, .06, -.04, .048, 1);
    b.addBox(aluminum, 1.51, .93, .61, 0, .56, 0, .125, 2);
    b.addBox(ink, 1.4, .802, .134, 0, .584, .29, .06, 1);
    for (let i = 0; i < 14; i++) b.addBox(ink, .013, .0015, .257, -.43 + .066 * i, 1.026, -.002);
    b.flush(meter);
  }
  const quotaCtrl = createQuotaDisplayController();
  const display = print(meter, quotaCtrl.texture, 1.25, .65, 0, .6, .359);
  display.material.emissiveMap = quotaCtrl.texture;
  display.material.emissive.setHex(0x526f53);
  const sweep = block(meter, enamel(0xc8ffac), .019, .026, .009, .51, .86, .366);
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0xaef5b8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const scanBar = solid(meter, new THREE.PlaneGeometry(1.24, .055), scanMat, 0, .9, .368);
  let scanAge = 99;

  // ==================== 2. chrome-rss (Dramatic triptych brass wings) ====================
  const press = pieces[2]!;
  {
    const b = new StaticBatcher();
    b.addBox(walnut, 1.32, .115, .63, 0, .061, -.04, .045, 1);
    for (const sign of [-1, 1]) b.addCylinder(brass, .03, .82, sign * .32, .514, -.144);
    b.addBox(ink, .707, 1.011, .084, 0, .693, 0, .04, 1);
    b.flush(press);
  }
  const rssWings: Array<{ wing: THREE.Group; sign: number }> = [];
  for (const sign of [-1, 1]) {
    const wing = place(press, new THREE.Group(), sign * .525, .683, .069);
    wing.rotation.y = -sign * .63;
    const wb = new StaticBatcher();
    wb.addBox(brass, .426, .965, .036, 0, 0, 0, .014, 1);
    wb.addBox(chalk, .404, .934, .016, 0, 0, .021);
    for (let i = 0; i < 9; i++) {
      wb.addBox(i === 1 ? oxide : ink, .264 - .026 * (i % 3), i % 3 ? .008 : .023, .006,
        -.016, .36 - i * .083, .032);
    }
    wb.flush(wing);
    rssWings.push({ wing, sign });
  }
  const rssCtrl = createRssFolioController();
  print(press, rssCtrl.texture, .646, .895, 0, .697, .043);

  // ==================== 3. Sift (Floating staggered folio fan arc) ====================
  const files = pieces[3]!;
  {
    const b = new StaticBatcher();
    b.addBox(walnut, 1.31, .211, .672, 0, .113, -.016, .044, 1);
    b.addBox(brass, 1.23, .025, .6, 0, .226, -.016, .011, 1);
    b.flush(files);
  }
  const tabs = [1, 2, 3].map((n, i) => {
    const leaf = place(files, new THREE.Group(), (i - 1) * .3, .195, (i - 1) * .16);
    leaf.rotation.z = (1 - i) * .253;
    block(leaf, chalk, .737, .993, .029, 0, .476, 0, .012, 1);
    print(leaf, folio(n), .713, .962, 0, .477, .016);
    return leaf;
  });

  // ==================== 4. cc-notify (Bronze desk gong + 2 golden chime rings) ====================
  const gong = pieces[4]!;
  {
    const b = new StaticBatcher();
    b.addCylinder(walnut, .533, .13, 0, .071, 0, .58);
    b.addCylinder(brass, .481, .028, 0, .147, 0);
    b.add(new THREE.TorusGeometry(.622, .026, 10, 56), brass, new THREE.Matrix4().makeTranslation(0, .774, 0));
    b.flush(gong);
  }
  const bell = place(gong, new THREE.Group(), 0, 1.304, 0);
  const profile = [[.038, .04],[.09, .01],[.11,-.025],[.175,-.072],[.23,-.17],[.304,-.36],
    [.385,-.43],[.391,-.465],[.34,-.461],[.283,-.39],[.17,-.16],[.08,-.11],[0,-.1]];
  const shell = solid(bell, new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 40), brass, 0, -.148);
  shell.material.side = THREE.DoubleSide;
  {
    const b = new StaticBatcher();
    b.addCylinder(ink, .018, .23, 0, -.049, 0);
    b.addCylinder(ink, .008, .29, 0, -.603, 0);
    b.add(new THREE.SphereGeometry(.06, 14, 10), oxide, new THREE.Matrix4().makeTranslation(0, -.788, 0));
    b.flush(bell);
  }
  const chimeRings = [0, 1].map(() => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffce78,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = solid(gong, new THREE.TorusGeometry(.42, .015, 6, 40), mat, 0, .72, 0);
    ring.rotation.x = Math.PI / 2;
    return { ring, mat, age: 99 };
  });
  let chimeSlot = 0;

  // ==================== 5. Claude 认证答题卡 (2B Pencil writing arc animation) ====================
  const desk = pieces[5]!;
  block(desk, walnut, .967, .11, .695, 0, .059, 0, .044, 1);
  const board = place(desk, new THREE.Group(), 0, .624);
  board.rotation.x = -.465;
  {
    const b = new StaticBatcher();
    b.addBox(walnut, .86, 1.15, .068, 0, 0, 0, .027, 1);
    b.addBox(chalk, .764, 1.005, .039, 0, 0, .044, .006, 1);
    b.addBox(brass, .34, .074, .108, 0, .482, .052, .019, 1);
    b.flush(board);
  }
  const certCtrl = createCertSheetController();
  print(board, certCtrl.texture, .75, 1, 0, 0, .065);
  const pencil = place(board, new THREE.Group(), .353, -.1, .099);
  pencil.rotation.z = -.21;
  {
    const b = new StaticBatcher();
    b.add(new THREE.CylinderGeometry(.025, .025, .812, 6), oxide);
    b.addCylinder(brass, .027, .063, 0, .394, 0);
    b.addCylinder(chalk, .025, .086, 0, -.447, 0, .005);
    b.addCylinder(ink, .006, .029, 0, -.499, 0, .001);
    b.flush(pencil);
  }

  // ==================== 6. 钢铁黎明 (Arcade recoil + sparks + depressed red buttons) ====================
  const consoleBody = pieces[6]!;
  {
    const b = new StaticBatcher();
    for (const side of [-1, 1]) b.addCylinder(brass, .028, .41, side * .35, .21, -.06);
    b.addBox(ink, .964, .086, .422, 0, .045, -.06, .037, 1);
    b.flush(consoleBody);
  }
  const pad = place(consoleBody, new THREE.Group(), 0, .621);
  pad.rotation.x = -.224;
  {
    const b = new StaticBatcher();
    b.addBox(ink, 1.757, .826, .256, 0, 0, -.026, .123, 2);
    b.addBox(chalk, 1.743, .814, .206, 0, .006, .044, .1, 2);
    b.addBox(ink, .866, .642, .06, 0, .035, .158, .029, 1);
    b.addBox(ink, .264, .096, .07, -.596, .033, .172, .022, 1);
    b.addBox(ink, .264, .096, .07, -.596, .033, .174, .022, 1, new THREE.Euler(0, 0, Math.PI / 2));
    b.flush(pad);
  }
  const game = createTankLcdController();
  print(pad, game.texture, .763, .534, 0, .035, .19);
  const fireBtnA = dial(pad, .537, -.023, .143, .074, oxide);
  const fireBtnB = dial(pad, .701, .08, .143, .074, oxide);

  // ==================== 9. 折纸工房 (Spiraling paper unfold flight) ====================
  const lab = pieces[9]!;
  {
    const b = new StaticBatcher();
    b.addCylinder(walnut, .6, .186, 0, .1, 0, .523);
    b.addCylinder(brass, .595, .032, 0, .208, 0);
    b.addCylinder(ink, .53, .021, 0, .232, 0);
    b.flush(lab);
  }
  const note = foldedNote(lab);
  const start = new THREE.Vector3();
  const end = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  let flight = 0;

  // Kinetic animation states (zero text popups)
  let radioManual = false;
  let radioFreqIdx = 0;
  let radioTargetX = .27;
  let radioTargetRot = 0;
  let radioBounce = 0;
  let rssWide = false;
  let siftSorted = false;
  let bellAngle = 0;
  let bellVel = 0;
  let pencilArc = 0;
  let btnPress = 0;
  let padRecoil = 0;

  return {
    pieces: pieces.filter((o): o is THREE.Group => o !== null),
    fly() { flight = .001; },
    get flying() { return flight > 0; },
    turnBy(index: number, deltaRad: number) {
      const st = turnState[index];
      if (!st) return;
      st.target = THREE.MathUtils.clamp(st.target + deltaRad, -0.95, 0.95);
    },
    resetTurn(index: number) {
      const st = turnState[index];
      if (st) st.target = 0;
    },
    get isAnimating() {
      return (
        flight > 0 ||
        radioBounce > 0 ||
        scanAge < 1.2 ||
        pencilArc > 0 ||
        btnPress > 0 ||
        padRecoil > 0 ||
        Math.abs(bellVel) > 0.03 ||
        radioWaves.some(w => w.age < 1.4) ||
        chimeRings.some(c => c.age < 1.4) ||
        turnState.some(st => st && Math.abs(st.target - st.cur) > 0.002)
      );
    },
    interact(index: number): SoundKind | null {
      if (index === 0) {
        radioManual = true;
        const freqs = [91.4, 94.2, 96.8, 99.6, 102.4, 105.8, 107.6];
        radioFreqIdx = (radioFreqIdx + 1) % freqs.length;
        const norm = (freqs[radioFreqIdx] - 88) / 20;
        radioTargetX = .04 + norm * .64;
        radioTargetRot = (norm - .5) * -2.6;
        radioBounce = 1;
        // Fire 3 staggered acoustic wave rings
        const w = radioWaves[waveSlot];
        w.age = 0;
        waveSlot = (waveSlot + 1) % radioWaves.length;
        return 'radio';
      }
      if (index === 1) {
        quotaCtrl.cycle();
        scanAge = 0;
        return 'tick';
      }
      if (index === 2) {
        rssWide = !rssWide;
        rssCtrl.cycle();
        return 'paper';
      }
      if (index === 3) {
        siftSorted = !siftSorted;
        return 'paper';
      }
      if (index === 4) {
        bellVel += 5.8;
        const ch = chimeRings[chimeSlot];
        ch.age = 0;
        chimeSlot = (chimeSlot + 1) % chimeRings.length;
        return 'gong';
      }
      if (index === 5) {
        pencilArc = 1;
        certCtrl.markNext();
        return 'pencil';
      }
      if (index === 6) {
        btnPress = 1;
        padRecoil = 1;
        game.fireManual();
        return 'arcade';
      }
      if (index === 9) {
        if (flight === 0) flight = .001;
        return 'paper';
      }
      return null;
    },
    update(t: number, dt: number, current: number, camera: THREE.PerspectiveCamera) {
      const k = 1 - Math.exp(-10 * dt);

      // Smooth turntable spring rotation on every exhibit
      for (const st of turnState) {
        if (!st) continue;
        st.cur = THREE.MathUtils.lerp(st.cur, st.target, k);
        st.grp.rotation.y = st.cur;
      }

      // Radio dial, bounce & expanding 3D acoustic waves
      if (radioManual) {
        needle.position.x = THREE.MathUtils.lerp(needle.position.x, radioTargetX, k);
        tuner.rotation.y = THREE.MathUtils.lerp(tuner.rotation.y, radioTargetRot, k);
      } else {
        needle.position.x = .341 + .248 * Math.sin(t * .45);
        tuner.rotation.y = -.92 * Math.sin(t * .45);
      }
      if (radioBounce > 0) radioBounce = Math.max(0, radioBounce - dt * 5);
      radioBody.position.y = Math.sin(radioBounce * Math.PI) * .026;
      for (const w of radioWaves) {
        if (w.age < 1.4) {
          w.age += dt;
          const p = Math.min(1, w.age / 1.4);
          w.ring.scale.setScalar(0.85 + p * 2.5);
          w.ring.position.z = .32 + p * .68;
          w.mat.opacity = Math.sin(p * Math.PI) * .58;
        } else {
          w.mat.opacity = 0;
        }
      }

      // llm-usage glowing emerald CRT scan bar
      sweep.visible = t % 1.4 < .86;
      if (scanAge < 1.1) {
        scanAge += dt;
        const p = Math.min(1, scanAge / 1.1);
        scanBar.position.y = .9 - p * .62;
        scanMat.opacity = Math.sin(p * Math.PI) * .55;
      } else {
        scanMat.opacity = 0;
      }

      // chrome-rss dramatic triptych wing opening
      rssWings.forEach(({ wing, sign }) => {
        const target = -sign * (rssWide ? .08 : .63);
        wing.rotation.y = THREE.MathUtils.lerp(wing.rotation.y, target, k);
      });

      // Sift staggered floating gallery arc
      tabs.forEach((leaf, i) => {
        const floatWave = siftSorted ? Math.sin(t * 2.0 + i * 1.4) * .035 : 0;
        const targetRotZ = siftSorted ? (1 - i) * .06 : (1 - i) * .253;
        const targetX = siftSorted ? (i - 1) * .52 : (i - 1) * .3;
        const targetY = siftSorted ? .34 + (i === 1 ? .14 : 0) + floatWave : .195;
        const targetZ = siftSorted ? (i === 1 ? .16 : -.06) : (i - 1) * .16;
        leaf.rotation.z = THREE.MathUtils.lerp(leaf.rotation.z, targetRotZ, k);
        leaf.position.x = THREE.MathUtils.lerp(leaf.position.x, targetX, k);
        leaf.position.y = THREE.MathUtils.lerp(leaf.position.y, targetY, k);
        leaf.position.z = THREE.MathUtils.lerp(leaf.position.z, targetZ, k);
        leaf.rotation.x = -.086 + .083 * Math.sin(t + i * 2);
      });

      // cc-notify damped bronze gong & expanding golden chime rings
      const spring = -18 * bellAngle - 2.4 * bellVel;
      bellVel += spring * dt;
      bellAngle += bellVel * dt;
      bell.rotation.z = .08 * Math.sin(t * 1.55) + bellAngle;
      for (const ch of chimeRings) {
        if (ch.age < 1.35) {
          ch.age += dt;
          const p = Math.min(1, ch.age / 1.35);
          ch.ring.scale.setScalar(1 + p * 2.4);
          ch.mat.opacity = Math.sin(p * Math.PI) * .62;
        } else {
          ch.mat.opacity = 0;
        }
      }

      // Claude Cert 2B pencil smooth writing arc
      if (pencilArc > 0) pencilArc = Math.max(0, pencilArc - dt * 1.9);
      const pa = 1 - pencilArc;
      if (pencilArc > 0) {
        const dip = Math.sin(pa * Math.PI);
        pencil.position.set(
          .353 - dip * .32,
          -.1 + Math.sin(pa * Math.PI * 2) * .14,
          .099 + dip * .09 - Math.pow(dip, 2) * .11,
        );
        pencil.rotation.z = -.21 + dip * .55;
      } else {
        pencil.position.set(.353, -.1, .099);
        pencil.rotation.z = -.21;
      }

      // Steel Dawn button depress, recoil & live LCD simulation
      if (btnPress > 0) btnPress = Math.max(0, btnPress - dt * 6);
      const pressDepth = Math.sin(btnPress * Math.PI) * .034;
      fireBtnA.position.z = .143 - pressDepth;
      fireBtnB.position.z = .143 - pressDepth;
      if (padRecoil > 0) padRecoil = Math.max(0, padRecoil - dt * 7);
      pad.position.z = -Math.sin(padRecoil * Math.PI) * .045;
      pad.rotation.x = -.224 + Math.sin(padRecoil * Math.PI) * .055;
      if (current === 6 || padRecoil > 0) game.update(t, dt);

      const { slip } = note;
      slip.position.set(0, .837 + .055 * Math.sin(t * .88), 0);
      slip.rotation.set(-.13, .43 * Math.sin(t * .67), .1);
      if (flight === 0) {
        note.open(.28);
        return false;
      }
      flight = Math.min(1, flight + dt / 1.52);
      const f = flight * flight * (3 - 2 * flight);
      start.copy(slip.position);
      camera.getWorldDirection(end).multiplyScalar(camera.aspect < .7 ? 1.94 : 1.34).add(camera.position);
      lab.worldToLocal(end);
      slip.position.lerpVectors(start, end, f);
      slip.position.y += .48 * Math.sin(f * Math.PI);
      slip.position.x += .32 * Math.sin(f * Math.PI * 2);
      lab.getWorldQuaternion(rotation).invert().multiply(camera.quaternion);
      slip.quaternion.slerp(rotation, f);
      slip.rotateZ(Math.sin(f * Math.PI) * -.42);
      note.open(.28 + f * .72);
      if (flight === 1) {
        flight = 0;
        return true;
      }
      return false;
    },
  };
}
