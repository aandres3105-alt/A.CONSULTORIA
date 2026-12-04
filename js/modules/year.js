/**
 * year.js — Inserta el año actual en el pie de página: <span data-year></span>
 */
AC.register('year', () => {
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
});
