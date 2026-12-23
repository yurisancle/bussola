// Bares com sinuca já conhecidos, tirados de reportagens, com posição do OpenStreetMap.
// Quem usa o app pode corrigir: os votos valem mais do que esta lista.
export const SINUCAS = [
  // BHAZ, atualizado em 19/03/2025; o ponto é o próprio bar no OpenStreetMap
  { id: 'n4699625412', nome: 'Beerstock', lat: -19.9739092, lon: -43.9777138, rua: 'Avenida Aggeo Pio Sobrinho, 20' },
  // SouBH, 22/07/2025; o ponto é o centro do prédio do Mercado Novo
  { id: 'msinucacentral', nome: 'Sinuca Central', lat: -19.9205514, lon: -43.9452773, rua: 'Mercado Novo, Avenida Olegário Maciel, 742' },
  // Portal Belo Horizonte (Belotur/prefeitura), consultado em 22/12/2026: endereço, posição e menção à sinuca
  { id: 'mpontochic', nome: 'Ponto Chic Bilhares', lat: -19.9049051, lon: -43.9644063, rua: 'Avenida Presidente Carlos Luz, 452' },
  { id: 'mtimbilhares', nome: 'Tim Academia de Bilhares', lat: -19.9198064, lon: -43.9364199, rua: 'Rua dos Carijós, 109' },
  { id: 'mbardotreze', nome: 'Bar do Treze', lat: -19.9230548, lon: -43.9414249, rua: 'Rua Padre Belchior, 301' },
  { id: 'msalibasbar', nome: "Saliba's Bar", lat: -19.9180579, lon: -43.9262065, rua: 'Avenida do Contorno, 2170' },
  { id: 'msinucaspoint', nome: 'Sinucas Point', lat: -19.9290262, lon: -43.9307685, rua: 'Avenida Brasil, 1238' },
  { id: 'msantesinuca', nome: 'Santê Sinuca Bar', lat: -19.9167512, lon: -43.9158979, rua: 'Rua Mármore, 689' },
  { id: 'mbrunswick', nome: 'Bilhares Brunswick', lat: -19.9467228, lon: -43.9216611, rua: 'Avenida Afonso Pena, 4172, 2º andar' },
  { id: 'mcasanova', nome: 'Casanova Sinuca Music Bar', lat: -19.8395139, lon: -43.977289, rua: 'Avenida Guarapari, 762' },
  // Posição do Portal; a sinuca é citada pelo BHAZ
  { id: 'mresenhafloramar', nome: 'Resenha Sport Bar (Floramar)', lat: -19.8399628, lon: -43.9319686, rua: 'Rua José Soares, 135' },
  { id: 'mresenhaguarani', nome: 'Resenha Sport Bar (Guarani)', lat: -19.8465991, lon: -43.9317604, rua: 'Avenida Waldomiro Lobo, 1655' },
];
const COMUNS = new Set('bar bares sinuca sinucas bilhar bilhares snooker academia point sport music casa clube pub restaurante lanchonete'.split(' '));
const palavras = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(p => p.length > 2 && !COMUNS.has(p));
// Mesmo lugar: a menos de 80 m e com alguma palavra própria do nome em comum.
export function mesmoLugar(a, b) {
  const m = Math.hypot((a.lat - b.lat) * 111195, (a.lon - b.lon) * 111195 * Math.cos(a.lat * Math.PI / 180));
  if (m > 80) return false;
  if (a.sinuca && b.sinuca && m < 40) return true;
  const p = palavras(b.nome); return palavras(a.nome).some(x => p.includes(x));
}
// Junta com o mapa: o mesmo bar aparece uma vez só, com a sinuca marcada.
export function juntarConhecidos(bares, cadastrados = []) {
  const m = new Map(bares.map(b => [b.id, b]));
  for (const s of SINUCAS) {
    if (cadastrados.some(c => mesmoLugar({ ...s, sinuca: true }, c))) continue; // alguém já cadastrou pelo app
    const igual = m.get(s.id) || bares.find(b => mesmoLugar({ ...s, sinuca: true }, b));
    if (igual) m.set(igual.id, { ...igual, rua: igual.rua || s.rua, sinuca: true, ids: [...new Set([...(igual.ids || []), s.id])] }); else m.set(s.id, { horario: '', ...s, sinuca: true });
  }
  return [...m.values()];
}
// Soma a base pronta sem repetir o que já veio do mapa, da lista de sinuca ou do cadastro.
export function somarBase(ja, base) {
  const grade = new Map(), cel = (a, b) => a + ':' + b, g = b => [Math.floor(b.lat / .001), Math.floor(b.lon / .001)];
  const r = ja.map(b => ({ ...b, ids: [...(b.ids || [])] })); for (const b of r) { const k = cel(...g(b)); grade.get(k)?.push(b) || grade.set(k, [b]); }
  const novos = [];
  for (const b of base) {
    const [y, x] = g(b); let igual;
    for (let i = -1; i < 2 && !igual; i++) for (let j = -1; j < 2 && !igual; j++) igual = grade.get(cel(y + i, x + j))?.find(o => mesmoLugar(b, o));
    if (!igual) novos.push(b); else { (igual.ids ||= []).push(b.id); if (b.sinuca && !igual.sinuca) { igual.sinuca = true; igual.provavel = true; } if (!igual.rua) igual.rua = b.rua; }
  }
  return [...r, ...novos];
}
