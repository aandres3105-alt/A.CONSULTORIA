/**
 * ui/export.js
 * ---------------------------------------------------------------------------
 * Copiar la tabla que se está viendo y descargar un Excel con las tres listas
 * (Sin registrar, Conciliados e Inexistentes), cada una en su hoja.
 *
 * Lo inicializa results.js (`C.exporter.init()`), porque necesita que la
 * pantalla ya exista.
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  const { $ } = C.utils;
  const { store, tables, toast } = C;
  const TAB_ORDER = ["missing", "matched", "extra"];

  /** Valores de una fila listos para texto/Excel. */
  function plainRow(columns, row) {
    return row.map((cell, i) => tables.plain(columns[i].kind, cell));
  }

  /** Filas visibles de una pestaña (con el filtro de búsqueda). */
  function visibleRows(tabKey) {
    const tab = tables.TABS[tabKey];
    const all = tables.build(tabKey, store.data.result);
    return { tab, rows: tables.filter(tab.columns, all, store.data.query) };
  }

  /** Copia al portapapeles (o deja el texto seleccionado si el navegador no deja). */
  async function copyText(text) {
    const box = $("#copybox");
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      box.hidden = false;
      box.value = text;
      box.focus();
      box.select();
      try {
        return document.execCommand("copy");
      } catch (e2) {
        return false;
      }
    }
  }

  async function onCopy() {
    if (!store.data.result) return toast.show("Todavía no hay resultado para copiar.");
    const { tab, rows } = visibleRows(store.data.tab);
    const lines = [tab.columns.map((c) => c.label).join("\t")].concat(
      rows.map((r) => plainRow(tab.columns, r).join("\t"))
    );
    const ok = await copyText(lines.join("\n"));
    toast.show(ok ? `Tabla "${tab.label}" copiada (${rows.length} filas).` : "Selecciona el texto de abajo y cópialo con Ctrl+C.");
  }

  function onDownload() {
    if (!store.data.result) return toast.show("Todavía no hay resultado para descargar.");
    if (!window.XLSX) return toast.show("No se pudo cargar el lector de Excel. Revisa tu conexión y recarga.");

    const wb = window.XLSX.utils.book_new();
    TAB_ORDER.forEach((key) => {
      const tab = tables.TABS[key];
      const rows = tables.build(key, store.data.result);
      const aoa = [tab.columns.map((c) => c.label)].concat(rows.map((r) => plainRow(tab.columns, r)));
      const ws = window.XLSX.utils.aoa_to_sheet(aoa);
      ws["!cols"] = tab.columns.map((c) => ({ wch: c.kind === "text" ? 38 : 16 }));
      window.XLSX.utils.book_append_sheet(wb, ws, tab.sheetName);
    });
    window.XLSX.writeFile(wb, "conciliacion.xlsx");
    toast.show("Excel descargado: conciliacion.xlsx");
  }

  function init() {
    $("#btn-copy").addEventListener("click", onCopy);
    $("#btn-download").addEventListener("click", onDownload);
  }

  C.exporter = { init };
})();
