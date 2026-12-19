const items = [...document.querySelectorAll('.gallery-item')];
if (items.length && typeof HTMLDialogElement === 'function') {
  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', document.documentElement.lang === 'en' ? 'Photo viewer' : 'Visualizador de fotografias');
  const en = document.documentElement.lang === 'en';
  dialog.innerHTML = `<button class="lightbox-btn lightbox-close" type="button" aria-label="${en ? 'Close' : 'Fechar'}">×</button>
    <button class="lightbox-btn lightbox-prev" type="button" aria-label="${en ? 'Previous photo' : 'Foto anterior'}">‹</button>
    <img alt="" width="1400" height="1050">
    <button class="lightbox-btn lightbox-next" type="button" aria-label="${en ? 'Next photo' : 'Foto seguinte'}">›</button>
    <p class="lightbox-caption"></p>`;
  document.body.append(dialog);
  const img = dialog.querySelector('img');
  const caption = dialog.querySelector('.lightbox-caption');
  let index = 0, opener = null;

  const show = (i) => {
    index = (i + items.length) % items.length;
    const a = items[index];
    const thumb = a.querySelector('img');
    img.width = thumb.getAttribute('width'); img.height = thumb.getAttribute('height');
    img.src = a.getAttribute('href');
    img.alt = a.querySelector('img').alt;
    caption.textContent = img.alt;
  };
  items.forEach((a, i) => a.addEventListener('click', (e) => {
    e.preventDefault(); opener = a; show(i); dialog.showModal();
  }));
  dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.lightbox-prev').addEventListener('click', () => show(index - 1));
  dialog.querySelector('.lightbox-next').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'Tab') {  // o foco fica sempre dentro do diálogo
      const f = [...dialog.querySelectorAll('button')];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => opener && opener.focus());
}
