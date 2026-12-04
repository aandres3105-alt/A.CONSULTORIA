/**
 * nav.js — Comportamiento del encabezado.
 *  1. Sombra del header al hacer scroll.
 *  2. Barra de progreso de lectura.
 *  3. Menú móvil (abrir/cerrar, tecla Esc, cierre al elegir un enlace).
 *  4. Scrollspy: resalta el enlace de la sección visible.
 *
 * Marcado esperado: [data-header], [data-progress], [data-nav-toggle],
 * [data-nav-menu] y enlaces con [data-nav-link].
 */
AC.register('nav', () => {
  const header = document.querySelector('[data-header]');
  if (!header) return;

  // 3. Menú móvil
  const toggle = document.querySelector('[data-nav-toggle]');
  const menu = document.querySelector('[data-nav-menu]');

  if (toggle && menu) {
    const setOpen = (open) => {
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('nav-open', open);
    };

    window.matchMedia('(min-width: 900px)').addEventListener('change', () => setOpen(false));
    toggle.addEventListener('click', () => {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    menu.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setOpen(false);
    });
  }

  // 4. Scrollspy (solo enlaces internos "#seccion")
  const links = Array.from(document.querySelectorAll('[data-nav-link][href^="#"]'));
  if (!links.length || !('IntersectionObserver' in window)) return;

  const linkById = {};
  links.forEach((link) => {
    linkById[link.getAttribute('href').slice(1)] = link;
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => link.classList.remove('is-active'));
        linkById[entry.target.id].classList.add('is-active');
      });
    },
    { rootMargin: '-45% 0px -50% 0px' } // activa la sección que cruza el centro de la pantalla
  );

  Object.keys(linkById).forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
});
