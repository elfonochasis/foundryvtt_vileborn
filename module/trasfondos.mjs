import { registraDatos, D } from "./i18n.mjs";
/** Trasfondos y aptitudes (28-43). Los efectos están resumidos; el texto completo está en el manual. */
const m = (tipo, que = "todos", valor = 0, cond = "") => ({ tipo, que, valor, dura: "siempre", cond });
const cambio = (enfoque, coste) => ({ exito: { enfoque, coste }, accion: true });
export const TRASFONDOS = {
  burgues: { label: "Burgués", pag: 30, glifo: "abacus", lema: "Hijo de artesanos o estudiosos, con educación y algo que perder.", enfoques: ["razon", "precision"],
    personalidad: ["Estudioso", "Reflexivo", "Centrado", "Ambicioso", "Sabelotodo", "Audaz", "Ingenioso"], entrenamiento: ["Alquimia", "Estrategia", "Reparación", "Medicina", "Tasación", "Prevención", "Artesanía"],
    aptitudes: [
      { nombre: "Exprimirse el cerebro", texto: "Sufre confusión para lograr un éxito en razón sin prueba. Gasta la acción.", ...cambio("razon", "confusion") },
      { nombre: "Quid pro quo", texto: "Obtienes un favor de alguien sin prueba. Tira 1d6 para saber quién queda en deuda.", sesion: true, tirada: { par: "Te devuelve una deuda que tenía contigo.", impar: "Ahora le debes un favor." } },
      { nombre: "Instinto para los negocios", texto: "Ventaja al tasar bienes, negociar o cerrar contratos.", mods: [m("ventaja", "todos", 0, D("vileborn.Datos._.TasarNegociarOCerrarContratos", "Tasar, negociar o cerrar contratos"))] },
      { nombre: "Mente aguda", texto: "+1 a tus reacciones de razón.", mods: [m("reaccion", "razon", 1)] }] },
  creyente: { label: "Creyente", pag: 32, glifo: "prayer-beads", lema: "Criado en la fe, entre la disciplina y el dogma.", enfoques: ["voluntad", "influencia"],
    personalidad: ["Inquebrantable", "Dogmático", "Fervoroso", "Compasivo", "Intransigente", "Inquisitivo", "Contemplativo"], entrenamiento: ["Predicar", "Sanar", "Escrituras sagradas", "Escuchar", "Inspirar", "Proteger", "Consolar"],
    aptitudes: [
      { nombre: "Acto de contrición", texto: "Sufre vergüenza para lograr un éxito en voluntad sin tirar. Gasta la acción.", ...cambio("voluntad", "verguenza") },
      { nombre: "Experto en doctrina", texto: "Ventaja en las pruebas sobre asuntos religiosos.", mods: [m("ventaja", "todos", 0, D("vileborn.Datos._.AsuntosReligiosos", "Asuntos religiosos"))] },
      { nombre: "Disciplina rígida", texto: "El miedo se marca, pero no te afecta.", mods: [m("ignora", "miedo")] },
      { nombre: "El deber es lo primero", texto: "Con el deber ya marcado, puedes marcar la aspiración para usar el deber otra vez.", regla: "deberDoble" }] },
  delincuente: { label: "Delincuente", pag: 34, glifo: "two-coins", lema: "Creció al margen de la ley, con astucia y sangre fría.", enfoques: ["precision", "subterfugio"],
    personalidad: ["Persuasivo", "Codicioso", "Leal al grupo", "Astuto", "Oportunista", "Sospechoso", "Tramposo"], entrenamiento: ["Esconderse", "Cuchillos", "Carterista", "Abrir cerraduras", "Espiar", "Mentir", "Cazar"],
    aptitudes: [
      { nombre: "Sed de libertad", texto: "Pregunta a la Oscuridad cuál es la forma más rápida de escapar o soltarte. Responde con sinceridad.", sesion: true },
      { nombre: "Manos de seda", texto: "Ventaja al robar objetos o abrir cerraduras.", mods: [m("ventaja", "todos", 0, D("vileborn.Datos._.RobarObjetosOAbrirCerraduras", "Robar objetos o abrir cerraduras"))] },
      { nombre: "Moral flexible", texto: "Si vas a sufrir vergüenza, tira 1d6: con un par, no la sufres.", resiste: "verguenza" },
      { nombre: "Vigila tu espalda", texto: "+1 a tus reacciones de subterfugio y precisión.", mods: [m("reaccion", "subterfugio", 1), m("reaccion", "precision", 1)] }] },
  huerfano: { label: "Huérfano", pag: 36, glifo: "pocket-watch", lema: "Sin familia, aprendió pronto a valerse por sí mismo.", enfoques: ["voluntad", "subterfugio"],
    personalidad: ["Cauteloso", "Ingenioso", "Oportunista", "Astuto", "Distante", "Cínico", "Valiente"], entrenamiento: ["Robar", "Moverse en las calles", "Engañar", "Encontrar refugio", "Escabullirse", "Alerta", "Ataque sorpresa"],
    aptitudes: [
      { nombre: "Tiempos desesperados", texto: "Sufre vergüenza para lograr un éxito en subterfugio. Gasta la acción.", ...cambio("subterfugio", "verguenza") },
      { nombre: "Apretar los dientes", texto: "El agotamiento se marca, pero no te afecta.", mods: [m("ignora", "agotamiento")] },
      { nombre: "En busca de una familia", texto: "Puedes usar tus lazos dos veces por acto.", regla: "lazosDobles" },
      { nombre: "Siempre al límite", texto: "Sufre ansiedad para lograr un éxito en precisión sin tirar. Gasta la acción.", ...cambio("precision", "ansiedad") }] },
  noble: { label: "Noble", pag: 38, glifo: "ring", lema: "Conoce la corte, sus intrigas y el peso del poder.", enfoques: ["fuerza", "influencia"],
    personalidad: ["Arrogante", "Autoritario", "Previsor", "Calculador", "Refinado", "Encantador", "Leal"], entrenamiento: ["Mando", "Etiqueta", "Duelo", "Táctica", "Diplomacia", "Heráldica", "Arte"],
    aptitudes: [
      { nombre: "¡¿Cómo se atreve?!", texto: "Sufre ira para lograr un éxito en influencia sin tirar. Gasta la acción.", ...cambio("influencia", "ira") },
      { nombre: "Cuida tus modales", texto: "Ventaja en las pruebas de política o etiqueta.", mods: [m("ventaja", "todos", 0, D("vileborn.Datos._.PoliticaOEtiqueta", "Política o etiqueta"))] },
      { nombre: "Linaje prestigioso", texto: "Revela tu apellido a alguien y tira 1d6 para ver cómo reacciona.", tirada: { par: "Te respeta y actúa en consecuencia.", impar: "Te desdeña y actúa en consecuencia." } },
      { nombre: "Disciplina militar", texto: "Si vas a sufrir confusión, tira 1d6: con un par, no la sufres.", resiste: "confusion" }] },
  nomada: { label: "Nómada", pag: 40, glifo: "banjo", lema: "Su hogar es el camino y la gente con la que viaja.", enfoques: ["influencia", "subterfugio"],
    personalidad: ["Sociable", "Curioso", "Observador", "Flexible", "Espíritu libre", "Pragmático", "Empático"], entrenamiento: ["Explorar", "Entretener", "Recopilar información", "Tradiciones locales", "Mediar", "Sobrevivir", "Viajar"],
    aptitudes: [
      { nombre: "Historias de la carretera", texto: "Revela un rumor sobre un lugar, un tema o un suceso. La Oscuridad tira 1d6 en secreto para saber si es cierto.", sesion: true, tirada: { par: "El rumor es verdadero.", impar: "El rumor es falso.", oculta: true } },
      { nombre: "Persona de confianza", texto: "Ventaja para ganarte la confianza de alguien.", mods: [m("ventaja", "todos", 0, D("vileborn.Datos._.GanarteLaConfianzaDeAlguien", "Ganarte la confianza de alguien"))] },
      { nombre: "Corazón alegre", texto: "Si vas a sufrir ansiedad, tira 1d6: con un par, no la sufres.", resiste: "ansiedad" },
      { nombre: "Refugio seguro", texto: "Pregunta si un lugar es seguro para el grupo. La Oscuridad contesta con sinceridad: sí, no, o sí y no.", sesion: true }] },
  plebeyo: { label: "Plebeyo", pag: 42, glifo: "sickle", lema: "Se crio en la pobreza y trabaja duro desde niño.", enfoques: ["fuerza", "voluntad"],
    personalidad: ["Generoso", "Cauteloso", "Precavido", "Rebelde", "Optimista", "De buen corazón", "Terco"], entrenamiento: ["Resistencia", "Folclore", "Evitar peligros", "Improvisación", "Pelea", "Pasar desapercibido", "Orientación"],
    aptitudes: [
      { nombre: "El trabajo duro da resultados", texto: "Sufre agotamiento para lograr un éxito en voluntad sin prueba. Gasta la acción.", ...cambio("voluntad", "agotamiento") },
      { nombre: "Los frutos de la tierra", texto: "Ventaja para encontrar recursos útiles en la naturaleza.", mods: [m("ventaja", "todos", 0, D("vileborn.Datos._.BuscarRecursosEnLaNaturaleza", "Buscar recursos en la naturaleza"))] },
      { nombre: "¡Te ayudaré!", texto: "Si superas una reacción, puedes sufrir el efecto en lugar de un vilnacido que la haya fallado." },
      { nombre: "Hombros fuertes", texto: "Si vas a sufrir agotamiento, tira 1d6: con un par, no lo sufres.", resiste: "agotamiento" }] }
};
/** Nombres (88). */
export const NOMBRES = {
  Masculinos: D("vileborn.Datos._.AdrienArmineBastienCalvinDorianEmeric", "Adrien, Armine, Bastien, Calvin, Dorian, Émeric, Étienne, Florian, Gaelìr, Guillaume, Lambert, Lance, Lendric, Lucan, Maerik, Mathias, Mathan, Octave, Pascal, Ramiel, Sébastien, Théo, Tristan, Victor, Yvain, Zac").split(", "),
  Femeninos: D("vileborn.Datos._.AdelithAmelineAngeliqueBrienneCamilleCle", "Adelith, Ameline, Angélique, Brienne, Camille, Clemence, Élara, Esmée, Gabrielle, Gwendel, Heloise, Isabelle, Jocelline, Léona, Lilibeth, Maëlle, Mélindra, Miriel, Patience, Rosande, Sabryn, Sibille, Therese, Violette").split(", "),
  Neutros: D("vileborn.Datos._.AdanAimarAmarantheAlarArdynBastionne", "Adan, Aimar, Amaranthe, Alar, Ardyn, Bastionne, Celeste, Corran, Danior, Elis, Eloen, Noir, Fleur, Gaelyn, Ilion, Jostan, Julnar, Lairith, Laëren, Léovan, Lior, Louvhan, Maelorn, Méliseth, Orwyn, Selvan").split(", "),
  Apellidos: "D’Alversen, Aubrecht, Avremont, Blair, Corvalin, Durelle, Favreau, De Fioraine, Galmire, Jussan, Lenoir, De Lorchten, Marvoux, De Montfleur, Noirval, De Normante, Pereaux, Perrand, Quessan, Rivaud, De Salvarth, Sylvenne, Targel, Vallenne, Vernoux".split(", ")
};
/** Rasgos distintivos (89) y sucesos del pasado (90), resumidos. */
export const DISTINTIVOS = {
  "Rasgos físicos": ["Un mechón de otro color", "Un ligero bizqueo al concentrarse", "Cicatrices finas en las manos, como arañazos", "Ojos de un tono muy vivo o muy profundo", "Un diente partido y una sonrisa única", "Un tatuaje pequeño sin terminar"],
  Gestos: ["Murmura para sí cuando piensa", "Toca un objeto que siempre lleva encima", "Hace crujir los dedos si está nervioso", "Camina de forma algo asimétrica", "Una sonrisa misteriosa, incluso a destiempo", "Se enreda un mechón entre los dedos"],
  "Hábitos del habla": ["Una risa contagiosa", "Pone apodos a todo el mundo", "Un acento difícil de ubicar", "Repite una frase como un mantra", "Una voz más grave o aguda de lo esperado", "Se detiene a mitad de frase para pensar"]
};
export const SUCESOS = {
  "El mundo fuera de la Orden": ["Alguien de tu pasado quiere matarte", "Llevas un símbolo prohibido", "Te ofrecieron escapar justo antes del reclutamiento", "Debías algo que nunca habrías podido pagar", "Alguien te cree un presagio, bueno o malo", "Conoces historias de un lugar ligado a tu herencia"],
  "La Orden del Crepúsculo": ["Tienes un pariente en la Orden", "Viste algo que no debías", "Alguien de la Orden sabe un secreto tuyo", "Un mentor espera muchísimo de ti", "Rompiste una regla y temes las consecuencias", "Te une algo a un lugar secreto de la Orden"],
  "Vínculos entre vilnacidos": ["Conocías a otro vilnacido antes de la Orden", "Salvaste la vida a otro, y no lo sabe", "Otro te ayudó a ocultar un secreto", "Compartes con otro la misma profecía", "Soñaste con otro antes de conocerlo", "Tú y otro jurasteis callar algo terrible"]
};

registraDatos({ TRASFONDOS, NOMBRES, DISTINTIVOS, SUCESOS });
