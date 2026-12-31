import sys, json, re, base64, subprocess, html as _html, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from gen import *
from PIL import Image
from i18n_a import HOME, ROOMS, CASA, EGGS
from i18n_b import WINE, GALLERY, GALLERY_PHOTOS, CONTACT, BOOK
import i18n_io
print('correções aplicadas:', i18n_io.apply())

# ---------------- A linha da colina (logo traçado) ----------------
_P = json.load(open(HERE / 'logo-parts.json'))
CENTER = "M395 336 C520 250 600 185 700 190 C760 195 700 330 720 420 C735 470 820 470 900 415 C1150 315 1400 205 1668 206"
_n = [0]
def vine():
    _n[0] += 1; n = _n[0]
    hill = _P['hill'] + ' ' + ' '.join(_P['leaf_extra'])
    grapes = ''.join(f'<path class="logo-fill grape" data-part="grape" style="--i:{i}" d="{g}"/>' for i, g in enumerate(_P['grapes']))
    return f'''<svg class="vine" viewBox="380 16 1480 480" aria-hidden="true" focusable="false">
          <defs><mask id="vine-mask-{n}" maskUnits="userSpaceOnUse" x="380" y="16" width="1480" height="480"><path class="draw" pathLength="1" d="{CENTER}"/><circle class="mask-end" cx="1690" cy="256" r="270"/></mask></defs>
          <g mask="url(#vine-mask-{n})"><path class="logo-fill" data-part="hill" d="{hill}"/></g>
          <path class="logo-fill roof" data-part="roof" d="{_P['roof']}"/>
          {grapes}
        </svg>'''

def home(lang):
    s = HOME[lang]; U = lambda k: u(k, lang)
    strip = ''.join(f'''
          <a class="ed-room" href="{U('quartos')}">{img(n, alt, sizes='(min-width: 48rem) 26rem, 80vw')}
            <div class="ed-room-meta"><span class="n">0{i+1}</span><h3>{name}</h3><p>{cap}</p></div>
          </a>''' for i, (n, alt, name, cap) in enumerate(s['rooms']))
    main = f'''    <div class="ed">
    <section class="hero">
      <img src="/img/hero-jardim.webp" srcset="/img/hero-jardim-800w.webp 800w, /img/hero-jardim.webp 1420w" sizes="100vw" width="1420" height="726" alt="{s['hero_alt']}" fetchpriority="high">
      <div class="container hero-content">
        <h1>{s['h1']}</h1>
        <p class="lead">{s['lead']}</p>
        <div class="hero-actions">
          <a class="btn btn--wine" href="{U('reservas')}">{s['book']}</a>
          <a class="btn btn--ghost" href="{U('quartos')}">{s['see']}</a>
        </div>
      </div>
    </section>

    <div class="ed-line">
        {vine()}
    </div>

    <section class="ed-sec">
      <div class="container ed-grid">
        <div class="reveal">
          <span class="ed-num" aria-hidden="true">01</span>
          <p class="eyebrow">{s['e1']}</p>
          <h2>{s['h1a']}</h2>
          <p>{s['p1']}</p>
          <p>{s['p2']}</p>
          <a class="btn btn--ghost" href="{U('casa')}">{s['b1']}</a>
        </div>
        <div class="ed-stack reveal">
          {img('casa-63', s['a_main'], 1400, 1050, sizes='(min-width: 62rem) 45vw, 100vw', cls='ed-main')}
          {img('casa-71', s['a_inset'], 899, 599, sizes='(min-width: 62rem) 22vw, 46vw', cls='ed-inset')}
        </div>
      </div>
    </section>

    <section class="ed-rooms">
      <div class="container ed-rooms-head reveal">
        <div>
          <span class="ed-num" aria-hidden="true">02</span>
          <p class="eyebrow">{s['e2']}</p>
          <h2>{s['h2']}</h2>
        </div>
        <a class="btn btn--ghost" href="{U('quartos')}">{s['all']}</a>
      </div>
      <div class="ed-strip" tabindex="0" role="region" aria-label="{s['strip']}">{strip}
      </div>
    </section>

    <section class="ed-wine">
      {img('casa-992', s['wine_alt'], 1400, 1050, sizes='100vw')}
      <div class="container">
        <div class="ed-wine-body reveal">
          <span class="ed-num" aria-hidden="true">03</span>
          <p class="eyebrow">{s['e3']}</p>
          <h2>{s['h3']}</h2>
          <p>{s['p3']}</p>
          <a class="btn btn--ghost" href="{U('vinho')}">{s['b3']}</a>
        </div>
      </div>
    </section>

    <section class="ed-final">
      <div class="container reveal">
        <h2>{s['hf']}</h2>
        <p class="lead" style="margin-inline:auto">{s['lf']}</p>
        <a class="btn btn--wine" href="{U('reservas')}">{s['book']}</a>
      </div>
      <div class="container">
        {vine()}
      </div>
    </section>
    </div>'''
    write(U('home'), page(lang, 'home', s['title'], s['desc'], main))

EGG_ICONS = {  # ilustrações próprias, a traço (viewBox 48), a cor herdada
 'egg': '<path d="M24 5.5c-7.2 0-13 10.2-13 19.2a13 13 0 0 0 26 0c0-9-5.800-19.200-13-19.200z"/><path d="M17.500 27.500c.6 3.600 3 6 6.500 6.600"/>',
 'seeds': '<g transform="translate(16 19) rotate(-62)"><path d="M0-8C4.600-4.500 4.600 4.500 0 8C-4.600 4.500-4.600-4.500 0-8z"/><path d="M0-4.500V5"/></g><g transform="translate(31 15) rotate(28)"><path d="M0-8C4.600-4.500 4.600 4.500 0 8C-4.600 4.500-4.600-4.500 0-8z"/><path d="M0-4.500V5"/></g><g transform="translate(27 32) rotate(-14)"><path d="M0-8C4.600-4.500 4.600 4.500 0 8C-4.600 4.500-4.600-4.500 0-8z"/><path d="M0-4.500V5"/></g><g transform="translate(14 34) rotate(40)"><path d="M0-8C4.600-4.500 4.600 4.500 0 8C-4.600 4.500-4.600-4.500 0-8z"/><path d="M0-4.500V5"/></g>',
 'ham': '<path d="M5.500 27C4.500 16.500 13 10 23.500 11.200c10.500 1.200 18.500 6 18.800 15.300.3 9.500-7 14.500-17.500 14.800S6.500 37.500 5.500 27z"/><path d="M9.500 28c.6 7 5.500 10.500 13 11" stroke-dasharray="1 3.500"/><path d="M24.500 19.500c3.500-3 9.500-2 11.200 2.200s-.2 8.500-4.500 9.500-8.800-.5-9.800-4.200.3-5.600 3.100-7.500z"/><circle cx="29.500" cy="25.500" r="3.800"/>',
 'cup': '<path d="M16 21.500c0-6 3.500-12 8-12s8 6 8 12"/><path d="M16 21.500l3.200 3 3.200-3 3.200 3 3.200-3 3.200 3"/><path d="M13.500 27.500h21c0 7.500-4.300 12-10.500 12s-10.500-4.500-10.500-12z"/><path d="M18.500 43h11"/>',
}
def egg_icon(name):
    return f'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">{EGG_ICONS[name]}</svg>'

def breakfast(lang):
    e = EGGS[lang]
    rows = ''.join(f'''
        <div class="egg-item">{egg_icon(ic)}<p class="egg-name">{n}</p>{f'<p class="egg-price">{e["price"]}</p>' if ic == 'ham' else ''}</div>''' for ic, n in zip(('egg', 'seeds', 'ham'), e['items']))
    return f'''
    <section class="section section--surface">
      <div class="container breakfast">
        <p class="eyebrow reveal">{e['eb']}</p>
        <h2 class="reveal">{e['h2']}</h2>
        <p class="egg-order reveal">{e['order']}</p>
        <div class="egg-menu reveal">{rows}
          <div class="egg-note">{egg_icon('cup')}<p>{e['note']}</p></div>
        </div>
        <p class="egg-bye reveal">{e['bye']}</p>
      </div>
    </section>'''

def casa(lang):
    s = CASA[lang]; U = lambda k: u(k, lang)
    cards = '\n'.join(f'''          <article class="card reveal">
            {img(n, alt, sizes='(min-width: 48rem) 33vw, 100vw')}
            <div class="card-body"><h3>{t}</h3><p>{x}</p></div>
          </article>''' for n, alt, t, x in s['cards'])
    main = head(s['h1'], s['lead'], s['eb']) + f'''

    <section class="section">
      <div class="container split">
        <div class="reveal">
          <h2>{s['h2a']}</h2>
          <p>{s['p'][0]}</p>
          <p>{s['p'][1]}</p>
          <p>{s['p'][2]}</p>
        </div>
        {img('casa-63', s['img1'], 1400, 1050)}
      </div>
    </section>

    <section class="section section--surface">
      <div class="container">
        <p class="eyebrow reveal">{s['eb2']}</p>
        <h2 class="reveal">{s['h2b']}</h2>
        <div class="cards">
{cards}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container split split--reverse">
        <div class="reveal">
          <h2>{s['h2c']}</h2>
          <p>{s['pc']}</p>
          <a class="btn btn--wine" href="{U('reservas')}">{s['book']}</a>
        </div>
        {img('casa-60', s['img2'], 1400, 1050)}
      </div>
    </section>''' + breakfast(lang)
    write(U('casa'), page(lang, 'casa', s['title'], s['desc'], main))

def quartos(lang):
    s = ROOMS[lang]; U = lambda k: u(k, lang)
    rh = '    <!-- PEDIR AO DONO: nomes reais dos quartos e que fotos pertencem a cada um (agrupadas a partir das fotos do site antigo). -->'
    for i, (n, alt, name, text, cap) in enumerate(s['items']):
        rh += f'''
    <section class="section{' section--surface' if i % 2 == 0 else ''}">
      <article class="container room split{' split--reverse' if i % 2 else ''}">
        {img(n, alt)}
        <div class="reveal">
          <h2>{name}</h2>
          <p>{text}</p>
          <p class="capacity">{cap} · {s['cap_tail']}</p>
          <a class="btn btn--ghost" href="{U('reservas')}">{s['book']}</a>
        </div>
      </article>
    </section>'''
    write(U('quartos'), page(lang, 'quartos', s['title'], s['desc'], head(s['head_h1'], s['head_lead'], s['head_eb']) + '\n' + rh))

def vinho(lang):
    s = WINE[lang]; U = lambda k: u(k, lang)
    facts = '\n'.join(f'          <div class="reveal"><h3>{t}</h3><p>{x}</p></div>' for t, x in s['facts'])
    main = head(s['h1'], s['lead'], s['eb']) + f'''

    <section class="section">
      <div class="container split">
        <div class="reveal">
          <h2>{s['h2a']}</h2>
          <p>{s['p1']}</p>
        </div>
        <figure class="figure" data-placeholder="substituir">
          {img('casa-994', s['fig'], 1400, 1867, sizes='(min-width: 48rem) 40vw, 100vw')}
        </figure>
      </div>
    </section>
    <!-- PEDIR AO DONO: fotografia profissional de vinho, adega ou prova para substituir a figura acima (foto do site antigo, tirada com telemóvel). -->

    <section class="section section--surface">
      <div class="container">
        <h2 class="reveal">{s['h2b']}</h2>
        <div class="facts">
{facts}
        </div>
        <!-- PEDIR AO DONO: provas de vinho, visitas a quintas, passeios de barco, cestos de piquenique: o que oferecem ou recomendam, com preços e contactos. -->
      </div>
    </section>

    <section class="section cta-final">
      <div class="container reveal">
        <h2>{s['h2c']}</h2>
        <p class="lead">{s['lc']}</p>
        <a class="btn btn--wine" href="{U('reservas')}">{s['book']}</a>
      </div>
    </section>'''
    write(U('vinho'), page(lang, 'vinho', s['title'], s['desc'], main))

def galeria(lang):
    s = GALLERY[lang]
    items = ''
    for n, alt in zip(GALLERY_PHOTOS, s['alts']):
        t = Image.open(ROOT / 'img' / f'{n}-800w.webp').size
        items += f'''
        <a class="gallery-item" href="/img/{n}.webp"><img src="/img/{n}-800w.webp" width="{t[0]}" height="{t[1]}" alt="{_html.escape(alt)}" loading="lazy"></a>'''
    main = head(s['h1'], s['lead'], "Casa dos Rui's") + f'''

    <section class="section">
      <div class="container">
        <div class="gallery">{items}
        </div>
      </div>
    </section>'''
    write(u('galeria', lang), page(lang, 'galeria', s['title'], s['desc'], main, scripts=('/js/gallery.js',)))

NOJS = {  # nota mostrada só sem JavaScript (o formulário precisa de JS)
    'pt': 'O formulário precisa de JavaScript. Para reservar, ligue-nos, escreva para geral@casadosruis.com ou use o WhatsApp, nos contactos ao lado.',
    'en': 'The form needs JavaScript. To book, call us, write to geral@casadosruis.com or use WhatsApp, with the contacts beside this note.',
    'de': 'Das Formular benötigt JavaScript. Zum Buchen rufen Sie uns an, schreiben Sie an geral@casadosruis.com oder nutzen Sie WhatsApp (Kontakte daneben).',
    'es': 'El formulario necesita JavaScript. Para reservar, llámenos, escriba a geral@casadosruis.com o use WhatsApp, con los contactos que hay al lado.',
    'fr': 'Le formulaire a besoin de JavaScript. Pour réserver, appelez-nous, écrivez à geral@casadosruis.com ou utilisez WhatsApp, avec les contacts à côté.',
}

def reservas(lang):
    s = BOOK[lang]; C = CONTACT[lang]
    def field(id, ctrl):
        return f'''        <div class="field">
          <label for="{id}">{s['f'][id]}</label>
          {ctrl}
          <p class="field-error" id="err-{id}"></p>
        </div>'''
    data = ' '.join(f'data-msg-{k.replace("_","-")}="{_html.escape(v)}"' for k, v in s['msg'].items())
    data += f' data-sending="{_html.escape(s["sending"])}" data-success="{_html.escape(s["success"])}" data-error="{_html.escape(s["error"])}" data-opening="{_html.escape(s["opening"])}"'
    form = f'''<form id="reserva" class="form" novalidate {data}>
{field('nome', '<input id="nome" name="nome" type="text" autocomplete="name" maxlength="120">')}
{field('contacto', '<input id="contacto" name="contacto" type="text" inputmode="text">')}
        <div class="form-row">
{field('entrada', '<input id="entrada" name="entrada" type="date">')}
{field('saida', '<input id="saida" name="saida" type="date">')}
        </div>
{field('pessoas', '<input id="pessoas" name="pessoas" type="number" min="1" max="10" inputmode="numeric">')}
{field('mensagem', '<textarea id="mensagem" name="mensagem" rows="4"></textarea>')}
        <button class="btn btn--wine" type="submit">{s['submit']}</button>
        <p id="estado" class="estado" role="status"></p>
      </form>'''
    main = head(s['h1'], s['lead'], s['eb']) + f'''

    <section class="section">
      <div class="container booking">
        <noscript><p class="booking-nojs">{NOJS[lang]}</p></noscript>
        {form}
        <aside class="aside-card">
          <h2>{s['aside_h']}</h2>
          <ul>
            <li><a href="tel:+351925968305">+351 925 968 305</a></li>
            <li><a href="tel:+351912507828">+351 912 507 828</a></li>
            <li><a href="mailto:geral@casadosruis.com">geral@casadosruis.com</a></li>
          </ul>
          <a id="whatsapp" class="btn btn--ghost" href="https://wa.me/351925968305" rel="noopener">{s['wa']}</a>
        </aside>
      </div>
    </section>'''
    write(u('reservas', lang), page(lang, 'reservas', s['title'], s['desc'], main, scripts=('/js/reservas.js',), sticky=False, head_extra='\n  <noscript><style>#reserva{display:none}</style></noscript>'))

def contactos(lang):
    s = CONTACT[lang]
    main = head(s['h1'], s['lead'], s['eb']) + f'''

    <section class="section">
      <div class="container contact-grid">
        <div class="reveal">
          <h2>{s['h_addr']}</h2>
          <p>Rua Abel Barradas n.º 32<br>5120-398 Tabuaço<br>Douro, Portugal</p>
          <a class="btn btn--ghost" href="https://www.google.com/maps/search/?api=1&amp;query=Casa+dos+Rui%27s+Rua+Abel+Barradas+32+Tabua%C3%A7o" rel="noopener">{s['map']}</a>
        </div>
        <div class="reveal">
          <h2>{s['h_talk']}</h2>
          <ul>
            <li><a href="tel:+351925968305">+351 925 968 305</a></li>
            <li><a href="tel:+351912507828">+351 912 507 828</a></li>
            <li><a href="mailto:geral@casadosruis.com">geral@casadosruis.com</a></li>
            <li><a href="https://wa.me/351925968305" rel="noopener">WhatsApp</a></li>
          </ul>
        </div>
        <div class="reveal">
          <h2>{s['h_social']}</h2>
          <ul>
            <li><a href="https://www.instagram.com/casadosruis/" rel="noopener">Instagram</a></li>
            <li><a href="https://www.facebook.com/casadosruistabuaco/" rel="noopener">Facebook</a></li>
          </ul>
          <p>{s['p_book'].format(booking=u('reservas', lang))}</p>
        </div>
      </div>
    </section>'''
    write(u('contactos', lang), page(lang, 'contactos', s['title'], s['desc'], main))

for lang in LANGS:
    for f in (home, casa, quartos, vinho, galeria, reservas, contactos): f(lang)

# ---------------- 404, sitemap, robots ----------------
subprocess.run(['sh', str(ROOT / 'tools/build-css.sh')], check=True)
css = re.sub(r'@font-face\s*\{[^}]*\}', '', (ROOT / 'css/site.css').read_text())
icon = base64.b64encode((ROOT / 'img/favicon-escuro.png').read_bytes()).decode()
icon_dark = base64.b64encode((ROOT / 'img/favicon-claro.png').read_bytes()).decode()
nf = '''<!doctype html>
<html lang="pt-PT">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Página não encontrada | Casa dos Rui's</title>
  <meta name="description" content="A página que procura não existe.">
  <meta name="robots" content="noindex">
  <link rel="icon" type="image/png" href="data:image/png;base64,__ICON__">
  <link rel="icon" type="image/png" href="data:image/png;base64,__ICOND__" media="(prefers-color-scheme: dark)">
  <style>__CSS__</style>
</head>
<body>
  <main id="conteudo">
    <section class="page-head" style="min-height:100vh">
      <div class="container">
        <p class="eyebrow">Casa dos Rui's</p>
        <h1>Página não encontrada</h1>
        <p class="lead">Esta página não existe ou mudou de sítio.</p>
        <a class="btn btn--wine" href="/" data-home="">Voltar ao início</a>
        <a class="btn btn--ghost" href="/en/" data-home="en/">Back to home (English)</a>
      </div>
    </section>
  </main>
  <script>(function(){var b="/";if(location.hostname.slice(-10)==="github.io"){b="/"+location.pathname.split("/")[1]+"/";}document.querySelectorAll("[data-home]").forEach(function(a){a.href=b+a.getAttribute("data-home");});})();</script>
</body>
</html>
'''
(ROOT / '404.html').write_text(nf.replace('__ICON__', icon).replace('__ICOND__', icon_dark).replace('__CSS__', css))
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
for k in URL:
    alts = ''.join(f'    <xhtml:link rel="alternate" hreflang="{HREFLANG[l]}" href="{SITE}{u(k, l)}"/>\n' for l in LANGS) + f'    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{u(k, "pt")}"/>\n'
    for l in LANGS: sm += f'  <url>\n    <loc>{SITE}{u(k, l)}</loc>\n{alts}  </url>\n'
sm += '</urlset>\n'
(ROOT / 'sitemap.xml').write_text(sm)
(ROOT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
fix_all(); relativize_all()
print('ok', len(LANGS) * 7, 'páginas')
