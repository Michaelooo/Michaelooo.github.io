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
  const rand = randomSequence(157);
  const texture = paper(256, 256, c => {
    const data = c.createImageData(256, 256);
    for (let i = 0; i < data.data.length; i += 4) {
      data.data[i] = rand() * 255;
      data.data[i + 1] = rand() * 255;
      data.data[i + 2] = rand() * 255;
      data.data[i + 3] = 255;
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

export function quotaDisplay() {
  return paper(768, 400, c => {
    c.fillStyle = '#13201d';
    c.fillRect(0, 0, 768, 400);
    c.fillStyle = '#add9ba';
    c.font = '22px ' + FONT_MONO;
    c.fillText('llm-usage         /      LOCAL       05', 44, 55);
    ['CLAUDE', 'CODEX', 'KIMI', 'GLM', 'GROK'].forEach((name, i) => {
      const percent = [68, 41, 24, 53, 15][i];
      const y = 125 + i * 55;
      c.fillStyle = '#c0e6c0';
      c.fillText(name, 44, y);
      c.fillText(percent + '%', 656, y);
      for (let j = 0; j < 40; j++) {
        c.fillStyle = j < percent * .4 ? '#b5dfaf' : '#2d403c';
        c.fillRect(186 + j * 11, y - 20, 7, 19);
      }
    });
    c.fillStyle = '#0c1d1a44';
    for (let i = 0; i < 400; i += 4) c.fillRect(0, i, 768, 1);
  });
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
}

export function createTankLcdController(): LiveCanvasTexture {
  const texture = paper(320, 224, () => {});
  const ctx = texture.image.getContext('2d')!;

  let tankX = 160;
  let dir = 1;
  let fireTimer = 0;
  let score = 0;
  let shells: Array<{ x: number; y: number }> = [];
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
