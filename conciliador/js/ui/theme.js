/**
 * ui/theme.js
 * ---------------------------------------------------------------------------
 * Selector de tema: Sistema / Claro / Oscuro.
 *
 * Funciona poniendo `data-theme="light"` o `data-theme="dark"` en <html>
 * (css/tokens.css reacciona a eso). "Sistema" quita el atributo y deja
 * que decida el sistema operativo. La elección se recuerda en localStorage.
 *
 * Dentro del visor de Claude el tema lo controla el visor, así que el
 * selector se oculta ahí.
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  const { $, $$ } = C.utils;
  const STORAGE_KEY = "conciliador-theme";

  /** Aplica un modo ("system", "light" o "dark") y marca el botón activo. */
  function apply(mode) {
    const root = document.documentElement;
    if (mode === "light" || mode === "dark") root.setAttribute("data-theme", mode);
    else root.removeAttribute("data-theme");
    mark(mode);
  }

  /** Marca como presionado el botón del modo actual. */
  function mark(mode) {
    $$("[data-theme-set]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.themeSet === mode))
    );
  }

  function init() {
    const box = $("#theme");
    if (!box) return;
    if (C.utils.isEmbedded()) {
      box.hidden = true;
      return;
    }

    let saved = "system";
    try {
      saved = localStorage.getItem(STORAGE_KEY) || "system";
    } catch (e) {
      /* localStorage puede no estar disponible; se usa el tema del sistema. */
    }
    apply(saved);

    box.addEventListener("click", (event) => {
      const button = event.target.closest("[data-theme-set]");
      if (!button) return;
      const mode = button.dataset.themeSet;
      apply(mode);
      try {
        localStorage.setItem(STORAGE_KEY, mode);
      } catch (e) {
        /* Sin almacenamiento: el cambio vale solo para esta visita. */
      }
    });
  }

  C.theme = { init };
})();
