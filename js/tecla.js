/* ============================================================
   La tecla.

   Una tecla de teclado en cristal, y dentro un escritorio a
   escala con sus pantallas encendidas, su flexo y su torre.
   Es el mismo chiste de las cuatro capas: lo que se ve por fuera
   es una tecla, y debajo hay una habitación entera montada.

   Nada de esto es una imagen: son cuerpos de verdad, así que la
   tecla se puede girar y la luz del flexo ilumina lo de dentro.
   ============================================================ */
import * as THREE from "three";

const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

const lienzo = document.getElementById("tecla");
const ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
ren.setPixelRatio(Math.min(devicePixelRatio, 2));
ren.toneMapping = THREE.ACESFilmicToneMapping;
ren.toneMappingExposure = 1.15;

const esc = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

/* Un entorno minimo hecho con los colores de la propia pagina. Sin el,
   un material de transmision no tiene nada que reflejar y se ve plano.
   (ref) envMapIntensity 2.25 en el cristal, poco en todo lo demas. */
esc.environment = (() => {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  const d = g.createLinearGradient(0, 0, 0, 128);
  // El cenit va APAGADO a proposito: es lo que refleja la cara de
  // arriba, y con el claro la tecla se veia como una tapa de leche.
  // El brillo se baja al horizonte, que es lo que recogen los cantos.
  d.addColorStop(0.00, "#8e88a8");
  d.addColorStop(0.34, "#b3adc6");
  d.addColorStop(0.52, "#f6f3fa");
  d.addColorStop(0.68, "#c6c1d0");
  d.addColorStop(1.00, "#394dfe");
  g.fillStyle = d; g.fillRect(0, 0, 256, 128);
  // dos focos, tambien a la altura del horizonte
  g.globalAlpha = 0.95; g.fillStyle = "#ffffff";
  g.beginPath(); g.ellipse(70, 60, 40, 11, 0, 0, 6.3); g.fill();
  g.beginPath(); g.ellipse(196, 66, 20, 7, 0, 0, 6.3); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(ren);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose(); tex.dispose();
  return env;
})();
esc.environmentIntensity = 0.35;

const todo = new THREE.Group();
esc.add(todo);

/* ---------- la mesa sobre la que apoya ---------- */
const mesa = new THREE.Mesh(
  new THREE.CylinderGeometry(4.2, 4.2, 0.3, 48),
  new THREE.MeshStandardMaterial({ color: 0x15151b, roughness: 0.85, metalness: 0.1 })
);
mesa.position.y = -1.72;
todo.add(mesa);

/* ============================================================
   El interior. Se monta primero para que el cristal lo envuelva.
   ============================================================ */
const dentro = new THREE.Group();
dentro.position.y = -1.45;
todo.add(dentro);

const mate = (color, rug = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rug, metalness: 0.08 });
const caja = (w, h, p, mat, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), mat);
  m.position.set(x, y, z);
  dentro.add(m);
  return m;
};

/* placa base, con su serigrafía */
const placa = document.createElement("canvas");
placa.width = placa.height = 512;
{
  const g = placa.getContext("2d");
  g.fillStyle = "#101016"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#2b6b57"; g.lineWidth = 2;
  for (let i = 0; i < 16; i++){
    g.beginPath();
    g.moveTo(40 + i * 28, 480); g.lineTo(40 + i * 28, 300 + (i % 4) * 36);
    g.lineTo(150 + i * 14, 240 + (i % 3) * 30);
    g.stroke();
  }
  g.fillStyle = "#1f4f41";
  for (let i = 0; i < 24; i++) g.fillRect(60 + (i % 6) * 70, 60 + Math.floor(i / 6) * 48, 22, 10);
}
caja(5.0, 0.22, 5.0, new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(placa), roughness: 0.8 }), 0, 0.11, 0);

/* ---------- escritorio ---------- */
const madera = mate(0xb98b5e, 0.7);
caja(2.9, 0.09, 1.25, madera, -0.1, 1.08, 0.1);
[[-1.45, -0.42], [-1.45, 0.62], [1.25, -0.42], [1.25, 0.62]].forEach(([x, z]) =>
  caja(0.07, 1.0, 0.07, mate(0x4a4a52, 0.5), x, 0.55, z));

/* ---------- pantallas ---------- */
function pantalla(ancho, alto, lineas, acento){
  const c = document.createElement("canvas");
  c.width = 512; c.height = Math.round(512 * alto / ancho);
  const g = c.getContext("2d");
  g.fillStyle = "#0a1016"; g.fillRect(0, 0, c.width, c.height);
  g.font = '500 15px "JetBrains Mono", monospace';
  for (let i = 0; i < lineas; i++){
    const y = 26 + i * 22;
    const ancholinea = 40 + ((i * 97) % 300);
    g.fillStyle = i % 5 === 0 ? acento : "#6fe3c4";
    g.fillRect(22, y - 11, 10, 2);
    g.fillStyle = i % 3 === 0 ? acento : "rgba(150,220,255,.75)";
    g.fillText("·".repeat(2 + (i % 4)), 40, y);
    g.fillStyle = "rgba(130,200,230,.6)";
    g.fillRect(70 + (i % 4) * 8, y - 10, ancholinea, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function monitor(w, h, x, y, z, giro, acento){
  const tex = pantalla(w, h, Math.round(h * 13), acento);
  const marco = caja(w + 0.07, h + 0.07, 0.05, mate(0x25252d, 0.6), x, y, z);
  marco.rotation.y = giro;
  const cara = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
  cara.position.set(x, y, z);
  cara.rotation.y = giro;
  cara.translateZ(0.031);
  dentro.add(cara);
  // el resplandor de la pantalla sobre el escritorio
  const luz = new THREE.PointLight(acento, 2.3, 2.8, 2);
  luz.position.set(x, y - 0.1, z + 0.35);
  dentro.add(luz);
  // pie
  caja(0.26, 0.2, 0.18, mate(0x25252d, 0.6), x, y - h / 2 - 0.08, z);
  return cara;
}

monitor(1.05, 0.62, 0.42, 1.52, -0.28, -0.22, 0x49d6ff);   // la grande, de frente
monitor(0.62, 0.46, -0.62, 1.44, -0.16, 0.38, 0x6fe3c4);   // la pequeña, girada

/* ---------- flexo ---------- */
caja(0.22, 0.04, 0.22, mate(0x33333c, 0.5), 1.18, 1.14, 0.28);
const brazo = caja(0.045, 0.62, 0.045, mate(0x33333c, 0.5), 1.18, 1.44, 0.28);
brazo.rotation.z = 0.16;
const tulipa = new THREE.Mesh(
  new THREE.ConeGeometry(0.2, 0.26, 20, 1, true),
  new THREE.MeshStandardMaterial({ color: 0xf3d9a8, roughness: 0.5, side: THREE.DoubleSide,
                                   emissive: 0xffbb55, emissiveIntensity: 0.55 })
);
tulipa.position.set(1.08, 1.78, 0.28);
tulipa.rotation.x = Math.PI;
dentro.add(tulipa);
const bombilla = new THREE.Mesh(
  new THREE.SphereGeometry(0.075, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xffe2ab })
);
bombilla.position.set(1.08, 1.70, 0.28);
dentro.add(bombilla);
const luzFlexo = new THREE.PointLight(0xffc477, 9.5, 5.0, 2);
luzFlexo.position.set(1.05, 1.64, 0.26);
dentro.add(luzFlexo);

/* ---------- la figura, de espaldas ---------- */
const tela = mate(0x2b2d33, 0.95);
const silla = caja(0.52, 0.06, 0.48, mate(0x1d1d23, 0.8), -0.1, 0.72, 1.18);
caja(0.5, 0.56, 0.06, mate(0x1d1d23, 0.8), -0.1, 1.02, 1.42);
caja(0.07, 0.52, 0.07, mate(0x3a3a44, 0.4), -0.1, 0.45, 1.18);
caja(0.62, 0.05, 0.62, mate(0x1d1d23, 0.8), -0.1, 0.2, 1.18);

const torso = caja(0.44, 0.52, 0.32, tela, -0.1, 1.08, 1.12);
torso.rotation.x = -0.12;
const capucha = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 18), tela);
capucha.position.set(-0.1, 1.42, 1.08);
capucha.scale.set(1, 1.08, 1.12);
dentro.add(capucha);
caja(0.1, 0.3, 0.34, tela, -0.34, 1.08, 0.95);   // brazos hacia el teclado
caja(0.1, 0.3, 0.34, tela,  0.14, 1.08, 0.95);

/* teclado y ratón */
caja(0.66, 0.035, 0.22, mate(0x2e2e36, 0.6), -0.1, 1.14, 0.62);
caja(0.1, 0.04, 0.15, mate(0x2e2e36, 0.6), 0.46, 1.145, 0.6);

/* ---------- torre, con sus pilotos ---------- */
caja(0.42, 0.78, 0.52, mate(0x1b1b21, 0.7), -1.65, 0.5, 0.9);
[0, 1, 2].forEach((i) => {
  const p = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8),
    new THREE.MeshBasicMaterial({ color: i === 1 ? 0x5fe3a1 : 0xff9a3c }));
  p.position.set(-1.44, 0.78 - i * 0.07, 0.9);
  dentro.add(p);
});

/* ---------- cables ---------- */
function cable(a, b, alto, color){
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(...a),
    new THREE.Vector3((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - alto, (a[2] + b[2]) / 2),
    new THREE.Vector3(...b),
  ]);
  dentro.add(new THREE.Mesh(new THREE.TubeGeometry(c, 28, 0.018, 6, false), mate(color, 0.6)));
}
cable([0.42, 1.2, -0.28], [-1.6, 0.6, 0.72], 0.35, 0xc96a3a);
cable([-0.62, 1.2, -0.16], [-1.6, 0.68, 0.78], 0.3, 0xc96a3a);
cable([1.18, 1.1, 0.28], [1.9, 0.25, 0.1], 0.25, 0x8a8a96);
cable([-1.8, 0.2, 1.1], [1.7, 0.2, 1.6], 0.12, 0x6a6a76);

/* ---------- cajas y trastos sueltos ---------- */
caja(0.3, 0.22, 0.3, mate(0x9a7d55, 0.8), 1.75, 0.33, 1.3);
caja(0.42, 0.14, 0.3, mate(0x2a2a32, 0.7), 1.5, 0.29, -1.1);
caja(0.14, 0.06, 0.1, mate(0xff6a3c, 0.5), -1.0, 0.25, 1.9);

/* ============================================================
   El cristal
   ============================================================ */
/* El cristal es una CASCARA APARTE, un 1,4 % mas grande que el nucleo
   (ref: glassShellScale 1.014). No es el mismo cuerpo en transparente:
   son dos superficies, y por eso el canto tiene grosor de verdad. */
/* Mas alta que ancha de lo que parece: la pared es lo que se lee como
   cristal, y la tapa es lo que se lee como plastico. Base fija en
   y = -1.425, que es donde apoya sobre la mesa. */
const ALTURA = 3.1;
const FORMA = new THREE.CylinderGeometry(2.45, 3.15, ALTURA, 4, 1, false);
const BASE_Y = -1.425;
const CENTRO_Y = BASE_Y + ALTURA / 2;

const cristal = new THREE.Mesh(
  FORMA,
  new THREE.MeshPhysicalMaterial({
    // receta de la referencia, adaptada a estas unidades
    color: 0xfbf6f9,                 // (ref) #FBF6F9
    attenuationColor: 0xf1c8eb,      // (ref) #F1C8EB
    attenuationDistance: 8,          // (ref)
    roughness: 0,                    // (ref)
    transmission: 1,                 // (ref)
    ior: 1.5,                        // (ref)
    thickness: 0.85,                 // (ref)
    clearcoat: 0.1,                  // (ref)
    clearcoatRoughness: 0.03,        // (ref)
    specularIntensity: 0.1,          // (ref)
    specularColor: 0xc8c2cf,         // (ref) #C8C2CF
    envMapIntensity: 1.15,           // (ref 2.25; bajado, tapaba el interior)
    anisotropy: 0.1,                 // (ref)
    dispersion: 1.1,                 // su chromaticAberration .038, con lo que trae three
    metalness: 0,
    transparent: true,
    side: THREE.DoubleSide,
  })
);
cristal.rotation.y = Math.PI / 4;
cristal.position.y = CENTRO_Y;
cristal.scale.setScalar(1.014);
todo.add(cristal);

/* la pared interior. La pasada de transmision de three no ve otros
   cuerpos transmisivos, asi que esta no refracta: solo recoge el
   reflejo, que es justo lo que le da filo al canto. */
const pared = new THREE.Mesh(
  FORMA,
  new THREE.MeshPhysicalMaterial({
    color: 0xf6f2f8, roughness: 0, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.03,
    specularIntensity: 0.6, specularColor: 0xc8c2cf,
    envMapIntensity: 0.9,
    transparent: true, opacity: 0.035,
    side: THREE.BackSide, depthWrite: false,
  })
);
pared.rotation.y = Math.PI / 4;
pared.position.y = CENTRO_Y;
todo.add(pared);

/* el canto, para que el cristal tenga filo */
const canto = new THREE.LineSegments(
  new THREE.EdgesGeometry(FORMA),
  new THREE.LineBasicMaterial({ color: 0xe8e3f2, transparent: true, opacity: 0.8 })
);
canto.rotation.y = Math.PI / 4;
canto.position.y = CENTRO_Y;
canto.scale.setScalar(1.014);
todo.add(canto);

/* ---------- el rótulo de la tecla ---------- */
const rotulo = document.createElement("canvas");
rotulo.width = 512; rotulo.height = 512;
{
  const g = rotulo.getContext("2d");
  g.clearRect(0, 0, 512, 512);
  // se lee en escorzo, asi que va mas ancho de letra y con mas halo
  g.font = '700 99px "Inter Tight", sans-serif';   // cabe con margen en la tapa
  g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = "#5fc8ff"; g.shadowBlur = 54;
  g.fillStyle = "#eafaff";
  g.fillText("ENTER", 256, 256);
  g.shadowBlur = 22;
  g.fillText("ENTER", 256, 256);
  g.shadowBlur = 0;
  g.fillText("ENTER", 256, 256);
}
const letras = new THREE.Mesh(
  new THREE.PlaneGeometry(3.35, 3.35),
  new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(rotulo), transparent: true, toneMapped: false })
);
letras.rotation.x = -Math.PI / 2;
letras.position.y = CENTRO_Y + (ALTURA / 2) * 1.014 + 0.02;
todo.add(letras);
const luzRotulo = new THREE.PointLight(0x7fd4ff, 2.6, 5, 2);
luzRotulo.position.set(0, BASE_Y + ALTURA + 0.45, 0);
todo.add(luzRotulo);

/* ---------- luces de la escena ---------- */
/* Dos luces para todo, como ellos: una clave desde ABAJO y DELANTE
   —de ahi que el cristal se encienda por el canto y no por arriba—
   y un ambiente malva. El relleno y el contraluz, desactivados. */
esc.add(new THREE.AmbientLight(0xd8bcdb, 2));                      // (ref) #D8BCDB, 2
const clave = new THREE.DirectionalLight(0xe6dfe4, 2);             // (ref) #E6DFE4, 2
clave.position.set(-3, -20, 40);                                   // (ref) desde abajo y delante
esc.add(clave);

/* ============================================================
   Giro: sigue al ratón, y solo gira solo si nadie lo toca
   ============================================================ */
let objX = 0.0, objY = 0.0, actX = 0, actY = 0, tocado = false;
addEventListener("pointermove", (e) => {
  tocado = true;
  const raiz = document.documentElement;
  objY = (e.clientX / raiz.clientWidth - 0.5) * 0.7;
  objX = (e.clientY / raiz.clientHeight - 0.5) * 0.26;
});

function medir(){
  const r = lienzo.getBoundingClientRect();
  ren.setSize(r.width, r.height, false);
  cam.aspect = r.width / r.height;
  const estrecho = r.width < 720;
  // mas alta que antes para que la cara de arriba —y el rotulo— se lean
  // baja a proposito: desde arriba solo se ve la tapa, y la tapa es la
  // cara que peor lee como cristal
  cam.position.set(0, estrecho ? 4.1 : 3.05, estrecho ? 13.6 : 11.0);
  cam.lookAt(0, -0.05, 0);
  // en pantalla ancha la tecla se va a la derecha y deja sitio al texto
  todo.position.x = r.width > 1050 ? 1.55 : 0;
  todo.scale.setScalar(r.width > 1050 ? 0.72 : 0.64);
  cam.updateProjectionMatrix();
}
new ResizeObserver(medir).observe(lienzo);
medir();

let t0 = 0;
function cuadro(ms){
  requestAnimationFrame(cuadro);
  const t = ms / 1000, dt = Math.min(t - t0, 0.1); t0 = t;

  if (!tocado && !quieto) objY = Math.sin(t * 0.22) * 0.34;
  actY += (objY - actY) * Math.min(dt * 2.6, 1);
  actX += (objX - actX) * Math.min(dt * 2.6, 1);
  todo.rotation.y = actY;
  todo.rotation.x = actX;

  if (!quieto){
    luzFlexo.intensity = 9.5 + Math.sin(t * 7.3) * 0.3;   // el flexo parpadea un poco
    luzRotulo.intensity = 2.6 + Math.sin(t * 1.7) * 0.35;
  }

  ren.render(esc, cam);
}
requestAnimationFrame(cuadro);
