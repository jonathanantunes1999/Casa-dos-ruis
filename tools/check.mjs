// Uso: node tools/check.mjs [--page /caminho/]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import zlib from 'node:zlib';
const run = promisify(execFile);
const argv = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : null; };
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
      const type = TYPES[path.extname(f)] || 'application/octet-stream';
      let body = fs.readFileSync(f);
      const headers = { 'content-type': type };
      // O GitHub Pages comprime texto: o servidor de teste também, para o Lighthouse medir o que se vê em produção.
      if (/text|xml|javascript|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(body); headers['content-encoding'] = 'gzip'; }
      res.writeHead(200, headers).end(body);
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
    const wantLang = ({ en: 'en', de: 'de', es: 'es', fr: 'fr' })[url.split('/')[1]] || 'pt-PT';
    check('lang', info.lang === wantLang, `(${info.lang}, esperado ${wantLang})`);
    check('title único', !!info.title && !titles.has(info.title), `(${info.title})`);
    titles.set(info.title, url);
    check('meta description única', !!info.desc && !descs.has(info.desc));
    descs.set(info.desc, url);
    check('um h1', info.h1 === 1, `(${info.h1})`);
    check('imagens com alt/width/height', info.imgs.length === 0, info.imgs.join(', '));
    check('sem telefone de exemplo', !info.text.includes('123 456 7890'));
    if (url !== '/404.html') {
      const abs = await page.evaluate(() => [...document.querySelectorAll('[href],[src],[srcset]')].flatMap((e) => ['href', 'src', 'srcset'].map((a) => [a, e.getAttribute(a)])).filter(([a, v]) => v && (a === 'srcset' ? v.split(',').some((c) => /^\/(?!\/)/.test(c.trim())) : /^\/(?!\/)/.test(v))).map(([, v]) => v));
      check('sem URLs internas absolutas (site funciona em subpasta)', abs.length === 0, abs.slice(0, 3).join(', '));
    }
    if (url !== '/404.html') {
      const seo = await page.evaluate(() => ({
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
        ogTitle: document.querySelector('meta[property="og:title"]')?.content,
        ogImage: document.querySelector('meta[property="og:image"]')?.content,
        ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((e) => e.textContent),
      }));
      check('canonical', seo.canonical === 'https://www.casadosruis.com' + url, `(${seo.canonical})`);
      check('og:title e og:image', !!seo.ogTitle && /^https:\/\//.test(seo.ogImage || ''));
      let ld = null;
      try { ld = JSON.parse(seo.ld[0]); } catch { /* inválido */ }
      check('JSON-LD válido (LodgingBusiness com contactos reais)', !!ld && ld['@type'] === 'LodgingBusiness' && String(ld.telephone).includes('+351925968305') && ld.address?.streetAddress === 'Rua Abel Barradas n.º 32' && ld.address?.postalCode === '5120-398');
    }
    const icon = await page.evaluate(() => document.querySelector('link[rel="icon"]')?.href || '');
    const iconOk = icon ? (icon.startsWith('data:') || (await page.request.get(icon)).status() === 200) : false;
    check('favicon existe e carrega (evita erro 404 no browser)', iconOk, `(${icon})`);
    const icons = await page.evaluate(() => [...document.querySelectorAll('link[rel="icon"]')].map((l) => ({ href: l.href, media: l.getAttribute('media') || '' })));
    check('favicon com versão clara e escura (logo branco só se vê em separador escuro)', icons.length >= 2 && icons.some((i) => /dark/.test(i.media)) && icons.some((i) => !i.media), JSON.stringify(icons.map((i) => i.media)));
    const px = await page.evaluate(async (list) => Promise.all(list.map(async (i) => {
      const b = await createImageBitmap(await (await fetch(i.href)).blob());
      const c = new OffscreenCanvas(b.width, b.height).getContext('2d'); c.drawImage(b, 0, 0);
      const d = c.getImageData(0, 0, b.width, b.height).data; let opaque = 0;
      for (let k = 3; k < d.length; k += 4) if (d[k] > 200) opaque++;
      return { corner: d[3], opaque: opaque / (b.width * b.height) };
    })), icons);
    check('favicon com fundo transparente e logo visível', px.length > 0 && px.every((p) => p.corner === 0 && p.opaque > 0.01), JSON.stringify(px));
    if (url !== '/404.html') {
      const pre = await page.evaluate(() => [...document.querySelectorAll('link[rel="preload"][as="font"]')].map((l) => ({ href: l.getAttribute('href'), cors: l.crossOrigin })));
      check('fonte dos títulos em preload (evita atraso do LCP)', pre.some((l) => /cormorant-latin-500/.test(l.href) && l.cors !== null), JSON.stringify(pre));
    }
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 900 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(`sem scroll horizontal a ${w}px`, over <= 0, `(+${over}px)`);
    }
    await page.setViewportSize({ width: 320, height: 900 });
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    const over200 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check('sem scroll horizontal a 320px com texto a 200%', over200 <= 0, `(+${over200}px)`);
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    const mainText = await page.locator('main').innerText();
    const unsupported = /varanda|com duche|Ajudamos a organizar|provar e perguntar|piso de cima|balcony|with shower|help you organi[sz]e|taste and ask|Upstairs/i.exec(mainText);
    check('texto sem afirmações que o dono ainda não confirmou', !unsupported, unsupported ? `(${unsupported[0]})` : '');
    const filler = /pensados ao detalhe|designed in detail|quase sempre|almost always|longe do barulho|away from the noise|com sossego|in peace at the end|fogão de sala/i.exec(mainText);
    check('texto sem frases de enchimento', !filler, filler ? `(${filler[0]})` : '');
    check('nome da casa como no logo (Rui\'s)', !/Casa dos Ruis/.test(mainText));
    const oldest = (mainText.match(/mais antiga do mundo|oldest demarcated|oldest in the world|älteste|más antigua|plus ancienne/gi) || []).length;
    check('"a região mais antiga do mundo" no máximo uma vez por página', oldest <= 1, `(${oldest})`);
    await page.setViewportSize({ width: 1440, height: 900 });
    if (pageChecks[url]) await pageChecks[url]({ page, check, base: BASE, browser, state });
    check('consola sem erros', errors.length === 0, errors.join(' | '));
    await ctx.close();
    console.log(`${failures.some((f) => f.startsWith(url + ' ')) ? 'x' : 'ok'}  ${url}`);
  }
  if (!only) {
    const cat = ['tokens', 'base', 'components'].map((n) => fs.readFileSync(path.join(ROOT, 'css', n + '.css'), 'utf8')).join('');
    const site = fs.existsSync(path.join(ROOT, 'css/site.css')) ? fs.readFileSync(path.join(ROOT, 'css/site.css'), 'utf8') : null;
    if (site !== cat) failures.push('css/site.css  em falta ou desatualizado (correr: sh tools/build-css.sh)');
    const read = (f) => (fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : '');
    const sm = read('sitemap.xml');
    const real = pages.filter((p) => p.url !== '/404.html' && !p.url.startsWith('/esboco/')).map((p) => p.url);
    const missing = real.filter((u) => !sm.includes(`<loc>https://www.casadosruis.com${u}</loc>`));
    failures.push(...(sm ? [] : ['sitemap.xml  não existe']), ...missing.map((u) => `sitemap.xml  falta ${u}`));
    if (sm) { const n = (sm.match(/hreflang="fr"/g) || []).length; if (n < real.length) failures.push(`sitemap.xml  hreflang em falta (${n}/${real.length})`); }
    const rb = read('robots.txt');
    if (!rb.includes('Sitemap: https://www.casadosruis.com/sitemap.xml')) failures.push('robots.txt  sem a linha Sitemap');
  }
} finally {
  await browser.close();
  server.close();
}
if (process.argv.includes('--lighthouse') && !failures.length) {
  const srv = await serve();
  fs.mkdirSync(path.join(ROOT, '.lighthouse'), { recursive: true });
  const rows = [];
  for (const u of ['/', '/quartos/', '/reservas/', ...(fs.existsSync(path.join(ROOT, 'esboco/index.html')) ? ['/esboco/'] : [])]) {
    const out = path.join(ROOT, '.lighthouse', u.replace(/\W/g, '_') + '.json');
    let r;
    try { r = await run('npx', ['--yes', 'lighthouse@12', (argv('--lighthouse-base') || BASE) + u, '--output=json', `--output-path=${out}`, '--quiet',
      '--only-categories=performance,accessibility,best-practices,seo', `--chrome-path=${chromium.executablePath()}`,
      '--chrome-flags=--headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage', '--max-wait-for-load=45000'], { timeout: 240000 }); } catch (e) { failures.push(`${u}  lighthouse falhou: ${String(e.stderr || e.message).slice(-300)}`); continue; }
    if (!fs.existsSync(out)) { failures.push(`${u}  lighthouse sem resultado`); continue; }
    const j = JSON.parse(fs.readFileSync(out, 'utf8'));
    const sc = (k) => Math.round(j.categories[k].score * 100);
    const lcp = j.audits['largest-contentful-paint'].numericValue, cls = j.audits['cumulative-layout-shift'].numericValue;
    rows.push(`| ${u} | ${sc('performance')} | ${sc('accessibility')} | ${sc('best-practices')} | ${sc('seo')} | ${(lcp / 1000).toFixed(2)} s | ${cls.toFixed(3)} |`);
    if (sc('performance') < 90) failures.push(`${u}  desempenho ${sc('performance')} < 90`);
    if (sc('accessibility') < 95) failures.push(`${u}  acessibilidade ${sc('accessibility')} < 95`);
    if (sc('best-practices') < 95) failures.push(`${u}  melhores práticas ${sc('best-practices')} < 95`);
    if (lcp > 2500) failures.push(`${u}  LCP ${(lcp / 1000).toFixed(2)} s > 2.5 s`);
    if (cls > 0.1) failures.push(`${u}  CLS ${cls.toFixed(3)} > 0.1`);
  }
  srv.close();
  console.log('\n| Página | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | CLS |\n|---|---|---|---|---|---|---|\n' + rows.join('\n'));
}
if (failures.length) { console.error('\nFALHAS:\n' + failures.map((f) => ' - ' + f).join('\n')); process.exit(1); }
console.log(`\nPASSA: ${pages.length} página(s)`);
