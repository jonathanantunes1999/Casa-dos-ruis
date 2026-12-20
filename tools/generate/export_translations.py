"""Gera a folha de revisão das traduções (uma folha por idioma) em docs/traducoes/. Uso: python3 tools/generate/export_translations.py"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import i18n_io, gen
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

OUT = i18n_io.HERE.parents[1] / 'docs' / 'traducoes'
OUT.mkdir(parents=True, exist_ok=True)
PAGES = {'UI': 'Menu e rodapé', 'HOME': 'Início', 'CASA': 'A Casa', 'ROOMS': 'Quartos', 'WINE': 'Vinho e Douro', 'GALLERY': 'Galeria', 'CONTACT': 'Contactos', 'BOOK': 'Reservas'}
NAMES = {'en': 'Inglês', 'de': 'Alemão', 'es': 'Espanhol', 'fr': 'Francês'}

def kind(path):
    last = path.split('.')
    if 'alts' in last or 'alt' in last[-1] or last[-1] in ('hero_alt', 'a_main', 'a_inset', 'wine_alt', 'fig', 'img1', 'img2'): return 'Descreve uma foto (para leitores de ecrã)'
    if last[-1] == 'title': return 'Título no Google e no separador do browser'
    if last[-1] == 'desc': return 'Descrição no Google'
    if 'rooms' in last or 'items' in last: return 'Quartos (nome, descrição ou lotação)'
    if 'msg' in last or last[-1] in ('sending', 'success', 'error', 'opening'): return 'Mensagem do formulário'
    return 'Texto da página'

# textos que vivem no código (aplico eu depois)
CODE = {
 'en': [('JS.reservas.whatsapp', "Hello! I would like to book at Casa dos Rui's. Check-in: …, check-out: …, guests: …."), ('JS.reservas.assunto_email', 'Booking request'), ('JS.galeria.botoes', 'Photo viewer / Close / Previous photo / Next photo')],
 'de': [('JS.reservas.whatsapp', "Hallo! Ich möchte im Casa dos Rui's buchen. Anreise: …, Abreise: …, Personen: …."), ('JS.reservas.assunto_email', 'Buchungsanfrage'), ('JS.galeria.botoes', 'Fotobetrachter / Schließen / Vorheriges Foto / Nächstes Foto')],
 'es': [('JS.reservas.whatsapp', "¡Hola! Me gustaría reservar en la Casa dos Rui's. Entrada: …, salida: …, personas: …."), ('JS.reservas.assunto_email', 'Solicitud de reserva'), ('JS.galeria.botoes', 'Visor de fotografías / Cerrar / Foto anterior / Foto siguiente')],
 'fr': [('JS.reservas.whatsapp', "Bonjour ! Je voudrais réserver à la Casa dos Rui's. Arrivée : …, départ : …, personnes : …."), ('JS.reservas.assunto_email', 'Demande de réservation'), ('JS.galeria.botoes', 'Visionneuse de photos / Fermer / Photo précédente / Photo suivante')],
}
PT_CODE = {'JS.reservas.whatsapp': "Olá! Gostaria de reservar na Casa dos Rui's. Entrada: …, saída: …, pessoas: ….", 'JS.reservas.assunto_email': 'Pedido de reserva', 'JS.galeria.botoes': 'Visualizador de fotografias / Fechar / Foto anterior / Foto seguinte'}
EN_CODE = {k: v for k, v in CODE['en']}

tbls = i18n_io.tables()
data = {l: dict(i18n_io.rows({n: {l: t[l]} for n, t in tbls.items()})) for l in gen.LANGS}   # id (com idioma) -> texto
def key(id_, lang): return id_.replace('.' + lang + '.', '.{}.', 1)
by_lang = {l: {key(i, l): (i, t) for i, t in data[l].items()} for l in gen.LANGS}

HEAD = ['Página', 'O que é', 'ID', 'Português (original)', 'English (referência)', 'Tradução atual', 'CORREÇÃO (só se estiver errado)', 'Notas']
wb = Workbook(); wb.remove(wb.active)
for lang in ['de', 'es', 'fr', 'en']:
    ws = wb.create_sheet(NAMES[lang])
    ws.append(HEAD)
    for k, (id_, text) in by_lang[lang].items():
        pt = by_lang['pt'].get(k, ('', ''))[1]
        en = by_lang['en'].get(k, ('', ''))[1] if lang != 'en' else ''
        ws.append([PAGES[id_.split('.')[0]], kind(id_), id_, pt, en, text, '', ''])
    for id_, text in CODE[lang]:
        ws.append(['No código', 'Texto dentro do JavaScript (aplico eu)', id_, PT_CODE[id_], EN_CODE[id_] if lang != 'en' else '', text, '', ''])
    widths = [16, 26, 22, 46, 46, 46, 46, 30]
    for i, w in enumerate(widths): ws.column_dimensions[chr(65 + i)].width = w
    for c in ws[1]: c.font = Font(bold=True); c.fill = PatternFill('solid', fgColor='DDDDDD'); c.alignment = Alignment(wrap_text=True, vertical='top')
    ws['G1'].fill = PatternFill('solid', fgColor='FFE699')
    for row in ws.iter_rows(min_row=2):
        for c in row: c.alignment = Alignment(wrap_text=True, vertical='top')
        row[6].fill = PatternFill('solid', fgColor='FFF2CC')
    ws.freeze_panes = 'D2'
wb.save(OUT / 'traducoes-para-revisao.xlsx')
print('folhas:', wb.sheetnames, {n: wb[n].max_row - 1 for n in wb.sheetnames})
