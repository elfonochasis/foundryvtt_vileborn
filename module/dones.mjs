/** Dones (130), aptitudes (116) y recursos (142). */
import * as C from "./config.mjs";
import { aviso, caras, fichas, nota, pregunta, tinta, tira, vilnacidos } from "./tarjetas.mjs";
import { modoActual } from "./modos.mjs";
import { actuar, turno } from "./turno.mjs";
const T = () => import("./tirada.mjs");
const enf = k => C.ENFOQUES[k]?.label ?? k;

/** Activa un don: nunca requiere prueba y queda marcado hasta ceder al impulso. */
export async function usarDon(actor, don) {
  if (!actor?.isOwner || !don) return;
  const s = don.system, a = actor.system;
  if (s.marcado) return void ui.notifications.warn(`${don.name} ya está marcado. Cede a tu impulso para volver a usarlo.`);
  if (a.fuera && s.regla !== "segunda") return void ui.notifications.warn(`${actor.name} está fuera de juego.`);
  if (s.regla === "repetirOscuro") return void ui.notifications.info("Este don se usa desde la tarjeta de una prueba, después de ver el dado oscuro.");
  const lineas = [s.texto], botones = [], cambios = { "system.marcado": true }; let mods = s.mods.filter(m => m.dura !== "marca");
  if (s.regla === "elegirEnfoque") {
    const libres = Object.fromEntries(Object.entries(C.ENFOQUES).filter(([k]) => a.dados[k] < 10).map(([k, e]) => [k, `${e.label} d${a.dados[k]}`]));
    if (!Object.keys(libres).length) return void ui.notifications.warn("Todos tus enfoques están ya en d10.");
    const v = await pregunta({ titulo: don.name, ok: "Activar", tinta: tinta(actor), contenido: `<p>¿Qué enfoque aumenta durante la escena?</p>${fichas("k", libres, Object.keys(libres)[0])}` }); if (!v) return;
    mods = mods.map(m => (m.que === "elegir" ? { ...m, que: v.k } : m)); lineas.push(`${enf(v.k)} aumenta un tamaño durante la escena.`);
  }
  if (s.regla === "subrayar" && a.personalidad.length) {
    const v = await pregunta({ titulo: don.name, ok: "Activar", tinta: tinta(actor), contenido: `<p>¿Qué rasgo de personalidad dejas en el más allá?</p>${fichas("r", Object.fromEntries(a.personalidad.map(p => [p, p])), a.personalidad[0])}` }); if (!v) return;
    cambios["system.rasgo"] = v.r; lineas.push(`No puede usar «${v.r}» mientras esté marcado.`);
  }
  await don.update(cambios);
  if (s.regla === "tentaculos") mods.push({ tipo: "tentaculos", que: "todos", valor: 0, dura: "escena", cond: "" });
  if (a.estados.has("agotamiento")) mods = mods.filter(m => m.tipo !== "alivio"); // si ya lo tenía, no se va con la escena
  if (mods.length) await actor.update({ "system.efectos": [...actor.toObject().system.efectos, ...mods.map(m => ({ tipo: m.tipo, que: m.que, valor: m.valor, dura: m.dura, cond: m.cond, nombre: don.name, don: don.id }))] });
  if (s.exito) lineas.push(`Logra un éxito en ${enf(s.exito).toLowerCase()}.`);
  if (s.regla === "segunda" && a.heridas.value === 4) { await actor.fijarHeridas(3); lineas.push("Evita quedar fuera de juego."); }
  const r = s.riesgo;
  if (r.tarde) botones.push({ accion: "riesgo", texto: r.tarde, icono: "fa-dice", para: "dueno", una: true, uuid: actor.uuid, don: don.id });
  else if (r.si === "condicion") botones.push({ accion: "sufrir", texto: `${r.texto}: sufrir ${r.que === "herida" ? "una herida" : r.que}`, icono: "fa-droplet", para: "dueno", una: true, uuid: actor.uuid, que: [r.que], motivo: don.name });
  await aviso(actor, don.name, lineas, { botones, pag: s.pag, oscura: true, flags: { don: don.id } });
  if (s.regla === "curarHerida") await actor.curarHerida();
  if (s.regla === "curarEstado" || s.regla === "curarAliado") await (await T()).curar(actor, { solo: s.regla === "curarEstado" ? "estado" : "herida", titulo: don.name });
  if (!r.tarde && ["uno", "impar", "siempre"].includes(r.si)) await riesgo(actor, don);
  if (s.accion && turno().activo) await actuar(actor);
  return true;
}
/** Efecto secundario de un don. */
export async function riesgo(actor, don) {
  const r = don.system.riesgo, l = []; let ocurre = r.si === "siempre", n = 0;
  if (!ocurre) { [n] = caras(await tira("1d6")); ocurre = r.si === "impar" ? n % 2 === 1 : n === 1; l.push(`Saca un ${n} en 1d6.`); }
  if (r.oculto) return aviso(actor, `${don.name}: solo para la Oscuridad`, [...l, ocurre ? r.texto : "Sin efecto secundario."], { modo: "blind", oscura: true });
  if (!ocurre) return aviso(actor, don.name, [...l, "Sin efecto secundario."]);
  if (r.que === "efecto") { await actor.update({ "system.efectos": [...actor.toObject().system.efectos, { ...r.mod, nombre: don.name, don: don.id }] }); return aviso(actor, don.name, [...l, r.texto], { oscura: true }); }
  if (r.que === "texto") return aviso(actor, don.name, [...l, r.texto], { oscura: true });
  if (r.que === "oscuridad") return aviso(actor, don.name, [...l, "Sufre una herida o un estado, a elección de la Oscuridad."], { oscura: true, botones: [...Object.keys(C.ESTADOS), "herida"].map(q => ({ accion: "sufrir", texto: C.ESTADOS[q]?.label ?? "Herida", para: "dj", una: true, uuid: actor.uuid, que: [q], motivo: don.name })) });
  if (l.length) await aviso(actor, don.name, [...l, r.texto].filter(Boolean), { oscura: true });
  return actor.sufrir(r.que, { motivo: don.name });
}

/** Usa una aptitud activa. */
export async function usarAptitud(actor, i) {
  const s = i.system, a = actor.system; if (!actor.isOwner) return;
  if (a.fuera) return void ui.notifications.warn(`${actor.name} está fuera de juego.`);
  if (s.sesion && s.usada) return void ui.notifications.warn(`${i.name} solo se puede usar una vez por sesión.`);
  const l = [s.texto];
  if (s.exito.enfoque) {
    l.push(`Logra un éxito en ${enf(s.exito.enfoque).toLowerCase()}.`);
    await aviso(actor, i.name, l, { pag: s.pag }); await actor.sufrir(s.exito.coste, { motivo: i.name });
  } else if (s.tirada.par) {
    const [n] = caras(await tira("1d6")), sale = n % 2 ? s.tirada.impar : s.tirada.par;
    await aviso(actor, i.name, s.tirada.oculta ? l : [...l, `Saca un ${n}: ${sale}`], { pag: s.pag });
    if (s.tirada.oculta) await aviso(actor, `${i.name}: solo para la Oscuridad`, `Saca un ${n}: ${sale}`, { modo: "blind", oscura: true });
  } else await aviso(actor, i.name, l, { pag: s.pag });
  if (s.sesion) await i.update({ "system.usada": true });
  if (s.accion && turno().activo) await actuar(actor);
}
/** Aspiración: elimina una herida. Deber: elimina un estado (136-137). */
export async function motivarse(actor, cual) {
  const s = actor.system, no = actor.puedeMotivarse(); if (no) return void ui.notifications.warn(no);
  const doble = cual === "deber" && s.deber.marcada && !s.aspiracion.marcada && s.aptitud?.system.regla === "deberDoble";
  if (s[cual].marcada && !doble) return void ui.notifications.warn(cual === "deber" ? "Ya has usado tu deber. Lo recuperas con un progreso significativo." : "Ya has usado tu aspiración. La recuperas con un progreso significativo.");
  if (cual === "aspiracion" ? !s.heridas.value : !s.estados.size) return void ui.notifications.info(cual === "aspiracion" ? "No tienes heridas." : "No tienes ningún estado.");
  if (!await (await T()).curar(actor, { solo: cual === "aspiracion" ? "herida" : "estado", aliados: false, titulo: cual === "aspiracion" ? "Aspiración" : "Deber" })) return;
  return actor.update({ [`system.${doble ? "aspiracion" : cual}.marcada`]: true });
}
export async function usarRecurso(actor, i) {
  const s = i.system;
  if (s.clave === "mixtura-de-umbraespina") {
    const l = [...actor.system.estados]; if (!l.length) return void ui.notifications.info("No tienes ningún estado.");
    const v = await pregunta({ titulo: i.name, ok: "Beber", contenido: `<p>¿Qué estado ignoras durante la escena? Al acabar, sufrirás agotamiento.</p>${fichas("k", Object.fromEntries(l.map(k => [k, C.ESTADOS[k].label])), l[0])}` }); if (!v) return;
    const e = { nombre: i.name, don: "", valor: 0, dura: "escena", cond: "" };
    await actor.update({ "system.efectos": [...actor.toObject().system.efectos, { ...e, tipo: "ignora", que: v.k }, { ...e, tipo: "resaca", que: "agotamiento" }] });
  }
  await aviso(actor, i.name, s.texto, { pag: s.pag });
  if (s.consumible) await (s.cantidad > 1 ? i.update({ "system.cantidad": s.cantidad - 1 }) : i.delete());
}

/* ---------------- Ensueño (138-141) ---------------- */
export async function usarEnsueno(actor) {
  const s = actor.system, en = turno().activo;
  if (s.fuera) return void ui.notifications.warn(`${actor.name} está fuera de juego. Un aliado puede inyectarle una dosis.`);
  if (!s.ensueno) return void ui.notifications.warn("No te queda ensueño.");
  const { acto } = await T(), riesgoN = Math.min(3, acto());
  const v = await pregunta({ titulo: "Consumir ensueño", ok: "Consumir", icono: "fa-solid fa-syringe", tinta: tinta(actor), contenido: `<p>Cura todas las heridas y borra las marcas de la herencia y los dones. Crea adicción con ${riesgoN === 1 ? "un 1" : `un resultado de 1 a ${riesgoN}`}.</p>
    ${fichas("m", Object.fromEntries(Object.entries(C.METODOS).map(([k, m]) => [k, { html: `<b>${m.label}</b> 1d${m.dado}<small>${m.nota}</small>`, no: k === "inhalado" && en }])), en ? "inyectado" : "inhalado", { clase: "vb-largas" })}
    <label class="vb-campo"><span>Para (solo inyectado)</span><select name="a">${[actor, ...vilnacidos().filter(x => x !== actor)].map(x => `<option value="${x.uuid}">${foundry.utils.escapeHTML(x.name)}</option>`).join("")}</select></label>` });
  if (!v) return;
  const m = C.METODOS[v.m], a = v.m === "inyectado" ? fromUuidSync(v.a) : actor, r = await tira(`1d${m.dado}`), [n] = caras(r), cae = n <= riesgoN, l = [];
  await actor.update({ "system.ensueno": s.ensueno - 1 });
  const { sobre } = await import("./actor.mjs");
  if (v.m === "ingerido" && en) { await actor.update({ "system.ensuenoPendiente": true }); l.push("Hará efecto al final de la escena."); }
  else { await sobre("ensueno", a); l.push(`${a.name} cura todas sus heridas y borra todas sus marcas.`); }
  l.push(`Adicción: ${n} en 1d${m.dado}. ${cae ? `${a.name} gana 1 punto.` : "Sin consecuencias."}`);
  if (cae) await sobre("adiccion", a);
  await nota(actor, "nota", { titulo: `Ensueño ${m.label.toLowerCase()}`, lineas: l, pag: 139, oscura: true }, {}, { rolls: [r], modo: modoActual() });
  if (en && v.m !== "inhalado") await actuar(actor);
}
export async function fabricarEnsueno(actor) {
  const { acto, prueba } = await T();
  if (acto() < 2) return void ui.notifications.warn("Los reclutas no saben fabricar ensueño. Es un secreto de los Guardianes, desde el segundo acto.");
  return prueba(actor, actor.system.dados.razon > actor.system.dados.precision ? "razon" : "precision", { ensueno: true, dificultad: 4, titulo: "Fabricar ensueño" });
}
