// Partida completa con el código real sobre una imitación de Foundry.
import test from "node:test";
import assert from "node:assert/strict";
import { cargar, director, jugador, pintar, pulsar, sim, ver } from "./simulador.mjs";
import { PACKS, documentos } from "../tools/contenido.mjs";
const B = await cargar(), todo = PACKS.flatMap(documentos);
const de = n => { const { _id, _key, folder, ownership, effects, sort, ...d } = structuredClone(todo.find(x => x.name === n && x.system)); return d; };
const M = (n = -1) => game.messages.contents.at(n), t = m => m.getFlag("vileborn", "t");
const pj = (name, items = [], system = {}) => { const a = new B.VBActor({ name, type: "vilnacido", system: { creado: true, avances: [{}, {}, {}], ...system }, items }); a.dueno = jugador; return a; };
const limpia = () => { game.actors.clear(); game.messages.clear(); sim.dados.length = sim.respuestas.length = sim.avisos.length = 0; game.user = director; jugador.character = null; };
const ajuste = (k, v) => game.settings.set("vileborn", k, v), rapido = { rapido: true };

test("todos los documentos cumplen sus modelos y se pintan", async () => {
  limpia();
  for (const d of todo.filter(x => x.system)) {
    const { _id, _key, folder, ownership, effects, sort, prototypeToken, ...x } = structuredClone(d); x.items = x.items?.map(({ _id: a, _key: b, effects: c, folder: e, sort: f, ownership: g, ...i }) => i);
    const doc = ["vilnacido", "reto", "secundario"].includes(d.type) ? new B.VBActor(x) : new B.VBItem(x), H = { vilnacido: B.HojaVilnacido, reto: B.HojaReto, secundario: B.HojaSecundario }[d.type] ?? B.HojaObjeto, h = new H(doc), p = { vilnacido: "vilnacido", reto: "reto", secundario: "secundario" }[d.type] ?? "objeto";
    for (const ed of [false, true]) { h._edicion = ed; const html = pintar(`templates/${p}.hbs`, await h._prepareContext({})); assert.ok(html.length > 300); assert.doesNotMatch(html, /undefined|\[object|NaN/, d.name); }
  }
});
test("estados repetidos, resistencias, cuarta herida y peligro de muerte", async () => {
  limpia(); const a = pj("Ana");
  await a.sufrir("miedo"); assert.ok(a.system.estados.has("miedo")); await a.sufrir("miedo"); assert.equal(a.system.heridas.value, 1);
  await a.sufrir("herida"); await a.sufrir("herida"); await a.sufrir("herida"); assert.ok(a.system.fuera && a.statuses.has("fuera")); assert.ok(game.messages.some(m => /Peligro de muerte/.test(m._source.content)));
  await a.volver(); assert.equal(a.system.heridas.value, 3); assert.ok(!a.statuses.has("fuera"));
  const b = pj("Blas", [de("Moral flexible")]); sim.dados.push(4); await b.sufrir("verguenza"); assert.equal(b.system.estados.size, 0); sim.dados.push(3); await b.sufrir("verguenza"); assert.equal(b.system.estados.size, 1);
});
test("prueba: estados, dones y complicaciones desde el chat", async () => {
  limpia(); const a = pj("Ana", [de("Cantasangre"), de("Seducción oscura")], { enfoques: { fuerza: 8 } });
  await a.sufrir("agotamiento", { avisa: false }); sim.dados.push(6); await B.prueba(a, "fuerza", rapido);
  assert.equal(t(M()).mod, -1); assert.equal(B.resolver(t(M())).complicaciones, 1);
  await pulsar(B, M(), "pico", 6); assert.equal(a.system.heridas.value, 1); assert.equal(t(game.messages.contents.find(m => t(m))).gastadas, 1);
});
test("explorar la herencia: marca, d12 propio y límite", async () => {
  limpia(); const a = pj("Ana", [de("Cantasangre")]); sim.dados.push(1, 10); await B.prueba(a, "voluntad", { ...rapido, herencia: true });
  assert.equal(a.system.marcas, 1); const r = B.resolver(t(M())); assert.deepEqual([r.exitos, r.complicaciones], [1, 1]);
  await a.update({ "system.marcas": 3 }); assert.equal(await B.prueba(a, "voluntad", { ...rapido, herencia: true }), undefined);
  sim.dados.push(2); await B.tentar(a); await pulsar(B, M(), "resistir"); assert.match(M()._source.content, /Debe ceder/); await pulsar(B, M(), "ceder"); assert.equal(a.system.marcas, 0);
});
test("dones: marca, efecto de escena, riesgo y fin de la escena", async () => {
  limpia(); const a = pj("Ana", [de("Metamorfo"), de("Forma salvaje"), de("Vista de depredador")]);
  sim.dados.push(1); await B.usarDon(a, a.system.dones[0]); assert.ok(a.system.estados.has("ira")); assert.ok(a.system.ignora.has("agotamiento"));
  await a.sufrir("agotamiento", { avisa: false }); sim.dados.push(5); await B.prueba(a, "fuerza", rapido); assert.equal(t(M()).mod, 1);
  await B.usarDon(a, a.system.dones[1]); sim.dados.push(5); await B.prueba(a, "razon", rapido); assert.equal(t(M()).mod, -1);
  await a.finEscena(); assert.equal(a.system.efectos.length, 0); assert.equal(a.system.marcasTotal, 2); await a.ceder(); assert.equal(a.system.marcasTotal, 0);
});
test("piel de roble, posesión, voces engañosas y segunda oportunidad", async () => {
  limpia(); const a = pj("Ana", [de("Piel de roble"), de("Posesión"), de("Voces engañosas"), de("Segunda oportunidad")]), don = n => a.system.dones.find(d => d.name === n);
  await B.usarDon(a, don("Piel de roble")); for (let i = 0; i < 3; i++) await a.sufrir("herida", { avisa: false }); assert.equal(a.system.heridas.value, 1);
  sim.respuestas.push({ k: "razon" }); sim.dados.push(4); await B.usarDon(a, don("Posesión")); assert.equal(a.system.dados.razon, 8);
  await B.usarDon(a, don("Voces engañosas")); assert.ok(a.system.estados.has("agotamiento")); await a.finEscena(); assert.ok(!a.system.estados.has("agotamiento")); assert.equal(a.system.dados.razon, 6);
  await a.fijarHeridas(3); await a.sufrir("herida"); const m = M(-2)._source.content.includes('data-vb="don"') ? M(-2) : game.messages.contents.findLast(x => x._source.content.includes('data-vb="don"')); sim.dados.push(5); await pulsar(B, m, "don"); assert.equal(a.system.heridas.value, 3); assert.ok(!a.system.fuera);
});
test("aptitudes y motivaciones", async () => {
  limpia(); const a = pj("Ana", [de("¡¿Cómo se atreve?!")], { aspiracion: { texto: "x" }, deber: { texto: "y" } });
  await B.usarAptitud(a, a.system.aptitud); assert.ok(a.system.estados.has("ira")); await B.motivarse(a, "deber"); assert.equal(a.system.estados.size, 0); assert.ok(a.system.deber.marcada);
  await a.sufrir("herida"); await a.sufrir("confusion"); await B.motivarse(a, "aspiracion"); assert.equal(a.system.heridas.value, 1); await a.curarEstado("confusion"); await B.motivarse(a, "aspiracion"); assert.equal(a.system.heridas.value, 0);
  const c = pj("Cid", [de("El deber es lo primero")], { deber: { marcada: true } }); await c.sufrir("ira"); await B.motivarse(c, "deber"); assert.ok(c.system.aspiracion.marcada && !c.system.estados.size);
  const q = pj("Quim", [de("Quid pro quo")]); sim.dados.push(3); await B.usarAptitud(q, q.system.aptitud); assert.match(M()._source.content, /debes/); assert.ok(q.system.aptitud.system.usada); await q.finSesion(); assert.ok(!q.system.aptitud.system.usada);
});
test("lazo de un jugador sobre la tirada de otro, por la Oscuridad", async () => {
  limpia(); const a = pj("Ana"), b = pj("Blas"); a.dueno = null; await b.update({ "system.lazos": [{ uuid: a.uuid, nombre: "Ana", valor: 7, usos: 0 }] });
  sim.dados.push(2); await B.prueba(a, "razon", rapido); const m = M(); game.user = jugador; jugador.character = b;
  await pulsar(B, m, "lazo"); assert.equal(b.system.lazos[0].usos, 1); assert.equal(B.resolver(t(m)).exitos, 1); assert.equal(ver(B, m).querySelector('[data-vb="lazo"]'), null);
  await b.update({ "system.lazos": [{ uuid: a.uuid, nombre: "Ana", valor: 7, usos: 0 }] }); await b.toggleStatusEffect("ira", { active: true }); assert.equal(b.lazoCon(a.uuid), null);
});
test("reto: progreso, detonantes, dado oscuro y reacciones", async () => {
  limpia(); const a = pj("Ana"), b = pj("Blas"), r = new B.VBActor(de("Retornado")); await ajuste("retoActivo", r.uuid);
  sim.dados.push(6, 12); await B.prueba(a, "subterfugio", rapido); const m = M(); assert.equal(t(m).dificultad, 5); assert.match(m._source.content, /Retornado, 11\+/);
  await pulsar(B, m, "avanzar"); assert.equal(r.system.progreso.value, 1);
  await pulsar(B, m, "efecto"); assert.equal(a.system.heridas.value, 1); assert.equal(b.system.heridas.value, 1);
  const pide = M(); game.user = jugador; jugador.character = b; sim.dados.push(2); await pulsar(B, pide, "reaccionar"); await pulsar(B, M(), "sufrir"); assert.ok(b.system.estados.has("miedo"));
  game.user = director; await B.marcarReto(r, 5); assert.equal(r.system.progreso.value, 6); assert.ok(a.system.estados.has("agotamiento") && b.system.estados.has("agotamiento"));
  await B.marcarReto(r, -4); assert.ok(r.system.detonantes.every(d => !d.activado)); await ajuste("retoActivo", "");
});
test("bestial: lo hecho con armas normales se regenera al pasar el turno", async () => {
  limpia(); pj("Ana"); const r = new B.VBActor(de("Depredador")); await ajuste("retoActivo", r.uuid); await B.iniciar(); await B.marcarReto(r, 1); await B.marcarReto(r, 1, { mundano: true }); await B.siguiente(); assert.equal(r.system.progreso.value, 1); await B.terminar(); await ajuste("retoActivo", "");
});
test("turnos: actuar y renunciar", async () => {
  limpia(); const a = pj("Ana"), b = pj("Blas"); await B.iniciar(); sim.dados.push(6); await B.prueba(a, "razon", rapido); assert.deepEqual(B.turno().hechos, [a.id]); await B.actuar(b, true); assert.ok(B.turno().activo);
  await B.siguiente(); await B.actuar(a, true); await B.actuar(b, true); assert.ok(!B.turno().activo);
});
test("ensueño: bebido en turnos espera al final de la escena; adicción según el acto", async () => {
  limpia(); const a = pj("Ana", [], { ensueno: 2, marcas: 2 }); await a.fijarHeridas(2); await B.iniciar(); await ajuste("acto", 2);
  sim.respuestas.push({ m: "ingerido", a: a.uuid }); sim.dados.push(2); await B.usarEnsueno(a); assert.equal(a.system.adiccion, 1); assert.equal(a.system.heridas.value, 2);
  await a.finEscena(); assert.equal(a.system.heridas.value, 0); assert.equal(a.system.marcas, 0); await B.terminar();
  sim.respuestas.push({ enfoque: "razon", dificultad: "4" }); sim.dados.push(6); await B.fabricarEnsueno(a); await pulsar(B, M(), "destilar"); assert.equal(a.system.ensueno, 2); await ajuste("acto", 1);
});
test("ayuda, ventaja, desventaja y choque", async () => {
  limpia(); const a = pj("Celene"), b = pj("Lucien");
  sim.respuestas.push({ enfoque: "fuerza", dificultad: "6", personalidad: "x", ayuda: b.uuid }); sim.dados.push(1, 5); await B.prueba(a, "fuerza"); const m = M(); sim.dados.push(6); await pulsar(B, m, "repetir"); assert.deepEqual([B.resolver(t(m)).exitos, B.resolver(t(m)).complicaciones], [1, 1]);
  await pulsar(B, m, "pico", 9 + 1); assert.ok(b.system.estados.has("agotamiento")); assert.equal(t(m).gastadas, 0);
  sim.respuestas.push({ enfoque: "fuerza", dificultad: "5", duelo: "choque", extra: "-1" }); sim.dados.push(6, 2); await B.prueba(a, "fuerza"); const c = M(); assert.equal(B.resolver(t(c)).mejor, 2);
  game.user = jugador; jugador.character = b; sim.respuestas.push({ enfoque: "subterfugio", dificultad: "5" }); sim.dados.push(5); await pulsar(B, c, "responder"); const f = M(); assert.match(f._source.content, /Lucien se impone: 5 contra 2/); await pulsar(B, f, "infligir", 6); assert.equal(a.system.heridas.value, 1);
});
test("distracción oscura", async () => {
  limpia(); const a = pj("Ana", [de("Distracción oscura")]), r = new B.VBActor(de("Poltergeist")); await ajuste("retoActivo", r.uuid); sim.dados.push(6, 9); await B.prueba(a, "fuerza", rapido); const m = M(); sim.dados.push(11); await pulsar(B, m, "repetirOscuro"); assert.equal(t(m).oscuro.n, 11); assert.equal(a.system.heridas.value, 1); assert.ok(a.system.dones[0].system.marcado); await ajuste("retoActivo", "");
});
test("creación guiada", async () => {
  limpia(); const a = new B.VBActor({ name: "Nuevo", type: "vilnacido" }), c = new B.Creacion(a); a.sheet = { render() {} };
  for (const p of [0, 1, 2]) { c.e.paso = p; pintar("templates/creacion.hbs", await c._prepareContext()); }
  Object.assign(c.e, { trasfondo: "noble", aptitud: 0, pT: "Refinado", eT: "Etiqueta", herencia: "cantasangre", don: 0, pH: "Feroz", eH: "Dominar", nombre: "Raphaël" }); for (const p of [0, 1, 2]) { c.e.paso = p; assert.doesNotMatch(pintar("templates/creacion.hbs", await c._prepareContext()), /undefined|NaN/); }
  await c.terminar(); assert.equal(a.system.enfoques.fuerza, 10); assert.equal(a.items.size, 4); assert.deepEqual(a.system.personalidad, ["Refinado", "Feroz"]);
  const z = new B.Creacion(new B.VBActor({ name: "Nuevo", type: "vilnacido" })); await z.azarTodo(); assert.deepEqual(z.faltan, []);
});
test("mesa y turnos se pintan", async () => { limpia(); pj("Ana", [de("Cantasangre")]); await ajuste("reserva", [{ de: "Destino escrito", contra: "" }]); assert.doesNotMatch(pintar("templates/mesa.hbs", await new B.Mesa()._prepareContext()), /undefined/); assert.doesNotMatch(pintar("templates/turnos.hbs", await new B.Turnos()._prepareContext()), /undefined/); await ajuste("reserva", []); });
test("dos cambios a la vez no se pisan", async () => {
  limpia(); const a = pj("Ana"), b = pj("Blas"); await ajuste("reserva", []);
  await B.iniciar(); await Promise.all([B.actuar(a), B.actuar(b)]); assert.equal(B.turno().hechos.length, 2); await B.terminar();
  await Promise.all([B.guardar("uno"), B.guardar("dos")]); assert.equal(game.settings.get("vileborn", "reserva").length, 2);
  await Promise.all([B.soltar({ de: "uno", contra: "" }), B.guardar("tres")]); assert.deepEqual(game.settings.get("vileborn", "reserva").map(x => x.de), ["dos", "tres"]); await ajuste("reserva", []);
  await Promise.all([a.sufrir("herida"), a.sufrir("herida")]); assert.equal(a.system.heridas.value, 2);
});
test("cada vilnacido reacciona una vez a cada petición", async () => {
  limpia(); const a = pj("Ana"); game.user = jugador; jugador.character = a; await B.pedirReaccion({ enfoques: ["voluntad"], dificultad: 7, que: ["ira"] }); const p = M();
  sim.dados.push(2); await pulsar(B, p, "reaccionar"); const n = game.messages.size; await pulsar(B, p, "reaccionar"); assert.equal(game.messages.size, n); assert.match(sim.avisos.at(-1), /ya ha reaccionado/);
});
test("un reto superado ya no estorba y la Oscuridad firma sus avisos", async () => {
  limpia(); const a = pj("Ana"), r = new B.VBActor(de("Bruja")); await ajuste("retoActivo", r.uuid); await B.marcarReto(r, 11); sim.dados.push(6); await B.prueba(a, "voluntad", rapido); assert.equal(t(M()).dificultad, 5); assert.equal(t(M()).oscuro, null); await ajuste("retoActivo", "");
  await B.aviso(null, "Prueba", "x"); assert.equal(M().speaker?.alias ?? M()._source.speaker.alias, "La Oscuridad");
});
