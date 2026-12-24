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
