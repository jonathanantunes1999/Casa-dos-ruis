"""Lê a folha de revisão preenchida e guarda as correções em tools/generate/overrides.csv.
Uso: python3 tools/generate/import_translations.py caminho/para/folha.xlsx   (depois: python3 tools/generate/build.py)"""
import csv, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import i18n_io
from openpyxl import load_workbook

src = pathlib.Path(sys.argv[1])
wb = load_workbook(src)
current = i18n_io.load_overrides()
new, code = {}, []
for ws in wb.worksheets:
    head = [c.value for c in ws[1]]
    i_id, i_fix = head.index('ID'), next(i for i, h in enumerate(head) if str(h).startswith('CORREÇÃO'))
    for row in ws.iter_rows(min_row=2, values_only=True):
        id_, fix = row[i_id], (row[i_fix] or '').strip()
        if not id_ or not fix: continue
        (code if id_.startswith('JS.') else new.__setitem__)(*( [(ws.title, id_, fix)] if id_.startswith('JS.') else [id_, fix] ))
current.update(new)
with i18n_io.OVERRIDES.open('w', encoding='utf-8', newline='') as f:
    w = csv.writer(f); w.writerow(['id', 'texto'])
    for k, v in sorted(current.items()): w.writerow([k, v])
print(f'{len(new)} correções guardadas em {i18n_io.OVERRIDES.name} ({len(current)} no total).')
if code: print('A aplicar à mão no código (JS):', *[f'\n  [{s}] {i}: {t}' for s, i, t in code])
