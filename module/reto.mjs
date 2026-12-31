/** Retos: progreso, detonantes, efectos y complicaciones. Todo lo ejecuta la Oscuridad. */
import * as C from "./config.mjs";
import { aviso, elegirVilnacido, enCola, fichas, pregunta, vilnacidos } from "./tarjetas.mjs";
const { ID } = C;
const T = () => import("./tirada.mjs");

/** Ejecuta las acciones de un efecto del dado oscuro o de un detonante. */
export async function efectoDeReto(reto, acciones, { actor = "", motivo = reto.name } = {}) {
  const { pedirReaccion, tentar, etiqueta } = await T(), ya = [];
  for (const x of acciones) {
    let quien = x.quien === "todos" ? vilnacidos().filter(a => !a.system.fuera) : x.quien === "actor" && fromUuidSync(actor) ? [fromUuidSync(actor)] : null;
    if (!quien) { const a = await elegirVilnacido(motivo, { lista: vilnacidos().filter(v => !v.system.fuera && !ya.includes(v)), texto: "¿Quién lo sufre?" }); if (!a) continue; quien = [a]; ya.push(a); }
    if (x.tipo === "reaccion") await pedirReaccion({ enfoques: x.enfoques, dificultad: x.dificultad, que: x.que, elige: x.elige, motivo, quien: x.quien === "todos" ? null : quien.map(a => a.uuid) });
    else if (x.tipo === "impulso") for (const a of quien) await tentar(a);
    else if (x.tipo === "cura") for (const a of quien) await a.curarHerida();
    else if (x.tipo === "reserva") for (const a of quien) await guardar(`Maldición: ${reto.name}`, a.name);
    else for (const a of quien) {
      if (x.elige) await aviso(a, motivo, "Elige qué sufres.", { botones: x.que.map(q => ({ accion: "sufrir", texto: `Sufrir ${etiqueta(q)}`, para: "dueno", una: true, uuid: a.uuid, que: [q], motivo })) });
      else for (const q of x.que) await a.sufrir(q, { motivo });
    }
  }
}
/** Marca éxitos casilla a casilla y activa los detonantes por el camino (216). */
export async function marcarReto(reto, n, { mundano = false, actor = "" } = {}) {
  const d = reto.toObject().system, antes = d.progreso.value, hasta = Math.max(0, Math.min(d.progreso.max, antes + n)), saltan = [];
  for (const x of d.detonantes) if (n > 0 && !x.activado && x.casilla > antes && x.casilla <= hasta) { x.activado = true; saltan.push(x); }
  if (n < 0) for (const x of d.detonantes) if (x.casilla > hasta) x.activado = false;
  await reto.update({ "system.progreso.value": hasta, "system.detonantes": d.detonantes, "system.mundanos": Math.max(0, Math.min(hasta, d.mundanos + (mundano ? hasta - antes : 0))) });
  for (const x of saltan) {
    await aviso(reto, `Detonante ${x.casilla}`, [x.texto, cambio(x.cambia)], { pag: d.pag, oscura: true });
    if (game.settings.get(ID, "detonantes")) await efectoDeReto(reto, x.acciones, { actor });
  }
  if (hasta >= d.progreso.max && antes < d.progreso.max) await aviso(reto, "Reto superado", `${reto.name}: ${d.progreso.max} éxitos.`);
}
export function cambio(c) {
  if (!c) return "";
  const l = Object.keys(C.ENFOQUES).filter(k => c[k]).map(k => `${C.ENFOQUES[k].label.toLowerCase()} ${c.fija ? "pasa a " : ""}+${c[k]}`);
  if (c.todos) l.push(`${c.cond ? c.cond.toLowerCase() : "todas las pruebas"} +${c.todos}`);
  return l.length ? `Dificultad: ${l.join(", ")}.` : "";
}
/** Los bestiales se curan al final de cada turno lo que no es plata, don ni herencia (231). */
export async function regenerar(reto) {
  const s = reto.system; if (!s.regenera || !s.mundanos || s.superado) return;
  const n = s.mundanos; await reto.update({ "system.progreso.value": Math.max(0, s.progreso.value - n), "system.mundanos": 0 });
  return aviso(reto, "Regeneración", `Se cura ${n === 1 ? "una herida causada" : `${n} heridas causadas`} por armas normales.`, { pag: 231, oscura: true });
}
export async function reiniciar(reto) { return reto.update({ "system.progreso.value": 0, "system.mundanos": 0, "system.detonantes": reto.toObject().system.detonantes.map(d => ({ ...d, activado: false })) }); }

/** Aplica una complicación a un vilnacido (109). Devuelve true si se ha gastado. */
export async function imponer(actor, que, { nota = "" } = {}) {
  if (que === "impulso") { (await T()).tentar(actor); return true; }
  if (que === "intensidad") { const v = await pregunta({ titulo: "Aumentar la intensidad", ok: "Contarlo", contenido: `<p>Ocurre algo que empeora la escena: refuerzos, un obstáculo nuevo, una relación que se tuerce…</p><label class="vb-campo"><span>Qué ocurre</span><input type="text" name="q" autofocus></label>` }); if (!v) return false; await aviso(null, "La escena se complica", v.q || "Algo empeora.", { oscura: true, pag: 109 }); return true; }
  await actor.sufrir(que, { motivo: nota || "Complicación" }); return true;
}
/** La Oscuridad elige una complicación para alguien, por ejemplo al gastar adicción. */
export async function elegirComplicacion(actor, titulo) {
  const v = await pregunta({ titulo, ok: "Imponer", icono: "fa-solid fa-droplet", contenido: `<p>${actor.name} sufre:</p>${fichas("q", { ...Object.fromEntries(Object.entries(C.ESTADOS).map(([k, e]) => [k, e.label])), herida: "Herida", impulso: "Despertar su impulso", intensidad: "Aumentar la intensidad" }, "herida")}` });
  return v ? imponer(actor, v.q, { nota: titulo }) : false;
}
/** Complicaciones que la Oscuridad guarda para después (237, 239, 240). */
export const guardar = (de, contra = "") => enCola("reserva", async () => {
  const l = game.settings.get(ID, "reserva");
  if (de === "Destino escrito" && l.filter(x => x.de === de).length >= 3) return void ui.notifications.warn("Ya hay 3 complicaciones guardadas, el máximo de Destino escrito.");
  await game.settings.set(ID, "reserva", [...l, { de, contra }]); ui.notifications.info("Complicación guardada en la mesa de la Oscuridad."); return true;
});
/** Quita de la reserva una complicación ya usada o descartada. */
export const soltar = x => enCola("reserva", () => { const l = [...game.settings.get(ID, "reserva")], i = l.findIndex(y => y.de === x?.de && y.contra === x.contra); if (i >= 0) { l.splice(i, 1); return game.settings.set(ID, "reserva", l); } });
