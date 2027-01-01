import "./i18n-simulado.mjs";
// Los ejemplos numéricos del manual, como pruebas. Entre paréntesis, la página.
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../module/reglas.mjs";
import { HERENCIAS } from "../module/herencias.mjs";
import { TRASFONDOS } from "../module/trasfondos.mjs";
import { RETOS } from "../tools/retos.mjs";
const t = (dados, dificultad, x = {}) => ({ dados: dados.map(n => ({ n })), dificultad, ...x }), r = (...a) => { const { exitos, complicaciones } = R.resolver(t(...a)); return [exitos, complicaciones]; };

test("una prueba: superar, igualar o fallar", () => {
  assert.deepEqual(r([2, 5], 5), [1, 1]); // (103)
  assert.deepEqual(r([1, 3, 6], 6), [1, 1]); // (108)
  assert.deepEqual(r([1, 7], 7), [1, 1]); // (125)
  assert.deepEqual(r([8, 8], 5), [1, 0]); assert.deepEqual(r([1, 3], 5), [0, 1]);
});
test("el don de la experiencia", () => {
  assert.deepEqual(r([3, 6, 7], 5, { max: 2 }), [2, 0]); // (197)
  assert.deepEqual(r([1, 5, 7], 5, { max: 2 }), [1, 0]); assert.deepEqual(r([1, 5, 7], 5, { max: 2, iguales: 1 }), [2, 1]);
  assert.equal(R.resolver(t([1, 5, 7], 5, { max: 2 })).masIguales, 1);
  assert.deepEqual(r([5, 6, 7], 4, { max: 3 }), [3, 0]); assert.deepEqual(r([2, 5, 7], 4, { max: 3 }), [2, 0]); assert.deepEqual(r([1, 2, 3], 4, { max: 3 }), [0, 1]); // (205)
});
test("modificadores a cada dado", () => assert.deepEqual([2, 4, 10].map(n => R.valorDe({ mod: 1 }, { n })), [3, 5, 11])); // (114)
test("prueba oscura: el d12 añade su complicación", () => {
  assert.deepEqual(r([1, 6], 6, { oscuro: { n: 7, umbral: 3 } }), [1, 2]); // (123)
  assert.deepEqual(r([1, 2], 6, { oscuro: { n: 10, umbral: R.umbralDeMarcas(1), cuenta: true } }), [1, 1]); // (129)
  assert.deepEqual([1, 2, 3].map(R.umbralDeMarcas), [9, 6, 3]);
});
test("aura de infortunio: igualar no da éxito (237)", () => assert.deepEqual(r([5], 5, { infortunio: true }), [0, 1]));
test("ventaja y desventaja (115 y 118)", () => {
  assert.deepEqual(R.repetibles(t([1, 5], 6)).map(x => x.v), [1, 5]);
  assert.equal(R.obligado(t([3, 6, 7], 6)), 2); assert.equal(R.obligado(t([3, 8], 5)), 1); assert.equal(R.obligado(t([1, 2], 5)), -1);
  assert.equal(R.sentido(1, 1), 0); assert.equal(R.sentido(2, 1), 1);
});
test("lazo: cambia un dado menor, nunca el oscuro (134)", () => { assert.equal(R.dadoParaLazo(t([4], 4), 9), 0); assert.equal(R.dadoParaLazo(t([9, 9], 5), 9), -1); assert.equal(R.dadoParaLazo(t([5, 2], 5), 7), 1); });
test("reacciones: igualar basta (121)", () => { assert.equal(R.resiste(t([4], 6)), false); assert.equal(R.resiste(t([6], 6)), true); });
test("impulso (132)", () => { assert.equal(R.dificultadImpulso(2, 2), 4); assert.equal(R.resiste(t([3], 4)), false); });
test("dados de enfoque", () => { assert.equal(R.tamano(10, 1), 10); assert.equal(R.tamano(6, 2), 10); assert.deepEqual(R.enfoquesDe(["fuerza", "influencia"], ["fuerza", "influencia"]), { fuerza: 10, voluntad: 6, influencia: 10, razon: 6, precision: 6, subterfugio: 6 }); });
test("dado oscuro de un reto: el tramo más alto", () => { const o = RETOS.find(x => x.nombre === "Retornado").oscuro; assert.equal(R.efectoOscuro(o, 5), null); assert.equal(R.efectoOscuro(o, 7).min, 6); assert.equal(R.efectoOscuro(o, 12).min, 11); });
test("detonantes que cambian la dificultad", () => {
  const reto = (n, activos) => { const x = structuredClone(RETOS.find(q => q.nombre === n)); x.detonantes.forEach(d => { d.activado = activos.includes(d.casilla); }); return x; };
  assert.equal(R.modReto(reto("Sangreantigua", [9]), "fuerza"), 2); assert.equal(R.modReto(reto("Hambruna", [1, 2]), "fuerza"), 2); assert.equal(R.modReto(reto("Hambruna", [1, 2]), "voluntad"), 3);
  assert.equal(R.modReto(reto("Arpía", [3]), "precision"), 0); assert.equal(R.modReto(reto("Arpía", [3]), "precision", ["Pruebas basadas en la vista"]), 1); assert.equal(R.modReto(reto("Trol", [4]), "fuerza"), 3);
});
test("contenido completo", () => {
  assert.equal(Object.keys(TRASFONDOS).length, 7); assert.equal(Object.keys(HERENCIAS).length, 7); assert.equal(RETOS.length, 24);
  for (const x of Object.values(TRASFONDOS)) { assert.equal(x.aptitudes.length, 4); assert.equal(x.personalidad.length, 7); assert.equal(x.entrenamiento.length, 7); }
  for (const x of Object.values(HERENCIAS)) { assert.equal(x.dones.length, 9); assert.equal(x.marcas.length, 5); assert.equal(x.personalidad.length, 7); assert.equal(x.entrenamiento.length, 7); }
  for (const x of RETOS) for (const d of x.detonantes) assert.ok(d.casilla <= x.exitos, x.nombre);
});
