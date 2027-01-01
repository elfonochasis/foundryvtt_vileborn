/** Tarjetas de chat, diálogos y utilidades comunes. */
import { ID, RUTA } from "./config.mjs";
import { aplicarModo } from "./modos.mjs";
import { t } from "./i18n.mjs";

export const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
export const pintar = (plantilla, datos) => foundry.applications.handlebars.renderTemplate(`${RUTA}/templates/${plantilla}.hbs`, datos);
export const tira = async formula => new Roll(String(formula)).evaluate();
export const caras = r => r.dice.flatMap(d => d.results.map(x => x.result));
/** Sin actor habla la Oscuridad, no el token que tenga seleccionado. */
export const hablante = actor => (actor ? ChatMessage.getSpeaker({ actor }) : { alias: t("vileborn.UI.LaOscuridad") });
/** Pone en fila los cambios sobre un mismo dato: dos a la vez se pisarían. */
const colas = new Map();
export function enCola(clave, f) { const p = (colas.get(clave) ?? Promise.resolve()).catch(() => {}).then(f); colas.set(clave, p); return p; }
/** Un botón: {accion, icono, texto, para: "dueno"|"dj"|"", una, ...datos}. */
export const boton = ({ accion, icono, texto, para = "", una = false, ...datos }) => ({ accion, icono, texto, para, una, datos: JSON.stringify(datos) });
export const tinta = actor => actor?.system?.herencia?.system.clave ?? actor?.system?.cat?.marco ?? "";

export async function nota(actor, plantilla, datos, flags = {}, { modo, ...extra } = {}) {
  const content = await pintar(`chat-${plantilla}`, { ...datos, botones: datos.botones?.map(boton), tinta: tinta(actor), actor: actor?.name, img: actor?.img });
  const m = { speaker: hablante(actor), content, flags: { [ID]: { actor: actor?.uuid ?? "", ...flags } }, ...extra };
  if (m.rolls?.length) m.sound = CONFIG.sounds?.dice;
  return ChatMessage.create(aplicarModo(m, modo));
}
export const aviso = (actor, titulo, lineas = [], { botones = [], flags = {}, pag = 0, oscura = false, ...extra } = {}) => nota(actor, "nota", { titulo, lineas: [].concat(lineas).filter(Boolean), botones, pag, oscura }, flags, extra);

export const vilnacidos = () => { const l = game.actors.filter(a => a.type === "vilnacido"), con = l.filter(a => a.hasPlayerOwner); return con.length ? con : l; };
export function miPersonaje() {
  const ficha = canvas.tokens?.controlled[0]?.actor, pj = game.user.isGM ? ficha : game.user.character ?? ficha;
  if (pj?.type === "vilnacido" && pj.isOwner) return pj;
  const mios = game.actors.filter(a => a.type === "vilnacido" && a.isOwner);
  return mios.length === 1 ? mios[0] : null;
}
export const retoActivo = () => { const a = fromUuidSync(game.settings.get(ID, "retoActivo") || "") ?? null; return a?.type === "reto" ? a : null; };

export const campo = (etiqueta, control, clase = "") => `<label class="vb-campo ${clase}"><span>${etiqueta}</span>${control}</label>`;
export const casilla = (name, etiqueta, puesta = false, extra = "") => `<label class="vb-check"><input type="checkbox" name="${name}" ${puesta ? "checked" : ""} ${extra}><span>${etiqueta}</span></label>`;
export const opciones = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${esc(k)}" ${String(k) === String(sel) ? "selected" : ""}>${esc(v)}</option>`).join("");
/** Grupo de opciones como fichas que se pulsan. */
export const fichas = (name, o, sel, { tipo = "radio", clase = "" } = {}) => `<div class="vb-fichas ${clase}">${Object.entries(o).map(([k, v]) => { const x = typeof v === "string" ? { t: v } : v; return `<label class="vb-ficha" ${x.nota ? `data-tooltip="${esc(x.nota)}"` : ""}><input type="${tipo}" name="${name}" value="${esc(k)}" ${[].concat(sel ?? []).map(String).includes(String(k)) ? "checked" : ""} ${x.no ? "disabled" : ""}><span>${x.html ?? esc(x.t)}</span></label>`; }).join("")}</div>`;

/** Diálogo con el aspecto del sistema. Devuelve los datos del formulario o null. */
export async function pregunta({ titulo, contenido, ok = "Aceptar", icono = "fa-solid fa-check", ancho = 460, render, tinta: t = "", botones }) {
  const datos = b => Object.fromEntries([...new FormData(b.form)].reduce((m, [k, x]) => m.set(k, m.has(k) ? [].concat(m.get(k), x) : x), new Map()));
  const v = await foundry.applications.api.DialogV2.wait({
    window: { title: titulo }, classes: [ID, "vb-dialogo", ...(t ? [`vb-${t}`] : [])], position: { width: ancho }, rejectClose: false, content: contenido,
    // Al desplegar un apartado, la ventana se recoloca para no salirse de la pantalla.
    render: (ev, d) => { const el = d.element ?? d; el.querySelectorAll?.("details").forEach(x => x.addEventListener("toggle", () => d.setPosition?.({ height: "auto" }))); render?.(el); },
    buttons: (botones ?? [{ action: "ok", label: ok, icon: icono, default: true }]).map(b => ({ ...b, callback: (ev, el) => ({ ...datos(el), boton: b.action }) }))
  });
  return v && typeof v === "object" ? v : null;
}
export const confirma = (titulo, texto) => foundry.applications.api.DialogV2.confirm({ window: { title: titulo }, classes: [ID, "vb-dialogo"], rejectClose: false, content: `<p>${texto}</p>` });
export async function elegirVilnacido(titulo, { lista = vilnacidos(), texto = "" } = {}) {
  if (!lista.length) return void ui.notifications.warn(t("vileborn.UI.NoHayVilnacidosQueElegir"));
  if (lista.length === 1) return lista[0];
  const v = await pregunta({ titulo, contenido: `${texto ? `<p>${texto}</p>` : ""}${fichas("a", Object.fromEntries(lista.map(a => [a.uuid, a.name])), lista[0].uuid, { clase: "vb-largas" })}` });
  return v ? fromUuidSync(v.a) : null;
}

/* Lo que un jugador no puede tocar lo hace el cliente de la Oscuridad. */
export const DELEGADO = {};
export async function delegar(que, datos) {
  if (game.user === game.users.activeGM) return DELEGADO[que](datos);
  if (!game.users.activeGM) return void ui.notifications.warn(t("vileborn.UI.HaceFaltaQueLaOscuridadEste"));
  game.socket.emit(`system.${ID}`, { que, datos }); return true;
}
export const alRecibir = m => { if (game.user === game.users.activeGM && Object.hasOwn(DELEGADO, m?.que)) return DELEGADO[m.que](m.datos ?? {}); };
