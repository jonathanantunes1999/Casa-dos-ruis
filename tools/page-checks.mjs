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
    const notLazy = imgs.filter((i) => !i.lazy && i.prio !== 'high' && !i.src.includes('logo') && !i.src.includes('/flags/'));
    check('imagens abaixo da dobra com loading=lazy', notLazy.length === 0, notLazy.map((i) => i.src).join(', '));
  }
  check('rodapé com contactos reais', (await page.locator('.site-footer').innerText()).includes('+351 925 968 305'));
  const menuLinks = await page.locator('.site-footer a[href*="ementa"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  check('rodapé: ementa do restaurante aponta para a ementa nova', menuLinks.length === 1 && menuLinks[0] === 'https://jonathanantunes1999.github.io/Tabua-d-aco/ementa.html', JSON.stringify(menuLinks));
  const credit = { pt: 'Design & desenvolvimento · Blank Studios', en: 'Design & development · Blank Studios', de: 'Design & Entwicklung · Blank Studios', es: 'Diseño y desarrollo · Blank Studios', fr: 'Conception & développement · Blank Studios' }[LOCATE[url]?.lang];
  const cr = await page.locator('.site-footer .credit').evaluate((e) => ({ text: e.innerText.trim(), href: e.querySelector('a')?.getAttribute('href'), link: e.querySelector('a')?.innerText.trim(), rel: e.querySelector('a')?.getAttribute('rel') })).catch(() => null);
  check('rodapé com o crédito da Blank Studios (ligação para blankstudios.pt)', !!cr && cr.text === credit && cr.href === 'https://blankstudios.pt/' && cr.link === 'Blank Studios' && /noopener/.test(cr.rel || ''), JSON.stringify(cr));
  check('cabeçalho sem botão Reservar (o botão está no hero e no fim da página)', (await page.locator('.site-header .btn--wine').count()) === 0);
  if (hero) {
    const r = await page.locator('.hero .btn--wine').first().boundingBox();
    check('botão de reserva visível acima da dobra no hero', !!r && r.y >= 0 && r.y < 900);
  }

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
  await toTopChecks({ browser, base }, check, url, opts);
  await transitionChecks({ browser, base }, check, url);
}

// Transição suave entre páginas (View Transitions entre documentos): ao sair, a página pede a transição; com movimento reduzido não.
async function transitionChecks({ browser, base }, check, url) {
  for (const [name, opts, expected] of [['normal', {}, true], ['movimento reduzido', { reducedMotion: 'reduce' }, false]]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
    await ctx.addInitScript(() => addEventListener('pageswap', (e) => { try { sessionStorage.vtSwap = String(!!e.viewTransition); } catch {} }));
    const p = await ctx.newPage(); await p.goto(base + url);
    const link = p.locator('.site-header .nav > a:not([aria-current])').first();
    await Promise.all([p.waitForURL((u) => u.pathname !== url), link.click()]);
    await p.waitForLoadState('load'); await p.waitForTimeout(200);
    const vt = await p.evaluate(() => sessionStorage.vtSwap === 'true');  // a página que sai pede a transição (se a nova ficar pronta antes da captura, o browser navega normalmente)
    check(`transição entre páginas (${name}): ${expected ? 'o browser anima a navegação' : 'sem animação'}`, vt === expected, `(${vt})`);
    await ctx.close();
  }
}

// Botão "voltar ao topo": só aparece depois de descer, nunca tapa o botão Reservar, leva ao topo e devolve o foco.
const TO_TOP = { pt: 'Voltar ao topo', en: 'Back to top', de: 'Nach oben', es: 'Volver arriba', fr: 'Retour en haut' };
async function toTopChecks({ browser, base }, check, url, opts) {
  const lang = LOCATE[url]?.lang;
  const label = TO_TOP[lang];
  for (const [name, vp] of [['desktop', { width: 1280, height: 800 }], ['telemóvel', { width: 375, height: 700 }]]) {
    const ctx = await browser.newContext({ viewport: vp });
    const p = await ctx.newPage(); await p.goto(base + url); await p.waitForTimeout(300);
    const btn = p.locator('.to-top');
    check(`voltar ao topo (${name}): existe um só botão`, (await btn.count()) === 1);
    check(`voltar ao topo (${name}): nome acessível "${label}"`, (await btn.getAttribute('aria-label')) === label, `(${await btn.getAttribute('aria-label')})`);
    check(`voltar ao topo (${name}): escondido no topo e fora da ordem de tabulação`, !(await btn.isVisible()) && (await btn.evaluate((e) => getComputedStyle(e).visibility)) === 'hidden');
    const max = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    if (max < 500) { check(`voltar ao topo (${name}): página curta, não precisa de botão`, true); await ctx.close(); continue; }
    await p.evaluate(() => scrollTo({ top: 700, behavior: 'instant' })); await p.waitForTimeout(500);
    check(`voltar ao topo (${name}): aparece depois de descer`, await btn.isVisible());
    const r = await btn.boundingBox();
    check(`voltar ao topo (${name}): alvo de toque ≥ 44px e dentro do ecrã`, !!r && r.width >= 44 && r.height >= 44 && r.x + r.width <= vp.width && r.y + r.height <= vp.height, JSON.stringify(r));
    if (opts.sticky !== false && vp.width < 768) {
      const s = await p.locator('.sticky-cta').boundingBox();
      const overlap = !!r && !!s && r.x < s.x + s.width && r.x + r.width > s.x && r.y < s.y + s.height && r.y + r.height > s.y;
      check('voltar ao topo (telemóvel): não tapa o botão Reservar', !!s && !overlap, JSON.stringify({ r, s }));
    }
    await btn.focus(); await p.keyboard.press('Enter');
    await p.waitForFunction(() => scrollY === 0, null, { timeout: 4000 }).catch(() => {});
    check(`voltar ao topo (${name}): leva ao topo`, (await p.evaluate(() => scrollY)) === 0);
    check(`voltar ao topo (${name}): o foco fica no cabeçalho e o botão volta a esconder-se`, (await p.evaluate(() => !!document.activeElement.closest('.site-header'))) && !(await btn.isVisible()));
    await ctx.close();
  }
  const nj = await browser.newContext({ javaScriptEnabled: false });
  const pn = await nj.newPage(); await pn.goto(base + url);
  check('voltar ao topo: sem JS não aparece (não faria nada)', !(await pn.locator('.to-top').isVisible()));
  await nj.close();
}

// ---------- Idiomas (PT, EN, DE, ES, FR) ----------
const LANGS = ['pt', 'en', 'de', 'es', 'fr'];
const HREFLANG = { pt: 'pt-PT', en: 'en', de: 'de', es: 'es', fr: 'fr' };
const SLUGS = {
  pt: ['/', '/a-casa/', '/quartos/', '/vinho-e-douro/', '/galeria/', '/reservas/', '/contactos/'],
  en: ['/en/', '/en/the-house/', '/en/rooms/', '/en/wine-and-douro/', '/en/gallery/', '/en/booking/', '/en/contact/'],
  de: ['/de/', '/de/das-haus/', '/de/zimmer/', '/de/wein-und-douro/', '/de/galerie/', '/de/buchung/', '/de/kontakt/'],
  es: ['/es/', '/es/la-casa/', '/es/habitaciones/', '/es/vino-y-douro/', '/es/galeria/', '/es/reservas/', '/es/contacto/'],
  fr: ['/fr/', '/fr/la-maison/', '/fr/chambres/', '/fr/vin-et-douro/', '/fr/galerie/', '/fr/reservation/', '/fr/contact/'],
};
const LOCATE = {};  // url -> { lang, idx }
for (const l of LANGS) SLUGS[l].forEach((u, idx) => { LOCATE[u] = { lang: l, idx }; });
const LANG_NAMES = { pt: 'Português', en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français' };
const PT_WORDS = /\b(Reservar|Quartos|Galeria|Contactos|Pedir|Saltar|Siga-nos|Todos os direitos|Casa de banho)\b/;
const PT_WORDS_ES = /\b(Quartos|Galeria|Contactos|Pedir|Siga-nos|Todos os direitos|Casa de banho)\b/;  // em espanhol 'Reservar' e 'Saltar' existem
const EN_WORDS = /\b(Request a booking|See the rooms|Where to sleep|Stay with us|Skip to content|Follow us|All rights reserved)\b/;

// Cada página tem hreflang para as 5 versões, um menu de idiomas com as 5 páginas gémeas, e nenhuma palavra de outro idioma.
async function pairChecks({ page, check, browser, base }, url) {
  const { lang, idx } = LOCATE[url];
  const site = 'https://www.casadosruis.com';
  const alt = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => [l.hreflang, l.getAttribute('href')])));
  const want = Object.fromEntries([...LANGS.map((l) => [HREFLANG[l], site + SLUGS[l][idx]]), ['x-default', site + SLUGS.pt[idx]]]);
  check('hreflang das 5 versões e x-default', JSON.stringify(alt, Object.keys(want).sort()) === JSON.stringify(want, Object.keys(want).sort()), JSON.stringify(alt));
  const links = await page.locator('.lang-menu a').evaluateAll((els) => els.map((e) => ({ href: new URL(e.getAttribute('href'), location.href).pathname, hl: e.getAttribute('hreflang'), lang: e.getAttribute('lang'), cur: e.getAttribute('aria-current'), text: e.textContent.trim(), flag: !!e.querySelector('img[alt=""][width][height]') })));
  const wantLinks = LANGS.map((l) => ({ href: SLUGS[l][idx], hl: HREFLANG[l], lang: HREFLANG[l], text: LANG_NAMES[l] }));
  check('menu de idiomas leva à página gémea em cada idioma', links.length === 5 && wantLinks.every((w) => links.some((x) => x.href === w.href && x.hl === w.hl && x.lang === w.lang && x.text === w.text)), JSON.stringify(links.map((x) => x.href)));
  check('menu de idiomas marca o idioma atual e tem bandeira em todos', links.filter((x) => x.cur === 'true').length === 1 && links.find((x) => x.cur === 'true').href === url && links.every((x) => x.flag));
  const sumBorder = await page.locator('.lang-menu summary').evaluate((e) => { const c = getComputedStyle(e); return [c.borderTopWidth, c.borderRightWidth, c.borderBottomWidth, c.borderLeftWidth].join(' '); });
  check('botão do menu de idiomas sem retângulo à volta', sumBorder === '0px 0px 0px 0px', `(${sumBorder})`);
  // teclado: Enter abre, Esc fecha
  const sum = page.locator('.lang-menu summary');
  await page.setViewportSize({ width: 1440, height: 900 });
  await sum.focus(); await page.keyboard.press('Enter');
  const opened = await page.locator('.lang-menu').evaluate((e) => e.open);
  await page.keyboard.press('Escape');
  const closed = await page.locator('.lang-menu').evaluate((e) => !e.open);
  check('menu de idiomas abre com Enter e fecha com Esc', opened && closed, `(abriu=${opened}, fechou=${closed})`);
  if (lang !== 'pt') {
    const text = await page.locator('body').innerText();
    const m = text.match(lang === 'es' ? PT_WORDS_ES : PT_WORDS);
    check('sem palavras portuguesas fora do português', !m, m ? `(${m[0]})` : '');
  }
  if (!['pt', 'en'].includes(lang)) {
    const m = (await page.locator('body').innerText()).match(EN_WORDS);
    check('sem frases em inglês fora do inglês', !m, m ? `(${m[0]})` : '');
  }
}

// ---------- Formulário de reservas (PT e EN) ----------
const PT_BOOK = { h1: 'Reservar', sending: 'A enviar', success: 'Pedido enviado', failure: 'Não foi possível', mail: 'Pedido de reserva' };
const EN_BOOK = { h1: 'Book', sending: 'Sending', success: 'Request sent', failure: 'Could not send', mail: 'Booking request' };
const DE_BOOK = { h1: 'Buchen', sending: 'Wird gesendet', success: 'Anfrage gesendet', failure: 'konnte nicht gesendet', mail: 'Buchungsanfrage' };
const ES_BOOK = { h1: 'Reservar', sending: 'Enviando', success: 'Solicitud enviada', failure: 'No se pudo enviar', mail: 'Solicitud de reserva' };
const FR_BOOK = { h1: 'Réserver', sending: 'Envoi en cours', success: 'Demande envoyée', failure: "Impossible d'envoyer", mail: 'Demande de réservation' };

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

  // O formulário não aponta para mailto: (o Chrome trata-o como conteúdo inseguro em HTTPS e baixa as Boas práticas do Lighthouse).
  const formAttrs = await page.locator('#reserva').evaluate((f) => ({ a: f.getAttribute('action'), m: f.getAttribute('method'), e: f.getAttribute('enctype') }));
  check('formulário sem action mailto: (HTTPS limpo)', !formAttrs.a && !formAttrs.m && !formAttrs.e, JSON.stringify(formAttrs));
  const nj = await ctx.browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  const pj = await nj.newPage(); await pj.goto(ctx.base + url);
  check('sem JS o formulário esconde-se e aparece a nota com os contactos', !(await pj.locator('#reserva').isVisible()) && (await pj.locator('.booking-nojs').isVisible()) && (await pj.locator('.aside-card a[href^="tel:"]').first().isVisible()) && (await pj.locator('.aside-card a[href^="mailto:"]').isVisible()));
  await nj.close();
  check('com JS não aparece a nota sem JS', !(await page.locator('.booking-nojs').isVisible()));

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
  await lightboxLayoutChecks(ctx, url, n);
  await commonChecks(ctx, url);
}

// Visualizador de fotografias: ecrã inteiro, foto inteira (sem cortes), setas e legenda sempre à vista, fecha ao tocar fora.
async function lightboxLayoutChecks({ browser, base, check }, url, n) {
  const box = (loc) => loc.boundingBox();
  for (const [name, vp, touch] of [['desktop', { width: 1280, height: 800 }, false], ['telemóvel', { width: 390, height: 780 }, true]]) {
    const ctx = await browser.newContext({ viewport: vp, hasTouch: touch });
    const p = await ctx.newPage(); await p.goto(base + url);
    await p.locator('.gallery-item').nth(2).click(); await p.waitForTimeout(500);
    const dlg = p.locator('dialog.lightbox'), img = dlg.locator('img');
    await p.waitForFunction(() => document.querySelector('dialog.lightbox img')?.complete && document.querySelector('dialog.lightbox img').naturalWidth > 0);
    const d = await box(dlg), i = await box(img);
    const L = `visualizador (${name}): `;
    check(L + 'ocupa o ecrã todo (sem cartão a flutuar)', !!d && Math.abs(d.x) <= 1 && Math.abs(d.y) <= 1 && Math.abs(d.width - vp.width) <= 1 && Math.abs(d.height - vp.height) <= 1, JSON.stringify(d));
    const nat = await img.evaluate((e) => e.naturalWidth / e.naturalHeight);
    check(L + 'foto inteira, dentro do ecrã e sem deformar', !!i && i.x >= 0 && i.y >= 0 && i.x + i.width <= vp.width && i.y + i.height <= vp.height && Math.abs(i.width / i.height - nat) / nat < 0.02, JSON.stringify({ i, nat }));
    check(L + 'a foto é grande (≥ 55% da altura ou 90% da largura)', !!i && (i.height >= vp.height * 0.55 || i.width >= vp.width * 0.9), JSON.stringify(i));
    const cap = await box(dlg.locator('.lightbox-caption')), cnt = dlg.locator('.lightbox-count');
    check(L + 'legenda dentro do ecrã, por baixo da foto', !!cap && cap.y + cap.height <= vp.height && cap.y >= i.y + i.height - 1, JSON.stringify({ cap, i }));
    check(L + `contador "3 / ${n}"`, ((await cnt.innerText()) || '').replace(/\s+/g, '') === `3/${n}`, await cnt.innerText());
    const bs = {}; for (const k of ['close', 'prev', 'next']) bs[k] = await box(dlg.locator('.lightbox-' + k));
    const inScreen = (r) => !!r && r.x >= 0 && r.y >= 0 && r.x + r.width <= vp.width && r.y + r.height <= vp.height && r.width >= 44 && r.height >= 44;
    check(L + 'fechar, anterior e seguinte à vista e com ≥ 44px', Object.values(bs).every(inScreen), JSON.stringify(bs));
    const hit = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    check(L + 'as setas não tapam a foto', !hit(bs.prev, i) && !hit(bs.next, i), JSON.stringify({ bs, i }));
    check(L + 'a página por trás não se mexe', (await p.evaluate(() => getComputedStyle(document.documentElement).overflow)) === 'hidden');
    // tocar na foto não fecha; tocar no escuro fecha
    await p.mouse.click(i.x + i.width / 2, i.y + i.height / 2); await p.waitForTimeout(150);
    check(L + 'clicar na foto não fecha', await dlg.evaluate((e) => e.open));
    if (touch) {
      const before = await img.getAttribute('src');
      const swipe = (x0, x1) => p.evaluate(([x0, x1]) => {
        const el = document.querySelector('dialog.lightbox img'); const mk = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 });
        el.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(x0)], changedTouches: [mk(x0)], bubbles: true }));
        el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [mk(x1)], bubbles: true }));
      }, [x0, x1]);
      await swipe(300, 100); const next = await img.getAttribute('src');
      await swipe(100, 300); const back = await img.getAttribute('src');
      check(L + 'deslizar para a esquerda avança e para a direita volta', next !== before && back === before, JSON.stringify({ before, next, back }));
    }
    await p.mouse.click(Math.min(8, i.x > 12 ? 8 : 2), vp.height - 8); await p.waitForTimeout(250);
    check(L + 'clicar no escuro fecha', !(await dlg.evaluate((e) => e.open)));
    await ctx.close();
  }
}

// ---------- Quartos (PT e EN) ----------
async function roomsChecks(ctx, url, h1, duplo, suite) {
  const { page, check } = ctx;
  check('h1 dos quartos', (await page.locator('h1').innerText()).trim() === h1);
  const rooms = await page.locator('.room').evaluateAll((els) => els.map((e) => ({
    name: e.querySelector('h2')?.innerText || '',
    alt: e.querySelector('img')?.getAttribute('alt') || '',
    book: !!e.querySelector('a[href$="/reservas/"], a[href$="/booking/"], a[href$="/buchung/"], a[href$="/reservation/"]'),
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

// Carta de ovos (pequeno-almoço) em texto, com ilustrações próprias em linha dourada.
const EGG_H2 = { pt: 'Carta de ovos', en: 'Egg menu', de: 'Eierkarte', es: 'Carta de huevos', fr: 'Carte des œufs' };
const EGG_PRICE = { pt: '5,00 €', en: '€5.00', de: '5,00 €', es: '5,00 €', fr: '5,00 €' };
async function breakfastChecks({ page, check }, lang) {
  const b = page.locator('.breakfast');
  check('pequeno-almoço: secção com o título da carta', (await b.locator('h2').innerText().catch(() => '')).trim() === EGG_H2[lang]);
  const items = await b.locator('.egg-item').evaluateAll((els) => els.map((e) => {
    const svg = e.querySelector('svg'); const r = svg?.getBoundingClientRect();
    return { name: e.querySelector('.egg-name')?.innerText.trim() || '', price: e.querySelector('.egg-price')?.innerText.trim() || '', hidden: svg?.getAttribute('aria-hidden') === 'true', paths: svg?.querySelectorAll('path, circle, ellipse').length || 0, w: Math.round(r?.width || 0), color: svg ? getComputedStyle(svg).color : '' };
  }));
  check('pequeno-almoço: 3 pratos, cada um com nome e ilustração decorativa', items.length === 3 && items.every((i) => i.name.length > 5 && i.hidden && i.paths >= 2), JSON.stringify(items));
  check(`pequeno-almoço: só o presunto com ovos tem preço (${EGG_PRICE[lang]})`, items.filter((i) => i.price).length === 1 && items[2].price === EGG_PRICE[lang], JSON.stringify(items.map((i) => i.price)));
  check('pequeno-almoço: ilustrações a dourado do tema e com 40–64px', items.every((i) => i.color === 'rgb(201, 169, 97)' && i.w >= 40 && i.w <= 64), JSON.stringify(items.map((i) => [i.color, i.w])));
  check('pequeno-almoço: ilustrações inline, sem pedidos externos', (await b.locator('svg image, svg use').count()) === 0 && (await b.locator('img').count()) === 0);
  const txt = await b.innerText();
  check('pequeno-almoço: pedido à mesa, ovos cozidos no buffet e despedida', (await b.locator('.egg-order').innerText()).length > 20 && (await b.locator('.egg-note').innerText()).length > 20 && (await b.locator('.egg-bye').innerText()).length > 8, txt.slice(0, 60));
}

async function wineChecks(ctx, url, h1) {
  const { page, check } = ctx;
  check('h1', (await page.locator('h1').innerText()).trim() === h1);
  const ph = await page.locator('[data-placeholder="substituir"] img').evaluateAll((els) => els.map((e) => e.getAttribute('alt') || ''));
  check('imagem reservada com alt', ph.length >= 1 && ph.every((a) => a.length > 5), JSON.stringify(ph));
  check('liga à reserva', (await page.locator('main a[href$="/reservas/"], main a[href$="/booking/"], main a[href$="/buchung/"], main a[href$="/reservation/"]').count()) >= 1);
  await commonChecks(ctx, url);
}

// Hero: sem a linha "Boutique · Wine · Tourism" e com texto legível sobre a fotografia (medido nos pixeis reais).
async function heroChecks({ page, check }) {
  const copy = (await page.locator('.hero h1').innerText()) + ' ' + (await page.locator('.hero .lead').innerText());
  check('hero sem a fórmula "no coração de" nem adjetivos de catálogo', !/coração|heart of|Herzen|corazón|cœur|histórico|historic|historisch|histórico|historique/i.test(copy), copy.slice(0, 80));
  check('hero com factos concretos da casa (granito, fogão, pequeno-almoço)', /granit/i.test(copy) && /(fog[aã]o|stove|Holzofen|estufa|poêle)/i.test(copy) && /(pequeno-almo|breakfast|Frühstück|desayuno|petit-déjeuner)/i.test(copy), copy.slice(-90));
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
  check('quartos ligam à página dos quartos', (await page.locator('.ed-strip a[href$="/quartos/"], .ed-strip a[href$="/rooms/"], .ed-strip a[href$="/zimmer/"], .ed-strip a[href$="/habitaciones/"], .ed-strip a[href$="/chambres/"]').count()) === 5);
}

// Hero: botão "Pedir reserva" e ligação "Ver os quartos" (sem barra de datas).
async function heroButtonsChecks({ page, check }, bookUrl, roomsUrl) {
  const h = await page.locator('.hero').evaluate((e) => ({
    forms: e.querySelectorAll('form').length,
    wine: [...e.querySelectorAll('.hero-actions a.btn--wine')].map((a) => new URL(a.href).pathname),
    ghost: [...e.querySelectorAll('.hero-actions a.btn--ghost')].map((a) => new URL(a.href).pathname),
  }));
  check('hero sem barra de datas', h.forms === 0, JSON.stringify(h));
  check('hero com o botão de reserva e a ligação aos quartos', JSON.stringify(h.wine) === JSON.stringify([bookUrl]) && JSON.stringify(h.ghost) === JSON.stringify([roomsUrl]), JSON.stringify(h));
}

// Cabeçalho: transparente no topo, fixo e em vidro fosco ao descer; o menu continua legível sobre qualquer parte da página.
async function glassHeaderChecks({ page, check, browser, base }, url) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(600);
  const top = await page.locator('.site-header').evaluate((e) => { const c = getComputedStyle(e); return { pos: c.position, bg: c.backgroundColor, scrolled: e.classList.contains('is-scrolled'), blur: c.backdropFilter || c.webkitBackdropFilter || 'none' }; });
  const alpha = (bg) => { const m = /\/\s*([\d.]+)\)/.exec(bg); return bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent' ? 0 : m ? parseFloat(m[1]) : 1; };
  check('cabeçalho fixo e transparente no topo', top.pos === 'fixed' && !top.scrolled && alpha(top.bg) === 0, JSON.stringify(top));
  await page.evaluate(() => scrollTo({ top: 500, behavior: 'instant' })); await page.waitForTimeout(500);
  const sc = await page.locator('.site-header').evaluate((e) => { const c = getComputedStyle(e); return { pos: c.position, bg: c.backgroundColor, scrolled: e.classList.contains('is-scrolled'), blur: c.backdropFilter || c.webkitBackdropFilter || 'none', border: c.borderBottomColor }; });
  check('ao descer o cabeçalho continua fixo e passa a vidro (desfocado e translúcido)', sc.pos === 'fixed' && sc.scrolled && /blur\(/.test(sc.blur) && alpha(sc.bg) > 0.3 && alpha(sc.bg) < 0.95, JSON.stringify(sc));
  const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
  check('o cabeçalho fixo não tapa o que recebe foco (scroll-padding-top)', pad >= 70, `(${pad}px)`);
  // legibilidade do menu sobre vários pontos da página (pixels reais por trás do texto, já com o vidro)
  const hh = await page.locator('.site-header').boundingBox();
  const ys = [300, 900, 1500, 2100, 2700, 3300];
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const worst = [];
  for (const y of ys) {
    if (y > total) continue;
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(450);
    const box = await page.locator('.site-header .nav a:not(.btn)').first().boundingBox();
    if (!box) continue;
    if (box.y < 0 || box.y + box.height > 900) { worst.push([y, 0]); continue; }   // o menu nem está à vista
    await page.locator('.site-header .nav, .site-header .brand, .site-header .nav-toggle').evaluateAll((els) => els.forEach((e) => { e.style.visibility = 'hidden'; }));
    await page.waitForTimeout(80);
    const png = (await page.screenshot({ clip: box })).toString('base64');
    await page.locator('.site-header .nav, .site-header .brand, .site-header .nav-toggle').evaluateAll((els) => els.forEach((e) => { e.style.visibility = ''; }));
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
    worst.push([y, +ratio.toFixed(2)]);
  }
  check('menu legível sobre todas as zonas da página (contraste ≥ 4.5)', worst.length >= 3 && worst.every(([, r]) => r >= 4.5), JSON.stringify(worst));
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  // sem JavaScript o cabeçalho não fica fixo por cima do conteúdo
  const nj = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const pj = await nj.newPage(); await pj.goto(base + url);
  check('sem JS o cabeçalho não fica fixo (não tapa o texto)', (await pj.locator('.site-header').evaluate((e) => getComputedStyle(e).position)) !== 'fixed');
  await nj.close();
}

const wrap = (url, fn) => async (ctx) => { await fn(ctx); await pairChecks(ctx, url); };

// O que se espera de cada página, por idioma.
const EXPECT = {
  pt: { home: 'Cinco quartos numa casa antiga de Tabuaço, de frente para o jardim.', house: 'A Casa', houseMust: ['Jardim Conde Ferreira', 'Rua Abel Barradas', 'firma que a reconstruiu'], rooms: 'Quartos', duplo: /Duplo/, suite: /Suite/, wine: 'Vinho e Douro', gallery: 'Galeria', book: PT_BOOK, contact: 'Contactos' },
  en: { home: 'Five rooms in an old house in Tabuaço, facing the garden.', house: 'The House', houseMust: ['Conde Ferreira Garden', 'Rua Abel Barradas', 'firm that rebuilt'], rooms: 'Rooms', duplo: /Double/, suite: /Suite/, wine: 'Wine and Douro', gallery: 'Gallery', book: EN_BOOK, contact: 'Contact' },
  de: { home: 'Fünf Zimmer in einem alten Haus in Tabuaço, gegenüber dem Garten.', house: 'Das Haus', houseMust: ['Jardim Conde Ferreira', 'Rua Abel Barradas', 'Firma, die es'], rooms: 'Zimmer', duplo: /Doppel/, suite: /Suite/, wine: 'Wein und Douro', gallery: 'Galerie', book: DE_BOOK, contact: 'Kontakt' },
  es: { home: 'Cinco habitaciones en una casa antigua de Tabuaço, frente al jardín.', house: 'La Casa', houseMust: ['Jardim Conde Ferreira', 'Rua Abel Barradas', 'empresa que la reconstruyó'], rooms: 'Habitaciones', duplo: /Doble/, suite: /Suite/, wine: 'Vino y Douro', gallery: 'Galería', book: ES_BOOK, contact: 'Contacto' },
  fr: { home: 'Cinq chambres dans une maison ancienne de Tabuaço, face au jardin.', house: 'La Maison', houseMust: ['Jardim Conde Ferreira', 'Rua Abel Barradas', "entreprise qui l'a reconstruite"], rooms: 'Chambres', duplo: /Double/, suite: /Suite/, wine: 'Vin et Douro', gallery: 'Galerie', book: FR_BOOK, contact: 'Contact' },
};

export const pageChecks = {
  '/404.html': async ({ page, check }) => {
    check('404 sem ficheiros externos (funciona em qualquer subpasta)', (await page.locator('link[rel="stylesheet"], img, script[src]').count()) === 0);
    check('404 tem estilo inline', (await page.locator('style').count()) >= 1);
    check('404 liga ao início', (await page.locator('a[href="/"]').count()) >= 1);
  },
};
for (const lang of LANGS) {
  const [home, house, rooms, wine, gallery, book, contact] = SLUGS[lang];
  const E = EXPECT[lang];
  pageChecks[home] = wrap(home, async (ctx) => {
    ctx.check('h1 do Início', (await ctx.page.locator('h1').innerText()).trim() === E.home);
    await heroChecks(ctx);
    await heroButtonsChecks(ctx, book, rooms);
    await editorialChecks(ctx, home);
    await glassHeaderChecks(ctx, home);
    await commonChecks(ctx, home);
  });
  pageChecks[house] = wrap(house, async (c) => { await breakfastChecks(c, lang); await textPage(c, house, E.house, E.houseMust); });
  pageChecks[rooms] = wrap(rooms, (c) => roomsChecks(c, rooms, E.rooms, E.duplo, E.suite));
  pageChecks[wine] = wrap(wine, (c) => wineChecks(c, wine, E.wine));
  pageChecks[gallery] = wrap(gallery, (c) => galleryChecks(c, gallery, E.gallery));
  pageChecks[book] = wrap(book, (c) => bookingChecks(c, book, E.book));
  pageChecks[contact] = wrap(contact, (c) => contactChecks(c, contact, E.contact));
}
