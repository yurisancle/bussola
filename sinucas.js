// Bares com sinuca já conhecidos, tirados de reportagens, com posição do OpenStreetMap.
// Quem usa o app pode corrigir: os votos valem mais do que esta lista.
export const SINUCAS = [
  // BHAZ, atualizado em 19/03/2025; o ponto é o próprio bar no OpenStreetMap
  { id: 'n4699625412', nome: 'Beerstock', lat: -19.9739092, lon: -43.9777138, rua: 'Avenida Aggeo Pio Sobrinho, 20' },
  // SouBH, 22/07/2025; o ponto é o centro do prédio do Mercado Novo
  { id: 'msinucacentral', nome: 'Sinuca Central', lat: -19.9205514, lon: -43.9452773, rua: 'Mercado Novo, Avenida Olegário Maciel, 742' },
];
// Junta com o mapa: mesmo código = mesmo bar (mantém os dados do mapa e marca a sinuca).
export function juntarConhecidos(bares) {
  const m = new Map(bares.map(b => [b.id, b]));
  for (const s of SINUCAS) m.set(s.id, { horario: '', ...s, ...m.get(s.id), sinuca: true });
  return [...m.values()];
}
