import * as L from './logica.js?v=0.9';
import * as C from './compartilhado.js?v=0.9';
import { juntarConhecidos, somarBase } from './sinucas.js?v=0.9';
import { declinacao } from './declinacao.js?v=0.9';
const VERSAO = '0.9', $ = id => document.getElementById(id);
const espera = ms => new Promise(r => setTimeout(r, ms));
// ?em=-19.9191,-43.9386 simula uma posição, para testar o app sem estar no lugar
const EM = (new URLSearchParams(location.search).get('em') || '').split(',').map(Number), SIMULADO = EM.length === 2 && EM.every(Number.isFinite);
const ler = (k, p) => { try { return JSON.parse(localStorage.getItem('bussola.' + k)) ?? p; } catch { return p; } };
const gravar = (k, v) => { try { localStorage.setItem('bussola.' + k, JSON.stringify(v)); } catch {} };

let pos = null, precisao = 0, decl = 0, rumoMag = null, rumoGps = null, tela = 0;
let base = SIMULADO ? null : ler('base', null);              // {lat,lon,raio,quando,bares}
let marcas = ler('marcas', {});            // id -> {sinuca:bool, oculto:bool}
let meus = ler('meus', []);                // bares cadastrados aqui
let geral = ler('geral7', { votos: {}, bares: [] }); // o que todo mundo marcou (cópia para uso sem internet)
let fila = ler('fila', null);              // envios que ainda não chegaram: {votos:{bar:bool}, bares:[]}
if (!fila) { fila = { votos: {}, bares: [] }; for (const k in marcas) if (/^[nwr]\d/.test(k) && typeof marcas[k].sinuca === 'boolean') fila.votos[k] = marcas[k].sinuca; gravar('fila', fila); }
const aparelho = ler('aparelho', null) || C.novoId(); gravar('aparelho', aparelho);
let area = null, abertos = [], juntos = null, chaveUsada = [], geralUsado = null; // base pronta de BH e região
let filtro = ler('filtro', 'todos'), alvoId = null, visiveis = [], buscando = false, falhou = 0, chegou = null;

/* ---------- desenho da mesa ---------- */
const CORES = ['#f4b400', '#1553b5', '#d3231f', '#5b2a86', '#ee6c14', '#0e7f3f', '#7d1c20', '#151515'];
function bola(n, r) {
  const cor = CORES[(n - 1) % 8], lista = n > 8;
  return `<circle r="${r}" fill="${lista ? '#fbf7ea' : cor}"/>` +
    (lista ? `<path d="M${-r * .8} ${-r * .6}H${r * .8}A${r} ${r} 0 0 1 ${r * .8} ${r * .6}H${-r * .8}A${r} ${r} 0 0 1 ${-r * .8} ${-r * .6}Z" fill="${cor}"/>` : '') +
    `<circle r="${r * .54}" fill="#fbf7ea"/><text font-size="${r * .78}" fill="#151515" y="${r * .04}">${n}</text><ellipse cx="${-r * .35}" cy="${-r * .62}" rx="${r * .26}" ry="${r * .14}" fill="#fff" opacity=".6" transform="rotate(-28 ${-r * .35} ${-r * .62})"/>`;
}
{
  let miras = '';
  for (let a = 0; a < 360; a += 15) if (a % 90) miras += `<path transform="rotate(${a})" d="M0-170l3 6-3 6-3-6z" fill="#f0dcae" opacity="${a % 45 ? .55 : 1}"/>`;
  $('mesa').innerHTML = `<defs><radialGradient id="f"><stop offset="0" stop-color="#18936a"/><stop offset="1" stop-color="#0b6b4b"/></radialGradient>
  <linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a3b1c"/><stop offset=".5" stop-color="#4b210f"/><stop offset="1" stop-color="#6b3218"/></linearGradient></defs>
  <circle r="178" fill="url(#m)"/><circle r="150" fill="#053b2a"/><circle r="145" fill="url(#f)"/>
  <g id="taco"><path id="mira" stroke="#fff" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/><path id="seta" d="M0-14L11 6 0 1-11 6z" fill="#ffc928"/>
  <path d="M-2.6 20H2.6L5.6 141H-5.6Z" fill="#e2b873"/><path d="M-4.4 95H4.4L5.6 141H-5.6Z" fill="#35170b"/><path d="M-2.6 20H2.6V27H-2.6Z" fill="#fff"/><path d="M-2.6 17H2.6V21H-2.6Z" fill="#2d6fd0"/></g>
  <g id="rosa">${miras}${[['N', 0], ['L', 90], ['S', 180], ['O', 270]].map(([t, a]) => `<g transform="rotate(${a}) translate(0 -164)"><g class="reto" data-a="${a}"><text font-size="21" fill="${t === 'N' ? '#ffc928' : '#f7ead0'}">${t}</text></g></g>`).join('')}
  <g id="bolas"></g></g>
  <circle r="14" fill="#fffdf4"/><ellipse cx="-5" cy="-7" rx="4" ry="2.4" fill="#fff"/><circle r="14" fill="none" stroke="#0003"/>
  <path d="M0-135l-9-10h18z" fill="#f5f1e3"/>`;
}
let bolas = [];
function desenharBolas() {
  if (!pos) return;
  const v = visiveis.slice(0, 15), max = Math.max(...v.map(b => b.d), 1);
  bolas = v.map((b, i) => {
    const alvo = b.id === alvoId, rr = 42 + 86 * Math.sqrt(b.d / max), a = b.rumo * Math.PI / 180;
    return { b, n: i + 1, alvo, r: alvo ? 17 : 12, x: Math.sin(a) * rr, y: -Math.cos(a) * rr, raio: rr };
  });
  for (let k = 0; k < 40; k++) for (const p of bolas) { // afasta bolas sobrepostas; a do alvo não sai do lugar
    for (const q of bolas) if (p !== q && !p.alvo) {
      let dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); const f = p.r + q.r + 1 - d;
      if (f > 0) { if (d < .1) { dx = 1; d = 1; } p.x += dx / d * f * .5; p.y += dy / d * f * .5; }
    }
    if (!p.alvo) { const h = Math.hypot(p.x, p.y) || 1, c = Math.min(131, Math.max(30, h)) / h; p.x *= c; p.y *= c; }
  }
  $('bolas').innerHTML = [...bolas].sort((p, q) => p.alvo - q.alvo).map(p => `<g class="bola" data-id="${p.b.id}" transform="translate(${p.x} ${p.y})"><g class="reto">${p.alvo ? `<circle r="${p.r + 3}" fill="#ffc928"/>` : ''}${bola(p.n, p.r)}</g></g>`).join('');
  const t = bolas.find(p => p.alvo);
  if (t) { $('mira').setAttribute('d', `M0-20V${-(t.raio - 24)}`); $('mira').style.display = t.raio > 60 ? '' : 'none'; $('seta').setAttribute('transform', `translate(0 ${t.raio < 112 ? -(t.raio + 34) : -(t.raio - 32)})`); }
}

/* ---------- bússola ---------- */
let sx = 0, sy = 1, mostrado = 0, ultimoGiro = '';
const rumoAtual = () => rumoMag != null ? L.norm(rumoMag + decl + tela) : rumoGps;
function quadro() {
  const r = rumoAtual(), a = (r ?? 0) * Math.PI / 180;
  sx += (Math.sin(a) - sx) * .16; sy += (Math.cos(a) - sy) * .16;
  mostrado = L.norm(Math.atan2(sx, sy) * 180 / Math.PI);
  $('rosa').setAttribute('transform', `rotate(${-mostrado})`);
  document.querySelectorAll('#rosa .reto').forEach(e => e.setAttribute('transform', `rotate(${mostrado - (e.dataset.a || 0)})`));
  const t = visiveis.find(b => b.id === alvoId);
  $('taco').style.display = t ? '' : 'none';
  if (t) {
    $('taco').setAttribute('transform', `rotate(${t.rumo - mostrado})`);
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
  const ver = () => { const s = rumoMag == null; $('sensor').hidden = false;
    $('sensor').textContent = s ? 'Não recebi a bússola deste aparelho. Andando, o app usa a direção do GPS.' : 'Direção estranha? Gire o celular fazendo um 8 no ar, longe de metal e ímãs.'; };
  setTimeout(ver, 3000); setTimeout(ver, 9000);
}

/* ---------- bares ---------- */
function atualizar() {
  if (!pos) return;
  const chave = [base?.quando, base?.bares.length, abertos.length, meus.length];
  if (!juntos || geralUsado !== geral || chave.some((c, i) => c !== chaveUsada[i])) { chaveUsada = chave; geralUsado = geral; juntos = montar(); const d = juntos.find(b => b.ids?.includes(alvoId)); if (d) alvoId = d.id; }
  const todosBares = juntos.map(b => { const m = minhaMarca(b), votos = C.contarBar(geral.votos, codigos(b));
    return { ...b, minha: m.sinuca, oculto: m.oculto, sinuca: C.temSinuca(b.sinuca, m.sinuca, votos), votos, d: L.distancia(pos, b), rumo: L.rumo(pos, b) }; }).sort((a, b) => a.d - b.d);
  conhecidos = todosBares; const todos = todosBares.filter(b => !b.oculto && b.d <= 15000);
  visiveis = filtro === 'sinuca' ? todos.filter(b => b.sinuca) : todos;
  if (!visiveis.some(b => b.id === alvoId)) alvoId = null;
  const t = visiveis.find(b => b.id === alvoId) || visiveis[0]; alvoId = fixo && t ? t.id : visiveis[0]?.id ?? null;
  const alvo = visiveis.find(b => b.id === alvoId);
  desenharBolas();
  $('alvo').hidden = !alvo; $('lista').hidden = false; if (document.body.classList.contains('capa')) { document.body.classList.remove('capa'); $('inicio').hidden = true; scrollTo(0, 0); }
  $('restaurar').hidden = !Object.values(marcas).some(m => m.oculto);
  if (alvo) {
    const [n, u] = L.textoDistancia(alvo.d); $('dist').firstChild.textContent = n; $('dist').lastChild.textContent = u;
    $('nome').textContent = alvo.nome;
    $('info').textContent = [textoSinuca(alvo), `${L.minutosAPe(alvo.d)} min a pé`, alvo.rua, alvo.horario].filter(Boolean).join(' · ');
    $('rota').href = `https://www.google.com/maps/dir/?api=1&destination=${alvo.lat},${alvo.lon}&travelmode=walking`;
    $('marcaSinuca').setAttribute('aria-pressed', alvo.minha === true); $('marcaNao').setAttribute('aria-pressed', alvo.minha === false);
    if (alvo.d < 25 && chegou !== alvo.id) { chegou = alvo.id; navigator.vibrate?.([120, 80, 120]); }
  }
  $('lista').firstChild.textContent = visiveis.length ? (filtro === 'sinuca' ? 'Com sinuca, do mais perto ao mais longe' : 'Do mais perto ao mais longe') : '';
  const ol = $('lista').querySelector('ol'); ol.replaceChildren(...visiveis.slice(0, 15).map((b, i) => {
    const li = document.createElement('li'), bt = document.createElement('button'); bt.dataset.id = b.id; bt.setAttribute('aria-current', b.id === alvoId);
    bt.innerHTML = `<svg viewBox="-20 -20 40 40" aria-hidden="true"><g font-family="Archivo" font-weight="800" text-anchor="middle" dominant-baseline="central">${bola(i + 1, 19)}</g></svg><span><b></b><small></small></span><span class="km"></span>`;
    bt.querySelector('b').textContent = b.nome; bt.querySelector('small').textContent = [textoSinuca(b), b.rua].filter(Boolean).join(' · ');
    bt.querySelector('.km').textContent = L.textoDistancia(b.d).join(' '); li.append(bt); return li;
  }));
  avisos(alvo);
}
const textoSinuca = b => b.sinuca && (b.provavel && !b.votos?.sim && !b.minha ? 'Deve ter sinuca' : 'Tem sinuca') + (b.votos?.sim ? ` (${b.votos.sim} ${b.votos.sim > 1 ? 'confirmaram' : 'confirmou'})` : '');
function montar() {
  const cadastrados = [...geral.bares.filter(g => !meus.some(m => m.id === g.id)), ...meus];
  return somarBase([...juntarConhecidos(base?.bares || [], cadastrados), ...cadastrados], abertos);
}
const codigos = b => [b.id, ...(b.ids || [])];
const minhaMarca = b => { const m = {}; for (const id of codigos(b).reverse()) Object.assign(m, marcas[id]); return m; };
const coberto = () => !!(area && pos && pos.lat > area[0] && pos.lat < area[2] && pos.lon > area[1] && pos.lon < area[3]);
let conhecidos = [], fixo = false; // true quando a pessoa escolheu um bar; senão segue sempre o mais próximo
function avisos(alvo) {
  let txt = '', bt = '', acao;
  if (alvo && !base && !coberto() && filtro === 'todos') { // só os bares já conhecidos: o mais perto pode não ser este
    txt = buscando ? 'Procurando mais bares em volta…' : 'O serviço de mapa não respondeu. Estes são só os bares já conhecidos; pode haver outro mais perto.';
    if (!buscando) { bt = 'Tentar de novo'; acao = () => buscar(true); }
  } else if (!alvo && buscando) txt = 'Procurando bares em volta…';
  else if (!alvo && falhou) { txt = navigator.onLine ? 'O serviço de mapa não respondeu.' : 'Sem internet para buscar os bares.'; bt = 'Tentar de novo'; acao = () => buscar(true); }
  else if (!alvo && filtro === 'sinuca') { txt = 'Ninguém marcou um bar com sinuca por aqui ainda. Se você conhece um, escolha em “Qualquer bar” e toque em “Tem sinuca”: ele passa a aparecer para todo mundo.'; bt = 'Ver qualquer bar'; acao = () => trocar('todos'); }
  else if (!alvo) { txt = 'Nenhum bar no mapa em 15 km.'; bt = 'Buscar de novo'; acao = () => buscar(true); }
  $('aviso').hidden = !txt; $('avisoTxt').textContent = txt; $('avisoBtn').hidden = !bt; $('avisoBtn').textContent = bt; $('avisoBtn').onclick = acao;
  $('avisoMaps').hidden = !bt || !pos; if (pos) $('avisoMaps').href = `https://www.google.com/maps/search/${encodeURIComponent(filtro === 'sinuca' ? 'bar com sinuca' : 'bar')}/@${pos.lat.toFixed(4)},${pos.lon.toFixed(4)},14z`;
}
let ultimoPedido = 0;
async function pedir(url) { // o serviço aceita no máximo 1 pedido por segundo
  for (let t = 0; ; t++) {
    await espera(Math.max(0, ultimoPedido + 1100 - Date.now())); ultimoPedido = Date.now();
    try { const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error('mapa ' + r.status); return await r.json(); }
    catch (e) { if (t) throw e; }
  }
}
async function buscar(forcar) {
  if (buscando || !pos) return;
  const velho = !base || Date.now() - base.quando > 864e5 || L.distancia(pos, base) > Math.min(base.raio / 3, 1500);
  if (!forcar && (!velho || Date.now() - falhou < 60000)) return;
  buscando = true; atualizar(); const p = { ...pos }, achados = new Map(); let guardado = false;
  const juntar = (l, raio) => { for (const b of L.lerBares(L.deNominatim(l))) achados.set(b.id, b); base = { ...p, raio, quando: Date.now(), bares: [...achados.values()] }; guardado = true; falhou = 0; atualizar(); };
  try {
    for (const raio of [700, 2000, 5000, 15000]) {
      const vistos = [];
      for (let pag = 0; pag < 3; pag++) { const l = await pedir(L.urlBusca(p, 'bar', raio, vistos)); juntar(l, raio); vistos.push(...l.map(x => x.place_id)); if (l.length < 40) break; }
      if (achados.size >= 15 || (coberto() && raio >= 2000)) break;
    }
    if (!coberto()) for (const termo of ['sinuca', 'snooker', 'bilhar', 'bilhares']) juntar(await pedir(L.urlBusca(p, termo, RAIO_SINUCA)), base.raio);
  } catch { if (!guardado) falhou = Date.now(); }
  if (guardado && !SIMULADO) gravar('base', base);
  buscando = false; atualizar();
}
let vigia = 0;
function comecar() {
  $('comecar').disabled = true; $('comecar').firstChild.textContent = 'Procurando…'; $('problema').textContent = ''; ligarSensor();
  if (SIMULADO) { pos = { lat: EM[0], lon: EM[1] }; decl = declinacao(...EM); $('simulado').hidden = false; atualizar(); buscar(); return; }
  if (!navigator.geolocation) return erroGps({ code: 2 });
  navigator.geolocation.clearWatch(vigia); vigia = navigator.geolocation.watchPosition(g => {
    pos = { lat: g.coords.latitude, lon: g.coords.longitude }; precisao = g.coords.accuracy; decl = declinacao(pos.lat, pos.lon);
    if (g.coords.heading != null && g.coords.speed > .7) rumoGps = g.coords.heading;
    atualizar(); buscar();
  }, erroGps, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
}
function erroGps(e) {
  if (pos) return;
  $('comecar').disabled = false; $('comecar').firstChild.textContent = 'Tente de novo';
  $('problema').textContent = e.code === 1 ? 'A localização está bloqueada. Libere em Configurações do site, no cadeado ao lado do endereço, e tente de novo.' : 'Não consegui sua localização. Confira se o GPS está ligado.';
}
function trocar(f) { filtro = f; fixo = false; gravar('filtro', f); $('fTodos').setAttribute('aria-pressed', f === 'todos'); $('fSinuca').setAttribute('aria-pressed', f === 'sinuca'); atualizar(); }
function escolher(id) { alvoId = id; fixo = true; atualizar(); }
let sincronizando = false, repetir = false;
async function sincronizar() {
  if (sincronizando) { repetir = true; return; }
  sincronizando = true; let estado = '';
  try {
    for (const b of [...fila.bares]) { await C.enviarBar(b); fila.bares = fila.bares.filter(x => x.id !== b.id); gravar('fila', fila); }
    for (const [bar, v] of Object.entries(fila.votos)) { await C.enviarVoto(bar, aparelho, v); if (fila.votos[bar] === v) delete fila.votos[bar]; gravar('fila', fila); }
    geral = await C.baixar(); gravar('geral7', geral);
  } catch (e) { estado = e.status === 401 || e.status === 403 ? 'As marcações compartilhadas estão desligadas: o banco recusou o acesso.' : 'Sem contato com as marcações compartilhadas agora.'; }
  const n = Object.keys(fila.votos).length + fila.bares.length;
  if (estado && n) estado += ' O que você marcou será enviado depois.';
  $('nuvem').textContent = estado || 'Marcações de sinuca em dia com as de todo mundo.';
  sincronizando = false; atualizar(); if (repetir) { repetir = false; sincronizar(); }
}
function marcar(m) {
  const alvo = conhecidos.find(b => b.id === alvoId), ids = alvo ? codigos(alvo) : [alvoId];
  if (typeof m.sinuca === 'boolean') { for (const id of ids) fila.votos[id] = m.sinuca; gravar('fila', fila); sincronizar(); }  for (const id of ids) marcas[id] = { ...marcas[id], ...m }; gravar('marcas', marcas); fixo = !m.oculto; atualizar(); }

$('fTodos').onclick = () => trocar('todos'); $('fSinuca').onclick = () => trocar('sinuca'); $('comecar').onclick = comecar;
$('mesa').onclick = e => { const g = e.target.closest('.bola'); if (g) escolher(g.dataset.id); };
$('lista').querySelector('ol').onclick = e => { const b = e.target.closest('button'); if (b) { escolher(b.dataset.id); scrollTo({ top: 0, behavior: 'smooth' }); } };
$('outro').onclick = () => { const v = visiveis.slice(0, 15), i = v.findIndex(b => b.id === alvoId); if (v.length) { alvoId = v[(i + 1) % v.length].id; fixo = alvoId !== v[0].id; atualizar(); } };
$('marcaSinuca').onclick = () => marcar({ sinuca: true }); $('marcaNao').onclick = () => marcar({ sinuca: false });
$('esconder').onclick = () => marcar({ oculto: true });
$('restaurar').onclick = () => { for (const k in marcas) delete marcas[k].oculto; gravar('marcas', marcas); atualizar(); };
$('novo').onclick = () => { $('dNome').value = ''; $('dSin').checked = filtro === 'sinuca'; $('dPrec').textContent = `Precisão do GPS agora: ${Math.round(precisao)} m.`; $('dlg').returnValue = ''; $('dlg').showModal(); };
function cadastrar({ nome, lat, lon, sinuca }) {
  const b = { id: 'm' + C.novoId(8), nome, lat, lon, sinuca, rua: '', horario: '' };
  meus.push(b); gravar('meus', meus);
  if (sinuca) { marcas[b.id] = { sinuca: true }; gravar('marcas', marcas); fila.bares.push(b); fila.votos[b.id] = true; gravar('fila', fila); sincronizar(); }
  atualizar(); return b;
}
$('dlg').onclose = () => { const nome = $('dNome').value.trim(); if ($('dlg').returnValue === 'ok' && nome) cadastrar({ nome, ...pos, sinuca: $('dSin').checked }); };
let relogio;
function recado(t) { $('recado').textContent = t; $('recado').hidden = false; clearTimeout(relogio); relogio = setTimeout(() => { $('recado').hidden = true; }, 6000); }
const mostrar = (b, t) => { if (filtro === 'sinuca' && !b.sinuca) trocar('todos'); escolher(b.id); scrollTo({ top: 0 }); recado(t + (L.distancia(pos, b) > 15000 ? ' Ele aparece quando você estiver a menos de 15 km.' : '')); };
$('novoMapa').onclick = async () => {
  const M = await import('./mapa.js?v=0.9').catch(() => null); if (!M) return recado('Não consegui abrir o mapa. Confira a internet.');
  M.abrir({ pos: { ...pos }, sinuca: filtro === 'sinuca', pedir, bares: () => conhecidos,
    salvar: d => { const b = cadastrar(d); mostrar(b, `“${b.nome}” cadastrado.`); },
    jaExiste: (b, sinuca) => { for (const id of codigos(b)) delete marcas[id]?.oculto; escolher(b.id); if (sinuca) { alvoId = b.id; marcar({ sinuca: true }); } mostrar({ ...b, sinuca: b.sinuca || sinuca }, sinuca ? `Sinuca marcada em “${b.nome}”.` : `“${b.nome}” já estava na lista.`); } });
};
addEventListener('online', sincronizar); setInterval(() => { if (!document.hidden) sincronizar(); }, 120000); sincronizar();
document.addEventListener('visibilitychange', async () => { if (!document.hidden) sincronizar(); if (!document.hidden && pos) try { await navigator.wakeLock?.request('screen'); } catch {} });

// Lista pronta: vem junto com o app e funciona sem internet
fetch('bares-bh.json?v=0.9').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
  area = j.area; abertos = j.bares.map(([id, nome, lat, lon, rua, s]) => ({ id, nome, lat, lon, rua, sinuca: !!s, provavel: !!s, horario: '' })); atualizar();
}).catch(() => {}); // sem ela, vale a busca ao vivo
$('versao').textContent = 'Versão ' + VERSAO; trocar(filtro); quadro();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
