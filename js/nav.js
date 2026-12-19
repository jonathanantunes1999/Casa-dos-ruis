document.documentElement.classList.add('js-nav');
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('menu');
if (toggle && nav) {
  const set = (open) => { toggle.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open); };
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { set(false); toggle.focus(); } });
}
