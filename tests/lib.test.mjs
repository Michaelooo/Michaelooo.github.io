import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toArchiveSlug } from '../src/lib/slug.ts';
import { computeWorkdayProgress } from '../src/lib/workday.ts';
import { filterSearchItems } from '../src/lib/search.ts';

describe('toArchiveSlug', () => {
  it('generates deterministic ASCII slug with date prefix for Chinese filenames', () => {
    const existing = new Set();
    const date = new Date('2017-12-08T15:37:00Z');
    const a = toArchiveSlug('关于JS事件队列的一些总结.md', date, existing);
    const b = toArchiveSlug('关于JS事件队列的一些总结.md', date, new Set());
    assert.equal(a, b);
    assert.match(a, /^2017-12-08-[a-z0-9-]+$/);
    assert.ok(existing.has(a));
  });

  it('keeps clean ASCII words from English/mixed filenames', () => {
    const existing = new Set();
    const slug = toArchiveSlug('Webpack 对比 Parcel.md', new Date('2018-01-10T00:00:00Z'), existing);
    assert.match(slug, /^2018-01-10-webpack-parcel-[a-z0-9]{4}$/);
  });

  it('appends collision suffix when existing already contains the slug', () => {
    const date = new Date('2018-03-22T11:14:48Z');
    const existing = new Set();
    const first = toArchiveSlug('iterm2plus.md', date, existing);
    const second = toArchiveSlug('iterm2plus.md', date, existing);
    assert.notEqual(first, second);
    assert.equal(second, `${first}-2`);
  });
});

describe('computeWorkdayProgress', () => {
  it('returns 0% at Monday 00:00 local time', () => {
    const monStart = new Date(2026, 11, 7, 0, 0, 0); // Mon Dec 7 2026
    const res = computeWorkdayProgress(monStart);
    assert.equal(res.isWeekend, false);
    assert.equal(res.percent, 0);
  });

  it('returns 50% at Wednesday 12:00 local time', () => {
    const wedNoon = new Date(2026, 11, 9, 12, 0, 0); // Wed Dec 9 2026
    const res = computeWorkdayProgress(wedNoon);
    assert.equal(res.isWeekend, false);
    assert.equal(res.percent, 50);
  });

  it('returns near 100% at Friday 23:59 local time', () => {
    const friLate = new Date(2026, 11, 11, 23, 59, 0); // Fri Dec 11 2026
    const res = computeWorkdayProgress(friLate);
    assert.equal(res.isWeekend, false);
    assert.ok(res.percent >= 99.9 && res.percent <= 100);
  });

  it('returns 100% and isWeekend=true on Saturday and Sunday', () => {
    const sat = new Date(2026, 11, 12, 10, 0, 0); // Sat Dec 12 2026
    const sun = new Date(2026, 11, 13, 18, 30, 0); // Sun Dec 13 2026
    assert.equal(computeWorkdayProgress(sat).percent, 100);
    assert.equal(computeWorkdayProgress(sat).isWeekend, true);
    assert.equal(computeWorkdayProgress(sun).percent, 100);
    assert.equal(computeWorkdayProgress(sun).isWeekend, true);
  });
});

describe('filterSearchItems', () => {
  const sample = [
    {
      id: 'w1',
      kind: 'work',
      title: 'llm-usage',
      subtitle: '终端 LLM 额度看板',
      keywords: ['cli', 'claude', 'codex'],
      href: 'https://michaelooo.github.io/llm-usage/',
      external: true,
    },
    {
      id: 'p1',
      kind: 'post',
      title: '关于JS事件队列的一些总结',
      subtitle: '2017-12-08 · 前端',
      keywords: ['javascript', 'event loop'],
      href: '/archive/2017-12-08-js-abcd/',
    },
    {
      id: 'w2',
      kind: 'work',
      title: 'chrome-rss',
      subtitle: 'MV3 三栏 RSS 阅读器',
      keywords: ['rss', 'extension', 'claude'],
      href: 'https://michaelooo.github.io/chrome-rss/',
      external: true,
    },
  ];

  it('returns items up to limit when query is empty', () => {
    assert.equal(filterSearchItems(sample, '', 2).length, 2);
  });

  it('ranks title match higher than keyword-only match and supports multi-token queries', () => {
    const res = filterSearchItems(sample, 'llm claude');
    assert.equal(res.length, 1);
    assert.equal(res[0].id, 'w1');

    const titleFirst = filterSearchItems(sample, 'chrome');
    assert.equal(titleFirst[0].id, 'w2');
  });

  it('handles Chinese queries and special regex characters safely', () => {
    const cn = filterSearchItems(sample, '事件队列');
    assert.equal(cn.length, 1);
    assert.equal(cn[0].id, 'p1');

    assert.doesNotThrow(() => filterSearchItems(sample, 'C++ (test) [foo]'));
    assert.equal(filterSearchItems(sample, 'C++ (test) [foo]').length, 0);
  });
});
