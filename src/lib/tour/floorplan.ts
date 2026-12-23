export type SlotId =
  | 'laugh-fm'
  | 'llm-usage'
  | 'chrome-rss'
  | 'chrome-side-tabs'
  | 'cc-notify'
  | 'claude-certifications'
  | 'steel-dawn'
  | 'archive'
  | 'lab'
  | 'slip'
  | 'directory';

export interface ArchiveYearSummary {
  year: string;
  count: number;
  posts: {
    title: string;
    slug: string;
    ymd: string;
    category: string;
    readingMinutes: number;
  }[];
}

interface Stop {
  slot: SlotId;
  name: string;
  room: string;
  span?: number;
  side: -1 | 0 | 1;
  z: number;
  year?: string;
}

export const BAY = 5.6;
export const QUAY = 4.85;
export const GUIDED_STOPS: readonly Stop[] = [
  { slot: 'laugh-fm', name: '笑点电台', room: '西廊 · 声音', side: -1, z: 1.5 * BAY, span: 1.86 },
  { slot: 'llm-usage', name: 'llm-usage', room: '西廊 · 计量', side: -1, z: .5 * BAY, span: 1.63 },
  { slot: 'chrome-rss', name: 'chrome-rss', room: '西廊 · 阅读', side: -1, z: -.5 * BAY, span: 1.72 },
  { slot: 'chrome-side-tabs', name: 'Sift', room: '西廊 · 分拣', side: -1, z: -1.5 * BAY, span: 1.69 },
  { slot: 'cc-notify', name: 'cc-notify', room: '东廊 · 感应', side: 1, z: -1.5 * BAY, span: 1.43 },
  { slot: 'claude-certifications', name: 'Claude 认证答题卡', room: '东廊 · 书写', side: 1, z: -.5 * BAY, span: 1.2 },
  { slot: 'steel-dawn', name: '钢铁黎明', room: '东廊 · 游艺', side: 1, z: .5 * BAY, span: 1.86 },
  { slot: 'archive', name: '卷一 · 2016–18', room: '藏书廊 · 早期手记', side: 0, z: 13, year: '2016' },
  { slot: 'archive', name: '卷二 · 2022–26', room: '藏书廊 · 近作', side: 0, z: 20.8, year: '2026' },
  { slot: 'lab', name: '折纸工房', room: '东廊 · 小实验', side: 1, z: 1.5 * BAY, span: 1.33 },
];

export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  fov: number;
  shift: number;
}

// Fit the horizontal extent of the work on narrow screens. The rise is a lens
// shift, so the long verticals of the colonnade still meet the frame squarely.
export function framing(index: number, aspect: number, zoom = 0): Pose {
  const portrait = Math.min(1, Math.max(0, (1.22 - aspect) / .76));
  if (index < 0) {
    return { x: 0, y: 1.72, z: 11.2 - portrait * 2.1, yaw: 0, pitch: 0,
      fov: 50 + portrait * 22, shift: .104 + portrait * .055 };
  }
  const stop = GUIDED_STOPS[index];
  if (!stop.side) {
    // Back up through the preceding arch so the scrolls keep their margins.
    return {
      x: 0, y: 1.72, z: stop.z - 2.82 - portrait * 2.8 + zoom * (1.11 + portrait * .55),
      yaw: Math.PI, pitch: 0, fov: 57 + portrait * 22, shift: .115,
    };
  }
  const sign = index === 3 || index === 4 ? -1 : 1;
  const angle = sign * (.38 - .295 * portrait - .08 * zoom);
  const fov = 42 + portrait * 24;
  const span = stop.span ?? 1.86;
  const tan = Math.tan(fov * Math.PI / 360);
  const toFitWidth = span / (2 * tan * aspect * (.69 + .147 * zoom)) + .17;
  const toFitHeight = (index === 0 ? 1.64 : 1.46) / (2 * tan * (.57 + .18 * zoom));
  const distance = Math.max(toFitWidth, toFitHeight, 3.47 - zoom * .97);
  const x = stop.side * (QUAY - distance * Math.cos(angle));
  const z = stop.z + distance * Math.sin(angle);
  const y = 1.91 - portrait * .065;
  const center = index === 0 ? 1.785 : 1.67;
  return {
    x, y, z,
    yaw: Math.atan2(x - stop.side * QUAY, z - stop.z),
    pitch: Math.atan2(center - y, distance),
    fov, shift: .006 - .025 * zoom,
  };
}
