import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

export const ALLOWED_CLOUD_URLS = [
  'http://39.107.251.207/laugh/',
  'http://39.107.251.207/laugh/report',
  'http://39.107.251.207:3000/steel-dawn/',
];

export const SCAN_TARGETS = [
  'src',
  'public',
  '.github',
  '.githooks',
  'scripts',
  'tests',
  'astro.config.mjs',
  'package.json',
  'README.md',
  'dist',
];

export const SCAN_FILE_RE = /\.(html|js|mjs|ts|css|json|xml|md|astro|ya?ml|svg)$/i;

const CLOUD_HOST_RE = /(?:https?:\/\/)?39\.107\.251\.207(?::\d+)?(?:\/[^\s"'<>`)]*)?/gi;
const RFC1918_RE = /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/g;
const HEX_TOKEN_RE = /\b(?:access_?token|token|secret|api_?key)=[0-9a-f]{32,}\b/gi;
const CSRF_HEADER_RE = /["']x-csrftoken["']\s*:\s*["'][A-Za-z0-9_-]{20,}["']/gi;
const SSH_PUBLIC_IP_RE = /[a-z0-9._-]+@(\d{1,3}(?:\.\d{1,3}){3}):/gi;
const ALLOWED_SSH_IPS = new Set(['127.0.0.1', '0.0.0.0']);

export function findPrivacyViolations(text, options = {}) {
  const { checkPrivateIp = true } = options;
  const hits = [];

  for (const m of text.matchAll(CLOUD_HOST_RE)) {
    const found = m[0].replace(/[.,;]+$/, '');
    if (!ALLOWED_CLOUD_URLS.includes(found)) {
      hits.push(`Unapproved cloud URL: ${found}`);
    }
  }

  for (const m of text.matchAll(HEX_TOKEN_RE)) {
    hits.push(`Suspected credential token: ${m[0].slice(0, 20)}...`);
  }

  for (const m of text.matchAll(CSRF_HEADER_RE)) {
    hits.push('Suspected CSRF token value in header');
  }

  for (const m of text.matchAll(SSH_PUBLIC_IP_RE)) {
    if (!ALLOWED_SSH_IPS.has(m[1])) {
      hits.push(`Unapproved SSH/Git server IP: ${m[1]}`);
    }
  }

  if (checkPrivateIp) {
    for (const m of text.matchAll(RFC1918_RE)) {
      hits.push(`Private RFC1918 IP found: ${m[0]}`);
    }
  }

  return hits;
}

export function checkHttpLinksPreserved(html) {
  const errors = [];
  for (const url of ALLOWED_CLOUD_URLS) {
    if (!html.includes(url)) {
      errors.push(`Missing required HTTP link: ${url}`);
    }
    const upgraded = url.replace(/^http:\/\//, 'https://');
    if (html.includes(upgraded)) {
      errors.push(`Link was unexpectedly upgraded to HTTPS: ${upgraded}`);
    }
  }
  return errors;
}

export function measureGzipBytes(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input, 'utf8');
  return zlib.gzipSync(buf, { level: 9 }).length;
}

function collectFiles(targetPath, acc = []) {
  if (!fs.existsSync(targetPath)) return acc;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    if (SCAN_FILE_RE.test(targetPath)) acc.push(targetPath);
    return acc;
  }
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    const full = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, acc);
    } else if (SCAN_FILE_RE.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

export function runSiteVerification(rootDir) {
  const distDir = path.join(rootDir, 'dist');
  const failures = [];

  // 1. Required build artifacts & exact 54 archive post pages
  const required = ['index.html', '404.html', 'rss.xml', 'search-index.json', path.join('archive', 'index.html')];
  for (const rel of required) {
    if (!fs.existsSync(path.join(distDir, rel))) {
      failures.push(`Missing build artifact: dist/${rel}`);
    }
  }

  const archiveDir = path.join(distDir, 'archive');
  const postDirs = fs.existsSync(archiveDir)
    ? fs
        .readdirSync(archiveDir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && fs.existsSync(path.join(archiveDir, d.name, 'index.html')))
    : [];
  if (postDirs.length !== 54) {
    failures.push(`Expected exactly 54 archive post pages, found ${postDirs.length}`);
  }

  // 2. Homepage HTTP links preserved (never upgraded to HTTPS)
  const indexHtmlPath = path.join(distDir, 'index.html');
  const indexHtml = fs.existsSync(indexHtmlPath) ? fs.readFileSync(indexHtmlPath, 'utf8') : '';
  failures.push(...checkHttpLinksPreserved(indexHtml));

  // 3. Privacy, secret & allowlist scan across all configured targets
  for (const relTarget of SCAN_TARGETS) {
    for (const file of collectFiles(path.join(rootDir, relTarget))) {
      const rel = path.relative(rootDir, file);
      // Allow classic RFC1918 LAN examples in legacy networking tutorials (Docker/Nginx/Linux),
      // while STILL scanning all legacy posts for real tokens, CSRF secrets, SSH server IPs, and cloud host leaks.
      const isLegacyPost =
        rel.startsWith(`src${path.sep}content${path.sep}archive${path.sep}`) ||
        (rel.startsWith(`dist${path.sep}archive${path.sep}`) && rel !== `dist${path.sep}archive${path.sep}index.html`);
      const text = fs.readFileSync(file, 'utf8');
      const violations = findPrivacyViolations(text, { checkPrivateIp: !isLegacyPost });
      for (const v of violations) {
        failures.push(`${rel}: ${v}`);
      }
      if (text.includes('如何跳过 Gitlab 的权限拉代码') && !rel.startsWith(`scripts${path.sep}`) && !rel.startsWith(`tests${path.sep}`)) {
        failures.push(`${rel}: Excluded legacy post still present`);
      }
    }
  }

  // 4. Homepage JS gzipped budget (< 15KB) & search index gzipped budget (< 4KB)
  const scriptRefs = [...indexHtml.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  const inlineScripts = [...indexHtml.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  let totalJsGzip = 0;
  for (const ref of scriptRefs) {
    const scriptPath = path.join(distDir, ref.replace(/^\//, ''));
    if (fs.existsSync(scriptPath)) {
      totalJsGzip += measureGzipBytes(fs.readFileSync(scriptPath));
    }
  }
  for (const inline of inlineScripts) {
    if (inline.trim()) {
      totalJsGzip += measureGzipBytes(inline);
    }
  }
  if (totalJsGzip >= 15360) {
    failures.push(`Homepage JS gzipped budget exceeded: ${totalJsGzip} bytes >= 15360 bytes`);
  }

  const searchIndexPath = path.join(distDir, 'search-index.json');
  const searchGzip = fs.existsSync(searchIndexPath) ? measureGzipBytes(fs.readFileSync(searchIndexPath)) : 0;
  if (searchGzip >= 4096) {
    failures.push(`search-index.json gzipped budget exceeded: ${searchGzip} bytes >= 4096 bytes`);
  }

  return {
    ok: failures.length === 0,
    archiveCount: postDirs.length,
    homepageJsGzipBytes: totalJsGzip,
    searchIndexGzipBytes: searchGzip,
    failures,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const report = runSiteVerification(root);
  console.log(
    `Verify: archive=${report.archiveCount}/54, homepageJsGzip=${report.homepageJsGzipBytes}B (<15360B), searchIndexGzip=${report.searchIndexGzipBytes}B (<4096B)`,
  );
  if (!report.ok) {
    for (const f of report.failures) console.error(`FAIL: ${f}`);
    process.exit(1);
  }
  console.log('ALL CHECKS PASSED');
}
