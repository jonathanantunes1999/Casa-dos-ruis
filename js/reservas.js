// Endereço do serviço que recebe o formulário (POST em JSON). Vazio: o formulário abre o email já preenchido.
export const FORM_ENDPOINT = '';
const EMAIL = 'geral@casadosruis.com';
const WHATSAPP = '351925968305';
const FIELDS = ['nome', 'contacto', 'entrada', 'saida', 'pessoas', 'mensagem'];

const pad = (n) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

function readMessages() {
  const d = document.getElementById('reserva')?.dataset || {};
  return {
    nome: d.msgNome, nomeLongo: d.msgNomeLongo, contacto: d.msgContacto,
    entradaObrigatoria: d.msgEntradaObrigatoria, entradaPassado: d.msgEntradaPassado,
    saidaObrigatoria: d.msgSaidaObrigatoria, saidaAntes: d.msgSaidaAntes,
    pessoas: d.msgPessoas, mensagem: d.msgMensagem,
  };
}

export function validate(v, m = readMessages()) {
  const errors = {};
  const nome = (v.nome || '').trim();
  if (!nome) errors.nome = m.nome; else if (nome.length > 80) errors.nome = m.nomeLongo;

  const c = (v.contacto || '').trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
  const digits = c.replace(/[\s.\-()]/g, '');
  const isPhone = /^\+?\d{9,15}$/.test(digits);
  if (!isEmail && !isPhone) errors.contacto = m.contacto;

  if (!v.entrada) errors.entrada = m.entradaObrigatoria;
  else if (v.entrada < today()) errors.entrada = m.entradaPassado;
  if (!v.saida) errors.saida = m.saidaObrigatoria;
  else if (v.entrada && v.saida <= v.entrada) errors.saida = m.saidaAntes;

  const n = Number(v.pessoas);
  if (String(v.pessoas ?? '').trim() === '' || !Number.isInteger(n) || n < 1 || n > 10) errors.pessoas = m.pessoas;
  if ((v.mensagem || '').length > 1000) errors.mensagem = m.mensagem;
  return { ok: Object.keys(errors).length === 0, errors };
}

const LANG = () => (document.documentElement.lang || 'pt').slice(0, 2);
const TXT = {
  pt: { subject: 'Pedido de reserva', labels: ['Nome', 'Contacto', 'Entrada', 'Saída', 'Pessoas', 'Mensagem'], wa: (e, s, p) => `Olá! Gostaria de reservar na Casa dos Rui's. Entrada: ${e}, saída: ${s}, pessoas: ${p}.` },
  en: { subject: 'Booking request', labels: ['Name', 'Contact', 'Check-in', 'Check-out', 'Guests', 'Message'], wa: (e, s, p) => `Hello! I would like to book at Casa dos Rui's. Check-in: ${e}, check-out: ${s}, guests: ${p}.` },
  de: { subject: 'Buchungsanfrage', labels: ['Name', 'Kontakt', 'Anreise', 'Abreise', 'Personen', 'Nachricht'], wa: (e, s, p) => `Hallo! Ich möchte im Casa dos Rui's buchen. Anreise: ${e}, Abreise: ${s}, Personen: ${p}.` },
  es: { subject: 'Solicitud de reserva', labels: ['Nombre', 'Contacto', 'Entrada', 'Salida', 'Personas', 'Mensaje'], wa: (e, s, p) => `¡Hola! Me gustaría reservar en la Casa dos Rui's. Entrada: ${e}, salida: ${s}, personas: ${p}.` },
  fr: { subject: 'Demande de réservation', labels: ['Nom', 'Contact', 'Arrivée', 'Départ', 'Personnes', 'Message'], wa: (e, s, p) => `Bonjour ! Je voudrais réserver à la Casa dos Rui's. Arrivée : ${e}, départ : ${s}, personnes : ${p}.` },
};
const tx = () => TXT[LANG()] || TXT.pt;
const summary = (v) => {
  const L = tx().labels;
  return [`${L[0]}: ${v.nome}`, `${L[1]}: ${v.contacto}`, `${L[2]}: ${v.entrada}`, `${L[3]}: ${v.saida}`, `${L[4]}: ${v.pessoas}`, v.mensagem ? `${L[5]}: ${v.mensagem}` : ''].filter(Boolean).join('\n');
};

export function buildMailto(v) {
  const subject = `${tx().subject} - ${v.nome}`;
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary(v))}`;
}

function init(form) {
  const el = (id) => form.querySelector('#' + id);
  const wa = document.getElementById('whatsapp');
  const estado = document.getElementById('estado');
  const read = () => Object.fromEntries(FIELDS.map((f) => [f, el(f).value]));

  // Datas e pessoas vindas da barra do Início (?entrada=...&saida=...&pessoas=...)
  const q = new URLSearchParams(location.search);
  const isoDate = /^\d{4}-\d{2}-\d{2}$/;
  if (isoDate.test(q.get('entrada') || '')) el('entrada').value = q.get('entrada');
  if (isoDate.test(q.get('saida') || '')) el('saida').value = q.get('saida');
  const nQ = Number(q.get('pessoas'));
  if (Number.isInteger(nQ) && nQ >= 1 && nQ <= 10) el('pessoas').value = String(nQ);

  const entrada = el('entrada'), saida = el('saida');
  entrada.min = today(); saida.min = today();
  entrada.addEventListener('change', () => { if (entrada.value) saida.min = entrada.value; });

  const updateWhatsapp = () => {
    const v = read();
    const text = tx().wa(v.entrada || '-', v.saida || '-', v.pessoas || '-');
    wa.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
  };
  form.addEventListener('input', updateWhatsapp);
  updateWhatsapp();

  const render = (errors) => {
    for (const f of FIELDS) {
      const input = el(f), err = document.getElementById('err-' + f);
      if (errors[f]) {
        err.textContent = errors[f];
        input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'err-' + f);
      } else {
        err.textContent = '';
        input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby');
      }
    }
  };
  const say = (text, role = 'status') => { estado.setAttribute('role', role); estado.textContent = text; };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = read();
    const r = validate(values);
    render(r.errors);
    if (!r.ok) { say(''); form.querySelector('[aria-invalid="true"]').focus(); return; }
    const endpoint = form.dataset.endpoint || FORM_ENDPOINT;
    if (!endpoint) { say(form.dataset.opening); wa.classList.add('is-highlight'); location.href = buildMailto(values); return; }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true; wa.classList.remove('is-highlight'); say(form.dataset.sending);
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(values) });
      if (!res.ok) throw new Error(String(res.status));
      say(form.dataset.success);
    } catch {
      say(form.dataset.error, 'alert'); wa.classList.add('is-highlight');
    } finally { button.disabled = false; }
  });
}

const form = document.getElementById('reserva');
if (form) init(form);
