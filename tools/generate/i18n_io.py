"""Ler e aplicar traduções: achata os textos em linhas (id, texto) e aplica correções vindas de uma folha de revisão."""
import csv, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
OVERRIDES = HERE / 'overrides.csv'
IMG_ID = re.compile(r'^casa-\d+$')
UI_KEYS = ['skip', 'menu', 'lang_label', 'nav', 'book', 'main_nav', 'f_contact', 'f_follow', 'f_menu', 'legal']

def listify(o):
    """Tuplos passam a listas (para poderem ser corrigidos no sítio)."""
    if isinstance(o, dict):
        for k in list(o): o[k] = listify(o[k])
        return o
    if isinstance(o, (list, tuple)):
        return [listify(x) for x in o]
    return o

def tables():
    import gen, i18n_a, i18n_b
    ui = {l: {k: gen.L[l][k] for k in UI_KEYS} for l in gen.LANGS}
    t = {'UI': ui, 'HOME': i18n_a.HOME, 'CASA': i18n_a.CASA, 'ROOMS': i18n_a.ROOMS, 'EGGS': i18n_a.EGGS,
         'WINE': i18n_b.WINE, 'GALLERY': i18n_b.GALLERY, 'CONTACT': i18n_b.CONTACT, 'BOOK': i18n_b.BOOK}
    for k in t: listify(t[k])
    return t

def walk(obj, path):
    if isinstance(obj, dict):
        for k, v in obj.items(): yield from walk(v, path + [str(k)])
    elif isinstance(obj, list):
        for i, v in enumerate(obj): yield from walk(v, path + [str(i)])
    elif isinstance(obj, str) and not IMG_ID.match(obj):
        yield '.'.join(path), obj

def rows(tbls=None):
    """[(id, texto)] de todos os textos visíveis; id = TABELA.idioma.caminho"""
    out = []
    for name, tb in (tbls or tables()).items():
        out += list(walk(tb, [name]))
    return out

def get(tbls, id_):
    name, *path = id_.split('.')
    o = tbls[name]
    for p in path: o = o[int(p)] if isinstance(o, list) else o[p]
    return o

def set_(tbls, id_, text):
    name, *path = id_.split('.')
    o = tbls[name]
    for p in path[:-1]: o = o[int(p)] if isinstance(o, list) else o[p]
    last = path[-1]
    if isinstance(o, list): o[int(last)] = text
    else: o[last] = text

def load_overrides(path=None):
    path = pathlib.Path(path or OVERRIDES)
    if not path.exists(): return {}
    with path.open(encoding='utf-8-sig', newline='') as f:
        return {r['id']: r['texto'] for r in csv.DictReader(f) if r.get('id') and r.get('texto', '').strip()}

def apply(path=None):
    """Aplica as correções (overrides.csv) às tabelas em memória; devolve quantas foram aplicadas."""
    import gen
    tbls = tables()
    n = 0
    for id_, text in load_overrides(path).items():
        set_(tbls, id_, text); n += 1
    # a interface (menu, rodapé) vive em gen.L
    for l, d in tbls['UI'].items():
        for k, v in d.items(): gen.L[l][k] = v
    return n
