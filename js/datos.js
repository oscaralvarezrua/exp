/* ============================================================
   Los proyectos del hub.

   Para añadir uno nuevo basta con copiar un bloque y pegarlo al
   final. No hay que tocar ningún otro fichero: el carrusel, la
   rejilla, los contadores y el numerito "06" salen de aquí.

   clave     identificador corto que sale en el rótulo monoespaciado
   titulo    el nombre que se lee en grande
   pie       una línea, lo que es. Sin adjetivos.
   anio      se muestra en la ficha
   pila      tecnologías, separadas por coma
   enlace    a dónde va al pulsar. null si no hay nada público
   resumen   lo que se lee al voltear la tarjeta. Tiene que caber dentro
             de la carta: unas 300 letras como mucho
   imagen    ruta a una captura real. Si no hay, pon null y se
             dibuja un cartel con el esquema de abajo
   cartel    { fondo, tono, trama } colores del cartel dibujado
   trama     "grafica" | "rutas" | "lista" | "ficha" | "tablas"
   ============================================================ */

export const proyectos = [
  {
    clave: "CMD CASA",
    titulo: "Comida a casa",
    pie: "Just Eat, Glovo y Uber Eats en una sola página",
    resumen:
      "Busca el mismo pedido en las tres aplicaciones a la vez y las pone una al lado de otra para ver dónde sale mejor. Dos de ellas bloquean a los navegadores automáticos, así que la consulta la lanza el propio usuario desde un bookmarklet en vez de saltarse el bloqueo.",
    anio: "2026",
    pila: "Node.js, JavaScript, sin dependencias",
    enlace: "https://github.com/oscaralvarezrua/comida-a-casa",
    imagen: "img/comida.jpg",
    cartel: { fondo: "#0f1512", tono: "#5fe3a1", trama: "tablas" },
  },
  {
    clave: "BLNC",
    titulo: "Balance",
    pie: "Finanzas personales sirviéndose de una Raspberry Pi",
    resumen:
      "Las cuentas de casa en una Raspberry Pi de la que no sale nada: ingresos, gastos por categoría, el resumen del año y las nóminas y facturas guardadas al lado del movimiento que les toca. Tiene una API con token para apuntar un gasto desde el móvil en dos toques.",
    anio: "2026",
    pila: "Python, Flask, SQLite, Linux",
    enlace: "https://github.com/oscaralvarezrua/balance",
    imagen: "img/balance.jpg",       // captura real, resumen anual
    cartel: { fondo: "#17103a", tono: "#b388ff", trama: "grafica" },
  },
  {
    clave: "MNTR",
    titulo: "Mentor",
    pie: "Addon de World of Warcraft, seis versiones publicadas",
    resumen:
      "Repasa el equipo y los talentos del grupo antes de entrar a una mazmorra y deja a la vista lo que está sin poner al día. Escrito en Lua contra la API de addons del juego, con seis versiones publicadas en CurseForge y más de seiscientas descargas.",
    anio: "2025",
    pila: "Lua, API de addons, SavedVariables",
    enlace: "https://www.curseforge.com/wow/addons/mentor",
    imagen: "img/mentor-equipo.webp",
    recorte: [24, 134, 500, 560],   // solo la lista, sin el panel de la derecha
    cartel: { fondo: "#2a1407", tono: "#ffb15c", trama: "lista" },
  },
  {
    clave: "SBLTD",
    titulo: "Sabelotodo",
    pie: "Trivial por turnos, la lógica resuelta en el servidor",
    resumen:
      "Un trivial por turnos para jugar en el sofá, cada uno con su móvil. Las preguntas y el reparto de turnos se resuelven en el servidor, así que no hay forma de adelantarse mirando el código de la página.",
    anio: "2026",
    pila: "Next.js, TypeScript, Supabase",
    enlace: "https://github.com/oscaralvarezrua/trivial-animacion",
    imagen: "img/sabelotodo.jpg",   // captura real, partida en curso
    cartel: { fondo: "#06121d", tono: "#5bc8ff", trama: "ficha" },
  },
  {
    clave: "SGND TEC",
    titulo: "SegundaTec",
    pie: "Compraventa de tecnología contra una API REST propia",
    resumen:
      "Proyecto final del bootcamp, hecho en equipo: un sitio de compraventa de tecnología de segunda mano con registro, anuncios y fotos. El front en React contra una API REST propia en Express, con su autenticación y su base de datos.",
    anio: "2025",
    pila: "React, Vite, Context API",
    enlace: "https://github.com/oscaralvarezrua/PFB_Compra_Venta",
    imagen: "img/segundatec.jpg",    // captura real, portada
    cartel: { fondo: "#2b0a1c", tono: "#ff6f9c", trama: "rutas" },
  },
  {
    clave: "APRPRK",
    titulo: "Apropark",
    pie: "La web de la Asociación Parkinson de Pontevedra",
    resumen:
      "La web de la asociación, hecha como voluntario. Monté la estructura y las secciones de actividades y contacto, y dejé el gestor preparado para que puedan cambiar los contenidos ellos mismos sin tener que llamar a nadie.",
    anio: "2024",
    pila: "WordPress, PHP, accesibilidad",
    enlace: "https://parkinsonpontevedra.org",
    imagen: "img/apropark.jpg",      // captura real, portada en vertical
    cartel: { fondo: "#101018", tono: "#dcdcea", trama: "ficha" },
  },
  {
    clave: "PKDX",
    titulo: "Pokédex",
    pie: "Las 1.025 fichas de la PokéAPI, con buscador y variante shiny",
    resumen:
      "Las 1.025 fichas de la PokéAPI, con buscador y la variante shiny de cada una. Hecho en equipo durante el bootcamp y sin frameworks, JavaScript a secas, para pelearse de verdad con el DOM y con las peticiones.",
    anio: "2025",
    pila: "JavaScript sin frameworks, PokéAPI · proyecto de equipo",
    enlace: "https://github.com/oscaralvarezrua/Pokedex",
    imagen: "img/pokedex.jpg",       // captura real, Charizard
    cartel: { fondo: "#1a0f06", tono: "#ffb020", trama: "ficha" },
  },
];

/* Los 43 países que pasaban por soporte. Alimentan el teletipo de
   abajo a la izquierda. Si la lista real es otra, cámbiala aquí. */
export const paises =
  "ES PT FR IT DE NL BE AT PL CZ HU RO BG HR SI SK GR CY TR IL AE SA EG ZA MX CO BR AR CL US CA HK JP KR GB IE IS FI NO SE DK LU MT".split(" ");

/* Las cifras del margen derecho. */
export const cifras = [
  ["43", "PAÍSES"],
  ["200", "INC/SEM"],
  ["90%", "SLA"],
  ["05", "AÑOS SOPORTE"],
];
