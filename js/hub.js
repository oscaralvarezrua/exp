import * as THREE from "three";
import { proyectos, paises, cifras } from "./datos.js";
import { cartel, cartelCaptura, reverso, BOTON } from "./carteles.js";

/* ============================================================
   Medidas y tiempos tomados del analisis de exp.fiddle.digital.
   Las constantes con comentario "(ref)" son valores literales
   leidos de su bundle; el resto son derivadas o adaptadas.
   ============================================================ */

const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const tactil = matchMedia("(pointer: coarse)").matches;

/* --- tarjeta --------------------------------------------- */
const ANCHO = 4.67, ALTO = 7;        // (ref) exactamente 2:3
const HUECO = 0.95;                  // (ref) separacion horizontal
const PASO  = ANCHO + HUECO;
const RADIO_ESQ = 0.24;              // (ref) 20px de radio -> unidades
const EXP_ESQ   = 2.7;               // (ref) squircle, no circulo
const SEG_X = 12, SEG_Y = 8;         // (ref) subdivision de la malla
const ONDA = { prof: 0.2662, vel: 0.16, esc: 0.86 };   // (ref) ondulacion en reposo

/* --- camara ----------------------------------------------- */
const FOV = 12;                      // (ref) teleobjetivo
const Z_CAPA = -11.0916;             // (ref) la capa de tarjetas
const Z_ENFASIS = 2.662;             // (ref) la central se adelanta
const ESC_FOCO = 1.08;               // (ref) y crece un 8 %
const VISIBLES = 4.6, VISIBLES_MOV = 1.9;

/* --- rejilla ---------------------------------------------- */
const REJ_ANCHO = 0.98, REJ_ALTO = 0.82;   // (ref) fraccion del encuadre

/* --- tiempos (ref: escala geometrica .15 .3 .6 1.2 2.4) ---- */
const T_VISTA = 1.2, T_POSADO = 0.9, T_INTRO = 3.6;
const T_GIRO = 0.62;                 // lo que tarda la carta en darse la vuelta

/* --- inercia: dos perfiles completos (ref) ----------------- */
const perfil = tactil
  ? { friction: 11, velMax: 256, inercia: 2.5, reposo: 0.02, rueda: 0.9 }
  : { friction: 6,  velMax: 18,  inercia: 1.0, reposo: 0.02, rueda: 1.0 };

/* --- modelo de velocidad (ref) ----------------------------- */
const VEL = { referencia: 18, zonaMuerta: 0.45, exponente: 3,
              ataque: 8, suelta: 6, posado: 16 };
const UMBRAL_PX = 6, SUAVIZADO = 12;   // (ref) dragThresholdPx, pointerSmoothing

/* --- curvas (ref: vocabulario corto, todas frenan en seco) -- */
const easeOutQuint   = (t) => 1 - Math.pow(1 - t, 5);
const easeInOutQuart = (t) => t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

/* ==========================================================
   1. Fondo
   La receta real de la referencia: un gris lila plano y un solo
   ovalo azul al 50 %, pegado abajo. Nada mas.
   ========================================================== */
const renFondo = new THREE.WebGLRenderer({ canvas: document.getElementById("fondo"), antialias: false });
renFondo.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const escFondo = new THREE.Scene();
const camFondo = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const uFondo = { uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };

escFondo.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: uFondo,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }`,
  fragmentShader: `
    precision highp float;
    varying vec2 vUv; uniform float uT; uniform vec2 uRes;

    // (ref) colorTop = colorBottom = #c6c1d0, colorOval = #394dfe
    const vec3 PAPEL = vec3(0.776, 0.757, 0.816);
    const vec3 AZUL  = vec3(0.224, 0.302, 0.996);

    void main(){
      // (ref) centro (.5,.02), radios (.98,.17), caida 1.85, opacidad .5
      vec2 d = (vUv - vec2(0.5, 0.02)) / vec2(0.98, 0.17);
      float r = length(d);
      // el radio respira, como su "living blur" (speed .18, strength .14)
      r /= 1.0 + sin(uT * 0.18 * 6.2831) * 0.14 * 0.25;
      float a = pow(max(1.0 - r, 0.0), 1.85) * 0.5;

      gl_FragColor = vec4(mix(PAPEL, AZUL, a), 1.0);
    }`,
})));

/* ==========================================================
   2. Las tarjetas
   ========================================================== */
const lienzo = document.getElementById("escena");
const ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
ren.setPixelRatio(Math.min(devicePixelRatio, 2));

const esc = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 1000);

const capa = new THREE.Group();
capa.position.z = Z_CAPA;
esc.add(capa);


/* uniformes compartidos por todas las tarjetas */
const uTarjeta = {
  uT:     { value: 0 },
  uVel:   { value: 0 },
  uProf:  { value: quieto ? 0 : ONDA.prof },
  uTam:   { value: new THREE.Vector2(ANCHO, ALTO) },
  uRadio: { value: RADIO_ESQ },
  uExp:   { value: EXP_ESQ },
};

/* La esquina squircle y la ondulacion se inyectan en el material
   basico con onBeforeCompile, igual que ellos inyectan su glitch. */
function parchear(mat, propios){
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uTarjeta, propios);

    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
        uniform float uT; uniform float uVel; uniform float uProf;
        uniform float uRigido;`)
      .replace("#include <begin_vertex>", `
        vec3 transformed = vec3( position );
        // (ref) idle: depth .2662, speed .16, spatialScale .86
        float onda = sin(position.x * ${ONDA.esc} * 1.9 + uT * 1.005)
                   * cos(position.y * ${ONDA.esc} * 1.1 - uT * 0.72);
        // uRigido a 1 deja la carta plana: al voltearse no se dobla
        float flexible = 1.0 - uRigido;
        transformed.z += onda * uProf * flexible;
        // (ref) buildExponent 3: la deformacion por velocidad crece al cubo
        transformed.z -= uVel * position.x * position.x * 0.055 * flexible;`);

    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform vec2 uTam; uniform float uRadio; uniform float uExp;
        // superelipse redondeada: |x|^n + |y|^n = r, con n = 2.7
        float squircle(vec2 p, vec2 b, float r, float n){
          vec2 q = abs(p) - b + r;
          vec2 m = max(q, vec2(0.0));
          return pow(pow(m.x, n) + pow(m.y, n), 1.0 / n) + min(max(q.x, q.y), 0.0) - r;
        }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec2 sp = (vMapUv - 0.5) * uTam;
        float sd = squircle(sp, uTam * 0.5, uRadio, uExp);
        float aa = max(fwidth(sd), 0.0015);
        diffuseColor.a *= 1.0 - smoothstep(-aa, aa, sd);`);
  };
  mat.customProgramCacheKey = () => "tarjeta-squircle";
  return mat;
}

/* Los carteles se dibujan sobre un canvas, y un canvas usa la
   tipografia que este cargada EN ESE INSTANTE. Si el modulo gana la
   carrera a la fuente, salen en Arial y no se parecen al resto de la
   pagina, asi que se guardan para rehacerlos cuando la fuente llegue. */
const porRehacer = [];

/* La tarjeta es 2:3 exacto y una captura no tiene por que serlo.
   Estirarla se nota —el texto sale condensado—, asi que se recorta por
   el centro sobre un canvas. Recortar en canvas y no con repeat/offset
   de la textura es a proposito: el shader de la esquina redondeada lee
   vMapUv contando con que va de 0 a 1, y tocar el UV se la carga. */
const RAZON = ANCHO / ALTO;

/* Una captura puede traer de mas: el fondo del juego, una columna que
   no interesa. El recorte va en datos.js, en pixeles de la imagen
   original: [x, y, ancho, alto]. */
function trozo(img, [sx, sy, sw, sh]){
  const c = document.createElement("canvas");
  c.width = sw; c.height = sh;
  c.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  return c;
}

/* A partir de aqui lo mismo vale un <img> que un <canvas> ya recortado. */
const anchoDe = (x) => x.naturalWidth || x.width;
const altoDe = (x) => x.naturalHeight || x.height;

function recortada(img){
  const c = document.createElement("canvas");
  c.width = 1024; c.height = Math.round(1024 / RAZON);
  const g = c.getContext("2d");
  const iw = anchoDe(img), ih = altoDe(img);
  let sw = iw, sh = ih;
  if (iw / ih > RAZON) sw = sh * RAZON; else sh = sw / RAZON;
  g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, c.width, c.height);
  return c;
}

const tarjetas = proyectos.map((p) => {
  let tex;
  if (p.imagen) {
    // un lienzo del color del proyecto mientras llega la captura,
    // para que la tarjeta no parpadee en transparente
    const espera = document.createElement("canvas");
    espera.width = 8; espera.height = 12;
    const ge = espera.getContext("2d");
    ge.fillStyle = p.cartel.fondo; ge.fillRect(0, 0, 8, 12);
    tex = new THREE.CanvasTexture(espera);
    const img = new Image();
    img.onload = () => {
      // si la captura ya viene casi en 2:3 se usa entera a sangre; si
      // viene apaisada, recortarla parte la pagina por la mitad, asi
      // que se enmarca con la cabecera del proyecto encima
      const fuente = p.recorte ? trozo(img, p.recorte) : img;
      const razon = anchoDe(fuente) / altoDe(fuente);
      tex.image = Math.abs(razon - RAZON) < 0.06 ? recortada(fuente) : cartelCaptura(p, fuente);
      tex.needsUpdate = true;
    };
    img.src = p.imagen;
  } else {
    tex = new THREE.CanvasTexture(cartel(p));
    porRehacer.push([p, tex]);
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  // la ondulacion es comun a todas, pero la rigidez es de cada carta:
  // solo deja de doblarse la que se esta volteando
  const propios = { uRigido: { value: 0 } };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(ANCHO, ALTO, SEG_X, SEG_Y),
    // DoubleSide porque la carta se voltea y hay que ver la cara de atras
    parchear(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false,
                                          transparent: true, side: THREE.DoubleSide }),
             propios)
  );
  // el dorso se dibuja la primera vez que se voltea, no al arrancar:
  // asi la tipografia ya esta cargada y no hay siete lienzos de mas
  m.userData = { p, frente: tex, dorso: null, giro: 0, obj: 0, propios };
  capa.add(m);
  return m;
});

if (document.fonts) document.fonts.ready.then(() => {
  for (const [p, tex] of porRehacer){
    tex.image = cartel(p);
    tex.needsUpdate = true;
  }
});

/* ----------------------------------------------------------
   La rejilla va colocada a mano, carta por carta, con variante
   de movil: es una composicion decidida, no un grid automatico.
   [columna, fila] sobre un campo de 5x4 (3x6 en movil).
   ---------------------------------------------------------- */
// [columnas, filas, escala]. La escala sale de su cardWidth .135 del
// ancho de pantalla, que sobre este encuadre es 0.746 de la tarjeta.
const CAMPO = { esc: [5, 3, 0.746], mov: [2, 4, 0.50] };
const celdas = [
  { esc: [0, 1], mov: [0, 1] },   // Comida a casa
  { esc: [2, 0], mov: [1, 0] },   // Balance
  { esc: [1, 2], mov: [0, 2] },   // Mentor
  { esc: [3, 1], mov: [1, 3] },   // Sabelotodo
  { esc: [4, 0], mov: [1, 1] },   // SegundaTec
  { esc: [2, 2], mov: [0, 3] },   // Apropark
  { esc: [4, 2], mov: [1, 2] },   // Pokédex
];
let rejEscala = 0.746;
let rejilla = [];   // posiciones en mundo, recalculadas al medir

/* ==========================================================
   3. Estado
   ========================================================== */
let vista = "carrusel";
let mezcla = 0, mezclaOrigen = 0, mezclaDestino = 0, mezclaT = 1;
let foco = 0, focoSuave = 0;
let vel = 0;                       // tarjetas por segundo
let velSuave = 0;                  // modelo de velocidad, 0..1
let desplazar = 0;
let posadoDe = 0, posadoA = 0, posadoT = 1;   // tween de posado
let intro = quieto ? 1 : 0;

const elFicha  = document.getElementById("ficha");
const elTitulo = document.getElementById("fTitulo");
const elPie    = document.getElementById("fPie");
const elAnio   = document.getElementById("fAnio");
const elPila   = document.getElementById("fPila");
const elEnlace = document.getElementById("fEnlace");
const elBarra  = document.querySelector("#barra i");

function indice(){ return ((Math.round(foco) % proyectos.length) + proyectos.length) % proyectos.length; }

function pintarFicha(){
  const p = proyectos[indice()];
  elTitulo.textContent = p.titulo;
  elPie.textContent = p.pie;
  elAnio.textContent = p.anio;
  elPila.textContent = p.pila;
  if (p.enlace){ elEnlace.href = p.enlace; elEnlace.style.display = ""; }
  else { elEnlace.style.display = "none"; }
  elBarra.style.width = (100 / proyectos.length) + "%";
  elBarra.style.left = (indice() * 100 / proyectos.length) + "%";
}
pintarFicha();

/* ==========================================================
   4. Rotulos
   ========================================================== */
const capaRot = document.getElementById("rotulos");
const rotulos = proyectos.map((p) => {
  const d = document.createElement("div");
  d.className = "r mono";
  d.textContent = p.clave;
  capaRot.appendChild(d);
  return d;
});

/* ==========================================================
   5. Interaccion: motor de inercia propio
   ========================================================== */
let pulsado = false, xPrev = 0, movido = 0, velPx = 0;
let pxPorTarjeta = 300;            // se recalcula al medir: arrastre 1:1

/* En un movil puede haber dos dedos a la vez. Solo mandamos el primero:
   si no, xPrev salta de un dedo al otro y el carrusel pega tirones. */
let dedo = null;

lienzo.addEventListener("pointerdown", (e) => {
  if (dedo !== null) return;
  dedo = e.pointerId;
  pulsado = true; movido = 0; xPrev = e.clientX; velPx = 0;
  vel = 0; posadoT = 1;
  lienzo.classList.add("arrastrando");
  lienzo.setPointerCapture(e.pointerId);
});

lienzo.addEventListener("pointermove", (e) => {
  if (pulsado && e.pointerId === dedo){
    const d = e.clientX - xPrev;
    xPrev = e.clientX;
    movido += Math.abs(d);
    if (movido > UMBRAL_PX) caraArriba();   // al deslizar se cierra la descripcion
    if (vista === "carrusel") foco -= d / pxPorTarjeta;
    velPx += (d - velPx) * 0.35;          // (ref) pointerSmoothing 12
  }
  // (ref) cardParallax: en rejilla las tarjetas siguen al puntero
  const raiz = document.documentElement;
  paraX = (e.clientX / raiz.clientWidth - 0.5) * 2;
  paraY = (e.clientY / raiz.clientHeight - 0.5) * 2;
});

let paraX = 0, paraY = 0, paraXs = 0, paraYs = 0;

function soltar(e){
  if (e && e.pointerId !== dedo) return;
  dedo = null;
  if (!pulsado) return;
  pulsado = false;
  lienzo.classList.remove("arrastrando");
  if (vista !== "carrusel") return;
  // velocidad de suelta, con su techo por perfil
  vel = limitar(-velPx / pxPorTarjeta * 60 * perfil.inercia, -perfil.velMax, perfil.velMax);
  if (movido < UMBRAL_PX) vel = 0;
  if (Math.abs(vel) < perfil.reposo) posar();
}
lienzo.addEventListener("pointerup", soltar);
lienzo.addEventListener("pointercancel", soltar);

function posar(){
  posadoDe = foco; posadoA = Math.round(foco); posadoT = 0;
  pintarFicha(); sonido(180);
}

addEventListener("wheel", (e) => {
  if (vista === "carrusel"){
    caraArriba();
    vel = 0;
    foco += Math.sign(e.deltaY) * perfil.rueda;
    posar();
  } else {
    desplazar = limitar(desplazar + e.deltaY * 0.0022, -1.2, 3.4);
  }
}, { passive: true });

addEventListener("keydown", (e) => {
  if (e.key === "Escape" && caraArriba()) return;
  if (vista !== "carrusel") return;
  if (e.key === "ArrowRight"){ foco += 1; posar(); }
  if (e.key === "ArrowLeft"){  foco -= 1; posar(); }
});

/* ==========================================================
   5 bis. El volteo de la carta

   Una sola malla con las dos caras. La textura se cambia al pasar de
   los 90 grados, que es cuando la carta esta de canto y no se ve nada:
   dos mallas pegadas espalda con espalda se atravesarian, porque la
   ondulacion del shader deforma cada una por su lado.
   ========================================================== */
function voltear(m){
  if (!m.userData.dorso){
    const t = new THREE.CanvasTexture(reverso(m.userData.p));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    m.userData.dorso = t;
  }
  m.userData.obj = 1;
  sonido(360);
}

/* deja todas las cartas con la caratula puesta. Devuelve si habia
   alguna del reves, para que Escape no se coma otras teclas. */
function caraArriba(){
  let alguna = false;
  for (const m of tarjetas) if (m.userData.obj){ m.userData.obj = 0; alguna = true; }
  if (alguna) sonido(200);
  return alguna;
}

/* El boton va dibujado DENTRO de la carta, asi que el acierto se mira
   sobre las UV del punto tocado. El dorso se dibuja en espejo (ver
   carteles.js), de ahi el 1 - x. */
function enBoton(uv){
  if (!uv) return false;
  const x = 1 - uv.x, y = 1 - uv.y;
  return x >= BOTON.x0 && x <= BOTON.x1 && y >= BOTON.y0 && y <= BOTON.y1;
}

const rayo = new THREE.Raycaster(), puntero = new THREE.Vector2();
lienzo.addEventListener("click", (e) => {
  if (movido > UMBRAL_PX) return;
  const raiz = document.documentElement;
  puntero.x = (e.clientX / raiz.clientWidth) * 2 - 1;
  puntero.y = -(e.clientY / raiz.clientHeight) * 2 + 1;
  rayo.setFromCamera(puntero, cam);
  const t = rayo.intersectObjects(tarjetas)[0];
  if (!t){ caraArriba(); return; }        // pulsar fuera tambien cierra
  const m = t.object;
  const i = tarjetas.indexOf(m);
  const p = proyectos[i];

  // carta del reves: o se pulsa el boton, o se da la vuelta otra vez
  if (m.userData.obj === 1){
    if (m.userData.giro > 0.9 && enBoton(t.uv) && p.enlace){
      window.open(p.enlace, "_blank", "noopener");
    } else {
      m.userData.obj = 0; sonido(200);
    }
    return;
  }

  caraArriba();                            // solo una del reves a la vez
  if (vista === "rejilla" || i === indice()) voltear(m);
  else {
    const n = proyectos.length;
    foco += ((i - indice() + n / 2) % n + n) % n - n / 2;
    vel = 0; posar(); sonido(240);
  }
});

/* conmutador de vista: 1.2s easeOutQuint en los dos sentidos (ref) */
const bCar = document.getElementById("vCarrusel"), bRej = document.getElementById("vRejilla");
function cambiar(v){
  if (v === vista) return;
  caraArriba();
  vista = v;
  mezclaOrigen = mezcla; mezclaDestino = v === "rejilla" ? 1 : 0; mezclaT = 0;
  bCar.setAttribute("aria-pressed", String(v === "carrusel"));
  bRej.setAttribute("aria-pressed", String(v === "rejilla"));
  elFicha.style.opacity = v === "carrusel" ? "1" : "0";
  elFicha.style.visibility = v === "carrusel" ? "visible" : "hidden";
  document.getElementById("barra").style.opacity = v === "carrusel" ? "1" : "0";
  capaRot.classList.toggle("vertical", v === "rejilla");   // (ref) rotationDegrees 90
  sonido(300);
}
bCar.onclick = () => cambiar("carrusel");
bRej.onclick = () => cambiar("rejilla");

/* ==========================================================
   6. Sonido sintetizado
   ========================================================== */
let audio = null, sonando = false;
const bSfx = document.getElementById("sfx");
bSfx.onclick = () => {
  sonando = !sonando;
  bSfx.setAttribute("aria-pressed", String(sonando));
  if (sonando && !audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  if (sonando) sonido(420);
};
function sonido(hz){
  if (!sonando || !audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = "square"; o.frequency.value = hz;
  g.gain.setValueAtTime(0.0001, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.03, audio.currentTime + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.07);
  o.connect(g); g.connect(audio.destination);
  o.start(); o.stop(audio.currentTime + 0.08);
}

/* ==========================================================
   7. Cromo vivo
   ========================================================== */
document.getElementById("cifras").innerHTML =
  cifras.map(([n, t]) => `<span><b>${n}</b> ${t}</span>`).join("");

const elReloj = document.getElementById("reloj");
setInterval(() => {
  elReloj.textContent = new Date().toLocaleTimeString("es-ES", { hour12: false });
}, 1000);

const elTele = document.getElementById("teletipo");
let tp = 0;
setInterval(() => {
  tp = (tp + 1) % paises.length;
  elTele.textContent = Array.from({ length: 6 }, (_, k) => paises[(tp + k) % paises.length]).join(" ");
}, 1200);

/* ==========================================================
   8. Encuadre
   ========================================================== */
let anchoVisible = 1, altoVisible = 1, ancho = 1, alto = 1;

function medir(){
  const raiz = document.documentElement;
  ancho = raiz.clientWidth; alto = raiz.clientHeight;
  if (!ancho || !alto) return;

  ren.setSize(ancho, alto, false);
  renFondo.setSize(ancho, alto, false);
  uFondo.uRes.value.set(ancho, alto);

  const aspecto = ancho / alto;
  cam.aspect = aspecto;

  // la distancia sale de cuantas tarjetas queremos ver de ancho;
  // con fov 12 eso da z ~66, que es justo su valor (ref 66.5493)
  const visibles = aspecto < 1 ? VISIBLES_MOV : VISIBLES;
  anchoVisible = PASO * visibles;
  altoVisible = anchoVisible / aspecto;
  const dist = altoVisible / (2 * Math.tan(THREE.MathUtils.degToRad(FOV) / 2));
  cam.position.set(0, 0, dist + Z_CAPA);
  cam.updateProjectionMatrix();

  pxPorTarjeta = (PASO / anchoVisible) * ancho;

  // posiciones de la rejilla, derivadas del encuadre (ref fit .98 x .82)
  const movil = aspecto < 1;
  const [cols, filas, escRej] = movil ? CAMPO.mov : CAMPO.esc;
  rejEscala = escRej;
  const pasoX = (REJ_ANCHO * anchoVisible) / cols;
  const pasoY = (REJ_ALTO * altoVisible) / filas;
  rejilla = celdas.map((c) => {
    const [cx, cy] = movil ? c.mov : c.esc;
    return [
      (cx - (cols - 1) / 2) * pasoX,
      ((filas - 1) / 2 - cy) * pasoY,
    ];
  });
}
new ResizeObserver(medir).observe(document.documentElement);
medir();

/* ==========================================================
   9. Bucle
   ========================================================== */
const v3 = new THREE.Vector3();
let t0 = 0;

function cuadro(ms){
  requestAnimationFrame(cuadro);
  const t = ms / 1000;
  const dt = Math.min(t - t0, 0.1); t0 = t;

  uFondo.uT.value = quieto ? 0 : t;
  uTarjeta.uT.value = quieto ? 0 : t;

  /* --- entrada: 3,6 s con easeInOutQuart (ref) --- */
  if (intro < 1){
    intro = Math.min(intro + dt / T_INTRO, 1);
    if (intro >= 1) pintarFicha();
  }
  const pIntro = easeInOutQuart(intro);

  /* --- inercia --- */
  if (!pulsado && vista === "carrusel"){
    if (Math.abs(vel) > perfil.reposo){
      foco += vel * dt;
      vel *= Math.exp(-perfil.friction * dt);     // (ref) friction 6 / 11
      if (Math.abs(vel) <= perfil.reposo) posar();
    }
  }
  if (posadoT < 1){
    posadoT = Math.min(posadoT + dt / T_POSADO, 1);
    foco = posadoDe + (posadoA - posadoDe) * easeOutQuint(posadoT);
  }

  /* --- cambio de vista: 1.2 s easeOutQuint (ref) --- */
  if (mezclaT < 1){
    mezclaT = Math.min(mezclaT + dt / T_VISTA, 1);
    mezcla = mezclaOrigen + (mezclaDestino - mezclaOrigen) * easeOutQuint(mezclaT);
  }

  focoSuave += (foco - focoSuave) * Math.min(dt * VEL.posado, 1);

  /* --- modelo de velocidad (ref: zona muerta .45, exponente 3) --- */
  const cruda = Math.min(Math.abs(vel) / VEL.referencia, 1);
  const neta = Math.max(cruda - VEL.zonaMuerta / VEL.referencia, 0);
  const objVel = Math.pow(neta, VEL.exponente);
  const tasa = objVel > velSuave ? VEL.ataque : VEL.suelta;
  velSuave += (objVel - velSuave) * Math.min(dt * tasa, 1);
  uTarjeta.uVel.value = quieto ? 0 : velSuave;

  paraXs += (paraX - paraXs) * Math.min(dt * 4.8, 1);   // (ref) followLerp .08
  paraYs += (paraY - paraYs) * Math.min(dt * 4.8, 1);

  const n = proyectos.length;

  tarjetas.forEach((m, i) => {
    // --- carrusel: fila RECTA. No hay arco; la curva aparente es el
    //     teleobjetivo mas el adelanto en Z de la central (ref).
    const d = ((i - focoSuave + n / 2) % n + n) % n - n / 2;
    const cerca = Math.max(1 - Math.abs(d), 0);
    const cx = d * PASO - (1 - pIntro) * 12 * PASO;       // (ref) 12 anchos de entrada
    const cz = Z_ENFASIS * cerca;
    const ce = 1 + (ESC_FOCO - 1) * cerca;

    // --- rejilla
    const [gx, gy] = rejilla[i] || [0, 0];
    const influencia = Math.min(Math.hypot(gx, gy) / (anchoVisible * 0.5) + 0.1, 1);
    const px = paraXs * influencia * anchoVisible * 0.02;   // (ref) strength 2
    const py = -paraYs * influencia * altoVisible * 0.02;

    m.position.x = cx * (1 - mezcla) + (gx + px) * mezcla;
    m.position.y = 0  * (1 - mezcla) + (gy + py + desplazar * altoVisible * 0.3) * mezcla;
    m.position.z = cz * (1 - mezcla);
    m.scale.setScalar((ce * (1 - mezcla) + rejEscala * mezcla) * (0.5 + 0.5 * pIntro));

    // --- volteo
    const ud = m.userData;
    if (ud.giro !== ud.obj){
      if (quieto) ud.giro = ud.obj;
      else {
        const paso = dt / T_GIRO;
        ud.giro = ud.obj > ud.giro ? Math.min(ud.giro + paso, 1)
                                   : Math.max(ud.giro - paso, 0);
      }
    }
    // Se endereza en el primer cuarto del giro y vuelve a ondular al
    // cerrarse. De golpe se notaria el salto de ondulada a plana.
    const rig = Math.min(ud.giro * 4, 1);
    ud.propios.uRigido.value = rig * rig * (3 - 2 * rig);

    if (ud.giro > 0){
      const gg = easeInOutQuart(ud.giro);
      m.rotation.y = gg * Math.PI;
      const cara = ud.giro > 0.5 ? ud.dorso : ud.frente;
      if (cara && m.material.map !== cara) m.material.map = cara;
      // se adelanta mientras gira: de canto barre mas ancho que la
      // propia carta y se metia dentro de las vecinas
      m.position.z += Math.sin(gg * Math.PI) * 1.8;
    } else if (m.rotation.y !== 0){
      m.rotation.y = 0;
      if (m.material.map !== ud.frente) m.material.map = ud.frente;
    }

    // (ref) appearance: retraso 300 ms, escalonado 150 ms
    const aparece = limitar((intro * T_INTRO - 0.3 - i * 0.15) / 0.6, 0, 1);
    m.material.opacity = quieto ? 1 : aparece;
    m.visible = m.material.opacity > 0.01;

    // rotulo. (ref) titulos a los 2100 ms, escalonados 75 ms.
    // En carrusel va encima; en rejilla, al costado y girado 90 grados.
    const enRej = mezcla > 0.5;
    // sin contar la rotacion del volteo: si no, al dar la vuelta a una
    // carta de la rejilla su rotulo se iria al costado contrario
    if (enRej) v3.set(-(ANCHO / 2) - 0.6, 0, 0);
    else       v3.set(0, ALTO / 2 + 0.35, 0);
    v3.multiply(m.scale).add(m.position).add(capa.position).project(cam);
    const r = rotulos[i];
    r.style.left = ((v3.x * 0.5 + 0.5) * ancho) + "px";
    r.style.top  = ((-v3.y * 0.5 + 0.5) * alto) + "px";
    const rot = quieto ? 1 : limitar((intro * T_INTRO - 2.1 - i * 0.075) / 0.15, 0, 1);
    r.style.opacity = (v3.z < 1 && (enRej || Math.abs(d) < 2.6)) ? String(rot) : "0";
  });

  renFondo.render(escFondo, camFondo);
  ren.render(esc, cam);
}
requestAnimationFrame(cuadro);

/* Solo para capturas automaticas. */
{
  const q = new URLSearchParams(location.search);
  if (q.has("ya")) intro = 1;
  if (q.get("vista") === "rejilla"){ cambiar("rejilla"); mezcla = 1; mezclaT = 1; }
  if (q.has("foco")) { foco = focoSuave = +q.get("foco"); pintarFicha(); }
}
