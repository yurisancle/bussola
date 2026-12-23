// Contas puras: sem tela, sem rede. Testadas em testes.mjs.
const R = 6371000, rad = Math.PI / 180;
export const norm = a => ((a % 360) + 360) % 360;
export const diferenca = (alvo, atual) => norm(alvo - atual + 180) - 180; // -180..180, positivo = direita

export function distancia(a, b) {
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function rumo(a, b) {
  const dLon = (b.lon - a.lon) * rad;
  const y = Math.sin(dLon) * Math.cos(b.lat * rad);
  const x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos(dLon);
  return norm(Math.atan2(y, x) / rad);
}
// Direção (norte magnético) para onde o celular aponta, deitado ou em pé.
// Soma o topo do aparelho com o vetor que sai pelas costas dele.
export function rumoDoAparelho(alpha, beta, gamma) {
  const a = alpha * rad, b = beta * rad, g = gamma * rad;
  const leste = -Math.sin(a) * Math.cos(b) - (Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g));
  const norte = Math.cos(a) * Math.cos(b) - (Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g));
  return norm(Math.atan2(leste, norte) / rad);
}
export function textoDistancia(m) {
  if (m < 1000) return [String(m < 100 ? Math.round(m) : Math.round(m / 10) * 10), 'm'];
  return [(m / 1000).toFixed(m < 10000 ? 1 : 0).replace('.', ','), 'km'];
}
export const minutosAPe = m => Math.max(1, Math.round(m * 1.3 / 80)); // ruas são ~30% mais longas que a reta

const NOME_BAR = '(^|[^a-zà-ú])(bar|boteco|botequim|buteco)([^a-zà-ú]|$)';
const NOME_SINUCA = '(sinuca|snooker|bilhar)';
// Endereço da busca no Nominatim (OpenStreetMap) num quadrado de meio-lado `raio` em volta da posição.
export function urlBusca({ lat, lon }, termo, raio, excluir = []) {
  const dLat = raio / 111195, dLon = raio / (111195 * Math.cos(lat * rad)), f = n => n.toFixed(5);
  const q = { q: termo, format: 'jsonv2', limit: 40, bounded: 1, extratags: 1, addressdetails: 1, 'accept-language': 'pt-BR',
    viewbox: [lon - dLon, lat + dLat, lon + dLon, lat - dLat].map(f).join(',') };
  if (excluir.length) q.exclude_place_ids = excluir.join(',');
  return 'https://nominatim.openstreetmap.org/search?' + new URLSearchParams(q);
}
// Endereço digitado, com preferência (não exclusividade) para a região em volta.
export function urlEndereco(texto, { lat, lon }) {
  const d = .25, f = n => n.toFixed(4);
  return 'https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ q: texto, format: 'jsonv2', limit: 1, 'accept-language': 'pt-BR', viewbox: [lon - d, lat + d, lon + d, lat - d].map(f).join(',') });
}
// Converte a resposta do Nominatim para o formato de etiquetas do OpenStreetMap.
export const deNominatim = l => ({ elements: l.filter(x => x.osm_type && x.osm_id).map(x => ({ type: x.osm_type, id: x.osm_id, lat: +x.lat, lon: +x.lon,
  tags: { ...x.extratags, [x.category]: x.type, name: x.name, 'addr:street': x.address?.road, 'addr:housenumber': x.address?.house_number } })) });
// Nome só de comida, sem nenhum sinal de bar (empada, lanches, sushi...): fica fora da lista.
const SO_COMIDA = /empad|past[eé]l|salgad|lanch|sandu[ií]ch|h?amb[uú]rg|burgu?er|hot ?dog|cachorro.quente|padari|p[aã]ozinho|confeit|\bdoces?\b|\bbolos?\b|sorvet|gelat|milk ?shake|\bsucos?\b|a[cç]a[ií]|tapioca|crepe|marmit|quentinha|temak|sushi|pizza|cafeteria|kebab|omelete|caldo de cana|batata/i;
const BEBIDA = /\bbar(?:es|zinho|zim)?\b|b[ou]te[ck]|b[ou]ti[qk]|\bpub\b|chopp?|cervej|beer|bier|brew|gastrobar|drink|adega|sinuc|bilhar|snooker|lounge|espet|petisc|cacha[cç]|vinho|wine|\bgin\b|whisk|tavern|taberna/i;
export const soComida = n => SO_COMIDA.test(n) && !BEBIDA.test(n.replace(/_/g, ' ').replace(/sushi[ |-]*bar/gi, 'sushi'));
export function lerBares(json) {
  const vistos = new Set(), bares = [];
  for (const e of json.elements || []) {
    const t = e.tags || {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon, id = e.type[0] + e.id;
    if (lat == null || vistos.has(id) || t.shop || t.access === 'private') continue;
    vistos.add(id);
    const nome = t.name || t.brand || '';
    const semMesa = t.billiards === 'no';
    const sinuca = !semMesa && (/billiards|snooker/.test(t.sport || '') || Object.keys(t).some(k => k.startsWith('billiards') && t[k] !== 'no') || new RegExp(NOME_SINUCA, 'i').test(nome));
    const bar = /^(bar|pub|biergarten)$/.test(t.amenity || '') || new RegExp(NOME_BAR, 'i').test(nome);
    if (!bar && !sinuca) continue;
    if (!sinuca && soComida(nome)) continue;
    const rua = t['addr:street'] ? t['addr:street'] + (t['addr:housenumber'] ? ', ' + t['addr:housenumber'] : '') : '';
    bares.push({ id, nome: nome || 'Bar sem nome no mapa', lat, lon, sinuca, rua, horario: horario(t.opening_hours) });
  }
  return bares;
}
const DIAS = { Mo: 'seg', Tu: 'ter', We: 'qua', Th: 'qui', Fr: 'sex', Sa: 'sáb', Su: 'dom', PH: 'feriado', off: 'fechado' };
export const horario = h => !h || !/\d/.test(h) ? '' : h === '24/7' ? 'aberto 24 h' : h.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|off)\b/g, d => DIAS[d]);
