/**
 * contact-form.js — Validación y envío del formulario de contacto.
 *
 * Flujo:
 *  1. Valida cada campo (al salir del campo y al enviar) con mensajes claros.
 *  2. Ignora el envío si el campo trampa "web" (honeypot) viene lleno (bots).
 *  3. Si AC.config.formEndpoint tiene URL -> envía JSON por POST (fetch).
 *     Si está vacío -> abre el cliente de correo (mailto) con el mensaje listo.
 *
 * Marcado esperado: <form data-contact-form> con campos name="nombre", "email",
 * "telefono", "servicio", "mensaje", "consentimiento", y un
 * <p data-form-status> para los avisos. Cada error se pinta en
 * [data-error-for="<campo>"].
 */
AC.register('contact-form', () => {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;

  const status = form.querySelector('[data-form-status]');
  const submitButton = form.querySelector('[type="submit"]');

  // Reglas: devuelven true si el valor es válido, o el texto del error.
  const rules = {
    nombre: (v) => v.trim().length >= 3 || 'Escribe tu nombre completo.',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Escribe un correo válido.',
    telefono: (v) => v.trim() === '' || /^[0-9+()\s-]{7,20}$/.test(v.trim()) || 'Revisa el número de teléfono.',
    servicio: (v) => v !== '' || 'Elige el servicio que necesitas.',
    mensaje: (v) => v.trim().length >= 10 || 'Cuéntanos un poco más (mínimo 10 caracteres).',
  };

  const setError = (name, message) => {
    const field = form.elements[name];
    const slot = form.querySelector('[data-error-for="' + name + '"]');
    if (slot) slot.textContent = message;
    if (field) field.setAttribute('aria-invalid', message ? 'true' : 'false');
  };

  const validateField = (name) => {
    const result = rules[name](form.elements[name].value);
    setError(name, result === true ? '' : result);
    return result === true;
  };

  const validateConsent = () => {
    const ok = form.elements.consentimiento.checked;
    setError('consentimiento', ok ? '' : 'Debes aceptar el tratamiento de tus datos para continuar.');
    return ok;
  };

  const showStatus = (message, type) => {
    status.textContent = message;
    status.className = 'form__status' + (type ? ' is-' + type : '');
  };

  // Validación en vivo
  Object.keys(rules).forEach((name) => {
    const field = form.elements[name];
    field.addEventListener('blur', () => validateField(name));
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') validateField(name);
    });
  });

  const sendByEndpoint = async (data) => {
    const response = await fetch(AC.config.formEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
  };

  const sendByMailto = (data) => {
    const subject = 'Consulta web: ' + data.servicio;
    const body = [
      'Nombre: ' + data.nombre,
      'Correo: ' + data.email,
      'Teléfono: ' + (data.telefono || 'No indicado'),
      'Servicio: ' + data.servicio,
      '',
      data.mensaje,
    ].join('\n');

    window.location.href =
      'mailto:' + AC.config.toEmail +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showStatus('', '');

    const validity = Object.keys(rules).map(validateField);
    validity.push(validateConsent());

    if (validity.includes(false)) {
      const firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      showStatus('Revisa los campos marcados e inténtalo de nuevo.', 'error');
      return;
    }

    // Honeypot: un bot rellena el campo oculto. Fingimos éxito y no enviamos nada.
    if (form.elements.web.value) {
      showStatus('¡Gracias! Recibimos tu mensaje.', 'ok');
      form.reset();
      return;
    }

    const data = {
      nombre: form.elements.nombre.value.trim(),
      email: form.elements.email.value.trim(),
      telefono: form.elements.telefono.value.trim(),
      servicio: form.elements.servicio.value,
      mensaje: form.elements.mensaje.value.trim(),
    };

    submitButton.disabled = true;

    try {
      if (AC.config.formEndpoint) {
        await sendByEndpoint(data);
        showStatus('¡Gracias! Recibimos tu mensaje y te responderemos pronto.', 'ok');
      } else {
        sendByMailto(data);
        showStatus('Se abrió tu correo con el mensaje listo. Solo falta pulsar «Enviar».', 'ok');
      }
      form.reset();
    } catch (error) {
      console.error('[AC] Error al enviar el formulario:', error);
      showStatus('No pudimos enviar el mensaje. Inténtalo otra vez o escríbenos directamente por correo.', 'error');
    } finally {
      submitButton.disabled = false;
    }
  });
});
