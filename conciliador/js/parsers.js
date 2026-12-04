/**
 * parsers.js
 * ---------------------------------------------------------------------------
 * Lee fechas y valores de las celdas de Excel/CSV. Lógica pura (sin DOM).
 *
 *   parseDay(celda)    -> días desde 1970-01-01 (UTC), o null si no es fecha
 *   parseAmount(celda) -> número, o null si no es un valor
 *
 * Fechas aceptadas:
 *   - Número de serie de Excel (45962 -> 02/11/2026).
 *   - Objeto Date.
 *   - Texto dd/mm/aaaa, dd-mm-aaaa, dd.mm.aaaa (día primero) o aaaa-mm-dd.
 *   - Texto con hora ("02/11/2026 14:30") y años de 2 dígitos.
 *
 * Valores aceptados:
 *   - Números.
 *   - Texto con símbolo y separadores: "$ 1.234.567,89", "1,234,567.89", "-5.000".
 *   - Negativos con paréntesis "(5.000)", con guion al final "5.000-" o con "CR"/"DB".
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  const MS_PER_DAY = 864e5;

  /** Días desde 1970 de una fecha civil válida, o null (rechaza 31/02, mes 13...). */
  function civilToDay(year, month, day) {
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const t = Date.UTC(year, month - 1, day);
    const d = new Date(t);
    if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
    return Math.round(t / MS_PER_DAY);
  }

  /** Convierte una celda en "días desde 1970" o null. */
  function parseDay(cell) {
    if (cell == null || cell === "") return null;

    if (cell instanceof Date) {
      if (isNaN(cell.getTime())) return null;
      // Las fechas de SheetJS vienen a medianoche local: se toma el día local.
      return civilToDay(cell.getFullYear(), cell.getMonth() + 1, cell.getDate());
    }

    if (typeof cell === "number") {
      if (!isFinite(cell) || cell < 20000 || cell > 80000) return null; // ~1954 a ~2119
      // 25569 = días entre 1899-12-30 (origen de Excel) y 1970-01-01.
      return Math.floor(cell) - 25569;
    }

    const text = String(cell).trim();

    let m = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
    if (m) return civilToDay(+m[1], +m[2], +m[3]);

    m = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})(?:[T\s,].*)?$/);
    if (m) {
      let year = +m[3];
      if (m[3].length === 2) year += year < 70 ? 2000 : 1900;
      return civilToDay(year, +m[2], +m[1]);
    }

    return null;
  }

  /** Convierte una celda en número o null. */
  function parseAmount(cell) {
    if (cell == null || cell === "") return null;
    if (typeof cell === "number") return isFinite(cell) ? cell : null;
    if (typeof cell !== "string") return null;

    let s = cell.trim();
    if (!s) return null;

    let negative = false;
    if (/^\(.*\)$/.test(s)) {
      negative = true;
      s = s.slice(1, -1);
    }
    if (/(\bCR\b|\bDB\b)\s*$/i.test(s)) {
      negative = negative || /\bDB\b\s*$/i.test(s);
      s = s.replace(/\s*(CR|DB)\s*$/i, "");
    }
    s = s.replace(/[\s$€COPcop]/g, "").replace(/−/g, "-");
    if (s.endsWith("-")) {
      negative = true;
      s = s.slice(0, -1);
    }
    if (s.startsWith("-")) {
      negative = !negative ? true : negative;
      s = s.slice(1);
    } else if (s.startsWith("+")) {
      s = s.slice(1);
    }
    if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;

    // Decide cuál símbolo es el decimal: el último de "." o "," si aparece una sola vez
    // y le siguen 1 o 2 dígitos (o si el otro símbolo ya aparece como miles).
    const lastDot = s.lastIndexOf(".");
    const lastComma = s.lastIndexOf(",");
    let decimal = null;
    if (lastDot > -1 && lastComma > -1) {
      decimal = lastDot > lastComma ? "." : ",";
    } else if (lastDot > -1 || lastComma > -1) {
      const sep = lastDot > -1 ? "." : ",";
      const count = s.split(sep).length - 1;
      const tail = s.length - s.lastIndexOf(sep) - 1;
      // "1.234" (3 dígitos) es miles; "1.5" o "1,25" es decimal; "1.234.567" es miles.
      if (count === 1 && tail !== 3) decimal = sep;
      else if (count === 1 && tail === 3 && /^0[.,]/.test(s)) decimal = sep;
    }

    let normalized;
    if (decimal) {
      const thousands = decimal === "." ? /,/g : /\./g;
      normalized = s.replace(thousands, "").replace(decimal, ".");
    } else {
      normalized = s.replace(/[.,]/g, "");
    }

    const n = parseFloat(normalized);
    if (!isFinite(n)) return null;
    return negative ? -n : n;
  }

  C.parsers = { parseDay, parseAmount };
})();
