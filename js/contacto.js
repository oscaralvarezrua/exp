/* ============================================================
   Hablamos.

   El enlace sigue siendo un mailto de verdad, que es lo correcto:
   quien tenga cliente de correo lo abrira, y el clic derecho y el
   boton central siguen funcionando. El problema es el resto de la
   gente: sin cliente configurado, un mailto no hace absolutamente
   nada y el boton parece roto.

   Asi que ademas de dejar que el mailto haga lo suyo, copiamos la
   direccion al portapapeles y lo decimos. Siempre pasa algo.
   ============================================================ */

const CORREO = "oscaralvarez4c@gmail.com";

/* Dos intentos: el moderno, y el viejo para contextos no seguros
   (http a secas), donde navigator.clipboard ni siquiera existe. */
async function copiar(texto){
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch { /* seguimos abajo */ }

  try {
    const caja = document.createElement("textarea");
    caja.value = texto;
    caja.setAttribute("readonly", "");
    caja.style.cssText = "position:fixed;top:-9999px;opacity:0";
    document.body.appendChild(caja);
    caja.select();
    const bien = document.execCommand("copy");
    caja.remove();
    return bien;
  } catch {
    return false;
  }
}

document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
  a.title = CORREO;                     // se ve al pasar por encima
  a.setAttribute("aria-label", "Hablamos: copia " + CORREO);

  a.addEventListener("click", async () => {
    if (a.dataset.ocupado) return;
    a.dataset.ocupado = "1";

    // fijamos el ancho actual para que la cabecera no se mueva
    const ancho = a.getBoundingClientRect().width;
    const antes = a.textContent;

    if (await copiar(CORREO)){
      a.style.display = "inline-block";
      a.style.minWidth = ancho + "px";
      a.textContent = "Copiado";          // mismo largo: no empuja nada
      setTimeout(() => {
        a.textContent = antes;
        a.style.minWidth = "";
        a.style.display = "";
        delete a.dataset.ocupado;
      }, 2400);                           // (ref) 2.4s, el escalon mas largo
    } else {
      // sin portapapeles no inventamos nada: el title ya lleva la
      // direccion y el mailto ha salido igualmente
      delete a.dataset.ocupado;
    }
  });
});
