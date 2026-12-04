/**
 * matcher.js
 * ---------------------------------------------------------------------------
 * El corazón del programa: cruza los movimientos del extracto con los de tu
 * lista. Es lógica pura (sin DOM), así que se puede probar con Node
 * (ver tests/run.js).
 *
 * Reglas para dar dos movimientos por iguales:
 *   1. VALOR: la diferencia no supera `amountTolerance` pesos. Es un MÁXIMO
 *      permitido, no una diferencia exacta.
 *        - Con 0 deben ser idénticos.
 *        - Con 1 se aceptan diferencias de hasta $1 (129.900 contra 129.899 o 129.901,
 *          pero no contra 129.850).
 *   2. FECHA: la diferencia no supera `dayTolerance` días.
 *   La descripción y el tercero NUNCA impiden un cruce.
 *
 * Cómo se reparten los pares (para que cada movimiento se use una sola vez):
 *   - Se hacen pasadas con diferencia de fecha 0, luego 1, luego 2...
 *     Así un movimiento del mismo día siempre gana sobre uno de otro día.
 *   - Dentro de una pasada, para cada movimiento del extracto se elige entre
 *     los candidatos con este orden de criterios:
 *       1º menor diferencia de valor,
 *       2º mayor coincidencia de TERCERO   (solo si `useParty` está activo),
 *       3º mayor coincidencia de DESCRIPCIÓN (solo si `useDescription` está activo),
 *       4º el primero de la lista.
 *
 * Eficiencia: los movimientos de tu lista se ordenan por valor y, para cada
 * movimiento del extracto, se buscan con búsqueda binaria solo los que caen
 * dentro de la tolerancia de valor.
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  const { similarity, round2, sumBy } = C.utils;

  /** Margen para comparar decimales sin errores de punto flotante. */
  const EPSILON = 1e-9;

  /**
   * @typedef {Object} MatchOptions
   * @property {number}  dayTolerance     Días permitidos de diferencia.
   * @property {number}  amountTolerance  Pesos permitidos de diferencia (máximo).
   * @property {boolean} ignoreSign       Comparar valores absolutos.
   * @property {boolean} useParty         Usar el tercero para desempatar.
   * @property {boolean} useDescription   Usar la descripción para desempatar.
   */

  /**
   * Qué parte de las palabras de `party` aparece en `poolA` o en `poolB` (0 a 1).
   * Devuelve 0 si `party` está vacío.
   */
  function containment(party, poolA, poolB) {
    if (!party.size) return 0;
    let found = 0;
    party.forEach((word) => {
      if (poolA.has(word) || poolB.has(word)) found++;
    });
    return found / party.size;
  }

  /**
   * Coincidencia de tercero entre un movimiento del extracto y uno de tu lista (0 a 1).
   * El tercero de un lado se busca en el tercero y en la descripción del otro:
   * el extracto casi nunca trae una columna de tercero, pero su descripción
   * suele incluir el nombre ("TRANSF NEQUI A JUAN PEREZ").
   */
  function partyScore(extRow, movRow) {
    return Math.max(
      containment(extRow.pk, movRow.pk, movRow.tk),
      containment(movRow.pk, extRow.pk, extRow.tk)
    );
  }

  /**
   * ¿El candidato `c` es mejor que el mejor actual `best`?
   * Aplica los criterios en orden; ante un empate total se queda el que ya estaba.
   */
  function isBetter(c, best) {
    if (!best) return true;
    if (Math.abs(c.diff - best.diff) > EPSILON) return c.diff < best.diff;
    if (Math.abs(c.party - best.party) > EPSILON) return c.party > best.party;
    return c.desc > best.desc + EPSILON;
  }

  /**
   * Cruza el extracto contra la lista de movimientos.
   *
   * @param {Array} ext  Filas del extracto (ver workbook.js).
   * @param {Array} mov  Filas de tu lista.
   * @param {MatchOptions} opts
   * @returns {{ matched: Array, missing: Array, extra: Array }}
   *   matched: pares { e, m, dayDiff, amountDiff } en el orden del extracto
   *            (dayDiff = día lista − día extracto; amountDiff = valor lista − valor extracto)
   *   missing: filas del extracto que no están en tu lista (por registrar)
   *   extra:   filas de tu lista que no aparecen en el extracto
   */
  function reconcile(ext, mov, opts) {
    const value = (row) => (opts.ignoreSign ? Math.abs(row.amount) : row.amount);

    // Índices de `mov` ordenados por valor, y sus valores en el mismo orden.
    const order = mov.map((_, j) => j).sort((a, b) => value(mov[a]) - value(mov[b]));
    const sortedValues = order.map((j) => value(mov[j]));

    /** Primera posición de sortedValues con valor >= x (búsqueda binaria). */
    function lowerBound(x) {
      let lo = 0;
      let hi = sortedValues.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sortedValues[mid] < x) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    }

    /** Índices de `mov` cuyo valor está dentro de la tolerancia de `row`. */
    function candidatesFor(row) {
      const v = value(row);
      const result = [];
      for (let k = lowerBound(v - opts.amountTolerance - EPSILON); k < order.length; k++) {
        if (sortedValues[k] > v + opts.amountTolerance + EPSILON) break;
        result.push(order[k]);
      }
      return result;
    }

    const candidates = ext.map(candidatesFor);
    const used = new Uint8Array(mov.length);
    const pairOf = new Array(ext.length).fill(-1);

    for (let dayGap = 0; dayGap <= opts.dayTolerance; dayGap++) {
      for (let i = 0; i < ext.length; i++) {
        if (pairOf[i] > -1) continue;

        let best = null;
        for (const j of candidates[i]) {
          if (used[j] || Math.abs(mov[j].day - ext[i].day) !== dayGap) continue;
          const candidate = {
            j: j,
            diff: Math.abs(round2(value(mov[j]) - value(ext[i]))),
            party: opts.useParty ? partyScore(ext[i], mov[j]) : 0,
            desc: opts.useDescription ? similarity(ext[i].tk, mov[j].tk) : 0,
          };
          if (isBetter(candidate, best)) best = candidate;
        }

        if (best) {
          pairOf[i] = best.j;
          used[best.j] = 1;
        }
      }
    }

    const matched = [];
    const missing = [];
    ext.forEach((e, i) => {
      if (pairOf[i] < 0) {
        missing.push(e);
        return;
      }
      const m = mov[pairOf[i]];
      matched.push({
        e: e,
        m: m,
        dayDiff: m.day - e.day,
        amountDiff: round2(value(m) - value(e)),
      });
    });
    const extra = mov.filter((_, j) => !used[j]);

    return { matched: matched, missing: missing, extra: extra };
  }

  /**
   * Totales para mostrar en pantalla.
   * @param {{matched:Array, missing:Array, extra:Array}} result
   * @returns {Object} conteos, sumas y porcentaje conciliado (entero 0 a 100)
   */
  function summarize(result) {
    const total = result.matched.length + result.missing.length;
    const adjusted = result.matched.filter((p) => p.amountDiff !== 0);
    return {
      total: total,
      matched: result.matched.length,
      missing: result.missing.length,
      extra: result.extra.length,
      adjusted: adjusted.length,
      adjustedSum: sumBy(adjusted, (p) => p.amountDiff),
      matchedSum: sumBy(result.matched, (p) => p.e.amount),
      missingSum: sumBy(result.missing, (r) => r.amount),
      extraSum: sumBy(result.extra, (r) => r.amount),
      percent: total ? Math.round((result.matched.length / total) * 100) : 0,
    };
  }

  C.matcher = { reconcile, summarize };
})();
