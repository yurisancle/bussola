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
export function consulta({ lat, lon }, raioBar, raioSinuca) {
  const p = `${lat.toFixed(5)},${lon.toFixed(5)}`, b = `(around:${raioBar},${p})`, s = `(around:${raioSinuca},${p})`;
  return `[out:json][timeout:25];(
nwr${b}[amenity~"^(bar|pub|biergarten)$"];
nwr${b}[amenity~"^(restaurant|cafe|fast_food)$"][name~"(^| )(bar|boteco|botequim|buteco)( |$)",i];
nwr${s}[sport~"billiards|snooker"];
nwr${s}[~"^billiards"~"."];
nwr${s}[name~"${NOME_SINUCA}",i][~"^(amenity|leisure|club)$"~"."];
);out center tags;`;
}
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
    const rua = t['addr:street'] ? t['addr:street'] + (t['addr:housenumber'] ? ', ' + t['addr:housenumber'] : '') : '';
    bares.push({ id, nome: nome || 'Bar sem nome no mapa', lat, lon, sinuca, rua, horario: horario(t.opening_hours) });
  }
  return bares;
}
const DIAS = { Mo: 'seg', Tu: 'ter', We: 'qua', Th: 'qui', Fr: 'sex', Sa: 'sáb', Su: 'dom', PH: 'feriado', off: 'fechado' };
export const horario = h => !h ? '' : h === '24/7' ? 'aberto 24 h' : h.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|off)\b/g, d => DIAS[d]);
