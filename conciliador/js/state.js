/**
 * state.js
 * ---------------------------------------------------------------------------
 * Estado único de la aplicación y un pequeño sistema de eventos.
 *
 * Los módulos de interfaz no se llaman entre sí: leen `store.data`, cambian lo
 * que les toca y avisan con `store.emit(tema)`. Quien le interesa ese tema se
 * suscribió antes con `store.on(tema, función)`.
 *
 * Temas de eventos:
 *   "sides"    cambió algún archivo, hoja o columna.
 *   "settings" cambió la tolerancia de fecha, de valor o el signo.
 *   "result"   se recalculó el cruce (lo emite app.js).
 */
(function () {
  "use strict";

  const C = window.Conciliador;

  /** Estado de la aplicación. */
  const data = {
    /** true mientras se muestran los datos de ejemplo. */
    sample: true,
    /** Extracto bancario (ver workbook.js para la forma de un "side"). */
    ext: C.workbook.createSide(),
    /** Lista de movimientos registrados. */
    mov: C.workbook.createSide(),
    /** Ajustes del cruce. */
    settings: Object.assign({}, C.config.defaults),
    /** Resultado del cruce y sus totales (null si faltan datos). */
    result: null,
    summary: null,
    /** Vista: pestaña activa ("missing", "matched", "extra") y texto de búsqueda. */
    tab: "missing",
    query: "",
  };

  const listeners = {};

  /** Suscribe `fn` al tema `topic`. */
  function on(topic, fn) {
    (listeners[topic] = listeners[topic] || []).push(fn);
  }

  /** Avisa a todos los suscritos al tema `topic`. */
  function emit(topic) {
    (listeners[topic] || []).forEach((fn) => fn());
  }

  C.store = { data, on, emit };
})();
