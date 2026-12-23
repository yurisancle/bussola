// "Cadastrar em outro lugar": mapa de tela cheia com pino fixo no centro.
import * as L from './logica.js?v=0.5';
const $ = id => document.getElementById(id);
let mapa, pontos, carregando;
function carregar() { // o mapa só é baixado quando a função é usada
  return carregando ??= new Promise((ok, erro) => {
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'leaflet.css?v=1.9.4';
    const s = document.createElement('script'); s.src = 'leaflet.js?v=1.9.4'; s.onload = ok;
    s.onerror = () => { carregando = null; s.remove(); erro(Error('mapa')); };
    c.onload = c.onerror = () => document.head.append(s); document.head.append(c);
  });
}
export const pertoDe = (p, bares, limite = 40) => bares.map(b => ({ ...b, m: L.distancia(p, b) })).filter(b => b.m <= limite).sort((a, b) => a.m - b.m)[0];

// opcoes: { pos, bares(), pedir(url), sinuca, salvar({nome,lat,lon,sinuca}), jaExiste(bar, sinuca) }
const INICIAL = 'Arraste o mapa até o pino ficar sobre o bar.';
let op;
export async function abrir(opcoes) {
  op = opcoes; const d = $('dlgMapa');
  $('mNome').value = $('mBusca').value = ''; $('mSin').checked = op.sinuca; $('mDup').hidden = true; $('mForm').hidden = false;
  dizer(INICIAL); d.showModal();
  try { await carregar(); } catch { return dizer('Não consegui abrir o mapa. Confira a internet, feche e tente de novo.'); }
  const G = window.L;
  if (!mapa) {
    mapa = G.map('mapa', { zoomControl: true, attributionControl: true }); mapa.attributionControl.setPrefix(false);
    G.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' })
      .on('tileerror', () => { if ($('mMsg').textContent === INICIAL) dizer('Parte do mapa não carregou. Confira a internet.'); }).addTo(mapa);
    pontos = G.layerGroup().addTo(mapa);
    mapa.on('click', e => mapa.panTo(e.latlng)); mapa.on('movestart', () => voltar());
  }
  mapa.invalidateSize(); mapa.setView([op.pos.lat, op.pos.lon], 17, { animate: false });
  pontos.clearLayers();
  for (const b of op.bares().slice(0, 200)) { const t = document.createElement('span'); t.textContent = b.nome; G.circleMarker([b.lat, b.lon], { radius: 7, color: '#fff', weight: 2, fillColor: b.sinuca ? '#0a5c41' : '#d3231f', fillOpacity: 1 }).bindTooltip(t).addTo(pontos); }
}
const dizer = t => { $('mMsg').textContent = t; };
const voltar = () => { $('mDup').hidden = true; $('mForm').hidden = false; };
const centro = () => { const c = mapa.getCenter().wrap(); return { lat: +c.lat.toFixed(6), lon: +c.lng.toFixed(6) }; };
const fechar = () => $('dlgMapa').close();

$('mFechar').onclick = fechar;
$('mProcurar').onsubmit = async e => {
  e.preventDefault(); const q = $('mBusca').value.trim(); if (!q || !mapa) return;
  $('mBusca').blur(); $('mIr').disabled = true; dizer('Procurando…');
  try {
    const l = await op.pedir(L.urlEndereco(q, op.pos));
    if (!l.length) dizer('Não achei esse endereço. Tente só o nome da rua e o bairro.');
    else {
      const r = l[0], rua = r.category === 'highway'; mapa.setView([+r.lat, +r.lon], rua ? 17 : 19, { animate: false });
      dizer(`${rua ? 'Achei só a rua, sem o número' : 'Achei'}: ${r.display_name.split(', ').slice(0, 3).join(', ')}. Ajuste o pino.`);
    }
  } catch { dizer('A busca não respondeu. Arraste o mapa até o bar.'); }
  $('mIr').disabled = false;
};
let dup;
$('mForm').onsubmit = e => {
  e.preventDefault(); if (!mapa) return;
  const nome = $('mNome').value.trim(); if (!nome) { dizer('Escreva o nome do bar.'); $('mNome').focus(); return; }
  if (mapa.getZoom() < 16) return dizer('Aproxime mais o mapa para marcar o ponto certo.');
  dup = pertoDe(centro(), op.bares());
  if (!dup) return concluir();
  $('mDupTxt').textContent = `Já existe “${dup.nome}” a ${Math.round(dup.m)} m deste ponto. É o mesmo bar?`; $('mDup').hidden = false; $('mForm').hidden = true;
};
function concluir() { op.salvar({ nome: $('mNome').value.trim(), ...centro(), sinuca: $('mSin').checked }); fechar(); }
$('mMesmo').onclick = () => { op.jaExiste(dup, $('mSin').checked); fechar(); };
$('mOutro').onclick = concluir;
