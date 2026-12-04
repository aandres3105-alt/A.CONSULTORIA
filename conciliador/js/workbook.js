/**
 * workbook.js
 * ---------------------------------------------------------------------------
 * Lee un archivo de Excel/CSV y lo convierte en un "lado" (side) listo para
 * cruzar. Usa la librería SheetJS (variable global `XLSX`, cargada en index.html).
 *
 * Un `side` es un objeto con esta forma:
 *   {
 *     name:    "extracto.xlsx",        nombre del archivo
 *     wb:      <libro de SheetJS>,     null si viene de datos de ejemplo
 *     sheets:  ["Hoja1", "Hoja2"],     hojas disponibles
 *     sheet:   "Hoja1",                hoja elegida
 *     aoa:     [[...], [...]],         filas de la hoja (arreglo de arreglos)
 *     header:  1,                      fila (desde 1) donde están los títulos
 *     cols:    { date, desc, party, amount, debit },  índice de columna (-1 = ninguna)
 *     rows:    [{ n, day, amount, desc, tk, party, pk }],  movimientos ya interpretados
 *     skipped: 0                       filas descartadas (sin fecha o sin valor)
 *   }
 *
 * Cada fila interpretada (`rows`) tiene:
 *   n .......... número de fila en el Excel (para que la ubiques)
 *   day ........ fecha como días desde 1970
 *   amount ..... valor (negativo = salida, positivo = entrada)
 *   desc ....... descripción original
 *   tk ......... conjunto de palabras de la descripción (para comparar)
 *   party ...... tercero (nombre o NIT) original; "" si no hay columna de tercero
 *   pk ......... conjunto de palabras del tercero (para comparar)
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  const { parseDay, parseAmount } = C.parsers;
  const { tokenize, columnLetter } = C.utils;

  /** Títulos de columna que se reconocen automáticamente. */
  const TITLE_PATTERNS = {
    date: /fecha|date/i,
    party: /tercero|beneficiario|proveedor|cliente/i,
    partyId: /\bnit\b|documento|identificaci[oó]n.{0,20}tercero|\bid.{0,10}tercero/i,
    voucher: /comprobante|\bvoucher\b|consecutivo|n[uú]mero.{0,15}(comprobante|documento)|(comprobante|documento).{0,15}n[uú]mero/i,
    desc: /descrip|detalle|concepto|glosa|referencia|movimiento|transacci|nombre/i,
    debit: /d[eé]bito|retiro|cargo|egreso/i,
    credit: /cr[eé]dito|abono|dep[oó]sito|ingreso/i,
    amount: /valor|monto|importe|amount/i,
  };

  /** Crea un lado vacío. */
  function createSide() {
    return {
      name: "",
      wb: null,
      sheets: [],
      sheet: "",
      aoa: [],
      columnCount: 0,
      visibleColumns: null,
      header: 1,
      cols: { date: -1, desc: -1, party: -1, partyId: -1, voucher: -1, amount: -1, debit: -1, credit: -1 },
      rows: [],
      skipped: 0,
      debitOnly: false,
    };
  }

  /**
   * Encuentra la fila de encabezado: la primera que tenga una celda con
   * "fecha" o "date"; si no hay, la primera con al menos 2 celdas llenas.
   * Los extractos suelen traer varias filas de logo y datos del titular arriba.
   */
  function detectHeaderRow(aoa) {
    const limit = Math.min(aoa.length, C.config.headerScanRows);
    for (let i = 0; i < limit; i++) {
      if ((aoa[i] || []).some((c) => typeof c === "string" && TITLE_PATTERNS.date.test(c))) return i + 1;
    }
    for (let i = 0; i < limit; i++) {
      if ((aoa[i] || []).filter((c) => c != null && c !== "").length >= 2) return i + 1;
    }
    return 1;
  }

  /**
   * Adivina qué columna es cada cosa mirando los títulos de la fila de encabezado.
   *  - Una columna no se asigna a dos usos: primero se buscan fecha y tercero,
   *    y la descripción se busca entre las que quedan ("Nombre tercero" es un tercero).
   *  - Si hay columnas de débito y de crédito separadas, `amount` es el crédito
   *    y `debit` el débito (valor final = crédito − débito).
   *  - Si no, `amount` es la columna "valor/monto" y `debit` queda en -1.
   */
  function detectColumns(side) {
    const header = (side.aoa[side.header - 1] || []).map((c) => String(c == null ? "" : c).trim());
    const find = (re, taken) => header.findIndex((title, i) => re.test(title) && !(taken || []).includes(i));

    const date = find(TITLE_PATTERNS.date);
    const party = find(TITLE_PATTERNS.party, [date]);
    const partyId = find(TITLE_PATTERNS.partyId, [date, party]);
    const voucher = find(TITLE_PATTERNS.voucher, [date, party, partyId]);
    const desc = find(TITLE_PATTERNS.desc, [date, party, partyId, voucher]);

    const debit = find(TITLE_PATTERNS.debit);
    const credit = find(TITLE_PATTERNS.credit);

    let amount = -1;
    let debitColumn = -1;
    let debitOnly = false;
    if (debit > -1 && credit > -1) {
      amount = credit;
      debitColumn = debit;
    } else {
      amount = find(TITLE_PATTERNS.amount);
      if (amount < 0) amount = credit;
      if (amount < 0 && debit > -1) {
        // Si el archivo solo trae una columna de débitos, sus valores son egresos.
        amount = debit;
        debitOnly = true;
      }
    }

    side.cols = { date, desc, party, partyId, voucher, amount: (debit > -1 && credit > -1) ? -1 : amount, debit: debit > -1 ? debit : debitColumn, credit: credit > -1 ? credit : -1 };
    side.debitOnly = debitOnly;
  }

  /** Texto de una celda, o "" si está vacía. */
  function cellText(row, index) {
    return index > -1 && row[index] != null ? String(row[index]).trim() : "";
  }

  /**
   * Convierte las filas de la hoja en movimientos (`side.rows`).
   * Descarta filas vacías y las que no tienen fecha o valor válidos
   * (totales, encabezados repetidos, saldos iniciales); las cuenta en `skipped`.
   */
  function buildRows(side) {
    const c = side.cols;
    side.rows = [];
    side.skipped = 0;
    if (c.date < 0 || (c.amount < 0 && c.credit < 0 && c.debit < 0)) return;

    for (let r = side.header; r < side.aoa.length; r++) {
      const row = side.aoa[r] || [];
      if (row.every((x) => x == null || x === "")) continue;

      const day = parseDay(row[c.date]);
      const main = c.amount >= 0 ? parseAmount(row[c.amount]) : null;
      const debit = c.debit >= 0 ? parseAmount(row[c.debit]) : null;
      const credit = c.credit >= 0 ? parseAmount(row[c.credit]) : null;
      let amount;
      if (c.credit >= 0 || c.debit >= 0) {
        // Si hay columnas separadas, no se duplica el valor general.
        // Un campo de débito por sí solo siempre representa un egreso.
        amount = debit == null && credit == null ? null : Math.abs(credit || 0) - Math.abs(debit || 0);
      } else {
        amount = main;
      }

      if (day == null || amount == null) {
        side.skipped++;
        continue;
      }

      const desc = cellText(row, c.desc);
      const party = cellText(row, c.party);
      const partyId = cellText(row, c.partyId);
      const voucher = cellText(row, c.voucher);
      side.rows.push({
        n: r + 1,
        day: day,
        amount: amount,
        desc: desc,
        tk: tokenize(desc),
        party: party,
        partyId: partyId,
        voucher: voucher,
        pk: tokenize(party + " " + partyId),
      });
    }
  }

  /** Elige una hoja del libro y vuelve a detectar encabezado y columnas. */
  function selectSheet(side, name) {
    side.sheet = name;
    const worksheet = side.wb.Sheets[name];
    // Actualiza !ref para que SheetJS lea también las celdas situadas fuera
    // del rango declarado (algunos archivos lo tienen desactualizado).
    const addresses = Object.keys(worksheet).filter((a) => /^[A-Z]{1,3}[1-9][0-9]*$/.test(a));
    if (addresses.length) {
      const old = worksheet["!ref"] ? window.XLSX.utils.decode_range(worksheet["!ref"]) : null;
      const range = old || { s: { r: Infinity, c: Infinity }, e: { r: 0, c: 0 } };
      addresses.forEach((a) => {
        const cell = window.XLSX.utils.decode_cell(a);
        range.s.r = Math.min(range.s.r, cell.r);
        range.s.c = Math.min(range.s.c, cell.c);
        range.e.r = Math.max(range.e.r, cell.r);
        range.e.c = Math.max(range.e.c, cell.c);
      });
      worksheet["!ref"] = window.XLSX.utils.encode_range(range);
    }
    side.aoa = window.XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      raw: true,
      defval: null,
      blankrows: true,
    });
    // Calcula el ancho de la hoja usando tanto !ref como las direcciones
    // reales de las celdas. Algunos Excel tienen un !ref desactualizado o
    // recortado (por ejemplo, hasta D) aunque existan datos en E, F, G, etc.
    let lastColumn = -1;
    if (worksheet["!ref"]) {
      const range = window.XLSX.utils.decode_range(worksheet["!ref"]);
      lastColumn = Math.max(lastColumn, range.e.c);
    }
    Object.keys(worksheet).forEach((address) => {
      // Ignora metadatos de SheetJS como !ref, !merges, !cols, etc.
      if (/^[A-Z]{1,3}[1-9][0-9]*$/.test(address)) {
        const cell = window.XLSX.utils.decode_cell(address);
        lastColumn = Math.max(lastColumn, cell.c);
      }
    });
    side.columnCount = lastColumn + 1;
    side.visibleColumns = Math.max(1, Math.min(702, side.columnCount));
    side.header = detectHeaderRow(side.aoa);
    detectColumns(side);
    buildRows(side);
    return side;
  }

  /** Cambia la fila de encabezado a mano y vuelve a detectar columnas. */
  function setHeaderRow(side, row) {
    side.header = Math.max(1, row);
    detectColumns(side);
    buildRows(side);
    return side;
  }

  /** Asigna una columna a mano. `field` puede ser date, desc, party, partyId, voucher, amount o debit. */
  function setColumn(side, field, index) {
    side.cols[field] = index;
    if (field === "amount" && index >= 0) {
      side.cols.credit = -1;
      side.cols.debit = -1;
    } else if ((field === "credit" || field === "debit") && index >= 0) {
      side.cols.amount = -1;
    }
    side.debitOnly = false;
    buildRows(side);
    return side;
  }

  function setVisibleColumns(side, count) {
    const parsed = Number(count);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 702) return side;
    side.visibleColumns = parsed;
    // Una selección fuera del nuevo rango no debe quedar oculta ni usarse.
    Object.keys(side.cols).forEach((field) => {
      if (side.cols[field] >= parsed) side.cols[field] = -1;
    });
    buildRows(side);
    return side;
  }

  /** Opciones de columna sin nombres ni descripciones del Excel. */
  function columnOptions(side) {
    const header = side.aoa[side.header - 1] || [];
    const count = Math.max(1, Math.min(702,
      side.visibleColumns == null ? (side.columnCount || header.length || 1) : side.visibleColumns));

    const options = [];
    for (let i = 0; i < count; i++) {
      options.push({ index: i, label: "Columna " + columnLetter(i) });
    }
    return options;
  }

  /** Lee un archivo subido por el usuario. Lanza Error("XLSX_MISSING") si no cargó SheetJS. */
  async function fromFile(file) {
    if (!window.XLSX) throw new Error("XLSX_MISSING");
    const buffer = await file.arrayBuffer();
    const wb = window.XLSX.read(buffer, { type: "array", raw: true });
    if (!wb.SheetNames.length) throw new Error("EMPTY_WORKBOOK");

    const side = createSide();
    side.name = file.name;
    side.wb = wb;
    side.sheets = wb.SheetNames.slice();
    return selectSheet(side, side.sheets[0]);
  }

  /** Crea un lado a partir de filas ya armadas (datos de ejemplo y pruebas). */
  function fromRows(name, aoa) {
    const side = createSide();
    side.name = name;
    side.sheets = ["Hoja1"];
    side.sheet = "Hoja1";
    side.aoa = aoa;
    side.columnCount = aoa.reduce((max, row) => Math.max(max, (row || []).length), 0);
    side.visibleColumns = Math.max(1, Math.min(702, side.columnCount));
    detectColumns(side);
    buildRows(side);
    return side;
  }

  C.workbook = { createSide, selectSheet, setHeaderRow, setColumn, setVisibleColumns, columnOptions, fromFile, fromRows };
})();
