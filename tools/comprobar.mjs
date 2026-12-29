// Comprueba que existe todo lo que se cita: manifiesto, plantillas, iconos y acciones.
import fs from "node:fs";
import Handlebars from "handlebars";
import * as C from "../module/config.mjs";
import { PACKS, documentos } from "./contenido.mjs";
const m = JSON.parse(fs.readFileSync("system.json", "utf8"));
const faltan = [...m.esmodules, ...m.styles, ...m.languages.map(l => l.path), m.license].filter(f => !fs.existsSync(f));
for (const p of m.packs) if (!PACKS.some(x => x.name === p.name && x.type === p.type)) faltan.push(`compendio ${p.name}`);
const texto = d => fs.readdirSync(d, { withFileTypes: true }).map(e => (e.isDirectory() ? texto(`${d}/${e.name}`) : fs.readFileSync(`${d}/${e.name}`, "utf8"))).join("\n");
const js = texto("module") + fs.readFileSync("vileborn.mjs", "utf8"), hbs = texto("templates");
for (const [, t] of js.matchAll(/templates\/([\w-]+)\.hbs|pintar\("([\w-]+)"/g)) if (t && !fs.existsSync(`templates/${t}.hbs`)) faltan.push(`templates/${t}.hbs`);
for (const [, t] of js.matchAll(/\bnota\(\w+, "([\w-]+)"/g)) if (!fs.existsSync(`templates/chat-${t}.hbs`)) faltan.push(`chat-${t}.hbs`);
const docs = PACKS.flatMap(documentos);
const iconos = [...JSON.stringify(docs).matchAll(/assets\/iconos\/([\w-]+)\.svg/g)].map(x => x[1]);
iconos.push(...Object.keys(C.ESTADOS).flatMap(k => [`token-${k}`, `estado-${k}`]), ...Object.keys(C.TIPOS_ITEM).map(k => `tipo-${k}`), "token-fuera", "comp-herida", "comp-impulso", "comp-intensidad", "act-vilnacido", "act-reto", "act-secundario");
for (const i of new Set(iconos)) if (!fs.existsSync(`assets/iconos/${i}.svg`)) faltan.push(`icono ${i}`);
for (const [, u] of fs.readFileSync("styles/vileborn.css", "utf8").matchAll(/url\("\.\.\/([^"]+)"\)/g)) if (!fs.existsSync(u)) faltan.push(u);
for (const t of fs.readdirSync("templates")) Handlebars.precompile(fs.readFileSync(`templates/${t}`, "utf8"));
for (const [, a] of hbs.matchAll(/data-action="(\w+)"/g)) if (!new RegExp(`\\b${a}\\b\\s*[:(,}]`).test(js)) faltan.push(`acción ${a}`);
for (const [, a] of js.matchAll(/accion: "(\w+)"/g)) if (!new RegExp(`\\n  (async )?${a}[:(]`).test(js)) faltan.push(`botón ${a}`);
if (faltan.length) { console.error("Faltan:", [...new Set(faltan)].join(", ")); process.exit(1); }
console.log(`Todo en orden: ${docs.length} documentos, ${new Set(iconos).size} iconos en uso`);
