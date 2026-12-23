"""Filtra os lugares da Overture: guarda só possíveis bares, sem telefone, e-mail ou redes sociais."""
import collections, json, math, re, sys, unicodedata
NOME = re.compile(r'(?<![a-zà-ú])(bar|bares|boteco|botequim|botiquim|buteco|butiquim|pub|choperia|chopperia|cervejaria|sinucas?|bilhar(es)?|snooker|espetinho|espetaria)(?![a-zà-ú])', re.I)
CAT = re.compile(r'(^|_)(bar|bars|pub|pubs|brewery|beer|billiards?|pool|snooker|lounge|nightlife|gastropub|tavern|cocktail|dive|speakeasy|beer_garden)(_|$)')
# Rua normalizada, para conferir se o ponto fica mesmo na rua do endereço
TIPOS = {'r':'','rua':'','av':'','avenida':'','al':'','alameda':'','pca':'','praca':'','trav':'','travessa':'','tv':'','rod':'','rodovia':'','estr':'','estrada':''}
ABREV = {'pres':'presidente','dr':'doutor','prof':'professor','cel':'coronel','gen':'general','eng':'engenheiro','sta':'santa','sto':'santo','s':'sao','n':'nossa','sra':'senhora','pe':'padre','des':'desembargador','gov':'governador','dep':'deputado','cap':'capitao','mal':'marechal','min':'ministro','vsc':'visconde'}
def rua(t):
    t = ''.join(c for c in unicodedata.normalize('NFD', (t or '').lower()) if unicodedata.category(c) != 'Mn')
    t = re.split(r'\d|,| - |\(|\bn[o.]\b', t)[0]
    return ' '.join(ABREV.get(p, p) for p in re.findall(r'[a-z]+', t) if p not in TIPOS)
ruas, pontos = collections.defaultdict(list), collections.defaultdict(set)
cats, exemplo, saida, total = collections.Counter(), None, [], 0
for linha in open(sys.argv[1], encoding='utf-8'):
    linha = linha.strip('\x1e\n ')
    if not linha: continue
    f = json.loads(linha); p = f['properties']; total += 1
    a = (p.get('addresses') or [{}])[0] or {}; lon, lat = f['geometry']['coordinates'][:2]; rr = rua(a.get('freeform'))
    if len(rr) > 3: ruas[rr].append((lat, lon)); pontos[round(lat, 4), round(lon, 4)].add(rr)
    exemplo = exemplo or {k: type(v).__name__ for k, v in p.items()}
    c = p.get('categories') or {}; tx = p.get('taxonomy') or {}
    todas = [x for x in [c.get('primary'), *(c.get('alternate') or []), p.get('basic_category'), tx.get('primary'), *(tx.get('hierarchy') or []), *(tx.get('alternates') or [])] if x]
    nome = (p.get('names') or {}).get('primary') or ''
    principal = c.get('primary') or tx.get('primary') or p.get('basic_category') or ''
    if not (NOME.search(nome) or any(CAT.search(x) for x in todas)): continue
    cats[principal] += 1
    saida.append({'id': f.get('id') or p.get('id'), 'nome': nome, 'cat': principal, 'cats': sorted(set(todas)), 'conf': p.get('confidence'), 'situacao': p.get('operating_status'),
                  'lat': round(lat, 6), 'lon': round(lon, 6), 'rua': a.get('freeform'), '_r': rr, 'cidade': a.get('locality'),
                  'fontes': [[s.get('dataset'), s.get('license'), s.get('update_time')] for s in p.get('sources') or []]})
def metros(a, b): return math.hypot((a[0]-b[0])*111195, (a[1]-b[1])*111195*math.cos(math.radians(a[0])))
for s in saida:
    r, aqui = s.pop('_r'), (s['lat'], s['lon'])
    d = sorted(x for x in (metros(aqui, o) for o in ruas.get(r, [])) if x > 3)
    s['vizinhos_rua'] = len(d)                       # outros lugares com a mesma rua no endereço
    s['dist_rua'] = round(d[min(1, len(d)-1)]) if d else None  # distância ao 2º mais próximo deles
    s['ruas_no_ponto'] = len(pontos.get((round(aqui[0], 4), round(aqui[1], 4)), ()))  # ruas diferentes no mesmo ponto = posição genérica
with open('coleta/candidatos.jsonl', 'w', encoding='utf-8') as o:
    for s in saida: o.write(json.dumps(s, ensure_ascii=False) + '\n')
json.dump({'total_lugares': total, 'candidatos': len(saida), 'campos': exemplo, 'categorias': cats.most_common()}, open('coleta/resumo.json', 'w'), ensure_ascii=False, indent=1)
print(total, len(saida))
