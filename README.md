# Site da Casa dos Rui's

Site estático (HTML, CSS e JS simples). Sem build do site: edita-se o HTML diretamente. Só há um passo para o CSS (ver abaixo).

- **Verificar tudo:** `node tools/check.mjs` (todas as páginas) ou `node tools/check.mjs --page /quartos/`. Precisa de Playwright.
- **Cores e espaçamentos:** `css/tokens.css`. Não há valores de cor noutros ficheiros. As páginas carregam `css/site.css`, que junta `tokens.css`, `base.css` e `components.css`: depois de editar CSS, correr `sh tools/build-css.sh` (o `check.mjs` falha se `site.css` estiver desatualizado).
- **Trocar uma foto:** meter o original em `source-images/` (não vai para o git), correr `python3 tools/optimize-images.py <pasta> img --max-width 1400 --quality 76` e usar o `.webp` gerado, com o `-800w.webp` no `srcset`.
- **Formulário de reservas:** em `js/reservas.js`, a constante `FORM_ENDPOINT`. Vazia, o formulário abre o email já preenchido.
- **Textos "PEDIR AO DONO":** comentários no HTML onde falta informação ou fotografia do dono.
- Estrutura: PT na raiz e EN, DE, ES e FR em `/en/`, `/de/`, `/es/`, `/fr/` (menu de idiomas com bandeiras em `img/flags/`). As traduções DE, ES e FR são minhas e devem ser revistas por nativos antes de ir para o cliente. Cada página repete o cabeçalho e o rodapé (não há build), por isso alterações ao menu fazem-se em todas.
- **GitHub Pages:** todos os caminhos internos são relativos, por isso o site funciona na raiz do domínio ou numa subpasta (`/Casa-dos-ruis/`). A página `404.html` é autónoma pela mesma razão.
