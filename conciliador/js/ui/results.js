/**
 * ui/results.js
 * ---------------------------------------------------------------------------
 * Paso 3: resumen (anillo y tarjetas), pestañas y tabla de resultados.
 * Las tres pestañas son: Sin registrar, Conciliados e Inexistentes
 * (lo que está en tu lista pero no aparece en el extracto).
 *
 * Lee `store.data.result` / `summary` y se redibuja con el tema "result".
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  const { $, escapeHtml: esc, formatMoney } = C.utils;
  const { store, tables } = C;
  const TAB_ORDER = ["missing", "matched", "extra"];

  /** Una tarjeta del resumen. */
  function stat(cls, label, count, sum) {
    return (
      `<div class="stat ${cls}"><dt>${label}</dt>` +
      `<dd><b>${count}</b>${sum == null ? "" : `<span>${formatMoney(sum)}</span>`}</dd></div>`
    );
  }

  /** Resumen de arriba. */
  function renderVerdict() {
    const el = $("#verdict");
    const s = store.data.summary;
    const { ext, mov } = store.data;

    if (!s) {
      el.innerHTML = '<p class="wait">Sube el extracto y tu lista de movimientos, y elige las columnas de fecha y valor, para ver el resultado.</p>';
      return;
    }

    const text =
      s.missing === 0 && s.extra === 0
        ? "Todo cuadra: cada movimiento del extracto está en tu lista y viceversa."
        : `${s.missing} del extracto no están en tu lista y ${s.extra} de tu lista no aparecen en el extracto.`;
    const skipped = ext.skipped + mov.skipped;

    el.innerHTML =
      `<div class="v-top"><div class="ring" style="--p:${s.percent}"><span>${s.percent}%</span></div>` +
      `<div class="v-main"><div class="v-big">${s.matched}<small> de ${s.total} conciliados</small></div>` +
      `<p class="v-text">${text}</p></div></div>` +
      `<dl class="stats">` +
      stat("is-bad", "Sin registrar", s.missing, s.missingSum) +
      stat("is-ok", "Conciliados", s.matched, s.matchedSum) +
      stat("is-adjust", "Con ajuste de valor", s.adjusted, s.adjustedSum) +
      stat("is-extra", "Inexistentes", s.extra, s.extraSum) +
      `</dl>` +
      (skipped ? `<p class="skipnote">${skipped} filas ignoradas por no tener fecha o valor válidos (totales, saldos, títulos repetidos).</p>` : "");
  }

  function renderTabs() {
    const s = store.data.summary;
    const counts = { missing: s.missing, matched: s.matched, extra: s.extra };
    $("#tabs").innerHTML = TAB_ORDER.map((key) => {
      const selected = key === store.data.tab;
      const bad = key === "missing" && counts[key] > 0 ? " is-bad" : "";
      return (
        `<button type="button" role="tab" data-tab="${key}" aria-selected="${selected}">` +
        `${tables.TABS[key].label}<span class="count${bad}">${counts[key]}</span></button>`
      );
    }).join("");
  }

  /** Celda según el tipo de columna. */
  function cell(kind, value) {
    switch (kind) {
      case "row":
        return `<td class="c-row">${esc(value)}</td>`;
      case "date":
        return `<td class="c-date">${esc(value)}</td>`;
      case "money":
        return `<td class="c-num${value > 0 ? " pos" : ""}">${esc(formatMoney(value))}</td>`;
      case "days":
        return `<td><span class="pill${value ? " warn" : ""}">${esc(tables.plain(kind, value))}</span></td>`;
      case "adjust":
        return `<td><span class="pill${value ? " warn" : ""}">${esc(tables.plain(kind, value))}</span></td>`;
      default:
        return `<td class="c-text">${esc(value)}</td>`;
    }
  }

  function renderTable() {
    const key = store.data.tab;
    const tab = tables.TABS[key];
    const all = tables.build(key, store.data.result);
    const rows = tables.filter(tab.columns, all, store.data.query);

    $("#rows-count").textContent = rows.length === all.length ? `${all.length} filas` : `${rows.length} de ${all.length} filas`;

    if (!rows.length) {
      $("#tablewrap").innerHTML = `<p class="empty">${all.length ? "Ninguna fila coincide con la búsqueda." : esc(tab.empty)}</p>`;
      return;
    }

    const head = tab.columns
      .map((c) => `<th${c.kind === "money" ? ' class="c-num"' : ""}>${esc(c.label)}</th>`)
      .join("");
    const body = rows
      .map((r) => "<tr>" + r.map((v, i) => cell(tab.columns[i].kind, v)).join("") + "</tr>")
      .join("");
    $("#tablewrap").innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  }

  /** Redibuja todo el paso 3. */
  function render() {
    renderVerdict();
    const body = $("#results-body");
    if (!store.data.result) {
      body.hidden = true;
      return;
    }
    body.hidden = false;
    renderTabs();
    renderTable();
  }

  function init() {
    $("#tabs").addEventListener("click", (e) => {
      const button = e.target.closest("[data-tab]");
      if (!button) return;
      store.data.tab = button.dataset.tab;
      $("#copybox").hidden = true;
      renderTabs();
      renderTable();
    });

    $("#search").addEventListener("input", (e) => {
      store.data.query = e.target.value;
      if (store.data.result) renderTable();
    });

    C.exporter.init();
    store.on("result", render);
  }

  C.results = { init };
})();
