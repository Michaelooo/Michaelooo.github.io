import * as THREE from 'three';
import { BAY, GUIDED_STOPS, QUAY, type ArchiveYearSummary } from './floorplan';
import {
  StaticBatcher,
  contactTexture,
  daylight,
  enamel,
  place,
  print,
  solid,
  turned,
} from './materials';
import { landscape, randomSequence, yearScroll } from './textures';

function arch(width: number, spring: number, radius: number, height: number, depth: number) {
  const wall = new THREE.Shape();
  wall.moveTo(-width / 2, 0);
  wall.lineTo(-radius, 0);
  wall.lineTo(-radius, spring);
  wall.absarc(0, spring, radius, Math.PI, 0, true);
  wall.lineTo(radius, 0);
  wall.lineTo(width / 2, 0);
  wall.lineTo(width / 2, height);
  wall.lineTo(-width / 2, height);
  wall.closePath();
  return new THREE.ExtrudeGeometry(wall, { depth, bevelEnabled: false, curveSegments: 24 });
}

function moonGate(
  scene: THREE.Scene,
  batcher: StaticBatcher,
  limestone: THREE.Material,
  brass: THREE.Material,
) {
  const wall = new THREE.Shape();
  wall.moveTo(-9, 0);
  wall.lineTo(9, 0);
  wall.lineTo(9, 12);
  wall.lineTo(-9, 12);
  wall.closePath();
  const aperture = new THREE.Path();
  aperture.absarc(0, 4.55, 4.46, 0, Math.PI * 2, true);
  wall.holes.push(aperture);
  batcher.add(
    new THREE.ExtrudeGeometry(wall, { depth: 1.02, bevelEnabled: false, curveSegments: 48 }),
    limestone,
    new THREE.Matrix4().makeTranslation(0, 0, -12.23),
  );
  batcher.add(
    new THREE.TorusGeometry(4.5, .021, 8, 72),
    brass,
    new THREE.Matrix4().makeTranslation(0, 4.55, -11.19),
  );
  const hills = new THREE.MeshBasicMaterial({ map: landscape(), fog: false });
  solid(scene, new THREE.PlaneGeometry(36, 18), hills, 0, 8.45, -29);

  // Suspended sun turned from thin, individually spaced lacquer leaves (45x28)
  const lacquer = enamel(0xd4411f, 22, 0x572414);
  lacquer.emissive.setHex(0x701408);
  const orb = place(scene, new THREE.Group(), 0, 4.04, -7.45);
  orb.userData.sunOrb = true;
  const lathe = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 28), lacquer, 45);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < lathe.count; i++) {
    const u = (i - 22) / 22.5;
    const r = 1.41 * Math.sqrt(1 - u * u);
    lathe.setMatrixAt(i, matrix.makeScale(r, .051, r).setPosition(0, u * 1.41, 0));
  }
  orb.add(lathe);

  // Expanding 3D golden equator shockwave ring triggered when tapping the sun
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.042, 8, 48), haloMat);
  orb.add(halo);

  // Invisible generous click sphere for effortless mobile tapping
  const hitbox = new THREE.Mesh(
    new THREE.SphereGeometry(1.68, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitbox.userData.sunOrb = true;
  orb.add(hitbox);

  batcher.addCylinder(brass, .011, 9.4, 0, 5.42, -7.45);
  batcher.addCylinder(brass, .048, .65, 0, 1, -7.45);
  return { orb, lacquer, hills, halo, haloMat };
}

// One folded leaf for each article. Shared InstancedMesh = 1 draw call.
function mobile(scene: THREE.Scene, count: number) {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute([
    -.56,.21,.22, 0,0,.32, -.4,.19,-.32,
    -.4,.19,-.32, 0,0,.32, 0,0,-.35,
    0,0,.32, .52,.36,.26, .44,.42,-.26,
    0,0,.32, .44,.42,-.26, 0,0,-.35,
  ], 3));
  shape.computeVertexNormals();
  const silk = enamel(0xfff2d4, 36, 0xaa986e);
  silk.side = THREE.DoubleSide;
  const pages = new THREE.InstancedMesh(shape, silk, count);
  const rand = randomSequence(19);
  const leaves = Array.from({ length: count }, (_, i) => {
    const u = i / count;
    const t = u * Math.PI * 2;
    const radius = 3.65 + (rand() - .5) * .64;
    const z = -5.4 + 3.66 * Math.sin(t) + rand() * .94;
    const y = 3.93 - Math.cos(t) * 1.9 - Math.sin(t) * 1.36 + .85 * (rand() - .5);
    const size = .23 + rand() * .29;
    if (i % 6 === 0) pages.setColorAt(i, new THREE.Color(0xc78d43));
    else pages.setColorAt(i, new THREE.Color(0xfffbed));
    return { t, radius, y, z, size, phase: rand() * 6.28 };
  });
  const pose = new THREE.Object3D();
  let gust = 0;
  let swirlAngle = 0;
  scene.add(pages);
  return {
    burst() { gust = 1; },
    get active() { return gust > 0.01; },
    update(time: number, dt: number) {
      if (gust > 0) gust = Math.max(0, gust - dt * .48);
      const lift = gust * gust;
      swirlAngle += dt * lift * 2.8;
      leaves.forEach(({ t, radius, y, z, size, phase }, i) => {
        const ang = t + swirlAngle;
        const r = radius + lift * (1.25 + .45 * Math.sin(phase * 2));
        const x = -r * Math.cos(ang);
        const lz = z + Math.sin(ang) * lift * 1.4;
        const wind = time * (.51 + gust * 2.4) + phase;
        pose.position.set(
          x,
          y + Math.sin(wind) * (.11 + lift * .38) + lift * .75,
          lz,
        );
        pose.rotation.set(
          (.5 + lift * 1.2) * Math.sin(wind),
          phase + time * .13 + swirlAngle * 1.4,
          (.75 + lift * 1.1) * Math.sin(phase + .26 * time + swirlAngle),
        );
        pose.scale.setScalar(size * (1 + lift * .15));
        pose.updateMatrix();
        pages.setMatrixAt(i, pose.matrix);
      });
      pages.instanceMatrix.needsUpdate = true;
    },
  };
}

function library(
  scene: THREE.Scene,
  years: ArchiveYearSummary[],
  stone: THREE.Material,
  brass: THREE.Material,
) {
  const group = new THREE.Group();
  scene.add(group);
  const batcher = new StaticBatcher();
  const cedar = enamel(0x573521, 12);
  const parchment = enamel(0xffe9bd);
  const random = randomSequence(108);
  const books = new THREE.InstancedMesh(new THREE.BoxGeometry(), parchment, 2 * 8 * 108);
  const matrix = new THREE.Matrix4();
  const palette = [0xb1936c, 0xd1b285, 0x603724, 0x876449, 0x44413a, 0xf4e7c7];
  let book = 0;
  for (const side of [-1, 1]) {
    batcher.addBox(cedar, .22, 6, 16, side * 3.54, 3, 20);
    for (let row = 0; row < 8; row++) {
      batcher.addBox(cedar, .71, .055, 16, side * 3.33, .18 + row * .62, 20);
      for (let col = 0; col < 108; col++) {
        const h = .36 + random() * .196;
        books.setMatrixAt(book, matrix.makeScale(.43, h, .12 + random() * .016)
          .setPosition(side * 3.26, .21 + row * .62 + h / 2, 12.1 + col * .147));
        books.setColorAt(book++, new THREE.Color(palette[Math.floor(random() * palette.length)]));
      }
    }
  }
  group.add(books);

  const archway = arch(7.25, 3.38, 2.85, 8.2, .48);
  for (let i = 0; i <= 4; i++) {
    batcher.add(archway.clone(), stone, new THREE.Matrix4().makeTranslation(0, 0, 12 + i * 4));
  }
  archway.dispose();

  const end = new THREE.MeshBasicMaterial({ color: 0xfff0d0 });
  batcher.addBox(end, 8, 8, .18, 0, 4, 29);
  for (let i = -11; i <= 11; i++) batcher.addBox(cedar, .046, 7.4, .12, i * .27, 3.7, 28.7);
  batcher.flush(group);

  const scrolls: THREE.Mesh[] = [];
  const scrollPivots: THREE.Group[] = [];
  years.forEach((yr, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const rod = place(group, new THREE.Group(), side * 1.7, 2.04, 15.22 + Math.floor(i / 2) * 4);
    rod.rotation.y = Math.PI + side * .45;
    for (const edge of [-1, 1]) {
      turned(rod, brass, .012, 3.3, edge * .5, 3.24, 0);
      turned(rod, brass, .034, 1.42, 0, edge * 1.58, 0).rotation.z = Math.PI / 2;
    }
    const sheet = print(rod, yearScroll(yr), 1.21, 3.16, 0, 0, 0);
    sheet.material.side = THREE.DoubleSide;
    sheet.material.emissive.setHex(0x44331f);
    sheet.userData.year = yr.year;
    sheet.userData.scrollIdx = i;
    scrolls.push(sheet);
    scrollPivots.push(rod);
  });

  return { group, scrolls, scrollPivots };
}

export function buildMuseumArchitecture(scene: THREE.Scene, years: ArchiveYearSummary[]) {
  const light = daylight();
  const plaster = light.stone(0xf5ecdb);
  const stone = light.stone(0xe7d6ba);
  const vaultStone = light.stone(0xe7d6ba, 0, true);
  const paving = light.stone(0xd4c9b4, 1);
  const ribbed = light.stone(0xc9af87, 2);
  const brass = enamel(0xae7840, 62, 0xf7d59b);
  const smoke = enamel(0x31281f);
  const shadowMat = new THREE.MeshBasicMaterial({ map: contactTexture(), transparent: true, depthWrite: false });
  const sky = new THREE.HemisphereLight(0xfff7ed, 0xd4aa83, 1.72);
  const sun = place(scene, new THREE.DirectionalLight(0xffebc9, 2.12), -4, 6, 3);
  const fill = place(scene, new THREE.DirectionalLight(0xfffdf8, 1.36), 6, 3, -3);
  scene.add(light.water, sky);
  const mist = new THREE.FogExp2(0xeee7d9, .027);
  scene.background = new THREE.Color(0xfff8e7);
  scene.fog = mist;

  // Collapse ~190 static architectural meshes into ~8 merged draw calls
  const batcher = new StaticBatcher();
  const moon = moonGate(scene, batcher, plaster, brass);
  const paperMobile = mobile(scene, years.reduce((n, g) => n + g.count, 0));

  const portal = arch(BAY, 3.47, 2.37, 9.8, .69);
  const vault = new THREE.CylinderGeometry(5.25, 5.25, 24, 40, 1, true, -Math.PI / 2, Math.PI);
  solid(scene, vault, vaultStone, 0, 6.65, .5).rotation.x = -Math.PI / 2;

  for (const side of [-1, 1]) {
    batcher.addBox(paving, 4.55, .21, 23.4, side * 5.95, .005, .45);
    batcher.addBox(smoke, .032, .064, 23.4, side * 3.67, .041, .45);
    batcher.addBox(brass, .025, .01, 23.4, side * 3.77, .112, .45);
    batcher.addBox(plaster, .24, 9.85, 23.4, side * 8, 4.925, .45);
    batcher.addBox(smoke, .1, .078, 23.4, side * 7.85, .15, .45);
    batcher.addBox(stone, 3.1, .18, 23.4, side * 6.58, 6.6, .45);
    for (let bay = 0; bay < 4; bay++) {
      const z = BAY * (bay - 1.5);
      const pm = new THREE.Matrix4()
        .makeRotationY(-side * Math.PI / 2)
        .setPosition(side * 5.91, 0, z);
      batcher.add(portal.clone(), plaster, pm);
      batcher.addBox(ribbed, 1.24, 6.15, .15, -1.84, 3.27, -1.91, 0, 1, undefined, pm);
      batcher.addBox(brass, .024, 6.15, .18, -1.2, 3.27, -1.9, 0, 1, undefined, pm);
      batcher.addBox(plaster, .28, 6.3, 2.22, -BAY / 2, 3.25, -.95, 0, 1, undefined, pm);
      batcher.addDecal(shadowMat, 2.35, 2.95, -BAY / 2, .117, .57, pm);
    }
  }
  portal.dispose();

  batcher.addBox(paving, 16, .22, 17, 0, 0, 20.5);
  batcher.addBox(brass, 7.36, .012, .024, 0, .111, 12.07);

  // Merge all pedestal bases into the static batcher too, keeping only turn-able mount groups!
  const pedestals = GUIDED_STOPS.map(({ z, side }) => {
    if (!side) return null;
    const pm = new THREE.Matrix4()
      .makeRotationY(-side * Math.PI / 2)
      .setPosition(QUAY * side, .112, z);
    batcher.addDecal(shadowMat, 3.14, 2.72, .09, .014, -.08, pm);
    batcher.addCylinder(smoke, .66, .065, 0, .034, 0, .66, undefined, pm);
    batcher.addCylinder(stone, .45, .73, 0, .43, 0, .72, undefined, pm);
    batcher.addCylinder(brass, .458, .046, 0, .817, 0, .458, undefined, pm);
    batcher.addCylinder(smoke, .44, .046, 0, .853, 0, .44, undefined, pm);
    batcher.addCylinder(plaster, 1.104, .088, 0, .912, 0, 1.066, undefined, pm);
    batcher.addCylinder(brass, 1.088, .012, 0, .866, 0, 1.088, undefined, pm);
    const topMount = place(scene, new THREE.Group(), QUAY * side, .112 + .956, z);
    topMount.rotation.y = -side * Math.PI / 2;
    return topMount;
  });

  batcher.flush(scene);

  const lib = library(scene, years, stone, brass);
  const scrollImpulse = lib.scrollPivots.map(() => 0);

  const warm = new THREE.Color(0xfff6e6);
  const amber = new THREE.Color(0xe09865);
  let duskMix = 0;
  let orbAngle = 0;
  let orbVel = 0;
  let orbGlow = 0;
  let haloPulse = 0;

  return {
    pedestals,
    scrolls: lib.scrolls,
    water: light.water,
    waterBounds: light.waterBounds,
    sunOrb: moon.orb,
    triggerRipple: light.triggerRipple,
    hasActiveRipple: light.hasActiveRipple,
    getReflectSize: light.getTargetSize,
    pokeSun() {
      orbVel += 2.65;
      orbGlow = 1;
      haloPulse = 1;
      paperMobile.burst();
    },
    pokeScroll(i: number) {
      if (i >= 0 && i < scrollImpulse.length) scrollImpulse[i] = 0.22;
    },
    get isAnimating() {
      return haloPulse > 0.01 || paperMobile.active || Math.abs(orbVel) > 0.02 || Math.abs(orbAngle) > 0.01;
    },
    reflect(renderer: THREE.WebGLRenderer, s: THREE.Scene, camera: THREE.PerspectiveCamera) {
      return light.reflect(
        renderer,
        s,
        camera,
        () => { lib.group.visible = false; },
        () => { lib.group.visible = true; },
      );
    },
    update(time: number, dt: number, targetDusk: number) {
      // Smooth 1.4s time-lapse sunset transition
      duskMix += (targetDusk - duskMix) * (1 - Math.exp(-3.2 * dt));
      light.time.value = time;
      light.dusk.value = duskMix;
      sky.intensity = 1.72 - .93 * duskMix;
      sun.color.lerpColors(warm, amber, duskMix);
      fill.intensity = 1.36 - .64 * duskMix;
      moon.hills.color.lerpColors(warm, amber, duskMix);

      // Damped harmonic pendulum + expanding golden halo ring on the suspended sun orb
      const spring = -9.5 * orbAngle - 2.0 * orbVel;
      orbVel += spring * dt;
      orbAngle += orbVel * dt;
      orbGlow = Math.max(0, orbGlow - dt * 1.0);
      moon.orb.rotation.z = .11 + Math.sin(time * .22) * .11 + orbAngle * .22;
      moon.lacquer.emissiveIntensity = 1 + orbGlow * 1.1;

      if (haloPulse > 0) {
        haloPulse = Math.max(0, haloPulse - dt * 0.72);
        const progress = 1 - haloPulse;
        moon.halo.scale.setScalar(1 + progress * 1.75);
        moon.haloMat.opacity = Math.sin(progress * Math.PI) * 0.72;
      } else {
        moon.haloMat.opacity = 0;
      }

      // Gentle breeze flutter on hanging archive scrolls
      lib.scrollPivots.forEach((pivot, i) => {
        scrollImpulse[i] *= Math.exp(-3.2 * dt);
        pivot.rotation.x = Math.sin(time * .72 + i * 1.1) * .018 + scrollImpulse[i] * Math.sin(time * 8);
      });

      paperMobile.update(time, dt);
    },
  };
}
