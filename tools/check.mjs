// Uso: node tools/check.mjs [--page /caminho/]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { pageChecks } from './page-checks.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4173;
const BASE = `http://localhost:${PORT}`;
const SKIP = new Set(['node_modules', '.git', '.superpowers', 'source-images', 'docs', 'tools', 'fonts', 'img', 'css', 'js', '.lighthouse']);
const WIDTHS = [320, 768, 1024, 1440];
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };

function findPages(dir = ROOT, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP.has(e.name)) findPages(path.join(dir, e.name), out); }
    else if (e.name.endsWith('.html')) {
      const rel = path.relative(ROOT, path.join(dir, e.name)).split(path.sep).join('/');
      out.push({ file: rel, url: e.name === 'index.html' ? '/' + rel.slice(0, -'index.html'.length) : '/' + rel });
    }
  }
  return out;
}

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, BASE).pathname);
      let f = path.join(ROOT, p);
      if (!f.startsWith(ROOT)) { res.writeHead(403).end(); return; }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { res.writeHead(404).end('nao encontrado'); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
    }).listen(PORT, () => resolve(server));
  });
}

const arg = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : null; };
const only = arg('--page');
let pages = findPages();
if (only) pages = pages.filter((p) => p.url === only);
if (!pages.length) { console.error('FALHA: nenhuma página encontrada'); process.exit(1); }

const failures = [];
const titles = new Map(), descs = new Map();
const server = await serve();
const browser = await chromium.launch();
try {
  for (const { file, url } of pages) {
    const check = (nome, ok, detalhe = '') => { if (!ok) failures.push(`${url}  ${nome} ${detalhe}`); };
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    const state = { expectNetworkErrors: false };
    page.on('console', (m) => { if (m.type() === 'error' && !(state.expectNetworkErrors && m.text().startsWith('Failed to load resource'))) errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('response', (r) => { if (r.status() >= 400 && !(state.expectNetworkErrors && r.url().includes('/__test/'))) errors.push(`${r.status()} ${r.url()}`); });
    await page.goto(BASE + url, { waitUntil: 'networkidle' });

    const info = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      title: document.title,
      desc: document.querySelector('meta[name="description"]')?.content || '',
      h1: document.querySelectorAll('h1').length,
      imgs: [...document.images].filter((i) => !i.hasAttribute('alt') || !i.getAttribute('width') || !i.getAttribute('height')).map((i) => i.getAttribute('src')),
      text: document.documentElement.innerText + document.documentElement.outerHTML,
    }));
    const wantLang = url.startsWith('/en/') ? 'en' : 'pt-PT';
    check('lang', info.lang === wantLang, `(${info.lang}, esperado ${wantLang})`);
    check('title único', !!info.title && !titles.has(info.title), `(${info.title})`);
    titles.set(info.title, url);
    check('meta description única', !!info.desc && !descs.has(info.desc));
    descs.set(info.desc, url);
    check('um h1', info.h1 === 1, `(${info.h1})`);
    check('imagens com alt/width/height', info.imgs.length === 0, info.imgs.join(', '));
    check('sem telefone de exemplo', !info.text.includes('123 456 7890'));
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 900 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(`sem scroll horizontal a ${w}px`, over <= 0, `(+${over}px)`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    if (pageChecks[url]) await pageChecks[url]({ page, check, base: BASE, browser, state });
    check('consola sem erros', errors.length === 0, errors.join(' | '));
    await ctx.close();
    console.log(`${failures.some((f) => f.startsWith(url + ' ')) ? 'x' : 'ok'}  ${url}`);
  }
} finally {
  await browser.close();
  server.close();
}
if (failures.length) { console.error('\nFALHAS:\n' + failures.map((f) => ' - ' + f).join('\n')); process.exit(1); }
console.log(`\nPASSA: ${pages.length} página(s)`);
