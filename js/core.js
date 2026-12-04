/**
 * core.js — Núcleo del sistema de módulos.
 *
 * Cada funcionalidad vive en su propio archivo dentro de js/modules/ y se
 * registra aquí con AC.register(nombre, funcionInit). main.js ejecuta todos
 * los módulos; si uno falla, se reporta en consola y el resto sigue funcionando.
 *
 * Se usan scripts clásicos (no "type=module") a propósito: así el sitio
 * funciona abriendo index.html con doble clic, sin necesidad de servidor.
 */
(function (win) {
  'use strict';

  const registry = [];

  win.AC = {
    /** Configuración global (se completa en config.js). */
    config: {},

    /**
     * Registra un módulo.
     * @param {string} name  Nombre descriptivo (se usa en mensajes de error).
     * @param {Function} init Función que se ejecuta una vez al iniciar.
     */
    register(name, init) {
      registry.push({ name, init });
    },

    /** Ejecuta todos los módulos registrados, aislando los errores. */
    start() {
      registry.forEach(({ name, init }) => {
        try {
          init();
        } catch (error) {
          console.error('[AC] El módulo "' + name + '" falló:', error);
        }
      });
    },
  };
})(window);
