// Genera los trazos de la hoja (anillo de rasgos y línea del suelo) como plantillas. Uso: node tools/dibujos.mjs
import fs from "node:fs";
let x = 20251498; const r = () => { x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0; x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0; return ((x ^= x >>> 16) >>> 0) / 2 ** 32; };
const f = v => v.toFixed(1);
/** Escritura ilegible a lo largo de un camino: p(t) da [x, y, nx, ny], con la normal hacia fuera. */
function garabato(p, largo, alto) {
  let d = "", s = 0; const punto = (q, h) => { const [a, b, nx, ny] = p(Math.min(1, q / largo)); return `${f(a + nx * h)} ${f(b + ny * h)}`; };
  while (s < largo) { const palabra = 9 + r() * 26, fin = Math.min(largo, s + palabra); d += `M${punto(s, 0)}`; while (s < fin) { const paso = 1.6 + r() * 2.4, h = alto * (.35 + r() * .9) * (r() < .16 ? 1.7 : 1); d += `Q${punto(s + paso * .5, h)} ${punto(s + paso, r() * alto * .25)}`; s += paso; } s += 3 + r() * 5; }
  return d;
}
const arco = (cx, cy, R, a0, a1) => t => { const a = a0 + (a1 - a0) * t; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R, Math.cos(a), Math.sin(a)]; };
const IZQ = [[90, 183], [62, 325], [90, 466], [172, 585], [294, 662]], TODOS = [...IZQ, ...IZQ.map(([a, b]) => [846 - a, b])], S = 1.12;
const aros = [0, 1, 2].map(i => `<path id="vb-g${i}" d="${garabato(arco(0, 0, 66 * S, r() * 6, r() * 6 + 6.6), 66 * S * 6.4, 5.5)}"/>`).join("");
const ondas = [96, 128, 160, 192, 224].map(R => `<circle cx="423" cy="330" r="${R}"/>`).join("");
fs.writeFileSync("templates/parte-anillo.hbs", `<svg class="vb-anillo" viewBox="0 0 846 740" aria-hidden="true"><defs>${aros}</defs><g class="vb-ondas">${ondas}</g><path class="vb-linea" d="M140 100A361 361 0 1 0 706 100"/><path class="vb-linea" d="M28 -40Q70 22 115 38Q423 158 731 38Q776 22 818 -40"/>${TODOS.map(([a, b], i) => `<g transform="translate(${a} ${b})"><circle class="vb-aro" r="${f(62 * S)}"/><circle class="vb-costura" r="${f(57 * S)}"/><use class="vb-garabato" href="#vb-g${i % 3}" transform="rotate(${i * 37})"/></g>`).join("")}</svg>\n`);
const suelo = t => { const X = t * 1200; return [X, 78 - Math.sin(t * Math.PI) * 68, Math.cos(t * Math.PI) * .18, -1]; };
fs.writeFileSync("templates/parte-suelo.hbs", `<svg class="vb-suelo-linea" viewBox="0 0 1200 86" preserveAspectRatio="none" aria-hidden="true"><path class="vb-linea" d="M${Array.from({ length: 41 }, (_, i) => suelo(i / 40).slice(0, 2).map(f).join(" ")).join("L")}"/><path class="vb-garabato" d="${garabato(suelo, 1210, 6)}"/></svg>\n`);
console.log(["anillo", "suelo"].map(n => `${n}: ${Math.round(fs.statSync(`templates/parte-${n}.hbs`).size / 1024)} KB`).join(", "));
