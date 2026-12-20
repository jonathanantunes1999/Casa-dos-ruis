const items = document.querySelectorAll('.reveal');
const vines = document.querySelectorAll('.vine');
// A classe só existe quando este ficheiro corre: sem ele (lento ou bloqueado) o conteúdo fica visível.
document.documentElement.classList.add('js-reveal');
if (!('IntersectionObserver' in window)) {
  [...items, ...vines].forEach((el) => el.classList.add('is-visible'));
} else {
  const watch = (els, options) => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    }, options);
    els.forEach((el) => io.observe(el));
  };
  watch(items, { rootMargin: '0px 0px -10% 0px' });
  // A linha só arranca quando já está bem à vista (75%), para a animação não passar por baixo da dobra.
  watch(vines, { rootMargin: '0px 0px -8% 0px', threshold: 0.75 });
}
