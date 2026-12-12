import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  findPrivacyViolations,
  checkHttpLinksPreserved,
  measureGzipBytes,
  SCAN_TARGETS,
  SCAN_FILE_RE,
} from '../scripts/verify-site.mjs';

describe('findPrivacyViolations', () => {
  it('allows the three approved public HTTP cloud URLs', () => {
    const html = `
      <a href="http://39.107.251.207/laugh/">Laugh FM</a>
      <a href="http://39.107.251.207/laugh/report">Report</a>
      <a href="http://39.107.251.207:3000/steel-dawn/">Tank</a>
    `;
    assert.deepEqual(findPrivacyViolations(html), []);
  });

  it('rejects any unapproved path, port, or https variant on the cloud host', () => {
    const host = ['39', '107', '251', '207'].join('.');
    const badPort = `<a href="http://${host}:9999/secret/">x</a>`;
    const badPath = `<a href="http://${host}:3000/private-notes/">x</a>`;
    const badHttps = `<a href="https://${host}/">x</a>`;
    assert.ok(findPrivacyViolations(badPort).length > 0);
    assert.ok(findPrivacyViolations(badPath).length > 0);
    assert.ok(findPrivacyViolations(badHttps).length > 0);
  });

  it('rejects RFC1918 private IPs in site content', () => {
    const ipA = ['10', '1', '2', '3'].join('.');
    const ipB = ['192', '168', '1', '5'].join('.');
    assert.ok(findPrivacyViolations(`git clone http://${ipA}/org/repo.git`).length > 0);
    assert.ok(findPrivacyViolations(`proxy http://${ipB}:8080`).length > 0);
  });

  it('rejects long hex tokens, csrf header values, and unapproved public IPv4 server endpoints', () => {
    const fakeHex = 'a1b2c3d4'.repeat(8);
    const fakeCsrf = 'AbCdEfGh1234567890IjKlMnOpQrStUv';
    const otherIp = ['139', '199', '223', '159'].join('.');
    assert.ok(findPrivacyViolations(`?token=${fakeHex}`).length > 0);
    assert.ok(findPrivacyViolations(`"x-csrftoken": "${fakeCsrf}"`).length > 0);
    assert.ok(findPrivacyViolations(`git clone gituser@${otherIp}:/data/repo.git`).length > 0);
    assert.deepEqual(findPrivacyViolations('?token=<REDACTED_TOKEN> "x-csrftoken": "<REDACTED>"'), []);
  });
});

describe('verify-site scan scope', () => {
  it('covers root configs, docs, scripts, tests, and svg assets', () => {
    assert.ok(SCAN_TARGETS.includes('astro.config.mjs'));
    assert.ok(SCAN_TARGETS.includes('package.json'));
    assert.ok(SCAN_TARGETS.includes('README.md'));
    assert.ok(SCAN_TARGETS.includes('scripts'));
    assert.ok(SCAN_TARGETS.includes('tests'));
    assert.equal(SCAN_FILE_RE.test('favicon.svg'), true);
  });
});

describe('checkHttpLinksPreserved', () => {
  it('passes when all three required HTTP cloud links are present', () => {
    const html = `
      http://39.107.251.207/laugh/
      http://39.107.251.207/laugh/report
      http://39.107.251.207:3000/steel-dawn/
    `;
    assert.deepEqual(checkHttpLinksPreserved(html), []);
  });

  it('reports missing or upgraded HTTPS links', () => {
    const host = ['39', '107', '251', '207'].join('.');
    const html = `https://${host}/laugh/`;
    const errs = checkHttpLinksPreserved(html);
    assert.ok(errs.length >= 3);
  });
});

describe('measureGzipBytes', () => {
  it('returns positive compressed byte count smaller than repetitive input', () => {
    const buf = Buffer.from('hello world '.repeat(200), 'utf8');
    const gz = measureGzipBytes(buf);
    assert.ok(gz > 0 && gz < buf.length);
  });
});
