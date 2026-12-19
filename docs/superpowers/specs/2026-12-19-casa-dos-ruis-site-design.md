# Site Casa dos Rui's: design

Estado: à espera de aprovação do Jonathan.

## Intenção e porquê

A Casa dos Rui's é um alojamento boutique em Tabuaço, no Douro (3 quartos duplos, 2 suites, sala com fogão de sala, jantares por encomenda, jardim). O site atual é de 2020, feito pela Tabdima: só em português, sem reservas, sem preços, com o telefone de exemplo `123 456 7890` no rodapé, texto em tom de registo de turismo e uma faixa de logos de parceiros que dilui a marca. Diz "Boutique – Wine – Tourism" mas nunca mostra vinho.

O pedido é um rebrand do site: o logo e as redes sociais (Instagram `@casadosruis`, Facebook) ficam como estão. O site tem de parecer o que o logo promete e servir de ferramenta do Jonathan (Blank Studios) para ter um cliente de gestão mensal.

## Objetivos

- Fazer um visitante sentir "boutique, vinho, Douro" nos primeiros segundos.
- Levar o visitante a pedir reserva ou contactar, sem passar pelo Booking ou Airbnb.
- Português e inglês.
- Rápido no telemóvel e fácil de atualizar pelo Jonathan.

## Não-objetivos

- Não mexer no logo nem nas redes sociais.
- Sem motor de reservas, calendário em tempo real nem pagamento online nesta fase.
- Sem blog, sem área de cliente, sem WordPress.

## Anti-objetivos (falha mesmo que funcione)

- Parecer um catálogo genérico de quartos.
- Fotografia fraca à frente (fachada com carro, portas com número, assinaturas no canto).
- Telefone ou contacto falso em qualquer página.

## Constraints

- Logo só existe em branco sobre transparente: o site parte de fundos escuros ou de fotografia escurecida.
- Materiais conhecidos: 5 imagens de slider, 4 de destaque, ~40 fotos de galeria (quartos bons, partes fracas) no site atual. Falta fotografia de vinho, adega, pequeno-almoço, jardim.
- A foto da paisagem com assinatura manuscrita precisa de autorização do autor ou de ser substituída.
- Contactos reais: Rua Abel Barradas n.º 32, 5120-398 Tabuaço; geral@casadosruis.com; +351 925 968 305; +351 912 507 828.
- O domínio e o alojamento atuais podem estar com a Tabdima. O email `geral@casadosruis.com` não pode deixar de funcionar na mudança.

## Abordagens consideradas

A) Site estático feito à mão, com pedido de reserva por formulário e WhatsApp. B) O mesmo com motor de reservas embebido (reserva direta com calendário e preços). C) WordPress com plugin de reservas.

Escolhida: A, em 2026-12-19, pelo Jonathan. Razões: o dono ainda não confirmou que quer reservas diretas; A é rápido, barato e sem manutenção pesada; C estraga o controlo de design que é o valor do Jonathan. A página de Reservas é desenhada de forma a receber um motor mais tarde (B) sem refazer o site.

## Decisões do Jonathan

- Caminho A.
- Logo e redes ficam.

## Decisões minhas (a confirmar, por favor corrige)

- HTML, CSS e JS simples, sem framework nem build. Ficheiros editáveis à mão pelo Jonathan.
- Páginas: Início, A Casa, Quartos, Vinho e Douro, Galeria, Reservas, Contactos. Ementa do restaurante fica como link para o site existente, porque é de outro negócio.
- Português e inglês, em pastas separadas (`/` e `/en/`) com seletor no cabeçalho. Se o dono não quiser inglês, remove-se a pasta.
- Direção visual: ver a secção "Sistema de design" abaixo.
- Fotos: reaproveitar só as boas. Onde faltar fotografia de vinho, usar uma imagem reservada e marcada claramente como "a substituir".
- Textos novos em tom caloroso e direto, em vez do tom de registo de turismo. O texto antigo serve de base de factos.
- Formulário de reserva (datas, número de pessoas, nome, contacto) enviado por email, com botão de WhatsApp ao lado. Serviço de envio de formulário fica à escolha do construtor, desde que gratuito ou barato.
- SEO básico: títulos, descrições, dados estruturados de alojamento, imagens otimizadas.

## Em aberto, para o construtor

- Hosting e como migrar o domínio sem tirar o email do ar.
- Estrutura exata de cada página.

## Sistema de design (resultado da pesquisa com as skills de design)

Ponto de partida: pesquisa de design para "hotel boutique de vinho de luxo". A base de dados devolveu para Hotel/Hospitality uma paleta clara azul-marinho e dourado. Não serve, porque o logo é branco e só funciona sobre fundo escuro. Aproveitei da pesquisa só o que encaixa: foco em "warm neutrals + dourado + acento da marca", estilo minimalista e espaçoso, e o aviso a evitar "fotografia fraca + reservas complicadas".

**Estilo.** Minimalista, espaçoso, editorial. Fotografia grande a mandar. Movimento subtil: revelar ao fazer scroll (300 a 400 ms, deslocamento de 12 px), desligado com `prefers-reduced-motion`. Sem vidro, sem gradientes pesados, sem sombras, sem cantos exagerados.

**Cor** (tokens CSS, nunca valores soltos nos componentes):

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#14110F` | fundo base, tinta quente |
| `--surface` | `#1D1915` | cartões e faixas |
| `--stone` | `#2A2520` | separadores e fundos alternados |
| `--text` | `#F3EEE6` | texto principal |
| `--muted` | `#B8AFA2` | texto secundário |
| `--gold` | `#C9A961` | acento e links |
| `--wine` | `#6B1E2B` | botão principal (a uva do logo), texto branco |

Os contrastes principais passam 4.5:1 e serão confirmados com ferramenta na construção. Valores são propostas minhas a afinar com as fotografias reais.

**Tipografia.** Cormorant nos títulos (elegante, luxo) e Montserrat no corpo. Fontes alojadas no próprio site em `woff2`, só os pesos usados, para ficar abaixo de 100 KB e evitar pedidos a terceiros. Corpo a 16 px, altura de linha 1.5.

**Padrões de página.**
- Início: hero em ecrã inteiro com fotografia, frase curta e botão de reserva; faixa "A casa"; quartos; vinho e Douro; prova social (só se houver avaliações reais); chamada final à reserva.
- Reservas: formulário curto com etiquetas visíveis (nunca só placeholder), datas, pessoas, contacto, estado de envio (a enviar, sucesso, erro) e botão de WhatsApp ao lado.
- Botão de reserva fixo no telemóvel. Alvos de toque com pelo menos 44 px.

**Anti-"aspeto de IA".** Nada de roxo, gradientes, cartões todos iguais nem texto de enchimento. Usar conteúdo real desde o início.

## Orçamentos de performance e qualidade

- LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, Lighthouse de desempenho ≥ 90 no telemóvel.
- Imagens em AVIF ou WebP, com `width` e `height`, `srcset`, `loading="lazy"` abaixo da dobra e `fetchpriority="high"` só na imagem do hero. Cada imagem acima da dobra abaixo de 200 KB.
- CSS abaixo de 50 KB comprimido, JavaScript mínimo (menu, galeria, formulário), fontes abaixo de 100 KB.
- Acessibilidade WCAG 2.1 AA: navegação por teclado, foco visível, `alt` em todas as imagens, estrutura de títulos correta, um `h1` por página.

## Verificação (critério de "feito")

Cada página abre sem erros na consola e vê-se bem a 320, 768, 1024 e 1440 px. O formulário recusa entradas inválidas e mostra estado de envio. Lighthouse corrido no telemóvel cumpre os orçamentos acima, com os números registados. Só se mexe no que o pedido exige, sem código a mais.
