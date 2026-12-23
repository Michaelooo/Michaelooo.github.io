import * as THREE from 'three';
import { block, contact, contactTexture, enamel, place, print, solid, turned } from './materials';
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
      solid(page, new THREE.CircleGeometry(.06, 32), enamel(0xaf3821), .092, .16, .003);
      for (let j = 0; j < 4; j++) block(page, enamel(0x73533a), .25, .007, .004, 0, -.025 - j * .041, .004);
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
  const shadow = contactTexture();
  const pieces = pedestals.map((base, index) => {
    if (!base) return null;
    const object = place(base, new THREE.Group());
    object.userData.index = index;
    contact(base, shadow, 2.02, index === 0 ? .91 : 1.24, .025, .003, 0);
    return object;
  });

  // A knurled knob has a dark gasket, a turned metal shell and an inset face.
  function dial(parent: THREE.Group, x: number, y: number, z: number, r: number, face = chalk) {
    const axis = place(parent, new THREE.Group(), x, y, z);
    axis.rotation.x = Math.PI / 2;
    turned(axis, ink, r * 1.09, .019, 0, .01, 0);
    turned(axis, brass, r, .075, 0, .048, 0);
    turned(axis, face, r * .88, .013, 0, .091, 0);
    block(axis, ink, .008, .005, r * .41, 0, .099, -r * .58);
    return axis;
  }

  const radio = pieces[0]!;
  for (const side of [-1, 1]) {
    block(radio, ink, .22, .067, .32, side * .57, .036, 0, .02);
    turned(radio, brass, .023, .26, side * .44, 1.026, -.038);
  }
  block(radio, walnut, 1.75, .88, .52, 0, .5, 0, .091);
  block(radio, brass, 1.634, .743, .044, 0, .5, .26, .02);
  block(radio, ink, 1.601, .717, .022, 0, .5, .282, .01);
  print(radio, radioFace(), 1.58, .693, 0, .5, .295);
  block(radio, walnut, .93, .072, .073, 0, 1.164, -.038, .032);
  const needle = block(radio, oxide, .012, .167, .006, .27, .59, .3);
  dial(radio, .189, .306, .298, .087);
  const tuner = dial(radio, .478, .306, .298, .109);
  const antenna = place(radio, new THREE.Group(), .673, .934, -.131);
  antenna.rotation.z = -.45;
  turned(antenna, brass, .033, .088, 0, .037, 0);
  turned(antenna, aluminum, .009, .61, 0, .378, 0, .014);
  turned(antenna, brass, .017, .032, 0, .694, 0);

  const meter = pieces[1]!;
  block(meter, ink, 1.23, .118, .53, 0, .06, -.04, .048);
  block(meter, aluminum, 1.51, .93, .61, 0, .56, 0, .125);
  block(meter, ink, 1.4, .802, .134, 0, .584, .29, .06);
  const quotaCtrl = createQuotaDisplayController();
  const display = print(meter, quotaCtrl.texture, 1.25, .65, 0, .6, .359);
  display.material.emissiveMap = quotaCtrl.texture;
  display.material.emissive.setHex(0x526f53);
  const sweep = block(meter, enamel(0xc8ffac), .019, .026, .009, .51, .86, .366);
  for (let i = 0; i < 14; i++) block(meter, ink, .013, .0015, .257, -.43 + .066 * i, 1.026, -.002);

  const press = pieces[2]!;
  block(press, walnut, 1.32, .115, .63, 0, .061, -.04, .045);
  const rssWings: Array<{ wing: THREE.Group; sign: number }> = [];
  for (const sign of [-1, 1]) {
    turned(press, brass, .03, .82, sign * .32, .514, -.144);
    const wing = place(press, new THREE.Group(), sign * .525, .683, .069);
    wing.rotation.y = -sign * .63;
    block(wing, brass, .426, .965, .036, 0, 0, 0, .014);
    block(wing, chalk, .404, .934, .016, 0, 0, .021);
    for (let i = 0; i < 9; i++) {
      block(wing, i === 1 ? oxide : ink, .264 - .026 * (i % 3), i % 3 ? .008 : .023, .006,
        -.016, .36 - i * .083, .032);
    }
    rssWings.push({ wing, sign });
  }
  block(press, ink, .707, 1.011, .084, 0, .693, 0, .04);
  const rssCtrl = createRssFolioController();
  print(press, rssCtrl.texture, .646, .895, 0, .697, .043);

  const files = pieces[3]!;
  block(files, walnut, 1.31, .211, .672, 0, .113, -.016, .044);
  block(files, brass, 1.23, .025, .6, 0, .226, -.016, .011);
  const tabs = [1, 2, 3].map((n, i) => {
    const leaf = place(files, new THREE.Group(), (i - 1) * .3, .195, (i - 1) * .16);
    leaf.rotation.z = (1 - i) * .253;
    block(leaf, chalk, .737, .993, .029, 0, .476, 0, .012);
    print(leaf, folio(n), .713, .962, 0, .477, .016);
    return leaf;
  });

  // The presence sensor becomes a desk gong and a freely moving clapper.
  const gong = pieces[4]!;
  turned(gong, walnut, .533, .13, 0, .071, 0, .58);
  turned(gong, brass, .481, .028, 0, .147, 0);
  const outline = solid(gong, new THREE.TorusGeometry(.622, .026, 12, 64), brass, 0, .774);
  const bell = place(outline, new THREE.Group(), 0, .53);
  turned(bell, ink, .018, .23, 0, -.049, 0);
  const profile = [[.038, .04],[.09, .01],[.11,-.025],[.175,-.072],[.23,-.17],[.304,-.36],
    [.385,-.43],[.391,-.465],[.34,-.461],[.283,-.39],[.17,-.16],[.08,-.11],[0,-.1]];
  const shell = solid(bell, new THREE.LatheGeometry(profile.map(([x,y]) => new THREE.Vector2(x,y)), 48), brass, 0, -.148);
  shell.material.side = THREE.DoubleSide;
  turned(bell, ink, .008, .29, 0, -.603, 0);
  solid(bell, new THREE.SphereGeometry(.06, 16, 12), oxide, 0, -.788);

  const desk = pieces[5]!;
  block(desk, walnut, .967, .11, .695, 0, .059, 0, .044);
  const board = place(desk, new THREE.Group(), 0, .624);
  board.rotation.x = -.465;
  block(board, walnut, .86, 1.15, .068, 0, 0, 0, .027);
  block(board, chalk, .764, 1.005, .039, 0, 0, .044, .006);
  const certCtrl = createCertSheetController();
  print(board, certCtrl.texture, .75, 1, 0, 0, .065);
  block(board, brass, .34, .074, .108, 0, .482, .052, .019);
  const pencil = place(board, new THREE.Group(), .353, -.1, .099);
  pencil.rotation.z = -.21;
  solid(pencil, new THREE.CylinderGeometry(.025, .025, .812, 6), oxide);
  turned(pencil, brass, .027, .063, 0, .394, 0);
  turned(pencil, chalk, .025, .086, 0, -.447, 0, .005);
  turned(pencil, ink, .006, .029, 0, -.499, 0, .001);

  const consoleBody = pieces[6]!;
  for (const side of [-1, 1]) turned(consoleBody, brass, .028, .41, side * .35, .21, -.06);
  block(consoleBody, ink, .964, .086, .422, 0, .045, -.06, .037);
  const pad = place(consoleBody, new THREE.Group(), 0, .621);
  pad.rotation.x = -.224;
  block(pad, ink, 1.757, .826, .256, 0, 0, -.026, .123);
  block(pad, chalk, 1.743, .814, .206, 0, .006, .044, .1);
  block(pad, ink, .866, .642, .06, 0, .035, .158, .029);
  const game = createTankLcdController();
  print(pad, game.texture, .763, .534, 0, .035, .19);
  for (const angle of [0, Math.PI / 2]) {
    block(pad, ink, .264, .096, .07, -.596, .033, .172 + angle * .001, .022).rotation.z = angle;
  }
  const fireBtnA = dial(pad, .537, -.023, .143, .074, oxide);
  const fireBtnB = dial(pad, .701, .08, .143, .074, oxide);

  const lab = pieces[9]!;
  turned(lab, walnut, .6, .186, 0, .1, 0, .523);
  turned(lab, brass, .595, .032, 0, .208, 0);
  turned(lab, ink, .53, .021, 0, .232, 0);
  const note = foldedNote(lab);
  const start = new THREE.Vector3();
  const end = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  let flight = 0;

  // Interactive spring states for all 7 sculptures
  let jokeIdx = 0;
  let radioManual = false;
  let radioTargetX = .27;
  let radioTargetRot = 0;
  let radioBounce = 0;
  let rssWide = false;
  let siftSorted = false;
  let awayMode = false;
  let bellAngle = 0;
  let bellVel = 0;
  let pencilTap = 0;
  let btnPress = 0;

  return {
    pieces: pieces.filter((o): o is THREE.Group => o !== null),
    fly() { flight = .001; },
    get flying() { return flight > 0; },
    interact(
      index: number,
      jokes: ReadonlyArray<{ freq: string; text: string }>,
    ): { sound: SoundKind; whisper: string } | null {
      if (index === 0) {
        radioManual = true;
        jokeIdx = (jokeIdx + 1) % Math.max(1, jokes.length);
        const j = jokes[jokeIdx] ?? { freq: 'FM 98.1', text: '今天也适合听一则冷笑话。' };
        const mhz = parseFloat(j.freq.replace(/[^\d.]/g, '')) || 98;
        const norm = THREE.MathUtils.clamp((mhz - 88) / 20, 0, 1);
        radioTargetX = .04 + norm * .64;
        radioTargetRot = (norm - .5) * -2.2;
        radioBounce = 1;
        return { sound: 'radio', whisper: `${j.freq} · ${j.text}` };
      }
      if (index === 1) {
        const p = quotaCtrl.cycle();
        sweep.visible = true;
        return { sound: 'tick', whisper: `llm-usage · ${p.name} ${p.pct}% · ${p.note}` };
      }
      if (index === 2) {
        rssWide = !rssWide;
        const m = rssCtrl.cycle();
        return { sound: 'paper', whisper: `chrome-rss · 切换至「${m.label}」排版` };
      }
      if (index === 3) {
        siftSorted = !siftSorted;
        return {
          sound: 'paper',
          whisper: siftSorted ? 'Sift · 已归类：保留 3 · 摸鱼 2 · 释放 680MB' : 'Sift · 已还原原始标签队列',
        };
      }
      if (index === 4) {
        awayMode = !awayMode;
        bellVel += 5.2;
        return {
          sound: 'gong',
          whisper: awayMode ? 'cc-notify · 离开工位 → Bark 已推送到手机' : 'cc-notify · 盯着屏幕 → 保持静默不打扰',
        };
      }
      if (index === 5) {
        pencilTap = 1;
        const res = certCtrl.markNext();
        return { sound: 'pencil', whisper: `答题卡第 ${res.qNum} 题 ✓ ${res.praise}` };
      }
      if (index === 6) {
        btnPress = 1;
        const score = game.fireManual();
        return { sound: 'arcade', whisper: `钢铁黎明 · 开火！当前得分 ${score}` };
      }
      if (index === 9) {
        if (flight === 0) flight = .001;
        return { sound: 'paper', whisper: '折纸纸笺飞来，正在展开…' };
      }
      return null;
    },
    update(t: number, dt: number, current: number, camera: THREE.PerspectiveCamera) {
      const k = 1 - Math.exp(-9 * dt);

      // Radio tuning needle & housing tap
      if (radioManual) {
        needle.position.x = THREE.MathUtils.lerp(needle.position.x, radioTargetX, k);
        tuner.rotation.y = THREE.MathUtils.lerp(tuner.rotation.y, radioTargetRot, k);
      } else {
        needle.position.x = .341 + .248 * Math.sin(t * .45);
        tuner.rotation.y = -.92 * Math.sin(t * .45);
      }
      if (radioBounce > 0) radioBounce = Math.max(0, radioBounce - dt * 5);
      radio.position.y = Math.sin(radioBounce * Math.PI) * .022;

      sweep.visible = t % 1.4 < .86;

      // chrome-rss wing fold spring
      rssWings.forEach(({ wing, sign }) => {
        const target = -sign * (rssWide ? .18 : .63);
        wing.rotation.y = THREE.MathUtils.lerp(wing.rotation.y, target, k);
      });

      // Sift tab fan / triage spring
      tabs.forEach((leaf, i) => {
        const targetRotZ = siftSorted ? 0 : (1 - i) * .253;
        const targetX = siftSorted ? (i - 1) * .42 : (i - 1) * .3;
        const targetY = siftSorted ? .215 + (i === 1 ? .06 : 0) : .195;
        leaf.rotation.z = THREE.MathUtils.lerp(leaf.rotation.z, targetRotZ, k);
        leaf.position.x = THREE.MathUtils.lerp(leaf.position.x, targetX, k);
        leaf.position.y = THREE.MathUtils.lerp(leaf.position.y, targetY, k);
        leaf.rotation.x = -.086 + .083 * Math.sin(t + i * 2);
      });

      // Desk gong damped pendulum
      const spring = -18 * bellAngle - 2.6 * bellVel;
      bellVel += spring * dt;
      bellAngle += bellVel * dt;
      bell.rotation.z = .09 * Math.sin(t * 1.55) + bellAngle;

      // 2B pencil tap animation
      if (pencilTap > 0) pencilTap = Math.max(0, pencilTap - dt * 3.8);
      pencil.position.z = .099 - Math.sin(pencilTap * Math.PI) * .045;
      pencil.position.y = -.1 + Math.sin(pencilTap * Math.PI) * .08;

      // Steel Dawn button depress & LCD simulation
      if (btnPress > 0) btnPress = Math.max(0, btnPress - dt * 6);
      const pressDepth = Math.sin(btnPress * Math.PI) * .03;
      fireBtnA.position.z = .143 - pressDepth;
      fireBtnB.position.z = .143 - pressDepth;
      if (current === 6) game.update(t, dt);

      const { slip } = note;
      slip.position.set(0, .837 + .055 * Math.sin(t * .88), 0);
      slip.rotation.set(-.13, .43 * Math.sin(t * .67), .1);
      if (flight === 0) {
        note.open(.28);
        return false;
      }
      flight = Math.min(1, flight + dt / 1.58);
      const f = flight * flight * (3 - 2 * flight);
      start.copy(slip.position);
      camera.getWorldDirection(end).multiplyScalar(camera.aspect < .7 ? 1.94 : 1.34).add(camera.position);
      lab.worldToLocal(end);
      slip.position.lerpVectors(start, end, f);
      slip.position.y += .45 * Math.sin(f * Math.PI);
      lab.getWorldQuaternion(rotation).invert().multiply(camera.quaternion);
      slip.quaternion.slerp(rotation, f);
      slip.rotateZ(Math.sin(f * Math.PI) * -.38);
      note.open(.28 + f * .72);
      if (flight === 1) {
        flight = 0;
        return true;
      }
      return false;
    },
  };
}
