/* Carteles dibujados en código para los proyectos que no tienen
   captura real, y marco para las capturas que no vienen en vertical.

   Tres cosas que costaron una pasada de corrección y conviene no
   volver a romper:

   1. EL LIENZO ES 2:3 (768 × 1152), igual que la tarjeta. Antes era
      768 × 1024 y todo salía estirado un 12 % a lo alto. Si cambias H,
      cambia W en la misma proporción.
   2. El cartel LLENA el marco. Si el contenido acaba a media altura,
      la tarjeta parece una plantilla sin terminar.
   3. Cada trama es una composición distinta. Cuatro variaciones del
      mismo molde se notan en cuanto se ven juntas en la rejilla.

   Los números y los textos de ejemplo son ilustrativos: sirven para
   ver el diseño a densidad real, pero conviene cambiarlos por datos de
   verdad (o por capturas) antes de que esto sea el portfolio bueno. */

const W = 768, H = 1152;      // 2:3 exacto, como la tarjeta
const M = 56;                 // margen lateral
const ANCHO = W - M * 2;      // 656
const FIN = 1017;             // hasta aquí llega el contenido

const mono = (p, s) => `${p} ${s}px "JetBrains Mono", monospace`;
const sans = (p, s) => `${p} ${s}px "Inter Tight", sans-serif`;

const blanco = (a) => `rgba(255,255,255,${a})`;

function caja(g, x, y, w, h, relleno, borde){
  if (relleno) { g.fillStyle = relleno; g.fillRect(x, y, w, h); }
  if (borde) { g.strokeStyle = borde; g.lineWidth = 2; g.strokeRect(x, y, w, h); }
}

function derecha(g, texto, x, y){
  g.fillText(texto, x - g.measureText(texto).width, y);
}

/* un rótulo de sección, para separar bloques sin usar una línea */
function rotulo(g, texto, y){
  g.fillStyle = blanco(0.38); g.font = mono(400, 19);
  g.fillText(texto, M, y);
}

/* parte un texto en líneas que quepan en un ancho dado */
function partir(g, texto, ancho){
  const palabras = texto.split(" ");
  const lineas = [];
  let linea = "";
  for (const p of palabras){
    const prueba = linea ? linea + " " + p : p;
    if (g.measureText(prueba).width > ancho && linea) { lineas.push(linea); linea = p; }
    else linea = prueba;
  }
  if (linea) lineas.push(linea);
  return lineas;
}

const tramas = {
  /* ----------------------------------------------------------------
     Balance: la cifra primero, la curva debajo y los movimientos que
     la explican al pie. El orden en que se mira una app de gastos.
     ---------------------------------------------------------------- */
  grafica(g, tono){
    rotulo(g, "SALDO A 30 NOV", 295);
    g.fillStyle = "#ffffff"; g.font = sans(600, 58);
    g.fillText("1.284,60 €", M, 362);
    g.fillStyle = tono; g.font = mono(500, 22);
    g.fillText("+ 212,40 € este mes", M, 403);

    /* la curva, con el área rellena: una línea sola se pierde */
    const x0 = M, x1 = W - M, yBase = 675, alto = 169;
    const punto = (i) => {
      const t = i / 40;
      return [
        x0 + t * (x1 - x0),
        yBase - (0.42 + 0.3 * Math.sin(t * 6.1) + 0.22 * t + 0.08 * Math.sin(t * 17)) * alto,
      ];
    };
    g.beginPath();
    g.moveTo(x0, yBase);
    for (let i = 0; i <= 40; i++) g.lineTo(...punto(i));
    g.lineTo(x1, yBase); g.closePath();
    // el degradado arranca donde pasa la curva, no mucho más arriba:
    // si no, el tramo visible cae en la parte transparente y no se ve
    const relleno = g.createLinearGradient(0, 512, 0, yBase);
    relleno.addColorStop(0, tono + "7a");
    relleno.addColorStop(1, tono + "0a");
    g.fillStyle = relleno; g.fill();

    g.strokeStyle = tono; g.lineWidth = 5; g.lineJoin = "round";
    g.beginPath();
    for (let i = 0; i <= 40; i++) i ? g.lineTo(...punto(i)) : g.moveTo(...punto(i));
    g.stroke();

    g.fillStyle = blanco(0.4); g.font = mono(400, 19);
    ["ENE","MAR","MAY","JUL","SEP","NOV"].forEach((m, i) =>
      g.fillText(m, M + i * ((ANCHO - 30) / 5), 718));

    /* los movimientos */
    rotulo(g, "ÚLTIMOS MOVIMIENTOS", 779);
    const filas = [
      ["Nómina",        "Ingreso",   "+1.940,00", true],
      ["Alquiler",      "Vivienda",  "−720,00",   false],
      ["Mercadona",     "Comida",    "−86,45",    false],
      ["Fibra + móvil", "Servicios", "−41,90",    false],
    ];
    filas.forEach(([q, cat, imp, pos], i) => {
      const y = 803 + i * 54;
      caja(g, M, y, ANCHO, 45, blanco(0.045), null);
      g.fillStyle = blanco(0.82); g.font = mono(400, 21);
      g.fillText(q, M + 18, y + 30);
      g.fillStyle = blanco(0.34); g.font = mono(400, 17);
      g.fillText(cat, M + 290, y + 30);
      g.fillStyle = pos ? tono : blanco(0.62); g.font = mono(500, 21);
      derecha(g, imp + " €", W - M - 18, y + 30);
    });
  },

  /* ----------------------------------------------------------------
     SegundaTec: las rutas arriba con su estado y su tiempo, y debajo
     lo que devuelve una de ellas. Una API se enseña por su respuesta.
     ---------------------------------------------------------------- */
  rutas(g, tono){
    rotulo(g, "API · 18 RUTAS", 295);
    const rutas = [
      ["GET",  "/api/productos",     "200", "38 ms"],
      ["GET",  "/api/productos/:id", "200", "21 ms"],
      ["POST", "/api/anuncios",      "201", "64 ms"],
      ["GET",  "/api/buscar",        "200", "47 ms"],
      ["POST", "/api/auth/login",    "200", "92 ms"],
    ];
    rutas.forEach(([v, r, est, ms], i) => {
      const y = 322 + i * 79;
      caja(g, M, y, ANCHO, 65, blanco(0.05), blanco(0.09));
      const esGet = v === "GET";
      caja(g, M + 16, y + 17, 62, 32, esGet ? tono + "33" : blanco(0.14), null);
      g.fillStyle = esGet ? tono : "#ffffff"; g.font = mono(500, 18);
      g.fillText(v, M + 16 + (62 - g.measureText(v).width) / 2, y + 39);
      g.fillStyle = blanco(0.8); g.font = mono(400, 21);
      g.fillText(r, M + 94, y + 41);
      g.fillStyle = blanco(0.3); g.font = mono(400, 17);
      derecha(g, ms, W - M - 16, y + 41);
      g.fillStyle = tono; g.font = mono(500, 17);
      derecha(g, est, W - M - 86, y + 41);
    });

    /* la respuesta */
    rotulo(g, "GET /api/productos/4312", 756);
    caja(g, M, 779, ANCHO, FIN - 779, blanco(0.05), blanco(0.09));
    const json = [
      ['{',                          0.45, null],
      ['"id": 4312,',                0.7,  null],
      ['"titulo": "ThinkPad T480",', 0.7,  tono],
      ['"precio": 320.00,',          0.7,  tono],
      ['"estado": "como nuevo",',    0.7,  null],
      ['"vendedor": "oscar_a",',     0.7,  null],
      ['"publicado": "2026-11-18"',  0.7,  null],
      ['}',                          0.45, null],
    ];
    json.forEach(([linea, alfa, color], i) => {
      const sangria = (i === 0 || i === json.length - 1) ? 0 : 22;
      g.fillStyle = color || blanco(alfa); g.font = mono(400, 20);
      g.fillText(linea, M + 20 + sangria, 817 + i * 28);
    });
  },

  /* ----------------------------------------------------------------
     Mentor: la lista de prioridad con el enfriamiento de cada golpe.
     Lo que el addon te dice es QUÉ pulsar ahora, así que eso va grande.
     ---------------------------------------------------------------- */
  lista(g, tono){
    rotulo(g, "PRIORIDAD · PALADÍN RETRIBUCIÓN", 295);
    const golpes = [
      ["Martillo de la ira",   0.00],
      ["Juicio",               0.00],
      ["Espada del alba",      0.18],
      ["Cólera divina",        0.42],
      ["Golpe escudo",         0.55],
      ["Consagración",         0.71],
      ["Tormenta divina",      0.88],
      ["Escudo del vengador",  0.96],
    ];
    golpes.forEach(([n, frio], i) => {
      const y = 322 + i * 63;
      caja(g, M, y, ANCHO, 52, blanco(frio === 0 ? 0.08 : 0.04), null);
      g.fillStyle = frio === 0 ? tono : blanco(0.28); g.font = mono(500, 18);
      g.fillText(String(i + 1).padStart(2, "0"), M + 16, y + 33);
      g.fillStyle = blanco(frio === 0 ? 0.95 : 0.6); g.font = mono(400, 21);
      g.fillText(n, M + 58, y + 33);
      /* la barra de enfriamiento: llena = listo, vacía = esperando */
      const bx = W - M - 180, bw = 164;
      caja(g, bx, y + 22, bw, 8, blanco(0.1), null);
      g.fillStyle = frio === 0 ? tono : blanco(0.3);
      g.fillRect(bx, y + 22, bw * (1 - frio), 8);
    });

    /* lo que de verdad hace el addon */
    rotulo(g, "AHORA", 889);
    caja(g, M, 911, ANCHO, FIN - 911, tono + "22", tono + "66");
    g.fillStyle = "#ffffff"; g.font = sans(600, 40);
    g.fillText("Martillo de la ira", M + 24, 974);
    g.fillStyle = blanco(0.5); g.font = mono(400, 18);
    g.fillText("ventana de 2,1 s", M + 24, 1004);
  },

  /* ----------------------------------------------------------------
     Sabelotodo: la pregunta con su respuesta marcada, y alrededor lo
     que convierte una pregunta en una partida: avance y reloj.
     (de reserva: Sabelotodo ya lleva captura real)
     ---------------------------------------------------------------- */
  ficha(g, tono){
    /* avance: diez preguntas, siete contestadas */
    const n = 10, hueco = 8, pw = (ANCHO - hueco * (n - 1)) / n;
    for (let i = 0; i < n; i++){
      g.fillStyle = i < 7 ? tono : blanco(0.14);
      g.fillRect(M + i * (pw + hueco), 288, pw, 8);
    }
    rotulo(g, "PREGUNTA 8 DE 10 · CINE", 338);

    g.fillStyle = "#ffffff"; g.font = sans(600, 38);
    g.fillText("¿Quién dirigió", M, 400);
    g.fillText("Hechizo de luna?", M, 450);

    const ops = [["Norman Jewison", true], ["Denis Villeneuve", false],
                 ["Mike Nichols", false], ["Sydney Pollack", false]];
    ops.forEach(([o, bien], i) => {
      const y = 500 + i * 88;
      caja(g, M, y, ANCHO, 72, bien ? tono + "2e" : blanco(0.05), bien ? tono + "88" : blanco(0.08));
      g.fillStyle = bien ? tono : blanco(0.3); g.font = mono(500, 19);
      g.fillText(String.fromCharCode(65 + i), M + 20, y + 45);
      g.fillStyle = blanco(bien ? 0.95 : 0.65); g.font = mono(400, 22);
      g.fillText(o, M + 56, y + 45);
      if (bien){
        g.strokeStyle = tono; g.lineWidth = 4; g.lineCap = "round";
        g.beginPath();
        g.moveTo(W - M - 44, y + 36); g.lineTo(W - M - 34, y + 47);
        g.lineTo(W - M - 16, y + 25); g.stroke();
      }
    });

    rotulo(g, "ACIERTOS", 889);
    g.fillStyle = "#ffffff"; g.font = sans(600, 40);
    g.fillText("7 / 10", M, 940);

    /* el reloj de la pregunta */
    caja(g, M, 976, ANCHO, 9, blanco(0.1), null);
    g.fillStyle = tono; g.fillRect(M, 976, ANCHO * 0.62, 9);
    g.fillStyle = blanco(0.4); g.font = mono(400, 18);
    g.fillText("TIEMPO", M, 1012);
    derecha(g, "00:12", W - M, 1012);
  },

  /* ----------------------------------------------------------------
     Comparador de reparto: la misma cesta en tres apps, y el ahorro.
     (de reserva: Comida a casa lleva captura real)
     ---------------------------------------------------------------- */
  tablas(g, tono){
    const cols = ["JUST EAT", "GLOVO", "UBER"];
    const colX = [M + 300, M + 430, M + 560];
    rotulo(g, "MISMA CESTA, TRES APPS", 295);
    g.fillStyle = blanco(0.4); g.font = mono(400, 17);
    cols.forEach((c, i) => derecha(g, c, colX[i] + 60, 338));

    const filas = [
      ["Ali Baba",   ["12,90", "11,40", "13,20"], 1],
      ["Estambul",   ["9,50",  "9,50",  "10,10"], 0],
      ["King Kebab", ["14,20", "13,80", "—"],     1],
      ["Domino's",   ["18,99", "—",     "17,50"], 2],
      ["Do Boludo",  ["11,00", "10,45", "11,60"], 1],
      ["Pizza Nona", ["15,30", "15,90", "14,80"], 2],
    ];
    filas.forEach(([n, precios, mejor], f) => {
      const y = 360 + f * 81;
      caja(g, M, y, ANCHO, 68, blanco(0.045), null);
      g.fillStyle = blanco(0.82); g.font = mono(400, 20);
      g.fillText(n, M + 18, y + 43);
      precios.forEach((p, i) => {
        g.fillStyle = i === mejor ? tono : blanco(0.45);
        g.font = mono(i === mejor ? 500 : 400, 20);
        derecha(g, p === "—" ? p : p + " €", colX[i] + 60, y + 43);
      });
    });

    rotulo(g, "AHORRO DE LA CESTA", 873);
    g.fillStyle = "#ffffff"; g.font = sans(600, 46);
    g.fillText("4,35 €", M, 929);
    g.fillStyle = tono; g.font = mono(500, 20);
    g.fillText("eligiendo la app más barata de cada sitio", M, 970);
  },
};

/* la cabecera, común al cartel dibujado y al marco de captura */
function cabecera(g, p){
  g.fillStyle = p.cartel.tono; g.font = mono(500, 24);
  g.fillText(p.clave, M, 104);
  g.fillStyle = blanco(0.4); g.font = mono(400, 22);
  derecha(g, p.anio, W - M, 104);

  g.fillStyle = "#ffffff"; g.font = sans(600, 68);
  const lineas = p.titulo.split(" ");
  lineas.forEach((t, i) => g.fillText(t, M, 198 + i * 79));
  return 198 + (lineas.length - 1) * 79;   // y de la última línea
}

function lienzo(){
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  return c;
}

export function cartel(p){
  const c = lienzo();
  const g = c.getContext("2d");
  const { fondo, tono, trama } = p.cartel;

  g.fillStyle = fondo; g.fillRect(0, 0, W, H);
  cabecera(g, p);
  (tramas[trama] || tramas.ficha)(g, tono);

  g.fillStyle = tono; g.fillRect(M, H - 63, 150, 6);
  return c;
}

/* ------------------------------------------------------------------
   Marco para una captura APAISADA.

   Una captura de 800 × 500 en una tarjeta 2:3 solo tiene dos salidas
   malas: estirarla (el texto sale condensado) o recortarla (parte la
   página por la mitad y no se entiende). La tercera es ésta: se deja
   entera, a todo el ancho, y el hueco de arriba lo ocupa la cabecera
   del proyecto. Así la tarjeta queda llena y la captura intacta.
   ------------------------------------------------------------------ */
export function cartelCaptura(p, img){
  const c = lienzo();
  const g = c.getContext("2d");
  const { fondo, tono } = p.cartel;

  g.fillStyle = fondo; g.fillRect(0, 0, W, H);

  // la captura, apoyada en la parte baja. Si es apaisada va a sangre
  // por los lados; si es mas alta se encoge para no comerse el titulo,
  // y entonces queda centrada con fondo a los lados.
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const abajo = 1030;
  const TECHO = 250;                 // por debajo de la cabecera
  let ancho = W;
  let alto = Math.round(W * ih / iw);
  if (alto > abajo - TECHO){
    alto = abajo - TECHO;
    ancho = Math.round(alto * iw / ih);
  }
  const arriba = abajo - alto;
  g.drawImage(img, Math.round((W - ancho) / 2), arriba, ancho, alto);

  const finTitulo = cabecera(g, p);

  // el pie, justo encima de la captura
  g.font = mono(400, 23);
  const lineas = partir(g, p.pie, ANCHO);
  const primera = arriba - 42 - (lineas.length - 1) * 31;
  g.fillStyle = blanco(0.6);
  lineas.forEach((l, i) => {
    if (primera + i * 31 > finTitulo + 34) g.fillText(l, M, primera + i * 31);
  });

  g.fillStyle = tono; g.fillRect(M, H - 63, 150, 6);
  return c;
}

/* ------------------------------------------------------------------
   EL DORSO DE LA CARTA

   Se ve al voltear la tarjeta, y se ve POR DETRÁS de la malla: three
   muestra la cara trasera de un plano con las UV sin tocar, así que
   todo sale en espejo. Por eso el dibujo se hace volteado de entrada
   (translate + scale(-1,1)) y se lee del derecho.

   Lo que obliga el encargo: la descripción tiene que caber entera, sin
   barra de desplazamiento y sin cambiar el tamaño de la carta. Como
   los textos no miden todos lo mismo, el cuerpo se prueba de 34 px
   hacia abajo hasta que las líneas caben en el hueco. Si ni al mínimo
   cabe, se recorta con puntos suspensivos antes que desbordar.
   ------------------------------------------------------------------ */

/* El botón, en fracción del lienzo y en coordenadas del DIBUJO (no de
   la textura). hub.js lo usa para saber si el clic cayó dentro. */
export const BOTON = { x0: M / W, x1: (W - M) / W, y0: 972 / H, y1: 1068 / H };

function etiquetaDe(enlace){
  if (!enlace) return null;
  if (enlace.includes("curseforge.com")) return "Ver en CurseForge";
  if (enlace.includes("github.com")) return "Ver en GitHub";
  return "Abrir la web";
}

export function reverso(p){
  const c = lienzo();
  const g = c.getContext("2d");
  const { fondo, tono } = p.cartel;

  g.fillStyle = fondo; g.fillRect(0, 0, W, H);

  g.save();
  g.translate(W, 0); g.scale(-1, 1);      // el espejo que compensa la cara trasera

  const finTitulo = cabecera(g, p);

  // la pila, debajo del título
  g.fillStyle = tono; g.font = mono(400, 21);
  const pilas = partir(g, p.pila, ANCHO);
  pilas.forEach((l, i) => g.fillText(l, M, finTitulo + 56 + i * 29));

  // --- el cuerpo, ajustado para que quepa ---
  const arriba = finTitulo + 56 + (pilas.length - 1) * 29 + 70;
  const hueco = BOTON.y0 * H - 46 - arriba;
  let tam = 34, lineas = [];
  for (; tam >= 20; tam -= 2){
    g.font = sans(400, tam);
    lineas = partir(g, p.resumen || p.pie, ANCHO);
    if (lineas.length * Math.round(tam * 1.42) <= hueco) break;
  }
  const paso = Math.round(tam * 1.42);
  const caben = Math.max(Math.floor(hueco / paso), 1);
  if (lineas.length > caben){
    lineas = lineas.slice(0, caben);
    lineas[caben - 1] = lineas[caben - 1].replace(/[,;.]?$/, "…");
  }
  // centrado en su hueco: un texto corto pegado arriba deja un claro
  // enorme sobre el boton y la carta parece a medio hacer
  const sobra = Math.max(hueco - lineas.length * paso, 0) / 2;
  g.fillStyle = blanco(0.82);
  lineas.forEach((l, i) => g.fillText(l, M, arriba + sobra + i * paso + tam * 0.8));

  // --- el botón ---
  const etiqueta = etiquetaDe(p.enlace);
  if (etiqueta){
    const bx = BOTON.x0 * W, by = BOTON.y0 * H;
    const bw = (BOTON.x1 - BOTON.x0) * W, bh = (BOTON.y1 - BOTON.y0) * H;
    caja(g, bx, by, bw, bh, tono, null);
    g.fillStyle = fondo; g.font = sans(600, 32);
    const an = g.measureText(etiqueta).width;
    g.fillText(etiqueta, bx + (bw - an) / 2, by + bh / 2 + 11);
  } else {
    g.fillStyle = blanco(0.3); g.font = mono(400, 22);
    g.fillText("Sin enlace público", M, BOTON.y0 * H + 54);
  }

  g.restore();
  return c;
}
