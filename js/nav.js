document.documentElement.classList.add('js-nav');
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('menu');
if (toggle && nav) {
  const set = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { set(false); toggle.focus(); }
  });
}

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

// Menu de idiomas (<details>): Esc fecha e devolve o foco; clicar fora fecha.
const langMenu = document.querySelector('.lang-menu');
if (langMenu) {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && langMenu.open) { langMenu.open = false; langMenu.querySelector('summary').focus(); }
  });
  document.addEventListener('click', (e) => { if (langMenu.open && !langMenu.contains(e.target)) langMenu.open = false; });
}

// Cabeçalho: transparente no topo; ao descer passa a vidro fosco (classe is-scrolled).
const siteHeader = document.querySelector('.site-header');
if (siteHeader) {
  const update = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

// Botão "voltar ao topo": aparece depois de descer; leva ao topo e devolve o foco ao cabeçalho.
const toTop = document.querySelector('.to-top');
if (toTop) {
  const show = () => toTop.classList.toggle('is-visible', window.scrollY > 600);
  show();
  window.addEventListener('scroll', show, { passive: true });
  toTop.addEventListener('click', () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    document.querySelector('.brand')?.focus({ preventScroll: true });
  });
}
