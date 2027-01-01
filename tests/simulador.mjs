// Imitación mínima de Foundry para ejecutar el sistema fuera del navegador. Solo lo que usa este sistema.
import fs from "node:fs";
import Handlebars from "handlebars";
import { JSDOM } from "jsdom";
import { i18n, localize } from "./i18n-simulado.mjs";

const raiz = new URL("..", import.meta.url).pathname;
const { window } = new JSDOM("<!doctype html>");
const get = (o, r) => r.split(".").reduce((a, k) => a?.[k], o);
const set = (o, r, v) => { const p = r.split("."), u = p.pop(); let a = o; for (const k of p) a = a[k] ??= {}; a[u] = v; };
const esObj = v => v && typeof v === "object" && !Array.isArray(v);
const mezclar = (a, b) => { for (const [k, v] of Object.entries(b)) { if (k.includes(".")) { const e = {}; set(e, k, v); mezclar(a, e); } else if (esObj(v) && esObj(a[k])) mezclar(a[k], v); else a[k] = v; } return a; };
const clon = v => structuredClone(v);

class Campo { constructor(o = {}) { this.o = o; } inicial() { return clon(this.o.initial); } limpia(v) { return v === undefined ? this.inicial() : v; } }
class Numero extends Campo { limpia(v) { if (v === undefined) return this.inicial(); if (typeof v !== "number" || Number.isNaN(v)) throw new Error(`no es un número: ${JSON.stringify(v)}`); if ((this.o.min !== undefined && v < this.o.min) || (this.o.max !== undefined && v > this.o.max) || (this.o.integer && !Number.isInteger(v))) throw new Error(`fuera de rango: ${v}`); return v; } }
class Texto extends Campo { limpia(v) { v ??= this.inicial(); if (typeof v !== "string") throw new Error(`no es texto: ${JSON.stringify(v)}`); const c = this.o.choices?.(); if (c && !c.includes(v)) throw new Error(`opción no válida: ${v}`); return v; } }
class Esquema extends Campo { constructor(c) { super(); this.c = c; } limpia(v = {}) { for (const k of Object.keys(v)) if (!(k in this.c)) throw new Error(`campo desconocido: ${k}`); return Object.fromEntries(Object.entries(this.c).map(([k, f]) => { try { return [k, f.limpia(v[k])]; } catch (e) { throw new Error(`${k}: ${e.message}`); } })); } }
class Lista extends Campo { constructor(c) { super(); this.c = c; } limpia(v = []) { return v.map(x => this.c.limpia(x)); } }
class Objeto extends Campo { limpia(v = {}) { return v; } }
class TypeDataModel {}
class Coleccion extends Map {
  filter(f) { return [...this.values()].filter(f); } find(f) { return this.filter(f)[0]; } map(f) { return [...this.values()].map(f); } some(f) { return this.filter(f).length > 0; } reduce(f, i) { return [...this.values()].reduce(f, i); }
  get contents() { return [...this.values()]; } [Symbol.iterator]() { return this.values(); }
}
let cuenta = 0;
const nuevoId = () => `id${String(++cuenta).padStart(14, "0")}`;
const registro = new Map();
class Documento {
  constructor(d, padre = null) { this.id = d._id ?? nuevoId(); this.parent = padre; this._source = clon(d); this._source.flags ??= {}; this._source.system ??= {}; this._source.img ??= this.constructor.getDefaultArtwork?.(d).img; this.preparar(); registro.set(this.uuid, this); }
  get uuid() { return `${this.parent ? `${this.parent.uuid}.` : ""}${this.documentName}.${this.id}`; }
  get name() { return this._source.name; } get type() { return this._source.type; } get img() { return this._source.img; } get flags() { return this._source.flags; } get sort() { return 0; }
  get isOwner() { return game.user.isGM || this.dueno === game.user || !!this.parent?.isOwner; }
  getFlag(a, k) { return get(this.flags, `${a}.${k}`); } async setFlag(a, k, v) { return this.update({ [`flags.${a}.${k}`]: v }); } async unsetFlag(a, k) { delete this.flags[a]?.[k]; }
  toObject() { return clon(this._source); }
  preparar() { const M = CONFIG[this.documentName]?.dataModels?.[this.type]; if (!M) return; this._source.system = new Esquema(M.defineSchema()).limpia(this._source.system); this.system = Object.assign(new M(), clon(this._source.system)); this.system.parent = this; if (this.listo !== false) this.system.prepareDerivedData?.(); }
  async update(d) { if (!this.isOwner) throw new Error(`sin permiso: ${this.name}`); mezclar(this._source, clon(d)); this.preparar(); this.parent?.preparar?.(); return this; }
  async delete() { (this.parent?.items ?? game.messages).delete(this.id); this.parent?.preparar(); return this; }
}
class Item extends Documento { get documentName() { return "Item"; } get actor() { return this.parent; } sheet = { render() {} }; }
class Actor extends Documento {
  listo = false;
  constructor(d) { super({ ...d, items: undefined }); this.items = new Coleccion(); this.statuses = new Set(); this.listo = true; for (const i of d.items ?? []) this.#mete(i); this.preparar(); game.actors.set(this.id, this); }
  preparar() { if (this.items) super.preparar(); }
  get documentName() { return "Actor"; } sheet = { render() {} };
  #mete(i) { const x = new CONFIG.Item.documentClass(i, this); this.items.set(x.id, x); return x; }
  get itemTypes() { return Object.fromEntries(Object.keys(CONFIG.Item.dataModels).map(t => [t, this.items.filter(i => i.type === t)])); }
  getRollData() { return {}; }
  async createEmbeddedDocuments(_, l) { const r = l.map(i => this.#mete(i)); this.preparar(); return r; }
  async updateEmbeddedDocuments(_, l) { for (const { _id, ...d } of l) await this.items.get(_id).update(d); }
  async deleteEmbeddedDocuments(_, l) { l.forEach(i => this.items.delete(i)); this.preparar(); }
  async toggleStatusEffect(s, { active }) { if (!this.isOwner) throw new Error("sin permiso"); active ? this.statuses.add(s) : this.statuses.delete(s); this.preparar(); }
  getActiveTokens() { return this.ficha ? [this.ficha] : []; } get hasPlayerOwner() { return !!this.dueno; }
  static async create(d) { return new CONFIG.Actor.documentClass(d); }
}
class ChatMessage extends Documento {
  constructor(d) { super(d); this.author = game.user; this.speaker = d.speaker ?? {}; }
  get documentName() { return "ChatMessage"; } get isOwner() { return game.user.isGM || this.author === game.user; }
  static getSpeaker({ actor } = {}) { return { alias: actor?.name }; }
  static async create(d) { const m = new ChatMessage(d); game.messages.set(m.id, m); return m; }
  static applyRollMode() {}
}

/** Los hooks del director se ejecutan en su cliente. */
async function comoGM(f) { const u = game.user; game.user = director; try { await f(); } finally { game.user = u; } }
export const sim = { dados: [], respuestas: [], avisos: [], dialogos: [], espera: [] };
class Roll {
  constructor(f) { this.formula = f; }
  async evaluate() {
    this.dice = []; let expr = this.formula.replace(/(\d+)d(\d+)(x\d+)?/g, (_, n, c, x) => {
      const t = { faces: Number(c), results: [] };
      for (let i = 0; i < Number(n); i++) { let v; do { v = sim.dados.shift() ?? 1 + Math.floor(Math.random() * c); if (v > c) throw new Error(`dado ${v} en d${c}`); t.results.push({ result: v }); } while (x && v === Number(x.slice(1))); }
      this.dice.push(t); return t.results.reduce((s, r) => s + r.result, 0);
    });
    if (/[^\d+\-* ()]/.test(expr)) throw new Error(`fórmula no válida: ${this.formula}`);
    this.total = Function(`return ${expr}`)(); return this;
  }
}
export const director = { id: "gm", name: "Director", isGM: true, targets: new Set(), character: null };
export const jugador = { id: "pj", name: "Jugador", isGM: false, targets: new Set(), character: null };
class Hoja { constructor(d) { this.document = d; this.isEditable = true; this.element = null; } get item() { return this.document; } async _prepareContext() { return {}; } async _onRender() {} render() { return this; } async close() {} async _onDropItem(e, i) { return this.document.createEmbeddedDocuments("Item", [i.toObject()]); } }
const ajustes = new Map([["laminas", []], ["acto", 1], ["progresion", "actos"], ["detonantes", true], ["progresoVisible", false], ["reserva", []], ["retoActivo", ""], ["turno", { activo: false, n: 0, hechos: [], pasan: [] }]]);

Object.assign(globalThis, {
  document: window.document, FormData: window.FormData, Item, Actor, ChatMessage, Roll, Hooks: { on() {}, once() {} },
  fromUuidSync: u => registro.get(u) ?? null, fromUuid: async u => registro.get(u) ?? null,
  canvas: { tokens: { controlled: [] }, grid: { measurePath: ([a, b]) => ({ distance: Math.hypot(a.x - b.x, a.y - b.y) }) } },
  ui: { notifications: { warn: t => { sim.avisos.push(t); }, info: t => { sim.avisos.push(t); }, error: t => { sim.avisos.push(t); } } },
  CONFIG: { Actor: { dataModels: {} }, Item: { dataModels: {} }, Dice: { rollModes: { publicroll: "Pública", gmroll: "Privada para el DJ", blindroll: "Oculta para el DJ", selfroll: "Solo para mí" } }, sounds: {} },
  game: { user: director, combat: null, actors: new Coleccion(), items: new Coleccion(), messages: new Coleccion(), packs: new Map(), i18n, users: { activeGM: director }, settings: { get: (a, k) => (k === "rollMode" ? "publicroll" : clon(ajustes.get(k))), set: async (a, k, v) => { await new Promise(r => setTimeout(r, 1)); ajustes.set(k, v); } } },
  foundry: {
    abstract: { TypeDataModel }, data: { fields: { NumberField: Numero, StringField: Texto, BooleanField: Campo, HTMLField: Texto, SchemaField: Esquema, ArrayField: Lista, ObjectField: Objeto } },
    utils: { getProperty: get, debounce: f => f, deepClone: clon, mergeObject: mezclar, escapeHTML: s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])) },
    applications: {
      api: { DialogV2: { wait: async o => { sim.dialogos.push(o); const r = sim.respuestas.shift(); return typeof r === "function" ? r(o) : r ?? null; }, confirm: async () => true }, ApplicationV2: Hoja, HandlebarsApplicationMixin: B => B },
      sheets: { ActorSheetV2: Hoja, ItemSheetV2: Hoja }, ux: { TextEditor: { implementation: { enrichHTML: async v => v } } }, apps: {}, handlebars: { renderTemplate: async (r, d) => pintar(r.replace(/^systems\/vileborn\//, ""), d) }
    }
  }
});

const H = Handlebars.create();
H.registerHelper({ localize, lt: (a, b) => a < b, eq: (a, b) => a === b, gt: (a, b) => a > b, or: (...a) => a.slice(0, -1).some(Boolean), checked: v => (v ? "checked" : ""), numberFormat: (v, o) => (o.hash.sign && v >= 0 ? `+${v}` : `${v}`), selectOptions: (o, { hash }) => new H.SafeString(Object.entries(o).map(([k, v]) => `<option value="${k}" ${String(k) === String(hash.selected) ? "selected" : ""}>${v}</option>`).join("")) });
for (const p of ["parte-anillo", "parte-suelo", "chat-botones"]) H.registerPartial(`systems/vileborn/templates/${p}.hbs`, fs.readFileSync(`${raiz}templates/${p}.hbs`, "utf8"));
const cache = new Map();
export function pintar(ruta, datos) { if (!cache.has(ruta)) cache.set(ruta, H.compile(fs.readFileSync(raiz + ruta, "utf8"))); return cache.get(ruta)(datos, { allowProtoPropertiesByDefault: true, allowProtoMethodsByDefault: true }); }

export async function cargar() {
  const { VilnacidoData, RetoData, SecundarioData, ITEMS } = await import("../module/datos.mjs");
  const { VBActor, VBItem } = await import("../module/actor.mjs");
  CONFIG.Actor.documentClass = VBActor; CONFIG.Item.documentClass = VBItem; globalThis.Actor.implementation = VBActor;
  Object.assign(CONFIG.Actor.dataModels, { vilnacido: VilnacidoData, reto: RetoData, secundario: SecundarioData }); Object.assign(CONFIG.Item.dataModels, ITEMS);
  const m = {};
  for (const f of ["config", "reglas", "tarjetas", "tirada", "reto", "turno", "dones", "hojas", "creacion", "mesa", "objetos", "actor"]) Object.assign(m, await import(`../module/${f}.mjs`));
  // Lo que un jugador delega lo ejecuta el cliente de la Oscuridad.
  game.socket = { emit: (c, d) => { sim.espera.push(comoGM(() => m.alRecibir(d))); } };
  return m;
}
/** Pulsa un botón de una tarjeta como el usuario actual, por la misma vía que en el chat. */
export async function pulsar(B, mensaje, accion, cual = 0) {
  const li = ver(B, mensaje);
  const b = li.querySelectorAll(`[data-vb="${accion}"]`)[cual];
  if (!b) throw new Error(`sin botón ${accion} para ${game.user.name}: ${[...li.querySelectorAll("[data-vb]")].map(x => x.dataset.vb)}`);
  b.dispatchEvent(new window.Event("click", { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 40)); await Promise.all(sim.espera.splice(0));
}
export function ver(B, m) { const li = document.createElement("li"); li.innerHTML = m._source.content; B.prepararMensaje(m, li); return li; }
