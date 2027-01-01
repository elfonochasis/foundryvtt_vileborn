/** Mesa de la Oscuridad (solo director) y ventana de turnos (para todos). */
import * as C from "./config.mjs";
import { acto, pedirReaccion, tentar } from "./tirada.mjs";
import { elegirComplicacion, guardar, marcarReto, soltar } from "./reto.mjs";
import { actuar, iniciar, siguiente, terminar, turno } from "./turno.mjs";
import { aviso, campo, casilla, confirma, elegirVilnacido, fichas, miPersonaje, opciones, pregunta, retoActivo, tira, vilnacidos } from "./tarjetas.mjs";
import { t as tr } from "./i18n.mjs";
const { ID, RUTA } = C, { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const pon = (k, v) => game.settings.set(ID, k, v), rapida = () => game.settings.get(ID, "progresion") === "rapida";

const ficha = a => { const s = a.system; return { uuid: a.uuid, id: a.id, nombre: a.name, img: a.prototypeToken?.texture?.src || a.img, clave: s.herencia?.system.clave, herencia: s.herencia?.name ?? tr("vileborn.UI.SinHerencia"), heridas: [1, 2, 3].map(n => s.heridas.value >= n), fuera: s.fuera, estados: [...s.estados].map(k => ({ k, label: C.ESTADOS[k].label, nota: C.ESTADOS[k].nota, img: C.icono(`estado-${k}`) })), marcas: s.marcasTotal, adiccion: s.adiccion, ensueno: s.ensueno }; };

export class Mesa extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "vileborn-mesa", classes: [C.ID, "vb-hoja", "vb-mesa"], position: { width: 640, height: 820 }, window: { title: "vileborn.UI.MesaDeLaOscuridad", icon: "fa-solid fa-moon", resizable: true },
    actions: {
      abrir(ev, el) { return fromUuidSync(el.dataset.uuid)?.sheet.render({ force: true }); },
      acto(ev, el) { return cambiarActo(Number(el.dataset.n)); },
      reaccion() { return Mesa.reaccion(); },
      async complicar(ev, el) { const a = fromUuidSync(el.dataset.uuid); return a && elegirComplicacion(a, tr("vileborn.UI.Complicacion")); },
      tentar(ev, el) { return tentar(fromUuidSync(el.dataset.uuid)); },
      async adiccion(ev, el) { const a = fromUuidSync(el.dataset.uuid); if (a.system.adiccion && await elegirComplicacion(a, tr("vileborn.UI.AbstinenciaDeEnsueno"))) return a.update({ "system.adiccion": a.system.adiccion - 1 }); },
      escena() { return finEscena(); }, sesion() { return finSesion(); }, mision() { return nuevaMision(); },
      turnos() { return turno().activo ? terminar() : iniciar(); }, turno() { return siguiente(); },
      progreso(ev, el) { return marcarReto(retoActivo(), Number(el.dataset.n)); },
      async usarReserva(ev, el) { const x = game.settings.get(ID, "reserva")[el.dataset.i], a = vilnacidos().find(v => v.name === x.contra) ?? await elegirVilnacido(x.de); if (a && await elegirComplicacion(a, x.de)) return soltar(x); },
      quitarReserva(ev, el) { return soltar(game.settings.get(ID, "reserva")[el.dataset.i]); },
      destino() { return guardar(tr("vileborn.UI.DestinoEscrito")); }, compendio(ev, el) { return game.packs.get(`${ID}.${el.dataset.pack}`)?.render({ force: true }); }
    }
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/mesa.hbs`, scrollable: [""] } };
  async _prepareContext() {
    const n = acto(), r = retoActivo(), t = turno();
    return {
      actos: C.ACTOS.map((label, i) => ({ n: i + 1, label: rapida() ? tr("vileborn.UI.ExperienciaP", { p: i + 1 }) : label, actual: i + 1 === n })), rapida: rapida(), reglasActo: [tr("vileborn.UI.SeGuardanHastaNPPor", { n, p: n === 1 ? tr("vileborn.UI.Dado") : tr("vileborn.UI.Dados") }), tr("vileborn.UI.ElEnsuenoCreaAdiccionConP", { p: n === 1 ? tr("vileborn.UI.Un1") : `1 a ${n}` })],
      grupo: vilnacidos().map(a => ({ ...ficha(a), hecho: t.hechos.includes(a.id) })), turno: t, segundo: n >= 2, reserva: game.settings.get(ID, "reserva").map((x, i) => ({ ...x, i })),
      reto: r && { uuid: r.uuid, nombre: r.name, cat: r.system.cat.label, infortunio: r.system.infortunio, valor: r.system.progreso.value, max: r.system.progreso.max, casillas: Array.from({ length: Math.min(200, r.system.progreso.max) }, (_, i) => ({ n: i + 1, puesta: i < r.system.progreso.value, roja: r.system.detonantes.some(d => d.casilla === i + 1) })) }
    };
  }
  static async reaccion() {
    const v = await pregunta({ titulo: tr("vileborn.UI.PedirUnaReaccion"), ok: "Pedir", icono: "fa-solid fa-bolt", ancho: 500, contenido: `${fichas("enfoques", Object.fromEntries(Object.entries(C.ENFOQUES).map(([k, e]) => [k, e.label])), "voluntad", { tipo: "checkbox" })}
      <fieldset class="vb-grupo"><legend>${tr("vileborn.UI.Dificultad")}</legend>${fichas("dificultad", Object.fromEntries(Object.entries(C.DIFICULTADES).map(([n, t]) => [n, { html: `<b>${n}</b> ${t}` }])), 5, { clase: "vb-dificultad" })}</fieldset>
      <fieldset class="vb-grupo"><legend>${tr("vileborn.UI.QuienFalleSufre")}</legend>${fichas("que", { ...Object.fromEntries(Object.entries(C.ESTADOS).map(([k, e]) => [k, e.label])), herida: tr("vileborn.UI.UnaHerida2") }, [], { tipo: "checkbox" })}${casilla("elige", tr("vileborn.UI.SoloUnoDeEllosASu"))}</fieldset>
      ${campo(tr("vileborn.UI.QuienReacciona"), `<select name="quien">${opciones({ "": tr("vileborn.UI.TodosLosVilnacidos"), ...Object.fromEntries(vilnacidos().map(a => [a.uuid, a.name])) }, "")}</select>`)}${campo(tr("vileborn.UI.QueOcurre"), `<input type="text" name="motivo" placeholder="${tr("vileborn.UI.Opcional")}">`)}` });
    if (!v?.enfoques) return;
    return pedirReaccion({ enfoques: [].concat(v.enfoques), dificultad: Number(v.dificultad), que: [].concat(v.que ?? []), elige: !!v.elige, motivo: v.motivo, quien: v.quien ? [v.quien] : null });
  }
}
/** Cambia de acto: al avanzar se recuperan los lazos (135) y cambian los dados que se guardan y el riesgo del ensueño. */
export async function cambiarActo(n) {
  const antes = acto(); if (n === antes) return;
  const lazos = n > antes && !rapida(); if (!await confirma(rapida() ? tr("vileborn.UI.ElDonDeLaExperiencia") : tr("vileborn.UI.ActoNP", { n, p: C.ACTOS[n - 1] }), tr("vileborn.UI.SeGuardaranHastaNPPor", { n, p: n === 1 ? tr("vileborn.UI.Dado") : tr("vileborn.UI.Dados"), p2: n === 1 ? tr("vileborn.UI.Un1") : `1 a ${n}`, p3: lazos ? tr("vileborn.UI.TodosRecuperanSusLazos") : "" }))) return;
  await pon("acto", n); if (lazos) for (const a of vilnacidos()) await a.nuevoActo();
  return aviso(null, rapida() ? tr("vileborn.UI.ElDonDeLaExperiencia") : tr("vileborn.UI.ComienzaElPActoP2", { p: ["primer", "segundo", "tercer"][n - 1], p2: C.ACTOS[n - 1] }), [tr("vileborn.UI.DesdeAhoraPodeisGuardarHastaN", { n, p: n === 1 ? tr("vileborn.UI.Dado") : tr("vileborn.UI.Dados") }), lazos ? tr("vileborn.UI.TodosLosLazosVuelvenAEstar") : ""], { oscura: true, pag: [184, 197, 205][n - 1] });
}
export async function finEscena() {
  const l = vilnacidos(), fuera = l.some(a => a.system.fuera);
  const v = await pregunta({ titulo: tr("vileborn.UI.FinDeLaEscena"), ok: "Terminar", icono: "fa-solid fa-moon", contenido: `<p>${tr("vileborn.UI.AcabanLosEfectosQueDuranToda")}</p>${fuera ? casilla("volver", tr("vileborn.UI.NoQuedanAmenazasInmediatasQuienEste"), true) : ""}` }); if (!v) return;
  const lineas = []; for (const a of l) { const x = await a.finEscena({ volver: !!v.volver }); if (x.length) lineas.push(`${a.name}: ${x.join(" ")}`); }
  if (turno().activo) await terminar();
  return aviso(null, tr("vileborn.UI.FinDeLaEscena"), lineas.length ? lineas : tr("vileborn.UI.NadieTeniaEfectosPendientes"), { pag: 96 });
}
export async function finSesion() { if (!await confirma(tr("vileborn.UI.FinDeLaSesion"), tr("vileborn.UI.LasAptitudesDeUnaVezPor"))) return; for (const a of vilnacidos()) await a.finSesion(); return aviso(null, tr("vileborn.UI.FinDeLaSesion"), tr("vileborn.UI.LasAptitudesDeUnaVezPor"), { pag: 95 }); }
/** En el segundo acto cada vilnacido empieza la misión con una dosis (197). */
export async function nuevaMision() { if (!await confirma(tr("vileborn.UI.NuevaMision"), tr("vileborn.UI.CadaVilnacidoSinEnsuenoRecibeUna"))) return; for (const a of vilnacidos()) if (!a.system.ensueno) await a.update({ "system.ensueno": 1 }); return aviso(null, tr("vileborn.UI.NuevaMision"), tr("vileborn.UI.CadaVilnacidoLaEmpiezaConUna"), { pag: 197 }); }

/** Ventana de turnos: quién ha actuado, en qué estado está cada uno y, si la Oscuridad quiere, el progreso del reto. */
export class Turnos extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "vileborn-turnos", classes: [C.ID, "vb-hoja", "vb-turnos"], position: { width: 560, height: "auto", top: 70 }, window: { title: "vileborn.UI.Turnos", icon: "fa-solid fa-hourglass-half", minimizable: true },
    actions: {
      actua(ev, el) { const a = fromUuidSync(el.dataset.uuid); return a?.isOwner && actuar(a, el.dataset.pasa === "1"); }, abrir(ev, el) { const a = fromUuidSync(el.dataset.uuid); if (a?.isOwner) return a.sheet.render({ force: true }); },
      turno() { return siguiente(); }, fin() { return terminar(); }
    }
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/turnos.hbs` } };
  async _prepareContext() {
    const t = turno(), r = retoActivo(), ve = r && (game.user.isGM || game.settings.get(ID, "progresoVisible")), l = vilnacidos(), mio = miPersonaje();
    return { n: t.n, dj: game.user.isGM, todos: l.filter(a => !a.system.fuera).every(a => t.hechos.includes(a.id)), grupo: l.map(a => ({ ...ficha(a), hecho: t.hechos.includes(a.id), pasa: t.pasan.includes(a.id), mio: a.isOwner && (game.user.isGM || a === mio) && !t.hechos.includes(a.id) && !a.system.fuera })), reto: ve && { nombre: r.name, casillas: Array.from({ length: Math.min(200, r.system.progreso.max) }, (_, i) => ({ puesta: i < r.system.progreso.value })) } };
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
export const origen = async () => aviso(null, tr("vileborn.UI.LaOscuridadEs"), C.ORIGENES[(await tira("1d12")).total - 1], { modo: "gm", pag: 208, oscura: true });
