/**
 * config.js
 * ---------------------------------------------------------------------------
 * Primer archivo que se carga. Crea el espacio de nombres global `Conciliador`
 * (todos los demás módulos cuelgan de él) y define los valores por defecto.
 *
 * Por qué un espacio de nombres y no módulos ES: así la página funciona
 * abriendo index.html con doble clic (los módulos ES no cargan desde file://).
 * El orden de los <script> en index.html es el orden de dependencias.
 */
(function () {
  "use strict";

  const C = (window.Conciliador = window.Conciliador || {});

  C.config = {
    /** Idioma y moneda para dar formato a los valores. */
    locale: "es-CO",
    currency: "COP",

    /** Valores iniciales de los ajustes del cruce. */
    defaults: {
      /** Días de diferencia permitidos entre la fecha del banco y la de tu registro. */
      dayTolerance: 2,
      /** Diferencia máxima de valor, en pesos, para considerar dos valores iguales (ajuste al peso). */
      amountTolerance: 1,
      /** Si es true, compara el valor absoluto (útil si un archivo guarda egresos en positivo). */
      ignoreSign: false,
      /**
       * Si es true, el tercero (nombre o NIT) sirve para desempatar entre movimientos con la
       * misma fecha y el mismo valor. Va antes que la descripción.
       */
      useParty: true,
      /**
       * Si es true, la descripción desempata cuando el tercero tampoco decide.
       * Si es false, la descripción no interviene en el cruce.
       */
      useDescription: false,
    },

    /** Topes de los ajustes, para evitar cruces demasiado lentos o sin sentido. */
    limits: {
      maxDayTolerance: 15,
      maxAmountTolerance: 10000,
    },

    /** Botones rápidos del ajuste de valor, en pesos. */
    amountPresets: [0, 1, 10, 100, 1000],

    /** Cuántas filas se revisan desde arriba para encontrar la fila de encabezado. */
    headerScanRows: 40,
  };
})();
