/** Reglas puras, sin Foundry: se prueban en tests/reglas.test.mjs. */
import { ENFOQUES, ESTADOS, OSCURIDAD, UMBRAL_MARCAS } from "./config.mjs";

/** Tamaño de un dado tras n aumentos; nunca menos de d6 ni más de d10 (21). */
export const tamano = (caras, n = 0) => Math.max(6, Math.min(10, caras + n * 2));
/** Compara fuentes de ventaja y desventaja: 1, 0 o -1 (115). */
export const sentido = (v, d) => Math.sign(v - d);
/** Texto de un modificador con su signo. */
export const signo = n => (n >= 0 ? `+${n}` : `${n}`);
export const umbralDeMarcas = marcas => UMBRAL_MARCAS[Math.min(3, marcas)] ?? null;
export const nombreUmbral = u => OSCURIDAD[u] ?? "";
/** Riesgo de adicción (139, 197, 205): 1, 1-2 o 1-3 según el acto. */
export const riesgoAdiccion = acto => Math.max(1, Math.min(3, acto));
/** Dificultad para resistir el impulso: casillas marcadas en dones y herencia (132). */
export const dificultadImpulso = (herencia, dones) => herencia + dones;

/** Efecto del dado oscuro de un reto: el del tramo más alto que alcanza. */
export const efectoOscuro = (lista, n) => lista.reduce((m, e) => (n >= e.min && (!m || e.min > m.min) ? e : m), null);

/**
 * Tirada de prueba. t:
 *  dados: [{ n, caras, fuera?, lazo?, oscuro? }]  n es el natural; `lazo` sustituye el resultado final.
 *  mod, dificultad, max (dados que se pueden guardar), iguales (cuántos dados iguales se añaden por elección),
 *  oscuro: { n, umbral, cuenta, reto } , infortunio (igualar no da éxito, 237).
 */
export function valorDe(t, d) { return d.lazo ?? d.n + (t.mod ?? 0); }
export function resolver(t) {
  const vivos = t.dados.filter(d => !d.fuera).map(d => ({ d, v: valorDe(t, d) }));
  // Al explorar la herencia, el dado oscuro cuenta como uno más de los propios (129).
  if (t.oscuro?.cuenta) vivos.push({ d: t.oscuro, v: t.oscuro.n + (t.mod ?? 0), oscuro: true });
  vivos.sort((a, b) => b.v - a.v);
  const max = Math.max(1, t.max ?? 1), sup = vivos.filter(x => x.v > t.dificultad).slice(0, max), igu = vivos.filter(x => x.v === t.dificultad);
  const cabe = Math.min(igu.length, max - sup.length);
  let elegidos;
  if (sup.length) elegidos = [...sup, ...igu.slice(0, Math.min(cabe, t.iguales ?? 0))];
  else elegidos = igu.length ? igu.slice(0, Math.max(1, Math.min(cabe, 1 + (t.iguales ?? 0)))) : vivos.slice(0, 1);
  const iguales = elegidos.filter(x => x.v === t.dificultad).length;
  const exitos = elegidos.filter(x => x.v > t.dificultad).length + (t.infortunio ? 0 : iguales);
  const falla = elegidos.some(x => x.v < t.dificultad) ? 1 : 0;
  const oscura = t.oscuro?.umbral && t.oscuro.n >= t.oscuro.umbral ? 1 : 0;
  return { exitos, complicaciones: iguales + falla + oscura, oscura, elegidos: elegidos.map(x => x.d), mejor: vivos[0]?.v ?? 0, masIguales: t.infortunio ? 0 : cabe - iguales > 0 && (sup.length > 0 || iguales > 0) ? cabe - iguales : 0 };
}
/** Dados que la ventaja puede repetir: los que no superan la dificultad (115). */
export const repetibles = t => t.dados.map((d, i) => ({ d, i, v: valorDe(t, d) })).filter(x => !x.d.fuera && !x.d.lazo && x.v <= t.dificultad);
/** Dado que la desventaja obliga a repetir: el éxito más alto (115). */
export function obligado(t) { const l = t.dados.map((d, i) => ({ i, v: valorDe(t, d), fuera: d.fuera })).filter(x => !x.fuera && (t.infortunio ? x.v > t.dificultad : x.v >= t.dificultad)); return l.length ? l.reduce((m, x) => (x.v > m.v ? x : m)).i : -1; }
/** Dado que conviene cambiar por un lazo: el más bajo de los que sean menores (134). -1 si no sirve. */
export function dadoParaLazo(t, valor) {
  const l = t.dados.map((d, i) => ({ i, v: valorDe(t, d), fuera: d.fuera })).filter(x => !x.fuera && x.v < valor);
  return l.length ? l.reduce((m, x) => (x.v < m.v ? x : m)).i : -1;
}
/** Reacción: un dado; se resiste con igual o más (121). */
export const resiste = t => Math.max(...t.dados.filter(d => !d.fuera).map(d => valorDe(t, d))) >= t.dificultad;

/** Modificador de un reto para un enfoque, con los detonantes ya activados. `conds`: condiciones aceptadas. */
export function modReto(reto, enfoque, conds = []) {
  let n = reto.dificultades[enfoque] ?? 0;
  for (const d of reto.detonantes.filter(x => x.activado)) {
    const c = d.cambia, v = c[enfoque] || 0;
    if (c.cond && !conds.includes(c.cond)) continue;
    if (c.fija) { if (v) n = v; } else n += v;
    n += c.todos || 0;
  }
  return n;
}
/** Enfoques con -1 por estados, descontando los que se ignoran (110). */
export const restaEstados = (estados, ignora, enfoque) => [...estados].filter(k => ESTADOS[k]?.resta?.includes(enfoque) && !ignora.has(k));
/** Qué no se puede poner en juego por los estados. */
export const anulados = (estados, ignora) => new Set([...estados].filter(k => ESTADOS[k]?.anula && !ignora.has(k)).map(k => ESTADOS[k].anula));
export const enfoquesDe = (...listas) => { const r = Object.fromEntries(Object.keys(ENFOQUES).map(k => [k, 6])); for (const k of listas.flat()) r[k] = tamano(r[k], 1); return r; };
