// Sinuca compartilhada: um voto por aparelho e por bar, no Firebase (API REST, sem biblioteca).
const URL_BANCO = 'https://mexe-mexe-976c3-default-rtdb.firebaseio.com/bussola';
const ID = /^[nwrm][0-9a-z]{1,30}$/;
const eBool = v => typeof v === 'boolean';

// Só votos bem formados: {bar:{aparelho:bool}}
export function limpar(votos) {
  const r = {};
  for (const [bar, v] of Object.entries(votos || {})) if (ID.test(bar) && v && typeof v === 'object') { const l = Object.entries(v).filter(([, x]) => eBool(x)); if (l.length) r[bar] = Object.fromEntries(l); }
  return r;
}
// O mesmo bar pode ter mais de um código (mapa e base pronta): soma todos, um voto por aparelho.
export function contarBar(votos, ids) {
  const u = {}; for (const id of [...ids].reverse()) Object.assign(u, votos[id]);
  const l = Object.values(u); if (!l.length) return undefined;
  const sim = l.filter(Boolean).length; return { sim, nao: l.length - sim };
}
// Junta os votos: {bar:{aparelho:bool}} -> {bar:{sim,nao}}
export function contar(votos) {
  const r = {};
  for (const [bar, v] of Object.entries(votos || {})) {
    if (!ID.test(bar) || !v || typeof v !== 'object') continue;
    const l = Object.values(v).filter(eBool), sim = l.filter(Boolean).length;
    if (l.length) r[bar] = { sim, nao: l.length - sim };
  }
  return r;
}
// Maioria decide; no empate vale o que está no mapa. Quem marcou vê sempre a própria resposta.
export const temSinuca = (doMapa, meu, c) => eBool(meu) ? meu : c && c.sim !== c.nao ? c.sim > c.nao : !!doMapa;
export function lerCadastrados(j) {
  return Object.entries(j || {}).filter(([id, b]) => ID.test(id) && b && typeof b.nome === 'string' && b.nome.trim() && Math.abs(b.lat) <= 90 && Math.abs(b.lon) <= 180)
    .map(([id, b]) => ({ id, nome: b.nome.slice(0, 60), lat: +b.lat, lon: +b.lon, sinuca: false, rua: '', horario: '' }));
}
export function novoId(n = 12) { const a = crypto.getRandomValues(new Uint8Array(n * 2)); return [...a].map(x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join(''); }

async function chamar(caminho, metodo = 'GET', corpo) {
  const r = await fetch(`${URL_BANCO}/${caminho}.json`, { method: metodo, body: corpo === undefined ? undefined : JSON.stringify(corpo), signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw Object.assign(Error('firebase ' + r.status), { status: r.status });
  return r.json();
}
export async function baixar() {
  const [v, b] = await Promise.all([chamar('votos'), chamar('bares')]);
  return { votos: limpar(v), bares: lerCadastrados(b) };
}
export const enviarVoto = (bar, aparelho, valor) => chamar(`votos/${bar}/${aparelho}`, 'PUT', valor);
export async function enviarBar({ id, nome, lat, lon }) {
  try { await chamar('bares/' + id, 'PUT', { nome, lat, lon }); }
  catch (e) { if (!(await chamar('bares/' + id).catch(() => null))) throw e; } // já tinha chegado antes
}
