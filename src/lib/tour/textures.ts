import * as THREE from 'three';
import type { ArchiveYearSummary } from './floorplan';

const FONT_MONO = 'Menlo, Consolas, monospace';
const BOOK = 'Georgia, "Songti SC", serif';

export function paper(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function randomSequence(seed: number) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223;
    return (seed >>> 0) / 4294967296;
  };
}

export function noiseMap() {
  const size = 256;
  const rand = randomSequence(157);
  // Build raw fine grain (R), low-frequency blurred wash (G), and medium speckle (B)
  const rawWash = new Float32Array(size * size);
  const fine = new Float32Array(size * size);
  const coarse = new Float32Array(16 * 16);
  for (let i = 0; i < fine.length; i++) {
    fine[i] = rand();
    rawWash[i] = rand();
  }
  for (let i = 0; i < coarse.length; i++) coarse[i] = rand();

  // 2-pass wrap-around box blur on rawWash for soft plaster tonal variation
  const tmp = new Float32Array(size * size);
  const blur = (src: Float32Array, dst: Float32Array, r: number) => {
    const win = r * 2 + 1;
    for (let y = 0; y < size; y++) {
      let acc = 0;
      const row = y * size;
      for (let k = -r; k <= r; k++) acc += src[row + ((k + size) % size)];
      for (let x = 0; x < size; x++) {
        dst[row + x] = acc / win;
        acc += src[row + ((x + r + 1) % size)] - src[row + ((x - r + size) % size)];
      }
    }
    for (let x = 0; x < size; x++) {
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += dst[((k + size) % size) * size + x];
      for (let y = 0; y < size; y++) {
        src[y * size + x] = acc / win;
        acc += dst[((y + r + 1) % size) * size + x] - dst[((y - r + size) % size) * size + x];
      }
    }
  };
  blur(rawWash, tmp, 6);
  blur(rawWash, tmp, 6);

  const texture = paper(size, size, c => {
    const data = c.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      const cy = (y / size) * 16;
      const y0 = Math.floor(cy) % 16;
      const y1 = (y0 + 1) % 16;
      const fy = cy - Math.floor(cy);
      for (let x = 0; x < size; x++) {
        const cx = (x / size) * 16;
        const x0 = Math.floor(cx) % 16;
        const x1 = (x0 + 1) % 16;
        const fx = cx - Math.floor(cx);
        const top = coarse[y0 * 16 + x0] * (1 - fx) + coarse[y0 * 16 + x1] * fx;
        const bot = coarse[y1 * 16 + x0] * (1 - fx) + coarse[y1 * 16 + x1] * fx;
        const med = top * (1 - fy) + bot * fy;
        const idx = y * size + x;
        const p = idx * 4;
        data.data[p] = fine[idx] * 255;
        data.data[p + 1] = Math.min(255, Math.max(0, (rawWash[idx] - 0.5) * 3.2 + 0.5) * 255);
        data.data[p + 2] = med * 255;
        data.data[p + 3] = 255;
      }
    }
    c.putImageData(data, 0, 0);
  });
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 1;
  return texture;
}

// Each ridge has its own silhouette and a wash that disappears into the mist.
export function landscape() {
  const random = randomSequence(85);
  return paper(2048, 1024, c => {
    const sky = c.createLinearGradient(0, 0, 0, 950);
    sky.addColorStop(0, '#b8c6c5');
    sky.addColorStop(.56, '#fff6e2');
    sky.addColorStop(1, '#fffdef');
    c.fillStyle = sky;
    c.fillRect(0, 0, 2048, 1024);
    for (let layer = 0; layer < 6; layer++) {
      c.beginPath();
      c.moveTo(0, 1024);
      const waves = Array.from({ length: 9 }, () => random() * 6.28);
      for (let x = 0; x <= 2048; x++) {
        let y = 731 + 46 * layer - Math.abs(x - 1024) * .17;
        waves.forEach((phase, i) => {
          y += Math.sin((x / 96) * 2.14 ** i + phase) * 60 * .51 ** i;
        });
        c.lineTo(x, y - random() * 4);
      }
      c.lineTo(2048, 1024);
      const haze = c.createLinearGradient(0, 575 + 58 * layer, 0, 793 + layer * 54);
      haze.addColorStop(0, ['#e8ddd0', '#c1c3b9', '#99aaa6', '#88938b', '#586763', '#384643'][layer]);
      haze.addColorStop(1, '#f6f0dd');
      c.fillStyle = haze;
      c.fill();
    }
  });
}

export function yearScroll(group: ArchiveYearSummary) {
  return paper(512, 1344, c => {
    c.fillStyle = '#fff5dc';
    c.fillRect(0, 0, 512, 1344);
    c.fillStyle = '#292820';
    c.font = '176px ' + BOOK;
    c.textAlign = 'center';
    c.fillText(group.year, 256, 285);
    c.fillStyle = '#ad4d2c';
    c.fillRect(236, 358, 40, 40);
    c.fillStyle = '#393128';
    c.font = '24px ' + FONT_MONO;
    c.fillText(group.count + '   /   NOTES', 256, 1182);
    c.fillRect(48, 1110, 416, 2);
    c.font = '26px ' + BOOK;
    group.posts.slice(0, 8).forEach((post, i) => {
      const title = post.title.replace(/^\[原\]\s*/, '');
      c.fillText(title.length > 14 ? title.slice(0, 13) + '…' : title, 256, 533 + i * 65, 416);
    });
  });
}

export function radioFace() {
  return paper(1536, 672, c => {
    c.fillStyle = '#e5d9bd';
    c.fillRect(0, 0, 1536, 672);
    for (let y = -16; y <= 16; y++) {
      for (let x = -16; x <= 16; x++) {
        if (Math.hypot(x, y) > 15.8) continue;
        c.beginPath();
        c.arc(366 + x * 17.4, 336 + y * 17.4, 6.1, 0, Math.PI * 2);
        c.fillStyle = '#332a20';
        c.fill();
      }
    }
    c.fillStyle = '#28231e';
    c.font = 'italic 58px ' + BOOK;
    c.fillText('Laugh', 743, 106);
    c.font = '24px ' + FONT_MONO;
    c.fillText('M   /   01      FM', 1143, 94);
    const glass = c.createLinearGradient(0, 159, 0, 339);
    glass.addColorStop(0, '#191b19');
    glass.addColorStop(.7, '#504638');
    glass.addColorStop(1, '#211e1d');
    c.fillStyle = glass;
    c.fillRect(742, 158, 705, 177);
    c.fillStyle = '#ffdfa3';
    for (let i = 0; i <= 100; i++) {
      const x = 780 + i * 6.27;
      c.fillRect(x, 188, 2, i % 10 === 0 ? 48 : i % 5 === 0 ? 31 : 18);
      if (i % 20 === 0) c.fillText(String(88 + i / 5), x - 17, 290);
    }
    c.fillStyle = '#504032';
    c.fillText('VOL', 744, 549);
    c.fillText('TUNE', 1336, 549);
  });
}

export function createQuotaDisplayController() {
  const texture = paper(768, 400, () => {});
  const c = texture.image.getContext('2d')!;
  const providers = [
    { name: 'CLAUDE', pct: 68, note: '5h 滚动 · 1h42m 后回满' },
    { name: 'CODEX', pct: 41, note: '周额度池 · 余量充裕' },
    { name: 'KIMI', pct: 24, note: '5h/周/月三闸 · 低负载' },
    { name: 'GLM', pct: 53, note: '套餐端点 · 本地脱敏' },
    { name: 'GROK', pct: 15, note: '按需启用 · 热重载' },
  ];
  let active = 0;
  function paint() {
    c.fillStyle = '#13201d';
    c.fillRect(0, 0, 768, 400);
    c.fillStyle = '#add9ba';
    c.font = '22px ' + FONT_MONO;
    c.fillText('llm-usage         /      LOCAL       05', 44, 55);
    providers.forEach((p, i) => {
      const y = 122 + i * 52;
      const isSel = i === active;
      if (isSel) {
        c.fillStyle = 'rgba(173, 217, 186, 0.14)';
        c.fillRect(30, y - 28, 708, 40);
      }
      c.fillStyle = isSel ? '#e4ffe2' : '#96bfa0';
      c.fillText(isSel ? '> ' + p.name : p.name, 42, y);
      c.fillText(p.pct + '%', 656, y);
      for (let j = 0; j < 40; j++) {
        c.fillStyle = j < p.pct * .4 ? (isSel ? '#d6ffc8' : '#80b08a') : '#2a3c38';
        c.fillRect(194 + j * 11, y - 19, 7, 18);
      }
    });
    c.fillStyle = '#92b89a';
    c.font = '18px ' + FONT_MONO;
    c.fillText(providers[active].note, 44, 378);
    c.fillStyle = '#0c1d1a44';
    for (let i = 0; i < 400; i += 4) c.fillRect(0, i, 768, 1);
    texture.needsUpdate = true;
  }
  paint();
  return {
    texture,
    cycle() {
      active = (active + 1) % providers.length;
      paint();
      return providers[active];
    },
  };
}

export function createRssFolioController() {
  const texture = paper(512, 704, () => {});
  const c = texture.image.getContext('2d')!;
  const modes = [
    { label: '原文', title: 'Feed', sub: 'chrome-rss  /  ORIGINAL', accent: '#314749', dot: '#dc643f' },
    { label: 'AI 摘要', title: 'Brief', sub: 'chrome-rss  /  SUMMARY', accent: '#27443d', dot: '#c89b4b' },
    { label: '双语对照', title: 'Pair', sub: 'chrome-rss  /  BILINGUAL', accent: '#2e3e58', dot: '#b65031' },
  ];
  let idx = 0;
  function paint() {
    const m = modes[idx];
    c.fillStyle = '#f7efd9';
    c.fillRect(0, 0, 512, 704);
    c.fillStyle = '#292924';
    c.font = 'italic 104px ' + BOOK;
    c.fillText(m.title, 38, 145);
    c.fillRect(42, 207, 428, 2);
    c.font = '21px ' + FONT_MONO;
    c.fillText(m.sub, 40, 255);
    c.fillStyle = m.accent;
    c.fillRect(42, 289, 428, 181);
    c.fillStyle = m.dot;
    c.beginPath();
    c.arc(idx === 1 ? 168 : 312, 375, 58, 0, 2 * Math.PI);
    c.fill();
    c.fillStyle = '#292924';
    const rand = randomSequence(273 + idx * 17);
    if (idx === 1) {
      for (let i = 0; i < 3; i++) {
        c.fillStyle = '#b65031';
        c.fillRect(42, 512 + i * 48, 12, 12);
        c.fillStyle = '#292924';
        c.fillRect(68, 515 + i * 48, 360 - i * 40, 6);
        c.fillRect(68, 531 + i * 48, 280 - i * 24, 4);
      }
    } else if (idx === 2) {
      for (let i = 0; i < 7; i++) {
        c.fillStyle = '#5c554b';
        c.fillRect(42, 505 + i * 25, 192, 4);
        c.fillStyle = '#292924';
        c.fillRect(268, 505 + i * 25, 198, 5);
      }
    } else {
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 11; i++) c.fillRect(42 + k * 220, 503 + i * 13, 120 + rand() * 82, 3);
      }
    }
    texture.needsUpdate = true;
  }
  paint();
  return {
    texture,
    cycle() {
      idx = (idx + 1) % modes.length;
      paint();
      return { label: modes[idx].label };
    },
  };
}

export function createCertSheetController() {
  const texture = paper(512, 704, () => {});
  const c = texture.image.getContext('2d')!;
  const praises = [
    '稳，这题是送分题。',
    'context: fork 隔离得干净。',
    '400 不重试，细节到位。',
    '独立审查，满分通关。',
  ];
  const answers = [1, 2, 2, 0, 1, 3, 2, 0];
  let filled = 4;
  function paint() {
    c.fillStyle = '#f9f3e4';
    c.fillRect(0, 0, 512, 704);
    c.fillStyle = '#292924';
    c.font = 'italic 110px ' + BOOK;
    c.fillText('Sheet', 38, 145);
    c.fillRect(42, 207, 428, 2);
    c.font = '22px ' + FONT_MONO;
    c.fillText('Claude   /   2B', 40, 255);
    c.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const y = 309 + 44 * i;
      c.fillStyle = '#292924';
      c.fillText('0' + (i + 1), 42, y + 7);
      const isMarked = i < filled;
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        c.ellipse(139 + j * 86, y, 23, 12, 0, 0, Math.PI * 2);
        if (isMarked && j === answers[i]) c.fill();
        else c.stroke();
      }
      if (isMarked) {
        c.strokeStyle = '#b7371e';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(436, y - 2);
        c.lineTo(446, y + 8);
        c.lineTo(466, y - 10);
        c.stroke();
        c.strokeStyle = '#292924';
        c.lineWidth = 2;
      }
    }
    texture.needsUpdate = true;
  }
  paint();
  return {
    texture,
    markNext() {
      filled = filled >= 8 ? 1 : filled + 1;
      paint();
      return { qNum: filled, praise: praises[(filled - 1) % praises.length] };
    },
  };
}

export function folio(variant: number) {
  return paper(512, 704, c => {
    c.fillStyle = ['#f7efd9', '#b65031', '#abc0be', '#f1dfc3', '#f9f3e4'][variant];
    c.fillRect(0, 0, 512, 704);
    c.fillStyle = variant === 1 ? '#fff7dc' : '#292924';
    c.font = 'italic 110px ' + BOOK;
    c.fillText(['Feed', 'I', 'II', 'Sift', 'Sheet'][variant], 38, 145);
    c.fillRect(42, 207, 428, 2);
    c.font = '22px ' + FONT_MONO;
    c.fillText(['chrome-rss', 'Archive', 'Later', 'Keep   /   03', 'Claude   /   2B'][variant], 40, 255);
    const rand = randomSequence(273);
    if (variant === 0) {
      c.fillStyle = '#314749';
      c.fillRect(42, 289, 428, 181);
      c.fillStyle = '#dc643f';
      c.beginPath();
      c.arc(312, 375, 58, 0, 2 * Math.PI);
      c.fill();
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 11; i++) c.fillRect(42 + k * 220, 503 + i * 13, 120 + rand() * 82, 3);
      }
    } else if (variant === 4) {
      c.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const y = 309 + 44 * i;
        c.fillText('0' + (i + 1), 42, y + 7);
        const answer = Math.floor(rand() * 4);
        for (let j = 0; j < 4; j++) {
          c.beginPath();
          c.ellipse(139 + j * 86, y, 23, 12, 0, 0, Math.PI * 2);
          if (j === answer) c.fill();
          else c.stroke();
        }
      }
    } else {
      c.lineWidth = 2;
      for (let i = 0; i < 23; i++) {
        c.beginPath();
        c.arc(263, 455 + i * 4.4, 130 - i * 2, 0, Math.PI * 2);
        c.stroke();
      }
    }
  });
}

export interface LiveCanvasTexture {
  texture: THREE.CanvasTexture;
  update: (t: number, dt: number) => void;
  fireManual: () => number;
}

export function createTankLcdController(): LiveCanvasTexture {
  const texture = paper(320, 224, () => {});
  const ctx = texture.image.getContext('2d')!;

  let tankX = 160;
  let dir = 1;
  let fireTimer = 0;
  let score = 0;
  let shells: Array<{ x: number; y: number }> = [];
  let sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number }> = [];
  const bricks: Array<{ x: number; y: number; alive: boolean }> = [];

  function resetBricks() {
    bricks.length = 0;
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 7; col++) {
        bricks.push({ x: 24 + col * 40, y: 26 + r * 24, alive: true });
      }
    }
  }
  resetBricks();

  let acc = 0;
  function render() {
    ctx.fillStyle = '#dce3d2';
    ctx.fillRect(0, 0, 320, 224);

    // Pixel matrix dots
    ctx.fillStyle = 'rgba(34, 48, 28, 0.12)';
    for (let x = 8; x < 320; x += 16) {
      for (let y = 8; y < 224; y += 16) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // HUD
    ctx.fillStyle = '#22301c';
    ctx.font = `700 14px ${FONT_MONO}`;
    ctx.fillText('STEEL DAWN', 12, 16);
    ctx.fillText(`SCORE ${String(score).padStart(3, '0')}`, 216, 16);

    // Bricks
    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = '#22301c';
      ctx.fillRect(b.x, b.y, 32, 16);
      ctx.fillStyle = '#dce3d2';
      ctx.fillRect(b.x + 2, b.y + 6, 28, 2);
    }

    // Pixel explosion sparks
    for (const sp of sparks) {
      ctx.globalAlpha = Math.max(0, sp.life);
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 4, 4);
    }
    ctx.globalAlpha = 1;

    // Shells
    ctx.fillStyle = '#22301c';
    for (const s of shells) {
      ctx.fillRect(Math.round(s.x) - 3, Math.round(s.y) - 6, 6, 12);
    }

    // Tank
    const tx = Math.round(tankX);
    ctx.fillRect(tx - 18, 180, 36, 18);
    ctx.fillRect(tx - 24, 182, 6, 18);
    ctx.fillRect(tx + 18, 182, 6, 18);
    ctx.fillRect(tx - 9, 171, 18, 10);
    ctx.fillRect(tx - 3, 155, 6, 18);

    texture.needsUpdate = true;
  }

  render();
  return {
    texture,
    update(_t: number, dt: number) {
      acc += dt;
      if (acc < 0.05) return;
      const step = Math.min(0.1, acc);
      acc = 0;

      tankX += dir * 48 * step;
      if (tankX > 270) dir = -1;
      if (tankX < 50) dir = 1;

      fireTimer += step;
      if (fireTimer > 0.72) {
        fireTimer = 0;
        shells.push({ x: tankX, y: 152 });
      }

      for (const s of shells) {
        s.y -= 140 * step;
        for (const b of bricks) {
          if (b.alive && s.x >= b.x && s.x <= b.x + 32 && s.y >= b.y && s.y <= b.y + 16) {
            b.alive = false;
            s.y = -40;
            score += 10;
            for (let k = 0; k < 6; k++) {
              const ang = (k / 6) * Math.PI * 2 + Math.random() * 0.5;
              const spd = 28 + Math.random() * 52;
              sparks.push({ x: b.x + 16, y: b.y + 8, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1 });
            }
            break;
          }
        }
      }
      for (const sp of sparks) {
        sp.x += sp.vx * step;
        sp.y += sp.vy * step;
        sp.life -= step * 2.4;
      }
      sparks = sparks.filter(sp => sp.life > 0);
      shells = shells.filter((s) => s.y > -20);
      if (bricks.every((b) => !b.alive)) resetBricks();
      render();
    },
    fireManual() {
      shells.push({ x: tankX - 6, y: 152 }, { x: tankX + 6, y: 140 });
      render();
      return score;
    },
  };
}
