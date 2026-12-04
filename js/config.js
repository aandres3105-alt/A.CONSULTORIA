/**
 * config.js — Ajustes editables del sitio.
 *
 * formEndpoint:
 *   - Vacío ('')  -> el formulario abre el correo del visitante (mailto) con el
 *                    mensaje ya redactado. Funciona sin backend.
 *   - Con URL     -> el formulario envía los datos por POST (JSON) a ese servicio
 *                    (por ejemplo Formspree: 'https://formspree.io/f/xxxxxxx').
 *
 * toEmail: correo que recibe los mensajes en el modo mailto.
 */
window.AC.config = {
  formEndpoint: '',
  toEmail: 'contacto@aconsultoria.co', // EDITAR: correo real de la firma
};
