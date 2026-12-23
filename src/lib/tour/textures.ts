import * as THREE from 'three';
import type { AtmosphereMode } from './floorplan';

const FONT_SANS = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif';
const FONT_MONO = '"SF Mono", ui-monospace, Menlo, Consolas, monospace';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createFloorStoneTexture(mode: AtmosphereMode): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);

  const palettes: Record<AtmosphereMode, { base: string; alt: [string, string]; line: string; speck: string }> = {
    daylight: {
      base: '#efebe2',
      alt: ['#f3f0e8', '#eae5da'],
      line: 'rgba(24, 22, 18, 0.14)',
      speck: 'rgba(24, 22, 18, 0.03)',
    },
    golden: {
      base: '#e8dcc7',
      alt: ['#efe3cf', '#e1d3ba'],
      line: 'rgba(66, 42, 16, 0.18)',
      speck: 'rgba(92, 58, 20, 0.035)',
    },
    blueprint: {
      base: '#112a4d',
      alt: ['#133056', '#0e2545'],
      line: 'rgba(168, 212, 255, 0.24)',
      speck: 'rgba(168, 212, 255, 0.04)',
    },
  };

  const p = palettes[mode];
  ctx.fillStyle = p.base;
  ctx.fillRect(0, 0, size, size);

  // Staggered ashlar limestone blocks
  const rows = 4;
  const rowH = size / rows;
  const tileW = size / 2;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : tileW / 2;
    for (let col = -1; col <= 2; col++) {
      const x = col * tileW + offset;
      const y = r * rowH;
      ctx.fillStyle = (r + col) % 2 === 0 ? p.alt[0] : p.alt[1];
      ctx.fillRect(x + 2, y + 2, tileW - 4, rowH - 4);
      ctx.strokeStyle = p.line;
      ctx.lineWidth = mode === 'blueprint' ? 1.6 : 1.3;
      ctx.strokeRect(x + 0.5, y + 0.5, tileW - 1, rowH - 1);
    }
  }

  // Blueprint drafting sub-grid or paper micro-speckle
  if (mode === 'blueprint') {
    ctx.strokeStyle = 'rgba(168, 212, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = p.speck;
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 650; i++) {
      ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }
  }

  const tex = finalizeTexture(c, true);
  tex.repeat.set(9, 12);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, 'rgba(24, 22, 18, 0.30)');
  g.addColorStop(0.45, 'rgba(24, 22, 18, 0.13)');
  g.addColorStop(0.78, 'rgba(24, 22, 18, 0.03)');
  g.addColorStop(1, 'rgba(24, 22, 18, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(c);
}

export function createSunbeamTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  const gV = ctx.createLinearGradient(0, 0, 0, 256);
  gV.addColorStop(0, 'rgba(255, 250, 232, 0.0)');
  gV.addColorStop(0.18, 'rgba(255, 250, 232, 0.42)');
  gV.addColorStop(0.65, 'rgba(255, 248, 225, 0.18)');
  gV.addColorStop(1, 'rgba(255, 248, 225, 0.0)');
  ctx.fillStyle = gV;
  ctx.fillRect(0, 0, 128, 256);

  // Horizontal feathering
  ctx.globalCompositeOperation = 'destination-in';
  const gH = ctx.createLinearGradient(0, 0, 128, 0);
  gH.addColorStop(0, 'rgba(0,0,0,0)');
  gH.addColorStop(0.28, 'rgba(0,0,0,1)');
  gH.addColorStop(0.72, 'rgba(0,0,0,1)');
  gH.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gH;
  ctx.fillRect(0, 0, 128, 256);

  return finalizeTexture(c);
}

export function createDustSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size * 0.46);
  g.addColorStop(0, 'rgba(255, 252, 236, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 242, 200, 0.42)');
  g.addColorStop(1, 'rgba(255, 242, 200, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(c);
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let cur = '';
  for (const ch of chars) {
    const next = cur + ch;
    if (ctx.measureText(next).width > maxWidth && cur.length > 0) {
      lines.push(cur);
      if (lines.length >= maxLines) return lines;
      cur = ch;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function createPlaqueTexture(
  title: string,
  subtitle: string,
  accent: string,
  detailLines: string[] = [],
  opts: { w?: number; h?: number; bg?: string } = {},
): THREE.CanvasTexture {
  const w = opts.w ?? 512;
  const h = opts.h ?? (detailLines.length > 0 ? 320 : 220);
  const [c, ctx] = makeCanvas(w, h);

  ctx.fillStyle = opts.bg ?? '#fcfbf8';
  ctx.fillRect(0, 0, w, h);

  // Subtle inner frame & accent bar
  ctx.strokeStyle = 'rgba(24, 22, 18, 0.85)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = accent;
  ctx.fillRect(26, 26, 68, 8);

  ctx.fillStyle = '#181715';
  ctx.textBaseline = 'top';
  ctx.font = `700 ${detailLines.length > 0 ? 52 : 54}px ${FONT_SANS}`;
  ctx.fillText(title, 26, 48, w - 52);

  ctx.fillStyle = '#56524a';
  ctx.font = `600 24px ${FONT_MONO}`;
  ctx.fillText(subtitle, 26, detailLines.length > 0 ? 114 : 122, w - 52);

  if (detailLines.length > 0) {
    ctx.strokeStyle = 'rgba(24, 22, 18, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 156);
    ctx.lineTo(w - 26, 156);
    ctx.stroke();

    ctx.fillStyle = '#3c3933';
    ctx.font = `500 22px ${FONT_SANS}`;
    let y = 176;
    for (const raw of detailLines.slice(0, 2)) {
      const wrapped = wrapTextLines(ctx, `· ${raw}`, w - 52, 2);
      for (const ln of wrapped) {
        if (y > h - 38) break;
        ctx.fillText(ln, 26, y, w - 52);
        y += 32;
      }
    }
  }

  return finalizeTexture(c);
}

export function createRadioDialTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 180);
  ctx.fillStyle = '#201d19';
  ctx.fillRect(0, 0, 512, 180);

  // Warm backlit gradient
  const g = ctx.createLinearGradient(0, 0, 0, 180);
  g.addColorStop(0, '#2e271e');
  g.addColorStop(0.5, '#3b3022');
  g.addColorStop(1, '#1d1914');
  ctx.fillStyle = g;
  ctx.fillRect(8, 8, 496, 164);

  // Scale line
  ctx.strokeStyle = 'rgba(245, 198, 120, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(36, 98);
  ctx.lineTo(476, 98);
  ctx.stroke();

  // Ticks and FM numbers
  const labels = ['88', '92', '96', '100', '104', '108'];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 20; i++) {
    const x = 36 + (i / 20) * 440;
    const major = i % 4 === 0;
    ctx.strokeStyle = major ? '#f7d188' : 'rgba(247, 209, 136, 0.42)';
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x, major ? 66 : 80);
    ctx.lineTo(x, major ? 116 : 104);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = '#fce5b3';
      ctx.font = `700 22px ${FONT_MONO}`;
      ctx.fillText(labels[i / 4], x, 42);
    }
  }

  ctx.fillStyle = '#e6aa4b';
  ctx.font = `600 18px ${FONT_MONO}`;
  ctx.fillText('LAUGH FM · STEREO · 5,194 CORPUS', 256, 144);

  return finalizeTexture(c);
}

export function createRssScreenTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 340);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 340);

  // Header bar
  ctx.fillStyle = '#f2efe8';
  ctx.fillRect(0, 0, 512, 38);
  ctx.fillStyle = '#1d5bff';
  ctx.fillRect(16, 11, 16, 16);
  ctx.fillStyle = '#181715';
  ctx.font = `700 16px ${FONT_MONO}`;
  ctx.fillText('chrome-rss · 3-Pane Reader', 42, 25);

  // Sidebar feeds
  ctx.fillStyle = '#faf8f3';
  ctx.fillRect(0, 38, 136, 302);
  ctx.strokeStyle = 'rgba(24,22,18,0.12)';
  ctx.strokeRect(136, 38, 1, 302);
  const feeds = ['Design Eng  12', 'Hacker News 19', 'AI Weekly    5', 'Node Blog    2'];
  feeds.forEach((f, i) => {
    if (i === 0) {
      ctx.fillStyle = 'rgba(29, 91, 255, 0.12)';
      ctx.fillRect(8, 56 + i * 38, 120, 28);
    }
    ctx.fillStyle = i === 0 ? '#1d5bff' : '#56524a';
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillText(f, 14, 75 + i * 38);
  });

  // Bilingual reading body
  ctx.fillStyle = '#1d5bff';
  ctx.fillRect(156, 56, 82, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 11px ${FONT_SANS}`;
  ctx.fillText('AI 双语对照', 166, 70);

  ctx.fillStyle = '#181715';
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('设计有手感的界面', 156, 108);
  ctx.fillStyle = '#56524a';
  ctx.font = `500 14px ${FONT_SANS}`;
  ctx.fillText('Designing Tactile Interfaces', 156, 134);

  const lines = [
    'Good tools disappear under your fingers.',
    '趁手的工具会在指尖隐身，只留下顺滑节奏。',
    '① Local IndexedDB 消除加载等待',
    '② 三栏快捷键把阅读变成肌肉记忆',
    '③ 多服务商测速容错 · 自动无缝切换',
  ];
  ctx.font = `500 14px ${FONT_SANS}`;
  lines.forEach((ln, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#68635b' : '#181715';
    ctx.fillText(ln, 156, 174 + i * 28);
  });

  return finalizeTexture(c);
}

export function createScantronTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#fcfbf6';
  ctx.fillRect(0, 0, 512, 384);

  // Exam sheet red margin & header
  ctx.strokeStyle = 'rgba(217, 72, 38, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 476, 348);

  ctx.fillStyle = '#181715';
  ctx.font = `700 26px ${FONT_MONO}`;
  ctx.fillText('CCDV-F · CLAUDE CERT', 38, 60);
  ctx.fillStyle = '#a93216';
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('151 题模拟答题卡', 38, 94);

  const rows = [
    { label: '01  CI 无头运行参数', ans: 1 },
    { label: '02  Skill 隔离上下文', ans: 2 },
    { label: '03  400 错误不重试', ans: 2 },
    { label: '04  独立实例代码审查', ans: 0 },
  ];
  const letters = ['A', 'B', 'C', 'D'];
  rows.forEach((row, r) => {
    const y = 148 + r * 54;
    ctx.fillStyle = '#2b2926';
    ctx.font = `600 18px ${FONT_SANS}`;
    ctx.fillText(row.label, 38, y);

    letters.forEach((lt, li) => {
      const cx = 290 + li * 48;
      ctx.beginPath();
      ctx.arc(cx, y - 6, 15, 0, Math.PI * 2);
      if (li === row.ans) {
        ctx.fillStyle = '#262421';
        ctx.fill();
        ctx.fillStyle = '#fcfbf6';
      } else {
        ctx.strokeStyle = '#68635b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#68635b';
      }
      ctx.font = `700 15px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(lt, cx, y - 1);
      ctx.textAlign = 'left';
    });
  });

  // Red grading checkmark stamp
  ctx.strokeStyle = '#d94826';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(418, 50);
  ctx.lineTo(436, 72);
  ctx.lineTo(470, 32);
  ctx.stroke();

  return finalizeTexture(c);
}

export function createSiftCardTexture(title: string, tag: string, tone: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 168);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 384, 168);

  // Left color edge & border
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, 14, 168);
  ctx.strokeStyle = 'rgba(24, 22, 18, 0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 380, 164);

  // Tag badge
  ctx.fillStyle = tone;
  ctx.fillRect(32, 26, 118, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(tag, 46, 48);

  // Tab title
  ctx.fillStyle = '#181715';
  ctx.font = `700 24px ${FONT_SANS}`;
  ctx.fillText(title, 32, 102, 324);

  ctx.fillStyle = '#68635b';
  ctx.font = `500 16px ${FONT_MONO}`;
  ctx.fillText('Chrome Native Tab Group', 32, 138);

  return finalizeTexture(c);
}

export interface LiveCanvasTexture {
  texture: THREE.CanvasTexture;
  update: (t: number, dt: number) => void;
}

export function createLlmTerminalController(): LiveCanvasTexture {
  const [c, ctx] = makeCanvas(512, 340);
  const texture = finalizeTexture(c);

  const providers = [
    { name: 'Claude', base: 68, color: '#39d387', meta: '5h 滚动' },
    { name: 'Codex ', base: 41, color: '#4c8dff', meta: '周额度 ' },
    { name: 'Kimi  ', base: 24, color: '#48b8a0', meta: '三道闸 ' },
    { name: 'GLM   ', base: 53, color: '#f0a642', meta: '本机直查' },
    { name: 'Grok  ', base: 15, color: '#a2a7a3', meta: '按需开关' },
  ];

  let lastRedraw = -1;
  function draw(t: number) {
    ctx.fillStyle = '#17191c';
    ctx.fillRect(0, 0, 512, 340);

    // Window dots
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(26 + i * 20, 24, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#9aa39e';
    ctx.font = `600 16px ${FONT_MONO}`;
    ctx.fillText('llm-usage --watch  (LOCAL ONLY)', 98, 30);

    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    ctx.moveTo(18, 48);
    ctx.lineTo(494, 48);
    ctx.stroke();

    providers.forEach((p, i) => {
      const y = 78 + i * 48;
      const pct = Math.max(8, Math.min(96, Math.round(p.base + Math.sin(t * 1.4 + i * 1.15) * 6)));
      ctx.fillStyle = '#eef2ef';
      ctx.font = `700 20px ${FONT_MONO}`;
      ctx.fillText(p.name, 26, y + 14);

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(126, y, 256, 16);
      ctx.fillStyle = p.color;
      ctx.fillRect(126, y, (256 * pct) / 100, 16);

      ctx.fillStyle = '#dfe5e1';
      ctx.font = `700 19px ${FONT_MONO}`;
      ctx.fillText(`${pct}%`, 398, y + 14);
      ctx.fillStyle = '#7e8883';
      ctx.font = `500 14px ${FONT_SANS}`;
      ctx.fillText(p.meta, 444, y + 13);
    });

    ctx.fillStyle = '#68d391';
    ctx.font = `500 14px ${FONT_MONO}`;
    ctx.fillText('$ npx @michaelooo/llm-usage  ▌', 26, 318);
    texture.needsUpdate = true;
  }

  draw(0);
  return {
    texture,
    update(t: number) {
      if (Math.abs(t - lastRedraw) > 0.14) {
        lastRedraw = t;
        draw(t);
      }
    },
  };
}

export function createTankLcdController(): LiveCanvasTexture {
  const [c, ctx] = makeCanvas(320, 224);
  const texture = finalizeTexture(c);

  let tankX = 160;
  let dir = 1;
  let fireTimer = 0;
  let score = 0;
  let shells: Array<{ x: number; y: number }> = [];
  let bricks: Array<{ x: number; y: number; alive: boolean }> = [];

  function resetBricks() {
    bricks = [];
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
            break;
          }
        }
      }
      shells = shells.filter((s) => s.y > -20);
      if (bricks.every((b) => !b.alive)) resetBricks();
      render();
    },
  };
}
