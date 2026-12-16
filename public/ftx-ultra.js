/* FACHA TECHNOLOGY — FTX / ULTRA REBUILD v7
   Reorganiza la carcasa y la navegación sin reemplazar los módulos ni sus controladores.
   Los IDs, formularios, cálculos, almacenamiento y flujos de impresión originales se conservan. */
(() => {
  'use strict';

  const MODULES = {
    diagnostico: {
      title: 'Diagnóstico IA · ChatGPT',
      subtitle: 'OpenAI GPT investiga el modelo con búsqueda web y propone pruebas de banco.',
      group: 'TALLER / DIAGNÓSTICO', icon: 'fa-stethoscope'
    },
    tickets: {
      title: 'Tickets y Cobro',
      subtitle: 'Registra equipos, cotiza servicios, administra anticipos y controla entregas.',
      group: 'TALLER / OPERACIONES', icon: 'fa-file-invoice-dollar'
    },
    musica: {
      title: 'Garantías de Música',
      subtitle: 'Prepara comprobantes de memorias musicales y condiciones de garantía.',
      group: 'SERVICIOS', icon: 'fa-music'
    },
    camara: {
      title: 'Recepción Fotográfica',
      subtitle: 'Documenta el estado físico del equipo al recibirlo y al entregarlo.',
      group: 'TALLER / EVIDENCIA', icon: 'fa-camera'
    },
    facturas: {
      title: 'Comprobantes internos',
      subtitle: 'Emite y consulta documentos administrativos de servicios; no son CFDI.',
      group: 'CLIENTES / ADMINISTRACIÓN', icon: 'fa-file-invoice'
    },
    lealtad: {
      title: 'Programa de Lealtad',
      subtitle: 'Administra tarjetas de clientes, visitas y recompensas.',
      group: 'CLIENTES / FIDELIZACIÓN', icon: 'fa-award'
    },
    impresiones: {
      title: 'Impresiones y Copias',
      subtitle: 'Calcula precios, registra cobros y emite comprobantes independientes.',
      group: 'SERVICIOS / IMPRESIÓN', icon: 'fa-print'
    },
    pilas: {
      title: 'Panel Pilas / Excel',
      subtitle: 'Consulta archivos de gestión y referencias técnicas de baterías.',
      group: 'HERRAMIENTAS', icon: 'fa-table'
    },
    'qr-generar': {
      title: 'Generar código QR',
      subtitle: 'Crea identificadores QR para asociar equipos con sus datos de recepción.',
      group: 'HERRAMIENTAS / IDENTIFICACIÓN', icon: 'fa-qrcode'
    },
    'qr-escanear': {
      title: 'Escanear llegada',
      subtitle: 'Recupera los datos de un equipo mediante su código QR.',
      group: 'HERRAMIENTAS / RECEPCIÓN', icon: 'fa-expand'
    },
    datos: {
      title: 'Centro de Datos y Respaldos',
      subtitle: 'Protege los registros locales y exporta reportes del taller.',
      group: 'ADMINISTRACIÓN / SEGURIDAD', icon: 'fa-database'
    }
  };

  const QUICK_LINKS = [
    ['diagnostico', 'Diagnóstico IA', 'Buscar y verificar fallas', 'fa-stethoscope', '01'],
    ['tickets', 'Nuevo ticket', 'Registrar y cotizar un equipo', 'fa-file-invoice-dollar', '02'],
    ['camara', 'Recepción con fotos', 'Guardar evidencia visual', 'fa-camera', '03'],
    ['impresiones', 'Impresiones y copias', 'Calcular y emitir comprobante', 'fa-print', '04'],
    ['facturas', 'Comprobantes internos', 'Documentos de servicio', 'fa-file-invoice', '05'],
    ['lealtad', 'Clientes frecuentes', 'Tarjetas y recompensas', 'fa-award', '06'],
    ['datos', 'Centro de datos', 'Respaldos y reportes', 'fa-database', '07']
  ];

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function getNavItem(viewId) {
    return $(`.sidebar li[data-ftx-view="${CSS.escape(viewId)}"]`);
  }

  function setPageHeader(viewId, titleOverride) {
    const info = MODULES[viewId];
    const title = $('#titulo-seccion');
    const subtitle = $('#ftx-page-subtitle');
    const eyebrow = $('#ftx-page-eyebrow');
    const nextTitle = titleOverride || (info ? info.title : 'Command Center');
    const nextSubtitle = info ? info.subtitle : 'Todas las herramientas del taller en un solo centro de operaciones.';
    const nextEyebrow = info ? `FACHA / ${info.group}` : 'FACHA TECHNOLOGY / OPERATIONS';
    // Evita realimentar el MutationObserver cuando el texto ya es el correcto.
    if (title && title.textContent !== nextTitle) title.textContent = nextTitle;
    if (subtitle && subtitle.textContent !== nextSubtitle) subtitle.textContent = nextSubtitle;
    if (eyebrow && eyebrow.textContent !== nextEyebrow) eyebrow.textContent = nextEyebrow;
  }

  function setActiveNav(viewId) {
    $$('.sidebar li').forEach(item => item.classList.toggle('activo', item.dataset.ftxView === viewId || (viewId === 'home' && item.dataset.ftxHome === 'true')));
  }

  function showHome() {
    $$('.vista').forEach(view => view.classList.remove('activa'));
    const home = $('#ftx-home');
    if (home) home.hidden = false;
    document.body.dataset.ftxPage = 'home';
    setActiveNav('home');
    setPageHeader('home', 'Command Center');
    const folio = $('#badge-folio');
    if (folio) folio.style.display = 'none';
    const main = $('.contenido');
    if (main) main.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openModule(viewId) {
    const navItem = getNavItem(viewId);
    if (typeof window.cambiarVista === 'function') {
      window.cambiarVista(viewId, navItem || null);
    } else {
      const view = $(`#vista-${CSS.escape(viewId)}`);
      if (!view) return;
      $$('.vista').forEach(node => node.classList.remove('activa'));
      view.classList.add('activa');
      setActiveNav(viewId);
    }
    document.body.dataset.ftxPage = viewId;
    const home = $('#ftx-home');
    if (home) home.hidden = true;
    setPageHeader(viewId);
    const main = $('.contenido');
    if (main) main.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function makeBrand(sidebar) {
    const logo = $('.brand-logo', sidebar);
    const name = $('h2', sidebar);
    if (!logo || !name) return;
    const formerSubtitle = name.nextElementSibling;
    if (formerSubtitle && formerSubtitle.tagName === 'DIV') formerSubtitle.remove();

    const brand = document.createElement('div');
    brand.className = 'ftx-brand';
    const mark = document.createElement('div');
    mark.className = 'ftx-brand-mark';
    mark.appendChild(logo);
    const copy = document.createElement('div');
    copy.className = 'ftx-brand-copy';
    name.className = 'ftx-brand-name';
    const sub = document.createElement('span');
    sub.className = 'ftx-brand-caption';
    sub.textContent = 'TECHNOLOGY WORKSPACE';
    copy.append(name, sub);
    brand.append(mark, copy);

    const status = document.createElement('div');
    status.className = 'ftx-sidebar-status';
    status.innerHTML = '<span class="ftx-led"></span><span><b>WORKSPACE READY</b><small>11 herramientas integradas</small></span><span class="ftx-status-code">FTX / 07</span>';

    const search = document.createElement('label');
    search.className = 'ftx-nav-search';
    search.innerHTML = '<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input id="ftx-module-search" type="search" placeholder="Buscar módulo..." autocomplete="off" aria-label="Buscar módulo"><kbd>/</kbd>';

    const navHeading = document.createElement('div');
    navHeading.className = 'ftx-nav-heading';
    navHeading.innerHTML = '<span>NAVEGACIÓN</span><span class="ftx-nav-heading-line"></span>';

    const footer = document.createElement('div');
    footer.className = 'ftx-side-footer';
    footer.innerHTML = '<div class="ftx-avatar">FS</div><div class="ftx-user-copy"><b>Facha Samsito</b><small>Administrador del taller</small></div><span class="ftx-user-presence" title="Interfaz activa"></span>';

    const ul = $('ul', sidebar);
    if (!ul) return;
    const originalItems = $$(':scope > li', ul);
    const sectionLabels = new Map([[0, 'TALLER'], [4, 'CLIENTES Y SERVICIOS'], [7, 'HERRAMIENTAS'], [10, 'ADMINISTRACIÓN']]);

    originalItems.forEach((item, index) => {
      const raw = item.getAttribute('onclick') || '';
      const match = raw.match(/cambiarVista\(['"]([^'"]+)['"]/);
      const viewId = match ? match[1] : '';
      item.dataset.ftxView = viewId;
      item.classList.add('ftx-nav-item');
      const icon = $('i', item);
      const label = item.textContent.trim();
      item.replaceChildren();
      if (icon) item.appendChild(icon);
      const text = document.createElement('span');
      text.className = 'ftx-nav-text';
      text.textContent = label;
      const arrow = document.createElement('span');
      arrow.className = 'ftx-nav-arrow';
      arrow.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>';
      item.append(text, arrow);
      item.setAttribute('tabindex', '0');
      item.setAttribute('role', 'button');
      item.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); item.click(); }
      });
    });

    sectionLabels.forEach((label, index) => {
      const target = originalItems[index];
      if (!target) return;
      const section = document.createElement('li');
      section.className = 'ftx-nav-section';
      section.setAttribute('aria-hidden', 'true');
      section.textContent = label;
      ul.insertBefore(section, target);
    });

    const home = document.createElement('li');
    home.className = 'ftx-nav-item ftx-home-nav';
    home.dataset.ftxHome = 'true';
    home.setAttribute('role', 'button');
    home.setAttribute('tabindex', '0');
    home.innerHTML = '<i class="fa-solid fa-cubes-stacked" aria-hidden="true"></i><span class="ftx-nav-text">Command Center</span><span class="ftx-nav-arrow"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></span>';
    home.addEventListener('click', showHome);
    home.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); showHome(); }
    });
    ul.insertBefore(home, ul.firstChild);

    // Reorganiza el rail por completo, conservando los nodos originales de navegación.
    sidebar.replaceChildren(brand, status, search, navHeading, ul, footer);
    search.querySelector('input').addEventListener('input', filterNavigation);
    search.querySelector('input').addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        const first = $$('.ftx-nav-item[data-ftx-view]', ul).find(item => !item.hidden);
        if (first) first.click();
      }
    });
    search.querySelector('input').addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.target.value = ''; filterNavigation(); event.target.blur(); }
    });
  }

  function filterNavigation() {
    const field = $('#ftx-module-search');
    const query = field ? field.value.trim().toLocaleLowerCase('es') : '';
    const ul = $('.sidebar ul');
    if (!ul) return;
    $$('.ftx-nav-item[data-ftx-view]', ul).forEach(item => {
      item.hidden = !!query && !item.textContent.toLocaleLowerCase('es').includes(query);
    });
    $$('.ftx-nav-section', ul).forEach(section => {
      let next = section.nextElementSibling;
      let visible = false;
      while (next && !next.classList.contains('ftx-nav-section')) {
        if (next.classList.contains('ftx-nav-item') && !next.hidden) visible = true;
        next = next.nextElementSibling;
      }
      section.hidden = !!query && !visible;
    });
  }

  function makeHeader(main) {
    const header = $(':scope > header', main);
    if (!header) return;
    header.classList.add('ftx-topbar');
    const title = $('#titulo-seccion', header);
    const folio = $('#badge-folio', header);
    const titleStack = document.createElement('div');
    titleStack.className = 'ftx-title-stack';
    const eyebrow = document.createElement('div');
    eyebrow.className = 'ftx-page-eyebrow';
    eyebrow.id = 'ftx-page-eyebrow';
    eyebrow.textContent = 'FACHA / OPERATIONS';
    const subtitle = document.createElement('p');
    subtitle.className = 'ftx-page-subtitle';
    subtitle.id = 'ftx-page-subtitle';
    subtitle.textContent = 'Todas las herramientas del taller en un solo centro de operaciones.';
    if (title) titleStack.append(eyebrow, title, subtitle);

    const tools = document.createElement('div');
    tools.className = 'ftx-topbar-tools';
    const clock = document.createElement('div');
    clock.className = 'ftx-clock-block';
    clock.innerHTML = '<span class="ftx-clock-label">LOCAL TIME</span><strong id="ftx-clock">--:--</strong><small id="ftx-date">Cargando fecha...</small>';
    const status = document.createElement('div');
    status.className = 'ftx-online-status';
    status.innerHTML = '<span class="ftx-led"></span><span><b>OPERATIVO</b><small>Interfaz local</small></span>';
    const quick = document.createElement('button');
    quick.type = 'button';
    quick.className = 'ftx-top-action';
    quick.innerHTML = '<i class="fa-solid fa-plus" aria-hidden="true"></i><span>Nuevo ticket</span>';
    quick.addEventListener('click', () => openModule('tickets'));
    tools.append(clock, status, quick);
    if (folio) tools.appendChild(folio);
    header.replaceChildren(titleStack, tools);
  }

  function makeHome(main) {
    if ($('#ftx-home')) return;
    const home = document.createElement('section');
    home.id = 'ftx-home';
    home.className = 'ftx-home';
    home.setAttribute('aria-label', 'Centro de operaciones');
    home.innerHTML = `
      <section class="ftx-hero">
        <div class="ftx-hero-copy">
          <div class="ftx-hero-chip"><span class="ftx-led"></span> SYSTEM READY <span class="ftx-chip-divider">/</span> WORKSPACE 07</div>
          <div class="ftx-hero-overline">EL FUTURO DE TU TALLER EMPIEZA AQUÍ</div>
          <h2>Tu taller.<br><span>Sin límites.</span></h2>
          <p>Diagnóstico, recepción, reparación, cobro y atención al cliente conectados en un solo centro de operaciones.</p>
          <div class="ftx-hero-actions">
            <button type="button" class="ftx-primary-action" data-ftx-open="diagnostico"><i class="fa-solid fa-robot"></i> Iniciar diagnóstico <i class="fa-solid fa-arrow-right"></i></button>
            <button type="button" class="ftx-secondary-action" data-ftx-open="tickets"><i class="fa-solid fa-file-circle-plus"></i> Crear ticket</button>
          </div>
          <div class="ftx-hero-footline"><span>FACHA TECHNOLOGY</span><span>REPAIR OPERATIONS PLATFORM</span><span>BUILD 07.26</span></div>
        </div>
        <div class="ftx-hero-art" aria-hidden="true">
          <div class="ftx-orbit ftx-orbit-a"></div><div class="ftx-orbit ftx-orbit-b"></div><div class="ftx-orbit ftx-orbit-c"></div>
          <div class="ftx-orbit-core"><div class="ftx-core-inner"><i class="fa-solid fa-microchip"></i><b>FTX</b><small>CORE SYSTEM</small></div></div>
          <div class="ftx-orbit-node ftx-node-a"><i class="fa-solid fa-bolt"></i></div>
          <div class="ftx-orbit-node ftx-node-b"><i class="fa-solid fa-network-wired"></i></div>
          <div class="ftx-orbit-node ftx-node-c"><i class="fa-solid fa-shield-halved"></i></div>
          <div class="ftx-art-caption"><span>CORE</span><b>CONNECTED</b><span class="ftx-led"></span></div>
        </div>
      </section>

      <section class="ftx-live-kpis" aria-label="Indicadores del taller">
        <article><span class="ftx-kpi-icon"><i class="fa-solid fa-screwdriver-wrench"></i></span><div><small>ÓRDENES ABIERTAS</small><strong id="ftx-kpi-open">0</strong></div></article>
        <article><span class="ftx-kpi-icon"><i class="fa-solid fa-box"></i></span><div><small>LISTAS PARA ENTREGA</small><strong id="ftx-kpi-ready">0</strong></div></article>
        <article><span class="ftx-kpi-icon"><i class="fa-solid fa-wallet"></i></span><div><small>SALDO POR COBRAR</small><strong id="ftx-kpi-balance">$0.00</strong></div></article>
        <article><span class="ftx-kpi-icon"><i class="fa-solid fa-print"></i></span><div><small>COBROS DE COPIAS</small><strong id="ftx-kpi-print">0</strong></div></article>
      </section>

      <div class="ftx-home-section-head"><div><span class="ftx-section-kicker">ACCESO DIRECTO</span><h2>¿Qué vamos a hacer hoy?</h2><p>Abre una herramienta y continúa con tu flujo de trabajo.</p></div><span class="ftx-section-index">01 <i></i> 03</span></div>
      <div class="ftx-launch-grid">
        ${QUICK_LINKS.map(([id, title, desc, icon, number]) => `
          <button type="button" class="ftx-launch-card" data-ftx-open="${id}">
            <span class="ftx-launch-number">${number}</span><span class="ftx-launch-icon"><i class="fa-solid ${icon}"></i></span>
            <span class="ftx-launch-copy"><b>${title}</b><small>${desc}</small></span><span class="ftx-launch-arrow"><i class="fa-solid fa-arrow-up-right"></i></span>
          </button>`).join('')}
      </div>

      <div class="ftx-bottom-grid">
        <section class="ftx-flow-panel">
          <div class="ftx-panel-title"><div><span class="ftx-section-kicker">FLUJO DE SERVICIO</span><h3>De la recepción a la entrega</h3></div><i class="fa-solid fa-diagram-project"></i></div>
          <div class="ftx-flow-steps">
            <div class="ftx-flow-step"><span>01</span><i class="fa-solid fa-stethoscope"></i><b>Diagnosticar</b><small>Identificar la falla</small></div>
            <div class="ftx-flow-connector"></div>
            <div class="ftx-flow-step"><span>02</span><i class="fa-solid fa-clipboard-list"></i><b>Registrar</b><small>Crear el ticket</small></div>
            <div class="ftx-flow-connector"></div>
            <div class="ftx-flow-step"><span>03</span><i class="fa-solid fa-screwdriver-wrench"></i><b>Resolver</b><small>Documentar el servicio</small></div>
            <div class="ftx-flow-connector"></div>
            <div class="ftx-flow-step"><span>04</span><i class="fa-solid fa-box-open"></i><b>Entregar</b><small>Cerrar la atención</small></div>
          </div>
        </section>
        <section class="ftx-tools-panel">
          <div class="ftx-panel-title"><div><span class="ftx-section-kicker">UTILIDADES</span><h3>Herramientas rápidas</h3></div><i class="fa-solid fa-cubes"></i></div>
          <button type="button" class="ftx-tool-link" data-ftx-open="pilas"><span class="ftx-tool-icon"><i class="fa-solid fa-battery-full"></i></span><span><b>Panel Pilas / Excel</b><small>Registros y referencias</small></span><i class="fa-solid fa-arrow-up-right-from-square"></i></button>
          <button type="button" class="ftx-tool-link" data-ftx-open="qr-generar"><span class="ftx-tool-icon"><i class="fa-solid fa-qrcode"></i></span><span><b>Generar código QR</b><small>Identificación de equipos</small></span><i class="fa-solid fa-arrow-up-right-from-square"></i></button>
          <button type="button" class="ftx-tool-link" data-ftx-open="qr-escanear"><span class="ftx-tool-icon"><i class="fa-solid fa-expand"></i></span><span><b>Escanear llegada</b><small>Recuperar datos del equipo</small></span><i class="fa-solid fa-arrow-up-right-from-square"></i></button>
          <button type="button" class="ftx-tool-link" data-ftx-open="datos"><span class="ftx-tool-icon"><i class="fa-solid fa-database"></i></span><span><b>Centro de datos</b><small>Respaldos y reportes</small></span><i class="fa-solid fa-arrow-up-right-from-square"></i></button>
        </section>
      </div>
      <footer class="ftx-home-footer"><span>FTX / FACHA TECHNOLOGY</span><span>DISEÑADO PARA OPERACIONES REALES</span><span>11 MÓDULOS · 2 FLUJOS DE IMPRESIÓN</span></footer>
    `;
    const firstView = $('.vista', main);
    if (firstView) main.insertBefore(home, firstView);
    else main.appendChild(home);
    $$('[data-ftx-open]', home).forEach(button => button.addEventListener('click', () => openModule(button.dataset.ftxOpen)));
  }

  function updateDashboardMetrics() {
    try {
      const tickets = JSON.parse(localStorage.getItem('facha_tickets') || '[]');
      const prints = JSON.parse(localStorage.getItem('facha_print_history') || '[]');
      const terminal = new Set(['Entregado', 'Cancelado']);
      const open = tickets.filter(t => !terminal.has(t.estado || 'Recibido')).length;
      const ready = tickets.filter(t => t.estado === 'Listo para entrega').length;
      const balance = tickets.reduce((sum, t) => sum + Math.max(0, Number(t.saldo) || 0), 0);
      const values = {
        '#ftx-kpi-open': String(open),
        '#ftx-kpi-ready': String(ready),
        '#ftx-kpi-balance': '$' + balance.toLocaleString('es-MX', {minimumFractionDigits:2, maximumFractionDigits:2}),
        '#ftx-kpi-print': String(prints.length)
      };
      Object.entries(values).forEach(([selector, value]) => { const node = $(selector); if (node) node.textContent = value; });
    } catch (error) { console.warn('No se pudieron actualizar los indicadores locales.', error); }
  }

  function updateClock() {
    const now = new Date();
    const clock = $('#ftx-clock');
    const date = $('#ftx-date');
    if (clock) clock.textContent = now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    if (date) date.textContent = now.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  }

  function syncActiveModule() {
    const active = $('.vista.activa[id^="vista-"]');
    if (!active) return;
    const viewId = active.id.replace(/^vista-/, '');
    const home = $('#ftx-home');
    if (home) home.hidden = true;
    document.body.dataset.ftxPage = viewId;
    setActiveNav(viewId);
    setPageHeader(viewId);
  }

  function bindKeyboardShortcut() {
    document.addEventListener('keydown', event => {
      const target = event.target;
      const typing = target && (target.matches('input, textarea, select') || target.isContentEditable);
      if (event.key === '/' && !typing) {
        event.preventDefault();
        const search = $('#ftx-module-search');
        if (search) search.focus();
      }
      if (event.altKey && event.key.toLowerCase() === 'h') {
        event.preventDefault();
        showHome();
      }
    });
  }

  function init() {
    const app = $('.app-container');
    const sidebar = $('.sidebar');
    const main = $('main.contenido');
    if (!app || !sidebar || !main || document.body.classList.contains('ftx-ultra')) return;
    document.body.classList.add('ftx-ultra');
    app.classList.add('ftx-shell');
    sidebar.classList.add('ftx-rail');
    main.classList.add('ftx-workspace');

    makeBrand(sidebar);
    makeHeader(main);
    makeHome(main);
    bindKeyboardShortcut();
    updateClock();
    updateDashboardMetrics();
    window.addEventListener('facha:data-updated', updateDashboardMetrics);
    window.setInterval(updateClock, 30000);

    const observer = new MutationObserver(() => syncActiveModule());
    $$('.vista').forEach(view => observer.observe(view, { attributes: true, attributeFilter: ['class'] }));
    const title = $('#titulo-seccion');
    if (title) observer.observe(title, { childList: true, characterData: true, subtree: true });

    // El acceso inicial es un dashboard real; los módulos originales siguen accesibles desde el rail.
    showHome();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
