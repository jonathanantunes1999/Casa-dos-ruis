// Barra de datas do hero: datas mínimas a partir de hoje; a saída é sempre depois da entrada.
const bar = document.querySelector('.hero-book');
if (bar) {
  const pad = (n) => String(n).padStart(2, '0');
  const d = new Date();
  const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const entrada = bar.querySelector('[name="entrada"]'), saida = bar.querySelector('[name="saida"]');
  entrada.min = today; saida.min = today;
  entrada.addEventListener('change', () => {
    if (!entrada.value) return;
    saida.min = entrada.value;
    if (saida.value && saida.value <= entrada.value) saida.value = '';
  });
}
