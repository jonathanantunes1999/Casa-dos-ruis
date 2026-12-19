# Site da Casa dos Rui's

Site estático (HTML, CSS e JS simples). Sem build: abre-se qualquer ficheiro e edita-se.

- **Verificar tudo:** `node tools/check.mjs` (todas as páginas) ou `node tools/check.mjs --page /quartos/`. Precisa de Playwright.
- **Cores e espaçamentos:** `css/tokens.css`. Não há valores de cor noutros ficheiros.
- **Trocar uma foto:** meter o original em `source-images/` (não vai para o git), correr `python3 tools/optimize-images.py <pasta> img --max-width 1400 --quality 76` e usar o `.webp` gerado, com o `-800w.webp` no `srcset`.
- **Formulário de reservas:** em `js/reservas.js`, a constante `FORM_ENDPOINT`. Vazia, o formulário abre o email já preenchido.
- **Textos "PEDIR AO DONO":** comentários no HTML onde falta informação ou fotografia do dono.
- Estrutura: PT na raiz, EN em `/en/`. Cada página repete o cabeçalho e o rodapé (não há build), por isso alterações ao menu fazem-se em todas.
