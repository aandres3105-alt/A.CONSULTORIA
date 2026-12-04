/**
 * tables.js
 * ---------------------------------------------------------------------------
 * Define qué columnas y filas tiene cada pestaña de resultados. Es lo único
 * que sabe cómo convertir el resultado del cruce en tablas, y lo comparten la
 * pantalla (ui/results.js) y la exportación (ui/export.js).
 *
 * Cada columna tiene un `kind` que decide cómo se dibuja y se exporta:
 *   row     número de fila del Excel
 *   date    fecha ya formateada (dd/mm/aaaa)
 *   text    texto libre
 *   money   valor en pesos (número)
 *   days    diferencia de fechas en días (número)
 *   adjust  ajuste de valor en pesos (número; 0 = exacto)
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  const { formatDay, formatDayOffset, formatSigned, formatMoney, normalizeText } = C.utils;

  const SIMPLE_COLUMNS = [
    { label: "Fila", kind: "row" },
    { label: "Fecha", kind: "date" },
    { label: "Descripción", kind: "text" },
    { label: "Valor", kind: "money" },
  ];

  const EXTRA_COLUMNS = [
    { label: "Fila", kind: "row" },
    { label: "Fecha", kind: "date" },
    { label: "Descripción", kind: "text" },
    { label: "Valor", kind: "money" },
    { label: "Número de comprobante", kind: "text" },
    { label: "NIT / Documento del tercero", kind: "text" },
    { label: "Tercero", kind: "text" },
  ];

  /** Definición de las tres pestañas. */
  const TABS = {
    missing: {
      label: "Sin registrar",
      sheetName: "Sin registrar",
      empty: "Nada pendiente. Todo el extracto está en tu lista.",
      columns: SIMPLE_COLUMNS,
      rows: (res) => res.missing.map((e) => [e.n, formatDay(e.day), e.desc, e.amount]),
    },
    matched: {
      label: "Conciliados",
      sheetName: "Conciliados",
      empty: "Todavía no hay movimientos conciliados.",
      columns: [
        { label: "Fecha extracto", kind: "date" },
        { label: "Descripción extracto", kind: "text" },
        { label: "Valor extracto", kind: "money" },
        { label: "Fecha lista", kind: "date" },
        { label: "Descripción lista", kind: "text" },
        { label: "Tercero lista", kind: "text" },
        { label: "Valor lista", kind: "money" },
        { label: "Días", kind: "days" },
        { label: "Ajuste", kind: "adjust" },
      ],
      rows: (res) =>
        res.matched.map((p) => [
          formatDay(p.e.day), p.e.desc, p.e.amount,
          formatDay(p.m.day), p.m.desc, p.m.party, p.m.amount,
          p.dayDiff, p.amountDiff,
        ]),
    },
    extra: {
      label: "Inexistentes",
      sheetName: "Inexistentes",
      empty: "Ningún movimiento de tu lista falta en el extracto.",
      columns: EXTRA_COLUMNS,
      rows: (res) => res.extra.map((m) => [
        m.n, formatDay(m.day), m.desc, m.amount, m.voucher || "", m.partyId || "", m.party || "",
      ]),
    },
  };

  /** Filas de una pestaña a partir del resultado del cruce. */
  function build(tabKey, result) {
    return TABS[tabKey].rows(result);
  }

  /** Valor "plano" de una celda, para copiar o exportar a Excel. */
  function plain(kind, value) {
    if (kind === "days") return formatDayOffset(value);
    if (kind === "adjust") return value ? formatSigned(value) : "Exacto";
    return value;
  }

  /**
   * Filtra filas por un texto de búsqueda. Busca en cualquier columna; en las de
   * valor también coincide con los dígitos ("92150" encuentra "$ 92.150").
   */
  function filter(columns, rows, query) {
    const q = normalizeText(query).trim();
    if (!q) return rows;
    const digits = q.replace(/[^\d]/g, "");

    return rows.filter((row) =>
      row.some((cell, i) => {
        const kind = columns[i].kind;
        if (kind === "money") {
          if (normalizeText(formatMoney(cell)).includes(q)) return true;
          return digits !== "" && String(Math.round(Math.abs(cell))).includes(digits);
        }
        return normalizeText(plain(kind, cell)).includes(q);
      })
    );
  }

  C.tables = { TABS, build, plain, filter };
})();
