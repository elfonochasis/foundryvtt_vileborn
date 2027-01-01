import * as C from "./module/config.mjs";
import { ITEMS, RetoData, SecundarioData, VilnacidoData } from "./module/datos.mjs";
import { VBActor, VBItem } from "./module/actor.mjs";
import { prepararMensaje, prueba, reaccion } from "./module/tirada.mjs";
import { usarAptitud, usarDon, usarEnsueno, usarRecurso } from "./module/dones.mjs";
import { HojaObjeto, HojaReto, HojaSecundario, HojaVilnacido } from "./module/hojas.mjs";
import { Creacion } from "./module/creacion.mjs";
import { abrirMesa, abrirTurnos, origen, refrescar } from "./module/mesa.mjs";
import { alRecibir, miPersonaje } from "./module/tarjetas.mjs";
import { buscarLaminas, importarManual } from "./module/manual.mjs";
import { deFabrica, retratoDe } from "./module/laminas.mjs";
import { registrarSoporte } from "./module/soporte.mjs";
import { t as tr, D } from "./module/i18n.mjs";

const { ID, RUTA } = C;
registrarSoporte({ id: ID, tipo: "system", titulo: D("vileborn.Datos._.Vileborn", "Vileborn"), repo: "https://github.com/elfonochasis/foundryvtt_vileborn" });

Hooks.once("init", () => {
  game.vileborn = { config: C, prueba, reaccion, usarDon, abrirMesa, abrirTurnos, origen, crear: a => new Creacion(a).render({ force: true }), macro };
  CONFIG.Actor.documentClass = VBActor; CONFIG.Item.documentClass = VBItem;
  Object.assign(CONFIG.Actor.dataModels, { vilnacido: VilnacidoData, reto: RetoData, secundario: SecundarioData }); Object.assign(CONFIG.Item.dataModels, ITEMS);
  CONFIG.Actor.trackableAttributes = { vilnacido: { bar: ["heridas"], value: ["marcas", "ensueno"] }, reto: { bar: ["progreso"], value: [] }, secundario: { bar: [], value: [] } };
  CONFIG.Combat.initiative = { formula: "0", decimals: 0 }; // Vileborn no tiene iniciativa: cada grupo elige el orden (98)

  // Los seis estados y «fuera de juego». v13 los guarda en una lista y v14, por clave.
  const propios = [...Object.entries(C.ESTADOS).map(([id, e]) => ({ id, name: e.label, img: C.icono(`token-${id}`) })), { id: "fuera", name: tr("vileborn.UI.FueraDeJuego"), img: C.icono("token-fuera") }];
  if (Array.isArray(CONFIG.statusEffects)) CONFIG.statusEffects = propios;
  else { for (const k of Object.keys(CONFIG.statusEffects)) delete CONFIG.statusEffects[k]; for (const e of propios) CONFIG.statusEffects[e.id] = e; }
  Object.assign(CONFIG.specialStatusEffects ?? {}, { DEFEATED: "fuera" });

  const { DocumentSheetConfig } = foundry.applications.apps, hoja = (doc, clase, types, label) => DocumentSheetConfig.registerSheet(doc, ID, clase, { types, makeDefault: true, label });
  hoja(Actor, HojaVilnacido, ["vilnacido"], tr("vileborn.UI.VilebornVilnacido")); hoja(Actor, HojaReto, ["reto"], tr("vileborn.UI.VilebornReto")); hoja(Actor, HojaSecundario, ["secundario"], tr("vileborn.UI.VilebornPersonajeSecundario")); hoja(Item, HojaObjeto, Object.keys(ITEMS), tr("vileborn.UI.VilebornObjeto"));

  const ajuste = (clave, d) => game.settings.register(ID, clave, { scope: "world", config: false, onChange: () => refrescar(), ...d });
  ajuste("progresion", { config: true, type: String, default: "actos", name: tr("vileborn.UI.Progresion"), hint: tr("vileborn.UI.EnTresActosPag180O"), choices: { actos: tr("vileborn.UI.EnTresActos"), rapida: tr("vileborn.UI.Rapida") } });
  ajuste("detonantes", { config: true, type: Boolean, default: true, name: tr("vileborn.UI.DetonantesAutomaticos"), hint: tr("vileborn.UI.AlMarcarUnaCasillaRojaDe") });
  ajuste("progresoVisible", { config: true, type: Boolean, default: false, name: tr("vileborn.UI.MostrarElProgresoDelReto"), hint: tr("vileborn.UI.LosJugadoresVenLasCasillasDel") });
  ajuste("acto", { type: Number, default: 1 }); ajuste("retoActivo", { type: String, default: "" }); ajuste("reserva", { type: Array, default: [] }); ajuste("laminas", { type: Array, default: [] });
  ajuste("turno", { type: Object, default: { activo: false, n: 0, hechos: [], pasan: [] } });
  game.settings.registerMenu(ID, "importarManual", {
    name: tr("vileborn.UI.ImportarDeTuManual"), label: tr("vileborn.UI.ElegirPdf"), icon: "fa-solid fa-book-open", restricted: true, hint: tr("vileborn.UI.SacaDeTuPropioPdfLas"),
    type: class extends foundry.applications.api.ApplicationV2 { async render() { importarManual(); return this; } }
  });
  return foundry.applications.handlebars.loadTemplates(["parte-anillo", "parte-suelo", "chat-botones"].map(t => `${RUTA}/templates/${t}.hbs`));
});

Hooks.once("ready", async () => { game.socket.on(`system.${ID}`, alRecibir); await buscarLaminas(); refrescar(); });
Hooks.on("renderChatMessageHTML", prepararMensaje);
for (const h of ["updateActor", "createActor", "deleteActor", "createActiveEffect", "deleteActiveEffect", "createItem", "updateItem", "deleteItem"]) Hooks.on(h, () => game.ready && refrescar());
// Un reto recién llegado del compendio se viste con la ilustración importada.
Hooks.on("preCreateActor", (a, d) => { const r = a.type === "reto" && deFabrica(a._source.img) ? retratoDe("reto", a.system.categoria) : null; if (r) a.updateSource({ img: r.img, "prototypeToken.texture.src": r.ficha }); });

Hooks.on("getSceneControlButtons", controles => {
  const t = controles.tokens; if (!t?.tools) return;
  t.tools.vbMesa = { name: "vbMesa", title: tr("vileborn.UI.MesaDeLaOscuridad"), icon: "fa-solid fa-moon", order: 90, button: true, visible: game.user.isGM, onChange: () => abrirMesa() };
  t.tools.vbPersonaje = { name: "vbPersonaje", title: tr("vileborn.UI.AbrirMiVilnacido"), icon: "fa-solid fa-user-large", order: 91, button: true, visible: true, onChange: () => conPersonaje(a => a.sheet.render({ force: true })) };
  t.tools.vbEnsueno = { name: "vbEnsueno", title: tr("vileborn.UI.ConsumirEnsueno"), icon: "fa-solid fa-syringe", order: 92, button: true, visible: true, onChange: () => conPersonaje(usarEnsueno) };
});
const conPersonaje = f => { const a = miPersonaje(); return a ? f(a) : void ui.notifications.warn(tr("vileborn.UI.SeleccionaLaFichaDeTuVilnacido")); };

/** Usa un don, una aptitud o un recurso desde la barra de macros. */
function macro(tipo, nombre) {
  return conPersonaje(a => { const i = a.items.find(x => x.type === tipo && x.name === nombre); return i ? { don: usarDon, aptitud: usarAptitud, recurso: usarRecurso }[tipo](a, i) : void ui.notifications.warn(tr("vileborn.UI.NameNoTieneNombre", { name: a.name, nombre })); });
}
Hooks.on("hotbarDrop", (barra, datos, hueco) => {
  const i = datos.type === "Item" ? fromUuidSync(datos.uuid) : null; if (!["don", "aptitud", "recurso"].includes(i?.type)) return;
  Macro.implementation.create({ name: i.name, type: "script", img: i.img, command: `game.vileborn.macro(${JSON.stringify(i.type)}, ${JSON.stringify(i.name)});` }).then(m => game.user.assignHotbarMacro(m, hueco));
  return false;
});
