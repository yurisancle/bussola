import assert from 'node:assert/strict';
import * as L from './logica.js';
import { declinacao } from './declinacao.js';
const perto = (a, b, t = .5) => assert.ok(Math.abs(L.diferenca(a, b)) <= t, `${a} != ${b}`);
const o = { lat: -19.92, lon: -43.94 };
perto(L.rumo(o, { lat: -19.91, lon: -43.94 }), 0); perto(L.rumo(o, { lat: -19.92, lon: -43.93 }), 90);
perto(L.rumo(o, { lat: -19.93, lon: -43.94 }), 180); perto(L.rumo(o, { lat: -19.92, lon: -43.95 }), 270);
assert.ok(Math.abs(L.distancia(o, { lat: -19.91, lon: -43.94 }) - 1112) < 2);
// deitado, inclinado a 45°, em pé e passando da vertical: mesma direção
for (const h of [0, 90, 200, 330]) for (const b of [0, 45, 80, 90, 100]) perto(L.rumoDoAparelho(360 - h, b, 0), h);
assert.equal(L.diferenca(10, 350), 20); assert.equal(L.diferenca(350, 10), -20);
assert.deepEqual(L.textoDistancia(1340), ['1,3', 'km']); assert.deepEqual(L.textoDistancia(47.4), ['47', 'm']);
assert.ok(declinacao(-19.92, -43.94) < -20 && declinacao(-19.92, -43.94) > -26);
const n = (id, tags) => ({ type: 'node', id, lat: 1, lon: 1, tags });
const r = L.lerBares({ elements: [n(1, { amenity: 'bar', name: 'A' }), n(1, { amenity: 'bar', name: 'A' }), n(2, { amenity: 'pub', sport: 'darts;billiards' }),
  n(3, { amenity: 'restaurant', name: 'Barroco' }), n(4, { amenity: 'restaurant', name: 'Bar do Zé' }), n(5, { leisure: 'hackerspace', name: 'Sinuca X' }), n(6, { shop: 'sports', sport: 'billiards' }), n(7, { amenity: 'bar', billiards: 'no' })] });
assert.deepEqual(r.map(b => [b.id, b.sinuca]), [['n1', false], ['n2', true], ['n4', false], ['n5', true], ['n7', false]]);
assert.equal(L.horario('Mo-Fr 17:00-24:00; Su off'), 'seg-sex 17:00-24:00; dom fechado');
const C = await import('./compartilhado.js');
assert.deepEqual(C.contar({ n1: { a: true, b: true, c: false }, 'x"><': { a: true }, n2: { a: 'x' } }), { n1: { sim: 2, nao: 1 } });
assert.equal(C.temSinuca(false, undefined, { sim: 2, nao: 1 }), true); assert.equal(C.temSinuca(true, undefined, { sim: 0, nao: 1 }), false);
assert.equal(C.temSinuca(true, undefined, { sim: 1, nao: 1 }), true); assert.equal(C.temSinuca(true, false, { sim: 5, nao: 0 }), false);
assert.equal(C.lerCadastrados({ mab: { nome: 'A', lat: 1, lon: 2 }, 'm"': { nome: 'A', lat: 1, lon: 2 }, mc: { nome: 'A' } }).length, 1);
const praca = { lat: -19.9191, lon: -43.9386 }; // Praça Sete; resposta real do serviço em 22/12/2026
const real = L.lerBares(L.deNominatim([
  { osm_type: 'node', osm_id: 1000464459, lat: '-19.9203057', lon: '-43.9383414', category: 'amenity', type: 'pub', name: 'Top Bar', address: { road: 'Rua dos Carijós' }, extratags: null },
  { osm_type: 'node', osm_id: 9364436878, lat: '-19.9189831', lon: '-43.9359599', category: 'amenity', type: 'bar', name: 'Black Beer', address: { road: 'Rua dos Carijós', house_number: '478' }, extratags: { opening_hours: 'open' } }]));
assert.deepEqual(real.map(b => [b.id, Math.round(L.distancia(praca, b)), b.rua, b.horario]), [['n1000464459', 137, 'Rua dos Carijós', ''], ['n9364436878', 276, 'Rua dos Carijós, 478', '']]);
assert.match(L.urlBusca(praca, 'bar', 700, [1, 2]), /viewbox=-43\.945\d+%2C-19\.912\d+%2C-43\.931\d+%2C-19\.925\d+&exclude_place_ids=1%2C2$/);
const { juntarConhecidos, SINUCAS, mesmoLugar } = await import('./sinucas.js');
const n0 = SINUCAS.length; assert.equal(new Set(SINUCAS.map(s => s.id)).size, n0); assert.ok(SINUCAS.every(s => /^[nwrm][0-9a-z]{1,30}$/.test(s.id)));
const salibas = { id: 'n5', nome: 'Salibas', lat: -19.9181, lon: -43.9262, rua: '', sinuca: false };
const j = juntarConhecidos([{ id: 'n4699625412', nome: 'Beerstock', lat: -19.9739, lon: -43.9777, sinuca: false, horario: 'x' }, { id: 'n9', nome: 'Z', lat: 0, lon: 0, sinuca: false }]);
assert.equal(j.length, n0 + 1); assert.equal(j[0].sinuca, true); assert.equal(j[0].horario, 'x'); assert.equal(j[1].sinuca, false);
const treze = juntarConhecidos([{ id: 'n7', nome: 'Bar Treze', lat: -19.92306, lon: -43.94143, sinuca: false, rua: 'R', horario: '' }]);
assert.equal(treze.length, n0); assert.equal(treze.find(b => b.id === 'n7').sinuca, true);
assert.equal(juntarConhecidos([], [{ nome: 'Ponto Chique Bilhares', lat: -19.905, lon: -43.9644 }]).some(b => b.id === 'mpontochic'), false);
assert.equal(mesmoLugar({ nome: 'Bar A Sinuca', lat: 1, lon: 1 }, { nome: 'Bar B Sinuca', lat: 1, lon: 1 }), false);
const { somarBase } = await import('./sinucas.js'); const { readFileSync } = await import('node:fs');
const V = { n1: { a: true, b: true }, mox: { b: false, c: true } };
assert.deepEqual(C.contarBar(V, ['n1', 'mox']), { sim: 3, nao: 0 }); assert.equal(C.contarBar(V, ['zz']), undefined); // aparelho b conta uma vez, vale o código principal
assert.deepEqual(C.limpar({ n1: { a: true, x: 'y' }, 'x"': { a: true } }), { n1: { a: true } });
const s1 = somarBase([{ id: 'n1', nome: 'Top Bar', lat: 1, lon: 1, sinuca: false, rua: '' }], [{ id: 'mox', nome: 'Top Bar BH', lat: 1.0003, lon: 1, sinuca: true, rua: 'R' }, { id: 'moy', nome: 'Outro', lat: 1, lon: 1, sinuca: false, rua: '' }]);
assert.deepEqual(s1.map(b => [b.id, b.sinuca, b.ids]), [['n1', true, ['mox']], ['moy', false, undefined]]);
const bh = JSON.parse(readFileSync('bares-bh.json')); assert.ok(bh.bares.length > 3000);
assert.ok(bh.bares.every(([id, n, la, lo]) => /^[nwrm][0-9a-z]{1,30}$/.test(id) && n && la > bh.area[0] && la < bh.area[2] && lo > bh.area[1] && lo < bh.area[3]));
for (const n of ['Bendita Empada', 'Tentação Lanches', 'Taikô Sushi Bar', 'Soshi | Sushi - Bar', 'Zé Pastel de Angu']) assert.ok(L.soComida(n), n);
for (const n of ['Bar e Lanchonete Praça 7', 'Marília Pizza Bar', 'Butikim da Kelly', 'Beer burguer', 'Bar_dinossauro_rock_burguer', 'Rota 278 Lanches & Petiscos', 'Top Bar', 'Boteko do Barril Pizza']) assert.ok(!L.soComida(n), n);
assert.equal(L.lerBares({ elements: [n(9, { amenity: 'pub', name: 'Bendita Empada' }), n(10, { amenity: 'bar', name: 'X' })] }).length, 1);
assert.ok(!bh.bares.some(b => L.soComida(b[1]) && !b[5]));
console.log('ok');
