import * as THREE from 'three';
import { GUIDED_STOPS, framing, type ArchiveYearSummary, type Pose, type SlotId } from './floorplan';
import { buildMuseumArchitecture } from './architecture';
import { buildMuseumSculptures } from './sculptures';
import { createTourAudio } from './sound';

interface Callbacks {
  onOpenSlot: (slot: SlotId, options?: { year?: string }) => void;
  onTriggerOrigamiSlip: () => void;
}

interface TourPerfSnapshot {
  mainCalls: number;
  reflectCalls: number;
  triangles: number;
  dpr: number;
  reflectW: number;
  reflectH: number;
  avgFrameMs: number;
}

export function mountTourEngine(
  years: ArchiveYearSummary[],
  callbacks: Callbacks,
) {
  const element = (id: string) => document.getElementById('tour-' + id)!;
  const root = element('app');
  const canvas = element('canvas') as HTMLCanvasElement;
  const dialog = element('dialog') as HTMLDialogElement;
  const soundBtn = document.getElementById('tour-sound');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;

  // Disable heavy 4x MSAA on mobile TBDR GPUs (~4x fragment bandwidth gain)
  const context = canvas.getContext('webgl2', {
    antialias: !isCoarse,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!context) return null;

  const renderer = new THREE.WebGLRenderer({ context, canvas, antialias: !isCoarse });
  const camera = new THREE.PerspectiveCamera(50, 1, .045, 78);
  const scene = new THREE.Scene();
  const court = buildMuseumArchitecture(scene, years);
  const works = buildMuseumSculptures(court.pedestals);
  const audio = createTourAudio();
  const stops = GUIDED_STOPS.length;
  const dirButtons = document.querySelectorAll<HTMLButtonElement>('[data-dir-stop]');
  const clamp = THREE.MathUtils.clamp;
  const lerp = THREE.MathUtils.lerp;

  const frustum = new THREE.Frustum();
  const projScreen = new THREE.Matrix4();

  // Dynamic resolution governor state
  const maxPixels = isCoarse ? 700000 : 1650000;
  const baseMaxDpr = isCoarse ? 1.4 : 1.75;
  let dynamicScale = 1.0;
  const frameSamples: number[] = [];
  let avgFrameMs = 16.6;
  let lastReflectCalls = 0;
  let reflectTick = 0;

  let index = -1;
  let idle = !reduced.matches;
  let dusk = false;
  let auto = false;
  let seconds = 0;
  let elapsed = 0;
  let zoom = 0;
  let pan = 0;
  let tilt = 0;
  let targetPan = 0;
  let targetTilt = 0;
  let parallaxX = 0;
  let parallaxY = 0;
  let pose = framing(index, 1);
  let glide: { start: Pose; mid: Pose; end: Pose; duration: number; time: number } | null = null;
  let frame = 0;
  let last = 0;
  let lost = false;
  let lastHoverCheck = 0;
  let lastTrailRipple = 0;
  let lastTap = { index: -99, at: 0 };
  let lastWheelAt = 0;

  const perf: TourPerfSnapshot = {
    mainCalls: 0,
    reflectCalls: 0,
    triangles: 0,
    dpr: 1,
    reflectW: 0,
    reflectH: 0,
    avgFrameMs: 16.6,
  };
  (window as unknown as Record<string, unknown>).__tourPerf = perf;

  function applyDpr() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const cap = Math.min(window.devicePixelRatio, baseMaxDpr, Math.sqrt(maxPixels / (w * h)));
    const finalDpr = Math.max(0.85, cap * dynamicScale);
    renderer.setPixelRatio(finalDpr);
    renderer.setSize(w, h, false);
    perf.dpr = Number(finalDpr.toFixed(2));
  }

  function updateLabels() {
    const stop = GUIDED_STOPS[index];
    root.dataset.view = stop ? 'gallery' : 'entrance';
    element('curtain').inert = Boolean(stop);
    element('hud').hidden = !stop;
    element('idle').textContent = idle ? '暂停动效' : '继续动效';
    element('auto').textContent = auto ? '停止导览' : '自动导览';
    element('light').textContent = dusk ? '切换晴昼' : '切换暮色';
    if (soundBtn) soundBtn.textContent = audio.isMuted() ? '开启声效' : '关闭声效';
    dirButtons.forEach(button => {
      if (Number(button.dataset.dirStop) === index) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
    if (!stop) return;
    const number = String(index + 1).padStart(2, '0');
    element('stop-label').textContent = number + ' / ' + stops;
    element('work').textContent = stop.name;
    element('inspect').textContent = stop.slot === 'archive' ? '翻阅' : stop.slot === 'lab' ? '探索' : '试玩';
    element('zoom').textContent = zoom ? '退后' : '近看';
    element('open-cur').setAttribute('aria-label', element('inspect').textContent + ' ' + stop.name);
  }

  function requestFrame() {
    if (!frame && !document.hidden && !dialog.open && !lost) frame = requestAnimationFrame(draw);
  }

  function travel(target: number, closeUp = 0, automatic = false) {
    if (works.flying) return;
    seconds = 0;
    auto = automatic;
    const wasCover = index < 0;
    const same = target === index;
    index = target;
    zoom = closeUp;
    const end = framing(index, camera.aspect, zoom);
    const start = { ...pose, yaw: pose.yaw + pan, pitch: pose.pitch + tilt };
    const diff = end.yaw - start.yaw;
    start.yaw = end.yaw - Math.atan2(Math.sin(diff), Math.cos(diff));
    pan = tilt = targetPan = targetTilt = 0;
    if (reduced.matches || !idle) {
      glide = null;
      pose = end;
    } else {
      const distance = Math.hypot(start.x - end.x, start.z - end.z);
      // Graceful quadratic Bezier arc midpoint: low water-skimming swoop from entrance
      const mid: Pose = {
        x: (start.x + end.x) * 0.5 + (wasCover ? -1.4 : (start.z - end.z) * 0.08),
        y: wasCover ? 1.18 : (start.y + end.y) * 0.5 + 0.16,
        z: (start.z + end.z) * 0.5,
        yaw: (start.yaw + end.yaw) * 0.5,
        pitch: (start.pitch + end.pitch) * 0.5,
        fov: Math.max(start.fov, end.fov) + (same ? 1.2 : 2.6),
        shift: (start.shift + end.shift) * 0.5,
      };
      glide = {
        start,
        mid,
        end,
        time: 0,
        duration: same ? .62 : wasCover ? 1.48 : 1.04 + Math.min(.82, distance / 16),
      };
    }
    updateLabels();
    if (wasCover && index >= 0) element('open-cur').focus({ preventScroll: true });
    if (index < 0) element('enter-btn').focus({ preventScroll: true });
    requestFrame();
  }

  function move(offset: number) {
    travel((index + offset + stops) % stops);
  }

  function openCurrent() {
    if (works.flying || index < 0) return;
    const { slot, year } = GUIDED_STOPS[index];
    callbacks.onOpenSlot(slot, { year });
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    applyDpr();
    camera.aspect = w / h;
    pose = framing(index, camera.aspect, zoom);
    glide = null;
    requestFrame();
  }

  function draw(now: number) {
    frame = 0;
    if (document.hidden || dialog.open || lost) return;
    const rawMs = last ? Math.max(0, now - last) : 16.6;
    const dt = last ? Math.min(0.05, rawMs / 1000) : 0;
    last = now;

    // Rolling dynamic resolution governor (only scales down if phone consistently lags < 43fps)
    if (rawMs > 2 && rawMs < 120) {
      frameSamples.push(rawMs);
      if (frameSamples.length >= 24) {
        avgFrameMs = frameSamples.reduce((a, b) => a + b, 0) / frameSamples.length;
        frameSamples.length = 0;
        perf.avgFrameMs = Number(avgFrameMs.toFixed(1));
        if (avgFrameMs > 23 && dynamicScale > 0.72) {
          dynamicScale = Math.max(0.72, dynamicScale * 0.85);
          applyDpr();
        }
      }
    }

    if (idle) elapsed += dt;

    // Smooth spring damping on camera look-around & subtle desktop parallax
    const damp = 1 - Math.exp(-11 * dt);
    const goalPan = targetPan + (isCoarse || reduced.matches ? 0 : parallaxX);
    const goalTilt = targetTilt + (isCoarse || reduced.matches ? 0 : parallaxY);
    pan = lerp(pan, goalPan, damp);
    tilt = lerp(tilt, goalTilt, damp);
    const stillSettling = Math.abs(goalPan - pan) > 0.0004 || Math.abs(goalTilt - tilt) > 0.0004;

    if (glide) {
      const { start, mid, end, duration } = glide;
      glide.time += dt;
      const t = clamp(glide.time / duration, 0, 1);
      const f = t * t * t * (10 + t * (-15 + t * 6));
      const u = 1 - f;
      for (const key of Object.keys(start) as (keyof Pose)[]) {
        pose[key] = u * u * start[key] + 2 * u * f * mid[key] + f * f * end[key];
      }
      if (t === 1) glide = null;
    } else if (auto) {
      seconds += dt;
      if (seconds >= 6.5) {
        travel((index + 1) % stops, 0, true);
        return;
      }
    }

    camera.position.set(pose.x, pose.y, pose.z);
    camera.rotation.set(pose.pitch + tilt, pose.yaw + pan, 0, 'YXZ');
    camera.fov = pose.fov;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = 2 * pose.shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();

    court.update(elapsed, dt, dusk ? 1 : 0);
    const unfolded = works.update(elapsed, idle || works.flying || works.isAnimating ? dt : 0, index, camera);

    // Frustum-culled planar reflection with adaptive cadence:
    // busy (gliding / ripples) = every 2nd frame; calm = every 4th frame!
    projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projScreen);
    if (frustum.intersectsBox(court.waterBounds)) {
      const busy = Boolean(glide || works.flying || stillSettling || court.hasActiveRipple());
      const interval = busy ? 2 : 4;
      if (reflectTick % interval === 0) {
        const size = court.reflect(renderer, scene, camera);
        lastReflectCalls = renderer.info.render.calls;
        perf.reflectW = size.w;
        perf.reflectH = size.h;
      }
      reflectTick++;
    } else {
      lastReflectCalls = 0;
    }

    renderer.render(scene, camera);
    perf.mainCalls = renderer.info.render.calls;
    perf.reflectCalls = lastReflectCalls;
    perf.triangles = renderer.info.render.triangles;

    if (unfolded) callbacks.onTriggerOrigamiSlip();

    const keepGoing =
      idle ||
      Boolean(glide) ||
      works.flying ||
      works.isAnimating ||
      court.isAnimating ||
      auto ||
      stillSettling ||
      court.hasActiveRipple();
    if (!dialog.open && keepGoing) {
      frame = requestAnimationFrame(draw);
    }
  }

  element('enter-btn').addEventListener('click', () => {
    audio.play('water');
    court.triggerRipple(0, 6.2, 1.0);
    travel(0);
  });
  element('open-cur').addEventListener('click', openCurrent);
  element('prev').addEventListener('click', () => move(-1));
  element('next').addEventListener('click', () => move(1));
  element('zoom').addEventListener('click', () => travel(index, 1 - zoom));
  element('idle').addEventListener('click', () => {
    idle = !idle;
    if (!idle) {
      if (glide) pose = glide.end;
      glide = null;
      auto = false;
    }
    updateLabels();
    requestFrame();
  });
  element('light').addEventListener('click', () => {
    dusk = !dusk;
    root.dataset.dusk = String(dusk);
    updateLabels();
    dialog.close();
    requestFrame();
  });
  element('auto').addEventListener('click', () => {
    auto = !auto;
    dialog.close();
    if (auto) travel((index + 1) % stops, 0, true);
    else updateLabels();
  });
  soundBtn?.addEventListener('click', () => {
    audio.setMuted(!audio.isMuted());
    if (!audio.isMuted()) audio.play('tick');
    updateLabels();
  });
  dirButtons.forEach(button => button.addEventListener('click', () => {
    dialog.close();
    travel(Number(button.dataset.dirStop));
  }));
  dialog.addEventListener('close', () => {
    last = 0;
    requestFrame();
  });

  // Smooth debounced wheel / trackpad navigation for desktop
  canvas.addEventListener('wheel', e => {
    if (dialog.open || works.flying) return;
    const dominant = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(dominant) < 18) return;
    if (e.timeStamp - lastWheelAt < 650) return;
    lastWheelAt = e.timeStamp;
    if (index < 0 && dominant > 0) travel(0);
    else if (index >= 0) move(dominant > 0 ? 1 : -1);
  }, { passive: true });

  const ray = new THREE.Raycaster();
  const point = new THREE.Vector2();
  const targets = [...court.scrolls, ...works.pieces, court.sunOrb];

  function setRay(e: PointerEvent) {
    point.set(2 * e.clientX / canvas.clientWidth - 1, 1 - 2 * e.clientY / canvas.clientHeight);
    ray.setFromCamera(point, camera);
  }

  function hit(e: PointerEvent) {
    setRay(e);
    let item: THREE.Object3D | null = ray.intersectObjects(targets, true)[0]?.object;
    while (item && !item.userData.year && !item.userData.sunOrb && item.userData.index === undefined) {
      item = item.parent;
    }
    return item?.userData;
  }

  function hitWater(e: PointerEvent): { x: number; z: number } | null {
    setRay(e);
    if (ray.ray.direction.y >= -0.001) return null;
    const dist = -ray.ray.origin.y / ray.ray.direction.y;
    if (dist < 0.3 || dist > 42) return null;
    const x = ray.ray.origin.x + ray.ray.direction.x * dist;
    const z = ray.ray.origin.z + ray.ray.direction.z * dist;
    if (Math.abs(x) <= 3.7 && z >= -12.2 && z <= 12.0) return { x, z };
    return null;
  }

  let press: {
    id: number;
    x: number;
    lastX: number;
    y: number;
    at: number;
    pan: number;
    tilt: number;
    spinIndex: number;
  } | null = null;

  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || works.flying) return;
    const startHit = index >= 0 ? hit(e) : null;
    const spinIndex = startHit?.index === index && index !== 9 ? index : -1;
    press = {
      id: e.pointerId,
      x: e.clientX,
      lastX: e.clientX,
      y: e.clientY,
      at: e.timeStamp,
      pan: targetPan,
      tilt: targetTilt,
      spinIndex,
    };
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', e => {
    if (!press) {
      if (e.pointerType === 'mouse' && !isCoarse && !reduced.matches) {
        parallaxX = (0.5 - e.clientX / Math.max(1, canvas.clientWidth)) * 0.042;
        parallaxY = (0.5 - e.clientY / Math.max(1, canvas.clientHeight)) * 0.024;
        if (e.timeStamp - lastHoverCheck > 45) {
          lastHoverCheck = e.timeStamp;
          canvas.classList.toggle('is-hover', Boolean(hit(e) || hitWater(e)));
        }
        requestFrame();
      }
      return;
    }
    if (press.id !== e.pointerId) return;
    if (index < 0) {
      if (e.timeStamp - lastTrailRipple > 110) {
        const w = hitWater(e);
        if (w) {
          lastTrailRipple = e.timeStamp;
          court.triggerRipple(w.x, w.z, 0.65);
          requestFrame();
        }
      }
      return;
    }
    if (press.spinIndex >= 0) {
      const dx = e.clientX - press.lastX;
      press.lastX = e.clientX;
      works.turnBy(press.spinIndex, dx * 0.0085);
      requestFrame();
      return;
    }
    targetPan = clamp(press.pan + (e.clientX - press.x) * .0048, -1.1, 1.1);
    targetTilt = clamp(press.tilt + (e.clientY - press.y) * .0032, -.55, .82);
    requestFrame();
  });

  canvas.addEventListener('lostpointercapture', () => { press = null; });

  canvas.addEventListener('pointerup', e => {
    if (!press || e.pointerId !== press.id) return;
    const { x, y, at, spinIndex } = press;
    press = null;
    const dx = e.clientX - x;
    const dy = e.clientY - y;

    if (Math.hypot(dx, dy) < 12) {
      const item = hit(e);
      if (item?.sunOrb) {
        court.pokeSun();
        court.triggerRipple(0, -7.45, 1.25);
        audio.play('gong');
        requestFrame();
        return;
      }
      if (item?.year) {
        if (typeof item.scrollIdx === 'number') court.pokeScroll(item.scrollIdx);
        audio.play('paper');
        callbacks.onOpenSlot('archive', { year: item.year });
        return;
      }
      if (item?.index === index) {
        if (index !== 9 && lastTap.index === index && e.timeStamp - lastTap.at < 360) {
          lastTap = { index: -99, at: 0 };
          openCurrent();
          return;
        }
        lastTap = { index, at: e.timeStamp };
        const sound = works.interact(index);
        if (sound) audio.play(sound);
        else openCurrent();
        requestFrame();
        return;
      }
      if (item?.index !== undefined) {
        travel(item.index);
        return;
      }
      const waterHit = hitWater(e);
      if (waterHit) {
        court.triggerRipple(waterHit.x, waterHit.z, 1.08);
        audio.play('water');
        requestFrame();
        return;
      }
      if (index < 0) {
        audio.play('water');
        travel(0);
      } else {
        targetPan = 0;
        targetTilt = 0;
        works.resetTurn(index);
        requestFrame();
      }
    } else if (spinIndex < 0 && index >= 0 && Math.abs(dx) > Math.max(58, Math.abs(dy) * 1.38) && e.timeStamp - at < 435) {
      move(dx > 0 ? -1 : 1);
    } else if (auto) {
      auto = false;
      updateLabels();
    }
  });

  window.addEventListener('keydown', e => {
    if (dialog.open || lost || works.flying || e.metaKey || e.altKey || e.ctrlKey) return;
    if (e.key === 'Enter' && !(e.target as Element).closest('button, a')) {
      if (index < 0) travel(0);
      else openCurrent();
      return;
    }
    if (index < 0) return;
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': move(-1); break;
      case 'ArrowRight': case 'KeyD': move(1); break;
      case 'ArrowUp': case 'KeyW': travel(index, 1); break;
      case 'ArrowDown': case 'KeyS': travel(index); break;
      case 'Escape': travel(-1); break;
      default: return;
    }
    e.preventDefault();
  });

  reduced.addEventListener('change', () => {
    idle = !reduced.matches;
    auto = false;
    if (glide) pose = glide.end;
    glide = null;
    updateLabels();
    requestFrame();
  });
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    lost = true;
    root.classList.remove('is-ready');
    root.classList.add('is-fallback');
    dialog.close();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    root.classList.remove('is-fallback');
    root.classList.add('is-ready');
    resize();
  });
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', requestFrame);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    requestFrame();
  });
  updateLabels();
  if (canvas.clientWidth && canvas.clientHeight) {
    applyDpr();
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    pose = framing(index, camera.aspect, zoom);
    glide = null;
    draw(performance.now());
  } else {
    resize();
  }
  root.classList.remove('is-fallback');
  root.classList.add('is-ready');
  root.querySelector('.tour-boot')?.setAttribute('aria-hidden', 'true');

  return {
    launchOrigami() {
      auto = false;
      zoom = 0;
      updateLabels();
      if (reduced.matches || !idle) callbacks.onTriggerOrigamiSlip();
      else {
        pan = tilt = targetPan = targetTilt = 0;
        pose = framing(index, camera.aspect);
        glide = null;
        audio.play('paper');
        works.fly();
        requestFrame();
      }
    },
  };
}
