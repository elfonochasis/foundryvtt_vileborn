// Genera assets/iconos/ a partir de game-icons.net (CC BY 3.0) como manchas de tinta. Uso: node tools/iconos.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
import * as C from "../module/config.mjs";
import { TRASFONDOS } from "../module/trasfondos.mjs";
import { HERENCIAS } from "../module/herencias.mjs";
import { RECURSOS, RETOS, SECUNDARIOS } from "./retos.mjs";
const { icons } = createRequire(import.meta.url)("@iconify-json/game-icons/icons.json");
const OUT = new URL("../assets/iconos/", import.meta.url).pathname, { slug } = C;
const T = { negro: "#1a171a", sangre: "#7a0b16", noche: "#0f2436", gris: "#4b4a50" };
const DONES = {
  cantasangre: ["heart-beats", "muscle-up", "brain-tentacle", "footprint", "fog", "lips", "bloody-sword", "eyeball", "broken-heart"],
  danzasombra: ["dark-squad", "ice-cube", "lips", "shadow-follower", "ninja-heroic-stance", "portal", "tentacle-strike", "screaming", "invisible"],
  hablamuertos: ["graveyard", "ghost", "ghost-ally", "death-zone", "spectre", "hourglass", "skull-bolt", "heart-minus", "angel-outfit"],
  metamorfo: ["werewolf", "sharp-smile", "wolf-head", "wolf-howl", "paw", "healing", "pounce", "claws", "gorilla"],
  morabosques: ["tree-roots", "dew", "oak", "vine-whip", "flowers", "trail", "whirlwind", "mountains", "forest"],
  siembrarruina: ["crystal-ball", "split-cross", "lightning-storm", "perspective-dice-six-faces-random", "crow-dive", "brain-freeze", "voodoo-doll", "mirror-mirror", "night-sleep"],
  tejesuertes: ["card-ace-spades", "falling", "fox-head", "lyre", "shaking-hands", "jester-hat", "mirror-mirror", "fairy", "gold-stack"]
};
const RETO = { Poltergeist: "ghost", Retornado: "raise-zombie", "Mártir guardián": "crowned-skull", Ligado: "shaking-hands", Raptor: "baby-face", Susurrante: "fairy", Deshecho: "half-dead", Depredador: "wolf-head", Amalgama: "tentacle-heart", Súcubo: "cultist", Arpía: "harpy", Bruja: "witch-flight", Íncubo: "imp", Titiritero: "puppet", Hambruna: "shadow-grasp", Sangrejoven: "female-vampire", Sangrenoble: "vampire-dracula", Sangreantigua: "swamp-bat", Trol: "troll", Putrefacto: "evil-tree", Llagavieja: "stag-head", "Baile de la corte": "ballerina-shoes", Duelo: "sword-clash", Investigación: "magnifying-glass" };
const MAPA = {
  "act-vilnacido": ["cowled", T.negro], "act-reto": ["shadow-grasp", T.sangre], "act-secundario": ["drama-masks", T.gris],
  "tipo-trasfondo": ["pocket-watch", T.gris], "tipo-herencia": ["evil-moon", T.sangre], "tipo-aptitud": ["skills", T.gris], "tipo-don": ["burning-eye", T.sangre], "tipo-recurso": ["knapsack", T.noche],
  "comp-herida": ["bleeding-wound", T.sangre], "comp-impulso": ["evil-moon", T.sangre], "comp-intensidad": ["lightning-storm", T.noche],
  ...Object.fromEntries(Object.entries(C.ESTADOS).map(([k, e]) => [`estado-${k}`, [e.glifo, T.negro]])),
  ...Object.fromEntries(Object.entries(TRASFONDOS).map(([k, t]) => [`tras-${k}`, [t.glifo, T.gris]])),
  ...Object.fromEntries(Object.entries(HERENCIAS).flatMap(([k, h]) => [[`her-${k}`, [h.glifo, h.tinta]], ...DONES[k].map((g, i) => [`don-${k}-${i + 1}`, [g, h.tinta]])])),
  ...Object.fromEntries(RETOS.map(r => [`reto-${slug(r.nombre)}`, [RETO[r.nombre], C.CATEGORIAS[r.categoria].tinta]])),
  ...Object.fromEntries(SECUNDARIOS.map(s => [`sec-${slug(s[0])}`, [s[6], T.gris]])),
  ...Object.fromEntries(RECURSOS.map(r => [`rec-${slug(r[0])}`, [r[4], T.noche]]))
};
const faltan = Object.entries({ ...MAPA, fuera: ["death-skull"] }).filter(([, [g]]) => !icons[g]);
if (faltan.length) { console.error("Glifos inexistentes:", faltan.map(([k, [g]]) => `${k}→${g}`).join(", ")); process.exit(1); }
/** Azar repetible por nombre: cada mancha tiene su perfil. */
function azar(s) { let x = [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261); return () => { x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0; x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0; return ((x ^= x >>> 16) >>> 0) / 2 ** 32; }; }
function mancha(r) {
  const n = 22, p = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, d = 226 + r() * 24 - (i % 2) * 12 * r(); return [256 + Math.cos(a) * d, 256 + Math.sin(a) * d]; });
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = q => q.map(v => v.toFixed(0)).join(" ");
  return `M${f(m(p[n - 1], p[0]))}${p.map((q, i) => `Q${f(q)} ${f(m(q, p[(i + 1) % n]))}`).join("")}Z`;
}
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const svg = c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${c}</svg>\n`;
for (const [archivo, [glifo, tinta]] of Object.entries(MAPA)) fs.writeFileSync(`${OUT}${archivo}.svg`, svg(`<path fill="${tinta}" d="${mancha(azar(archivo))}"/><g transform="translate(92 92) scale(.64)">${icons[glifo].body.replaceAll("currentColor", "#f4f2ee")}</g>`));
// Estados de token: glifo solo, claro, como los de Foundry.
for (const [k, g] of [...Object.entries(C.ESTADOS).map(([k, e]) => [k, e.glifo]), ["fuera", "death-skull"]]) fs.writeFileSync(`${OUT}token-${k}.svg`, svg(icons[g].body.replaceAll("currentColor", "#fff")));
console.log(`${fs.readdirSync(OUT).length} iconos`);
