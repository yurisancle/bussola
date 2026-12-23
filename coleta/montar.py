"""Monta teste/bares-bh.json a partir de coleta/candidatos.jsonl. Uso: python coleta/montar.py"""
import collections, json, math, re, unicodedata
BAR = {'bar','pub','beer_bar','cocktail_bar','wine_bar','dive_bar','sports_bar','beer_garden','gastropub','lounge','tapas_bar','irish_pub','whiskey_bar','speakeasy'}
MESA = {'pool_billiards','pool_hall'}
COMIDA = re.compile(r'restaurant|grill|steakhouse|brewery|food|eatery|cafe|snack|music_venue|nightlife|deli|diner|^$')
NOME = re.compile(r'(?<![a-zà-ú])(bar|bares|boteco|botequim|buteco|butiquim|botiquim|pub|choperia|chopperia|cervejaria|gastrobar)(?![a-zà-ú])', re.I)
SINUCA = re.compile(r'sinuc|bilhar|snooker', re.I)
FORA = re.compile(r'barbearia|barbeiro|barber|piscina|locadora|aluguel|loca[cç][aã]o|oficina|venda d|federa[cç]|distribuidora|sex ?shop|a[cç]a[ií]|sorvet|drogaria|farm[aá]cia|imobili|advoca|beleza|sal[aã]o|est[eé]tica|igreja|escola|academia fitness|delivery|disk|mercearia|supermercado|padaria|equipamentos|m[oó]veis|constru|pizzaria|hamburgueria|auto pe[cç]as|lava ?jato', re.I)
EXCLUIDOS = json.load(open('coleta/excluidos.json', encoding='utf-8'))  # lidos um a um: não são bares
# Manter igual a SO_COMIDA e BEBIDA em logica.js
SO_COMIDA = re.compile(r'empad|past[eé]l|salgad|lanch|sandu[ií]ch|h?amb[uú]rg|burgu?er|hot ?dog|cachorro.quente|padari|p[aã]ozinho|confeit|\bdoces?\b|\bbolos?\b|sorvet|gelat|milk ?shake|\bsucos?\b|a[cç]a[ií]|tapioca|crepe|marmit|quentinha|temak|sushi|pizza|cafeteria|kebab|omelete|caldo de cana|batata', re.I)
BEBIDA = re.compile(r'\bbar(?:es|zinho|zim)?\b|b[ou]te[ck]|b[ou]ti[qk]|\bpub\b|chopp?|cervej|beer|bier|brew|gastrobar|drink|adega|sinuc|bilhar|snooker|lounge|espet|petisc|cacha[cç]|vinho|wine|\bgin\b|whisk|tavern|taberna', re.I)
limpo = lambda n: re.sub(r'sushi[ |-]*bar', 'sushi', n.replace('_', ' '), flags=re.I)
sem = lambda t: ''.join(c for c in unicodedata.normalize('NFD', t.lower()) if unicodedata.category(c) != 'Mn')
COMUNS = set('bar bares do da de dos das e o a em bh belo horizonte restaurante lanchonete ltda me boteco botequim buteco pub choperia cervejaria beer'.split())
chave = lambda n: frozenset(p for p in re.split(r'[^a-z0-9]+', sem(n)) if p and p not in COMUNS) or frozenset([sem(n)])
def dist(a, b): return math.hypot((a['lat']-b['lat'])*111195, (a['lon']-b['lon'])*111195*math.cos(math.radians(a['lat'])))
D = [json.loads(l) for l in open('coleta/candidatos.jsonl', encoding='utf-8')]
motivo, bons = collections.Counter(), []
for d in D:
    n, c = re.sub(r'\s+', ' ', d['nome']).strip(), d['cat']
    mesa = bool(SINUCA.search(n)) or c in MESA
    e_bar = c in BAR or bool(NOME.search(n) and COMIDA.search(c)) or (mesa and (c in MESA or c in BAR or COMIDA.search(c) or NOME.search(n)))
    if not e_bar: motivo['não é bar'] += 1; continue
    if 'mo' + d['id'].replace('-', '')[:20] in EXCLUIDOS or n in EXCLUIDOS.values(): motivo['tirado na revisão manual'] += 1; continue
    if SO_COMIDA.search(n) and not BEBIDA.search(limpo(n)): motivo['comida, sem sinal de bar'] += 1; continue
    if FORA.search(n): motivo['nome de outro ramo'] += 1; continue
    if re.search(r'buf+et|festas|eventos|cerimonial|hotel|pousada', n, re.I) and not NOME.search(n): motivo['nome de outro ramo'] += 1; continue
    if (d['situacao'] or 'open') != 'open': motivo['fechado'] += 1; continue
    if (d['conf'] or 0) < (.4 if mesa else .5): motivo['confiança baixa'] += 1; continue
    if not d['rua'] and (d['conf'] or 0) < .7: motivo['sem endereço e pouco confiável'] += 1; continue
    dr, v = d['dist_rua'], d['vizinhos_rua']
    limite = 1500 if re.search(r'rodov|\b(br|mg|lmg)[ -]?\d', (d['rua'] or ''), re.I) else 400
    if d['ruas_no_ponto'] >= 6 and (dr is None or dr > 100): motivo['posição genérica'] += 1; continue
    if v >= 3 and dr > limite: motivo['ponto longe da rua do endereço'] += 1; continue
    if v < 3 and (d['conf'] or 0) < .7 and not mesa: motivo['endereço sem conferência e pouco confiável'] += 1; continue
    if len(n) < 2 or len(n) > 70: motivo['nome ruim'] += 1; continue
    bons.append({**d, 'nome': n[:60], 'mesa': mesa})
bons.sort(key=lambda d: -(d['conf'] or 0)); grade, final, porrua = collections.defaultdict(list), [], {}
for d in bons:  # mesmo nome a menos de 200 m: fica o mais confiável
    gx, gy, k = int(d['lat']/.002), int(d['lon']/.002), chave(d['nome'])
    if any(dist(d, o) < 200 and (k == ko or (len(k & ko) >= 1 and (k <= ko or ko <= k) and dist(d, o) < 80)) for i in (-1,0,1) for j in (-1,0,1) for o, ko in grade[gx+i, gy+j]): motivo['repetido'] += 1; continue
    if d['mesa'] and any(o['mesa'] and dist(d, o) < 35 for o in final if abs(o['lat']-d['lat']) < .001): motivo['repetido'] += 1; continue  # mesmo salão de sinuca com outro nome
    r = (k, sem(d['rua'] or '-' + d['id']))
    if r in porrua and dist(d, porrua[r]) < 1500: motivo['repetido'] += 1; continue
    porrua[r] = d
    grade[gx, gy].append((d, k)); final.append(d)
linhas = [['mo' + d['id'].replace('-', '')[:20], d['nome'], round(d['lat'], 5), round(d['lon'], 5), (d['rua'] if len(d['rua'] or '') > 4 else '')[:70], int(d['mesa'])] for d in final]
assert len({l[0] for l in linhas}) == len(linhas)
json.dump({'fonte': 'Overture Maps Foundation', 'coleta': '2026-12-23', 'area': [-20.20, -44.35, -19.55, -43.70], 'campos': ['id','nome','lat','lon','rua','sinuca'], 'bares': linhas}, open('teste/bares-bh.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(final), 'bares;', sum(d['mesa'] for d in final), 'com sinuca;', dict(motivo)); print(collections.Counter(d['cat'] for d in final).most_common(14)); print(collections.Counter(d['cidade'] for d in final).most_common(8))
