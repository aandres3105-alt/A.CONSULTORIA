/**
 * utils.js
 * ---------------------------------------------------------------------------
 * Funciones pequeñas y sin estado que usan todos los módulos:
 * acceso al DOM, formato de fechas y dinero, comparación de textos.
 *
 * Una "fecha" dentro del programa es un número entero: los días transcurridos
 * desde 1970-01-01 (UTC). Así restar dos fechas da la diferencia en días sin
 * problemas de zona horaria.
 */
(function () {
  "use strict";

  const C = window.Conciliador;

  const moneyFormat = new Intl.NumberFormat(C.config.locale, {
    style: "currency",
    currency: C.config.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  /** Atajo de querySelector. */
  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  /** Atajo de querySelectorAll que devuelve un arreglo real. */
  function $$(selector, root) {
    return Array.from((root || document).querySelectorAll(selector));
  }

  /** Escapa texto para insertarlo de forma segura dentro de HTML. */
  function escapeHtml(value) {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => map[c]);
  }

  /** Limita `n` al rango [min, max]. */
  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  /** Redondea a 2 decimales para evitar ruidos como 0.30000000000000004. */
  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  /** Suma `pick(item)` sobre una lista. */
  function sumBy(list, pick) {
    return round2(list.reduce((total, item) => total + pick(item), 0));
  }

  /** Formatea un valor como moneda: 1200 -> "$ 1.200". */
  function formatMoney(n) {
    return moneyFormat.format(n);
  }

  /** Formatea con signo explícito: 1 -> "+$ 1", -0.4 -> "−$ 0,4", 0 -> "$ 0". */
  function formatSigned(n) {
    if (!n) return moneyFormat.format(0);
    return (n > 0 ? "+" : "−") + moneyFormat.format(Math.abs(n));
  }

  /** Convierte días desde 1970 a "dd/mm/aaaa". */
  function formatDay(day) {
    const d = new Date(day * 864e5);
    const pad = (n) => String(n).padStart(2, "0");
    return pad(d.getUTCDate()) + "/" + pad(d.getUTCMonth() + 1) + "/" + d.getUTCFullYear();
  }

  /** Describe una diferencia de días: 0 -> "Mismo día", 2 -> "+2 días". */
  function formatDayOffset(offset) {
    if (!offset) return "Mismo día";
    const n = Math.abs(offset);
    return (offset > 0 ? "+" : "−") + n + (n === 1 ? " día" : " días");
  }

  /** Mayúsculas y sin tildes, para comparar textos sin que importen acentos. */
  function normalizeText(value) {
    return String(value == null ? "" : value)
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toUpperCase();
  }

  /** Divide una descripción en palabras (de 3 letras o más) como conjunto. */
  function tokenize(text) {
    return new Set(
      normalizeText(text)
        .split(/[^A-Z0-9]+/)
        .filter((t) => t.length > 2)
    );
  }

  /**
   * Parecido entre dos conjuntos de palabras (índice de Jaccard, 0 a 1).
   * Sirve para elegir entre varios candidatos con el mismo valor y fecha.
   */
  function similarity(a, b) {
    if (!a.size || !b.size) return 0;
    let shared = 0;
    a.forEach((t) => {
      if (b.has(t)) shared++;
    });
    return shared / (a.size + b.size - shared);
  }

  /** Índice de columna a letra de Excel: 0 -> "A", 27 -> "AB". */
  function columnLetter(index) {
    let letters = "";
    let n = index + 1;
    while (n > 0) {
      const r = (n - 1) % 26;
      letters = String.fromCharCode(65 + r) + letters;
      n = Math.floor((n - 1) / 26);
    }
    return letters;
  }

  /**
   * ¿La página corre dentro del visor de Claude (artefacto)?
   * Ahí las descargas y el cambio de tema los controla el visor.
   */
  function isEmbedded() {
    return typeof window.claude !== "undefined";
  }

  C.utils = {
    $, $$, escapeHtml, clamp, round2, sumBy,
    formatMoney, formatSigned, formatDay, formatDayOffset,
    normalizeText, tokenize, similarity, columnLetter, isEmbedded,
  };
})();
