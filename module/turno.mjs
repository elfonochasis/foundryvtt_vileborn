/** Turnos (98): cada vilnacido actúa una vez, en el orden que quieran. */
import { ID } from "./config.mjs";
import { aviso, caras, DELEGADO, delegar, enCola, retoActivo, tira, vilnacidos } from "./tarjetas.mjs";
import { t as tr } from "./i18n.mjs";
export const turno = () => game.settings.get(ID, "turno");
const guarda = t => game.settings.set(ID, "turno", t);
export const iniciar = () => guarda({ activo: true, n: 1, hechos: [], pasan: [] });
export const terminar = () => guarda({ activo: false, n: 0, hechos: [], pasan: [] });
export const actuar = (actor, pasa = false) => delegar("actua", { uuid: actor.uuid, pasa });
DELEGADO.actua = ({ uuid, pasa }) => enCola("turno", async () => {
  const t = turno(), a = fromUuidSync(uuid); if (!t.activo || a?.type !== "vilnacido" || t.hechos.includes(a.id)) return;
  const n = { ...t, hechos: [...t.hechos, a.id], pasan: pasa ? [...t.pasan, a.id] : t.pasan }, l = vilnacidos().filter(x => !x.system.fuera);
  // Si todos renuncian, los turnos ya no hacen falta (98).
  if (l.length && l.every(x => n.pasan.includes(x.id))) { await terminar(); return aviso(null, tr("vileborn.UI.FinDeLosTurnos"), tr("vileborn.UI.TodosLosVilnacidosRenuncianAActuar"), { pag: 98 }); }
  return guarda(n);
});
export async function siguiente() {
  const t = turno(), r = retoActivo();
  const { regenerar } = await import("./reto.mjs");
  if (r) await regenerar(r);
  for (const a of vilnacidos()) if (a.system.efectos.some(e => e.tipo === "tentaculos")) {
    const [n] = caras(await tira("1d6"));
    await aviso(a, tr("vileborn.UI.TentaculosDeOscuridad"), n === 1 ? tr("vileborn.UI.SacaUn1LaOscuridadToma") : tr("vileborn.UI.SacaUnNSiguenASus", { n }), { oscura: true });
  }
  return guarda({ activo: true, n: t.n + 1, hechos: [], pasan: [] });
}
