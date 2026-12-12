import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toArchiveSlug } from '../src/lib/slug.ts';

const EXCLUDED_FILES = new Set(['如何跳过 Gitlab 的权限拉代码.md']);

export function shouldExcludePost(filename) {
  return EXCLUDED_FILES.has(filename);
}

function stripQuotes(val) {
  const s = val.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

function parseDateUtc(raw) {
  const cleaned = stripQuotes(raw);
  const isoLike = cleaned.includes('T')
    ? cleaned
    : cleaned.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})(?::(\d{2}))?$/, (_, d, hm, sec) => {
        return `${d}T${hm}:${sec || '00'}Z`;
      });
  const dt = new Date(isoLike);
  if (Number.isNaN(dt.getTime())) {
    throw new Error(`Invalid date in frontmatter: "${raw}"`);
  }
  return dt;
}

export function sanitizeFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    throw new Error('Missing YAML frontmatter block');
  }

  const fmLines = match[1].replace(/\r\n/g, '\n').split('\n').map((line) => line.replace(/^\t+/, (tabs) => '  '.repeat(tabs.length)));
  const body = match[2];

  let title = '';
  let dateRaw = '';
  const categories = [];
  const tags = [];
  let activeList = null;

  for (const line of fmLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (activeList && /^\s*-\s+(.+)$/.test(line)) {
      const item = stripQuotes(line.replace(/^\s*-\s+/, ''));
      if (item) activeList.push(item);
      continue;
    }

    const kv = line.match(/^([a-zA-Z_-]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    const value = kv[2].trim();
    activeList = null;

    if (key === 'title') {
      title = stripQuotes(value);
    } else if (key === 'date') {
      dateRaw = value;
    } else if (key === 'categories' || key === 'tags') {
      const target = key === 'categories' ? categories : tags;
      if (!value) {
        activeList = target;
      } else if (value.startsWith('[') && value.endsWith(']')) {
        const inner = value.slice(1, -1).trim();
        if (inner) {
          for (const part of inner.split(',')) {
            const item = stripQuotes(part);
            if (item) target.push(item);
          }
        }
      } else {
        const item = stripQuotes(value);
        if (item) target.push(item);
      }
    }
  }

  if (!title) throw new Error('Missing title in frontmatter');
  if (!dateRaw) throw new Error('Missing date in frontmatter');

  return {
    title,
    date: parseDateUtc(dateRaw),
    categories: [...new Set(categories)],
    tags: [...new Set(tags)],
    body,
  };
}

export function estimateReadingMinutes(markdown) {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, ' ');
  const cjk = (withoutCode.match(/[一-鿿]/g) || []).length;
  const latin = (withoutCode.replace(/[一-鿿]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
  return Math.max(1, Math.round((cjk + latin) / 350));
}

function serializePost({ title, date, categories, tags, readingMinutes, body }) {
  const lines = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `date: ${JSON.stringify(date.toISOString())}`,
    `categories: ${JSON.stringify(categories)}`,
    `tags: ${JSON.stringify(tags)}`,
    `readingMinutes: ${readingMinutes}`,
    '---',
    '',
  ];
  return lines.join('\n') + body.replace(/^\r?\n+/, '');
}

export function migrateAll(sourceDir, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  for (const existingFile of fs.readdirSync(outDir)) {
    if (existingFile.endsWith('.md')) {
      fs.unlinkSync(path.join(outDir, existingFile));
    }
  }

  const files = fs.readdirSync(sourceDir).filter((f) => f.endsWith('.md')).sort();
  const usedSlugs = new Set();
  let migrated = 0;
  let excluded = 0;

  for (const file of files) {
    if (shouldExcludePost(file)) {
      excluded += 1;
      continue;
    }
    const raw = fs.readFileSync(path.join(sourceDir, file), 'utf8');
    const parsed = sanitizeFrontmatter(raw);
    const readingMinutes = estimateReadingMinutes(parsed.body);
    const slug = toArchiveSlug(file, parsed.date, usedSlugs);
    const outContent = serializePost({ ...parsed, readingMinutes });
    fs.writeFileSync(path.join(outDir, `${slug}.md`), outContent, 'utf8');
    migrated += 1;
  }

  return { migrated, excluded };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const sourceDir = path.join(root, 'source', '_posts');
  const outDir = path.join(root, 'src', 'content', 'archive');
  const res = migrateAll(sourceDir, outDir);
  console.log(`Migrated: ${res.migrated}, Excluded: ${res.excluded}`);
}
