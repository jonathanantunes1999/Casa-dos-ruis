// Verificações específicas de cada página. Chave: caminho (URL) da página.
// Cada função recebe ({ page, check, base, browser, state }) e regista resultados com check(nome, condição, detalhe).

// Verificações comuns de cabeçalho/rodapé/imagens, usadas por todas as páginas.
async function commonChecks({ page, check, base, browser }, url, opts = {}) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const imgs = await page.evaluate(() => [...document.images].map((i) => ({
    src: i.getAttribute('src'), lazy: i.getAttribute('loading') === 'lazy', prio: i.getAttribute('fetchpriority'),
  })));
  const prio = imgs.filter((i) => i.prio === 'high');
  const hero = await page.evaluate(() => !!document.querySelector('.hero img'));
  if (hero) {
    check('só a imagem do hero tem fetchpriority=high', prio.length === 1, `(${prio.length})`);
    const notLazy = imgs.filter((i) => !i.lazy && i.prio !== 'high' && !i.src.includes('logo'));
    check('imagens abaixo da dobra com loading=lazy', notLazy.length === 0, notLazy.map((i) => i.src).join(', '));
  }
  check('rodapé com contactos reais', (await page.locator('.site-footer').innerText()).includes('+351 925 968 305'));
  const r = await page.locator('a.btn--wine[href$="/reservas/"], a.btn--wine[href$="/booking/"]').first().boundingBox();
  check('botão Reservar visível acima da dobra', !!r && r.y >= 0 && r.y < 900);

  // Sem JavaScript, o conteúdo .reveal tem de estar visível.
  const noJs = await browser.newContext({ javaScriptEnabled: false });
  const p1 = await noJs.newPage();
  await p1.goto(base + url);
  const hidden = await p1.evaluate(() => [...document.querySelectorAll('.reveal')].filter((e) => getComputedStyle(e).opacity === '0').length);
  check('sem JS, .reveal visível', hidden === 0, `(${hidden} escondidos)`);
  await noJs.close();

  // Com movimento reduzido, nada fica escondido nem animado.
  const red = await browser.newContext({ reducedMotion: 'reduce' });
  const p2 = await red.newPage();
  await p2.goto(base + url);
  await p2.waitForTimeout(100);
  const bad = await p2.evaluate(() => [...document.querySelectorAll('.reveal')].filter((e) => {
    const s = getComputedStyle(e); return s.opacity === '0' || (s.transitionDuration !== '0s' && s.transitionDuration !== ''); }).length);
  check('movimento reduzido: .reveal visível e sem transição', bad === 0, `(${bad})`);
  await red.close();

  // JS lento ou em falta não pode esconder conteúdo nem o menu.
  const slow = await browser.newContext();
  const p4 = await slow.newPage();
  await p4.route('**/js/reveal.js', async (route) => { await new Promise((r) => setTimeout(r, 3000)); await route.continue().catch(() => {}); });
  await p4.goto(base + url, { waitUntil: 'commit' });
  await p4.waitForTimeout(800);
  const hiddenSlow = await p4.evaluate(() => [...document.querySelectorAll('.reveal')].filter((e) => getComputedStyle(e).opacity === '0').length);
  check('JS lento não esconde conteúdo', hiddenSlow === 0, `(${hiddenSlow} escondidos)`);
  await slow.close();
  const broken = await browser.newContext({ viewport: { width: 375, height: 800 } });
  const p5 = await broken.newPage();
  await p5.route(/\/js\/(reveal|nav)\.js$/, (route) => route.abort());
  await p5.goto(base + url, { waitUntil: 'load' });
  const hiddenBroken = await p5.evaluate(() => [...document.querySelectorAll('.reveal')].filter((e) => getComputedStyle(e).opacity === '0').length);
  check('JS bloqueado não esconde conteúdo', hiddenBroken === 0, `(${hiddenBroken} escondidos)`);
  check('JS bloqueado não esconde o menu no telemóvel', await p5.locator('.nav a').first().isVisible());
  await broken.close();

  // O ano no rodapé acompanha a data.
  const yr = await browser.newContext();
  await yr.clock.setFixedTime(new Date('2031-06-01T12:00:00Z'));
  const p6 = await yr.newPage();
  await p6.goto(base + url);
  check('ano do rodapé acompanha a data', (await p6.locator('.legal').innerText()).includes('2031'));
  await yr.close();

  // A linha da colina (SVG) está sempre completa sem JS e com movimento reduzido.
  const vineState = (pg) => pg.evaluate(() => [...document.querySelectorAll('.vine path.draw')].filter((p) => parseFloat(getComputedStyle(p).strokeDashoffset) > 0).length);
  const nj = await browser.newContext({ javaScriptEnabled: false }); const pj = await nj.newPage(); await pj.goto(base + url);
  check('linha da colina completa sem JS', (await vineState(pj)) === 0);
  await nj.close();
  const rm = await browser.newContext({ reducedMotion: 'reduce' }); const pr = await rm.newPage(); await pr.goto(base + url); await pr.waitForTimeout(100);
  check('linha da colina completa com movimento reduzido', (await vineState(pr)) === 0);
  await rm.close();

  // Menu móvel: abre com Enter, fecha com Esc.
  const mob = await browser.newContext({ viewport: { width: 375, height: 800 } });
  const p3 = await mob.newPage();
  await p3.goto(base + url);
  const t = p3.locator('.nav-toggle');
  check('menu móvel começa fechado', (await t.getAttribute('aria-expanded')) === 'false');
  await p3.locator('main a, main button, main input').first().focus();
  await p3.keyboard.press('Escape');
  check('Esc fora do menu não rouba o foco', !(await p3.evaluate(() => document.activeElement.classList.contains('nav-toggle'))));
  await t.focus(); await p3.keyboard.press('Enter');
  check('menu abre com Enter', (await t.getAttribute('aria-expanded')) === 'true');
  if (opts.sticky !== false) check('botão fixo escondido com o menu aberto', !(await p3.locator('.sticky-cta').isVisible()));
  const hdrBg = await p3.locator('.site-header').evaluate((e) => getComputedStyle(e).backgroundColor);
  check('cabeçalho com fundo sólido com o menu aberto', /^rgb\(/.test(hdrBg), `(${hdrBg})`);
  await p3.keyboard.press('Escape');
  check('menu fecha com Esc', (await t.getAttribute('aria-expanded')) === 'false');
  if (opts.sticky !== false) {
    const sticky = await p3.locator('.sticky-cta').boundingBox();
    check('botão fixo Reservar visível no telemóvel', !!sticky && sticky.y > 400);
  }
  await mob.close();
}

// ---------- Pares PT/EN ----------
const PAIRS = { '/': '/en/', '/a-casa/': '/en/the-house/', '/quartos/': '/en/rooms/', '/vinho-e-douro/': '/en/wine-and-douro/', '/galeria/': '/en/gallery/', '/reservas/': '/en/booking/', '/contactos/': '/en/contact/' };
const TWIN = { ...PAIRS, ...Object.fromEntries(Object.entries(PAIRS).map(([k, v]) => [v, k])) };

// Cada página tem hreflang para a gémea, seletor de idioma para a gémea, e o inglês não tem palavras portuguesas.
async function pairChecks({ page, check }, url) {
  const twin = TWIN[url];
  const en = url.startsWith('/en/');
  const pt = en ? twin : url, enUrl = en ? url : twin;
  const alt = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => [l.hreflang, l.getAttribute('href')])));
  const site = 'https://www.casadosruis.com';
  check('hreflang pt-PT, en e x-default', alt['pt-PT'] === site + pt && alt.en === site + enUrl && alt['x-default'] === site + pt, JSON.stringify(alt));
  const lang = new URL(await page.locator('a.lang').getAttribute('href'), page.url()).pathname;
  check('seletor de idioma leva à página gémea', lang === twin, `(${lang} em vez de ${twin})`);
  if (en) {
    const text = await page.locator('body').innerText();
    const m = text.match(/\b(Reservar|Quartos|Galeria|Contactos|Pedir|Saltar|Siga-nos|Todos os direitos|Casa de banho)\b/);
    check('inglês sem palavras portuguesas', !m, m ? `(${m[0]})` : '');
  }
}

// ---------- Formulário de reservas (PT e EN) ----------
const PT_BOOK = { h1: 'Reservar', sending: 'A enviar', success: 'Pedido enviado', failure: 'Não foi possível', mail: 'Pedido de reserva' };
const EN_BOOK = { h1: 'Book', sending: 'Sending', success: 'Request sent', failure: 'Could not send', mail: 'Booking request' };

async function bookingChecks(ctx, url, S) {
  const { page, check, state } = ctx;
  check('h1 do formulário', (await page.locator('h1').innerText()).trim() === S.h1);
  const iso = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
  const ok = { nome: 'Ana Silva', contacto: '912345678', entrada: iso(10), saida: iso(12), pessoas: '2', mensagem: '' };

  // validate() puro
  const cases = await page.evaluate(async ({ ok }) => {
    const iso = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
    const { validate } = await import('/js/reservas.js');
    const v = (o) => validate({ ...ok, ...o });
    return {
      valido: v({}), saidaIgual: v({ saida: ok.entrada }), saidaAntes: v({ saida: iso(9) }),
      entradaPassado: v({ entrada: iso(-1), saida: iso(2) }), p0: v({ pessoas: '0' }), p11: v({ pessoas: '11' }),
      pVazio: v({ pessoas: '' }), nomeLongo: v({ nome: 'a'.repeat(81) }), nomeVazio: v({ nome: '  ' }),
      contactoMau: v({ contacto: 'abc' }), email: v({ contacto: 'ana@exemplo.pt' }), tel: v({ contacto: '+351 912 345 678' }),
      msgLonga: v({ mensagem: 'x'.repeat(1001) }),
    };
  }, { ok });
  check('válido passa', cases.valido.ok === true && Object.keys(cases.valido.errors).length === 0);
  check('saída igual à entrada recusada', !cases.saidaIgual.ok && !!cases.saidaIgual.errors.saida);
  check('saída antes da entrada recusada', !cases.saidaAntes.ok && !!cases.saidaAntes.errors.saida);
  check('entrada no passado recusada', !!cases.entradaPassado.errors.entrada);
  check('0, 11 e vazio pessoas recusados', !!cases.p0.errors.pessoas && !!cases.p11.errors.pessoas && !!cases.pVazio.errors.pessoas);
  check('nome com 81 caracteres ou vazio recusado', !!cases.nomeLongo.errors.nome && !!cases.nomeVazio.errors.nome);
  check('contacto inválido recusado, email e telefone aceites', !!cases.contactoMau.errors.contacto && cases.email.ok && cases.tel.ok);
  check('mensagem com mais de 1000 caracteres recusada', !!cases.msgLonga.errors.mensagem);
  const mailto = await page.evaluate(async (v) => (await import('/js/reservas.js')).buildMailto(v), ok);
  check('buildMailto aponta para geral@casadosruis.com com os dados', mailto.startsWith('mailto:geral@casadosruis.com?subject=') && mailto.includes(encodeURIComponent('Ana Silva')));

  check('email com assunto no idioma da página', decodeURIComponent(mailto).includes(S.mail), mailto.slice(0, 80));

  const formAttrs = await page.locator('#reserva').evaluate((f) => ({ a: f.getAttribute('action'), m: f.getAttribute('method'), e: f.getAttribute('enctype') }));
  check('formulário tem alternativa sem JS (mailto)', (formAttrs.a || '').startsWith('mailto:geral@casadosruis.com') && formAttrs.m === 'post' && formAttrs.e === 'text/plain', JSON.stringify(formAttrs));

  check('campo de contacto sem teclado de email', (await page.locator('#contacto').getAttribute('inputmode')) !== 'email');

  // etiquetas visíveis
  const labels = await page.locator('#reserva input, #reserva textarea').evaluateAll((els) => els.map((e) => (document.querySelector(`label[for="${e.id}"]`)?.innerText || '').trim()));
  check('cada campo tem etiqueta visível', labels.length === 6 && labels.every((l) => l.length > 1), JSON.stringify(labels));

  // interface: formulário vazio mostra erros junto aos campos e não envia
  let posts = 0;
  await page.route('**/__test/reservas', async (route) => { posts++; await route.fulfill({ status: 200, body: '{}' }); });
  await page.evaluate(() => { document.getElementById('reserva').dataset.endpoint = '/__test/reservas'; });
  await page.locator('#reserva button[type=submit]').click();
  const errs = await page.locator('#reserva [aria-invalid="true"]').evaluateAll((els) => els.map((e) => (document.getElementById(e.getAttribute('aria-describedby') || '')?.innerText || '').trim()));
  check('erros junto aos campos obrigatórios', errs.length >= 5 && errs.every((t) => t.length > 5), JSON.stringify(errs));
  check('nada enviado com erros', posts === 0);

  // WhatsApp acompanha o formulário
  await page.fill('#nome', ok.nome); await page.fill('#contacto', ok.contacto);
  await page.fill('#entrada', ok.entrada); await page.fill('#saida', ok.saida); await page.fill('#pessoas', ok.pessoas);
  const wa = await page.locator('#whatsapp').getAttribute('href');
  check('WhatsApp traz datas e pessoas', wa.startsWith('https://wa.me/351925968305?text=') && wa.includes(encodeURIComponent(ok.entrada)) && wa.includes(encodeURIComponent(ok.saida)));

  // envio válido: "A enviar…" e depois sucesso
  await page.unroute('**/__test/reservas');
  await page.route('**/__test/reservas', async (route) => { posts++; await new Promise((r) => setTimeout(r, 400)); await route.fulfill({ status: 200, body: '{}' }); });
  await page.locator('#reserva button[type=submit]').click();
  check('mostra o estado de envio', (await page.locator('#estado').innerText()).includes(S.sending));
  await page.waitForFunction((t) => document.getElementById('estado').innerText.includes(t), S.success, { timeout: 5000 }).catch(() => {});
  check('mostra sucesso', (await page.locator('#estado').innerText()).includes(S.success));
  check('enviou 1 pedido', posts === 1, `(${posts})`);

  // falha do servidor: erro e WhatsApp em destaque
  state.expectNetworkErrors = true;
  await page.unroute('**/__test/reservas');
  await page.route('**/__test/reservas', (route) => route.fulfill({ status: 500, body: 'erro' }));
  await page.locator('#reserva button[type=submit]').click();
  await page.waitForFunction((f) => new RegExp(f).test(document.getElementById('estado').innerText), S.failure, { timeout: 5000 }).catch(() => {});
  check('erro de servidor mostra mensagem', new RegExp(S.failure).test(await page.locator('#estado').innerText()));
  check('WhatsApp destacado após erro', await page.locator('#whatsapp').evaluate((e) => e.classList.contains('is-highlight')));
  // sem endpoint configurado: o aviso dá alternativa e o WhatsApp fica em destaque
  state.expectNetworkErrors = true;
  await page.evaluate(() => { const f = document.getElementById('reserva'); delete f.dataset.endpoint; document.getElementById('whatsapp').classList.remove('is-highlight'); });
  await page.locator('#reserva button[type=submit]').click();
  await page.waitForTimeout(300);
  const st = await page.locator('#estado').innerText();
  check('sem endpoint: aviso com email alternativo', st.includes('geral@casadosruis.com'), `(${st})`);
  check('sem endpoint: WhatsApp destacado', await page.locator('#whatsapp').evaluate((e) => e.classList.contains('is-highlight')));
  await commonChecks(ctx, url, { sticky: false });
}

// ---------- Galeria (PT e EN) ----------
async function galleryChecks(ctx, url, h1) {
  const { page, check, base, browser } = ctx;
  check('h1 da galeria', (await page.locator('h1').innerText()).trim() === h1);
  const n = await page.locator('.gallery-item').count();
  check('entre 12 e 24 itens', n >= 12 && n <= 24, `(${n})`);
  const hrefs = await page.locator('.gallery-item').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  const banned = ['casa-01.', 'casa-10.', 'casa-20.', 'casa-30.', 'casa-40.', 'casa-52.', 'casa-93.'];
  check('sem fotos excluídas (portas, fachada com carro, texto)', !hrefs.some((h) => banned.some((b) => h.includes(b))));
  check('cada item é link direto para a imagem grande', hrefs.every((h) => /\.webp$/.test(h)));

  const item = page.locator('.gallery-item').nth(2);
  await item.focus(); await page.keyboard.press('Enter');
  const dlg = page.locator('dialog.lightbox');
  check('Enter abre o lightbox', await dlg.evaluate((d) => d.open));
  check('foco dentro do diálogo', await page.evaluate(() => !!document.activeElement.closest('dialog.lightbox')));
  let inside = true;
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); inside = inside && (await page.evaluate(() => !!document.activeElement.closest('dialog.lightbox'))); }
  check('Tab nunca sai do diálogo', inside);
  const before = await dlg.locator('img').getAttribute('src');
  await page.keyboard.press('ArrowRight');
  check('seta direita muda de foto', (await dlg.locator('img').getAttribute('src')) !== before);
  await page.keyboard.press('ArrowLeft');
  check('seta esquerda volta', (await dlg.locator('img').getAttribute('src')) === before);
  await page.keyboard.press('Escape');
  check('Esc fecha', !(await dlg.evaluate((d) => d.open)));
  check('foco volta ao item aberto', await item.evaluate((e) => e === document.activeElement));

  const noJs = await browser.newContext({ javaScriptEnabled: false });
  const p1 = await noJs.newPage(); await p1.goto(base + url);
  check('sem JS não existe diálogo, só links', (await p1.locator('dialog').count()) === 0 && (await p1.locator('.gallery-item[href]').count()) === n);
  await noJs.close();
  await commonChecks(ctx, url);
}

// ---------- Quartos (PT e EN) ----------
async function roomsChecks(ctx, url, h1, duplo, suite) {
  const { page, check } = ctx;
  check('h1 dos quartos', (await page.locator('h1').innerText()).trim() === h1);
  const rooms = await page.locator('.room').evaluateAll((els) => els.map((e) => ({
    name: e.querySelector('h2')?.innerText || '',
    alt: e.querySelector('img')?.getAttribute('alt') || '',
    book: !!e.querySelector('a[href$="/reservas/"], a[href$="/booking/"]'),
  })));
  check('exatamente 5 quartos', rooms.length === 5, `(${rooms.length})`);
  check('3 duplos e 2 suites', rooms.filter((r) => duplo.test(r.name)).length === 3 && rooms.filter((r) => suite.test(r.name)).length === 2, JSON.stringify(rooms.map((r) => r.name)));
  check('cada quarto tem imagem com alt', rooms.every((r) => r.alt.length > 5));
  check('cada quarto liga à reserva', rooms.every((r) => r.book));
  await commonChecks(ctx, url);
}

async function contactChecks(ctx, url, h1) {
  const { page, check } = ctx;
  check('h1 dos contactos', (await page.locator('h1').innerText()).trim() === h1);
  const t = await page.locator('main').innerText();
  check('morada real', t.includes('Rua Abel Barradas') && t.includes('5120-398 Tabuaço'));
  check('os dois telemóveis e o email', t.includes('+351 925 968 305') && t.includes('+351 912 507 828') && t.includes('geral@casadosruis.com'));
  check('links tel e mailto', (await page.locator('main a[href="tel:+351925968305"]').count()) === 1 && (await page.locator('main a[href="mailto:geral@casadosruis.com"]').count()) === 1);
  check('link de WhatsApp', (await page.locator('main a[href^="https://wa.me/351925968305"]').count()) >= 1);
  check('mapa por link, sem iframe', (await page.locator('main a[href^="https://www.google.com/maps"]').count()) === 1 && (await page.locator('iframe').count()) === 0);
  await commonChecks(ctx, url);
}

async function textPage(ctx, url, h1, mustInclude = []) {
  const { page, check } = ctx;
  check('h1', (await page.locator('h1').innerText()).trim() === h1);
  const t = await page.locator('main').innerText();
  for (const s of mustInclude) check(`menciona ${s}`, t.includes(s));
  await commonChecks(ctx, url);
}

async function wineChecks(ctx, url, h1) {
  const { page, check } = ctx;
  check('h1', (await page.locator('h1').innerText()).trim() === h1);
  const ph = await page.locator('[data-placeholder="substituir"] img').evaluateAll((els) => els.map((e) => e.getAttribute('alt') || ''));
  check('imagem reservada com alt', ph.length >= 1 && ph.every((a) => a.length > 5), JSON.stringify(ph));
  check('liga à reserva', (await page.locator('main a[href$="/reservas/"], main a[href$="/booking/"]').count()) >= 1);
  await commonChecks(ctx, url);
}

// Hero: sem a linha "Boutique · Wine · Tourism" e com texto legível sobre a fotografia (medido nos pixeis reais).
async function heroChecks({ page, check }) {
  const t = await page.locator('.hero').innerText();
  check('hero sem "Boutique · Wine · Tourism"', !/Boutique\s*·\s*Wine\s*·\s*Tourism/i.test(t));
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 800 }]) {
    await page.setViewportSize(vp);
    await page.evaluate(() => window.scrollTo(0, 0));
    for (const sel of ['.hero h1', '.hero .lead', '.site-header .nav a:not(.btn)']) {
      const box = await page.locator(sel).first().boundingBox();
      if (!box) continue;  // menu fechado no telemóvel
      await page.locator('.hero-content, .site-header').evaluateAll((els) => els.forEach((e) => { e.style.visibility = 'hidden'; }));
      await page.waitForTimeout(150);
      const png = (await page.screenshot({ clip: box })).toString('base64');
      await page.locator('.hero-content, .site-header').evaluateAll((els) => els.forEach((e) => { e.style.visibility = ''; }));
      const ratio = await page.evaluate(async (b64) => {
        const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
        const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d'); c.drawImage(bmp, 0, 0);
        const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
        const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        const ls = []; for (let i = 0; i < d.length; i += 4) ls.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]));
        ls.sort((a, b) => a - b); const bg = ls[Math.floor(ls.length * 0.95)];
        const tx = 0.2126 * lin(0xF3) + 0.7152 * lin(0xEE) + 0.0722 * lin(0xE6);
        return (tx + 0.05) / (bg + 0.05);
      }, png);
      check(`texto do hero legível (${sel}, ${vp.width}px)`, ratio >= 4.5, `(contraste ${ratio.toFixed(2)})`);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
}

// Início editorial (PT e EN): faixa de quartos, linha da colina, números decorativos.
async function editorialChecks(ctx, url) {
  const { page, check } = ctx;
  const strip = await page.locator('.ed-strip').evaluate((e) => ({ tab: e.tabIndex, role: e.getAttribute('role'), label: e.getAttribute('aria-label') || '', items: e.querySelectorAll('.ed-room').length, alts: [...e.querySelectorAll('img')].every((i) => (i.getAttribute('alt') || '').length > 5) }));
  check('faixa de quartos acessível por teclado', strip.tab === 0 && strip.role === 'region' && strip.label.length > 5 && strip.items === 5 && strip.alts, JSON.stringify(strip));
  check('números decorativos escondidos dos leitores de ecrã', await page.locator('.ed-num').evaluateAll((els) => els.length >= 3 && els.every((e) => e.getAttribute('aria-hidden') === 'true')));
  const before = await page.locator('.ed-line .vine').first().evaluate((e) => e.classList.contains('is-visible'));
  await page.locator('.ed-line').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(3200);
  const after = await page.locator('.ed-line .vine path.draw').first().evaluate((p) => parseFloat(getComputedStyle(p).strokeDashoffset));
  check('linha da colina desenha-se ao entrar no ecrã', before === false && after === 0, `(antes visível=${before}, depois offset=${after})`);
  // no fim da animação a folha e as uvas estão inteiras: o desenho revelado tem de igualar o desenho sem máscara
  const vineLoc = page.locator('.ed-line .vine').first();
  const masked = (await vineLoc.screenshot()).toString('base64');
  await page.locator('.ed-line .vine').first().evaluate((v) => v.querySelectorAll('g[mask]').forEach((g) => g.setAttribute('data-mask', g.getAttribute('mask')) || g.removeAttribute('mask')));
  const full = (await vineLoc.screenshot()).toString('base64');
  await page.locator('.ed-line .vine').first().evaluate((v) => v.querySelectorAll('g[data-mask]').forEach((g) => g.setAttribute('mask', g.getAttribute('data-mask'))));
  const gold = await page.evaluate(async ([a, b]) => {
    const count = async (b64) => {
      const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d'); c.drawImage(bmp, 0, 0);
      const d = c.getImageData(Math.floor(bmp.width * 0.8), 0, Math.ceil(bmp.width * 0.2), bmp.height).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i + 1] > 110 && d[i + 2] < 140) n++;
      return n;
    };
    return [await count(a), await count(b)];
  }, [masked, full]);
  check('folha e uvas inteiras no fim da animação (sem corte da máscara)', gold[1] > 500 && gold[0] >= gold[1] * 0.995, `(com máscara ${gold[0]} px, sem máscara ${gold[1]} px)`);
  // a folha nunca aparece aos bocados: com a linha toda desenhada mas a folha ainda por revelar não há folha visível,
  // e a folha só começa a aparecer depois de a linha acabar de se desenhar (verificação sem depender de relógios).
  const goldRight = (b64) => page.evaluate(async (data) => {
    const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
    const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d'); c.drawImage(bmp, 0, 0);
    const d = c.getImageData(Math.floor(bmp.width * 0.9), 0, Math.ceil(bmp.width * 0.1), bmp.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i + 1] > 110 && d[i + 2] < 140) n++;
    return n;
  }, b64);
  const freeze = await page.addStyleTag({ content: '.vine .draw { stroke-dashoffset: 0 !important; animation: none !important; } .vine .mask-end { transform: scale(0) !important; animation: none !important; } .vine .grape, .vine .roof { animation: none !important; }' });
  await page.locator('.ed-line .vine').first().evaluate((v) => v.classList.add('is-visible'));
  const leafHidden = await goldRight((await page.locator('.ed-line .vine').first().screenshot()).toString('base64'));
  await freeze.evaluate((e) => e.remove());
  const timing = await page.evaluate(() => {
    const secs = (v) => parseFloat(v.split(',')[0]);
    const v = document.querySelector('.ed-line .vine');
    const draw = getComputedStyle(v.querySelector('.draw'));
    const bloom = getComputedStyle(v.querySelector('.mask-end'));
    return { drawEnd: secs(draw.animationDuration) + secs(draw.animationDelay), leafStart: secs(bloom.animationDelay), bloom: secs(bloom.animationDuration), easing: draw.animationTimingFunction };
  });
  check('com a linha toda desenhada a folha ainda não aparece', leafHidden <= 20, `(${leafHidden} px)`);
  check('a folha só aparece depois de a linha acabar de se desenhar', timing.leafStart >= timing.drawEnd, JSON.stringify(timing));
  check('fim da animação sem pausa nem arrasto: folha logo a seguir à linha e a desabrochar em menos de 1.2 s', timing.leafStart - timing.drawEnd <= 0.05 && timing.bloom >= 0.6 && timing.bloom <= 1.2, JSON.stringify(timing));
  check('a linha não abranda no fim (sem ease-out longo)', !/cubic-bezier\(0\.22, 0\.61, 0\.36, 1\)/.test(timing.easing), timing.easing);

  // a animação da linha só arranca quando ela já está bem à vista (não quando só espreita por baixo da dobra)
  for (const [w, h] of [[1440, 900], [1920, 1080], [390, 800]]) {
    const tctx = await ctx.browser.newContext({ viewport: { width: w, height: h } });
    const tp = await tctx.newPage();
    await tp.goto(ctx.base + url);
    const hit = await tp.evaluate(async () => {
      const v = document.querySelector('.ed-line .vine'); let seen = null;
      new MutationObserver(() => { if (!seen && v.classList.contains('is-visible')) { const b = v.getBoundingClientRect(); seen = (Math.min(b.bottom, innerHeight) - Math.max(b.top, 0)) / b.height; } }).observe(v, { attributes: true });
      for (let y = 0; y < 2500 && seen === null; y += 40) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 50)); }
      return seen;
    });
    await tctx.close();
    check(`a linha só se desenha quando está bem à vista (${w}px)`, hit !== null && hit >= 0.7, `(${hit === null ? 'nunca' : Math.round(hit * 100) + '% visível'} ao arrancar)`);
  }

  // a animação tem de correr SEMPRE, também quando a linha já está à vista logo no carregamento
  // (página recarregada com o scroll a meio: o browser repõe a posição e a linha já está visível no 1.º frame)
  let animated = 0;
  const RUNS = 8;
  for (let r = 0; r < RUNS; r++) {
    const rctx = await ctx.browser.newContext({ viewport: { width: 1440, height: 900 } });
    const rp = await rctx.newPage();
    await rp.goto(ctx.base + url);
    await rp.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }));
    await rp.waitForTimeout(150);
    await rp.addInitScript(() => {});
    await rp.reload({ waitUntil: 'domcontentloaded' });
    const seen = await rp.evaluate(() => new Promise((resolve) => {
      const d = document.querySelector('.ed-line .vine .draw'); const out = []; const t0 = performance.now();
      const tick = () => { out.push(parseFloat(getComputedStyle(d).strokeDashoffset)); if (performance.now() - t0 < 2400) requestAnimationFrame(tick); else resolve(out); };
      requestAnimationFrame(tick);
    }));
    await rctx.close();
    if (seen.filter((v) => v > 0.02 && v < 0.98).length >= 5) animated++;
  }
  check('a linha anima sempre, mesmo já à vista no carregamento', animated === RUNS, `(${animated}/${RUNS} corridas animaram)`);

  // a linha é o contorno verdadeiro do logo: telhado, colina com a videira, folha e uvas
  const parts = await page.locator('.vine').evaluateAll((vs) => vs.map((v) => ({
    roof: v.querySelectorAll('[data-part="roof"]').length, hill: v.querySelectorAll('[data-part="hill"]').length, grapes: v.querySelectorAll('[data-part="grape"]').length,
    box: (() => { const b = [...v.querySelectorAll('.logo-fill')].map((e) => e.getBBox()); const x0 = Math.min(...b.map((r) => r.x)), y0 = Math.min(...b.map((r) => r.y)); return [x0, y0, Math.max(...b.map((r) => r.x + r.width)) - x0, Math.max(...b.map((r) => r.y + r.height)) - y0].map(Math.round); })(),
  })));
  check('cada linha tem telhado, colina e pelo menos 5 uvas', parts.length >= 2 && parts.every((p) => p.roof === 1 && p.hill === 1 && p.grapes >= 5), JSON.stringify(parts));
  // caixa do logo original (coordenadas do ficheiro de origem): x 394..1834, y 26..480
  check('geometria igual à do logo (caixa 394,26 → 1834,480)', parts.every((p) => Math.abs(p.box[0] - 394) <= 3 && Math.abs(p.box[1] - 26) <= 3 && Math.abs(p.box[2] - 1440) <= 4 && Math.abs(p.box[3] - 454) <= 4), JSON.stringify(parts.map((p) => p.box)));
  check('quartos ligam à página dos quartos', (await page.locator('.ed-strip a[href$="/quartos/"], .ed-strip a[href$="/rooms/"]').count()) === 5);
}

const wrap = (url, fn) => async (ctx) => { await fn(ctx); await pairChecks(ctx, url); };

export const pageChecks = {
  '/404.html': async ({ page, check }) => {
    check('404 sem ficheiros externos (funciona em qualquer subpasta)', (await page.locator('link[rel="stylesheet"], img, script[src]').count()) === 0);
    check('404 tem estilo inline', (await page.locator('style').count()) >= 1);
    check('404 liga ao início', (await page.locator('a[href="/"]').count()) >= 1);
  },
  '/': wrap('/', async (ctx) => {
    ctx.check('h1 do Início', (await ctx.page.locator('h1').innerText()).trim() === 'Dormir no coração do Douro Vinhateiro');
    await heroChecks(ctx);
    await editorialChecks(ctx, '/');
    await commonChecks(ctx, '/');
  }),
  '/a-casa/': wrap('/a-casa/', (c) => textPage(c, '/a-casa/', 'A Casa', ['Jardim Conde Ferreira', 'Rua Abel Barradas', 'firma que a reconstruiu'])),
  '/quartos/': wrap('/quartos/', (c) => roomsChecks(c, '/quartos/', 'Quartos', /Duplo/, /Suite/)),
  '/vinho-e-douro/': wrap('/vinho-e-douro/', (c) => wineChecks(c, '/vinho-e-douro/', 'Vinho e Douro')),
  '/galeria/': wrap('/galeria/', (c) => galleryChecks(c, '/galeria/', 'Galeria')),
  '/reservas/': wrap('/reservas/', (c) => bookingChecks(c, '/reservas/', PT_BOOK)),
  '/contactos/': wrap('/contactos/', (c) => contactChecks(c, '/contactos/', 'Contactos')),

  '/en/': wrap('/en/', async (ctx) => {
    ctx.check('h1 do Início EN', (await ctx.page.locator('h1').innerText()).trim() === 'Sleep in the heart of the Douro wine region');
    await heroChecks(ctx);
    await editorialChecks(ctx, '/en/');
    await commonChecks(ctx, '/en/');
  }),
  '/en/the-house/': wrap('/en/the-house/', (c) => textPage(c, '/en/the-house/', 'The House', ['Conde Ferreira Garden', 'Rua Abel Barradas', 'firm that rebuilt'])),
  '/en/rooms/': wrap('/en/rooms/', (c) => roomsChecks(c, '/en/rooms/', 'Rooms', /Double/, /Suite/)),
  '/en/wine-and-douro/': wrap('/en/wine-and-douro/', (c) => wineChecks(c, '/en/wine-and-douro/', 'Wine and Douro')),
  '/en/gallery/': wrap('/en/gallery/', (c) => galleryChecks(c, '/en/gallery/', 'Gallery')),
  '/en/booking/': wrap('/en/booking/', (c) => bookingChecks(c, '/en/booking/', EN_BOOK)),
  '/en/contact/': wrap('/en/contact/', (c) => contactChecks(c, '/en/contact/', 'Contact')),
};
