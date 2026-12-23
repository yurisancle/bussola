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
console.log('ok');
