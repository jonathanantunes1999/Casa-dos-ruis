"""Gerador de páginas: emite HTML com cabeçalho e rodapé repetidos. Uso: python3 tools/generate/build.py"""
import pathlib, html
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]

LANGS = ['pt', 'en', 'de', 'es', 'fr']
LIDX = {l: i for i, l in enumerate(LANGS)}
HREFLANG = {'pt': 'pt-PT', 'en': 'en', 'de': 'de', 'es': 'es', 'fr': 'fr'}
LNAME = {'pt': 'Português', 'en': 'English', 'de': 'Deutsch', 'es': 'Español', 'fr': 'Français'}
LCODE = {'pt': 'PT', 'en': 'EN', 'de': 'DE', 'es': 'ES', 'fr': 'FR'}
OGLOC = {'pt': 'pt_PT', 'en': 'en_GB', 'de': 'de_DE', 'es': 'es_ES', 'fr': 'fr_FR'}
_common = dict(logo_alt="Casa dos Rui's, Boutique Wine Tourism, Tabuaço, Douro")
L = {
 'pt': dict(_common, credit="Design &amp; desenvolvimento", home='/', skip='Saltar para o conteúdo', menu='Menu', lang_label='Idioma',
   nav=[('casa','A Casa'),('quartos','Quartos'),('vinho','Vinho e Douro'),('galeria','Galeria'),('contactos','Contactos')],
   to_top='Voltar ao topo', book='Reservar', main_nav='Principal', f_contact='Contactos', f_follow='Siga-nos', f_menu='Ementa do restaurante',
   addr='Rua Abel Barradas n.º 32<br>5120-398 Tabuaço, Douro, Portugal',
   legal="© <span data-year>2026</span> Casa dos Rui's. Todos os direitos reservados."),
 'en': dict(_common, credit="Design &amp; development", home='/en/', skip='Skip to content', menu='Menu', lang_label='Language',
   nav=[('casa','The House'),('quartos','Rooms'),('vinho','Wine and Douro'),('galeria','Gallery'),('contactos','Contact')],
   to_top='Back to top', book='Book', main_nav='Main', f_contact='Contact', f_follow='Follow us', f_menu='Restaurant menu',
   addr="Rua Abel Barradas n.º 32<br>5120-398 Tabuaço, Douro, Portugal",
   legal="© <span data-year>2026</span> Casa dos Rui's. All rights reserved."),
 'de': dict(_common, credit="Design &amp; Entwicklung", home='/de/', skip='Zum Inhalt springen', menu='Menü', lang_label='Sprache',
   nav=[('casa','Das Haus'),('quartos','Zimmer'),('vinho','Wein und Douro'),('galeria','Galerie'),('contactos','Kontakt')],
   to_top='Nach oben', book='Buchen', main_nav='Hauptmenü', f_contact='Kontakt', f_follow='Folgen Sie uns', f_menu='Speisekarte des Restaurants',
   addr="Rua Abel Barradas n.º 32<br>5120-398 Tabuaço, Douro, Portugal",
   legal="© <span data-year>2026</span> Casa dos Rui's. Alle Rechte vorbehalten."),
 'es': dict(_common, credit="Diseño y desarrollo", home='/es/', skip='Ir al contenido', menu='Menú', lang_label='Idioma',
   nav=[('casa','La Casa'),('quartos','Habitaciones'),('vinho','Vino y Douro'),('galeria','Galería'),('contactos','Contacto')],
   to_top='Volver arriba', book='Reservar', main_nav='Principal', f_contact='Contacto', f_follow='Síganos', f_menu='Carta del restaurante',
   addr="Rua Abel Barradas n.º 32<br>5120-398 Tabuaço, Douro, Portugal",
   legal="© <span data-year>2026</span> Casa dos Rui's. Todos los derechos reservados."),
 'fr': dict(_common, credit="Conception &amp; développement", home='/fr/', skip='Aller au contenu', menu='Menu', lang_label='Langue',
   nav=[('casa','La Maison'),('quartos','Chambres'),('vinho','Vin et Douro'),('galeria','Galerie'),('contactos','Contact')],
   to_top='Retour en haut', book='Réserver', main_nav='Principal', f_contact='Contact', f_follow='Suivez-nous', f_menu='Carte du restaurant',
   addr="Rua Abel Barradas n.º 32<br>5120-398 Tabuaço, Douro, Portugal",
   legal="© <span data-year>2026</span> Casa dos Rui's. Tous droits réservés."),
}
URL = {  # chave -> (pt, en, de, es, fr)
 'home': ('/', '/en/', '/de/', '/es/', '/fr/'),
 'casa': ('/a-casa/', '/en/the-house/', '/de/das-haus/', '/es/la-casa/', '/fr/la-maison/'),
 'quartos': ('/quartos/', '/en/rooms/', '/de/zimmer/', '/es/habitaciones/', '/fr/chambres/'),
 'vinho': ('/vinho-e-douro/', '/en/wine-and-douro/', '/de/wein-und-douro/', '/es/vino-y-douro/', '/fr/vin-et-douro/'),
 'galeria': ('/galeria/', '/en/gallery/', '/de/galerie/', '/es/galeria/', '/fr/galerie/'),
 'reservas': ('/reservas/', '/en/booking/', '/de/buchung/', '/es/reservas/', '/fr/reservation/'),
 'contactos': ('/contactos/', '/en/contact/', '/de/kontakt/', '/es/contacto/', '/fr/contact/'),
}
def u(key, lang): return URL[key][LIDX[lang]]

def lang_menu(key, lang):
    items = ''.join(
        f'<li><a href="{u(key, l)}" hreflang="{HREFLANG[l]}" lang="{HREFLANG[l]}"{" aria-current=\"true\"" if l == lang else ""}>'
        f'<img src="/img/flags/{l}.svg" alt="" width="24" height="16">{LNAME[l]}</a></li>' for l in LANGS)
    return (f'<details class="lang-menu"><summary><img src="/img/flags/{lang}.svg" alt="" width="24" height="16"> '
            f'<span>{LCODE[lang]}</span><span class="sr-only"> – {L[lang]["lang_label"]}</span></summary><ul>{items}</ul></details>')

import json
SITE = 'https://www.casadosruis.com'
LD = {'@context': 'https://schema.org', '@type': 'LodgingBusiness', 'name': "Casa dos Rui's",
  'url': SITE + '/', 'image': SITE + '/img/hero-jardim.webp', 'telephone': '+351925968305', 'email': 'geral@casadosruis.com',
  'address': {'@type': 'PostalAddress', 'streetAddress': 'Rua Abel Barradas n.º 32', 'postalCode': '5120-398', 'addressLocality': 'Tabuaço', 'addressCountry': 'PT'},
  'contactPoint': [{'@type': 'ContactPoint', 'telephone': '+351912507828', 'contactType': 'reservations'}],
  'sameAs': ['https://www.instagram.com/casadosruis/', 'https://www.facebook.com/casadosruistabuaco/'],
  'description': 'Alojamento boutique em Tabuaço, no Douro: três quartos duplos e duas suites num edifício histórico renovado.'}

def page(lang, key, title, desc, main, scripts=(), sticky=True, alternates=True, seo=True, head_extra=''):
    t = L[lang]
    nav = ''.join(f'<a href="{u(k, lang)}"{" aria-current=\"page\"" if k == key else ""}>{n}</a>\n        ' for k, n in t['nav'])
    alt = ''
    if alternates:
        alt = f'\n  <link rel="canonical" href="{SITE}{u(key, lang)}">' + ''.join(f'\n  <link rel="alternate" hreflang="{HREFLANG[l]}" href="{SITE}{u(key, l)}">' for l in LANGS) + f'\n  <link rel="alternate" hreflang="x-default" href="{SITE}{u(key, "pt")}">'
    og = ''
    if seo:
        og = (f'\n  <meta property="og:type" content="website">\n  <meta property="og:site_name" content="Casa dos Rui\'s">'
              f'\n  <meta property="og:title" content="{html.escape(title)}">\n  <meta property="og:description" content="{html.escape(desc)}">'
              f'\n  <meta property="og:url" content="{SITE}{u(key, lang)}">\n  <meta property="og:image" content="{SITE}/img/hero-jardim.webp">'
              f'\n  <meta property="og:locale" content="{OGLOC[lang]}">'
              f'\n  <script type="application/ld+json">{json.dumps(LD, ensure_ascii=False)}</script>')
    scr = ''.join(f'\n  <script src="{s}" type="module"></script>' for s in ('/js/nav.js', '/js/reveal.js', *scripts))
    stk = f'\n  <a class="btn btn--wine sticky-cta" href="{u("reservas", lang)}">{t["book"]}</a>' if sticky else ''
    return f'''<!doctype html>
<html lang="{HREFLANG[lang]}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(title, quote=False)}</title>
  <meta name="description" content="{html.escape(desc)}">{alt}{og}{head_extra}
  <link rel="icon" type="image/png" href="/img/favicon-escuro.png">
  <link rel="icon" type="image/png" href="/img/favicon-claro.png" media="(prefers-color-scheme: dark)">
  <link rel="preload" href="/fonts/cormorant-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/site.css">
</head>
<body>
  <a class="skip" href="#conteudo">{t['skip']}</a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="{t['home']}"><img src="/img/logo-branco.webp" alt="{t['logo_alt']}" width="700" height="313"></a>
      <button class="nav-toggle" aria-expanded="false" aria-controls="menu"><span class="sr-only">{t['menu']}</span><span class="nav-toggle-bars" aria-hidden="true"></span></button>
      <nav id="menu" class="nav" aria-label="{t['main_nav']}">
        {nav}{lang_menu(key, lang)}
      </nav>
    </div>
  </header>

  <main id="conteudo">
{main}
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <h2>Casa dos Rui's</h2>
        <p>{t['addr']}</p>
      </div>
      <div>
        <h2>{t['f_contact']}</h2>
        <ul>
          <li><a href="mailto:geral@casadosruis.com">geral@casadosruis.com</a></li>
          <li><a href="tel:+351925968305">+351 925 968 305</a></li>
          <li><a href="tel:+351912507828">+351 912 507 828</a></li>
        </ul>
      </div>
      <div>
        <h2>{t['f_follow']}</h2>
        <ul>
          <li><a href="https://www.instagram.com/casadosruis/" rel="noopener">Instagram</a></li>
          <li><a href="https://www.facebook.com/casadosruistabuaco/" rel="noopener">Facebook</a></li>
          <li><a href="https://jonathanantunes1999.github.io/Tabua-d-aco/ementa.html" rel="noopener">{t['f_menu']}</a></li>
        </ul>
      </div>
    </div>
    <div class="container legal">
      <span>{t['legal']}</span>
      <span class="credit">{t['credit']} · <a href="https://blankstudios.pt/" rel="noopener">Blank Studios</a></span>
    </div>
  </footer>
{stk}
  <button type="button" class="to-top" aria-label="{t['to_top']}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>{scr}
</body>
</html>
'''

def write(path, content):
    p = ROOT / path.lstrip('/')
    if p.suffix != '.html': p = p / 'index.html'
    p.parent.mkdir(parents=True, exist_ok=True); p.write_text(content)

def img(name, alt, w=1400, h=933, sizes='(min-width: 48rem) 50vw, 100vw', cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<img{c} src="/img/{name}.webp" srcset="/img/{name}-800w.webp 800w, /img/{name}.webp {w}w" sizes="{sizes}" width="{w}" height="{h}" alt="{html.escape(alt)}" loading="lazy">'

def head(h1, lead, eyebrow=''):
    e = f'<p class="eyebrow">{eyebrow}</p>' if eyebrow else ''
    return f'''    <section class="page-head">
      <div class="container">
        {e}
        <h1>{h1}</h1>
        <p class="lead">{lead}</p>
      </div>
    </section>'''

# --- corrige width/height/srcset de todas as <img> com as dimensões reais dos ficheiros ---
import re
from PIL import Image
def fix_imgs(path):
    p = pathlib.Path(path); s = p.read_text()
    def one(m):
        tag = m.group(0)
        src = re.search(r'src="/img/([^"]+)\.webp"', tag)
        if not src: return tag
        name = src.group(1)
        f = ROOT / 'img' / f'{name}.webp'
        w, h = Image.open(f).size
        tag = re.sub(r'\swidth="\d+"', f' width="{w}"', tag, count=1)
        tag = re.sub(r'\sheight="\d+"', f' height="{h}"', tag, count=1)
        base = re.sub(r'-800w$', '', name)
        fw = Image.open(ROOT / 'img' / f'{base}.webp').size[0]
        tag = re.sub(rf'/img/{re.escape(base)}\.webp \d+w', f'/img/{base}.webp {fw}w', tag)
        return tag
    s2 = re.sub(r'<img\b[^>]*>', one, s)
    if s2 != s: p.write_text(s2)

def fix_all():
    for f in ROOT.rglob('*.html'):
        if not any(x in f.parts for x in ('node_modules', 'docs', 'source-images', '.superpowers')): fix_imgs(f)

# --- caminhos relativos: o site funciona na raiz do domínio ou numa subpasta (GitHub Pages) ---
def relativize(path):
    p = pathlib.Path(path)
    if p.name == '404.html': return
    depth = len(p.relative_to(ROOT).parent.parts)
    pre = '../' * depth if depth else './'
    s = p.read_text()
    def one(m): return f'{m.group(1)}="{pre}{m.group(2)}"'
    s = re.sub(r'\b(href|src)="/(?!/)([^"]*)"', one, s)
    def ss(m):
        parts = [c.strip() for c in m.group(1).split(',')]
        return 'srcset="' + ', '.join((pre + c[1:]) if c.startswith('/') else c for c in parts) + '"'
    s = re.sub(r'srcset="([^"]*)"', ss, s)
    p.write_text(s)

def relativize_all():
    for f in ROOT.rglob('*.html'):
        if not any(x in f.parts for x in ('node_modules', 'docs', 'source-images', '.superpowers')): relativize(f)
