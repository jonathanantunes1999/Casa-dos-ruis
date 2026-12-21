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
  const arrow = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  dialog.innerHTML = `<button class="lightbox-btn lightbox-close" type="button" aria-label="${T[1]}">${arrow('M6 6l12 12M18 6L6 18')}</button>
    <div class="lightbox-stage"><img alt="" width="1400" height="1050"></div>
    <div class="lightbox-bar">
      <button class="lightbox-btn lightbox-prev" type="button" aria-label="${T[2]}">${arrow('M15 5l-7 7 7 7')}</button>
      <div class="lightbox-text" aria-live="polite"><p class="lightbox-caption"></p><p class="lightbox-count"></p></div>
      <button class="lightbox-btn lightbox-next" type="button" aria-label="${T[3]}">${arrow('M9 5l7 7-7 7')}</button>
    </div>`;
  document.body.append(dialog);
  const img = dialog.querySelector('img');
  const caption = dialog.querySelector('.lightbox-caption');
  const count = dialog.querySelector('.lightbox-count');
  let index = 0, opener = null;

  const show = (i) => {
    index = (i + items.length) % items.length;
    const a = items[index];
    const thumb = a.querySelector('img');
    img.width = thumb.getAttribute('width'); img.height = thumb.getAttribute('height');
    img.src = a.getAttribute('href');
    img.alt = a.querySelector('img').alt;
    caption.textContent = img.alt;
    count.textContent = `${index + 1} / ${items.length}`;
    for (const k of [index - 1, index + 1]) new Image().src = items[(k + items.length) % items.length].getAttribute('href');  // pré-carrega as vizinhas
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
  dialog.addEventListener('click', (e) => { if (!e.target.closest('img, button, .lightbox-text')) dialog.close(); });  // tocar no escuro fecha
  let x0 = null, y0 = 0;  // deslizar no telemóvel
  dialog.addEventListener('touchstart', (e) => { x0 = e.changedTouches[0].clientX; y0 = e.changedTouches[0].clientY; }, { passive: true });
  dialog.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1));
  });
  dialog.addEventListener('close', () => opener && opener.focus());
}
