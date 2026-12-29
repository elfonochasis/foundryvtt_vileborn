/** Imágenes en uso: las del sistema o las que se hayan importado del manual (ver manual.mjs). */
import { ID, RUTA } from "./config.mjs";
export const CARPETA = `${ID}-manual`;
export const hay = n => (game.settings.get(ID, "laminas") ?? []).includes(n);
export const lamina = n => `${CARPETA}/${n}.webp`;
export const deFabrica = img => !img || img.startsWith(`${RUTA}/`) || img.startsWith("icons/svg/");
/** Figura del centro de la hoja: retrato propio, ilustración del manual o emblema de tinta. */
export function figura(actor) {
  const k = actor.system.herencia?.system.clave;
  if (!deFabrica(actor.img) && !actor.img.startsWith(`${CARPETA}/`)) return { img: actor.img, propia: true };
  if (k && hay(`her-${k}`)) return { img: lamina(`her-${k}`), manual: true };
  return { img: k ? `${RUTA}/assets/arte/her-${k}.webp` : "", emblema: true };
}
export const figuraReto = r => (!deFabrica(r.img) && !r.img.startsWith(`${CARPETA}/`) ? r.img : hay(`cat-${r.system.categoria}`) ? lamina(`cat-${r.system.categoria}`) : "");
/** Retrato y ficha para un actor que aún lleva los del sistema. */
export function retratoDe(tipo, k) {
  const n = tipo === "vilnacido" ? `her-${k}` : `cat-${k}`, cara = n.replace(/^(her|cat)/, "cara");
  if (k && hay(n)) return { img: lamina(n), ficha: lamina(cara) };
  return tipo === "vilnacido" && k ? { img: `${RUTA}/assets/iconos/her-${k}.svg`, ficha: `${RUTA}/assets/iconos/her-${k}.svg` } : null;
}
