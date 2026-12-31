/** Pruebas, pruebas oscuras, reacciones e impulso, y las tarjetas que se pueden retocar después de tirar. */
import * as C from "./config.mjs";
import * as R from "./reglas.mjs";
import { sobre } from "./actor.mjs";
import { aplicarModo, modoActual, opcionesDeModo } from "./modos.mjs";
import { aviso, boton, campo, caras, casilla, DELEGADO, delegar, enCola, esc, fichas, miPersonaje, nota, opciones, pintar, pregunta, retoActivo, tinta, tira, vilnacidos } from "./tarjetas.mjs";
import { actuar, turno } from "./turno.mjs";
import { efectoDeReto, guardar, imponer, marcarReto } from "./reto.mjs";
import { riesgo, usarDon } from "./dones.mjs";

const { ID } = C;
const enf = k => C.ENFOQUES[k]?.label ?? k;
export const acto = () => Math.max(1, Math.min(3, Number(game.settings.get(ID, "acto")) || 1));
const nombres = l => l.map(k => enf(k).toLowerCase()).join(" o ");

/** Efectos de dones y aptitudes que tocan a una prueba. Los que llevan condición se preguntan. */
export function modsDePrueba(actor, enfoque) {
  return actor.system.mods.filter(m => ["bono", "ventaja", "desventaja"].includes(m.tipo) && (m.que === "todos" || m.que === enfoque));
}
const textoMod = m => `${m.tipo === "bono" ? R.signo(m.valor) : C.TIPOS_MOD[m.tipo].split(" ")[0]}`;

/** Diálogo de prueba. o: {rapido, dificultad, oscura, herencia, ensueno, contra: idMensaje, choque, titulo} */
export async function prueba(actor, enfoque, o = {}) {
  if (!actor?.isOwner) return void ui.notifications.warn("No controlas a este vilnacido.");
  const s = actor.system;
  if (s.fuera) return void ui.notifications.warn(`${actor.name} está fuera de juego y no puede enfrentarse a pruebas.`);
  if (o.herencia && s.marcas >= 3) return void ui.notifications.warn("Has marcado las tres casillas de tu herencia. Cede a tu impulso para volver a explorarla.");
  const no = R.anulados(s.estados, s.ignora), activo = retoActivo(), reto = o.ensueno || o.contra || activo?.system.superado ? null : activo;
  let v = { enfoque, dificultad: String(o.dificultad ?? 5), reto: reto ? "on" : null, umbral: String(o.oscura ?? 0), herencia: o.herencia ? "on" : null };
  if (!o.rapido) {
    v = await pregunta({
      titulo: o.titulo ?? (o.herencia ? "Explorar la herencia" : "Prueba"), ok: "Tirar", icono: "fa-solid fa-dice-d10", ancho: 520, tinta: tinta(actor),
      contenido: formulario(actor, enfoque, o, { reto, no }), render: el => vivo(el, actor, reto)
    });
    if (!v) return;
  }
  return lanzar(actor, v, o, { reto: v.reto && !v.duelo ? reto : null, no }); // entre vilnacidos no cuenta el reto (119)
}

function formulario(actor, enfoque, o, { reto, no }) {
  const s = actor.system, lazo = vilnacidos().filter(a => a !== actor && !a.system.fuera), recursos = actor.items.filter(i => i.type === "recurso" && i.system.material && i.system.cantidad > 0);
  const rasgos = (campoDe, lista, off, porque) => (lista.length ? `<fieldset class="vb-grupo"><legend>${campoDe === "personalidad" ? "Personalidad" : "Entrenamiento"} <small>${off ? porque : "+1 dado si alguno encaja"}</small></legend>${fichas(campoDe, Object.fromEntries(lista.map(t => [t, { t, no: off || s.subrayados.has(t) }])), [], { tipo: "checkbox" })}</fieldset>` : "");
  const conds = Object.keys(C.ENFOQUES).flatMap(k => modsDePrueba(actor, k).map(m => ({ k, m }))).reduce((l, x) => (l.some(y => y.m === x.m) ? l.find(y => y.m === x.m).ks.push(x.k) && l : [...l, { m: x.m, ks: [x.k] }]), []);
  const condReto = reto ? [...new Set(reto.system.detonantes.filter(d => d.activado && d.cambia.cond).map(d => d.cambia.cond))] : [];
  return `
    <fieldset class="vb-grupo"><legend>Enfoque</legend>${fichas("enfoque", Object.fromEntries(Object.entries(C.ENFOQUES).filter(([k]) => !o.ensueno || ["precision", "razon"].includes(k)).map(([k, e]) => [k, { html: `${e.label} <b>d${s.dados[k]}</b>`, nota: e.nota }])), enfoque, { clase: "vb-enfoques" })}</fieldset>
    ${rasgos("personalidad", s.personalidad, no.has("personalidad"), "la vergüenza lo impide")}${rasgos("entrenamiento", s.entrenamiento, no.has("entrenamiento"), "el miedo lo impide")}
    <fieldset class="vb-grupo"><legend>Dificultad</legend>${fichas("dificultad", Object.fromEntries(Object.entries(C.DIFICULTADES).map(([n, t]) => [n, { html: `<b>${n}</b> ${t}` }])), o.dificultad ?? 5, { clase: "vb-dificultad" })}
      ${reto ? casilla("reto", `Contra ${esc(reto.name)}`, true) : ""}${condReto.map(c => casilla("condReto", esc(c), false, `value="${esc(c)}"`)).join("")}
      ${recursos.map(i => casilla("recurso", `${esc(i.name)}: -1 a la dificultad`, false, `value="${i.id}" data-material="${i.system.material}"`)).join("")}</fieldset>
    ${conds.length ? `<fieldset class="vb-grupo"><legend>Dones, aptitudes y efectos</legend>${conds.map(({ m, ks }) => `<div data-de="${ks.join(" ")}">${casilla("mods", `<b>${textoMod(m)}</b> ${esc(m.origen)}${m.cond ? `: ${esc(m.cond)}` : ""}`, !m.cond, `value="${s.mods.indexOf(m)}"`)}</div>`).join("")}</fieldset>` : ""}
    ${o.ensueno ? "" : `<fieldset class="vb-grupo vb-oscuro"><legend>Oscuridad</legend>${casilla("herencia", `Explorar mi herencia: marca una casilla y suma el d12`, !!o.herencia, s.marcas >= 3 ? "disabled" : "")}
      <div data-sin="herencia">${fichas("umbral", { 0: "Prueba normal", 9: "Débil 9+", 6: "Normal 6+", 3: "Fuerte 3+" }, o.oscura ?? 0)}</div></fieldset>`}
    <details class="vb-mas"><summary>Ayuda, ventaja y otros ajustes</summary><div class="vb-dos">
      ${campo("Te ayuda", `<select name="ayuda"><option value="">Nadie</option>${lazo.map(a => `<option value="${a.uuid}">${esc(a.name)}</option>`).join("")}</select>`)}
      ${campo("Te entorpece", `<select name="entorpece"><option value="">Nadie</option>${lazo.map(a => `<option value="${a.uuid}">${esc(a.name)}</option>`).join("")}</select>`)}
      ${campo("Otra ventaja", `<select name="extra">${opciones({ 0: "Ninguna", 1: "Ventaja", "-1": "Desventaja" }, 0)}</select>`)}${campo("Modificador", `<input type="number" name="mod" value="0" step="1">`)}
      ${campo("Entre vilnacidos", `<select name="duelo">${opciones({ "": "No", enfrentamiento: "Enfrentamiento", choque: "Choque" }, o.duelo ?? "")}</select>`)}${campo("Visibilidad", `<select name="modo">${opciones(opcionesDeModo(), modoActual())}</select>`)}
    </div></details>
    <output class="vb-resumen" aria-live="polite"></output>`;
}
/** Resumen en directo de lo que se va a tirar. */
function vivo(el, actor, reto) {
  const f = el.querySelector("form") ?? el, s = actor.system;
  const pinta = () => {
    const d = new FormData(f), k = d.get("enfoque") ?? "fuerza", contra = !!d.get("reto") && !d.get("duelo");
    for (const x of f.querySelectorAll("[data-de]")) x.hidden = !x.dataset.de.split(" ").includes(k);
    for (const x of f.querySelectorAll("[data-sin]")) x.hidden = !!d.get("herencia") || contra && reto?.system.vilipendiado;
    for (const x of f.querySelectorAll("[data-material]")) { const l = x.closest("label"); l.hidden = !contra || reto?.system.cat.debil !== x.dataset.material; if (l.hidden) x.checked = false; }
    const n = 1 + (d.getAll("personalidad").length ? 1 : 0) + (d.getAll("entrenamiento").length ? 1 : 0), p = plan(actor, Object.fromEntries([...d.keys()].map(q => [q, d.getAll(q).length > 1 ? d.getAll(q) : d.get(q)])), contra ? reto : null);
    f.querySelector(".vb-resumen").innerHTML = `<b>${n}d${s.dados[k]}${p.mod ? R.signo(p.mod) : ""}${p.umbral || p.cuenta ? " y d12" : ""}</b><span>dificultad ${p.dificultad}${p.sentido ? `, con ${p.sentido > 0 ? "ventaja" : "desventaja"}` : ""}</span>`;
  };
  f.addEventListener("change", pinta); f.addEventListener("input", pinta); pinta();
}
/** Suma todo lo que afecta a la prueba, con su desglose. */
export function plan(actor, v, reto) {
  const s = actor.system, k = v.enfoque, l = [].concat(v.mods ?? []).map(Number), activos = v.mods === undefined && v.rapido ? modsDePrueba(actor, k).filter(m => !m.cond) : modsDePrueba(actor, k).filter(m => l.includes(s.mods.indexOf(m)));
  const partes = [], restas = R.restaEstados(s.estados, s.ignora, k);
  for (const e of restas) partes.push([C.ESTADOS[e].label, -1]);
  for (const m of activos.filter(x => x.tipo === "bono")) partes.push([m.origen, m.valor]);
  if (Number(v.mod)) partes.push(["Modificador", Number(v.mod)]);
  const va = activos.filter(m => m.tipo === "ventaja").map(m => m.origen), de = activos.filter(m => m.tipo === "desventaja").map(m => m.origen);
  const quien = u => fromUuidSync(u)?.name ?? "Alguien";
  if (v.ayuda) va.push(`Ayuda de ${quien(v.ayuda)}`); if (v.entorpece) de.push(`${quien(v.entorpece)} entorpece`);
  if (Number(v.extra) > 0) va.push("Ventaja"); if (Number(v.extra) < 0) de.push("Desventaja");
  const recursos = reto ? [].concat(v.recurso ?? []).map(id => actor.items.get(id)).filter(Boolean) : [], mr = reto ? R.modReto(reto.system, k, [].concat(v.condReto ?? [])) : 0;
  const cuenta = !!v.herencia, umbral = cuenta ? R.umbralDeMarcas(s.marcas + 1) : reto?.system.vilipendiado ? 0 : Number(v.umbral) || 0;
  return { mod: partes.reduce((t, [, n]) => t + n, 0), partes, ventajas: va, desventajas: de, sentido: R.sentido(va.length, de.length), recursos, modReto: mr, base: Number(v.dificultad), dificultad: Number(v.dificultad) + mr - (recursos.length ? 1 : 0), cuenta, umbral, activos };
}

async function lanzar(actor, v, o, { reto, no }) {
  const s = actor.system, k = v.enfoque, p = plan(actor, { ...v, rapido: o.rapido }, reto), lado = s.dados[k];
  const pers = [].concat(v.personalidad ?? []), entr = [].concat(v.entrenamiento ?? []), n = 1 + (pers.length && !no.has("personalidad") ? 1 : 0) + (entr.length && !no.has("entrenamiento") ? 1 : 0);
  const villano = !!reto?.system.vilipendiado, conOscuro = p.cuenta || p.umbral > 0 || villano;
  if (p.cuenta) await actor.update({ "system.marcas": s.marcas + 1 });
  const rolls = [await tira(`${n}d${lado}`)]; if (conOscuro) rolls.push(await tira("1d12"));
  const t = {
    tipo: "prueba", actor: actor.uuid, nombre: actor.name, enfoque: k, caras: lado, dados: caras(rolls[0]).map(x => ({ n: x })), mod: p.mod, partes: p.partes, dificultad: p.dificultad, base: p.base, modReto: p.modReto, recursos: p.recursos.map(i => i.name),
    max: acto(), iguales: 0, infortunio: !!reto?.system.infortunio, rasgos: [...(no.has("personalidad") ? [] : pers), ...(no.has("entrenamiento") ? [] : entr)], ventajas: p.ventajas, desventajas: p.desventajas, sentido: p.sentido, repite: p.sentido > 0,
    oscuro: conOscuro ? { n: caras(rolls[1])[0], umbral: p.umbral, cuenta: p.cuenta, reto: villano && !p.cuenta } : null,
    reto: reto?.uuid ?? "", ayuda: v.ayuda || "", entorpece: v.entorpece || "", duelo: o.contra ? o.duelo : v.duelo || "", contra: o.contra ?? "", ensueno: !!o.ensueno, gastadas: 0, gastadasAyuda: 0, avanzado: 0, historial: []
  };
  // La desventaja obliga a repetir un éxito (115).
  if (t.sentido < 0) { const i = R.obligado(t); if (i >= 0) { const r = await tira(`1d${lado}`); rolls.push(r); reemplaza(t, i, caras(r)[0], "desventaja"); } }
  const gastado = p.activos.map(m => m.i).filter(i => i !== undefined && s.efectos[i]?.dura === "prueba");
  if (gastado.length) await actor.update({ "system.efectos": actor.toObject().system.efectos.filter((_, i) => !gastado.includes(i)) });
  for (const i of p.recursos.filter(x => x.system.consumible)) await (i.system.cantidad > 1 ? i.update({ "system.cantidad": i.system.cantidad - 1 }) : i.delete());
  const m = await publicar(actor, t, rolls, v.modo);
  if (o.contra) await resolverDuelo(actor, t, o.contra);
  if (turno().activo) await actuar(actor);
  return m;
}
function reemplaza(t, i, n, por) { t.dados[i].fuera = por; t.dados.push({ n, nuevo: true }); }

const publicar = async (actor, t, rolls, modo) => { const m = { speaker: ChatMessage.getSpeaker({ actor }), content: await pintarTirada(t, actor), rolls, flags: { [ID]: { actor: actor.uuid, t } }, sound: CONFIG.sounds?.dice }; return ChatMessage.create(aplicarModo(m, modo)); };
export const tiradaDe = m => foundry.utils.deepClone(m.getFlag(ID, "t"));

/** Pinta la tarjeta a partir de sus datos: se rehace cada vez que cambia algo. */
export async function pintarTirada(t, actor = fromUuidSync(t.actor)) {
  const comun = { t, nombre: t.nombre, img: actor?.img, tinta: tinta(actor) }, elegidos = new Set();
  const dado = (d, i, extra = {}) => { const v = R.valorDe(t, d); return { i, n: d.n, v, caras: t.caras, fuera: !!d.fuera, lazo: d.lazo ? d.de : "", supera: v > t.dificultad, iguala: v === t.dificultad, guardado: elegidos.has(d), cambia: v !== d.n, por: d.fuera, ...extra }; };
  if (t.tipo !== "prueba") {
    const ok = R.resiste(t), vivos = t.dados.filter(d => !d.fuera), alto = vivos.reduce((m, d) => (R.valorDe(t, d) > R.valorDe(t, m) ? d : m)); elegidos.add(alto);
    const botones = ok || t.hecho ? [] : t.tipo === "impulso" ? [boton({ accion: "ceder", texto: "Ceder al impulso", icono: "fa-droplet", para: "dueno", una: true, uuid: t.actor })]
      : t.elige ? t.que.map(q => boton({ accion: "sufrir", texto: `Sufrir ${etiqueta(q)}`, para: "dueno", una: true, uuid: t.actor, que: [q], motivo: t.motivo })) : t.que.some(q => q !== "texto") ? [boton({ accion: "sufrir", texto: `Sufrir ${t.que.filter(q => q !== "texto").map(etiqueta).join(" y ")}`, icono: "fa-droplet", para: "dueno", una: true, uuid: t.actor, que: t.que.filter(q => q !== "texto"), motivo: t.motivo })] : [];
    return pintar("chat-tirada", { ...comun, reaccion: true, titulo: t.tipo === "impulso" ? "Resiste su impulso" : `Reacción de ${enf(t.enfoque).toLowerCase()}`, sub: t.motivo, dados: t.dados.map((d, i) => dado(d, i)), exito: ok, fallo: !ok, veredicto: t.tipo === "impulso" ? (ok ? "Domina su lado oscuro" : "Debe ceder") : ok ? "Resiste" : "No resiste", detalle: detalle(t), botones });
  }
  const r = R.resolver(t); r.elegidos.forEach(d => elegidos.add(d));
  const reto = t.reto ? fromUuidSync(t.reto) : null, efecto = t.oscuro?.reto && reto ? R.efectoOscuro(reto.system.oscuro, t.oscuro.n) : null;
  const botones = [], quedan = r.complicaciones - t.gastadas, conAyuda = t.ayuda && r.complicaciones - (t.gastadasAyuda ?? 0) > 0 && r.complicaciones > 0, conEstorbo = t.entorpece && r.exitos > 0 && !t.gastadasAyuda;
  const quien = u => fromUuidSync(u)?.name ?? "";
  if (t.repite) for (const v of [...new Map(R.repetibles(t).map(x => [x.v, x])).values()]) botones.push(boton({ accion: "repetir", texto: `Ventaja: repetir el ${v.v}`, icono: "fa-rotate-right", para: "autor", i: v.i }));
  if (r.masIguales) botones.push(boton({ accion: "igual", texto: `Guardar otro ${t.dificultad}: +1 éxito y +1 complicación`, icono: "fa-scale-balanced", para: "autor" }));
  if (r.exitos > t.avanzado) {
    const n = r.exitos - t.avanzado;
    if (reto) { botones.push(boton({ accion: "avanzar", texto: `Marcar ${n} en ${reto.name}`, icono: "fa-check", para: "dj", n })); if (reto.system.regenera) botones.push(boton({ accion: "avanzar", texto: `Marcar ${n}, con arma normal`, icono: "fa-check", para: "dj", n, mundano: true })); }
    if (t.ensueno) botones.push(boton({ accion: "destilar", texto: `Guardar ${vilnacidos().length + r.exitos - 1} dosis`, icono: "fa-syringe", para: "autor" }));
    else botones.push(boton({ accion: "curar", texto: "Gastar un éxito en curar", icono: "fa-hand-holding-medical", para: "autor" }));
  }
  if (t.oscuro) botones.push(boton({ accion: "repetirOscuro", texto: "Distracción oscura: repetir el d12", icono: "fa-rotate-right", para: "distraccion" }));
  if (t.duelo && !t.contra) botones.push(boton({ accion: "responder", texto: t.duelo === "choque" ? "Defenderse" : "Competir", icono: "fa-hand-fist", para: "otro" }));
  const picos = (n, uuid, de) => (n > 0 ? { n, de, uuid, iconos: ["ansiedad", "agotamiento", "verguenza", "miedo", "confusion", "ira", "herida", "impulso", "intensidad"].map((q, i) => ({ que: q, label: etiquetaLarga(q), img: C.icono(q in C.ESTADOS ? `estado-${q}` : `comp-${q}`), nota: reto?.system.complicaciones[i] ?? "", datos: JSON.stringify({ que: q, uuid, de, nota: reto?.system.complicaciones[i] ?? "" }) })), reserva: reto?.system.infortunio } : null);
  const puestos = r.exitos ? `${r.exitos} ${r.exitos === 1 ? "éxito" : "éxitos"}` : "", comps = r.complicaciones ? `${r.complicaciones} ${r.complicaciones === 1 ? "complicación" : "complicaciones"}` : "";
  return pintar("chat-tirada", {
    ...comun, titulo: t.oscuro?.cuenta ? "Explora su herencia" : t.ensueno ? "Fabrica ensueño" : enf(t.enfoque), sub: [t.oscuro?.cuenta ? enf(t.enfoque) : "", ...t.rasgos].filter(Boolean).join(", "), dados: t.dados.map((d, i) => dado(d, i)),
    oscuro: t.oscuro && { ...t.oscuro, activa: !!r.oscura || !!efecto, guardado: elegidos.has(t.oscuro), fuerza: R.nombreUmbral(t.oscuro.umbral), v: t.oscuro.n + t.mod, cambia: t.oscuro.cuenta && t.mod !== 0, supera: t.oscuro.cuenta && t.oscuro.n + t.mod >= t.dificultad },
    exito: r.exitos > 0, fallo: !r.exitos, mixto: r.exitos > 0 && r.complicaciones > 0, veredicto: puestos || "Sin éxito", comps, detalle: detalle(t), efecto: efecto && { nombre: reto.name, min: efecto.min, texto: efecto.texto, hay: efecto.acciones.length > 0 && !t.efectoHecho, botones: efecto.acciones.length && !t.efectoHecho ? [boton({ accion: "efecto", texto: "Aplicar", icono: "fa-bolt", para: "dj", una: true })] : [] },
    picos: [picos(quedan, t.actor, ""), conAyuda ? picos(r.complicaciones - (t.gastadasAyuda ?? 0), t.ayuda, quien(t.ayuda)) : null, conEstorbo ? picos(1, t.entorpece, quien(t.entorpece)) : null].filter(Boolean), historial: t.historial, botones
  });
}
export const etiqueta = q => (q === "herida" ? "una herida" : C.ESTADOS[q]?.label.toLowerCase() ?? q);
const etiquetaLarga = q => C.ESTADOS[q]?.label ?? { herida: "Herida", impulso: "Despertar su impulso", intensidad: "Aumentar la intensidad" }[q];
function detalle(t) {
  return [
    `Dificultad ${t.dificultad}${t.modReto ? ` (${t.base}${R.signo(t.modReto)} del reto${t.recursos?.length ? " -1" : ""})` : t.recursos?.length ? ` (${t.base} -1)` : ""}`, ...(t.recursos ?? []),
    ...(t.partes ?? []).map(([n, v]) => `${n} ${R.signo(v)}`), ...(t.ventajas ?? []).map(x => `Ventaja: ${x}`), ...(t.desventajas ?? []).map(x => `Desventaja: ${x}`)
  ];
}

/* ---------------- Reacciones ---------------- */
export async function reaccion(actor, enfoque, { dificultad = 5, que = [], elige = false, motivo = "", sentido = 0, tipo = "reaccion", peticion = "" } = {}) {
  if (!actor?.isOwner) return;
  const s = actor.system; if (s.fuera) return void ui.notifications.warn(`${actor.name} está fuera de juego.`);
  const partes = s.mods.filter(m => m.tipo === "reaccion" && (m.que === "todos" || m.que === enfoque)).map(m => [m.origen, m.valor]), r = await tira(`${sentido ? 2 : 1}d${s.dados[enfoque]}`), l = caras(r);
  const t = { tipo, actor: actor.uuid, nombre: actor.name, enfoque, caras: s.dados[enfoque], dados: l.map(n => ({ n })), mod: partes.reduce((x, [, n]) => x + n, 0), partes, dificultad, que, elige, motivo, peticion, historial: [] };
  if (sentido) t.dados[l.indexOf(sentido > 0 ? Math.min(...l) : Math.max(...l))].fuera = sentido > 0 ? "ventaja" : "desventaja";
  t.ventajas = sentido > 0 ? ["tira dos dados"] : []; t.desventajas = sentido < 0 ? ["tira dos dados"] : [];
  return publicar(actor, t, [r]);
}
export async function dialogoReaccion(actor, enfoque, { rapido = false } = {}) {
  if (rapido) return reaccion(actor, enfoque);
  const v = await pregunta({ titulo: `Reacción de ${enf(enfoque).toLowerCase()}`, ok: "Reaccionar", icono: "fa-solid fa-shield-halved", ancho: 440, tinta: tinta(actor), contenido: `<p>Un solo dado, d${actor.system.dados[enfoque]}. Resistes si igualas o superas la dificultad.</p><fieldset class="vb-grupo"><legend>Dificultad</legend>${fichas("dificultad", Object.fromEntries(Object.entries(C.DIFICULTADES).map(([n, t]) => [n, { html: `<b>${n}</b> ${t}` }])), 5, { clase: "vb-dificultad" })}</fieldset>${campo("Ventaja", `<select name="sentido">${opciones({ 0: "Ninguna", 1: "Ventaja", "-1": "Desventaja" }, 0)}</select>`)}` });
  return v && reaccion(actor, enfoque, { dificultad: Number(v.dificultad), sentido: Number(v.sentido) });
}
/** Tarjeta que pide una reacción a uno o a todos los vilnacidos. quien: lista de uuid, o null para todos. */
export const pedirReaccion = ({ enfoques, dificultad, que = [], elige = false, motivo = "", quien = null }) => nota(null, "peticion", {
  titulo: motivo || "La Oscuridad exige una reacción", texto: `${quien ? quien.map(u => fromUuidSync(u)?.name).join(", ") : "Todos los vilnacidos"}: reacción de ${nombres(enfoques)} (${dificultad})${que.length && que.some(q => q !== "texto") ? ` o sufrir ${que.filter(q => q !== "texto").map(etiqueta).join(elige ? " o " : " y ")}` : ""}.`,
  botones: enfoques.map(k => ({ accion: "reaccionar", texto: `Reaccionar con ${enf(k).toLowerCase()}`, img: k, icono: "fa-dice", para: "llamado", enfoque: k })).concat([{ accion: "librarse", texto: "Usar un don", icono: "fa-moon", para: "llamado" }])
}, { peticion: { enfoques, dificultad, que, elige, motivo, quien } });

/** Tentar el impulso: reacción de voluntad contra las casillas marcadas (132). */
export function tentar(actor) {
  const n = actor.system.marcasTotal, h = actor.system.herencia;
  return aviso(actor, "Su impulso despierta", [h?.system.impulso ?? "", n ? `Para resistir necesita una reacción de voluntad (${n}).` : "Aún no tiene ninguna casilla marcada: mantiene el control."], { pag: 132, oscura: true, botones: n ? [{ accion: "resistir", texto: "Resistir", icono: "fa-shield-halved", para: "dueno", una: true, uuid: actor.uuid }, { accion: "ceder", texto: "Ceder", icono: "fa-droplet", para: "dueno", una: true, uuid: actor.uuid }] : [] });
}
/** Resultado de dos vilnacidos que compiten o chocan (119). */
async function resolverDuelo(actor, t, id) {
  const m = game.messages.get(id), a = m && tiradaDe(m); if (!a) return;
  const x = R.resolver(a).mejor, y = R.resolver(t).mejor, gana = x === y ? null : x > y ? a : t, choque = t.duelo === "choque";
  const infligir = (de, a_) => ["ansiedad", "agotamiento", "verguenza", "miedo", "confusion", "ira", "herida"].map(q => ({ accion: "infligir", texto: etiquetaLarga(q), para: "dueno", una: true, uuid: de.actor, contra: a_.actor, que: q, grupo: de.actor }));
  const l = gana ? [`${gana.nombre} se impone: ${Math.max(x, y)} contra ${Math.min(x, y)}.`] : [`Empate a ${x}.`];
  if (choque) l.push(gana ? `Elige qué sufre ${gana === a ? t.nombre : a.nombre}.` : "Los dos pueden infligir un estado o una herida.");
  return aviso(actor, choque ? "Choque" : "Enfrentamiento", l, { pag: 119, botones: !choque ? [] : gana ? infligir(gana, gana === a ? t : a) : [...infligir(a, t), ...infligir(t, a)] });
}

/* ---------------- Cambios en una tirada ya hecha ---------------- */
const OPS = {
  repetir(t, d) { if (!t.repite || !t.dados[d.i] || t.dados[d.i].fuera) return false; reemplaza(t, d.i, d.n, "ventaja"); t.repite = false; },
  igual(t) { t.iguales = (t.iguales ?? 0) + 1; },
  oscuro(t, d) { t.oscuro.n = d.n; t.historial.push(d.texto); },
  lazo(t, d) { const i = R.dadoParaLazo(t, d.valor); if (i < 0) return false; t.dados[i].lazo = d.valor; t.dados[i].de = d.de; t.historial.push(`Lazo de ${d.de}: un dado pasa a ${d.valor}.`); },
  gastar(t, d) { if (d.de) t.gastadasAyuda = (t.gastadasAyuda ?? 0) + 1; else t.gastadas++; },
  avanzar(t, d) { t.avanzado += d.n; }, efecto(t) { t.efectoHecho = true; }
};
const cambia = (m, op, d = {}) => enCola(m.id, async () => { const t = tiradaDe(m); if (OPS[op](t, d) === false) return false; await m.update({ content: await pintarTirada(t), [`flags.${ID}.t`]: t }); return true; });
DELEGADO.tirada = ({ mensaje, op, d }) => { const m = game.messages.get(mensaje); if (m?.getFlag(ID, "t") && ["lazo", "avanzar"].includes(op)) return cambia(m, op, d); };
DELEGADO.usado = ({ mensaje, clave }) => { const m = game.messages.get(mensaje); return m && m.setFlag(ID, "usados", { ...(m.getFlag(ID, "usados") ?? {}), [String(clave).replaceAll(".", "-")]: true }); };
const cambiar = (m, op, d) => (m.isOwner ? cambia(m, op, d) : delegar("tirada", { mensaje: m.id, op, d }));

const deUuid = d => fromUuidSync(d.uuid);
export const ACCIONES = {
  async repetir(d, m) { const r = await tira(`1d${tiradaDe(m).caras}`); return cambia(m, "repetir", { i: d.i, n: caras(r)[0] }); },
  igual: (d, m) => cambia(m, "igual"),
  async repetirOscuro(d, m) {
    const t = tiradaDe(m), a = fromUuidSync(t.actor), don = distraccion(a); if (!don) return;
    const antes = t.oscuro.n, n = caras(await tira("1d12"))[0];
    await don.update({ "system.marcado": true });
    await cambia(m, "oscuro", { n, texto: `${don.name}: el dado oscuro pasa de ${antes} a ${n}.` });
    if (n > antes) await a.sufrir("herida", { motivo: don.name });
  },
  async lazo(d, m) {
    const pj = miPersonaje(), t = tiradaDe(m), l = pj?.lazoCon(t.actor); if (!l || R.dadoParaLazo(t, l.valor) < 0) return;
    await pj.usarLazo(l.i); return cambiar(m, "lazo", { valor: l.valor, de: pj.name });
  },
  async avanzar(d, m) { const t = tiradaDe(m), r = fromUuidSync(t.reto); if (!r) return; await cambia(m, "avanzar", { n: d.n }); return marcarReto(r, d.n, { mundano: d.mundano, actor: t.actor }); },
  async curar(d, m) { if (await curar(fromUuidSync(tiradaDe(m).actor))) return cambiar(m, "avanzar", { n: 1 }); },
  async destilar(d, m) { const t = tiradaDe(m), a = fromUuidSync(t.actor), n = vilnacidos().length + R.resolver(t).exitos - 1; await a.update({ "system.ensueno": a.system.ensueno + n }); await aviso(a, "Ensueño", `Obtiene ${n} dosis. Repártelas con el grupo.`, { pag: 140 }); return cambiar(m, "avanzar", { n: R.resolver(t).exitos }); },
  async efecto(d, m) { const t = tiradaDe(m), r = fromUuidSync(t.reto), e = R.efectoOscuro(r.system.oscuro, t.oscuro.n); await cambia(m, "efecto"); return efectoDeReto(r, e.acciones, { actor: t.actor, motivo: r.name }); },
  async pico(d, m) { const a = deUuid(d); if (a && await imponer(a, d.que, { nota: d.nota })) return m.getFlag(ID, "t") && cambia(m, "gastar", { de: d.de }); },
  async guardarDestino(d, m) { if (await guardar("Destino escrito", fromUuidSync(d.uuid)?.name)) return cambia(m, "gastar", { de: d.de }); },
  async responder(d, m) { const pj = miPersonaje(), t = tiradaDe(m); if (!pj || pj.uuid === t.actor) return void ui.notifications.warn("Selecciona la ficha del vilnacido que responde."); return prueba(pj, "fuerza", { contra: m.id, duelo: t.duelo, titulo: t.duelo === "choque" ? `Defensa contra ${t.nombre}` : `Enfrentamiento con ${t.nombre}` }); },
  async sufrir(d) { const a = deUuid(d); for (const q of d.que) await a.sufrir(q, { motivo: d.motivo }); return true; },
  async infligir(d) { return sobre("sufrir", fromUuidSync(d.contra), { que: d.que, motivo: "Choque" }).then(() => true); },
  async ceder(d) { await deUuid(d).ceder(); return true; },
  async resistir(d) { const a = deUuid(d); await reaccion(a, "voluntad", { tipo: "impulso", dificultad: a.system.marcasTotal, motivo: a.system.herencia?.system.impulso }); return true; },
  async reaccionar(d, m) { const pj = quienReacciona(m); if (!pj) return void ui.notifications.warn("Selecciona la ficha del vilnacido que reacciona."); if (yaReacciono(m, pj)) return void ui.notifications.warn(`${pj.name} ya ha reaccionado.`); const p = m.getFlag(ID, "peticion"); return reaccion(pj, d.enfoque, { ...p, peticion: m.id }); },
  async librarse(d, m) {
    const pj = quienReacciona(m); if (!pj) return void ui.notifications.warn("Selecciona la ficha del vilnacido que reacciona.");
    const p = m.getFlag(ID, "peticion"), l = pj.system.dones.filter(x => !x.system.marcado && (x.system.libra.fisico || x.system.libra.enfoques.some(k => p.enfoques.includes(k))));
    if (!l.length) return void ui.notifications.info(`${pj.name} no tiene dones sin marcar que le libren de esta reacción.`);
    const v = await pregunta({ titulo: "Reaccionar con un don", ok: "Usar", tinta: tinta(pj), contenido: `<p>No hace falta tirar. Los que reaccionan a un ataque físico solo sirven si lo es.</p>${fichas("don", Object.fromEntries(l.map(i => [i.id, { t: i.name, nota: i.system.texto }])), l[0].id, { clase: "vb-largas" })}` });
    return v && usarDon(pj, pj.items.get(v.don));
  },
  async riesgo(d) { const a = deUuid(d), i = a.items.get(d.don); if (!i) return; await riesgo(a, i); return true; },
  don(d) { const a = deUuid(d); return usarDon(a, a.items.get(d.don)).then(() => true); },
  async sobreAliado(d) { await sobre(d.que, fromUuidSync(d.uuid), { k: d.k }); return true; },
  async tentar(d) { return tentar(deUuid(d)); }
};
const distraccion = a => a?.isOwner && !a.system.fuera ? a.system.dones.find(d => d.system.regla === "repetirOscuro" && !d.system.marcado) : null;
const yaReacciono = (m, pj) => game.messages.some(x => { const t = x.flags?.[ID]?.t; return t?.peticion === m.id && t.actor === pj.uuid; });
function quienReacciona(m) { const q = m.getFlag(ID, "peticion")?.quien, pj = miPersonaje(); return pj && (!q || q.includes(pj.uuid)) ? pj : q?.length === 1 && fromUuidSync(q[0])?.isOwner ? fromUuidSync(q[0]) : null; }
/** Gasta un éxito para quitar una herida o un estado, propio o de un aliado (108), o para traer de vuelta a alguien (112). */
export async function curar(actor, { solo = "", aliados = true, titulo = "Curar" } = {}) {
  const l = (aliados ? vilnacidos() : [actor]).flatMap(a => [...(solo !== "estado" && a.system.fuera ? [[`volver|${a.uuid}`, `${a.name}: traerlo de vuelta al juego`]] : solo !== "estado" && a.system.heridas.value ? [[`herida|${a.uuid}`, `${a.name}: una herida`]] : []), ...(solo === "herida" ? [] : [...a.system.estados].map(k => [`estado|${a.uuid}|${k}`, `${a.name}: ${C.ESTADOS[k].label.toLowerCase()}`]))]);
  if (!l.length) return void ui.notifications.info("No hay nada que curar.");
  const v = l.length === 1 ? { q: l[0][0] } : await pregunta({ titulo, ok: "Curar", icono: "fa-solid fa-hand-holding-medical", contenido: fichas("q", Object.fromEntries(l), l[0][0], { clase: "vb-largas" }) });
  if (!v) return;
  const [que, uuid, k] = v.q.split("|"), a = fromUuidSync(uuid);
  await sobre(que, a, { k }); if (que !== "volver") await aviso(actor, titulo, `${a.name} ${que === "herida" ? "se cura una herida" : `ya no tiene ${C.ESTADOS[k].label.toLowerCase()}`}.`);
  return true;
}

const enCurso = new Set();
/** Muestra a cada uno sus botones y los conecta. */
export function prepararMensaje(m, html) {
  if (!m.flags?.[ID]) return;
  html.classList.add("vb-chat");
  const t = m.getFlag(ID, "t"), pj = miPersonaje(), usados = m.getFlag(ID, "usados") ?? {}, pet = m.getFlag(ID, "peticion"), autor = t ? fromUuidSync(t.actor)?.isOwner : m.isOwner;
  const caja = html.querySelector("[data-lazo]"), l = t && pj && pj.uuid !== t.actor ? pj.lazoCon(t.actor) : null;
  if (caja && l && R.dadoParaLazo(t, l.valor) >= 0) { const b = document.createElement("button"); b.type = "button"; b.dataset.vb = "lazo"; b.innerHTML = `<i class="fa-solid fa-link" aria-hidden="true"></i> Usar tu lazo (${l.valor})`; caja.append(b); }
  for (const b of html.querySelectorAll("[data-vb]")) {
    const accion = b.dataset.vb, d = JSON.parse(b.dataset.datos || "{}"), para = b.dataset.para, clave = `${accion}-${(d.grupo ?? "") || ""}${d.uuid ?? ""}`.replaceAll(".", "-");
    const ve = { dj: () => game.user.isGM, dueno: () => fromUuidSync(d.uuid)?.isOwner, autor: () => autor && m.isOwner, otro: () => !!pj && pj.uuid !== t?.actor || game.user.isGM, distraccion: () => autor && m.isOwner && !!distraccion(fromUuidSync(t.actor)), llamado: () => game.user.isGM || !!pj && (!pet?.quien || pet.quien.includes(pj.uuid)) || !!pet?.quien?.some(u => fromUuidSync(u)?.isOwner) }[para];
    if (ve && !ve()) { b.remove(); continue; }
    if (b.dataset.una && usados[clave]) { b.disabled = true; continue; }
    b.addEventListener("click", async ev => {
      ev.preventDefault(); const una = b.dataset.una && `${m.id}|${clave}`; if (b.disabled || enCurso.has(una)) return; b.disabled = true; if (una) enCurso.add(una);
      try { const r = await ACCIONES[accion]?.(d, m); if (b.dataset.una && r) await (m.isOwner ? DELEGADO.usado({ mensaje: m.id, clave }) : delegar("usado", { mensaje: m.id, clave })); }
      catch (err) { console.error("Vileborn |", err); ui.notifications.error(err.message); }
      finally { b.disabled = false; enCurso.delete(una); }
    });
  }
  for (const g of html.querySelectorAll(".vb-botones, .vb-picos")) if (!g.querySelector("button")) g.remove();
}
