const items = document.querySelectorAll('.reveal, .vine');
// A classe só existe quando este ficheiro corre: sem ele (lento ou bloqueado) o conteúdo fica visível.
document.documentElement.classList.add('js-reveal');
if (!('IntersectionObserver' in window)) {
  items.forEach((el) => el.classList.add('is-visible'));
} else {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -10% 0px' });
  items.forEach((el) => io.observe(el));
}
