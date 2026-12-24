"""Confere a posição dos 50 bares pela numeração de vizinhos na mesma rua."""
import json, math, re, sys, unicodedata
# Rua normalizada, para conferir se o ponto fica mesmo na rua do endereço
TIPOS = {'r':'','rua':'','av':'','avenida':'','al':'','alameda':'','pca':'','praca':'','trav':'','travessa':'','tv':'','rod':'','rodovia':'','estr':'','estrada':''}
ABREV = {'pres':'presidente','dr':'doutor','prof':'professor','cel':'coronel','gen':'general','eng':'engenheiro','sta':'santa','sto':'santo','s':'sao','n':'nossa','sra':'senhora','pe':'padre','des':'desembargador','gov':'governador','dep':'deputado','cap':'capitao','mal':'marechal','min':'ministro','vsc':'visconde'}
def rua(t):
    t = ''.join(c for c in unicodedata.normalize('NFD', (t or '').lower()) if unicodedata.category(c) != 'Mn')
    t = re.split(r'\d|,| - |\(|\bn[o.]\b', t)[0]
    return ' '.join(ABREV.get(p, p) for p in re.findall(r'[a-z]+', t) if p not in TIPOS)

A = json.load(open('coleta/alma.json', encoding='utf-8')); V = {rua(a[4]): [] for a in A}
def num(t):
    m = re.search(r'\d+', re.sub(r'^\D*(15 de junho)', '', t or '', flags=re.I)); return int(m.group()) if m else None
for l in open(sys.argv[1], encoding='utf-8'):
    l = l.strip('\x1e\n ')
    if not l: continue
    f = json.loads(l); p = f['properties']; a = (p.get('addresses') or [{}])[0] or {}; r = rua(a.get('freeform'))
    if r in V and num(a['freeform']): V[r].append((num(a['freeform']), *f['geometry']['coordinates'][:2], (p.get('names') or {}).get('primary'), round(p.get('confidence') or 0, 2)))
def m(a, b, c, d): return round(math.hypot((a-c)*111195, (b-d)*104550))
out = {}
for i, n, la, lo, e in A:
    k = num(e.split(', ', 1)[1]) if ', ' in e else None
    v = sorted(V[rua(e)], key=lambda x: abs(x[0]-(k or 0)))[:7]
    out[i] = {'nome': n, 'end': e, 'viz': [[x[0], round(x[2], 5), round(x[1], 5), x[3], x[4], m(la, lo, x[2], x[1]), m(la, lo+.00258, x[2], x[1])] for x in v]}
json.dump(out, open('coleta/alma_conf.json', 'w'), ensure_ascii=False, indent=0)
