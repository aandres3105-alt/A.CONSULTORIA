/**
 * ui/upload.js
 * ---------------------------------------------------------------------------
 * Los dos paneles de carga (extracto y movimientos): zona para soltar el
 * archivo, selector de hoja, fila de encabezado y asignación de columnas
 * (fecha, descripción, tercero, valor y débito).
 *
 * Sigue el estado en `store.data.ext` y `store.data.mov`. Cada vez que algo
 * cambia emite "sides"; este mismo módulo escucha ese tema para volver a
 * dibujar los paneles.
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  const { $, escapeHtml: esc } = C.utils;
  const { store, workbook, icons, toast } = C;

  /** Textos de cada panel. `key` es "ext" o "mov". */
  const PANELS = {
    ext: { title: "Extracto bancario", hint: "El Excel que descargas del banco.", icon: "bank" },
    mov: { title: "Movimientos registrados", hint: "Tu lista, libro auxiliar o contabilidad.", icon: "list" },
  };

  /** Selector desplegable de una columna. */
  function columnSelect(key, field, label, side, noneLabel) {
    const id = field + "-" + key;
    const current = side.cols[field];
    const options = workbook
      .columnOptions(side)
      .map((o) => `<option value="${o.index}"${o.index === current ? " selected" : ""}>${esc(o.label)}</option>`)
      .join("");
    return (
      `<div class="field"><label for="${id}">${label}</label>` +
      `<select id="${id}" data-field="${field}">` +
      `<option value="-1"${current < 0 ? " selected" : ""}>${noneLabel}</option>${options}</select></div>`
    );
  }

  /** Línea de estado: cuántas filas se leyeron y si faltan columnas. */
  function readout(side) {
    const incomplete = side.cols.date < 0 || (side.cols.amount < 0 && side.cols.credit < 0 && side.cols.debit < 0);
    if (incomplete) {
      return `<p class="readout is-warn">${icons.alert}<span>Elige fecha y valor, o débito/crédito.</span></p>`;
    }
    const skipped = side.skipped ? ` · ${side.skipped} ignoradas` : "";
    return `<p class="readout is-ok">${icons.check}<span>${side.rows.length} filas leídas${skipped}</span></p>`;
  }

  /** Dibuja un panel completo. */
  function render(key) {
    const side = store.data[key];
    const meta = PANELS[key];

    let html =
      `<header class="panel-head"><span class="ico">${icons[meta.icon]}</span>` +
      `<div><h3>${meta.title}</h3><p>${meta.hint}</p></div></header>`;

    if (!side.aoa.length) {
      html +=
        `<button type="button" class="drop" data-action="pick">${icons.upload}` +
        `<strong>Suelta el archivo aquí</strong>` +
        `<span>o haz clic para elegirlo · .xlsx, .xls, .csv</span></button>`;
    } else {
      html +=
        `<div class="filerow"><span class="fname" title="${esc(side.name)}">${esc(side.name)}</span>` +
        `<button type="button" class="linkbtn" data-action="pick">Cambiar archivo</button></div>` +
        `<div class="upload-config">`;

      if (side.sheets.length > 1) {
        const sheets = side.sheets
          .map((n) => `<option value="${esc(n)}"${n === side.sheet ? " selected" : ""}>${esc(n)}</option>`)
          .join("");
        html += `<div class="field"><label for="sheet-${key}">Hoja</label><select id="sheet-${key}" data-field="sheet">${sheets}</select></div>`;
      }

      const visible = side.visibleColumns == null ? Math.max(1, side.columnCount || 1) : side.visibleColumns;
      html +=
        `<div class="mapping-section"><h4>1. Configuración del archivo</h4>` +
        `<p class="section-hint">Indica cuántas columnas quieres mostrar en los menús (de 1 a 702).</p>` +
        `<div class="mapping-grid">` +
        `<div class="field"><label for="width-${key}">Número de columnas</label>` +
        `<input id="width-${key}" type="number" min="1" max="702" step="1" value="${visible}" data-field="width"></div>` +
        `<div class="field"><label for="header-${key}">Fila de encabezado</label>` +
        `<input id="header-${key}" type="number" min="1" max="200" value="${side.header}" data-field="header"></div>` +
        `</div></div>` +
        `<div class="mapping-section"><h4>2. Datos del movimiento</h4>` +
        `<div class="mapping-grid">` +
        columnSelect(key, "date", "Fecha", side, "— elegir —") +
        columnSelect(key, "desc", "Descripción", side, "— ninguna —") +
        columnSelect(key, "party", "Tercero (opcional)", side, "— ninguno —") +
        columnSelect(key, "partyId", "NIT / Documento del tercero", side, "— ninguno —") +
        columnSelect(key, "voucher", "Número de comprobante", side, "— ninguno —") +
        `</div></div>` +
        `<div class="mapping-section"><h4>3. Valores del movimiento</h4>` +
        `<p class="section-hint">Selecciona un valor único con signo, o columnas separadas de débito y crédito.</p>` +
        `<div class="mapping-grid">` +
        columnSelect(key, "amount", "Valor único (con signo)", side, "— ninguno —") +
        columnSelect(key, "debit", "Débito (salidas)", side, "— ninguno —") +
        columnSelect(key, "credit", "Crédito (entradas)", side, "— ninguno —") +
        `</div></div>` +
        `<p class="readout">Mostrando ${visible} columna${visible === 1 ? "" : "s"} (A–${esc(workbook.columnOptions(side).slice(-1)[0].label.split(" · ")[0])}). Puedes modificar la cantidad arriba.</p>` +
        readout(side);
    }

    $("#panel-" + key).innerHTML = html;
  }

  /** Atiende un cambio en uno de los campos de mapeo. */
  function onFieldChange(key, target) {
    const field = target.dataset.field;
    if (!field) return;
    const side = store.data[key];

    if (field === "sheet") workbook.selectSheet(side, target.value);
    else if (field === "header") workbook.setHeaderRow(side, parseInt(target.value, 10) || 1);
    else if (field === "width") {
      const n = Number(target.value);
      if (!Number.isInteger(n) || n < 1 || n > 702) {
        toast.show("Elige un número de columnas entre 1 y 702.");
        target.value = side.visibleColumns || 1;
        return;
      }
      workbook.setVisibleColumns(side, n);
    }
    else workbook.setColumn(side, field, parseInt(target.value, 10));

    store.emit("sides");
  }

  /** Lee el archivo elegido y lo deja en el estado. */
  async function loadFile(key, file) {
    try {
      const side = await workbook.fromFile(file);

      // Al subir el primer archivo real se descartan los datos de ejemplo de ambos lados.
      if (store.data.sample) {
        store.data.ext = workbook.createSide();
        store.data.mov = workbook.createSide();
        store.data.sample = false;
        $("#sample-note").hidden = true;
      }

      store.data[key] = side;
      store.emit("sides");
    } catch (err) {
      toast.show(
        err.message === "XLSX_MISSING"
          ? "No se pudo cargar el lector de Excel. Revisa tu conexión y recarga la página."
          : "No pude leer ese archivo. Prueba guardándolo de nuevo como .xlsx."
      );
    }
  }

  function init() {
    ["ext", "mov"].forEach((key) => {
      const panel = $("#panel-" + key);
      const input = $("#file-" + key);

      panel.addEventListener("click", (e) => {
        if (e.target.closest('[data-action="pick"]')) input.click();
      });
      panel.addEventListener("change", (e) => onFieldChange(key, e.target));

      panel.addEventListener("dragover", (e) => {
        e.preventDefault();
        panel.classList.add("is-over");
      });
      panel.addEventListener("dragleave", () => panel.classList.remove("is-over"));
      panel.addEventListener("drop", (e) => {
        e.preventDefault();
        panel.classList.remove("is-over");
        const file = e.dataTransfer && e.dataTransfer.files[0];
        if (file) loadFile(key, file);
      });

      input.addEventListener("change", () => {
        if (input.files[0]) loadFile(key, input.files[0]);
        input.value = ""; // permite volver a elegir el mismo archivo
      });
    });

    store.on("sides", () => {
      render("ext");
      render("mov");
    });
    render("ext");
    render("mov");
  }

  C.upload = { init };
})();
