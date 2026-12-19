// Verificações específicas de cada página. Chave: caminho (URL) da página.
// Cada função recebe ({ page, check, base, browser }) e regista resultados com check(nome, condição, detalhe).

// Verificações comuns de cabeçalho/rodapé/imagens, usadas por todas as páginas.
async function commonChecks({ page, check, base, browser }, url) {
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

  // Menu móvel: abre com Enter, fecha com Esc.
  const mob = await browser.newContext({ viewport: { width: 375, height: 800 } });
  const p3 = await mob.newPage();
  await p3.goto(base + url);
  const t = p3.locator('.nav-toggle');
  check('menu móvel começa fechado', (await t.getAttribute('aria-expanded')) === 'false');
  await t.focus(); await p3.keyboard.press('Enter');
  check('menu abre com Enter', (await t.getAttribute('aria-expanded')) === 'true');
  await p3.keyboard.press('Escape');
  check('menu fecha com Esc', (await t.getAttribute('aria-expanded')) === 'false');
  const sticky = await p3.locator('.sticky-cta').boundingBox();
  check('botão fixo Reservar visível no telemóvel', !!sticky && sticky.y > 400);
  await mob.close();
}

export const pageChecks = {
  '/': async (ctx) => {
    const { page, check } = ctx;
    check('h1 do Início', (await page.locator('h1').innerText()).trim() === 'Dormir no coração do Douro Vinhateiro');
    await commonChecks(ctx, '/');
  },
  '/a-casa/': async (ctx) => {
    const { page, check } = ctx;
    check('h1 A Casa', (await page.locator('h1').innerText()).trim() === 'A Casa');
    const t = await page.locator('main').innerText();
    check('menciona Jardim Conde Ferreira', t.includes('Jardim Conde Ferreira'));
    check('menciona Rua Abel Barradas', t.includes('Rua Abel Barradas'));
    await commonChecks(ctx, '/a-casa/');
  },
  '/quartos/': async (ctx) => {
    const { page, check } = ctx;
    check('h1 Quartos', (await page.locator('h1').innerText()).trim() === 'Quartos');
    const rooms = await page.locator('.room').evaluateAll((els) => els.map((e) => ({
      name: e.querySelector('h2')?.innerText || '',
      alt: e.querySelector('img')?.getAttribute('alt') || '',
      book: !!e.querySelector('a[href="/reservas/"]'),
    })));
    check('exatamente 5 quartos', rooms.length === 5, `(${rooms.length})`);
    check('3 duplos e 2 suites', rooms.filter((r) => /Duplo/.test(r.name)).length === 3 && rooms.filter((r) => /Suite/.test(r.name)).length === 2, JSON.stringify(rooms.map((r) => r.name)));
    check('cada quarto tem imagem com alt', rooms.every((r) => r.alt.length > 5));
    check('cada quarto liga a /reservas/', rooms.every((r) => r.book));
    await commonChecks(ctx, '/quartos/');
  },
  '/vinho-e-douro/': async (ctx) => {
    const { page, check } = ctx;
    check('h1 Vinho e Douro', (await page.locator('h1').innerText()).trim() === 'Vinho e Douro');
    const ph = await page.locator('[data-placeholder="substituir"] img').evaluateAll((els) => els.map((e) => e.getAttribute('alt') || ''));
    check('imagem reservada com alt', ph.length >= 1 && ph.every((a) => a.length > 5), JSON.stringify(ph));
    check('liga a /reservas/', (await page.locator('main a[href="/reservas/"]').count()) >= 1);
    await commonChecks(ctx, '/vinho-e-douro/');
  },
  '/galeria/': async (ctx) => {
    const { page, check, base, browser } = ctx;
    check('h1 Galeria', (await page.locator('h1').innerText()).trim() === 'Galeria');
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
    const p1 = await noJs.newPage(); await p1.goto(base + '/galeria/');
    check('sem JS não existe diálogo, só links', (await p1.locator('dialog').count()) === 0 && (await p1.locator('.gallery-item[href]').count()) === n);
    await noJs.close();
    await commonChecks(ctx, '/galeria/');
  },
};
