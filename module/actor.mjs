/** Actores: heridas, estados, impulso, marcas y finales de escena, sesión y acto. */
import * as C from "./config.mjs";
import { aviso, caras, DELEGADO, delegar, enCola, tira, vilnacidos } from "./tarjetas.mjs";
import { t as tr } from "./i18n.mjs";
const { ID } = C;

export class VBActor extends Actor {
  static getDefaultArtwork(d) { const img = C.icono(d.type === "reto" ? "act-reto" : d.type === "secundario" ? "act-secundario" : "act-vilnacido"); return { img, texture: { src: img } }; }
  async _preCreate(datos, opciones, usuario) {
    if (await super._preCreate(datos, opciones, usuario) === false) return false;
    const pj = this.type === "vilnacido";
    if (!datos.prototypeToken) this.updateSource({ prototypeToken: { actorLink: this.type !== "secundario", disposition: pj ? 1 : this.type === "reto" ? -1 : 0, sight: { enabled: pj }, displayName: pj ? 30 : 20, displayBars: pj ? 20 : 0, bar1: { attribute: pj ? "heridas" : null }, bar2: { attribute: null }, texture: { src: this.img } } });
    if (pj && !this._source.system.avances?.length) this.updateSource({ "system.avances": [{}, {}, {}] });
  }
  getRollData() { return { ...super.getRollData(), ...(this.type === "vilnacido" ? this.system.dados : {}) }; }

  /**
   * Sufre un estado o una herida (110-111). Devuelve lo que ha pasado de verdad.
   * El segundo estado igual se vuelve herida; la cuarta herida deja fuera de juego.
   */
  sufrir(que, o) { return enCola(this.uuid, () => this.#sufrir(que, o)); }
  async #sufrir(que, { motivo = "", avisa = true } = {}) {
    const s = this.system, lineas = [], botones = []; let sufrido = que, cae = false;
    if (que in C.ESTADOS) {
      const l = C.ESTADOS[que].label.toLowerCase(), firme = this.items.find(i => i.type === "aptitud" && i.system.resiste === que);
      if (s.inmune.has(que)) return this.#cuenta([tr("vileborn.UI.EsInmuneNoSufreL", { l })], motivo, avisa);
      if (firme) {
        const [n] = caras(await tira("1d6"));
        if (n % 2 === 0) return this.#cuenta([tr("vileborn.UI.NameSacaUnNYNo", { name: firme.name, n, l })], motivo, avisa);
        lineas.push(tr("vileborn.UI.NameSacaUnNYNo2", { name: firme.name, n }));
      }
      if (s.estados.has(que)) { lineas.push(tr("vileborn.UI.YaTeniaLSufreUnaHerida", { l })); sufrido = "herida"; }
      else { await this.toggleStatusEffect(que, { active: true }); lineas.push(tr("vileborn.UI.SufreLNotaP", { l, nota: C.ESTADOS[que].nota, p: s.ignora.has(que) ? tr("vileborn.UI.PeroIgnoraElEfecto") : "" })); }
    }
    if (sufrido === "herida") {
      const coraza = s.efectos.findIndex(e => e.tipo === "absorbe" && e.valor > 0);
      if (coraza >= 0) {
        const l = this.toObject().system.efectos, n = --l[coraza].valor;
        await this.update({ "system.efectos": l.filter(e => e.tipo !== "absorbe" || e.valor > 0) });
        return this.#cuenta([...lineas, tr("vileborn.UI.PIgnoraLaHeridaP2", { p: s.efectos[coraza]?.nombre || tr("vileborn.UI.PielDeRoble"), p2: n ? tr("vileborn.UI.LeQuedaN", { n }) : tr("vileborn.UI.YaNoIgnoraraMas") })], motivo, avisa);
      }
      if (s.heridas.value >= 4) lineas.push(tr("vileborn.UI.YaEstabaFueraDeJuego"));
      else {
        const n = s.heridas.value + 1;
        await this.fijarHeridas(n);
        lineas.push(n === 4 ? tr("vileborn.UI.SufreSuCuartaHeridaYQueda") : tr("vileborn.UI.SufreUnaHeridaNDe3", { n }));
        const segunda = n === 4 && s.dones.find(d => d.system.regla === "segunda" && !d.system.marcado);
        if (segunda) botones.push({ accion: "don", texto: segunda.name, icono: "fa-hourglass-half", para: "dueno", una: true, uuid: this.uuid, don: segunda.id });
        cae = n === 4;
      }
    }
    await this.#cuenta(lineas, motivo, avisa, botones);
    if (cae) await this.#todosFuera();
    return lineas;
  }
  async #cuenta(lineas, motivo, avisa, botones = []) { if (avisa) await aviso(this, motivo || "Consecuencias", lineas, { botones }); return lineas; }
  /** Todo el grupo fuera de juego: peligro de muerte (113). */
  async #todosFuera() {
    const l = vilnacidos();
    if (l.length && l.every(a => a.system.fuera)) await aviso(null, tr("vileborn.UI.PeligroDeMuerte"), [tr("vileborn.UI.NoQuedaNadieEnPieLa"), ...C.PELIGRO.map(t => `• ${t}`)], { pag: 113, oscura: true });
  }
  async fijarHeridas(n, textos = this.system.heridas.textos) {
    const v = Math.max(0, Math.min(4, n)), t = [...textos]; t.length = Math.min(t.length, v);
    await this.update({ "system.heridas.value": v, "system.heridas.textos": Array.from(t, x => x ?? "") });
    if ((v === 4) !== this.statuses.has("fuera")) await this.toggleStatusEffect("fuera", { active: v === 4, overlay: true });
  }
  async curarHerida(i = this.system.heridas.value - 1) {
    const h = this.system.heridas; if (!h.value) return false;
    const t = Array.from({ length: h.value }, (_, j) => h.textos[j] ?? ""); t.splice(Math.min(i, h.value - 1), 1);
    await this.fijarHeridas(h.value - 1, t); return true;
  }
  curarEstado(k) { return this.toggleStatusEffect(k, { active: false }); }
  /** Vuelve al juego: se borra la casilla de fuera de juego y quedan las heridas y los estados (112). */
  async volver() { if (!this.system.fuera) return; await this.fijarHeridas(3); return aviso(this, tr("vileborn.UI.VuelveAlJuego"), tr("vileborn.UI.ConservaSusHeridasYEstados"), { pag: 112 }); }

  /** Borra las marcas de la herencia y de los dones, y lo que dependía de ellas. */
  async borrarMarcas(extra = {}) {
    await this.update({ "system.marcas": 0, "system.efectos": this.toObject().system.efectos.filter(e => e.dura !== "marca"), ...extra });
    const l = this.system.dones.filter(d => d.system.marcado || d.system.rasgo).map(d => ({ _id: d.id, "system.marcado": false, "system.rasgo": "" }));
    if (l.length) await this.updateEmbeddedDocuments("Item", l);
  }
  async ceder() {
    const n = this.system.marcasTotal; await this.borrarMarcas();
    return aviso(this, tr("vileborn.UI.CedeASuImpulso"), [this.system.herencia?.system.impulso ?? "", tr("vileborn.UI.BorraPNarraComoPierdesEl", { p: n === 1 ? tr("vileborn.UI.SuMarca") : `sus ${n} marcas` })], { pag: 133, oscura: true });
  }
  async quitarEfecto(i) {
    const l = this.toObject().system.efectos, [e] = l.splice(i, 1);
    await this.update({ "system.efectos": l });
    if (e?.tipo === "alivio") await this.curarEstado(e.que);
    if (e?.tipo === "resaca") await this.sufrir(e.que, { motivo: e.nombre });
  }
  /** Fin de la escena: acaban los efectos, hace efecto el ensueño bebido y se puede volver al juego. */
  async finEscena({ volver = true } = {}) {
    const l = this.toObject().system.efectos, acaban = l.filter(e => e.dura === "escena"), lineas = [];
    if (acaban.length) {
      await this.update({ "system.efectos": l.filter(e => e.dura !== "escena") });
      lineas.push(tr("vileborn.UI.AcabaP", { p: [...new Set(acaban.map(e => e.nombre))].join(", ") }));
      for (const e of acaban.filter(x => x.tipo === "alivio")) await this.curarEstado(e.que);
    }
    if (this.system.ensuenoPendiente) { await this.limpiar(); lineas.push(tr("vileborn.UI.ElEnsuenoCuraSusHeridasY")); }
    if (volver && this.system.fuera) { await this.fijarHeridas(3); lineas.push(tr("vileborn.UI.VuelveAlJuego2")); }
    for (const e of acaban.filter(x => x.tipo === "resaca")) lineas.push(...await this.sufrir(e.que, { avisa: false }));
    return lineas;
  }
  /** Efecto del ensueño (138). */
  async limpiar() { await this.fijarHeridas(0, []); await this.borrarMarcas({ "system.ensuenoPendiente": false }); }
  async finSesion() { const l = this.items.filter(i => i.type === "aptitud" && i.system.usada).map(i => ({ _id: i.id, "system.usada": false })); if (l.length) await this.updateEmbeddedDocuments("Item", l); }
  nuevoActo() { return this.update({ "system.lazos": this.toObject().system.lazos.map(l => ({ ...l, usos: 0 })) }); }

  /** Motivaciones (136-137): la aspiración quita una herida; el deber, un estado. */
  puedeMotivarse() { const s = this.system; return s.fuera ? tr("vileborn.UI.EstasFueraDeJuego") : s.bloquea.has("motivaciones") ? tr("vileborn.UI.UnDonTeImpideUsarTus") : s.estados.has("confusion") && !s.ignora.has("confusion") ? tr("vileborn.UI.ConConfusionNoPuedesUsarTus") : ""; }
  lazoCon(uuid) {
    const s = this.system; if (s.fuera || s.bloquea.has("lazos") || s.estados.has("ira") && !s.ignora.has("ira")) return null;
    const i = s.lazos.findIndex(l => l.uuid === uuid && l.usos < s.usosLazo); return i < 0 ? null : { i, ...s.lazos[i] };
  }
  async usarLazo(i) { const l = this.toObject().system.lazos; l[i].usos++; await this.update({ "system.lazos": l }); }
}
export class VBItem extends Item {
  static getDefaultArtwork(d) { return { img: C.icono(`tipo-${d.type}`) }; }
}

/** Curar a otro: si no es tuyo, lo aplica el cliente de la Oscuridad. */
const con = f => async d => { const a = fromUuidSync(d.uuid); if (a?.type === "vilnacido") return f(a, d); };
Object.assign(DELEGADO, { herida: con(a => a.curarHerida()), estado: con((a, d) => (d.k in C.ESTADOS ? a.curarEstado(d.k) : null)), volver: con(a => a.volver()), ensueno: con(a => a.limpiar()), adiccion: con(a => a.update({ "system.adiccion": a.system.adiccion + 1 })), sufrir: con((a, d) => (d.que === "herida" || d.que in C.ESTADOS ? a.sufrir(d.que, { motivo: String(d.motivo ?? "") }) : null)) });
export const sobre = (que, a, d = {}) => (a.isOwner ? DELEGADO[que]({ uuid: a.uuid, ...d }) : delegar(que, { uuid: a.uuid, ...d }));

/** Al vincular dos vilnacidos, cada uno anota al otro con un lazo de 4 (134). */
export async function completarLazos(actor, avisa = true) {
  const l = actor.toObject().system.lazos, otros = vilnacidos().filter(a => a !== actor && !l.some(x => x.uuid === a.uuid || !x.uuid && x.nombre === a.name));
  if (!otros.length) return void (avisa && ui.notifications.info(l.length ? tr("vileborn.UI.YaTienesUnLazoConTodos") : tr("vileborn.UI.AunNoHayOtrosVilnacidos")));
  return actor.update({ "system.lazos": [...l, ...otros.map(a => ({ uuid: a.uuid, nombre: a.name, valor: 4, usos: 0 }))] });
}
