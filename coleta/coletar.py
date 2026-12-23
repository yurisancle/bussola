"""Filtra os lugares da Overture: guarda só possíveis bares, sem telefone, e-mail ou redes sociais."""
import collections, json, re, sys
NOME = re.compile(r'(?<![a-zà-ú])(bar|bares|boteco|botequim|botiquim|buteco|butiquim|pub|choperia|chopperia|cervejaria|sinucas?|bilhar(es)?|snooker|espetinho|espetaria)(?![a-zà-ú])', re.I)
CAT = re.compile(r'(^|_)(bar|bars|pub|pubs|brewery|beer|billiards?|pool|snooker|lounge|nightlife|gastropub|tavern|cocktail|dive|speakeasy|beer_garden)(_|$)')
cats, exemplo, saida, total = collections.Counter(), None, [], 0
for linha in open(sys.argv[1], encoding='utf-8'):
    linha = linha.strip('\x1e\n ')
    if not linha: continue
    f = json.loads(linha); p = f['properties']; total += 1
    exemplo = exemplo or {k: type(v).__name__ for k, v in p.items()}
    c = p.get('categories') or {}; tx = p.get('taxonomy') or {}
    todas = [x for x in [c.get('primary'), *(c.get('alternate') or []), p.get('basic_category'), tx.get('primary'), *(tx.get('hierarchy') or []), *(tx.get('alternates') or [])] if x]
    nome = (p.get('names') or {}).get('primary') or ''
    principal = c.get('primary') or tx.get('primary') or p.get('basic_category') or ''
    if not (NOME.search(nome) or any(CAT.search(x) for x in todas)): continue
    cats[principal] += 1
    a = (p.get('addresses') or [{}])[0] or {}
    lon, lat = f['geometry']['coordinates'][:2]
    saida.append({'id': f.get('id') or p.get('id'), 'nome': nome, 'cat': principal, 'cats': sorted(set(todas)), 'conf': p.get('confidence'), 'situacao': p.get('operating_status'),
                  'lat': round(lat, 6), 'lon': round(lon, 6), 'rua': a.get('freeform'), 'cidade': a.get('locality'),
                  'fontes': [[s.get('dataset'), s.get('license'), s.get('update_time')] for s in p.get('sources') or []]})
with open('coleta/candidatos.jsonl', 'w', encoding='utf-8') as o:
    for s in saida: o.write(json.dumps(s, ensure_ascii=False) + '\n')
json.dump({'total_lugares': total, 'candidatos': len(saida), 'campos': exemplo, 'categorias': cats.most_common()}, open('coleta/resumo.json', 'w'), ensure_ascii=False, indent=1)
print(total, len(saida))
