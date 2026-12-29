// Pinta las plantillas reales con datos de los compendios y hace las capturas de docs/capturas/.
// Uso: node tools/capturas.mjs [carpeta]   (Playwright con Chromium; rutas opcionales en PLAYWRIGHT, CHROMIUM y FA (Font Awesome))
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { cargar, director, jugador, pintar, sim } from "../tests/simulador.mjs";
import { PACKS, documentos } from "./contenido.mjs";

const raiz = path.resolve(new URL("..", import.meta.url).pathname);
const salida = path.resolve(process.argv[2] ?? `${raiz}/docs/capturas`);
fs.mkdirSync(salida, { recursive: true });
const { chromium } = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)("playwright");
const B = await cargar();
const todo = PACKS.flatMap(documentos);
const de = (n, tipo) => { const { _id, _key, folder, ownership, effects, sort, ...d } = structuredClone(todo.find(x => x.name === n && x.system && (!tipo || x.type === tipo)) ?? (() => { throw new Error(n); })()); return d; };

// Lo que el CSS de Foundry aplica a formularios y ventanas, para ver que las hojas aguantan.
const nucleo = `@layer core { *{box-sizing:border-box} body{margin:0;background:#3b3d40;font:14px Signika,sans-serif;color:#eee}
 button{display:flex;align-items:center;justify-content:center;gap:4px;height:32px;width:100%;padding:0 8px;background:#333;color:#eee;border:1px solid #777;border-radius:4px;font-size:14px;line-height:1}
 input[type=text],input[type=number],select{height:32px;width:100%;padding:0 8px;background:rgba(0,0,0,.2);color:#eee;border:1px solid #777;border-radius:4px}
 h1,h2,h3{margin:0 0 .5rem;font-weight:bold;border-bottom:1px solid #999} ul,ol{margin:.5em 0;padding-left:20px} li{margin-bottom:.5em} p{margin:.5em 0} img{border:1px solid #000;max-width:100%} table{border:1px solid #888;background:rgba(0,0,0,.1);width:100%;margin:.5rem 0} tr:nth-child(even){background:rgba(0,0,0,.1)} fieldset{border:1px solid #999;border-radius:4px;padding:8px}
 .application{display:flex;flex-direction:column;position:relative;border-radius:6px} .window-header{display:flex;align-items:center;height:36px;padding:0 8px;flex:none} .window-title{flex:1} .window-content{flex:1;display:flex;flex-direction:column;padding:16px;overflow:hidden;min-height:0} .form-footer{display:flex} prose-mirror{display:block}
 .chat{width:300px;display:grid;gap:10px;align-content:start} .chat-message{background:#e2ded1;color:#222;padding:8px;border-radius:4px;font-size:14px} }`;
const css = `<link rel="stylesheet" href="/styles/vileborn.css"><link rel="stylesheet" href="/fa/css/all.min.css">`;
const url = h => h.replaceAll("systems/vileborn/", "/");
const ventana = (clases, titulo, cuerpo, w, h) => `<div class="application vileborn ${clases}" style="width:${w}px;${h ? `height:${h}px` : ""}"><header class="window-header"><h4 class="window-title" style="margin:0">${titulo}</h4><button class="header-control" style="width:24px"><i class="fa-solid fa-xmark"></i></button></header><section class="window-content">${cuerpo}</section></div>`;
const parte = h => `<div data-application-part="hoja">${h}</div>`;
const dialogo = (o, w = 440) => ventana("dialog vb-dialogo", o.window.title, `<form class="dialog-form"><div class="dialog-content standard-form">${o.content}</div><footer class="form-footer">${o.buttons.map(b => `<button type="button"><i class="${b.icon ?? ""}"></i><span>${b.label}</span></button>`).join("")}</footer></form>`, w);
const servidor = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  const f = u.startsWith("/fa/") ? path.join(process.env.FA ?? raiz, u.slice(3)) : u.startsWith("/_") ? salida + u : raiz + u;
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": { ".css": "text/css", ".svg": "image/svg+xml", ".html": "text/html", ".webp": "image/webp", ".woff2": "font/woff2", ".mjs": "text/javascript" }[path.extname(f)] ?? "application/octet-stream" });
  r.end(fs.readFileSync(f));
}).listen(0);
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
async function foto(nombre, html, ancho, alto, antes) {
  const p = await nav.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1.5 });
  const f = `${salida}/_${nombre}.html`;
  fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><style>${nucleo}</style>${css}<body>${url(html)}`);
  await p.goto(`http://127.0.0.1:${servidor.address().port}/_${nombre}.html`);
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelectorAll(".vb-pagina").forEach(x => x.style.setProperty("--alto", `${x.clientHeight}px`)));
  await antes?.(p);
  const malos = await p.evaluate(() => {
    const fuera = [...document.querySelectorAll(".vileborn *, .vb-chat *")].filter(e => e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).display !== "inline" && !e.matches("select, .vb-marea, .vb-ficha input, svg, svg *, .vb-pagina")).map(e => `${e.tagName}.${e.className}: ${String(e.value || e.textContent).trim().slice(0, 40)}`);
    const chicos = [...document.querySelectorAll(".vileborn *, .vb-chat *")].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => `letra pequeña: ${e.textContent.trim().slice(0, 20)}`);
    return [...fuera, ...chicos];
  });
  if (malos.length) console.log(nombre, "→", [...new Set(malos)].slice(0, 8));
  await p.screenshot({ path: `${salida}/${nombre}.jpg`, type: "jpeg", quality: 84, fullPage: true });
  await p.close(); fs.unlinkSync(f);
}


/* Personajes */
const pj = (name, items, system) => { const a = new B.VBActor({ name, type: "vilnacido", system: { creado: true, avances: [{}, {}, {}], ...system }, items: items.map(n => de(n)) }); a.dueno = jugador; return a; };
const L = l => l.map(([nombre, valor, usos = 0]) => ({ uuid: "", nombre, valor, usos }));
const raphael = pj("Raphaël de Normante", ["Noble", "¡¿Cómo se atreve?!", "Cantasangre", "Pulso revelador", "Seducción oscura", "Arma de acero plateado", "Agua bendita"], { lema: "La sangre lo es todo", enfoques: { fuerza: 10, voluntad: 6, influencia: 10, razon: 6, precision: 8, subterfugio: 6 }, personalidad: ["Refinado", "Valiente", "Atormentado"], entrenamiento: ["Esgrima", "Etiqueta", "Llamar la atención"], ensueno: 1, aspiracion: { texto: "Protegeré a Amelie", marcada: false }, deber: { texto: "Matar a la Bestia de Aurenbourg", marcada: true }, lazos: L([["Lucien", 7], ["Thalia", 5, 1], ["Renée", 4]]), avances: [{ enfoque: true, personalidad: true, entrenamiento: true, don: true }, {}, {}], heridas: { value: 1, max: 4, textos: ["Hombro dislocado"] }, marcas: 2 });
const thalia = pj("Thalia Corvalin", ["Huérfano", "En busca de una familia", "Hablamuertos", "Susurros cadavéricos"], { enfoques: { fuerza: 6, voluntad: 10, influencia: 8, razon: 6, precision: 6, subterfugio: 8 }, personalidad: ["Distante", "Empático"], entrenamiento: ["Encontrar refugio", "Ritos funerarios"], lazos: L([["Raphaël", 6]]) });
const lucien = pj("Lucien Vernoux", ["Delincuente", "Manos de seda", "Metamorfo", "Forma salvaje", "Instinto animal", "Vista de depredador", "Curación acelerada"], { lema: "Nadie corre más que yo", enfoques: { fuerza: 10, voluntad: 6, influencia: 6, razon: 6, precision: 10, subterfugio: 10 }, personalidad: ["Astuto", "Salvaje", "Líder de la manada", "Inquebrantable", "Protector"], entrenamiento: ["Abrir cerraduras", "Rastrear", "Cuchillos", "Pelear", "Recopilar información"], avances: [{ enfoque: true, personalidad: true, entrenamiento: true, don: true }, { personalidad: true, entrenamiento: true, don: true }, {}], heridas: { value: 2, max: 4, textos: ["Costilla rota", ""] }, marcas: 3 });
for (const i of lucien.system.dones.slice(0, 3)) await i.update({ "system.marcado": true });
await raphael.toggleStatusEffect("ansiedad", { active: true });
const hoja = async (a, ed) => { const h = new B.HojaVilnacido(a); h._edicion = !!ed; return parte(pintar("templates/vilnacido.hbs", await h._prepareContext({}))); };
const baja = n => p => p.evaluate(y => { document.querySelector(".vb-pagina").scrollTop = y; }, n), H = "vb-hoja vb-vilnacido";
await foto("hoja", ventana(H, raphael.name, await hoja(raphael), 1120, 1000), 1120, 1000);
await foto("hoja-metamorfo", ventana(H, lucien.name, await hoja(lucien), 1120, 1240), 1120, 1240);
await foto("hoja-hablamuertos", ventana(H, thalia.name, await hoja(thalia), 1120, 1000), 1120, 1000);
await foto("hoja-edicion", ventana(H, raphael.name, await hoja(raphael, true), 1120, 1000), 1120, 1000);
await foto("media", ventana(H, lucien.name, await hoja(lucien), 760, 1500), 760, 1500);
await foto("estrecha", ventana(H, raphael.name, await hoja(raphael), 460, 1300), 460, 1300);
/* Creación */
const c = new B.Creacion(new B.VBActor({ name: "Nuevo", type: "vilnacido" })); Object.assign(c.e, { trasfondo: "nomada", aptitud: 1, pT: "Curioso", eT: "Explorar", herencia: "tejesuertes", don: 0, pH: "Burlón" });
const crea = async p => { c.e.paso = p; return parte(pintar("templates/creacion.hbs", await c._prepareContext())); };
await foto("creacion-trasfondo", ventana("vb-hoja vb-creacion", "Crear vilnacido", await crea(0), 920, 860), 920, 860); await foto("creacion", ventana("vb-hoja vb-creacion", "Crear vilnacido", await crea(1), 920, 940), 920, 940);
/* Retos, secundarios y objetos */
const reto = async (a, ed) => { const h = new B.HojaReto(a); h._edicion = !!ed; return parte(pintar("templates/reto.hbs", await h._prepareContext({}))); };
const sangre = new B.VBActor(de("Sangreantigua")), bruja = new B.VBActor(de("Bruja")); await B.marcarReto(sangre, 2, { actor: raphael.uuid }); game.messages.clear(); await raphael.fijarHeridas(1);
await foto("reto", `<div style="display:flex;gap:14px">${ventana("vb-hoja vb-reto", sangre.name, await reto(sangre), 640, 900)}${ventana("vb-hoja vb-reto", bruja.name, await reto(bruja), 640, 900)}</div>`, 1294, 900);
await foto("reto-edicion", ventana("vb-hoja vb-reto", bruja.name, await reto(bruja, true), 640, 900), 640, 900);
const obj = async n => parte(pintar("templates/objeto.hbs", await new B.HojaObjeto(new B.VBItem(de(n)))._prepareContext({}))), sec = new B.HojaSecundario(new B.VBActor(de("La mentora")));
await foto("objetos", `<div style="display:flex;gap:14px">${ventana("vb-hoja vb-objeto", "Don", await obj("Raíces profundas"), 560, 760)}${ventana("vb-hoja vb-secundario", "La mentora", parte(pintar("templates/secundario.hbs", await sec._prepareContext({}))), 480, 760)}</div>`, 1054, 760);
/* Chat */
await game.settings.set("vileborn", "retoActivo", sangre.uuid); const M = () => game.messages.contents.at(-1), r0 = { rapido: true };
sim.respuestas.push({ enfoque: "fuerza", dificultad: "5", personalidad: "Valiente", entrenamiento: "Esgrima", reto: "on" }); sim.dados.push(2, 9, 6, 7); await B.prueba(raphael, "fuerza"); const golpe = M();
await game.settings.set("vileborn", "retoActivo", ""); sim.dados.push(2, 10); await B.prueba(thalia, "voluntad", { ...r0, herencia: true }); const explora = M();
await B.pedirReaccion({ enfoques: ["precision", "fuerza"], dificultad: 5, que: ["herida"], motivo: "Bruja" }); const pide = M();
sim.dados.push(3); await B.reaccion(raphael, "precision", { dificultad: 5, que: ["herida"], motivo: "Bruja" }); const reac = M();
sim.dados.push(1); await B.usarDon(raphael, raphael.system.dones[0]); const don = game.messages.contents.at(-3); await B.tentar(raphael); const tienta = M();
await raphael.update({ "system.lazos": [{ uuid: thalia.uuid, nombre: "Thalia", valor: 7, usos: 0 }] });
const msg = (m, quien = director) => { game.user = quien; const h = verLi(m); game.user = director; return `<li class="chat-message vb-chat" style="list-style:none;padding:0"><div class="message-content">${h}</div></li>`; };
const verLi = m => { const li = document.createElement("li"); li.innerHTML = m._source.content; B.prepararMensaje(m, li); return li.innerHTML; };
await foto("chat", `<div style="display:flex;gap:18px;padding:16px;align-items:start">${[[golpe], [explora, pide], [reac, don, tienta]].map(l => `<ol class="chat" style="padding:0;margin:0">${l.map(m => msg(m)).join("")}</ol>`).join("")}</div>`, 970, 640);
/* Diálogos */
sim.dialogos.length = 0; await game.settings.set("vileborn", "retoActivo", bruja.uuid); await B.prueba(raphael, "influencia"); await B.usarEnsueno(raphael); await B.Mesa.reaccion(); const [d1, d2, d3] = sim.dialogos;
await foto("dialogos", `<div style="display:flex;gap:18px;padding:16px;align-items:start">${dialogo(d1, 520).replace("vb-dialogo", "vb-dialogo vb-cantasangre")}${dialogo(d2, 460).replace("vb-dialogo", "vb-dialogo vb-cantasangre")}${dialogo(d3, 500)}</div>`, 1550, 820, p => p.evaluate(() => { document.querySelectorAll(".vb-resumen").forEach(x => { x.innerHTML = "<b>2d10-1 y d12</b><span>dificultad 7</span>"; }); document.querySelectorAll("[data-de]").forEach(x => { x.hidden = !x.dataset.de.includes("influencia"); }); document.querySelectorAll("[data-sin]").forEach(x => { x.hidden = true; }); }));
/* Mesa y turnos */
await B.iniciar(); await B.actuar(thalia); await game.settings.set("vileborn", "acto", 2); await lucien.update({ "system.adiccion": 2 }); await lucien.toggleStatusEffect("miedo", { active: true }); await lucien.toggleStatusEffect("ira", { active: true }); await game.settings.set("vileborn", "reserva", [{ de: "Destino escrito", contra: "" }, { de: "Maldición: Arpía", contra: "Thalia Corvalin" }]); await game.settings.set("vileborn", "progresoVisible", true);
await foto("mesa", `<div style="display:flex;gap:14px;align-items:start">${ventana("vb-hoja vb-mesa", "Mesa de la Oscuridad", parte(pintar("templates/mesa.hbs", await new B.Mesa()._prepareContext())), 640, 860)}${ventana("vb-hoja vb-turnos", "Turnos", parte(pintar("templates/turnos.hbs", await new B.Turnos()._prepareContext())), 560)}</div>`, 1214, 860);
await nav.close(); servidor.close();
