/** Retos del manual (218-263). Números tal cual; textos resumidos. */
const reac = (enfoques, dificultad, que, { quien = "todos", elige = false } = {}) => ({ tipo: "reaccion", enfoques: [].concat(enfoques), dificultad, que: [].concat(que), quien, elige });
const sufre = (que, quien = "actor", elige = false) => ({ tipo: "sufre", que: [].concat(que), quien, elige });
const o = (min, texto, ...acciones) => ({ min, texto, acciones });
const d = (casilla, texto, ...resto) => { const u = resto.at(-1), cambia = u && !u.tipo ? resto.pop() : {}; return { casilla, texto, acciones: resto, cambia: { fuerza: 0, voluntad: 0, influencia: 0, razon: 0, precision: 0, subterfugio: 0, todos: 0, fija: false, cond: "", ...cambia } }; };
const n = (fuerza, voluntad, influencia, razon, precision, subterfugio) => ({ fuerza, voluntad, influencia, razon, precision, subterfugio });
const V = "voluntad", P = "precision", F = "fuerza", R = "razon";
const bicho = (nombre, categoria, exitos, pag, dificultades, texto, oscuro, detonantes, reglas = []) => ({ nombre, categoria, exitos, pag, dificultades, texto, oscuro, detonantes, reglas });
const PACTO = "Pacto vinculante: quien lo rompe sufre una herida o un estado cada día, esté donde esté.", SENTIDOS = "Sentidos remotos: el hada ve y oye por quien haya pactado con ella. Bloquearla una escena pide una prueba de voluntad difícil (6).";
const mordisco = [sufre("herida"), reac(F, 5, "herida", { quien: "actor" })];
const suelta = "Si falla la reacción, vuelve a reaccionar al empezar su próximo turno para evitar otra herida.";
const niebla = { todos: 1, cond: "Pruebas basadas en la vista" };
const raices = "Si falla la reacción, no puede moverse hasta el próximo turno.";
const cuervos = reac([P, F], 5, "herida");

export const RETOS = [
  bicho("Poltergeist", "caido", 5, 220, n(0, 1, 1, 1, 0, 0), "Espíritu inquieto que hace ruido, enfría el aire y lanza objetos con rabia.",
    [o(8, "Hace sentir su tormento.", reac(V, 5, "ansiedad")), o(11, "Lanza objetos con furia.", reac(P, 5, "herida"))],
    [d(3, "Intenta poseer a un vilnacido. Si falla la reacción, pierde su próximo turno.", reac(V, 5, "texto", { quien: "uno" }))],
    ["Empieza incorporal: no puede tocar ni ser tocado. El salitre, algunas herencias o la persuasión lo hacen tangible."]),
  bicho("Retornado", "caido", 7, 221, n(1, 2, 1, 1, 1, 0), "Víctima de una muerte injusta que vuelve para vengarse, sin medir el daño.",
    [o(6, "Muestra imágenes de su muerte.", reac(V, 6, "ansiedad")), o(8, "Lanza objetos con furia homicida.", sufre("herida")), o(11, "Hace sentir el dolor de su muerte: todos sufren una herida y se enfrentan al miedo.", sufre("herida", "todos"), reac(V, 6, "miedo"))],
    [d(3, "Si tenía forma física, abandona el cuerpo y se vuelve incorporal."), d(6, "Su presencia drena la fuerza vital de todos.", sufre("agotamiento", "todos"))],
    ["Suele habitar su propio cadáver, y puede abandonarlo a voluntad."]),
  bicho("Mártir guardián", "caido", 10, 222, n(2, 2, 2, 1, 0, 2), "Se momificó en vida para proteger por siempre un lugar o un objeto.",
    [o(5, "Muestra su propia momificación.", reac(V, 6, "miedo")), o(7, "Drena la fuerza vital.", sufre("agotamiento")), o(10, "Carga y lanza objetos con su voluntad.", sufre("herida"))],
    [d(3, "Lanza una estocada a un vilnacido.", sufre("herida", "uno")), d(6, "Activa un efecto del dado oscuro, a elección de la Oscuridad."), d(9, "Cambia de estilo de combate.", { precision: 1 }), d(10, "Agradece que lo liberen de su juramento: cada vilnacido se cura una herida.", { tipo: "cura", que: ["herida"], quien: "todos", elige: false, enfoques: [], dificultad: 5 })],
    ["Está atado a su cadáver y no puede volverse incorporal."]),
  bicho("Ligado", "hada", 5, 226, n(0, 1, 1, 1, 0, 1), "Humano que pactó con un hada a cambio de poder. Solo lo mueve la codicia.",
    [o(7, "Crea ilusiones que confunden los sentidos.", reac(R, 6, "confusion")), o(11, "Se abalanza con una fuerza que quiebra su propio cuerpo.", sufre("herida"))],
    [d(5, "El hada habla por su boca y ofrece un pacto: sabréis dónde está, y ella verá y oirá a través de vosotros.")], [PACTO, SENTIDOS]),
  bicho("Raptor", "hada", 9, 227, n(0, 2, 0, 2, 0, 2), "Cambia recién nacidos por criaturas idénticas y luego ofrece «curarlos» a cambio de favores.",
    [o(6, "Causa una complicación a elección de la Oscuridad."), o(9, "Crea ilusiones que confunden los sentidos.", reac(R, 6, "confusion"))], [],
    ["El hierro frío revela la verdadera forma del falso bebé, inofensivo.", "Los primeros éxitos sirven para razonar con los padres; los siguientes, para investigar; los últimos, para el enfrentamiento."]),
  bicho("Susurrante", "hada", 11, 228, n(0, 2, 2, 2, 1, 2), "Hada muy poderosa, rodeada de siervos dispuestos a morir por ella.",
    [o(5, "Crea ilusiones que confunden los sentidos.", reac(R, 6, "confusion")), o(8, "Muestra cómo sufren sus siervos.", sufre(["verguenza", "ira"], "actor", true)), o(12, "Roba un secreto: quien acaba de actuar se lo cuenta a la Oscuridad.")],
    [d(2, "Contraataca a un vilnacido.", sufre("herida", "uno")), d(5, "Ordena atacar a sus sirvientes.", reac(F, 5, "herida")), d(9, "Toma el aspecto de un sirviente: al golpearla, un resultado impar da en el blanco equivocado y uno par acaba con el engaño."), d(11, "Ofrece un secreto sobre la Oscuridad si la dejan ir y aceptan un pacto.")], [PACTO, SENTIDOS]),
  bicho("Deshecho", "bestial", 6, 232, n(2, 0, 0, 0, 1, 0), "Atrapado a medio transformar, loco de dolor y de hambre.",
    [o(8, "Se lanza en un torbellino de garras.", sufre("agotamiento"), sufre("herida")), o(12, `Muerde y zarandea. ${suelta}`, ...mordisco)],
    [d(6, "Se arranca la garganta ante todos.", reac(V, 6, ["miedo", "ansiedad"], { elige: true }))]),
  bicho("Depredador", "bestial", 8, 233, n(2, 1, 0, 0, 2, 0), "Bestial completo: la luna lo vuelve una fiera imparable.",
    [o(6, "Esquiva y para sin dar respiro.", sufre("agotamiento")), o(8, "Carga con garras y dientes.", sufre("miedo"), sufre("herida")), o(12, `Muerde y zarandea. ${suelta}`, ...mordisco)],
    [d(3, "Aúlla.", reac(V, 5, "miedo")), d(6, "Lanza a un vilnacido contra otro: los dos sufren una herida.", sufre("herida", "uno"), sufre("herida", "uno"))],
    ["Con forma humana parece una persona corriente, cae con 1 éxito y no recuerda sus transformaciones."]),
  bicho("Amalgama", "bestial", 11, 234, n(3, 1, 1, 0, 2, 1), "Masa de carne, colmillos y garras sin rastro de humanidad.",
    [o(6, "Acosa sin descanso.", sufre("agotamiento")), o(8, "Ataca con sus extremidades afiladas.", sufre("miedo"), sufre("herida")), o(12, `Agarra y aprieta. ${suelta}`, ...mordisco)],
    [d(1, "Se retuerce de forma horrible.", reac(V, 6, "miedo")), d(5, "Un ojo humano y aterrado llora al mirarte.", sufre("ansiedad"), sufre("confusion")), d(9, "Se divide en varias masas.", { subterfugio: 2 })]),
  bicho("Súcubo", "maldito", 5, 238, n(0, 1, 0, 1, 0, 1), "Humano ruin que cambió su humanidad por migajas de poder.",
    [o(6, "Desata energía oscura.", sufre("agotamiento", "todos"), reac(V, 5, "herida")), o(10, "Invoca cuervos o insectos.", cuervos)],
    [d(2, "Una niebla impenetrable cubre el área.", niebla), d(4, "Intenta huir: escapa si no hay un quinto éxito antes del final del próximo turno.")]),
  bicho("Arpía", "maldito", 8, 239, n(0, 2, 1, 1, 0, 2), "Se volvió el monstruo que otros veían en ella, y busca venganza.",
    [o(7, "Te distrae.", reac([R, "subterfugio"], 5, "confusion", { quien: "actor" })), o(10, "Invoca cuervos o insectos.", cuervos)],
    [d(3, "Una niebla impenetrable cubre el área.", niebla), d(6, "Desata energía oscura.", sufre("agotamiento", "todos"), reac(V, 6, "herida")), d(8, "Maldice a quien da el golpe final: la Oscuridad guarda una complicación contra él.", { tipo: "reserva", que: [], quien: "actor", elige: false, enfoques: [], dificultad: 5 })]),
  bicho("Bruja", "maldito", 11, 240, n(0, 3, 2, 1, 0, 3), "Tan antigua que nada humano queda en ella. Enferma aldeas enteras con su presencia.",
    [o(7, "Te distrae.", reac(R, 5, "confusion", { quien: "actor" })), o(10, "Invoca cuervos o insectos.", cuervos), o(12, "Devora parte de tu alma. Si falla la reacción, borra un rasgo de personalidad: podrá anotar otro, pero ese no vuelve.", reac(V, 6, "texto", { quien: "actor" }))],
    [d(2, "Una niebla impenetrable cubre el área.", niebla), d(5, "Desata energía oscura.", sufre("agotamiento", "todos"), reac(V, 6, "herida")), d(9, "Se vuelve invisible."), d(11, "Maldice a todos: la Oscuridad guarda una complicación por cada vilnacido.", { tipo: "reserva", que: [], quien: "todos", elige: false, enfoques: [], dificultad: 5 })]),
  bicho("Íncubo", "sombra", 5, 244, n(0, 1, 0, 0, 1, 1), "Se posa de noche sobre quien duerme y se alimenta de sus pesadillas.",
    [o(8, "Salta con un toque helado.", sufre("herida")), o(11, "Agarra y despierta pesadillas.", sufre("miedo"), reac(V, 6, "ansiedad", { quien: "actor" }))],
    [d(2, "Despierta a su víctima, presa del pánico: ataca a cualquiera. Las pruebas contra ella son fáciles (4).")]),
  bicho("Titiritero", "sombra", 7, 245, n(0, 2, 0, 1, 0, 1), "Toma la forma de la sombra de una víctima inocente y mueve su cuerpo como un títere.",
    [o(7, "Suplica con la voz de su títere.", reac(V, 6, ["ansiedad", "confusion", "verguenza"], { elige: true })), o(10, "Desata tentáculos y garras.", reac(P, 6, "herida"))],
    [d(3, "Congela el aire.", reac(V, 6, "agotamiento")), d(6, "Obliga a su títere a ponerse un filo en la garganta.")],
    ["Matar al títere cuesta 1 éxito y destruye al titiritero. Completar el reto sin matarlo libera a la víctima."]),
  bicho("Hambruna", "sombra", 4, 246, n(0, 1, 1, 1, 0, 0), "Sombra poderosa que enfría un lugar habitado y vive de la desesperación de su gente.",
    [o(6, "Vuelve a la gente de la zona contra los vilnacidos.")],
    [1, 2, 3, 4].map(i => d(i, "La temperatura se desploma y crece la paranoia.", { todos: 1 })),
    ["Su esencia está atada a cuatro objetos ocultos, los loci: hay que destruirlos todos.", "Entre un locus y otro, pide pruebas de investigación y sube la tensión.", "Un locus irradia tanto frío que hiere a quien lo toca sin protegerse las manos.", "Destruir un locus es una prueba normal (5), más difícil con cada uno destruido. Se pueden juntar y destruir a la vez."]),
  bicho("Sangrejoven", "vampiro", 6, 250, n(1, 1, 0, 0, 1, 0), "Vampiro reciente, astuto y peligroso si se ve acorralado.",
    [o(8, "Se vuelve una bandada de murciélagos.", reac(V, 6, "confusion")), o(12, "Muerde y bebe.", sufre("agotamiento"), sufre("herida"))],
    [d(5, "Intenta huir: escapa si no hay un sexto éxito antes del final del próximo turno.")]),
  bicho("Sangrenoble", "vampiro", 9, 251, n(0, 1, 1, 1, 1, 2), "Décadas de no muerte lo han hecho refinado, paciente y mortífero.",
    [o(6, "Se vuelve una bandada de murciélagos.", reac(V, 6, "confusion")), o(8, "Muerde y bebe.", sufre("agotamiento"), sufre("herida")), o(12, "Se vuelve niebla: nada físico le afecta hasta el final del próximo turno.")],
    [d(3, "Contraataca a un vilnacido.", sufre("herida", "uno")), d(6, "Activa un efecto del dado oscuro, a elección de la Oscuridad."), d(8, "Intenta huir: escapa si no hay un noveno éxito antes del final del próximo turno.")]),
  bicho("Sangreantigua", "vampiro", 12, 252, n(1, 1, 2, 1, 2, 2), "Ha visto caer imperios. Una vida humana es para él un parpadeo.",
    [o(4, "Se vuelve una bandada de murciélagos.", reac(V, 6, "confusion")), o(6, "Muerde y bebe.", sufre("agotamiento"), sufre("herida")), o(8, "Se vuelve niebla: nada físico le afecta hasta el final del próximo turno."), o(12, "Entra en la mente de un vilnacido y despierta su impulso.", { tipo: "impulso", que: [], quien: "uno", elige: false, enfoques: [], dificultad: 5 })],
    [d(2, "Contraataca a un vilnacido.", sufre("herida", "uno")), d(5, "Activa un efecto del dado oscuro, a elección de la Oscuridad."), d(9, "Se transforma en un murciélago monstruoso: fuerza y voluntad pasan a +2.", { fuerza: 2, voluntad: 2, fija: true }), d(11, "Ríe, encantado con el desafío.", sufre("miedo", "todos"))]),
  bicho("Trol", "horror", 5, 256, n(1, 0, 0, 1, 0, 1), "Acecha en cruces y puentes viejos, devora viajeros y guarda sus cosas como trofeos.",
    [o(6, "Lanza una roca o un tronco.", reac([F, P], 6, "herida")), o(10, `Las raíces enredan tus piernas. ${raices}`, sufre("herida"), reac(P, 5, "texto", { quien: "actor" }))],
    [d(1, "Plantea un acertijo en una lengua antigua.", reac([R, "subterfugio"], 5, "confusion")), d(4, "Entra en una rabia implacable.", { fuerza: 2 })]),
  bicho("Putrefacto", "horror", 8, 257, n(2, 1, 0, 1, 1, 1), "Cadáveres, plantas y raíces fundidos por el odio de la tierra.",
    [o(6, "Se arrastra hacia ti entre espasmos.", sufre("miedo")), o(10, `Las raíces enredan tus piernas. ${raices}`, sufre("herida"), reac(P, 5, "texto", { quien: "actor" })), o(12, `Te envuelve en una masa informe. ${suelta}`, ...mordisco)],
    [d(3, "Libera esporas venenosas.", sufre("agotamiento", "todos")), d(6, "Se divide en varias masas.", { precision: 2, subterfugio: 2 })]),
  bicho("Llagavieja", "horror", 10, 258, n(2, 2, 1, 0, 2, 0), "Criatura noble, como un gran ciervo, vuelta guardián horrible de un lugar profanado.",
    [o(6, "Carga con violencia.", sufre(["agotamiento", "herida"], "actor", true)), o(8, `Las raíces enredan tus piernas. ${raices}`, sufre("herida"), reac(P, 5, "texto", { quien: "actor" })), o(10, "Lanza un grito entre bramido y voz de doncella.", reac(V, 6, "miedo"))],
    [d(3, "Libera esporas venenosas.", sufre("agotamiento", "todos")), d(6, "Los árboles cobran vida y golpean.", reac(P, 6, "herida")), d(9, "Activa un efecto del dado oscuro, a elección de la Oscuridad.")]),
  bicho("Baile de la corte", "otro", 5, 261, n(0, 0, 1, 1, 0, 1), "Un campo de batalla social donde cada gesto puede cambiar una alianza.", [],
    [d(3, "Os atrapan valses y charlas sin fin.", reac([R, V, "influencia"], 5, "confusion")), d(5, "Lográis el objetivo. Si es una alianza con alguien del baile, pedirá algo a cambio.")]),
  bicho("Duelo", "otro", 6, 262, n(1, 1, 1, 0, 1, 1), "Dos rivales, algo importante en juego y ningún margen de error.", [],
    [d(1, "Tu rival te alcanza en un intercambio cerrado.", sufre("herida")), d(3, "El duelo se pone serio.", { todos: 1 }), d(5, "Tu rival intenta desarmarte. Si fallas la reacción, lo consigue.", reac(P, 5, "texto", { quien: "actor" }))],
    ["Acaba al segundo éxito con un rival inexperto, al cuarto con uno experimentado o al sexto con uno excepcional."]),
  bicho("Investigación", "otro", 4, 263, n(0, 0, 0, 1, 1, 1), "Pistas, testigos y mentiras hasta dar con la verdad.", [], [],
    ["En lugar de estados o heridas, una complicación puede dañar una pista o recordar que el tiempo se agota.", "Si los vilnacidos hacen lo correcto, marca un éxito sin prueba."])
];
/** Reglas y complicaciones comunes de cada categoría, resumidas. */
export const COMUN = {
  caido: { reglas: ["Etéreo: cambia de forma física a incorporal. Incorporal atraviesa objetos, pero ni toca ni lo tocan.", "El salitre lo obliga a tomar forma física.", "Desaparece si se resuelve su asunto pendiente.", "Está atado a un lugar u objeto: si se destruye el objeto, desaparece."], comp: ["Revives su tormento en visiones", "Susurra sin parar en tus oídos", "Refleja a alguien que perdiste", "Trae el frío de la muerte", "Posee tu cuerpo un instante", "Te acusa de lo que no hiciste", "Te lanza objetos con violencia"] },
  hada: { reglas: ["El hierro frío le quema: -1 a la dificultad para herirla.", PACTO, "Forma engañosa: copia por un tiempo el aspecto de quien haya visto.", SENTIDOS], comp: ["Parece prever cada movimiento", "Encierra tu aliento en una caja", "Expone un secreto tuyo", "Crea ilusiones que solo ves tú", "Sus espejismos te hacen dudar", "Juega contigo hasta que estallas", "Te engaña para que te hieras"] },
  bestial: { reglas: ["Plata y acero plateado: -1 a la dificultad para herirlo.", "Regeneración: al final de cada turno se cura las heridas de armas normales. No las de plata, acero plateado, dones o herencias.", "Rabia: transformado, intentar razonar con él es una complicación automática."], comp: ["Su rabia lo hace imprevisible", "Te estampa contra el suelo", "Ves miedo humano en sus ojos", "Te mira como a un trozo de carne", "Se mueve más rápido que tu vista", "Te acosa hasta que te rebelas", "Te clava colmillos y garras"] },
  maldito: { reglas: ["Símbolos sagrados de alguien con fe verdadera: -1 a la dificultad de todas las pruebas.", "Aura de infortunio: igualar la dificultad solo da una complicación, sin éxito.", "Destino escrito: la Oscuridad puede guardar hasta 3 complicaciones y usarlas cuando quiera."], comp: ["Te augura una vida de sufrimiento", "Un maleficio te debilita", "Te convence de que todos ven tu culpa", "Te lanza una profecía horrible", "Nubla tus sentidos", "Dice que eres esclavo del destino", "Provoca un desastre a tu alrededor"] },
  sombra: { reglas: ["El verlume baja 1 la dificultad de todas las pruebas.", "La temperatura cae cuando está presente, más cuanto más fuerte es.", "Sin forma: es plana y pasa por cualquier grieta.", "Semisólida: afecta al mundo físico, y este a ella."], comp: ["Susurra y alimenta tu paranoia", "Te hiela los huesos", "Recuerda tus peores errores", "Toma la forma de lo que más temes", "Oscurece la realidad", "Se ríe de ti desde el vacío", "Te golpea hecha humo"] },
  vampiro: { reglas: ["Muerto viviente: inmune a venenos y enfermedades. No come ni bebe agua.", "Un turno entero de sol directo lo mata.", "Sed: tras un día sin sangre se debilita (-1 a la dificultad de sus pruebas); tras un mes, cae inconsciente."], comp: ["Alimenta tus dudas", "Te acosa a una velocidad inhumana", "Te atrapa con la mirada", "Su presencia te paraliza", "Sus ojos nublan tus sentidos", "Se cuela en tu mente", "Golpea con siglos de práctica"] },
  horror: { reglas: ["El fuego baja 1 la dificultad de todas las pruebas.", "Raigambre: usa las plantas como armas y ataduras.", "Si no queda reducido a cenizas, se regenera poco a poco."], comp: ["Se funde con la vegetación", "Te aplasta y te deja sin fuerzas", "Te muestra cómo se envenenó su mundo", "Se alza con todo su esplendor", "Llena tus pulmones de toxinas", "Destruye algo que aprecias", "Se lanza contra ti"] }
};
export const COMP_RETO = {
  "Baile de la corte": ["Juzgan cada gesto tuyo", "El baile no termina nunca", "Te humillan ante alguien importante", "Quizá sepan lo que pretendes", "No descifras a los demás", "Te tratan con desdén", "Un percance físico"],
  Duelo: ["Tu rival no deja de atacar", "Empiezas a cansarte", "Un error de novato", "Es más hábil de lo que creías", "Caes en sus fintas", "Te provoca y pierdes los nervios", "Un ataque certero"],
  Investigación: ["El rastro se enfría", "Cuesta seguir concentrado", "Un error te deja en evidencia", "Esto es más peligroso de lo que parecía", "Algo no cuadra", "Un testigo te saca de quicio", "Te lastimas por accidente"]
};
/** Personajes secundarios (186-203): papel e interpretación, resumidos. */
export const SECUNDARIOS = [
  ["El Gran Maestro", "La Orden", 186, "Veterano que lo sacrifica todo por el Imperio y esconde su culpa tras la austeridad.", "Encarna el choque entre lo necesario y lo moral.", "Autoridad y lógica implacables, con destellos de humanidad.", "crowned-skull"],
  ["La Madre Iluminada", "La Orden", 186, "Máxima religiosa de la Orden, fiel al dogma. Acata la Lex Umbræ, pero trabaja contra los vilnacidos.", "Recuerda a los vilnacidos que son unos marginados.", "Severa y distante, con estallidos de ortodoxia.", "sun-priest"],
  ["El enviado imperial", "La Orden", 186, "Político hábil que supervisa el entrenamiento por orden de la emperatriz y busca ascender.", "Representa la ambición y tensa la alianza entre Orden e Imperio.", "Diplomacia, manipulación sutil y una sonrisa constante.", "quill"],
  ["La mentora", "La Orden", 187, "La Guardiana que os reclutó. También es vilnacida, y quiere que sobreviváis.", "Un espacio seguro para afrontar los conflictos internos.", "Estricta pero justa, dividida entre la empatía y las reglas.", "candle-light"],
  ["El rival", "La Orden", 187, "Recluta humano que os provoca en busca de vuestro punto débil.", "Empuja al crecimiento o al fracaso.", "Pasa de la provocación al respeto silencioso.", "sword-clash"],
  ["El rostro de la desesperación", "La cacería", 194, "Lo perdió todo menos una cosa, y sacrificaría a cualquiera por conservarla.", "Enfrenta compasión y pragmatismo.", "Vulnerable y despiadado a la vez.", "drama-masks"],
  ["El cazador de vilipendiados", "La cacería", 194, "Solitario ajeno a la Orden que vive para la caza y desconfía de los vilnacidos.", "Demuestra que otros también luchan, y os obliga a probar vuestra valía.", "Directo y frío. Puede llegar a respetaros.", "crossbow"],
  ["El líder corrupto", "La cacería", 194, "Pactó con un vilipendiado para proteger a los suyos y los arrastra a la ruina.", "Muestra el precio de los tratos y la ausencia de respuestas fáciles.", "Calmado y racional, salvo cuando asoma la culpa.", "throne-king"],
  ["El ermitaño", "La cacería", 195, "Vive solo en un lugar remoto y peligroso, y tiene algo que necesitáis.", "Ayuda a un precio alto y muestra lo grande que es el mundo.", "Pocas palabras, gestos y cinismo.", "hut"],
  ["El monstruo con rostro humano", "La cacería", 195, "Vilipendiado que sufre por lo que es y no puede evitarlo.", "Pone en duda la rectitud de vuestros actos.", "Alterna remordimiento y terror.", "half-dead"],
  ["El guardián exiliado", "La cacería", 195, "Expulsado de la Orden, conoce sus secretos.", "Representa la hipocresía de la Orden. Aliado reticente o adversario.", "Cínico, enigmático u hostil.", "cape"],
  ["El rostro de la Oscuridad", "La Oscuridad", 202, "La encarnación de vuestros miedos: un antagonista que vuelve o una fuerza abstracta.", "Es el conflicto final.", "Se adapta a la historia: mordaz, solemne, melancólico.", "shadow-grasp"],
  ["El traidor", "La Oscuridad", 202, "Un aliado que se descubre enemigo en el peor momento.", "Obliga a revisar en quién habéis confiado.", "Un cambio de actitud claro respecto a antes.", "backstab"],
  ["El mártir", "La Oscuridad", 202, "Dispuesto a sacrificarse por vosotros o para detener la Oscuridad.", "Muestra lo que cuesta la victoria.", "Determinación tranquila con momentos frágiles.", "angel-wings"],
  ["La sombra del pasado", "La Oscuridad", 203, "Alguien olvidado que regresa para que afrontéis lo que hicisteis.", "Reabre viejas heridas y refuerza el viaje interior.", "Un eco de un momento importante de los actos anteriores.", "spectre"],
  ["El vínculo", "La Oscuridad", 203, "Alguien querido que está en peligro. Salvarlo cuesta un objetivo crítico.", "Opone los lazos personales al bien común.", "Vulnerable, con fe en vosotros y desesperación sincera.", "linked-rings"],
  ["La tentación", "La Oscuridad", 203, "Agente de la Oscuridad que os invita a uniros al bando vencedor.", "El atractivo de rendirse al poder oscuro.", "Dulce y persuasiva, con estallidos de fervor.", "snake-tongue"],
  ["Noëlle", "Luminarios de la Orden", 187, "Luminaria de la Alquimia.", "Os mira con curiosidad académica y morbosa.", "", "potion-ball"], ["Lenoir", "Luminarios de la Orden", 187, "Luminario de la Oscuridad.", "Odia a uno de vosotros por algo personal.", "", "eclipse"],
  ["Maël", "Luminarios de la Orden", 187, "Luminario de las Armas de filo.", "Le disgusta vuestra naturaleza.", "", "crossed-swords"], ["Yvette", "Luminarios de la Orden", 187, "Luminaria del Hurto.", "Envidia vuestros poderes.", "", "robber-hand"],
  ["Célestine", "Luminarios de la Orden", 187, "Luminaria de la Caza.", "Os tiene lástima y apenas lo disimula.", "", "bowman"], ["Aranée", "Luminarios de la Orden", 187, "Luminaria de la Verdad.", "Os admira en secreto.", "", "scales"]
];
/** Recursos (143): [nombre, texto, materiales, consumible, glifo]. */
export const RECURSOS = [
  ["Arma de acero plateado", "Forjada por los maestros herreros de la Orden. Los bestiales son vulnerables a la plata.", ["plata"], false, "relic-blade"], ["Arma de hierro frío", "Forjada por los maestros herreros de la Orden. Las hadas son vulnerables al hierro frío.", ["hierro"], false, "curvy-knife"],
  ["Colgante de verlume", "Guarda la última chispa de vida de un moribundo. Su luz pura daña a las sombras.", ["verlume"], false, "gem-pendant"], ["Símbolo luminario", "Bendecido por alguien de fe auténtica. Eficaz contra los malditos.", ["sagrado"], false, "sundial"],
  ["Montura de la Orden", "Entrenada desde cría para no temer a los vilipendiados.", [], false, "horse-head"],
  ["Carga de dispersión: salitre", "Explosivo que esparce polvo en un área. Obliga a los caídos a tomar forma física.", ["salitre"], true, "powder-bag"], ["Carga de dispersión: plata", "Explosivo que esparce esquirlas de plata en un área.", ["plata"], true, "powder-bag"],
  ["Carga de dispersión: hierro frío", "Explosivo que esparce hierro frío en un área.", ["hierro"], true, "powder-bag"], ["Carga de dispersión: líquido inflamable", "Explosivo que prende un área.", ["fuego"], true, "molotov"],
  ["Agua bendita", "Como un símbolo luminario, pero se agota con un solo uso.", ["sagrado"], true, "holy-water"], ["Mixtura de umbraespina", "Durante una escena ignoras los efectos de un estado. Al acabar, sufres agotamiento.", [], true, "potion-ball"]
];
