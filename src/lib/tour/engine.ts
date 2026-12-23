import * as THREE from 'three';
import { GUIDED_STOPS, framing, type ArchiveYearSummary, type Pose, type SlotId } from './floorplan';
import { buildMuseumArchitecture } from './architecture';
import { buildMuseumSculptures } from './sculptures';

interface Callbacks {
  onOpenSlot: (slot: SlotId, options?: { year?: string }) => void;
  onTriggerOrigamiSlip: () => void;
}

export function mountTourEngine(years: ArchiveYearSummary[], callbacks: Callbacks) {
  const element = (id: string) => document.getElementById('tour-' + id)!;
  const root = element('app');
  const canvas = element('canvas') as HTMLCanvasElement;
  const dialog = element('dialog') as HTMLDialogElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ context, canvas, antialias: true });
  const camera = new THREE.PerspectiveCamera(50, 1, .045, 78);
  const scene = new THREE.Scene();
  const court = buildMuseumArchitecture(scene, years);
  const works = buildMuseumSculptures(court.pedestals);
  const stops = GUIDED_STOPS.length;
  const dirButtons = document.querySelectorAll<HTMLButtonElement>('[data-dir-stop]');
  const clamp = THREE.MathUtils.clamp;
  const lerp = THREE.MathUtils.lerp;
  let index = -1;
  let idle = !reduced.matches;
  let dusk = false;
  let auto = false;
  let seconds = 0;
  let elapsed = 0;
  let zoom = 0;
  let pan = 0;
  let tilt = 0;
  let pose = framing(index, 1);
  let glide: { start: Pose; end: Pose; duration: number; time: number } | null = null;
  let frame = 0;
  let last = 0;
  let changed = true;
  let lost = false;

  function updateLabels() {
    const stop = GUIDED_STOPS[index];
    root.dataset.view = stop ? 'gallery' : 'entrance';
    element('curtain').inert = Boolean(stop);
    element('hud').hidden = !stop;
    element('idle').textContent = idle ? '暂停动效' : '继续动效';
    element('auto').textContent = auto ? '停止导览' : '自动导览';
    element('light').textContent = dusk ? '切换晴昼' : '切换暮色';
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
    changed = true;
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
    pan = tilt = 0;
    if (reduced.matches || !idle) {
      glide = null;
      pose = end;
    } else {
      const distance = Math.hypot(start.x - end.x, start.z - end.z);
      glide = { start, end, time: 0, duration: same ? .68 : 1.18 + Math.min(.94, distance / 15) };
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, Math.sqrt(2400000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    pose = framing(index, camera.aspect, zoom);
    glide = null;
    requestFrame();
  }

  function draw(now: number) {
    frame = 0;
    if (document.hidden || dialog.open || lost) return;
    // Keep the still installation inexpensive, with full frame rate for touch
    // or camera moves. Paused and reduced-motion views render on demand.
    const moving = glide || works.flying;
    if (!changed && !moving && now - last < 1000 / 30 - 1) {
      frame = requestAnimationFrame(draw);
      return;
    }
    // A throttled tab can get one frame per second. The tour and the paper
    // fold follow wall time. Only the tank simulation limits its own step.
    const dt = last ? Math.max(0, (now - last) / 1000) : 0;
    last = now;
    changed = false;
    if (idle) elapsed += dt;
    if (glide) {
      const { start, end, duration } = glide;
      glide.time += dt;
      const t = clamp(glide.time / duration, 0, 1);
      const f = t * t * t * (10 + t * (-15 + t * 6));
      for (const key of Object.keys(start) as (keyof Pose)[]) pose[key] = lerp(start[key], end[key], f);
      pose.y += Math.sin(Math.PI * f) * .098;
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
    court.update(elapsed, dusk ? 1 : 0);
    const unfolded = works.update(elapsed, idle || works.flying ? dt : 0, index, camera);
    if (pose.z < 12 || Math.cos(camera.rotation.y) > -.4) court.reflect(renderer, scene, camera);
    renderer.render(scene, camera);
    if (unfolded) callbacks.onTriggerOrigamiSlip();
    if (!dialog.open && (idle || glide || works.flying || auto)) frame = requestAnimationFrame(draw);
  }

  element('enter-btn').addEventListener('click', () => travel(0));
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
  dirButtons.forEach(button => button.addEventListener('click', () => {
    dialog.close();
    travel(Number(button.dataset.dirStop));
  }));
  dialog.addEventListener('close', () => {
    last = 0;
    requestFrame();
  });

  const ray = new THREE.Raycaster();
  const point = new THREE.Vector2();
  const targets = [...court.scrolls, ...works.pieces];
  function hit(e: PointerEvent) {
    point.set(2 * e.clientX / canvas.clientWidth - 1, 1 - 2 * e.clientY / canvas.clientHeight);
    ray.setFromCamera(point, camera);
    let item: THREE.Object3D | null = ray.intersectObjects(targets, true)[0]?.object;
    while (item && !item.userData.year && item.userData.index === undefined) item = item.parent;
    return item?.userData;
  }

  let press: { id: number; x: number; y: number; at: number; pan: number; tilt: number } | null = null;
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || works.flying) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, pan, tilt };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!press) {
      if (e.pointerType === 'mouse') canvas.classList.toggle('is-hover', Boolean(hit(e)));
      return;
    }
    if (press.id !== e.pointerId || index < 0) return;
    pan = press.pan + (e.clientX - press.x) * .0047;
    tilt = clamp(press.tilt + (e.clientY - press.y) * .003, -.57, .88);
    requestFrame();
  });
  canvas.addEventListener('lostpointercapture', () => { press = null; });
  canvas.addEventListener('pointerup', e => {
    if (!press || e.pointerId !== press.id) return;
    const { x, y, at } = press;
    press = null;
    const dx = e.clientX - x;
    const dy = e.clientY - y;
    if (index < 0) { travel(0); return; }
    if (Math.hypot(dx, dy) < 9) {
      const item = hit(e);
      if (item?.year) callbacks.onOpenSlot('archive', { year: item.year });
      else if (item?.index === index) openCurrent();
      else if (item?.index !== undefined) travel(item.index);
      else travel(index, zoom);
    } else if (Math.abs(dx) > Math.max(58, Math.abs(dy) * 1.38) && e.timeStamp - at < 435) {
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
    dialog.close();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    root.classList.add('is-ready');
    resize();
  });
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', requestFrame);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    requestFrame();
  });
  root.classList.add('is-ready');
  updateLabels();
  resize();
  return {
    launchOrigami() {
      auto = false;
      zoom = 0;
      updateLabels();
      if (reduced.matches || !idle) callbacks.onTriggerOrigamiSlip();
      else {
        pan = tilt = 0;
        pose = framing(index, camera.aspect);
        glide = null;
        works.fly();
        requestFrame();
      }
    },
  };
}
