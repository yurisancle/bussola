import * as L from './logica.js?v=1.0';
import { declinacao } from './declinacao.js?v=1.0';
import { BARES, TIPOS } from './bares.js?v=1.0';
const VERSAO = '1.0', $ = id => document.getElementById(id);
const CORES = { cantar: '#c81e1b', balcao: '#e08a00', bandeja: '#0d7a3c', clube: '#1c63d6', tempo: '#7d431b' };
// ?em=-19.9191,-43.9386 simula uma posição, para testar sem estar no lugar
const EM = (new URLSearchParams(location.search).get('em') || '').split(',').map(Number), SIMULADO = EM.length === 2 && EM.every(Number.isFinite);
const ler = (k, p) => { try { return JSON.parse(localStorage.getItem('alma.' + k)) ?? p; } catch { return p; } };
const gravar = (k, v) => { try { localStorage.setItem('alma.' + k, JSON.stringify(v)); } catch {} };
let pos = null, decl = 0, rumoMag = null, rumoGps = null, tela = 0, vigia = 0;
let fui = new Set(ler('fui', [])), tipo = '', alvoId = null, fixo = false, visiveis = [], chegou = null;

/* ---------- desenho ---------- */
// tampinha vista de cima: 21 dentes, como a de verdade
function dentes(r, n = 21) {
  let d = '';
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + .5) / n * 2 * Math.PI, c = (i + 1) / n * 2 * Math.PI, p = (x, k) => `${(Math.sin(x) * r * k).toFixed(2)} ${(-Math.cos(x) * r * k).toFixed(2)}`;
    d += `${i ? '' : 'M' + p(a, .91)}Q${p(b, 1.09)} ${p(c, .91)}`; }
  return d + 'Z';
}
const tampa = (n, r, b) => `<path d="${dentes(r)}" fill="${CORES[b.tipo]}" stroke="#0005"/><circle r="${r * .7}" fill="none" stroke="#fff" stroke-opacity=".55"/><text font-size="${r * (n > 9 ? .82 : .95)}" fill="#fff" y="${r * .05}">${n}</text>` +
  (fui.has(b.id) ? `<g transform="translate(${r * .72} ${-r * .72})"><circle r="${r * .42}" fill="#fff"/><path d="M${-r * .2} 0l${r * .14} ${r * .15} ${r * .27} ${-r * .3}" fill="none" stroke="#0d7a3c" stroke-width="${r * .13}"/></g>` : '');
$('tampona').setAttribute('d', dentes(97)); $('tampona').setAttribute('fill', '#a51512');
{
  let riscos = '';
  for (let a = 0; a < 360; a += 15) if (a % 90) riscos += `<path transform="rotate(${a})" d="M0-172v${a % 45 ? 9 : 15}" stroke="#4b5566" stroke-width="${a % 45 ? 2 : 3.5}"/>`;
  $('mesa').innerHTML = `<defs><linearGradient id="aro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f8fb"/><stop offset=".45" stop-color="#b9c1cd"/><stop offset=".6" stop-color="#e9edf2"/><stop offset="1" stop-color="#98a2b1"/></linearGradient>
  <linearGradient id="vidro" x1="0" x2="1"><stop offset="0" stop-color="#4a1f08"/><stop offset=".3" stop-color="#a7571a"/><stop offset=".5" stop-color="#8a4212"/><stop offset="1" stop-color="#3b1705"/></linearGradient><clipPath id="tampo"><circle r="146"/></clipPath></defs>
  <circle r="179" fill="url(#aro)"/><circle r="150" fill="#7d8797"/><circle r="146" fill="#f7f7f5"/>
  <g clip-path="url(#tampo)" fill="none" stroke="#c9ccd1" stroke-width="2.5" opacity=".75"><path d="M-150-60C-90-40-70-100-10-84S70-130 150-96"/><path d="M-150 44C-100 20-60 74 0 56S96 92 150 50"/><path d="M-40 150C-50 110-10 96-20 62"/><path d="M60-150C50-120 84-104 70-70S110-30 150-24"/></g>
  <g id="garrafa"><path id="mira" stroke="#14110f" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>
  <path d="M-6-60H6V-38C6-24 17-20 17-4V60Q17 67 10 67H-10Q-17 67-17 60V-4C-17-20-6-24-6-38Z" fill="url(#vidro)"/><path d="M-17 8H17V46H-17Z" fill="#fff"/><path d="M-17 11H17V16H-17ZM-17 38H17V43H-17Z" fill="#c81e1b"/><path d="M0 34l-6.500-6.300a4 4 0 0 1 6.500-4.700 4 4 0 0 1 6.500 4.700z" fill="#c81e1b"/>
  <path d="M-7.500-68H7.500V-59H-7.500Z" fill="#ffcf2e" stroke="#0004"/><path d="M-3-34V-54" stroke="#fff" stroke-opacity=".5" stroke-width="2.500" stroke-linecap="round"/></g>
  <g id="rosa">${riscos}${[['N', 0], ['L', 90], ['S', 180], ['O', 270]].map(([t, a]) => `<g transform="rotate(${a}) translate(0 -164)"><g class="reto" data-a="${a}"><text font-size="22" fill="${t === 'N' ? '#c81e1b' : '#1d2738'}">${t}</text></g></g>`).join('')}<g id="tampas"></g></g>
  <path d="M0-134l-9-11h18z" fill="#c81e1b"/>`;
}
function desenharTampas() {
  const v = visiveis.slice(0, 12), max = Math.max(...v.map(b => b.d), 1);
  const ps = v.map((b, i) => { const alvo = b.id === alvoId, a = b.rumo * Math.PI / 180, raio = 90 + 36 * Math.sqrt(b.d / max), rr = alvo ? Math.min(raio, 116) : raio; return { b, n: i + 1, alvo, r: alvo ? 19 : 13, raio: rr, x: Math.sin(a) * rr, y: -Math.cos(a) * rr }; });
  for (let k = 0; k < 60; k++) for (const p of ps) if (!p.alvo) { // afasta as sobrepostas; a do alvo fica no rumo exato
    for (const q of ps) if (p !== q) { let dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); const f = p.r + q.r + 2 - d; if (f > 0) { if (d < .1) { dx = 1; d = 1; } p.x += dx / d * f * .5; p.y += dy / d * f * .5; } }
    const h = Math.hypot(p.x, p.y) || 1, c = Math.min(130, Math.max(80, h)) / h; p.x *= c; p.y *= c;
  }
  $('tampas').innerHTML = ps.sort((p, q) => p.alvo - q.alvo).map(p => `<g class="tampa" data-id="${p.b.id}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><g class="reto">${p.alvo ? `<circle r="${p.r + 4}" fill="#ffcf2e" stroke="#14110f"/>` : ''}${tampa(p.n, p.r, p.b)}</g></g>`).join('');
  const t = ps.find(p => p.alvo); if (t) $('mira').setAttribute('d', `M0-74V${-(t.raio - 27)}`), $('mira').style.display = t.raio > 104 ? '' : 'none';
}

/* ---------- bússola ---------- */
let sx = 0, sy = 1, mostrado = 0, ultimoGiro = '';
const rumoAtual = () => rumoMag != null ? L.norm(rumoMag + decl + tela) : rumoGps;
function quadro() {
  const r = rumoAtual(), a = (r ?? 0) * Math.PI / 180;
  sx += (Math.sin(a) - sx) * .16; sy += (Math.cos(a) - sy) * .16; mostrado = L.norm(Math.atan2(sx, sy) * 180 / Math.PI);
  $('rosa').setAttribute('transform', `rotate(${-mostrado})`);
  document.querySelectorAll('#rosa .reto').forEach(e => e.setAttribute('transform', `rotate(${mostrado - (e.dataset.a || 0)})`));
  const t = visiveis.find(b => b.id === alvoId);
  if (t) {
    $('garrafa').setAttribute('transform', `rotate(${t.rumo - mostrado})`);
    const d = L.diferenca(t.rumo, mostrado), g = Math.round(Math.abs(d) / 10) * 10;
    const txt = t.d < 25 ? 'Você chegou' : r == null ? 'Sem direção ainda: o norte está em cima' : Math.abs(d) < 10 ? 'Siga em frente' : g > 150 ? 'Está atrás de você' : `Vire ${g}° à ${d > 0 ? 'direita' : 'esquerda'}`;
    if (txt !== ultimoGiro) { $('giro').textContent = ultimoGiro = txt; $('giro').className = /frente|chegou/.test(txt) ? 'certo' : ''; }
  }
  requestAnimationFrame(quadro);
}
function lerSensor(e) {
  if (e.webkitCompassHeading != null) rumoMag = e.webkitCompassHeading;
  else if ((e.type === 'deviceorientationabsolute' || e.absolute) && e.alpha != null) rumoMag = L.rumoDoAparelho(e.alpha, e.beta || 0, e.gamma || 0);
  else return;
  tela = screen.orientation?.angle || 0;
}
async function ligarSensor() {
  try { if (window.DeviceOrientationEvent?.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch {}
  addEventListener('deviceorientationabsolute', lerSensor); addEventListener('deviceorientation', lerSensor);
  const ver = () => { $('sensor').hidden = false; $('sensor').textContent = rumoMag == null ? 'Não recebi a bússola deste aparelho. Andando, o app usa a direção do GPS.' : 'Direção estranha? Gire o celular fazendo um 8 no ar, longe de metal e ímãs.'; };
  setTimeout(ver, 3000); setTimeout(ver, 9000);
}

/* ---------- bares ---------- */
function atualizar() {
  if (!pos) return;
  if (document.body.classList.contains('capa')) { document.body.classList.remove('capa'); $('inicio').hidden = true; $('app').hidden = false; scrollTo(0, 0); }
  visiveis = BARES.filter(b => !tipo || b.tipo === tipo).map(b => ({ ...b, d: L.distancia(pos, b), rumo: L.rumo(pos, b) })).sort((a, b) => a.d - b.d);
  if (!fixo || !visiveis.some(b => b.id === alvoId)) { alvoId = visiveis[0].id; fixo = false; }
  const alvo = visiveis.find(b => b.id === alvoId), [n, u] = L.textoDistancia(alvo.d);
  desenharTampas();
  $('dist').firstChild.textContent = n; $('dist').lastChild.textContent = u; $('nome').textContent = alvo.nome;
  $('info').textContent = [TIPOS[alvo.tipo], alvo.nota].filter(Boolean).join(' · ');
  $('rua').textContent = [alvo.rua + ', ' + alvo.bairro, alvo.d < 3000 && `${L.minutosAPe(alvo.d)} min a pé`].filter(Boolean).join(' · ');
  $('rota').href = `https://www.google.com/maps/dir/?api=1&destination=${alvo.lat},${alvo.lon}${alvo.d < 2000 ? '&travelmode=walking' : ''}`; $('pagina').href = alvo.pagina;
  $('fui').setAttribute('aria-pressed', fui.has(alvo.id)); $('fui').textContent = fui.has(alvo.id) ? 'Já fui ✓' : 'Já fui neste';
  if (alvo.d < 25 && chegou !== alvo.id) { chegou = alvo.id; navigator.vibrate?.([120, 80, 120]); }
  const k = BARES.filter(b => fui.has(b.id)).length;
  $('placar').textContent = k === BARES.length ? 'Você já foi aos 50 bares com alma!' : k ? `Você já foi a ${k} de ${BARES.length}` : `${BARES.length} bares para conhecer`; $('cheio').style.width = k / BARES.length * 100 + '%';
  $('lista').querySelector('ol').replaceChildren(...visiveis.map((b, i) => {
    const li = document.createElement('li'), bt = document.createElement('button'); bt.dataset.id = b.id; bt.setAttribute('aria-current', b.id === alvoId);
    bt.innerHTML = `<svg viewBox="-23 -23 46 46" aria-hidden="true">${tampa(i + 1, 19, b)}</svg><span><b></b><small></small></span><span class="km"></span>`;
    bt.querySelector('b').textContent = b.nome; bt.querySelector('small').textContent = [fui.has(b.id) && 'Já fui', b.bairro, b.nota].filter(Boolean).join(' · '); bt.querySelector('.km').textContent = L.textoDistancia(b.d).join(' ');
    li.append(bt); return li;
  }));
}
function comecar() {
  $('comecar').disabled = true; $('comecar').lastChild.textContent = 'Procurando…'; $('problema').textContent = ''; ligarSensor();
  if (SIMULADO) { pos = { lat: EM[0], lon: EM[1] }; decl = declinacao(...EM); $('simulado').hidden = false; return atualizar(); }
  if (!navigator.geolocation) return erroGps({ code: 2 });
  navigator.geolocation.clearWatch(vigia);
  vigia = navigator.geolocation.watchPosition(g => {
    pos = { lat: g.coords.latitude, lon: g.coords.longitude }; decl = declinacao(pos.lat, pos.lon);
    if (g.coords.heading != null && g.coords.speed > .7) rumoGps = g.coords.heading; atualizar();
  }, erroGps, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
}
function erroGps(e) {
  if (pos) return; $('comecar').disabled = false; $('comecar').lastChild.textContent = 'Tente de novo';
  $('problema').textContent = e.code === 1 ? 'A localização está bloqueada. Libere em Configurações do site, no cadeado ao lado do endereço, e tente de novo.' : 'Não consegui sua localização. Confira se o GPS está ligado.';
}
const escolher = id => { alvoId = id; fixo = true; atualizar(); };
for (const [t, nome] of [['', 'Todos'], ...Object.entries(TIPOS)]) {
  const b = document.createElement('button'); b.setAttribute('aria-pressed', t === tipo); if (t) { const i = document.createElement('i'); i.style.background = CORES[t]; b.append(i); } b.append(nome);
  b.onclick = () => { tipo = t; fixo = false; for (const x of $('tipos').children) x.setAttribute('aria-pressed', x === b); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); atualizar(); }; $('tipos').append(b);
}
$('comecar').onclick = comecar;
$('mesa').onclick = e => { const g = e.target.closest('.tampa'); if (g) escolher(g.dataset.id); };
$('lista').querySelector('ol').onclick = e => { const b = e.target.closest('button'); if (b) { escolher(b.dataset.id); scrollTo({ top: 0, behavior: 'smooth' }); } };
$('outro').onclick = () => { const i = visiveis.findIndex(b => b.id === alvoId); escolher(visiveis[(i + 1) % visiveis.length].id); };
$('fui').onclick = () => { fui.has(alvoId) ? fui.delete(alvoId) : fui.add(alvoId); gravar('fui', [...fui]); fixo = true; atualizar(); };
document.addEventListener('visibilitychange', async () => { if (!document.hidden && pos) try { await navigator.wakeLock?.request('screen'); } catch {} });
$('versao').textContent = 'Versão ' + VERSAO; quadro();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
