/**
 * ui/settings.js
 * ---------------------------------------------------------------------------
 * Los ajustes del cruce (paso 2):
 *   - Tolerancia de fecha: días de diferencia permitidos (botones − y +).
 *   - Diferencia de valor permitida: el MÁXIMO de pesos que pueden diferir dos
 *     valores para darlos por iguales, con botones rápidos ($0, $1, $10, $100,
 *     $1.000). Con $1 se aceptan diferencias de hasta $1; con $0, solo idénticos.
 *   - Ignorar el signo del valor.
 *   - Usar el tercero para desempatar (encendido por defecto).
 *   - Usar la descripción para desempatar (apagado por defecto).
 * Además muestra una sugerencia cuando solo uno de los archivos tiene
 * valores negativos.
 *
 * Los cambios se guardan en `store.data.settings` y se avisa con "settings".
 */
(function () {
  "use strict";

  const C = window.Conciliador;
  const { $, clamp, formatMoney } = C.utils;
  const { store, config } = C;

  /** Guarda un ajuste y avisa a los demás módulos. */
  function setSetting(name, value) {
    store.data.settings[name] = value;
    store.emit("settings");
  }

  /** Lee un campo numérico y lo limita a [min, max]; si no es número usa `fallback`. */
  function readNumber(input, min, max, fallback) {
    const n = parseFloat(input.value);
    return clamp(isFinite(n) ? n : fallback, min, max);
  }

  /** Dibuja los botones rápidos del ajuste de valor. */
  function renderPresets() {
    $("#amount-presets").innerHTML = config.amountPresets
      .map(
        (v) =>
          `<button type="button" class="chip" data-amount="${v}" aria-pressed="false">` +
          (v === 0 ? "Exacto" : formatMoney(v)) +
          `</button>`
      )
      .join("");
  }

  /** Refleja el estado en los campos (valores y botón rápido activo). */
  function syncControls() {
    const s = store.data.settings;
    $("#tol-days").value = s.dayTolerance;
    $("#tol-amount").value = s.amountTolerance;
    $("#ignore-sign").checked = s.ignoreSign;
    $("#use-party").checked = s.useParty;
    $("#use-description").checked = s.useDescription;
    document.querySelectorAll("[data-amount]").forEach((b) =>
      b.setAttribute("aria-pressed", String(parseFloat(b.dataset.amount) === s.amountTolerance))
    );
  }

  /** Sugerencia si solo un archivo trae valores negativos. */
  function renderHint() {
    const el = $("#hint");
    const { ext, mov, settings } = store.data;
    const hasNegative = (rows) => rows.some((r) => r.amount < 0);
    const mismatch = ext.rows.length && mov.rows.length && hasNegative(ext.rows) !== hasNegative(mov.rows);

    if (!mismatch || settings.ignoreSign) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.innerHTML =
      "<span>Solo uno de los archivos tiene valores negativos. Si uno guarda los egresos como positivos, " +
      'ignora el signo para compararlos.</span><button type="button" class="btn btn-primary" id="hint-fix">Ignorar el signo</button>';
    $("#hint-fix").addEventListener("click", () => setSetting("ignoreSign", true));
  }

  function init() {
    const { maxDayTolerance, maxAmountTolerance } = config.limits;
    renderPresets();

    const days = $("#tol-days");
    days.addEventListener("change", () => setSetting("dayTolerance", Math.round(readNumber(days, 0, maxDayTolerance, 0))));
    $("#days-minus").addEventListener("click", () =>
      setSetting("dayTolerance", clamp(store.data.settings.dayTolerance - 1, 0, maxDayTolerance))
    );
    $("#days-plus").addEventListener("click", () =>
      setSetting("dayTolerance", clamp(store.data.settings.dayTolerance + 1, 0, maxDayTolerance))
    );

    const amount = $("#tol-amount");
    amount.addEventListener("change", () => setSetting("amountTolerance", readNumber(amount, 0, maxAmountTolerance, 0)));
    $("#amount-presets").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-amount]");
      if (chip) setSetting("amountTolerance", parseFloat(chip.dataset.amount));
    });

    $("#ignore-sign").addEventListener("change", (e) => setSetting("ignoreSign", e.target.checked));
    $("#use-party").addEventListener("change", (e) => setSetting("useParty", e.target.checked));
    $("#use-description").addEventListener("change", (e) => setSetting("useDescription", e.target.checked));

    store.on("settings", () => {
      syncControls();
      renderHint();
    });
    store.on("sides", renderHint);

    syncControls();
    renderHint();
  }

  C.settings = { init };
})();
