export interface Vec2 {
  x: number;
  z: number;
}

export type AtmosphereMode = 'daylight' | 'golden' | 'blueprint';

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

export interface ArchivePostSummary {
  title: string;
  slug: string;
  ymd: string;
  category: string;
  readingMinutes: number;
}

export interface ArchiveYearSummary {
  year: string;
  count: number;
  posts: ArchivePostSummary[];
}

export interface InteractiveTarget {
  id: string;
  slot: SlotId;
  label: string;
  hint: string;
  stopIdx?: number;
  year?: string;
  isOrigamiBox?: boolean;
  standPos: Vec2;
  lookAt: Vec2;
  originY?: number;
}

export interface StopDef {
  id: string;
  name: string;
  room: string;
  slot: SlotId;
  year?: string;
  stand: Vec2;
  look: Vec2;
  accent: string;
}

export const EYE_Y = 1.68;
export const WALL_H = 4.6;
export const WALL_T = 0.34;
export const DOOR_HINGE = { x: -0.95, z: -18.5 } as const;
export const DOOR_WIDTH = 1.9;
export const DOOR_HEIGHT = 2.95;

export const EXHIBIT_POS = {
  'laugh-fm': { x: 0, z: 5.2 },
  'llm-usage': { x: -9.4, z: -2.5 },
  'cc-notify': { x: -11.6, z: 0.0 },
  'claude-certifications': { x: -9.4, z: 2.5 },
  'chrome-rss': { x: 9.4, z: -2.5 },
  'chrome-side-tabs': { x: 11.6, z: 0.0 },
  'steel-dawn': { x: 9.4, z: 2.5 },
  'lab-desk': { x: 0, z: -21.8 },
} as const;

export const STELE_COORDS: ReadonlyArray<{ x: number; z: number; side: 'left' | 'right' }> = [
  { x: -3.1, z: -6.8, side: 'left' },
  { x: 3.1, z: -6.8, side: 'right' },
  { x: -3.1, z: -11.0, side: 'left' },
  { x: 3.1, z: -11.0, side: 'right' },
  { x: -3.1, z: -15.2, side: 'left' },
  { x: 3.1, z: -15.2, side: 'right' },
];

export const SPAWN_POS: Vec2 = { x: 0, z: 13.8 };
export const ENTRY_POS: Vec2 = { x: 0, z: 9.2 };

export const WAYPOINTS: Record<string, Vec2> = {
  vestibule: { x: 0, z: 13.4 },
  rotundaSouth: { x: 0, z: 9.2 },
  rotundaW: { x: -2.75, z: 5.2 },
  rotundaE: { x: 2.75, z: 5.2 },
  rotundaN: { x: 0, z: 1.85 },
  hub: { x: 0, z: 0.0 },
  leftArch: { x: -5.2, z: 0.0 },
  leftHall: { x: -8.0, z: 0.0 },
  rightArch: { x: 5.2, z: 0.0 },
  rightHall: { x: 8.0, z: 0.0 },
  corrArch: { x: 0, z: -3.5 },
  corrS: { x: 0, z: -6.8 },
  corrM: { x: 0, z: -11.0 },
  corrN: { x: 0, z: -15.2 },
  secretDoor: { x: 0, z: -18.5 },
  labRoom: { x: 0, z: -20.0 },
};

const WAYPOINT_EDGES: ReadonlyArray<[string, string]> = [
  ['vestibule', 'rotundaSouth'],
  ['rotundaSouth', 'rotundaW'],
  ['rotundaSouth', 'rotundaE'],
  ['rotundaW', 'rotundaN'],
  ['rotundaE', 'rotundaN'],
  ['rotundaN', 'hub'],
  ['hub', 'leftArch'],
  ['leftArch', 'leftHall'],
  ['hub', 'rightArch'],
  ['rightArch', 'rightHall'],
  ['hub', 'corrArch'],
  ['corrArch', 'corrS'],
  ['corrS', 'corrM'],
  ['corrM', 'corrN'],
  ['corrN', 'secretDoor'],
  ['secretDoor', 'labRoom'],
];

interface AdjEdge {
  to: string;
  dist: number;
}

const ADJ: Record<string, AdjEdge[]> = {};
for (const key of Object.keys(WAYPOINTS)) {
  ADJ[key] = [];
}
for (const [a, b] of WAYPOINT_EDGES) {
  const dist = Math.hypot(WAYPOINTS[a].x - WAYPOINTS[b].x, WAYPOINTS[a].z - WAYPOINTS[b].z);
  ADJ[a].push({ to: b, dist });
  ADJ[b].push({ to: a, dist });
}

interface RoomBox {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const ROOMS: ReadonlyArray<RoomBox> = [
  { name: '序厅门廊', minX: -2.75, maxX: 2.75, minZ: 10.6, maxZ: 14.1 },
  { name: '中央穹顶中庭', minX: -4.65, maxX: 4.65, minZ: -3.15, maxZ: 10.1 },
  { name: '左翼 · AI 展厅', minX: -12.9, maxX: -5.65, minZ: -3.65, maxZ: 3.65 },
  { name: '右翼 · 效率与街机', minX: 5.65, maxX: 12.9, minZ: -3.65, maxZ: 3.65 },
  { name: '北翼 · 十年档案长廊', minX: -3.85, maxX: 3.85, minZ: -18.0, maxZ: -3.85 },
  { name: '暗室 · 小实验工坊', minX: -3.45, maxX: 3.45, minZ: -23.9, maxZ: -18.9 },
];

// Archway thresholds bridging adjacent rooms so players can walk smoothly through openings
const THRESHOLDS: ReadonlyArray<RoomBox> = [
  { name: '入口拱门', minX: -2.0, maxX: 2.0, minZ: 9.9, maxZ: 11.1 },
  { name: '左翼拱门', minX: -5.85, maxX: -4.55, minZ: -1.55, maxZ: 1.55 },
  { name: '右翼拱门', minX: 4.55, maxX: 5.85, minZ: -1.55, maxZ: 1.55 },
  { name: '长廊拱门', minX: -2.25, maxX: 2.25, minZ: -4.05, maxZ: -2.95 },
  { name: '无名小门', minX: -0.7, maxX: 0.7, minZ: -19.1, maxZ: -17.9 },
];

interface ObstacleCircle {
  x: number;
  z: number;
  r: number;
}

const OBSTACLES: ReadonlyArray<ObstacleCircle> = [
  { x: 0, z: 5.2, r: 1.55 },
  { x: -9.4, z: -2.5, r: 1.15 },
  { x: -11.6, z: 0.0, r: 1.1 },
  { x: -9.4, z: 2.5, r: 1.15 },
  { x: 9.4, z: -2.5, r: 1.15 },
  { x: 11.6, z: 0.0, r: 1.1 },
  { x: 9.4, z: 2.5, r: 1.15 },
  { x: -3.1, z: -6.8, r: 0.85 },
  { x: 3.1, z: -6.8, r: 0.85 },
  { x: -3.1, z: -11.0, r: 0.85 },
  { x: 3.1, z: -11.0, r: 0.85 },
  { x: -3.1, z: -15.2, r: 0.85 },
  { x: 3.1, z: -15.2, r: 0.85 },
  { x: 0, z: -21.8, r: 1.45 },
];

function insideBox(x: number, z: number, box: RoomBox): boolean {
  return x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ;
}

export function getRoomName(x: number, z: number): string {
  for (const r of ROOMS) {
    if (insideBox(x, z, r)) return r.name;
  }
  for (const t of THRESHOLDS) {
    if (insideBox(x, z, t)) return t.name;
  }
  return '中央穹顶中庭';
}

export function isInsideArchitecture(x: number, z: number): boolean {
  return ROOMS.some((r) => insideBox(x, z, r)) || THRESHOLDS.some((t) => insideBox(x, z, t));
}

export function isWalkableFloor(x: number, z: number): boolean {
  if (!isInsideArchitecture(x, z)) return false;
  for (const ob of OBSTACLES) {
    if (Math.hypot(x - ob.x, z - ob.z) < ob.r) return false;
  }
  return true;
}

export function resolveObstaclePush(x: number, z: number, prev: Vec2): Vec2 {
  if (!isInsideArchitecture(x, z)) {
    if (isInsideArchitecture(x, prev.z)) {
      z = prev.z;
    } else if (isInsideArchitecture(prev.x, z)) {
      x = prev.x;
    } else {
      return { x: prev.x, z: prev.z };
    }
  }
  let rx = x;
  let rz = z;
  for (const ob of OBSTACLES) {
    const dx = rx - ob.x;
    const dz = rz - ob.z;
    const d = Math.hypot(dx, dz);
    if (d < ob.r) {
      const safeD = d > 0.001 ? d : 0.001;
      rx = ob.x + (dx / safeD) * ob.r;
      rz = ob.z + (dz / safeD) * ob.r;
    }
  }
  return { x: rx, z: rz };
}

function nearestWaypointKey(p: Vec2): string {
  let bestKey = 'hub';
  let bestDist = Infinity;
  for (const [k, wp] of Object.entries(WAYPOINTS)) {
    const d = Math.hypot(wp.x - p.x, wp.z - p.z);
    if (d < bestDist) {
      bestDist = d;
      bestKey = k;
    }
  }
  return bestKey;
}

function dijkstra(startKey: string, goalKey: string): Vec2[] {
  const dist: Record<string, number> = {};
  const prev: Record<string, string | undefined> = {};
  const visited = new Set<string>();
  for (const k of Object.keys(WAYPOINTS)) {
    dist[k] = Infinity;
  }
  dist[startKey] = 0;

  while (true) {
    let u: string | null = null;
    let best = Infinity;
    for (const k of Object.keys(WAYPOINTS)) {
      if (!visited.has(k) && dist[k] < best) {
        best = dist[k];
        u = k;
      }
    }
    if (!u || u === goalKey) break;
    visited.add(u);
    for (const edge of ADJ[u]) {
      const alt = dist[u] + edge.dist;
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = u;
      }
    }
  }

  const out: Vec2[] = [];
  for (let cur: string | undefined = goalKey; cur; cur = prev[cur]) {
    out.unshift({ ...WAYPOINTS[cur] });
  }
  return out.length > 0 ? out : [{ ...WAYPOINTS[goalKey] }];
}

function segmentCrossesObstacle(a: Vec2, b: Vec2): boolean {
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-6) return false;
  for (const ob of OBSTACLES) {
    const t = Math.max(0, Math.min(1, ((ob.x - a.x) * abx + (ob.z - a.z) * abz) / lenSq));
    const cx = a.x + abx * t;
    const cz = a.z + abz * t;
    if (Math.hypot(cx - ob.x, cz - ob.z) < ob.r - 0.1) return true;
  }
  return false;
}

export function findWalkPath(from: Vec2, to: Vec2): Vec2[] {
  const sameRoom = ROOMS.find((r) => insideBox(from.x, from.z, r) && insideBox(to.x, to.z, r));
  if (sameRoom && !segmentCrossesObstacle(from, to)) {
    return [{ x: to.x, z: to.z }];
  }

  const startKey = nearestWaypointKey(from);
  const goalKey = nearestWaypointKey(to);
  const pts = dijkstra(startKey, goalKey);

  // Drop the first waypoint if heading to the second waypoint is shorter & clean
  if (pts.length > 1) {
    const d0 = Math.hypot(pts[0].x - from.x, pts[0].z - from.z);
    const d1 = Math.hypot(pts[1].x - from.x, pts[1].z - from.z);
    const d01 = Math.hypot(pts[1].x - pts[0].x, pts[1].z - pts[0].z);
    if (d0 + d01 > d1 + 0.45 && !segmentCrossesObstacle(from, pts[1])) {
      pts.shift();
    }
  }
  if (pts.length > 0 && Math.hypot(pts[pts.length - 1].x - to.x, pts[pts.length - 1].z - to.z) > 0.18) {
    pts.push({ x: to.x, z: to.z });
  }
  return pts;
}

export const GUIDED_STOPS: ReadonlyArray<StopDef> = [
  {
    id: 'laugh-fm',
    name: '中央穹顶 · 笑点电台',
    room: '中央穹顶中庭',
    slot: 'laugh-fm',
    stand: { x: 0, z: 9.0 },
    look: { x: 0, z: 5.2 },
    accent: '#c97a10',
  },
  {
    id: 'llm-usage',
    name: 'AI 展厅 · llm-usage',
    room: '左翼 · AI 展厅',
    slot: 'llm-usage',
    stand: { x: -7.1, z: -0.5 },
    look: { x: -9.4, z: -2.5 },
    accent: '#146340',
  },
  {
    id: 'cc-notify',
    name: 'AI 展厅 · cc-notify',
    room: '左翼 · AI 展厅',
    slot: 'cc-notify',
    stand: { x: -8.3, z: 0.0 },
    look: { x: -11.6, z: 0.0 },
    accent: '#1f8a5b',
  },
  {
    id: 'claude-certifications',
    name: 'AI 展厅 · Claude 认证答题卡',
    room: '左翼 · AI 展厅',
    slot: 'claude-certifications',
    stand: { x: -7.1, z: 0.5 },
    look: { x: -9.4, z: 2.5 },
    accent: '#c97a10',
  },
  {
    id: 'chrome-rss',
    name: '效率街机 · chrome-rss',
    room: '右翼 · 效率与街机',
    slot: 'chrome-rss',
    stand: { x: 7.1, z: -0.5 },
    look: { x: 9.4, z: -2.5 },
    accent: '#1d5bff',
  },
  {
    id: 'chrome-side-tabs',
    name: '效率街机 · Sift',
    room: '右翼 · 效率与街机',
    slot: 'chrome-side-tabs',
    stand: { x: 8.3, z: 0.0 },
    look: { x: 11.6, z: 0.0 },
    accent: '#1d5bff',
  },
  {
    id: 'steel-dawn',
    name: '效率街机 · 钢铁黎明',
    room: '右翼 · 效率与街机',
    slot: 'steel-dawn',
    stand: { x: 7.1, z: 0.5 },
    look: { x: 9.4, z: 2.5 },
    accent: '#d94826',
  },
  {
    id: 'archive-early',
    name: '档案长廊 · 2016–2018',
    room: '北翼 · 十年档案长廊',
    slot: 'archive',
    year: '2017',
    stand: { x: 0, z: -5.4 },
    look: { x: -1.8, z: -10.5 },
    accent: '#56524a',
  },
  {
    id: 'archive-recent',
    name: '档案长廊 · 2022–2026',
    room: '北翼 · 十年档案长廊',
    slot: 'archive',
    year: '2026',
    stand: { x: 0, z: -12.6 },
    look: { x: 2.2, z: -15.2 },
    accent: '#181715',
  },
  {
    id: 'secret-lab',
    name: '暗室 · 小实验工坊',
    room: '暗室 · 小实验工坊',
    slot: 'lab',
    stand: { x: 0, z: -19.2 },
    look: { x: 0, z: -21.8 },
    accent: '#d94826',
  },
];
