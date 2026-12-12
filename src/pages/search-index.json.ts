import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { CORE_WORKS, LAB_ITEMS } from '../data/works';
import type { SearchItem } from '../lib/search';

function compactKeywords(title: string, subtitle: string, raw: string[]): string[] | undefined {
  const base = `${title} ${subtitle}`.toLowerCase();
  const seen = new Set<string>();
  const out: string[] = [];
  for (const kw of raw) {
    const clean = kw.trim();
    const low = clean.toLowerCase();
    if (!clean || seen.has(low) || base.includes(low)) continue;
    seen.add(low);
    out.push(clean);
  }
  return out.length > 0 ? out : undefined;
}

export const GET: APIRoute = async () => {
  const posts = (await getCollection('archive')).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );

  const items: SearchItem[] = [
    // 作品条目回到首页卡片（定位是「作品在首页就能动手试」），外链在卡片里
    ...CORE_WORKS.map((w) => {
      const subtitle = w.category;
      const keywords = compactKeywords(w.name, subtitle, w.keywords);
      return {
        kind: 'work' as const,
        title: w.name,
        subtitle,
        ...(keywords ? { keywords } : {}),
        href: `/#${w.id}`,
      };
    }),
    {
      kind: 'action',
      title: '随机抽一条冷笑话',
      subtitle: 'Laugh FM 切台',
      keywords: ['joke', '段子'],
      href: '/#laugh-fm',
      action: 'next-joke',
    },
    {
      kind: 'action',
      title: '复制 npx @michaelooo/llm-usage',
      subtitle: '复制运行命令',
      keywords: ['copy', 'quota'],
      href: '/#llm-usage',
      action: 'copy-llm-usage',
    },
    ...LAB_ITEMS.map((l) => {
      const keywords = compactKeywords(l.name, l.stack, l.keywords);
      return {
        kind: 'lab' as const,
        title: l.name,
        subtitle: l.stack,
        ...(keywords ? { keywords } : {}),
        href: l.primaryHref,
        external: true,
      };
    }),
    ...posts.map((p) => {
      const ymd = p.data.date.toISOString().slice(0, 10);
      const cat = p.data.categories[0];
      const subtitle = cat ? `${ymd} · ${cat}` : ymd;
      const keywords = compactKeywords(p.data.title, subtitle, [...p.data.categories, ...p.data.tags]);
      return {
        kind: 'post' as const,
        title: p.data.title,
        subtitle,
        ...(keywords ? { keywords } : {}),
        href: `/archive/${p.id}/`,
      };
    }),
  ];

  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
