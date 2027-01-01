/** Creación guiada de un vilnacido (24-91). */
import * as C from "./config.mjs";
import { DISTINTIVOS, NOMBRES, SUCESOS, TRASFONDOS } from "./trasfondos.mjs";
import { HERENCIAS } from "./herencias.mjs";
import { itemAptitud, itemDon, itemHerencia, itemTrasfondo } from "./objetos.mjs";
import { enfoquesDe, tamano } from "./reglas.mjs";
import { medirMarea } from "./hojas.mjs";
import { completarLazos } from "./actor.mjs";
import { tira } from "./tarjetas.mjs";
import { hay, lamina, retratoDe } from "./laminas.mjs";
import { t as tr } from "./i18n.mjs";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const uno = async l => l[(await tira(`1d${l.length}`)).total - 1];

export class Creacion extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(actor, o = {}) { super(o); this.actor = actor; this.e = { paso: 0, trasfondo: "", aptitud: null, herencia: "", don: null, pT: "", eT: "", pH: "", eH: "", libre: false, sube: [], nombre: /^(vilnacido|nuevo|new|actor)/i.test(actor.name) ? "" : actor.name, rasgo: "", suceso: "", lema: "" }; }
  static DEFAULT_OPTIONS = {
    id: "vileborn-creacion", classes: [C.ID, "vb-hoja", "vb-creacion"], position: { width: 920, height: 860 }, window: { title: "vileborn.UI.CrearVilnacido", icon: "fa-solid fa-moon", resizable: true },
    actions: {
      paso(ev, el) { this.e.paso = Number(el.dataset.n); return this.render(); },
      elige(ev, el) { return this.elige(el.dataset.q, el.dataset.v); },
      sube(ev, el) { const l = this.e.sube, k = el.dataset.k; if (l.length < 4 && l.filter(x => x === k).length < 2) l.push(k); return this.render(); },
      baja(ev, el) { const i = this.e.sube.lastIndexOf(el.dataset.k); if (i >= 0) this.e.sube.splice(i, 1); return this.render(); },
      libre() { this.e.libre = !this.e.libre; return this.render(); },
      azar(ev, el) { return this.azar(el.dataset.q); }, todo() { return this.azarTodo(); }, terminar() { return this.terminar(); }
    }
  };
  static PARTS = { hoja: { template: `${C.RUTA}/templates/creacion.hbs`, scrollable: [""] } };

  elige(q, v) {
    const e = this.e, cambia = e[q] !== v; e[q] = ["aptitud", "don"].includes(q) ? Number(v) : v;
    if (cambia && q === "trasfondo") Object.assign(e, { aptitud: null, pT: "", eT: "" });
    if (cambia && q === "herencia") Object.assign(e, { don: null, pH: "", eH: "" });
    return this.render();
  }
  async azar(q) {
    const e = this.e, T = TRASFONDOS[e.trasfondo], H = HERENCIAS[e.herencia];
    if (q === "trasfondo") return this.elige(q, await uno(Object.keys(TRASFONDOS))); if (q === "herencia") return this.elige(q, await uno(Object.keys(HERENCIAS)));
    if (q === "don") { let n; do n = (await tira("1d10")).total; while (n === 10); e.don = n - 1; }
    if (q === "nombre") e.nombre = `${await uno([...NOMBRES.Masculinos, ...NOMBRES.Femeninos, ...NOMBRES.Neutros])} ${await uno(NOMBRES.Apellidos)}`;
    if (q === "rasgo") e.rasgo = await uno(await uno(Object.values(DISTINTIVOS))); if (q === "suceso") e.suceso = await uno(await uno(Object.values(SUCESOS)));
    if (q === "aptitud" && T) e.aptitud = (await tira("1d4")).total - 1;
    if (q === "palabrasT" && T) Object.assign(e, { pT: await uno(T.personalidad), eT: await uno(T.entrenamiento) });
    if (q === "palabrasH" && H) Object.assign(e, { pH: await uno(H.personalidad.filter(p => p !== e.pT)), eH: await uno(H.entrenamiento.filter(p => p !== e.eT)) });
    return this.render();
  }
  async azarTodo() { for (const q of ["trasfondo", "aptitud", "palabrasT", "herencia", "don", "palabrasH", "nombre", "rasgo", "suceso"]) await this.azar(q); this.e.paso = 2; return this.render(); }
  get enfoques() { const e = this.e; if (!e.libre) return enfoquesDe(TRASFONDOS[e.trasfondo]?.enfoques ?? [], HERENCIAS[e.herencia]?.enfoques ?? []); return Object.fromEntries(Object.keys(C.ENFOQUES).map(k => [k, tamano(6, e.sube.filter(x => x === k).length)])); }
  get faltan() { const e = this.e; return [[!e.trasfondo, "trasfondo"], [e.aptitud === null, "aptitud"], [!e.pT || !e.eT, tr("vileborn.UI.RasgosDelTrasfondo")], [!e.herencia, "herencia"], [e.don === null, "don"], [!e.pH || !e.eH, tr("vileborn.UI.RasgosDeLaHerencia")], [e.libre && e.sube.length < 4, tr("vileborn.UI.AumentosDeEnfoque")], [!e.nombre, "nombre"]].filter(([x]) => x).map(([, t]) => t); }

  async _prepareContext() {
    const e = this.e, T = TRASFONDOS[e.trasfondo], H = HERENCIAS[e.herencia], nom = k => C.ENFOQUES[k].label, f = this.faltan;
    const palabras = (l, q) => l.map(t => ({ t, q, puesta: e[q] === t }));
    return {
      e, paso: { [e.paso]: true }, pasos: [tr("vileborn.UI.Trasfondo"), tr("vileborn.UI.HerenciaOscura"), tr("vileborn.UI.ToquesFinales")].map((label, n) => ({ n, label, actual: n === e.paso, hecho: [e.trasfondo && e.aptitud !== null && e.pT && e.eT, e.herencia && e.don !== null && e.pH && e.eH, !f.length][n] })), clave: e.herencia,
      trasfondos: Object.entries(TRASFONDOS).map(([k, t]) => ({ k, label: t.label, lema: t.lema, enfoques: t.enfoques.map(nom).join(" y "), img: hay(`tras-${k}`) ? lamina(`tras-${k}`) : C.icono(`tras-${k}`), manual: hay(`tras-${k}`), puesto: k === e.trasfondo })),
      herencias: Object.entries(HERENCIAS).map(([k, h]) => ({ k, label: h.label, lema: h.lema, enfoques: h.enfoques.map(nom).join(" y "), img: hay(`her-${k}`) ? lamina(`her-${k}`) : `${C.RUTA}/assets/arte/her-${k}.webp`, puesto: k === e.herencia })),
      T: T && { ...T, aptitudes: T.aptitudes.map((a, i) => ({ ...a, i, puesta: i === e.aptitud })), personalidad: palabras(T.personalidad, "pT"), entrenamiento: palabras(T.entrenamiento, "eT") },
      H: H && { ...H, dones: H.dones.map((d, i) => ({ ...d, i, n: i + 1, puesto: i === e.don })), personalidad: palabras(H.personalidad, "pH"), entrenamiento: palabras(H.entrenamiento, "eH") },
      enfoques: Object.entries(this.enfoques).map(([k, d]) => ({ k, label: nom(k), d })), quedan: 4 - e.sube.length, faltan: f.join(", "), listo: !f.length, distintivos: Object.values(DISTINTIVOS).flat(), sucesos: Object.values(SUCESOS).flat(),
      nombres: Object.entries(NOMBRES).filter(([k]) => k !== "Apellidos").flatMap(([, l]) => l)
    };
  }
  async _onRender(ctx, o) {
    await super._onRender?.(ctx, o); medirMarea(this);
    this.element.querySelectorAll("[data-e]").forEach(i => i.addEventListener("change", ev => { ev.stopPropagation(); this.e[i.dataset.e] = i.value.trim(); setTimeout(() => this.rendered && this.render(), 250); })); // la espera deja terminar el clic que ha quitado el foco
  }
  datos() {
    const e = this.e, r = retratoDe("vilnacido", e.herencia);
    return {
      actor: { name: e.nombre, img: r.img, prototypeToken: { name: e.nombre, texture: { src: r.ficha } }, system: { enfoques: this.enfoques, personalidad: [e.pT, e.pH].filter(Boolean), entrenamiento: [e.eT, e.eH].filter(Boolean), rasgo: e.rasgo, suceso: e.suceso, lema: e.lema, creado: true, marcas: 0, avances: [{}, {}, {}] } },
      items: [itemTrasfondo(e.trasfondo), itemAptitud(e.trasfondo, e.aptitud), itemHerencia(e.herencia), itemDon(e.herencia, e.don)]
    };
  }
  async terminar() {
    if (this.faltan.length) return void ui.notifications.warn(tr("vileborn.UI.FaltaElegirP", { p: this.faltan.join(", ") }));
    const { actor: d, items } = this.datos(), a = this.actor, viejos = a.items.filter(i => i.type !== "recurso").map(i => i.id);
    if (viejos.length) await a.deleteEmbeddedDocuments("Item", viejos);
    await a.createEmbeddedDocuments("Item", items); await a.update(d);
    if (!a.system.lazos.length) await completarLazos(a, false);
    await this.close(); return a.sheet.render({ force: true });
  }
}
