/** Convierte las tablas del sistema en datos de objetos. Lo usan los compendios y la creación guiada. */
import { icono, slug } from "./config.mjs";
import { TRASFONDOS } from "./trasfondos.mjs";
import { HERENCIAS } from "./herencias.mjs";

export const itemTrasfondo = k => { const t = TRASFONDOS[k]; return { name: t.label, type: "trasfondo", img: icono(`tras-${k}`), system: { clave: k, texto: t.lema, pag: t.pag, enfoques: t.enfoques, personalidad: t.personalidad, entrenamiento: t.entrenamiento } }; };
export const itemHerencia = k => { const h = HERENCIAS[k]; return { name: h.label, type: "herencia", img: icono(`her-${k}`), system: { clave: k, texto: h.lema, pag: h.pag, enfoques: h.enfoques, personalidad: h.personalidad, entrenamiento: h.entrenamiento, impulso: h.impulso, marcas: h.marcas } }; };
export const itemAptitud = (k, i) => { const { nombre, ...a } = TRASFONDOS[k].aptitudes[i]; return { name: nombre, type: "aptitud", img: icono(`tras-${k}`), system: { ...a, trasfondo: k, clave: slug(nombre), pag: TRASFONDOS[k].pag + 1 } }; };
export const itemDon = (k, i) => { const { nombre, ...d } = HERENCIAS[k].dones[i]; return { name: nombre, type: "don", img: icono(`don-${k}-${i + 1}`), system: { ...d, herencia: k, numero: i + 1, clave: slug(nombre), pag: HERENCIAS[k].pag + (i < 4 ? 2 : 3) } }; };
/** Dones que aún no tiene, para elegir o tirar al azar (48). */
export const donesLibres = (k, tiene = []) => (HERENCIAS[k]?.dones ?? []).map((d, i) => ({ i, nombre: d.nombre, texto: d.texto })).filter(d => !tiene.includes(slug(d.nombre)));
