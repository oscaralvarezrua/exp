/* ============================================================
   Hablamos.

   Un mailto a secas es una trampa: en el movil abre el correo, pero
   en un PC sin cliente configurado no hace absolutamente nada y el
   boton parece roto. Copiar al portapapeles tampoco salva la
   situacion, porque el navegador puede denegar el permiso y entonces
   nos quedamos otra vez sin avisar de nada.

   Asi que el enlace abre un panel pequeno con la direccion a la
   vista. Pase lo que pase se ve el correo y se puede seleccionar a
   mano. Dentro hay tres salidas, por orden de a cuanta gente le
   sirven: copiar, abrir Gmail en el navegador (que es lo unico que
   funciona seguro en un PC sin cliente), y el mailto de siempre
   para quien si tenga uno configurado.
   ============================================================ */

const CORREO = "oscaralvarez4c@gmail.com";

/* La ventana de redaccion de Gmail. No necesita programa de correo:
   es una pagina web. Si no hay sesion abierta, Gmail pide entrar y
   luego sigue a la redaccion. */
const GMAIL = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(CORREO);

const enlaces = [...document.querySelectorAll('a[href^="mailto:"]')];
if (enlaces.length){

  /* ---- el panel, construido aqui para no repetirlo en los dos html ---- */
  const panel = document.createElement("div");
  panel.id = "contacto";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Escribirme");
  panel.innerHTML = `
    <button class="cerrar" type="button" aria-label="Cerrar">&times;</button>
    <div class="et">Escríbeme</div>
    <input class="dir" readonly value="${CORREO}" aria-label="Mi correo">
    <div class="acc">
      <button class="copiar" type="button">Copiar</button>
      <a class="abrir" href="${GMAIL}" target="_blank" rel="noopener">Gmail</a>
    </div>
    <a class="otro" href="mailto:${CORREO}">o ábrelo en tu programa de correo</a>
    <div class="nota" aria-live="polite"></div>`;
  document.body.appendChild(panel);

  const campo = panel.querySelector(".dir");
  const btnCopiar = panel.querySelector(".copiar");
  const nota = panel.querySelector(".nota");
  let quienAbrio = null;
  let aviso = null;

  /* ---- abrir y cerrar ---- */
  function abrir(desde){
    quienAbrio = desde;
    panel.dataset.abierto = "1";
    decir("");
    btnCopiar.focus();
  }

  function cerrar(){
    if (!panel.dataset.abierto) return;
    delete panel.dataset.abierto;
    btnCopiar.textContent = "Copiar";
    decir("");
    if (quienAbrio) quienAbrio.focus();
    quienAbrio = null;
  }

  function decir(texto){
    clearTimeout(aviso);
    nota.textContent = texto;
    if (texto) aviso = setTimeout(() => { nota.textContent = ""; }, 3200);
  }

  enlaces.forEach((a) => {
    a.setAttribute("aria-haspopup", "dialog");
    a.addEventListener("click", (e) => {
      e.preventDefault();          // el mailto de verdad esta dentro del panel
      panel.dataset.abierto ? cerrar() : abrir(a);
    });
  });

  panel.querySelector(".cerrar").addEventListener("click", cerrar);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") cerrar();
  });

  document.addEventListener("pointerdown", (e) => {
    if (!panel.dataset.abierto) return;
    if (panel.contains(e.target)) return;
    if (enlaces.some((a) => a.contains(e.target))) return;
    cerrar();
  });

  /* ---- copiar ----
     Dos intentos, el moderno y el viejo. Si los dos fallan no pasa
     nada grave: seleccionamos el texto y que lo copie el con su
     atajo de siempre. */
  async function copiar(texto){
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch { /* seguimos abajo */ }

    try {
      campo.select();
      campo.setSelectionRange(0, texto.length);
      return document.execCommand("copy");
    } catch {
      return false;
    }
  }

  btnCopiar.addEventListener("click", async () => {
    if (await copiar(CORREO)){
      btnCopiar.textContent = "Copiado";
      decir("Ya lo tienes en el portapapeles.");
      setTimeout(() => { btnCopiar.textContent = "Copiar"; }, 2400);
    } else {
      campo.focus();
      campo.select();
      decir("Tu navegador no deja copiar: está seleccionado, usa Ctrl+C.");
    }
  });

  /* un clic en la direccion la selecciona entera, que es lo que
     espera cualquiera que vaya a copiarla a mano */
  campo.addEventListener("focus", () => campo.select());
  campo.addEventListener("click", () => campo.select());
}
