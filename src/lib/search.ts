export interface SearchItem {
  id?: string;
  kind: 'work' | 'lab' | 'post' | 'action';
  title: string;
  subtitle: string;
  keywords?: string[];
  href: string;
  external?: boolean;
  action?: string;
}

export function filterSearchItems(items: SearchItem[], query: string, limit = 16): SearchItem[] {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) {
    return items.slice(0, limit);
  }

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const scored: Array<{ item: SearchItem; score: number }> = [];

  for (const item of items) {
    const title = item.title.toLowerCase();
    const subtitle = item.subtitle.toLowerCase();
    const kw = (item.keywords || []).join(' ').toLowerCase();
    const haystack = `${title} ${subtitle} ${kw}`;

    let matchedAll = true;
    let score = 0;

    for (const token of tokens) {
      if (!haystack.includes(token)) {
        matchedAll = false;
        break;
      }
      if (title === token) score += 120;
      else if (title.startsWith(token)) score += 80;
      else if (title.includes(token)) score += 50;
      else if (subtitle.includes(token)) score += 25;
      else score += 10;
    }

    if (matchedAll) {
      if (item.kind === 'work') score += 15;
      else if (item.kind === 'action') score += 12;
      else if (item.kind === 'lab') score += 8;
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}
