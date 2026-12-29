/** Contenido de los compendios, montado a partir de las tablas del sistema. */
import { createHash } from "node:crypto";
import * as C from "../module/config.mjs";
import * as O from "../module/objetos.mjs";
import { DISTINTIVOS, NOMBRES, SUCESOS, TRASFONDOS } from "../module/trasfondos.mjs";
import { HERENCIAS } from "../module/herencias.mjs";
import { COMP_RETO, COMUN, RECURSOS, RETOS, SECUNDARIOS } from "./retos.mjs";
const { icono, slug } = C;
export const id = s => { const h = createHash("sha256").update(s).digest(), abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; return Array.from({ length: 16 }, (_, i) => abc[h[i] % 62]).join(""); };

const trasfondos = Object.keys(TRASFONDOS).flatMap(k => [O.itemTrasfondo(k), ...TRASFONDOS[k].aptitudes.map((_, i) => O.itemAptitud(k, i))]);
const herencias = Object.keys(HERENCIAS).flatMap(k => [O.itemHerencia(k), ...HERENCIAS[k].dones.map((_, i) => O.itemDon(k, i))]);
const recursos = RECURSOS.map(([name, texto, [material = ""], consumible, ]) => ({ name, type: "recurso", img: icono(`rec-${slug(name)}`), system: { clave: slug(name), texto, material, consumible, cantidad: 1, pag: 143 } }));
const retos = RETOS.map(r => ({ name: r.nombre, type: "reto", img: icono(`reto-${slug(r.nombre)}`), system: { clave: slug(r.nombre), categoria: r.categoria, texto: r.texto, pag: r.pag, progreso: { value: 0, max: r.exitos }, dificultades: r.dificultades, oscuro: r.oscuro, detonantes: r.detonantes, complicaciones: COMP_RETO[r.nombre] ?? COMUN[r.categoria]?.comp ?? [], reglas: [...new Set([...r.reglas, ...(COMUN[r.categoria]?.reglas ?? [])])] } }));
const secundarios = SECUNDARIOS.map(([name, grupo, pag, texto, papel, interpretacion]) => ({ name, type: "secundario", img: icono(`sec-${slug(name)}`), system: { clave: slug(name), grupo, pag, texto, papel, interpretacion } }));
/** Raphaël, el ejemplo de la página 26. */
const raphael = { name: "Raphaël de Normante", type: "vilnacido", img: icono("her-cantasangre"), system: { lema: "La sangre lo es todo", enfoques: { fuerza: 10, voluntad: 6, influencia: 10, razon: 6, precision: 6, subterfugio: 6 }, personalidad: ["Refinado", "Valiente"], entrenamiento: ["Esgrima", "Etiqueta"], avances: [{}, {}, {}], creado: true }, items: [O.itemTrasfondo("noble"), O.itemAptitud("noble", 0), O.itemHerencia("cantasangre"), O.itemDon("cantasangre", 0)] };

const tabla = (nombre, filas, pag) => ({ name: nombre, img: "icons/svg/d20-grey.svg", description: `<p>Vileborn, pág. ${pag}.</p>`, formula: `1d${filas.length}`, replacement: true, displayRoll: true, results: filas.map((t, i) => ({ _id: id(`${nombre}${i}`), type: "text", name: "", img: null, description: t, weight: 1, range: [i + 1, i + 1], drawn: false })) });
const tablas = [
  ...Object.entries(NOMBRES).map(([k, l]) => ({ g: "Nombres", ...tabla(k === "Apellidos" ? "Apellidos" : `Nombres ${k.toLowerCase()}`, l, 88) })), ...Object.entries(DISTINTIVOS).map(([k, l]) => ({ g: "Rasgos distintivos", ...tabla(k, l, 89) })), ...Object.entries(SUCESOS).map(([k, l]) => ({ g: "Sucesos del pasado", ...tabla(k, l, 90) })),
  { g: "Oscuridad", ...tabla("La Oscuridad es…", C.ORIGENES, 208) }, { g: "Oscuridad", ...tabla("Luminarios de la Orden", SECUNDARIOS.filter(s => s[1].startsWith("Luminarios")).map(s => `${s[0]}. ${s[3]} ${s[4]}`), 187) }
];

const li = l => `<ul>${l.map(x => `<li>${x}</li>`).join("")}</ul>`, pag = t => `<p><em>${/[-y,]/.test(String(t)) ? "Págs." : "Pág."} ${t}.</em></p>`;
const tb = (cab, filas) => `<table><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const paginas = [
  ["Pruebas", li(["Un dado del enfoque elegido, +1 si encaja algún rasgo de personalidad y +1 si encaja alguno de entrenamiento.", "Cuenta el dado más alto. Si supera la dificultad, éxito. Si la iguala, éxito y complicación. Si no llega, complicación.", "En el segundo acto se guardan hasta 2 dados, y en el tercero, hasta 3: cada uno que supera es un éxito."]) + tb(["Dificultad", ""], Object.entries(C.DIFICULTADES)) + tb(["Enfoque", "Cuándo"], Object.values(C.ENFOQUES).map(e => [e.label, e.nota])) + pag("102-109, 197 y 205")],
  ["Éxitos y complicaciones", "<h3>Un éxito sirve para</h3>" + li(["Lograr el objetivo.", "Descubrir información.", "Quitar una herida o un estado, propio o de un aliado."]) + "<h3>Una complicación puede</h3>" + li(["Aumentar la intensidad de la escena.", "Imponer un estado.", "Infligir una herida.", "Despertar un impulso."]) + "<p>Una complicación nunca anula un éxito.</p>" + pag("108-111")],
  ["Estados y heridas", tb(["Estado", "Efecto"], Object.values(C.ESTADOS).map(e => [e.label, e.nota])) + li(["Un estado que ya se tenía se convierte en una herida.", "La cuarta herida deja fuera de juego.", "Se vuelve al final de la escena si no hay amenazas, o antes si un aliado supera una prueba.", "Si todo el grupo cae, hay peligro de muerte."]) + pag("110-113")],
  ["Ventaja y desventaja", li(["Prueba con ventaja: puedes repetir un dado que no haya superado la dificultad.", "Prueba con desventaja: debes repetir un dado con éxito.", "Reacción: se tiran dos dados y cuenta el mejor o el peor.", "No se acumulan. Si hay de los dos tipos, manda el más numeroso; si empatan, se anulan.", "Los bonificadores y penalizadores se suman a cada dado y sí se acumulan."]) + pag("114-115")],
  ["Entre vilnacidos", li(["Ayudar da ventaja y no gasta la acción, pero las complicaciones también alcanzan a quien ayuda.", "Entorpecer da desventaja. Si la prueba tiene éxito, quien entorpece sufre una complicación.", "Enfrentamiento: gana el resultado individual más alto.", "Choque: quien saca más inflige un estado o una herida. En empate, los dos."]) + pag("118-119")],
  ["Reacciones", li(["Un solo dado del enfoque que se pide, sin personalidad ni entrenamiento.", "Resiste quien iguala o supera la dificultad.", "No gastan la acción."]) + pag("120-121")],
  ["Pruebas oscuras", "<p>La Oscuridad tira 1d12 junto a los dados del vilnacido.</p>" + tb(["Oscuridad", "Complicación con"], Object.entries(C.OSCURIDAD).sort((a, b) => b[0] - a[0]).map(([n, t]) => [t, `${n} o más`])) + li(["Contra un vilipendiado se aplica la tabla de su reto.", "Al explorar la herencia se marca una casilla y el d12 cuenta también como dado propio. La fuerza depende de las marcas: 1, débil; 2, normal; 3, fuerte.", "Al explorar la herencia no se aplican los efectos del reto."]) + pag("122-129")],
  ["Dones e impulso", li(["Un don se marca al usarlo, sin prueba, y no se repite hasta borrar la marca.", "Resistir el impulso es una reacción de voluntad contra el número de casillas marcadas.", "Ceder borra todas las marcas y tiene consecuencias oscuras."]) + pag("130-133")],
  ["Lazos y motivaciones", li(["Un lazo va de 4 a 10. Tras la tirada de otro, sustituye un dado menor por su valor. No afecta al dado oscuro. Se recupera al cambiar de acto.", "Sube en 1 con cada momento significativo.", "Aspiración: quita una herida. Deber: quita un estado. Se recuperan con un progreso significativo."]) + pag("134-137")],
  ["Ensueño", tb(["Método", "Adicción", ""], Object.values(C.METODOS).map(m => [m.label, `1d${m.dado}`, m.nota])) + li(["Cura todas las heridas y borra las marcas de herencia y dones.", "Crea adicción con 1 en el primer acto, 1-2 en el segundo y 1-3 en el tercero.", "La Oscuridad gasta un punto de adicción para causar una complicación.", "Fabricarlo es una prueba fácil (4) de precisión o razón: una dosis por vilnacido, y una más por cada éxito adicional."]) + pag("138-140, 197 y 205")],
  ["Turnos y retos", li(["En cada turno, cada vilnacido hace una acción, en el orden que quieran. Se puede renunciar.", "La Oscuridad no tiene turno: actúa con complicaciones, el dado oscuro y los detonantes.", "Cada éxito marca una casilla del reto. Las rojas activan un detonante.", "El modificador del reto se suma a la dificultad base."]) + pag("98-99 y 215-216")],
  ["Crecimiento", li(["Cada acto permite una mejora de cada tipo: un enfoque, un rasgo de personalidad, uno de entrenamiento y un don.", "Sin actos: como mucho un avance por sesión, y 3 de cada tipo en total."]) + pag("188, 196, 204 y 210")]
];
const reglas = [{ name: "Pantalla de la Oscuridad", pages: paginas.map(([name, content], i) => ({ _id: id(`pantalla${i}`), name, type: "text", title: { show: true, level: 1 }, text: { format: 1, content }, sort: (i + 1) * 100000, ownership: { default: -1 } })) }];

export const PACKS = [
  { name: "trasfondos", label: "Trasfondos y aptitudes", type: "Item", ver: true, docs: trasfondos, carpetas: d => TRASFONDOS[d.system.trasfondo || d.system.clave].label },
  { name: "herencias", label: "Herencias oscuras y dones", type: "Item", ver: true, docs: herencias, carpetas: d => HERENCIAS[d.system.herencia || d.system.clave].label },
  { name: "recursos", label: "Recursos", type: "Item", ver: true, docs: recursos },
  { name: "vilnacidos", label: "Vilnacido de ejemplo", type: "Actor", ver: true, docs: [raphael] },
  { name: "retos", label: "Vilipendiados y otros retos", type: "Actor", docs: retos, carpetas: d => C.CATEGORIAS[d.system.categoria].plural },
  { name: "secundarios", label: "Personajes secundarios", type: "Actor", docs: secundarios, carpetas: d => d.system.grupo },
  { name: "tablas", label: "Tablas", type: "RollTable", docs: tablas, carpetas: d => d.g },
  { name: "reglas", label: "Pantalla de la Oscuridad", type: "JournalEntry", ver: true, docs: reglas }
];
const COLECCION = { Item: "items", Actor: "actors", RollTable: "tables", JournalEntry: "journal" };
/** Documentos listos para compilar, con _id, _key y carpetas. */
export function documentos(pack) {
  const col = COLECCION[pack.type], salida = [], carpetas = new Map(), vistos = new Set();
  for (const { g, ...d } of pack.docs) {
    const _id = id(`${pack.name}/${d.type ?? ""}/${d.name}`); if (vistos.has(_id)) throw new Error(`Repetido: ${pack.name}/${d.name}`); vistos.add(_id);
    let folder = null; const c = pack.carpetas?.({ ...d, g });
    if (c) { if (!carpetas.has(c)) { const f = id(`${pack.name}/carpeta/${c}`); carpetas.set(c, f); salida.push({ _id: f, _key: `!folders!${f}`, name: c, type: pack.type, sorting: "m", sort: carpetas.size * 1000, color: null, folder: null, flags: {} }); } folder = carpetas.get(c); }
    const doc = { ...d, _id, _key: `!${col}!${_id}`, folder, sort: vistos.size * 1000, flags: {}, ownership: { default: 0 } };
    if (pack.type === "Actor") Object.assign(doc, { items: (d.items ?? []).map((i, n) => { const x = id(`${_id}${n}`); return { ...i, _id: x, _key: `!actors.items!${_id}.${x}`, effects: [], flags: {}, folder: null, sort: n * 1000, ownership: { default: 0 } }; }), effects: [], prototypeToken: { name: d.name, actorLink: d.type !== "secundario", disposition: d.type === "reto" ? -1 : d.type === "vilnacido" ? 1 : 0, displayName: 20, displayBars: 0, bar1: { attribute: d.type === "vilnacido" ? "heridas" : null }, texture: { src: d.img } } });
    if (pack.type === "Item") doc.effects = [];
    if (pack.type === "RollTable") doc.results = d.results.map(r => ({ ...r, _key: `!tables.results!${_id}.${r._id}` }));
    if (pack.type === "JournalEntry") doc.pages = d.pages.map(x => ({ ...x, _key: `!journal.pages!${_id}.${x._id}` }));
    salida.push(doc);
  }
  return salida;
}
