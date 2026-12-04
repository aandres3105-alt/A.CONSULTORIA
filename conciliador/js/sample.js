/**
 * sample.js
 * ---------------------------------------------------------------------------
 * Datos de ejemplo que se muestran al abrir la página, para que se vea qué
 * hace antes de subir archivos reales. Incluye a propósito:
 *   - movimientos que cruzan con otro día (nómina, Claro),
 *   - diferencias de valor al peso (Claro: 129.900 contra 129.899),
 *   - un valor con decimales (EPM: 186.400 contra 186.400,40),
 *   - dos transferencias de $ 120.000 el mismo día: el tercero decide cuál es cuál,
 *   - movimientos sin registrar y otros que solo están en tu lista.
 */
(function () {
  "use strict";

  const C = window.Conciliador;

  /** Filas del extracto: [fecha, descripción, débito, crédito]. */
  const EXTRACT_ROWS = [
    ["02/11/2026", "ABONO NOMINA EMPRESA", null, 4850000],
    ["02/11/2026", "PAGO PSE EPM", 186400, null],
    ["03/11/2026", "COMPRA EXITO CHAPINERO", 214950, null],
    ["04/11/2026", "TRANSF NEQUI A JUAN PEREZ", 120000, null],
    ["04/11/2026", "TRANSF NEQUI A LUIS MORA", 120000, null],
    ["05/11/2026", "RETIRO CAJERO BANCOLOMBIA", 300000, null],
    ["05/11/2026", "GMF 4X1000", 1200, null],
    ["06/11/2026", "PAGO PSE CLARO HOGAR", 129900, null],
    ["09/11/2026", "COMPRA RAPPI", 48700, null],
    ["09/11/2026", "CUOTA MANEJO TARJETA", 21800, null],
    ["10/11/2026", "TRANSF RECIBIDA MARIA GOMEZ", null, 350000],
    ["11/11/2026", "PAGO ARRIENDO", 1450000, null],
    ["12/11/2026", "COMPRA FARMATODO", 67300, null],
    ["13/11/2026", "PAGO PSE ACUEDUCTO", 92150, null],
    ["13/11/2026", "COMPRA UBER", 23400, null],
    ["16/11/2026", "INTERES AHORROS", null, 8430],
    ["16/11/2026", "COMPRA NETFLIX", 38900, null],
    ["17/11/2026", "COMPRA DIDI FOOD", 55600, null],
    ["17/11/2026", "TRANSF NEQUI DE CARLOS RUIZ", null, 200000],
  ];

  /**
   * Filas de la lista de movimientos: [fecha, concepto, tercero, valor].
   * Luis Mora va antes que Juan Pérez a propósito: sin el criterio de tercero,
   * la transferencia de Juan se emparejaría con la de Luis.
   */
  const LEDGER_ROWS = [
    ["03/11/2026", "Nómina noviembre", "Empresa SAS", 4850000],
    ["02/11/2026", "EPM energía", "EPM", -186400.4],
    ["03/11/2026", "Éxito mercado", "Almacenes Éxito", -214950],
    ["04/11/2026", "Transferencia Nequi", "Luis Mora", -120000],
    ["04/11/2026", "Transferencia Nequi", "Juan Pérez", -120000],
    ["05/11/2026", "Retiro cajero", "", -300000],
    ["07/11/2026", "Claro internet", "Claro", -129899],
    ["09/11/2026", "Rappi", "Rappi", -48700],
    ["10/11/2026", "Transferencia recibida", "María Gómez", 350000],
    ["11/11/2026", "Arriendo apartamento", "Inmobiliaria Centro", -1450000],
    ["12/11/2026", "Farmatodo", "Farmatodo", -67300],
    ["14/11/2026", "Uber", "Uber", -23400],
    ["14/11/2026", "Papelería oficina", "Papelería Alfa", -45000],
    ["15/11/2026", "Pago cliente factura 118", "Cliente Beta SAS", 1200000],
    ["16/11/2026", "Intereses ahorros", "", 8430],
    ["16/11/2026", "Netflix", "Netflix", -38900],
    ["17/11/2026", "Transferencia recibida", "Carlos Ruiz", 200000],
  ];

  /** Arma las tablas de ejemplo (el extracto incluye una columna de saldo). */
  function build() {
    let balance = 5200000;
    const extract = [["Fecha", "Descripción", "Débito", "Crédito", "Saldo"]].concat(
      EXTRACT_ROWS.map((r) => {
        balance += (r[3] || 0) - (r[2] || 0);
        return [r[0], r[1], r[2], r[3], balance];
      })
    );
    const ledger = [["Fecha", "Concepto", "Tercero", "Valor"]].concat(LEDGER_ROWS);

    return {
      ext: C.workbook.fromRows("extracto_noviembre_ejemplo.xlsx", extract),
      mov: C.workbook.fromRows("movimientos_ejemplo.xlsx", ledger),
    };
  }

  C.sample = { build };
})();
