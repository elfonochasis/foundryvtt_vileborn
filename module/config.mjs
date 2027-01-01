import { registraDatos } from "./i18n.mjs";
/** Datos fijos del sistema. Los números entre paréntesis son páginas del manual. */
export const ID = "vileborn";
export const RUTA = `systems/${ID}`;
export const icono = n => `${RUTA}/assets/iconos/${n}.svg`;
export const slug = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Enfoques (105). */
export const ENFOQUES = {
  fuerza: { label: "Fuerza", nota: "Fuerza bruta o furia", glifo: "fist" }, voluntad: { label: "Voluntad", nota: "Fuerza interior", glifo: "burning-eye" }, influencia: { label: "Influencia", nota: "Persuasión y presencia", glifo: "public-speaker" },
  razon: { label: "Razón", nota: "Análisis y conocimiento", glifo: "brain" }, precision: { label: "Precisión", nota: "Cuidado y método", glifo: "archery-target" }, subterfugio: { label: "Subterfugio", nota: "Trampas y juego sucio", glifo: "domino-mask" }
};
/** Estados (110). `resta`: enfoques con -1 en las pruebas; `anula`: qué no se puede poner en juego. */
export const ESTADOS = {
  ansiedad: { label: "Ansiedad", nota: "-1 a razón, precisión y subterfugio", resta: ["razon", "precision", "subterfugio"], glifo: "heartburn" },
  agotamiento: { label: "Agotamiento", nota: "-1 a fuerza, voluntad e influencia", resta: ["fuerza", "voluntad", "influencia"], glifo: "tired-eye" },
  verguenza: { label: "Vergüenza", nota: "Sin personalidad", anula: "personalidad", glifo: "hidden" },
  miedo: { label: "Miedo", nota: "Sin entrenamiento", anula: "entrenamiento", glifo: "terror" },
  confusion: { label: "Confusión", nota: "Sin motivaciones", anula: "motivaciones", glifo: "misdirection" },
  ira: { label: "Ira", nota: "Sin lazos", anula: "lazos", glifo: "enrage" }
};
export const DIFICULTADES = { 4: "Fácil", 5: "Normal", 6: "Difícil", 7: "Muy difícil" };
/** Fuerza de la Oscuridad: a partir de qué resultado del d12 hay complicación (124). También según las marcas de la herencia (128). */
export const OSCURIDAD = { 9: "Débil", 6: "Normal", 3: "Fuerte" };
export const UMBRAL_MARCAS = [null, 9, 6, 3];
export const MEJORAS = { enfoque: "Enfoque", personalidad: "Personalidad", entrenamiento: "Entrenamiento", don: "Don" };
export const ACTOS = ["La Orden", "La cacería", "La Oscuridad"];
/** Ensueño (139). */
export const METODOS = {
  inhalado: { label: "Inhalado", dado: 12, nota: "Lento. No se puede usar durante los turnos." },
  ingerido: { label: "Ingerido", dado: 8, nota: "Gasta la acción. Durante los turnos hace efecto al final de la escena." },
  inyectado: { label: "Inyectado", dado: 6, nota: "Gasta la acción. Efecto inmediato, en ti o en un aliado." }
};
/** Categorías de los retos. `debil`: recurso que baja 1 la dificultad y contra qué pruebas. */
export const CATEGORIAS = {
  caido: { label: "Caído", plural: "Caídos", tinta: "#4a2142", pag: 219, marco: "hablamuertos" },
  hada: { label: "Hada", plural: "Hadas", tinta: "#7a4714", debil: "hierro", debilNota: "Hierro frío, al herirla", pag: 225, marco: "tejesuertes" },
  bestial: { label: "Bestial", plural: "Bestiales", tinta: "#154263", debil: "plata", debilNota: "Plata o acero plateado, al herirlo", pag: 231, marco: "metamorfo" },
  maldito: { label: "Maldito", plural: "Malditos", tinta: "#23243a", debil: "sagrado", debilNota: "Símbolos sagrados de alguien con fe", pag: 237, marco: "siembrarruina" },
  sombra: { label: "Sombra", plural: "Sombras", tinta: "#1b1917", debil: "verlume", debilNota: "Verlume", pag: 243, marco: "danzasombra" },
  vampiro: { label: "Vampiro", plural: "Vampiros", tinta: "#650c16", pag: 249, marco: "cantasangre" },
  horror: { label: "Horror del bosque", plural: "Horrores del bosque", tinta: "#23481f", debil: "fuego", debilNota: "Fuego", pag: 255, marco: "morabosques" },
  otro: { label: "Reto", plural: "Otros retos", tinta: "#6b1420", pag: 260, marco: "" }
};
export const MATERIALES = { "": "Ninguno", plata: "Plata o acero plateado", hierro: "Hierro frío", verlume: "Verlume", sagrado: "Símbolo sagrado", fuego: "Fuego", salitre: "Salitre" };
export const TIPOS_ITEM = { trasfondo: "Trasfondo", herencia: "Herencia oscura", aptitud: "Aptitud", don: "Don", recurso: "Recurso" };
/** Efectos automáticos de dones, aptitudes y recursos. */
export const TIPOS_MOD = { bono: "Bonificador en pruebas", ventaja: "Ventaja en pruebas", desventaja: "Desventaja en pruebas", reaccion: "Bonificador en reacciones", tamano: "Aumenta el dado de un enfoque", ignora: "Ignora los efectos de un estado", inmune: "Inmune a un estado", bloquea: "Impide usar", absorbe: "Ignora las siguientes heridas", alivio: "Estado que acaba con la escena" };
export const DURACIONES = { siempre: "Siempre", escena: "Toda la escena", marca: "Mientras esté marcado", prueba: "La próxima prueba", uso: "Hasta gastarse" };
export const RIESGOS = { "": "Ninguno", uno: "1d6: con un 1", impar: "1d6: con impar", siempre: "Siempre", condicion: "Si ocurre algo" };
/** Usos especiales que tienen su propio botón o regla. */
export const REGLAS_DON = { "": "Ninguna", curarHerida: "Cura una herida propia", curarAliado: "Cura una herida de un aliado", curarEstado: "Elimina un estado tuyo o de un aliado", segunda: "Evita quedar fuera de juego", elegirEnfoque: "Elige el enfoque que mejora", subrayar: "Subraya un rasgo de personalidad", repetirOscuro: "Repite el dado oscuro", tentaculos: "Criatura con 2d8" };
export const REGLAS_APTITUD = { "": "Ninguna", lazosDobles: "Usa cada lazo dos veces por acto", deberDoble: "Marca la aspiración para usar el deber otra vez" };
export const ENUNCIADO = { herida: "una herida", oscuridad: "herida o estado, a elección de la Oscuridad", texto: "" };
/** Cuando todo el grupo queda fuera de juego (113). */
export const PELIGRO = ["La herencia de alguien os salva: cambia uno de sus rasgos de personalidad.", "Alguien acude en vuestra ayuda y quedáis en deuda.", "Caéis en manos enemigas, con vida.", "Ocurre algo terrible mientras no estabais."];
/** Origen de la Oscuridad (208), resumido. */
export const ORIGENES = ["Un ritual luminario que salió mal", "El aura del sangreantigua más poderoso de Egas", "Un reflejo de lo peor del alma humana", "La maldición de unos herejes que aplastó el Imperio", "Un estado pasajero que sostiene una alianza de vilipendiados", "Un fenómeno cósmico causado por un cuerpo celeste", "Un experimento para crear vilnacidos", "Una consecuencia de lo que investiga la Orden", "Un pacto entre la Iglesia y los vilipendiados", "Un fenómeno natural, como una grieta tras un terremoto", "Un experimento fallido de las Lucernas", "El preludio de la llegada de la Antiaurelie"];

registraDatos({ ENFOQUES, ESTADOS, DIFICULTADES, OSCURIDAD, MEJORAS, ACTOS, METODOS, CATEGORIAS, MATERIALES, TIPOS_ITEM, TIPOS_MOD, DURACIONES, RIESGOS, REGLAS_DON, REGLAS_APTITUD, ENUNCIADO, PELIGRO, ORIGENES });
