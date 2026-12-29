import * as C from "./config.mjs";
import { tamano } from "./reglas.mjs";
const { NumberField: Num, StringField: Str, BooleanField: Bool, HTMLField: Html, SchemaField: Sch, ArrayField: Arr } = foundry.data.fields;
const { TypeDataModel } = foundry.abstract;
const num = (initial = 0, min = 0, max) => new Num({ required: true, nullable: false, integer: true, initial, min, ...(max === undefined ? {} : { max }) });
const str = (initial = "") => new Str({ required: true, blank: true, initial });
const bool = (initial = false) => new Bool({ initial });
const html = () => new Html({ required: true, blank: true, initial: "" });
const lista = c => new Arr(c);
const porEnfoque = f => Object.fromEntries(Object.keys(C.ENFOQUES).map(k => [k, f()]));
const mod = () => ({ tipo: str("bono"), que: str("todos"), valor: num(0, -10, 10), dura: str("escena"), cond: str() });
const base = () => ({ clave: str(), texto: str(), descripcion: html(), pag: num() });
const accion = () => new Sch({ tipo: str("reaccion"), enfoques: lista(str()), dificultad: num(5, 0, 12), que: lista(str()), quien: str("todos"), elige: bool() });

export class VilnacidoData extends TypeDataModel {
  static defineSchema() {
    return {
      lema: str(), enfoques: new Sch(porEnfoque(() => num(6, 6, 10))), personalidad: lista(str()), entrenamiento: lista(str()),
      marcas: num(0, 0, 3), heridas: new Sch({ value: num(0, 0, 4), max: num(4, 4, 4), textos: lista(str()) }),
      aspiracion: new Sch({ texto: str(), marcada: bool() }), deber: new Sch({ texto: str(), marcada: bool() }),
      lazos: lista(new Sch({ uuid: str(), nombre: str(), valor: num(4, 0, 10), usos: num(0, 0, 2) })),
      avances: lista(new Sch(Object.fromEntries(Object.keys(C.MEJORAS).map(k => [k, bool()])))),
      ensueno: num(), adiccion: num(), ensuenoPendiente: bool(), creado: bool(),
      efectos: lista(new Sch({ nombre: str(), don: str(), ...mod() })), rasgo: str(), suceso: str(), notas: html()
    };
  }
  prepareDerivedData() {
    const a = this.parent, de = t => a.items?.filter(i => i.type === t) ?? [];
    this.dones = de("don"); this.herencia = de("herencia")[0] ?? null; this.trasfondo = de("trasfondo")[0] ?? null; this.aptitud = de("aptitud")[0] ?? null;
    const marcados = this.dones.filter(d => d.system.marcado);
    /** Todo lo que cambia las tiradas ahora mismo. */
    this.mods = [
      ...de("aptitud").flatMap(i => i.system.mods.map(m => ({ ...m, origen: i.name }))),
      ...marcados.flatMap(i => i.system.mods.filter(m => m.dura === "marca").map(m => ({ ...m, origen: i.name }))),
      ...this.efectos.map((m, i) => ({ ...m, origen: m.nombre, i }))
    ];
    const conjunto = t => new Set(this.mods.filter(m => m.tipo === t).map(m => m.que));
    this.ignora = conjunto("ignora"); this.inmune = conjunto("inmune"); this.bloquea = conjunto("bloquea");
    this.estados = new Set(Object.keys(C.ESTADOS).filter(k => a.statuses?.has(k)));
    this.dados = Object.fromEntries(Object.entries(this.enfoques).map(([k, v]) => [k, tamano(v, this.mods.filter(m => m.tipo === "tamano" && m.que === k).reduce((s, m) => s + m.valor, 0))]));
    this.marcasDones = marcados.length; this.marcasTotal = this.marcas + marcados.length;
    this.subrayados = new Set(marcados.map(d => d.system.rasgo).filter(Boolean));
    this.fuera = this.heridas.value >= 4;
    this.usosLazo = de("aptitud").some(i => i.system.regla === "lazosDobles") ? 2 : 1;
  }
}
export class RetoData extends TypeDataModel {
  static defineSchema() {
    return {
      clave: str(), categoria: str("otro"), texto: str(), pag: num(), progreso: new Sch({ value: num(0, 0), max: num(5, 1, 30) }), mundanos: num(),
      dificultades: new Sch(porEnfoque(() => num(0, -5, 9))),
      oscuro: lista(new Sch({ min: num(8, 1, 12), texto: str(), acciones: lista(accion()) })),
      detonantes: lista(new Sch({ casilla: num(1, 1, 30), texto: str(), acciones: lista(accion()), activado: bool(), cambia: new Sch({ ...porEnfoque(() => num(0, -9, 9)), todos: num(0, -9, 9), fija: bool(), cond: str() }) })),
      complicaciones: lista(str()), reglas: lista(str()), notas: html()
    };
  }
  prepareDerivedData() {
    this.cat = C.CATEGORIAS[this.categoria] ?? C.CATEGORIAS.otro;
    this.vilipendiado = this.categoria !== "otro"; this.infortunio = this.categoria === "maldito"; this.regenera = this.categoria === "bestial";
    this.superado = this.progreso.value >= this.progreso.max;
  }
}
export class SecundarioData extends TypeDataModel {
  static defineSchema() { return { clave: str(), grupo: str(), texto: str(), papel: str(), interpretacion: str(), pag: num(), notas: html() }; }
}
class Trasfondo extends TypeDataModel {
  static defineSchema() { return { ...base(), enfoques: lista(str()), personalidad: lista(str()), entrenamiento: lista(str()), impulso: str(), marcas: lista(str()) }; }
}
class Aptitud extends TypeDataModel {
  static defineSchema() {
    return { ...base(), trasfondo: str(), sesion: bool(), usada: bool(), accion: bool(), exito: new Sch({ enfoque: str(), coste: str() }), resiste: str(), regla: str(),
      tirada: new Sch({ par: str(), impar: str(), oculta: bool() }), mods: lista(new Sch(mod())) };
  }
}
class Don extends TypeDataModel {
  static defineSchema() {
    return { ...base(), herencia: str(), numero: num(0, 0, 10), marcado: bool(), accion: bool(), exito: str(), regla: str(), rasgo: str(),
      libra: new Sch({ enfoques: lista(str()), fisico: bool() }), mods: lista(new Sch(mod())),
      riesgo: new Sch({ si: str(), que: str(), texto: str(), oculto: bool(), tarde: str(), mod: new Sch(mod()) }) };
  }
}
class Recurso extends TypeDataModel {
  static defineSchema() { return { ...base(), consumible: bool(), cantidad: num(1), material: str() }; }
}
export const ITEMS = { trasfondo: Trasfondo, herencia: Trasfondo, aptitud: Aptitud, don: Don, recurso: Recurso };
