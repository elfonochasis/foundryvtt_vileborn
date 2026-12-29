/** Mesa de la Oscuridad (solo director) y ventana de turnos (para todos). */
import * as C from "./config.mjs";
import { acto, pedirReaccion, tentar } from "./tirada.mjs";
import { elegirComplicacion, guardar, marcarReto } from "./reto.mjs";
import { actuar, iniciar, siguiente, terminar, turno } from "./turno.mjs";
import { aviso, campo, casilla, confirma, elegirVilnacido, fichas, miPersonaje, opciones, pregunta, retoActivo, tira, vilnacidos } from "./tarjetas.mjs";
const { ID, RUTA } = C, { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const pon = (k, v) => game.settings.set(ID, k, v), rapida = () => game.settings.get(ID, "progresion") === "rapida";

const ficha = a => { const s = a.system; return { uuid: a.uuid, id: a.id, nombre: a.name, img: a.prototypeToken?.texture?.src || a.img, clave: s.herencia?.system.clave, herencia: s.herencia?.name ?? "Sin herencia", heridas: [1, 2, 3].map(n => s.heridas.value >= n), fuera: s.fuera, estados: [...s.estados].map(k => ({ k, label: C.ESTADOS[k].label, nota: C.ESTADOS[k].nota, img: C.icono(`estado-${k}`) })), marcas: s.marcasTotal, adiccion: s.adiccion, ensueno: s.ensueno }; };

export class Mesa extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "vileborn-mesa", classes: [C.ID, "vb-hoja", "vb-mesa"], position: { width: 640, height: 820 }, window: { title: "Mesa de la Oscuridad", icon: "fa-solid fa-moon", resizable: true },
    actions: {
      abrir(ev, el) { return fromUuidSync(el.dataset.uuid)?.sheet.render({ force: true }); },
      acto(ev, el) { return cambiarActo(Number(el.dataset.n)); },
      reaccion() { return Mesa.reaccion(); },
      async complicar(ev, el) { const a = fromUuidSync(el.dataset.uuid); return a && elegirComplicacion(a, "Complicación"); },
      tentar(ev, el) { return tentar(fromUuidSync(el.dataset.uuid)); },
      async adiccion(ev, el) { const a = fromUuidSync(el.dataset.uuid); if (a.system.adiccion && await elegirComplicacion(a, "Abstinencia de ensueño")) return a.update({ "system.adiccion": a.system.adiccion - 1 }); },
      escena() { return finEscena(); }, sesion() { return finSesion(); }, mision() { return nuevaMision(); },
      turnos() { return turno().activo ? terminar() : iniciar(); }, turno() { return siguiente(); },
      progreso(ev, el) { return marcarReto(retoActivo(), Number(el.dataset.n)); },
      async usarReserva(ev, el) { const l = [...game.settings.get(ID, "reserva")], x = l[el.dataset.i], a = vilnacidos().find(v => v.name === x.contra) ?? await elegirVilnacido(x.de); if (a && await elegirComplicacion(a, x.de)) { l.splice(el.dataset.i, 1); return pon("reserva", l); } },
      quitarReserva(ev, el) { const l = [...game.settings.get(ID, "reserva")]; l.splice(el.dataset.i, 1); return pon("reserva", l); },
      destino() { return guardar("Destino escrito"); }, compendio(ev, el) { return game.packs.get(`${ID}.${el.dataset.pack}`)?.render({ force: true }); }
    }
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/mesa.hbs`, scrollable: [".vb-pagina"] } };
  async _prepareContext() {
    const n = acto(), r = retoActivo(), t = turno();
    return {
      actos: C.ACTOS.map((label, i) => ({ n: i + 1, label: rapida() ? `Experiencia ${i + 1}` : label, actual: i + 1 === n })), rapida: rapida(), reglasActo: [`Se guardan hasta ${n} ${n === 1 ? "dado" : "dados"} por prueba.`, `El ensueño crea adicción con ${n === 1 ? "un 1" : `1 a ${n}`}.`],
      grupo: vilnacidos().map(a => ({ ...ficha(a), hecho: t.hechos.includes(a.id) })), turno: t, segundo: n >= 2, reserva: game.settings.get(ID, "reserva").map((x, i) => ({ ...x, i })),
      reto: r && { uuid: r.uuid, nombre: r.name, cat: r.system.cat.label, infortunio: r.system.infortunio, valor: r.system.progreso.value, max: r.system.progreso.max, casillas: Array.from({ length: r.system.progreso.max }, (_, i) => ({ n: i + 1, puesta: i < r.system.progreso.value, roja: r.system.detonantes.some(d => d.casilla === i + 1) })) }
    };
  }
  static async reaccion() {
    const v = await pregunta({ titulo: "Pedir una reacción", ok: "Pedir", icono: "fa-solid fa-bolt", ancho: 500, contenido: `${fichas("enfoques", Object.fromEntries(Object.entries(C.ENFOQUES).map(([k, e]) => [k, e.label])), "voluntad", { tipo: "checkbox" })}
      <fieldset class="vb-grupo"><legend>Dificultad</legend>${fichas("dificultad", Object.fromEntries(Object.entries(C.DIFICULTADES).map(([n, t]) => [n, { html: `<b>${n}</b> ${t}` }])), 5, { clase: "vb-dificultad" })}</fieldset>
      <fieldset class="vb-grupo"><legend>Quien falle sufre</legend>${fichas("que", { ...Object.fromEntries(Object.entries(C.ESTADOS).map(([k, e]) => [k, e.label])), herida: "Una herida" }, [], { tipo: "checkbox" })}${casilla("elige", "Solo uno de ellos, a su elección")}</fieldset>
      ${campo("Quién reacciona", `<select name="quien">${opciones({ "": "Todos los vilnacidos", ...Object.fromEntries(vilnacidos().map(a => [a.uuid, a.name])) }, "")}</select>`)}${campo("Qué ocurre", `<input type="text" name="motivo" placeholder="Opcional">`)}` });
    if (!v?.enfoques) return;
    return pedirReaccion({ enfoques: [].concat(v.enfoques), dificultad: Number(v.dificultad), que: [].concat(v.que ?? []), elige: !!v.elige, motivo: v.motivo, quien: v.quien ? [v.quien] : null });
  }
}
/** Cambia de acto: al avanzar se recuperan los lazos (135) y cambian los dados que se guardan y el riesgo del ensueño. */
export async function cambiarActo(n) {
  const antes = acto(); if (n === antes) return;
  const lazos = n > antes && !rapida(); if (!await confirma(rapida() ? "El don de la experiencia" : `Acto ${n}: ${C.ACTOS[n - 1]}`, `Se guardarán hasta ${n} ${n === 1 ? "dado" : "dados"} por prueba y el ensueño creará adicción con ${n === 1 ? "un 1" : `1 a ${n}`}.${lazos ? " Todos recuperan sus lazos." : ""}`)) return;
  await pon("acto", n); if (lazos) for (const a of vilnacidos()) await a.nuevoActo();
  return aviso(null, rapida() ? "El don de la experiencia" : `Comienza el ${["primer", "segundo", "tercer"][n - 1]} acto: ${C.ACTOS[n - 1]}`, [`Desde ahora podéis guardar hasta ${n} ${n === 1 ? "dado" : "dados"} por prueba.`, lazos ? "Todos los lazos vuelven a estar disponibles." : ""], { oscura: true, pag: [184, 197, 205][n - 1] });
}
export async function finEscena() {
  const l = vilnacidos(), fuera = l.some(a => a.system.fuera);
  const v = await pregunta({ titulo: "Fin de la escena", ok: "Terminar", icono: "fa-solid fa-moon", contenido: `<p>Acaban los efectos que duran toda la escena y hace efecto el ensueño bebido durante los turnos.</p>${fuera ? casilla("volver", "No quedan amenazas inmediatas: quien esté fuera de juego vuelve", true) : ""}` }); if (!v) return;
  const lineas = []; for (const a of l) { const x = await a.finEscena({ volver: !!v.volver }); if (x.length) lineas.push(`${a.name}: ${x.join(" ")}`); }
  if (turno().activo) await terminar();
  return aviso(null, "Fin de la escena", lineas.length ? lineas : "Nadie tenía efectos pendientes.", { pag: 96 });
}
export async function finSesion() { if (!await confirma("Fin de la sesión", "Las aptitudes de una vez por sesión vuelven a estar disponibles.")) return; for (const a of vilnacidos()) await a.finSesion(); return aviso(null, "Fin de la sesión", "Las aptitudes de una vez por sesión vuelven a estar disponibles.", { pag: 95 }); }
/** En el segundo acto cada vilnacido empieza la misión con una dosis (197). */
export async function nuevaMision() { if (!await confirma("Nueva misión", "Cada vilnacido sin ensueño recibe una dosis.")) return; for (const a of vilnacidos()) if (!a.system.ensueno) await a.update({ "system.ensueno": 1 }); return aviso(null, "Nueva misión", "Cada vilnacido la empieza con una dosis de ensueño.", { pag: 197 }); }

/** Ventana de turnos: quién ha actuado, en qué estado está cada uno y, si la Oscuridad quiere, el progreso del reto. */
export class Turnos extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "vileborn-turnos", classes: [C.ID, "vb-hoja", "vb-turnos"], position: { width: 560, height: "auto", top: 70 }, window: { title: "Turnos", icon: "fa-solid fa-hourglass-half", minimizable: true },
    actions: {
      actua(ev, el) { const a = fromUuidSync(el.dataset.uuid); return a?.isOwner && actuar(a, el.dataset.pasa === "1"); }, abrir(ev, el) { const a = fromUuidSync(el.dataset.uuid); if (a?.isOwner) return a.sheet.render({ force: true }); },
      turno() { return siguiente(); }, fin() { return terminar(); }
    }
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/turnos.hbs` } };
  async _prepareContext() {
    const t = turno(), r = retoActivo(), ve = r && (game.user.isGM || game.settings.get(ID, "progresoVisible")), l = vilnacidos(), mio = miPersonaje();
    return { n: t.n, dj: game.user.isGM, todos: l.filter(a => !a.system.fuera).every(a => t.hechos.includes(a.id)), grupo: l.map(a => ({ ...ficha(a), hecho: t.hechos.includes(a.id), pasa: t.pasan.includes(a.id), mio: a.isOwner && (game.user.isGM || a === mio) && !t.hechos.includes(a.id) && !a.system.fuera })), reto: ve && { nombre: r.name, casillas: Array.from({ length: r.system.progreso.max }, (_, i) => ({ puesta: i < r.system.progreso.value })) } };
  }
}
let mesa, turnos;
export const abrirMesa = () => (mesa ??= new Mesa()).render({ force: true });
export const abrirTurnos = () => (turnos ??= new Turnos()).render({ force: true });
/** Se llama al cambiar un ajuste o un vilnacido. */
export const refrescar = foundry.utils.debounce(() => {
  if (mesa?.rendered) mesa.render();
  const t = turno(); if (t.activo) { if (turnos?.rendered) turnos.render(); else if (refrescar.visto !== true) abrirTurnos(); refrescar.visto = true; } else { refrescar.visto = false; if (turnos?.rendered) turnos.close(); }
}, 60);
/** Se tira en secreto o se elige: origen de la Oscuridad (208). */
export const origen = async () => aviso(null, "La Oscuridad es…", C.ORIGENES[(await tira("1d12")).total - 1], { modo: "gm", pag: 208, oscura: true });
