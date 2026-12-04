/**
 * ui/toast.js
 * ---------------------------------------------------------------------------
 * Mensaje breve que aparece abajo y se oculta solo a los 3,5 segundos.
 * Se usa en lugar de alert(), que el visor de Claude bloquea.
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  let timer = null;

  /** Muestra `message` en el elemento #toast. */
  function show(message) {
    const el = C.utils.$("#toast");
    el.textContent = message;
    el.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => {
      el.hidden = true;
    }, 3500);
  }

  C.toast = { show };
})();
