export interface WorkdayProgress {
  percent: number;
  label: string;
  isWeekend: boolean;
}

const WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;

export function computeWorkdayProgress(now: Date): WorkdayProgress {
  const day = now.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  if (day === 0 || day === 6) {
    return {
      percent: 100,
      label: `${WEEKDAY_NAMES[day]} · 周末满格`,
      isWeekend: true,
    };
  }

  const totalMinutes = 5 * 24 * 60; // Mon 00:00 -> Fri 24:00
  const elapsedMinutes = (day - 1) * 24 * 60 + now.getHours() * 60 + now.getMinutes();
  const raw = Math.min(100, Math.max(0, (elapsedMinutes / totalMinutes) * 100));
  const percent = Math.round(raw * 10) / 10;

  return {
    percent,
    label: `${WEEKDAY_NAMES[day]} · 本周已过 ${percent.toFixed(1)}%`,
    isWeekend: false,
  };
}
