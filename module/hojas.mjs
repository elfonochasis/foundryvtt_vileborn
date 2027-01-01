import * as C from "./config.mjs";
import * as R from "./reglas.mjs";
import { completarLazos } from "./actor.mjs";
import { donesLibres, itemDon } from "./objetos.mjs";
import { acto, curar, dialogoReaccion, etiqueta, prueba, tentar } from "./tirada.mjs";
import { fabricarEnsueno, motivarse, usarAptitud, usarDon, usarEnsueno, usarRecurso } from "./dones.mjs";
import { cambio, efectoDeReto, marcarReto, regenerar, reiniciar } from "./reto.mjs";
import { Creacion } from "./creacion.mjs";
import { aviso, confirma, esc, fichas, pregunta, tinta, tira } from "./tarjetas.mjs";
import { figura, figuraReto, retratoDe } from "./laminas.mjs";
import { t as tr } from "./i18n.mjs";

import { delFormulario, listaViva } from "./guardado.mjs";
const { ID, RUTA } = C;
const { HandlebarsApplicationMixin } = foundry.applications.api, { ActorSheetV2, ItemSheetV2 } = foundry.applications.sheets;
const enriquecer = (doc, v) => foundry.applications.ux.TextEditor.implementation.enrichHTML(v ?? "", { relativeTo: doc, secrets: doc.isOwner });
export function elegirImagen() {
  if (!this.isEditable) return;
  const FP = foundry.applications.apps.FilePicker.implementation, d = this.document, ficha = d.documentName === "Actor" && d.prototypeToken?.texture.src === d.img;
  return new FP({ type: "image", current: d.img, callback: img => d.update({ img, ...(ficha ? { "prototypeToken.texture.src": img } : {}) }) }).browse();
}
/** Las listas de los formularios llegan como {0: …}: se devuelven a listas. */
const aListas = (d, base) => { for (const [k, v] of Object.entries(d ?? {})) { const b = base?.[k]; if (Array.isArray(b) && v && !Array.isArray(v) && typeof v === "object") d[k] = b.map((x, i) => (i in v ? (x && typeof x === "object" ? foundry.utils.mergeObject(foundry.utils.deepClone(x), aListas(v[i], x)) : v[i]) : x)); else if (v && typeof v === "object" && !Array.isArray(v)) aListas(v, b); } return d; };

/** La tinta de los bordes ocupa la parte visible de la hoja, aunque se desplace o cambie de tamaño. */
export function medirMarea(app) {
  const p = app.element?.querySelector?.(".vb-pagina"); if (!p || !globalThis.ResizeObserver) return;
  app._ojo?.disconnect(); app._ojo = new ResizeObserver(() => requestAnimationFrame(() => p.style.setProperty("--alto", `${p.clientHeight}px`))); app._ojo.observe(p);
}
class HojaBase extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: [ID, "vb-hoja"], window: { resizable: true }, form: { submitOnChange: true, closeOnSubmit: false },
    actions: {
      elegirImagen, editar() { this._edicion = !this._edicion; return this.render(); },
      abrir(ev, el) { return this.item(el)?.sheet.render({ force: true }); },
      async borrar(ev, el) { const i = this.item(el); if (i && (ev.shiftKey || await confirma(tr("vileborn.UI.EliminarP", { p: C.TIPOS_ITEM[i.type].toLowerCase() }), tr("vileborn.UI.EliminarNameDeName2", { name: esc(i.name), name2: esc(this.document.name) })))) return i.delete(); }
    }
  };
  _edicion = false;
  get actor() { return this.document; }
  item(el) { return this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId); }
  _processFormData(ev, form, datos) { const d = super._processFormData(ev, form, datos); if (d.system) aListas(d.system, this.document.toObject().system); return delFormulario(this, d, { listas: false }); }
  async _onRender(ctx, o) {
    await super._onRender(ctx, o); medirMarea(this);
    this.element.querySelectorAll("[data-item-id][draggable='true']").forEach(el => el.addEventListener("dragstart", ev => { const i = this.item(el); if (i) ev.dataTransfer.setData("text/plain", JSON.stringify(i.toDragData())); }));
  }
}

export class HojaVilnacido extends HojaBase {
  static DEFAULT_OPTIONS = {
    classes: ["vb-vilnacido"], position: { width: 1080, height: 940 },
    actions: {
      crear() { return new Creacion(this.actor).render({ force: true }); },
      probar(ev, el) { return prueba(this.actor, el.dataset.k, { rapido: ev.shiftKey }); },
      reaccionar(ev, el) { return dialogoReaccion(this.actor, el.dataset.k, { rapido: ev.shiftKey }); },
      explorar() { return prueba(this.actor, this.actor.system.herencia?.system.enfoques[0] ?? "voluntad", { herencia: true }); },
      marca(ev, el) { const n = Number(el.dataset.n), v = this.actor.system.marcas; return this.actor.update({ "system.marcas": n === v ? n - 1 : n }); },
      async estado(ev, el) { const k = el.dataset.k; return this.actor.system.estados.has(k) ? this.actor.curarEstado(k) : ev.shiftKey ? this.actor.toggleStatusEffect(k, { active: true }) : this.actor.sufrir(k); },
      herida(ev, el) { const n = Number(el.dataset.n), v = this.actor.system.heridas.value; return n <= v ? this.actor.curarHerida(n - 1) : ev.shiftKey ? this.actor.fijarHeridas(v + 1) : this.actor.sufrir("herida"); },
      volver() { return this.actor.volver(); },
      motivarse(ev, el) { return motivarse(this.actor, el.dataset.cual); },
      recuperar(ev, el) { return this.actor.update({ [`system.${el.dataset.cual}.marcada`]: !this.actor.system[el.dataset.cual].marcada }); },
      don(ev, el) { return usarDon(this.actor, this.item(el)); },
      marcarDon(ev, el) { const i = this.item(el); return i.update({ "system.marcado": !i.system.marcado, ...(i.system.marcado ? { "system.rasgo": "" } : {}) }); },
      aptitud(ev, el) { return usarAptitud(this.actor, this.item(el)); },
      reponer(ev, el) { const i = this.item(el); return i.update({ "system.usada": !i.system.usada }); },
      recurso(ev, el) { return usarRecurso(this.actor, this.item(el)); },
      tentar() { return tentar(this.actor); }, async ceder() { if (await confirma(tr("vileborn.UI.CederAlImpulso"), tr("vileborn.UI.BorrasLasMarcasDeLaHerencia"))) return this.actor.ceder(); },
      ensueno() { return usarEnsueno(this.actor); }, fabricar() { return fabricarEnsueno(this.actor); },
      async dosis(ev, el) { return this.actor.update({ "system.ensueno": Math.max(0, this.actor.system.ensueno + Number(el.dataset.n)) }); },
      curar() { return curar(this.actor, { titulo: tr("vileborn.UI.Curar") }); },
      quitarEfecto(ev, el) { return this.actor.quitarEfecto(Number(el.dataset.i)); },
      async tentaculos() { const r = await tira("2d8"); return aviso(this.actor, tr("vileborn.UI.TentaculosDeOscuridad"), tr("vileborn.UI.ActuanCon2d8P", { p: r.dice[0].results.map(x => x.result).join(" y ") }), { rolls: [r], oscura: true }); },
      lazos() { return completarLazos(this.actor); },
      lazo(ev, el) { const l = listaViva(this, "system.lazos"), x = l[el.dataset.i], q = el.dataset.que; if (q === "quitar") l.splice(el.dataset.i, 1); else if (q === "usos") x.usos = x.usos >= this.actor.system.usosLazo ? 0 : x.usos + 1; else x.valor = Math.max(0, Math.min(10, x.valor + Number(q))); return this.actor.update({ "system.lazos": l }); },
      avance: HojaVilnacido.#avance, rasgo: HojaVilnacido.#rasgo, quitarRasgo(ev, el) { const l = [...this.actor.system[el.dataset.g]]; l.splice(el.dataset.i, 1); return this.actor.update({ [`system.${el.dataset.g}`]: l }); },
      async nuevo(ev, el) { const [i] = await this.actor.createEmbeddedDocuments("Item", [{ name: tr("vileborn.UI.TipoSinNombre", { tipo: C.TIPOS_ITEM[el.dataset.tipo] }), type: el.dataset.tipo }]); return i.sheet.render({ force: true }); },
      compendio(ev, el) { return game.packs.get(`${ID}.${el.dataset.pack}`)?.render({ force: true }); }
    }
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/vilnacido.hbs`, templates: [`${RUTA}/templates/parte-anillo.hbs`, `${RUTA}/templates/parte-suelo.hbs`], scrollable: [""] } };

  async _prepareContext(o) {
    const ctx = await super._prepareContext(o), a = this.actor, s = a.system, edicion = this.isEditable && this._edicion, no = R.anulados(s.estados, s.ignora), k = s.herencia?.system.clave ?? "";
    const orden = l => l.slice().sort((x, y) => x.sort - y.sort), rapida = game.settings.get(ID, "progresion") === "rapida", ya = acto();
    const rasgos = g => Array.from({ length: Math.min(200, Math.max(5, s[g].length)) }, (_, i) => ({ i, t: s[g][i] ?? "", g, largo: (s[g][i]?.length ?? 0) > 12, no: no.has(g), subrayado: g === "personalidad" && s.subrayados.has(s[g][i]) }));
    const mods = q => { const l = s.mods.filter(m => ["bono", "ventaja", "desventaja"].includes(m.tipo) && !m.cond && (m.que === "todos" || m.que === q)), b = l.filter(m => m.tipo === "bono").reduce((t, m) => t + m.valor, 0) - R.restaEstados(s.estados, s.ignora, q).length, v = R.sentido(l.filter(m => m.tipo === "ventaja").length, l.filter(m => m.tipo === "desventaja").length); return { b: b ? R.signo(b) : "", malo: b < 0, v }; };
    const fuerza = R.umbralDeMarcas(s.marcas), n = s.marcasTotal;
    return Object.assign(ctx, {
      actor: a, s, fuente: a._source.system, edicion, editable: this.isEditable, clave: k, figura: figura(a), dj: game.user.isGM, sinCrear: !s.creado && !s.herencia,
      marea: Math.min(1, n / 7), enfoques: Object.entries(C.ENFOQUES).map(([q, e], i) => ({ k: q, i, label: e.label, nota: e.nota, caras: s.dados[q], base: s.enfoques[q], sube: s.dados[q] > s.enfoques[q], ...mods(q) })), tamanos: { 6: "d6", 8: "d8", 10: "d10" },
      personalidad: rasgos("personalidad"), entrenamiento: rasgos("entrenamiento"),
      estados: Object.entries(C.ESTADOS).map(([q, e]) => ({ k: q, label: e.label, nota: e.nota, puesto: s.estados.has(q), ignora: s.ignora.has(q) })),
      heridas: [1, 2, 3].map(i => ({ n: i, i: i - 1, puesta: s.heridas.value >= i, texto: s.heridas.textos[i - 1] ?? "" })),
      motivos: [["aspiracion", tr("vileborn.UI.Aspiracion"), tr("vileborn.UI.QuitaUnaHerida")], ["deber", "Deber", tr("vileborn.UI.QuitaUnEstado")]].map(([q, label, nota]) => ({ q, label, nota, ...s[q] })), sinMotivos: a.puedeMotivarse(),
      lazos: s.lazos.map((l, i) => ({ ...l, i, usado: l.usos >= s.usosLazo, medio: s.usosLazo > 1 && l.usos === 1 })), sinLazos: no.has("lazos") ? tr("vileborn.UI.LaIraTeImpideUsarTus") : s.bloquea.has("lazos") ? tr("vileborn.UI.UnDonTeImpideUsarTus2") : "",
      dones: orden(s.dones), recursos: orden(a.items.filter(i => i.type === "recurso")), aptitud: s.aptitud, punto: /[!?.]$/.test(s.aptitud?.name ?? "") ? "" : ".", aptitudActiva: this.isEditable && !!s.aptitud && (s.aptitud.system.sesion || !!s.aptitud.system.exito.enfoque || !!s.aptitud.system.tirada.par), trasfondo: s.trasfondo, herencia: s.herencia, marcas: [1, 2, 3].map(i => ({ n: i, puesta: s.marcas >= i })),
      fuerza: s.marcas ? tr("vileborn.UI.OscuridadPFuerza", { p: R.nombreUmbral(fuerza).toLowerCase(), fuerza }) : tr("vileborn.UI.SinMarcas"), impulsoTexto: s.herencia?.system.marcas[Math.min(4, n)] ?? "", nMarcas: n,
      efectos: s.efectos.map((e, i) => ({ ...e, i, texto: textoEfecto(e), dados: e.tipo === "tentaculos" })), activos: s.mods.filter(m => m.dura === "marca").map(m => ({ origen: m.origen, texto: textoEfecto(m) })),
      avances: s.avances.map((x, i) => ({ i, label: rapida ? tr("vileborn.UI.AvanceP", { p: i + 1 }) : C.ACTOS[i], abierto: rapida || i < ya, casillas: Object.entries(C.MEJORAS).map(([q, label]) => ({ q, label, puesta: x[q] })) })),
      riesgo: ya, notasHTML: await enriquecer(a, s.notas)
    });
  }
  async _onRender(ctx, o) {
    await super._onRender(ctx, o);
    // La tinta avanza desde los bordes: se parte del valor anterior para que se vea crecer.
    const p = this.element.querySelector(".vb-pagina"), antes = this._marea; this._marea = ctx.marea;
    if (antes !== undefined && antes !== ctx.marea) { p.style.setProperty("--marea", antes); p.getBoundingClientRect(); p.style.setProperty("--marea", ctx.marea); }
  }
  async _onDropItem(ev, item) {
    if (!this.isEditable || !item) return null;
    if (item.parent === this.actor) return super._onDropItem(ev, item);
    return ponerItem(this.actor, item.toObject());
  }
  static async #rasgo(ev, el) {
    const g = el.dataset.g, s = this.actor.system, i = Number(el.dataset.i), viejo = s[g][i] ?? "", ideas = [...new Set([...(s.trasfondo?.system[g] ?? []), ...(s.herencia?.system[g] ?? [])])].filter(t => !s[g].includes(t));
    const t = await pedirRasgo(g, ideas, viejo, tinta(this.actor)); if (t === null) return;
    const l = [...s[g]]; if (viejo) l[i] = t; else l.push(t); return this.actor.update({ [`system.${g}`]: l.filter(Boolean) });
  }
  /** Marca una mejora y la aplica (188). Pulsar una ya marcada solo quita la marca. */
  static async #avance(ev, el) {
    const i = Number(el.dataset.i), q = el.dataset.q, a = this.actor, s = a.system, l = a.toObject().system.avances;
    if (l[i][q]) { l[i][q] = false; return a.update({ "system.avances": l }); }
    const cambios = {}; let texto = "";
    if (q === "enfoque") {
      const libres = Object.fromEntries(Object.entries(C.ENFOQUES).filter(([k]) => s.enfoques[k] < 10).map(([k, e]) => [k, `${e.label}: d${s.enfoques[k]} a d${s.enfoques[k] + 2}`]));
      if (!Object.keys(libres).length) return void ui.notifications.info(tr("vileborn.UI.TodosTusEnfoquesEstanEnD10"));
      const v = await pregunta({ titulo: tr("vileborn.UI.MejorarUnEnfoque"), ok: "Mejorar", tinta: tinta(a), contenido: fichas("k", libres, Object.keys(libres)[0], { clase: "vb-largas" }) }); if (!v) return;
      cambios[`system.enfoques.${v.k}`] = R.tamano(s.enfoques[v.k], 1); texto = `${C.ENFOQUES[v.k].label} pasa a d${cambios[`system.enfoques.${v.k}`]}.`;
    } else if (q === "don") {
      const n = await elegirDon(a); if (n === null) return; const d = itemDon(s.herencia.system.clave, n); await a.createEmbeddedDocuments("Item", [d]); texto = tr("vileborn.UI.DespiertaUnDonName", { name: d.name });
    } else {
      const t = await pedirRasgo(q, [...new Set([...(s.trasfondo?.system[q] ?? []), ...(s.herencia?.system[q] ?? [])])].filter(x => !s[q].includes(x)), "", tinta(a)); if (!t) return;
      cambios[`system.${q}`] = [...s[q], t]; texto = `${C.MEJORAS[q]}: ${t}.`;
    }
    l[i][q] = true; await a.update({ ...cambios, "system.avances": l }); return aviso(a, "Crece", texto, { pag: [188, 196, 204][i] });
  }
}
const textoEfecto = m => { const e = C.ENFOQUES[m.que]?.label.toLowerCase() ?? tr("vileborn.UI.TodasLasPruebas"), st = C.ESTADOS[m.que]?.label.toLowerCase(); return `${{ bono: tr("vileborn.UI.ValorEnE", { valor: R.signo(m.valor), e }), ventaja: tr("vileborn.UI.VentajaEnE", { e }), desventaja: tr("vileborn.UI.DesventajaEnE", { e }), reaccion: tr("vileborn.UI.ValorAlReaccionarConE", { valor: R.signo(m.valor), e }), tamano: tr("vileborn.UI.MejoraE", { e }), ignora: tr("vileborn.UI.IgnoraSt", { st }), inmune: tr("vileborn.UI.InmuneASt", { st }), bloquea: tr("vileborn.UI.SinQue", { que: m.que }), absorbe: tr("vileborn.UI.IgnoraValorP", { valor: m.valor, p: m.valor === 1 ? tr("vileborn.UI.Herida2") : tr("vileborn.UI.Heridas2") }), alivio: tr("vileborn.UI.AlAcabarSeVaSt", { st }), resaca: tr("vileborn.UI.AlAcabarSufreSt", { st }), tentaculos: tr("vileborn.UI.ActuanCon2d8") }[m.tipo] ?? m.tipo}${m.cond ? ` (${m.cond.toLowerCase()})` : ""}`; };
/** Una acción de un reto en una frase. */
const resumen = x => { const q = x.que.filter(t => t !== "texto").map(etiqueta).join(x.elige ? " o " : " y "), quien = { todos: tr("vileborn.UI.Todos"), actor: tr("vileborn.UI.QuienActua"), uno: tr("vileborn.UI.UnVilnacido") }[x.quien]; return x.tipo === "reaccion" ? tr("vileborn.UI.QuienReaccionDePDificultadP2", { quien, p: x.enfoques.map(k => C.ENFOQUES[k].label.toLowerCase()).join(" o "), dificultad: x.dificultad, p2: q ? ` o ${q}` : "" }) : x.tipo === "sufre" ? `${quien}: ${q}.` : ""; };
export async function pedirRasgo(g, ideas, valor = "", t = "") {
  const v = await pregunta({ titulo: g === "personalidad" ? tr("vileborn.UI.RasgoDePersonalidad") : tr("vileborn.UI.RasgoDeEntrenamiento"), ok: "Guardar", tinta: t, contenido: `<p>${tr("vileborn.UI.PQueSeaClaroYConcreto", { p: g === "personalidad" ? tr("vileborn.UI.UnAdjetivoQueReflejeQuienEres") : tr("vileborn.UI.UnVerboOSustantivoQueRefleje") })}</p><label class="vb-campo"><span>${tr("vileborn.UI.Rasgo")}</span><input type="text" name="t" value="${esc(valor)}" autofocus></label>${ideas.length ? `<div class="vb-fichas vb-ideas">${ideas.map(i => `<button type="button" data-idea="${esc(i)}">${esc(i)}</button>`).join("")}</div>` : ""}`, render: el => el.querySelectorAll("[data-idea]").forEach(b => b.addEventListener("click", () => { el.querySelector("[name=t]").value = b.dataset.idea; })) });
  return v ? String(v.t ?? "").trim() : null;
}
/** Elige un don de la herencia o lo tira con 1d10, repitiendo los 10 y los que ya tiene (48). */
export async function elegirDon(a) {
  const k = a.system.herencia?.system.clave, libres = donesLibres(k, a.system.dones.map(d => d.system.clave)); if (!libres.length) return void ui.notifications.warn(tr("vileborn.UI.NoQuedanDonesDeTuHerencia")) ?? null;
  const v = await pregunta({ titulo: tr("vileborn.UI.DescubrirUnDon"), ancho: 560, tinta: k, contenido: fichas("n", Object.fromEntries(libres.map(d => [d.i, { html: `<b>${esc(d.nombre)}</b><small>${esc(d.texto)}</small>` }])), libres[0].i, { clase: "vb-largas vb-alta" }), botones: [{ action: "ok", label: tr("vileborn.UI.Descubrir"), icon: "fa-solid fa-moon", default: true }, { action: "azar", label: tr("vileborn.UI.AlAzar1d10"), icon: "fa-solid fa-dice-d10" }] });
  if (!v) return null; if (v.boton !== "azar") return Number(v.n);
  for (;;) { const n = (await tira("1d10")).total - 1; if (libres.some(d => d.i === n)) return n; }
}
/** Añade un objeto: trasfondo, herencia y aptitud son únicos y sustituyen al anterior. */
export async function ponerItem(actor, d) {
  if (["trasfondo", "herencia", "aptitud"].includes(d.type)) {
    const viejo = actor.items.filter(i => i.type === d.type);
    if (viejo.length && !await confirma(tr("vileborn.UI.CambiarP", { p: C.TIPOS_ITEM[d.type].toLowerCase() }), tr("vileborn.UI.SustituirNamePorName2LosEnfoques", { name: esc(viejo[0].name), name2: esc(d.name) }))) return null;
    if (viejo.length) await actor.deleteEmbeddedDocuments("Item", viejo.map(i => i.id));
    const r = d.type === "herencia" && retratoDe("vilnacido", d.system.clave); if (r && (actor.img.startsWith(RUTA) || actor.img.startsWith(`${ID}-manual/`))) await actor.update({ img: r.img, "prototypeToken.texture.src": r.ficha });
  } else if (d.type === "don" && actor.items.some(i => i.type === "don" && i.name === d.name)) return void ui.notifications.warn(`${actor.name} ya tiene «${d.name}».`) ?? null;
  else if (d.type === "recurso") { const ya = actor.items.find(i => i.type === "recurso" && i.name === d.name && i.system.consumible); if (ya) return ya.update({ "system.cantidad": ya.system.cantidad + (d.system.cantidad ?? 1) }); }
  const [i] = await actor.createEmbeddedDocuments("Item", [d]); return i;
}

export class HojaReto extends HojaBase {
  static DEFAULT_OPTIONS = {
    classes: ["vb-reto"], position: { width: 640, height: 820 },
    actions: {
      progreso(ev, el) { const n = Number(el.dataset.n), v = this.actor.system.progreso.value; return marcarReto(this.actor, n > v ? n - v : n - 1 - v); },
      reiniciar() { return reiniciar(this.actor); }, regenerar() { return regenerar(this.actor); },
      activar() { const u = this.actor.uuid, r = game.settings.get(ID, "retoActivo"); return game.settings.set(ID, "retoActivo", r === u ? "" : u).then(() => this.render()); },
      efecto(ev, el) { const x = this.actor.system[el.dataset.g][el.dataset.i]; return efectoDeReto(this.actor, x.acciones, {}); },
      detonante(ev, el) { const l = this.actor.toObject().system.detonantes; l[el.dataset.i].activado = !l[el.dataset.i].activado; return this.actor.update({ "system.detonantes": l }); },
      fila(ev, el) { const g = el.dataset.g, l = listaViva(this, `system.${g}`); l.push(g === "oscuro" ? { min: 8, texto: "" } : g === "detonantes" ? { casilla: 1, texto: "" } : ""); return this.actor.update({ [`system.${g}`]: l }); },
      quitarFila(ev, el) { const g = el.dataset.g, l = listaViva(this, `system.${g}`); l.splice(el.dataset.i, 1); return this.actor.update({ [`system.${g}`]: l }); }
    }
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/reto.hbs`, scrollable: [""] } };
  async _prepareContext(o) {
    const ctx = await super._prepareContext(o), a = this.actor, s = a.system, rojas = new Set(s.detonantes.map(d => d.casilla)), et = (l, g) => l.map((x, i) => ({ ...x, i, g, resumen: x.acciones.map(resumen).filter(Boolean).join(" "), hay: x.acciones.length > 0 && x.acciones.some(q => q.tipo) }));
    return Object.assign(ctx, {
      actor: a, s, fuente: a._source.system, editable: this.isEditable, edicion: this.isEditable && this._edicion, clave: s.cat.marco, tintaReto: s.cat.tinta, figura: figuraReto(a), activo: game.settings.get(ID, "retoActivo") === a.uuid, dj: game.user.isGM,
      categorias: Object.fromEntries(Object.entries(C.CATEGORIAS).map(([k, c]) => [k, c.label])), casillas: Array.from({ length: Math.min(200, s.progreso.max) }, (_, i) => ({ n: i + 1, puesta: i < s.progreso.value, roja: rojas.has(i + 1) })),
      enfoques: Object.entries(C.ENFOQUES).map(([k, e]) => { const n = R.modReto(s, k); return { k, label: e.label, base: s.dificultades[k], n: n ? R.signo(n) : "0", cero: !n, cambia: n !== s.dificultades[k] }; }),
      oscuro: et(s.oscuro, "oscuro"), detonantes: et(s.detonantes, "detonantes").map(d => ({ ...d, cambio: cambio(d.cambia) })), comps: s.complicaciones.map((t, i) => ({ i, t, label: [...Object.values(C.ESTADOS).map(e => e.label), "Herida"][i] })), notasHTML: await enriquecer(a, s.notas)
    });
  }
}
export class HojaSecundario extends HojaBase {
  static DEFAULT_OPTIONS = { classes: ["vb-secundario"], position: { width: 520, height: 600 } };
  static PARTS = { hoja: { template: `${RUTA}/templates/secundario.hbs`, scrollable: [""] } };
  async _prepareContext(o) { const ctx = await super._prepareContext(o), a = this.actor; return Object.assign(ctx, { actor: a, s: a.system, fuente: a._source.system, editable: this.isEditable, edicion: this.isEditable && this._edicion, notasHTML: await enriquecer(a, a.system.notas) }); }
}

export class HojaObjeto extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: [ID, "vb-hoja", "vb-objeto"], position: { width: 560, height: 640 }, window: { resizable: true }, form: { submitOnChange: true, closeOnSubmit: false },
    actions: {
      elegirImagen,
      otroMod() { return this.document.update({ "system.mods": [...listaViva(this, "system.mods"), { tipo: "bono", que: "todos", valor: 1, dura: this.document.type === "aptitud" ? "siempre" : "escena", cond: "" }] }); },
      quitarMod(ev, el) { const l = listaViva(this, "system.mods"); l.splice(el.dataset.i, 1); return this.document.update({ "system.mods": l }); }
    }
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/objeto.hbs`, scrollable: [""] } };
  async _onRender(ctx, o) { await super._onRender(ctx, o); medirMarea(this); }
  /** Las listas de palabras se escriben separadas por comas. */
  _processFormData(ev, form, datos) {
    const d = super._processFormData(ev, form, datos), s = d.system; if (!s) return d;
    for (const k of ["personalidad", "entrenamiento"]) if (typeof s[k] === "string") s[k] = s[k].split(",").map(t => t.trim()).filter(Boolean);
    aListas(s, this.document.toObject().system); return delFormulario(this, d, { listas: false });
  }
  async _prepareContext(o) {
    const ctx = await super._prepareContext(o), i = this.document, s = i.system, nom = Object.fromEntries(Object.entries(C.ENFOQUES).map(([k, e]) => [k, e.label])), est = Object.fromEntries(Object.entries(C.ESTADOS).map(([k, e]) => [k, e.label]));
    return Object.assign(ctx, {
      item: i, s, fuente: i._source.system, editable: this.isEditable, tipo: C.TIPOS_ITEM[i.type], es: { [i.type]: true, origen: ["trasfondo", "herencia"].includes(i.type) }, clave: s.herencia || (i.type === "herencia" ? s.clave : ""),
      personalidad: s.personalidad?.join(", "), entrenamiento: s.entrenamiento?.join(", "), enfoquesTexto: s.enfoques?.map(k => nom[k]).join(" y "), nombresEnfoque: { "": "Ninguno", ...nom }, estados: { "": "Ninguno", ...est },
      mods: s.mods?.map((m, n) => ({ ...m, n, texto: textoEfecto(m), dura: m.dura, duraTexto: C.DURACIONES[m.dura] })), tiposMod: C.TIPOS_MOD, duraciones: C.DURACIONES, ques: { todos: tr("vileborn.UI.TodasLasPruebas2"), ...nom, ...est, lazos: "Lazos", motivaciones: "Motivaciones", herida: "Heridas", elegir: tr("vileborn.UI.EnfoqueAElegir") },
      riesgos: C.RIESGOS, queRiesgo: { "": "Nada", ...est, herida: "Herida", texto: tr("vileborn.UI.LoQueDiceElTexto"), oscuridad: tr("vileborn.UI.HeridaOEstadoEligeLaOscuridad"), efecto: tr("vileborn.UI.UnEfecto") }, reglas: i.type === "don" ? C.REGLAS_DON : C.REGLAS_APTITUD, materiales: C.MATERIALES, material: C.MATERIALES[s.material], descripcionHTML: await enriquecer(i, s.descripcion)
    });
  }
}
