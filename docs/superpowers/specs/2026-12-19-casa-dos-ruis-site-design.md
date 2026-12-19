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
- Direção visual: fundo escuro tipo tinta e pedra, tons quentes dourados (retirados dos quartos), fotografia grande, muito espaço. Tipografia sóbria, num par de duas famílias. Paleta final decidida na construção, com o logo como referência.
- Fotos: reaproveitar só as boas. Onde faltar fotografia de vinho, usar uma imagem reservada e marcada claramente como "a substituir".
- Textos novos em tom caloroso e direto, em vez do tom de registo de turismo. O texto antigo serve de base de factos.
- Formulário de reserva (datas, número de pessoas, nome, contacto) enviado por email, com botão de WhatsApp ao lado. Serviço de envio de formulário fica à escolha do construtor, desde que gratuito ou barato.
- SEO básico: títulos, descrições, dados estruturados de alojamento, imagens otimizadas.

## Em aberto, para o construtor

- Hosting e como migrar o domínio sem tirar o email do ar.
- Paleta e fontes finais.
- Estrutura exata de cada página.
