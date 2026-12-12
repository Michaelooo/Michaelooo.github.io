import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { PROFILE } from '../data/works';

function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const base = (site?.toString() || 'https://michaelooo.github.io/').replace(/\/$/, '');
  const posts = (await getCollection('archive')).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );

  const itemsXml = posts
    .map((post) => {
      const link = `${base}/archive/${post.id}/`;
      const cats = [...post.data.categories, ...post.data.tags]
        .map((c) => `      <category>${escapeXml(c)}</category>`)
        .join('\n');
      return [
        '    <item>',
        `      <title>${escapeXml(post.data.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${post.data.date.toUTCString()}</pubDate>`,
        cats,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(PROFILE.name)} — 归档笔记</title>
    <link>${escapeXml(base)}/</link>
    <description>${escapeXml(PROFILE.tagline)}</description>
    <language>zh-cn</language>
    <atom:link href="${escapeXml(base)}/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
