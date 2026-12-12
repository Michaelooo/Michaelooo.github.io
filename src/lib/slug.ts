function shortHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 4);
}

export function toArchiveSlug(filename: string, date: Date, existing: Set<string>): string {
  const stem = filename.replace(/\.md$/i, '').trim();
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const datePrefix = `${y}-${m}-${d}`;

  const asciiWords = stem
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .filter(Boolean)
    .slice(0, 4)
    .join('-');

  const suffix = shortHash(stem);
  const base = asciiWords ? `${datePrefix}-${asciiWords}-${suffix}` : `${datePrefix}-note-${suffix}`;

  let candidate = base;
  let n = 2;
  while (existing.has(candidate)) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  existing.add(candidate);
  return candidate;
}
