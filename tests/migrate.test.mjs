import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeFrontmatter,
  shouldExcludePost,
  estimateReadingMinutes,
} from '../scripts/migrate-posts.mjs';

describe('shouldExcludePost', () => {
  it('excludes the legacy internal Gitlab post and keeps normal posts', () => {
    assert.equal(shouldExcludePost('如何跳过 Gitlab 的权限拉代码.md'), true);
    assert.equal(shouldExcludePost('iterm2plus.md'), false);
    assert.equal(shouldExcludePost('关于JS事件队列的一些总结.md'), false);
  });
});

describe('sanitizeFrontmatter', () => {
  it('replaces leading TAB indentation in YAML frontmatter and normalizes arrays without touching body', () => {
    const raw = [
      '---',
      "title: '关于JS事件队列的一些总结'",
      'date: 2017-12-08 15:37',
      'categories:',
      '  - 前端',
      'tags:',
      '  - JS事件队列',
      '\t- javascript',
      '---',
      '',
      '# 正文',
      '\tkept tab in body',
    ].join('\n');

    const res = sanitizeFrontmatter(raw);
    assert.equal(res.title, '关于JS事件队列的一些总结');
    assert.equal(res.date.toISOString(), new Date('2017-12-08T15:37:00Z').toISOString());
    assert.deepEqual(res.categories, ['前端']);
    assert.deepEqual(res.tags, ['JS事件队列', 'javascript']);
    assert.ok(res.body.includes('\tkept tab in body'));
  });

  it('normalizes scalar or empty categories/tags into string arrays', () => {
    const raw = [
      '---',
      'title: Single Tag Test: with colon',
      'date: 2023-03-15 07:14:57',
      'categories: 工具',
      'tags:',
      '---',
      '',
      'Hello world.',
    ].join('\n');

    const res = sanitizeFrontmatter(raw);
    assert.equal(res.title, 'Single Tag Test: with colon');
    assert.deepEqual(res.categories, ['工具']);
    assert.deepEqual(res.tags, []);
  });
});

describe('estimateReadingMinutes', () => {
  it('returns at least 1 minute for short text and scales with CJK + Latin words', () => {
    assert.equal(estimateReadingMinutes('短文'), 1);
    const longCn = '中'.repeat(1050);
    assert.equal(estimateReadingMinutes(longCn), 3);
  });
});
