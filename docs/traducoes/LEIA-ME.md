# Revisão das traduções

O ficheiro `traducoes-para-revisao.xlsx` tem uma folha por idioma (Alemão, Espanhol, Francês e Inglês). Cada linha é um texto do site, com o original em português e a tradução atual ao lado.

## Para quem revê (nativo do idioma)

1. Abrir a folha do seu idioma.
2. Ler a coluna **Tradução atual** a comparar com **Português (original)**. A coluna English serve só de apoio.
3. Se um texto estiver correto, não fazer nada.
4. Se estiver errado, estranho ou pouco natural, escrever a versão certa na coluna **CORREÇÃO** (a amarela). Pode juntar uma nota na coluna **Notas**.
5. Não alterar as outras colunas, sobretudo o **ID**, que é o que permite voltar a pôr a correção no site.

### O que interessa mais
- Que soe natural para um hóspede, como num alojamento boutique cuidado. Nada de tradução palavra a palavra.
- Termos de turismo e de vinho (por exemplo "Vinho do Porto", "socalcos", "Turismo Rural").
- Os nomes dos quartos (Dourado, Verde, Jardim, Mansarda) e o tom das descrições.
- Erros de gramática, acentos e pontuação.
- Os textos marcados "Descreve uma foto" não aparecem no ecrã: são lidos a quem usa leitor de ecrã e no Google. Devem descrever a imagem em poucas palavras.

### O que não se traduz
- **Douro**, **Jardim Conde Ferreira**, **Tabuaço**, **Rua Abel Barradas**, **Casa dos Rui's** e **Boutique Wine Tourism**.
- Telefones, emails e endereços.

## Para quem trata do site (Jonathan)

1. Receber a folha preenchida.
2. Importar as correções:
   ```bash
   python3 tools/generate/import_translations.py caminho/para/folha-preenchida.xlsx
   ```
   Isto cria ou atualiza `tools/generate/overrides.csv` com as correções (id e texto). As traduções originais ficam em `tools/generate/i18n_a.py` e `i18n_b.py`.
3. Regenerar as páginas:
   ```bash
   python3 tools/generate/build.py
   ```
4. Correr os testes: `node tools/check.mjs`. Se a correção mudar um título ou um nome que os testes verificam (por exemplo o título da página ou o nome de um quarto), é preciso ajustar `tools/page-checks.mjs`.
5. Os textos **"No código"** (mensagem do WhatsApp, assunto do email, botões da galeria) vivem em `js/reservas.js` e `js/gallery.js` e aplicam-se à mão.
