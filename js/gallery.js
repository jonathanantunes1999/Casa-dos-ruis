const items = [...document.querySelectorAll('.gallery-item')];
if (items.length && typeof HTMLDialogElement === 'function') {
  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  const T = {
    pt: ['Visualizador de fotografias', 'Fechar', 'Foto anterior', 'Foto seguinte'],
    en: ['Photo viewer', 'Close', 'Previous photo', 'Next photo'],
    de: ['Fotobetrachter', 'Schließen', 'Vorheriges Foto', 'Nächstes Foto'],
    es: ['Visor de fotografías', 'Cerrar', 'Foto anterior', 'Foto siguiente'],
    fr: ['Visionneuse de photos', 'Fermer', 'Photo précédente', 'Photo suivante'],
  }[(document.documentElement.lang || 'pt').slice(0, 2)] || ['Visualizador de fotografias', 'Fechar', 'Foto anterior', 'Foto seguinte'];
  dialog.setAttribute('aria-label', T[0]);
  dialog.innerHTML = `<button class="lightbox-btn lightbox-close" type="button" aria-label="${T[1]}">×</button>
    <button class="lightbox-btn lightbox-prev" type="button" aria-label="${T[2]}">‹</button>
    <img alt="" width="1400" height="1050">
    <button class="lightbox-btn lightbox-next" type="button" aria-label="${T[3]}">›</button>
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
