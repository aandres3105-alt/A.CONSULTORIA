/**
 * app.js
 * ---------------------------------------------------------------------------
 * Último archivo que se carga: arranca la aplicación y conecta los módulos.
 *
 * Flujo:
 *   1. Se cargan los datos de ejemplo en el estado.
 *   2. Se pintan los íconos y cada módulo de interfaz se inicializa y se
 *      suscribe a los eventos.
 *   3. Cuando cambian los archivos ("sides") o los ajustes ("settings"),
 *      `recompute` vuelve a cruzar y emite "result" para que results.js
 *      redibuje la pantalla.
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  const { store, matcher, icons } = C;

  /** Vuelve a cruzar con los archivos y ajustes actuales. */
  function recompute() {
    const { ext, mov, settings } = store.data;

    if (ext.rows.length && mov.rows.length) {
      store.data.result = matcher.reconcile(ext.rows, mov.rows, settings);
      store.data.summary = matcher.summarize(store.data.result);
    } else {
      store.data.result = null;
      store.data.summary = null;
    }
    store.emit("result");
  }

  /** Inserta cada ícono en los elementos marcados con data-icon="nombre". */
  function paintIcons() {
    document.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = icons[el.dataset.icon] || "";
    });
  }

  function boot() {
    const sample = C.sample.build();
    store.data.ext = sample.ext;
    store.data.mov = sample.mov;

    paintIcons();
    C.theme.init();
    C.upload.init();
    C.settings.init();
    C.results.init();

    store.on("sides", recompute);
    store.on("settings", recompute);
    recompute();
  }

  boot();
})();
