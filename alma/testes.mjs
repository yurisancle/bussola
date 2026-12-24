import assert from 'node:assert/strict';
import { BARES, TIPOS } from './bares.js'; import * as L from './logica.js';
assert.equal(BARES.length, 50); assert.equal(new Set(BARES.map(b => b.id)).size, 50); assert.equal(new Set(BARES.map(b => b.lat + ',' + b.lon)).size, 50);
for (const b of BARES) { assert.ok(b.lat < -19.78 && b.lat > -20.06 && b.lon < -43.85 && b.lon > -44.07, b.nome); assert.ok(TIPOS[b.tipo], b.nome); assert.ok(b.rua && b.bairro); }
const P = Object.fromEntries(BARES.map(b => [b.id, b])); assert.ok(L.distancia(P.cacapa, { lat: -19.93978, lon: -43.9176 }) < 30);
console.log('ok');
