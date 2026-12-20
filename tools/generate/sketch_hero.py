"""Esboço do hero com a foto dentro do telhado do logo. Gera /esboco/ (noindex), sem mexer no Início. Uso: python3 tools/generate/sketch_hero.py"""
import sys, re, json, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from gen import *

W, H, X0, Y0 = 543.0, 674.0, 773.0, 26.0
# contorno do telhado do logo (coordenadas do ficheiro de origem) fechado com um corpo de casa por baixo
ROOF = ("M1079.4 26 C1078.5 26 1071.9 31.9 1064.7 39.1 C995.6 108 895 161.1 787.4 185.2 C779.5 187 773 188.7 773 189.1 "
        "L773 700 L1315.9 700 L1315.9 153.6 L1300.6 150.4 C1238.5 137.3 1165.5 96.9 1090.2 33.8 C1085.2 29.5 1080.3 26 1079.4 26 Z")
def norm(d, unit):
    nums = iter(re.findall(r'[MCLZ]|-?\d+\.?\d*', d)); out = []; coord = 0
    for t in nums:
        if t in 'MCLZ': out.append(t); coord = 0; continue
        v = float(t)
        out.append(f'{(v - X0) / W:.4f}' if coord % 2 == 0 else f'{(v - Y0) / H:.4f}') if unit == 'bbox' else out.append(f'{v - X0:.1f}' if coord % 2 == 0 else f'{v - Y0:.1f}')
        coord += 1
    return ' '.join(out)

CLIP = norm(ROOF, 'bbox'); OUT = norm(ROOF, 'px')
s = open(ROOT / 'index.html').read()
main = re.search(r'<main id="conteudo">\n(.*?)\n  </main>', s, re.S).group(1)
main = re.sub(r'(["\s,])\./', r'\1/', main)   # o Início já está com caminhos relativos: voltam a absolutos antes de serem recalculados para /esboco/
hero_new = f'''    <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><clipPath id="roof-clip" clipPathUnits="objectBoundingBox"><path d="{CLIP}"/></clipPath></defs></svg>
    <section class="hero-roof">
      <div class="container hero-roof-grid">
        <div class="hero-roof-text">
          <h1>Dormir no coração do Douro Vinhateiro</h1>
          <p class="lead">Cinco quartos num edifício histórico renovado, em Tabuaço, com vista para o Jardim Conde Ferreira.</p>
          <div class="hero-actions">
            <a class="btn btn--wine" href="/reservas/">Pedir reserva</a>
            <a class="btn btn--ghost" href="/quartos/">Ver os quartos</a>
          </div>
        </div>
        <div class="hero-roof-media">
          <svg class="hero-roof-outline" viewBox="0 0 {W:.0f} {H:.0f}" aria-hidden="true" focusable="false"><path d="{OUT}" transform="translate({W/2:.1f} {H/2:.1f}) scale(1.06) translate({-W/2:.1f} {-H/2:.1f})"/></svg>
          <img src="/img/hero-jardim.webp" srcset="/img/hero-jardim-800w.webp 800w, /img/hero-jardim.webp 1420w" sizes="(min-width: 62rem) 40vw, 90vw" width="1420" height="726" alt="Vista do Jardim Conde Ferreira e das montanhas do Douro, vista da Casa dos Rui's" fetchpriority="high">
        </div>
      </div>
    </section>'''
main = re.sub(r'    <section class="hero">.*?</section>', lambda m: hero_new, main, count=1, flags=re.S)
write('/esboco/', page('pt', 'home', "Esboço do hero | Casa dos Rui's", "Esboço de design do hero (não publicado): foto dentro do telhado do logo.", main, alternates=False, seo=False,
     head_extra='\n  <meta name="robots" content="noindex">\n  <link rel="canonical" href="https://www.casadosruis.com/esboco/">\n  <meta property="og:title" content="Esboço do hero">\n  <meta property="og:image" content="https://www.casadosruis.com/img/hero-jardim.webp">\n  <script type="application/ld+json">' + json.dumps(LD, ensure_ascii=False) + '</script>'))
fix_all(); relativize_all()
print('esboço gerado')
