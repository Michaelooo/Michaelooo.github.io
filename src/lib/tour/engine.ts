import * as THREE from 'three';
import {
  DOOR_HINGE,
  DOOR_WIDTH,
  ENTRY_POS,
  EYE_Y,
  GUIDED_STOPS,
  SPAWN_POS,
  findWalkPath,
  getRoomName,
  isWalkableFloor,
  resolveObstaclePush,
  type ArchiveYearSummary,
  type AtmosphereMode,
  type InteractiveTarget,
  type SlotId,
  type Vec2,
} from './floorplan';
import { buildMuseumArchitecture } from './architecture';
import { buildMuseumSculptures } from './sculptures';

export interface TourEngineCallbacks {
  onOpenSlot: (slot: SlotId, opts?: { year?: string; title?: string; eyebrow?: string }) => void;
  onTriggerOrigamiSlip: () => void;
  isDialogOpen: () => boolean;
}

export interface TourEngineHandle {
  goToStop: (idx: number, openOnArrival?: boolean) => void;
  goToArchiveYear: (year: string) => void;
  launchOrigami: () => void;
  setAtmosphere: (mode: AtmosphereMode) => void;
  enterMuseum: () => void;
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function yawToLook(from: Vec2, lookAt: Vec2): number {
  return Math.atan2(-(lookAt.x - from.x), -(lookAt.z - from.z));
}

export function mountTourEngine(
  archiveYears: ArchiveYearSummary[],
  callbacks: TourEngineCallbacks,
): TourEngineHandle | null {
  const root = document.getElementById('tour-app');
  const canvas = document.getElementById('tour-canvas') as HTMLCanvasElement | null;
  if (!root || !canvas) return null;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    root.classList.add('is-fallback');
    return null;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 72);
  camera.rotation.order = 'YXZ';

  const arch = buildMuseumArchitecture(scene);
  const sculptures = buildMuseumSculptures(scene, arch.edgeMat, arch.edgeSoftMat, archiveYears);

  // Floor click ripple & dotted blueprint path ribbon
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0x1d5bff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.30, 32), rippleMat);
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = 0.022;
  scene.add(ripple);
  let rippleAge = 10;

  const pathLineGeo = new THREE.BufferGeometry();
  const pathLineMat = new THREE.LineDashedMaterial({
    color: 0x1d5bff,
    dashSize: 0.28,
    gapSize: 0.18,
    transparent: true,
    opacity: 0.65,
  });
  const pathLine = new THREE.Line(pathLineGeo, pathLineMat);
  pathLine.visible = false;
  scene.add(pathLine);

  // DOM References
  const hoverEl = document.getElementById('tour-hover');
  const roomPill = document.getElementById('tour-room-pill');
  const stopLabel = document.getElementById('tour-stop-label');
  const btnPrev = document.getElementById('tour-prev');
  const btnNext = document.getElementById('tour-next');
  const btnOpen = document.getElementById('tour-open-cur');
  const btnAuto = document.getElementById('tour-auto');
  const btnIdle = document.getElementById('tour-idle');
  const atmosBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-atmos-btn]'));
  const mmPlayer = document.getElementById('tour-mm-player');
  const mmPath = document.getElementById('tour-mm-path');
  const mmDoor = document.getElementById('tour-mm-door');
  const mmRoom = document.getElementById('tour-mm-room');
  const mmWrap = document.getElementById('tour-minimap');
  const mmToggle = document.getElementById('tour-mm-toggle');
  const curtain = document.getElementById('tour-curtain');
  const enterBtn = document.getElementById('tour-enter-btn');

  // Navigation & Motion state
  let pos: Vec2 = reducedMotion ? { ...ENTRY_POS } : { ...SPAWN_POS };
  let yaw = 0;
  let targetYaw = 0;
  let pathQueue: Vec2[] = [];
  let pendingArrival: (() => void) | null = null;
  let curStop = 0;
  let idleOn = !reducedMotion;
  let autoTour = false;
  let autoTimer = 0;
  let doorOpen = 0;
  let curAtmos: AtmosphereMode = 'daylight';
  let entered = reducedMotion;
  let elapsed = 0;
  let rafId = 0;
  let lastFrame = performance.now();
  const keys = new Set<string>();

  if (curtain && reducedMotion) {
    curtain.hidden = true;
  }

  // Collapse minimap by default on mobile viewports for an unobstructed 3D canvas
  if (window.innerWidth < 680 && mmWrap && mmToggle) {
    mmWrap.classList.add('is-collapsed');
    mmToggle.setAttribute('aria-expanded', 'false');
    mmToggle.textContent = '平面图';
  }

  function resize() {
    if (!canvas) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.fov = w < 680 ? 54 : 45;
    camera.aspect = w / h;
    // Architectural shift-lens: negative offsetY frames towering arches & dome oculus while keeping verticals 100% plumb
    camera.setViewOffset(w, h, 0, -Math.round(h * 0.055), w, h);
    camera.updateProjectionMatrix();
  }

  function updatePathRibbon() {
    if (pathQueue.length === 0) {
      pathLine.visible = false;
      mmPath?.setAttribute('points', '');
      return;
    }
    const pts3: THREE.Vector3[] = [new THREE.Vector3(pos.x, 0.03, pos.z)];
    const mmPts: string[] = [`${pos.x.toFixed(2)},${pos.z.toFixed(2)}`];
    for (const wp of pathQueue) {
      pts3.push(new THREE.Vector3(wp.x, 0.03, wp.z));
      mmPts.push(`${wp.x.toFixed(2)},${wp.z.toFixed(2)}`);
    }
    pathLineGeo.setFromPoints(pts3);
    pathLine.computeLineDistances();
    pathLine.visible = true;
    mmPath?.setAttribute('points', mmPts.join(' '));
  }

  function syncHudLabels() {
    const s = GUIDED_STOPS[curStop];
    if (stopLabel) stopLabel.textContent = `${String(curStop + 1).padStart(2, '0')} / ${GUIDED_STOPS.length}`;
    if (roomPill) roomPill.textContent = `${getRoomName(pos.x, pos.z)} · ${s.name.split(' · ').pop() ?? s.name}`;
    if (mmRoom) mmRoom.textContent = s.room.replace(/^.+·\s*/, '');
  }

  function syncToggleButtons() {
    if (btnIdle) btnIdle.textContent = idleOn ? '暂停动效' : '继续动效';
    if (btnAuto) {
      btnAuto.textContent = autoTour ? '暂停漫游' : '自动漫游';
      btnAuto.classList.toggle('is-active', autoTour);
    }
    atmosBtns.forEach((b) => {
      const active = b.dataset.atmosBtn === curAtmos;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  }

  function setAtmosphere(mode: AtmosphereMode, instant = false) {
    curAtmos = mode;
    root?.setAttribute('data-atmosphere', mode);
    arch.setAtmosphere(mode, instant || reducedMotion);
    const accent = mode === 'blueprint' ? 0x7dd3fc : mode === 'golden' ? 0xc97a10 : 0x1d5bff;
    rippleMat.color.setHex(accent);
    pathLineMat.color.setHex(accent);
    syncToggleButtons();
    renderOnce();
  }

  function walkTo(goal: Vec2, lookTarget: Vec2, onArrive?: () => void) {
    const safeGoal = isWalkableFloor(goal.x, goal.z) ? goal : resolveObstaclePush(goal.x, goal.z, ENTRY_POS);
    pathQueue = findWalkPath(pos, safeGoal);
    targetYaw = yawToLook(safeGoal, lookTarget);
    pendingArrival = onArrive ?? null;
    if (reducedMotion) {
      pos = { ...safeGoal };
      yaw = targetYaw;
      pathQueue = [];
      updatePathRibbon();
      syncHudLabels();
      const cb = pendingArrival;
      pendingArrival = null;
      if (cb) cb();
      renderOnce();
      return;
    }
    updatePathRibbon();
  }

  function openTarget(target: InteractiveTarget) {
    if (target.isOrigamiBox) {
      sculptures.origami.launch(
        sculptures.origamiOrigin,
        camera,
        reducedMotion,
        () => callbacks.onTriggerOrigamiSlip(),
      );
      return;
    }
    callbacks.onOpenSlot(target.slot, {
      year: target.year,
      title: target.slot === 'archive' ? `${target.year} 年技术归档` : undefined,
    });
  }

  function goToStop(idx: number, openOnArrival = false) {
    curStop = (idx + GUIDED_STOPS.length) % GUIDED_STOPS.length;
    const stop = GUIDED_STOPS[curStop];
    syncHudLabels();
    walkTo(
      stop.stand,
      stop.look,
      openOnArrival
        ? () => {
            if (stop.slot === 'lab') {
              callbacks.onOpenSlot('lab');
            } else {
              callbacks.onOpenSlot(stop.slot, { year: stop.year });
            }
          }
        : undefined,
    );
  }

  function goToArchiveYear(year: string) {
    const isRecent = Number(year) >= 2022;
    curStop = isRecent ? 8 : 7;
    syncHudLabels();
    const stop = GUIDED_STOPS[curStop];
    walkTo(stop.stand, stop.look, () => callbacks.onOpenSlot('archive', { year }));
  }

  function enterMuseum() {
    if (entered) return;
    entered = true;
    if (curtain) {
      curtain.classList.add('is-dismissed');
      window.setTimeout(() => { curtain.hidden = true; }, reducedMotion ? 0 : 480);
    }
    walkTo(ENTRY_POS, { x: 0, z: 5.2 });
  }

  function launchOrigami() {
    // Launch from slightly ahead of the viewer when triggered from inside Lab modal
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const origin = new THREE.Vector3()
      .copy(camera.position)
      .addScaledVector(forward, 3.2)
      .add(new THREE.Vector3(0, -0.4, 0));
    if (Math.hypot(pos.x, pos.z + 21.8) < 6.0) {
      origin.copy(sculptures.origamiOrigin);
    }
    sculptures.origami.launch(origin, camera, reducedMotion, () => callbacks.onTriggerOrigamiSlip());
  }

  // Bind HUD buttons
  enterBtn?.addEventListener('click', enterMuseum);
  curtain?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    enterMuseum();
  });

  btnPrev?.addEventListener('click', () => { autoTour = false; syncToggleButtons(); goToStop(curStop - 1); });
  btnNext?.addEventListener('click', () => { autoTour = false; syncToggleButtons(); goToStop(curStop + 1); });
  btnOpen?.addEventListener('click', () => {
    const stop = GUIDED_STOPS[curStop];
    callbacks.onOpenSlot(stop.slot, { year: stop.year });
  });
  btnAuto?.addEventListener('click', () => {
    autoTour = !autoTour;
    autoTimer = 0;
    syncToggleButtons();
    if (autoTour && !callbacks.isDialogOpen()) goToStop(curStop + 1);
  });
  btnIdle?.addEventListener('click', () => {
    idleOn = !idleOn;
    syncToggleButtons();
    renderOnce();
  });
  atmosBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.atmosBtn as AtmosphereMode | undefined;
      if (m) setAtmosphere(m);
    });
  });

  mmToggle?.addEventListener('click', () => {
    if (!mmWrap) return;
    const collapsed = mmWrap.classList.toggle('is-collapsed');
    mmToggle.setAttribute('aria-expanded', String(!collapsed));
    mmToggle.textContent = collapsed ? '平面图' : '收起';
  });

  // Minimap click shortcuts
  document.querySelectorAll<SVGElement>('#tour-minimap-svg [data-stop]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      autoTour = false;
      syncToggleButtons();
      goToStop(Number(el.dataset.stop));
    });
  });

  // Pointer drag look-around & raycast click
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let dragging = false;
  let moved = 0;
  let lastX = 0;

  canvas.addEventListener('pointerdown', (e) => {
    if (callbacks.isDialogOpen()) return;
    dragging = true;
    moved = 0;
    lastX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved += Math.abs(dx);
      const sens = e.pointerType === 'touch' ? 0.0062 : 0.0046;
      targetYaw -= dx * sens;
      yaw = targetYaw;
      return;
    }

    if (callbacks.isDialogOpen()) return;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(sculptures.interactables, false);
    if (hits.length > 0) {
      const target = hits[0].object.userData.target as InteractiveTarget | undefined;
      if (target) {
        sculptures.setHovered(target.id);
        canvas.classList.add('is-hover');
        if (hoverEl) {
          hoverEl.innerHTML = `${target.label}<span>${target.hint}</span>`;
          hoverEl.style.left = `${e.clientX}px`;
          hoverEl.style.top = `${e.clientY}px`;
          hoverEl.classList.add('is-visible');
        }
        return;
      }
    }
    sculptures.setHovered(null);
    canvas.classList.remove('is-hover');
    hoverEl?.classList.remove('is-visible');
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    if (moved >= 12 || callbacks.isDialogOpen() || sculptures.origami.isFlying()) return;

    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const hits = raycaster.intersectObjects(sculptures.interactables, false);
    if (hits.length > 0) {
      const target = hits[0].object.userData.target as InteractiveTarget | undefined;
      if (target) {
        autoTour = false;
        syncToggleButtons();
        if (typeof target.stopIdx === 'number') {
          curStop = target.stopIdx;
          syncHudLabels();
        }
        const dist = Math.hypot(pos.x - target.lookAt.x, pos.z - target.lookAt.z);
        if (dist < 4.3 || target.isOrigamiBox) {
          targetYaw = yawToLook(pos, target.lookAt);
          openTarget(target);
        } else {
          walkTo(target.standPos, target.lookAt, () => openTarget(target));
        }
        return;
      }
    }

    const floorHit = raycaster.intersectObject(arch.floorMesh, false);
    if (floorHit.length > 0) {
      const p = floorHit[0].point;
      if (!isWalkableFloor(p.x, p.z)) return;
      autoTour = false;
      syncToggleButtons();
      walkTo({ x: p.x, z: p.z }, { x: p.x, z: p.z });
      ripple.position.set(p.x, 0.022, p.z);
      rippleAge = 0;
    }
  });

  canvas.addEventListener('pointerleave', () => {
    sculptures.setHovered(null);
    hoverEl?.classList.remove('is-visible');
  });

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (!entered && (e.key === 'Enter' || e.key === ' ')) {
      enterMuseum();
      e.preventDefault();
      return;
    }
    if (callbacks.isDialogOpen()) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      keys.add(e.code);
      autoTour = false;
      syncToggleButtons();
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  function step(dt: number) {
    elapsed += dt;
    const dialogOpen = callbacks.isDialogOpen();

    // Keyboard walk with smooth wall/obstacle pushback
    if (keys.size > 0 && !dialogOpen && !sculptures.origami.isFlying()) {
      const spd = 4.6 * dt;
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      let nx = pos.x;
      let nz = pos.z;
      if (keys.has('KeyW') || keys.has('ArrowUp')) { nx += fx * spd; nz += fz * spd; }
      if (keys.has('KeyS') || keys.has('ArrowDown')) { nx -= fx * spd; nz -= fz * spd; }
      if (keys.has('KeyA')) { nx -= rx * spd; nz -= rz * spd; }
      if (keys.has('KeyD')) { nx += rx * spd; nz += rz * spd; }
      if (keys.has('ArrowLeft')) targetYaw += 1.9 * dt;
      if (keys.has('ArrowRight')) targetYaw -= 1.9 * dt;

      if (nx !== pos.x || nz !== pos.z) {
        pos = resolveObstaclePush(nx, nz, pos);
        pathQueue = [];
        pendingArrival = null;
        updatePathRibbon();
        syncHudLabels();
      }
    }

    // Waypoint route following
    if (pathQueue.length > 0 && !dialogOpen) {
      const wp = pathQueue[0];
      const dx = wp.x - pos.x;
      const dz = wp.z - pos.z;
      const dist = Math.hypot(dx, dz);
      const move = Math.min(dist, 4.9 * dt);
      if (dist < 0.09) {
        pos = { x: wp.x, z: wp.z };
        pathQueue.shift();
        updatePathRibbon();
        syncHudLabels();
        if (pathQueue.length === 0 && pendingArrival) {
          const cb = pendingArrival;
          pendingArrival = null;
          cb();
        }
      } else {
        pos.x += (dx / dist) * move;
        pos.z += (dz / dist) * move;
        // Gently orient along path while walking multi-waypoint segments
        if (pathQueue.length > 1) {
          targetYaw = yawToLook(pos, wp);
        }
      }
    }

    // Auto tour stepping
    if (autoTour && entered && !dialogOpen && pathQueue.length === 0 && !sculptures.origami.isFlying()) {
      autoTimer += dt;
      if (autoTimer > 3.6) {
        autoTimer = 0;
        goToStop(curStop + 1);
      }
    }

    // Shift-lens camera: pitch & roll strictly locked to 0
    yaw += shortestAngleDiff(yaw, targetYaw) * Math.min(1, dt * 6.5);
    camera.position.set(pos.x, EYE_Y, pos.z);
    camera.rotation.set(0, yaw, 0);

    // Secret door proximity sensor (swings inward +1.45 rad toward -Z)
    const distToDoor = Math.hypot(pos.x - 0, pos.z - DOOR_HINGE.z);
    const doorTarget = distToDoor < 5.3 ? 1.45 : 0;
    doorOpen += (doorTarget - doorOpen) * Math.min(1, dt * 4.2);
    arch.doorPivot.rotation.y = doorOpen;

    // Click ripple fade
    if (rippleAge < 0.95) {
      rippleAge += dt;
      const p = rippleAge / 0.95;
      ripple.scale.setScalar(1 + p * 2.4);
      rippleMat.opacity = Math.max(0, (1 - p) * 0.72);
    } else {
      rippleMat.opacity = 0;
    }

    // Update architecture & sculptures
    arch.update(elapsed, dt, doorOpen / 1.45, idleOn);
    sculptures.update(elapsed, dt, idleOn);

    // Update SVG Blueprint Minimap player FOV wedge & swinging door
    if (mmPlayer) {
      const deg = (-yaw * 180) / Math.PI;
      mmPlayer.setAttribute('transform', `translate(${pos.x.toFixed(2)}, ${pos.z.toFixed(2)}) rotate(${deg.toFixed(1)})`);
    }
    if (mmDoor) {
      const x2 = DOOR_HINGE.x + Math.cos(doorOpen) * DOOR_WIDTH;
      const z2 = DOOR_HINGE.z - Math.sin(doorOpen) * DOOR_WIDTH;
      mmDoor.setAttribute('x2', x2.toFixed(2));
      mmDoor.setAttribute('y2', z2.toFixed(2));
    }

    renderer.render(scene, camera);
  }

  function renderOnce() {
    renderer.render(scene, camera);
  }

  function loop(now: number) {
    rafId = window.requestAnimationFrame(loop);
    if (document.hidden || callbacks.isDialogOpen()) {
      lastFrame = now;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    step(dt);
  }

  resize();
  setAtmosphere('daylight', true);
  syncHudLabels();
  syncToggleButtons();
  step(0.016);

  window.addEventListener('resize', resize);
  rafId = window.requestAnimationFrame(loop);
  window.addEventListener('pagehide', () => {
    window.cancelAnimationFrame(rafId);
  });

  return {
    goToStop,
    goToArchiveYear,
    launchOrigami,
    setAtmosphere: (mode: AtmosphereMode) => setAtmosphere(mode),
    enterMuseum,
  };
}
