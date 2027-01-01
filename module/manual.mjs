/**
 * Ilustraciones y páginas del manual. El sistema no las distribuye: la Oscuridad elige su PDF y todo se
 * extrae en su navegador y se guarda en una carpeta de datos que comparten sus mundos.
 */
import { CATEGORIAS, ID } from "./config.mjs";
import { HERENCIAS } from "./herencias.mjs";
import { TRASFONDOS } from "./trasfondos.mjs";
import { CARPETA, deFabrica, retratoDe } from "./laminas.mjs";
import { casilla, campo, pregunta } from "./tarjetas.mjs";
import { t, registraDatos } from "./i18n.mjs";
export const PAGINAS = 267;
/** Caras que no están arriba del todo: centro x, centro y y lado, en tanto por uno del ancho, el alto y el alto. */
const CARAS = { caido: [.56, .15, .2], bestial: [.6, .3, .42], sombra: [.5, .17, .34] };
/** Diarios: [título, primera y última página del PDF, solo Oscuridad]. */
export const DIARIOS = [["Manual: el juego en diez páginas", 8, 21, false], ["Manual: personajes", 22, 91, false], ["Manual: cómo jugar", 92, 143, false], ["Manual: el mundo de Egas", 144, 177, false], ["Manual: campañas", 178, 211, true], ["Manual: retos", 212, 263, true]];
const lienzo = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });
const webp = (c, nombre, q = 0.84) => new Promise((si, no) => c.toBlob(b => (b ? si(new File([b], `${nombre}.webp`, { type: "image/webp" })) : no(new Error(t("vileborn.UI.NoSePudoCrearNombre", { nombre })))), "image/webp", q));

/** Imágenes incrustadas en una página, con su transparencia. */
export async function imagenesDe(lib, p) {
  const ops = await p.getOperatorList(), l = [];
  for (let i = 0; i < ops.fnArray.length; i++) {
    if (ops.fnArray[i] !== lib.OPS.paintImageXObject) continue;
    const id = ops.argsArray[i][0], x = await new Promise(r => (id.startsWith("g_") ? p.commonObjs : p.objs).get(id, r));
    if (!x) continue;
    const c = lienzo(x.width, x.height), g = c.getContext("2d");
    if (x.bitmap) g.drawImage(x.bitmap, 0, 0);
    else {
      const d = g.createImageData(x.width, x.height), n = x.width * x.height;
      if (x.data.length === n * 4) d.data.set(x.data); else if (x.data.length === n * 3) for (let j = 0, k = 0; j < n * 4; j += 4, k += 3) { d.data[j] = x.data[k]; d.data[j + 1] = x.data[k + 1]; d.data[j + 2] = x.data[k + 2]; d.data[j + 3] = 255; } else continue;
      g.putImageData(d, 0, 0);
    }
    l.push(c);
  }
  return l;
}
/** Las sombras y máscaras sueltas de una página no tienen transparencia; las figuras, sí. */
const calada = c => { const { data } = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, 8); for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true; return false; };
/** Alguna figura viene sobre blanco: el blanco se vuelve transparente y la tinta conserva su color. */
function sinBlanco(c) {
  const g = c.getContext("2d", { willReadFrequently: true }), d = g.getImageData(0, 0, c.width, c.height), p = d.data; let tinta = 0;
  for (let i = 0; i < p.length; i += 4) { const m = Math.min(p[i], p[i + 1], p[i + 2]), a = 255 - m; tinta += a; for (let j = 0; j < 3; j++) p[i + j] = a ? (p[i + j] - m) * 255 / a : 0; p[i + 3] = a; }
  g.putImageData(d, 0, 0); return tinta / (p.length / 4) > 8 ? c : null;
}
const elegir = l => l.filter(calada).at(-1) ?? l.map(sinBlanco).filter(Boolean).at(-1);
/** Recorta lo transparente y reduce. */
export function ajustar(c, alto) {
  const g = c.getContext("2d", { willReadFrequently: true }), { data } = g.getImageData(0, 0, c.width, c.height); let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (data[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) return c;
  const w = x1 - x0 + 2, h = y1 - y0 + 2, e = Math.min(1, alto / h), r = lienzo(w * e, h * e); r.getContext("2d").drawImage(c, x0, y0, w, h, 0, 0, r.width, r.height); return r;
}
/** Cara para la ficha: un cuadrado alrededor de la cabeza, en la parte alta de la figura, sobre papel. */
export function cara(c, tinta, donde) {
  const g = c.getContext("2d", { willReadFrequently: true }), franja = Math.round(c.height * .16), { data } = g.getImageData(0, 0, c.width, franja); let s = 0, n = 0;
  for (let i = 3, j = 0; i < data.length; i += 4, j++) if (data[i] > 60) { s += j % c.width; n++; }
  const lado = donde ? c.height * donde[2] : Math.min(c.width, c.height * .3), cx = donde ? c.width * donde[0] : n ? s / n : c.width / 2, y = donde ? c.height * donde[1] - lado / 2 : -lado * .06, r = lienzo(400, 400), k = r.getContext("2d");
  k.beginPath(); k.arc(200, 200, 192, 0, Math.PI * 2); k.fillStyle = "#f1efea"; k.fill(); k.save(); k.clip(); k.drawImage(c, cx - lado / 2, y, lado, lado, 0, 0, 400, 400); k.restore();
  k.lineWidth = 14; k.strokeStyle = tinta; k.stroke(); return r;
}
/** Saca las ilustraciones. `guarda(canvas, nombre)` recibe cada una. */
export async function sacarLaminas(lib, pdf, guarda, paso = () => {}) {
  const grande = async (n, min = 600) => { const p = await pdf.getPage(n), l = await imagenesDe(lib, p); p.cleanup(); return { figura: elegir(l.filter(c => c.height > min && !(c.width > 1900 && c.height > 2700))) }; };
  for (const [k, h] of Object.entries(HERENCIAS)) {
    const { figura } = await grande(h.pag); paso(h.label);
    if (figura) { const f = ajustar(figura, 1000); await guarda(f, `her-${k}`); await guarda(cara(f, h.tinta), `cara-${k}`); }
  }
  for (const [k, c] of Object.entries(CATEGORIAS)) { const { figura } = await grande(c.pag - (k === "otro" ? 0 : 1)); paso(c.plural); if (figura) { const f = ajustar(figura, 900); await guarda(f, `cat-${k}`); await guarda(cara(f, c.tinta, CARAS[k]), `cara-${k}`); } }
  for (const [k, t] of Object.entries(TRASFONDOS)) { const { figura } = await grande(t.pag, 250); paso(t.label); if (figura) await guarda(ajustar(figura, 360), `tras-${k}`); }
}

export async function importarManual() {
  const v = await pregunta({ titulo: t("vileborn.UI.ImportarDeTuManual"), ok: "Importar", icono: "fa-solid fa-book-open", ancho: 480, contenido: `<p>${t("vileborn.UI.EligeTuPdfDelManualBasico")}</p>${campo(t("vileborn.UI.ArchivoPdf"), `<input type="file" name="pdf" accept="application/pdf">`)}
    ${casilla("laminas", t("vileborn.UI.IlustracionesHerenciasVilipendiadosYTras"), true)}${casilla("jugadores", t("vileborn.UI.ReglasYMundoDeEgasComo"))}${casilla("secretos", t("vileborn.UI.CampanasYRetosComoDiariosPara"))}` });
  if (!(v?.pdf instanceof File) || !v.pdf.size) return;
  const lib = await import("../lib/pdfjs/pdf.min.mjs"); lib.GlobalWorkerOptions.workerSrc = new URL("../lib/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  const url = URL.createObjectURL(v.pdf), tarea = lib.getDocument({ url, verbosity: 0 }), FP = foundry.applications.apps.FilePicker.implementation, barra = ui.notifications.info(t("vileborn.UI.AbriendoElManual"), { progress: true });
  const diarios = DIARIOS.filter(([, , , s]) => (s ? v.secretos : v.jugadores)), total = (v.laminas ? 22 : 0) + diarios.reduce((s, [, a, b]) => s + b - a + 1, 0); let n = 0;
  const paso = message => barra.update?.({ pct: Math.min(1, ++n / Math.max(1, total)), message });
  try {
    const pdf = await tarea.promise;
    if (pdf.numPages !== PAGINAS) return void ui.notifications.warn(t("vileborn.UI.NameNoPareceElManualBasico", { name: v.pdf.name, PAGINAS, numPages: pdf.numPages }));
    await FP.createDirectory("data", CARPETA).catch(() => { /* ya existe */ });
    const sube = async f => { const r = await FP.upload("data", CARPETA, f, {}, { notify: false }); if (!r?.path) throw new Error(t("vileborn.UI.NoSePudoGuardarNameComprueba", { name: f.name })); return r.path; };
    if (v.laminas) { const hechas = []; await sacarLaminas(lib, pdf, async (c, nombre) => { await sube(await webp(c, nombre)); hechas.push(nombre); }, paso); await game.settings.set(ID, "laminas", hechas); await vestir(); }
    for (const [titulo, a, b, secreto] of diarios) {
      const pages = [];
      for (let i = a; i <= b; i++) { const p = await pdf.getPage(i), vista = p.getViewport({ scale: 2.4 }), c = lienzo(vista.width, vista.height); await p.render({ canvasContext: c.getContext("2d"), canvas: c, viewport: vista }).promise; p.cleanup(); pages.push({ name: t("vileborn.UI.PaginaI", { i }), type: "image", src: await sube(await webp(c, `pag-${String(i).padStart(3, "0")}`, .8)), title: { show: false }, sort: i * 1000 }); paso(titulo); }
      await JournalEntry.implementation.create({ name: titulo, pages, ownership: { default: secreto ? 0 : 2 } });
    }
    ui.notifications.info(t("vileborn.UI.ManualImportado"));
  } catch (err) { console.error("Vileborn |", err); ui.notifications.error(err.message); }
  finally { ui.notifications.remove?.(barra); await tarea.destroy(); URL.revokeObjectURL(url); }
}
/** Pone las ilustraciones a los actores que aún llevan los iconos del sistema. */
async function vestir() {
  for (const a of game.actors) { const r = a.type === "vilnacido" ? retratoDe(a.type, a.system.herencia?.system.clave) : a.type === "reto" ? retratoDe(a.type, a.system.categoria) : null; if (r && deFabrica(a._source.img)) await a.update({ img: r.img, "prototypeToken.texture.src": r.ficha }); }
}
/** En un mundo nuevo se aprovecha lo que ya se importó en otro. */
export async function buscarLaminas() {
  if (game.user !== game.users.activeGM || game.settings.get(ID, "laminas").length) return;
  const b = await foundry.applications.apps.FilePicker.implementation.browse("data", CARPETA).catch(() => null), ya = (b?.files ?? []).map(f => decodeURIComponent(f.split("/").pop()).replace(/\.webp$/, "")).filter(n => /^(her|cara|cat|tras)-/.test(n));
  if (ya.length) { await game.settings.set(ID, "laminas", ya); await vestir(); }
}

registraDatos({ DIARIOS });
