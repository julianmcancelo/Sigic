/* ==========================================================================
   SiGIC — Interactividad de Landing Page Editorial
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Detección automática y dinámica de la URL de la plataforma (Local vs Producción)
  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const APP_URL = isLocal ? 'http://localhost:3000' : (window.location.origin.includes('sigic.com.ar') ? 'https://app.sigic.com.ar' : `${window.location.origin}/app`);

  // Actualizar automáticamente todos los enlaces dinámicos con data-app-link o clase
  document.querySelectorAll('[data-app-link]').forEach(el => {
    el.href = APP_URL;
  });

  // 1. Navbar sticky transparente al hacer scroll
  const navbar = document.getElementById('navbar');
  const handleScroll = () => {
    if (!navbar) return;
    navbar.classList.toggle('is-scrolled', window.scrollY > 20);
  };
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  // Menú móvil
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      navLinks.classList.toggle('is-open', !expanded);
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navToggle.setAttribute('aria-expanded', 'false');
        navLinks.classList.remove('is-open');
      });
    });
  }

  // 2. Hero carousel crossfade cada 5 segundos (respetando prefers-reduced-motion)
  const slides = document.querySelectorAll('.hero-slide');
  if (slides.length > 1 && !prefersReducedMotion) {
    let currentSlide = 0;
    setInterval(() => {
      slides[currentSlide].classList.remove('is-active');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add('is-active');
    }, 5000);
  }

  // 3. Simulación de estado Offline / Sincronizado cada 3 segundos
  const statusBar = document.getElementById('offlineStatusBar');
  const statusText = document.getElementById('offlineStatusText');
  if (statusBar && statusText && !prefersReducedMotion) {
    let isOnline = true;
    setInterval(() => {
      isOnline = !isOnline;
      if (isOnline) {
        statusBar.classList.remove('is-offline');
        statusBar.classList.add('is-online');
        statusBar.querySelector('.status-dot').textContent = '●';
        statusText.textContent = 'Sincronizado · hace un momento';
      } else {
        statusBar.classList.remove('is-online');
        statusBar.classList.add('is-offline');
        statusBar.querySelector('.status-dot').textContent = '○';
        statusText.textContent = 'Sin conexión · 14 ingresos guardados';
      }
    }, 3000);
  }

  // 4. Dashboard Interactivo (Tabs con UI real HTML/CSS, sin fotos)
  const tabData = {
    ceremonias: {
      metrics: [
        { label: 'Ceremonia activa', value: 'Colación 2026', sub: 'Auditorio Beltrán · 18:30 hs' },
        { label: 'Egresados confirmados', value: '148 / 162', sub: '91% de asistencia confirmada' },
        { label: 'Acompañantes', value: '412', sub: 'Butacas asignadas' }
      ],
      html: `
        <table class="dash-table">
          <thead>
            <tr><th>Ceremonia</th><th>Fecha y hora</th><th>Sede</th><th>Aforo</th><th>Estado</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>Colación de Grado 2026</strong></td><td>12 Dic · 18:30 hs</td><td>Auditorio Beltrán</td><td>560 / 580</td><td><span class="dash-pill is-ok">ACTIVA</span></td></tr>
            <tr><td><strong>Colación Analista de Sistemas</strong></td><td>18 Dic · 19:00 hs</td><td>Salón Belgrano 1191</td><td>210 / 240</td><td><span class="dash-pill is-brand">PROGRAMADA</span></td></tr>
            <tr><td><strong>Colación 2025</strong></td><td>14 Dic 2025</td><td>Auditorio Beltrán</td><td>540 / 540</td><td><span class="dash-pill is-muted">FINALIZADA</span></td></tr>
          </tbody>
        </table>`
    },
    egresados: {
      metrics: [
        { label: 'Padrón importado', value: '162 egresados', sub: 'Tec. Sup. en Analista de Sistemas' },
        { label: 'Invitaciones OTP', value: '100% enviadas', sub: 'Acceso sin contraseña' },
        { label: 'Credenciales QR', value: '148 emitidas', sub: 'Pase grupal activo' }
      ],
      html: `
        <table class="dash-table">
          <thead>
            <tr><th>Egresado</th><th>DNI</th><th>Carrera</th><th>Acompañantes</th><th>Estado</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>Echeverría, Martín</strong></td><td>41.209.882</td><td>Analista de Sistemas</td><td>3 registrados</td><td><span class="dash-pill is-ok">CONFIRMADO</span></td></tr>
            <tr><td><strong>Gómez, Valentina</strong></td><td>42.518.104</td><td>Analista de Sistemas</td><td>2 registrados</td><td><span class="dash-pill is-ok">CONFIRMADO</span></td></tr>
            <tr><td><strong>Sosa, Lucas</strong></td><td>40.887.319</td><td>Analista de Sistemas</td><td>2 registrados</td><td><span class="dash-pill is-brand">ACEPTADO</span></td></tr>
            <tr><td><strong>Ferreyra, Sofía</strong></td><td>43.012.445</td><td>Analista de Sistemas</td><td>Pendiente</td><td><span class="dash-pill is-muted">INVITADO</span></td></tr>
          </tbody>
        </table>`
    },
    anfiteatro: {
      metrics: [
        { label: 'Capacidad total', value: '580 butacas', sub: '12 filas · 3 sectores' },
        { label: 'Ocupación actual', value: '96%', sub: 'Egresados y acompañantes' },
        { label: 'Entregadores', value: '18 docentes', sub: 'Asignados por carrera' }
      ],
      html: `
        <div class="dash-seats-wrap">
          <div class="ui-stage">ESCENARIO · AUDITORIO INSTITUTO BELTRÁN</div>
          <div class="dash-seats-grid">
            <span class="seat is-vip">A1</span><span class="seat is-vip">A2</span><span class="seat is-taken">A3</span><span class="seat is-taken">A4</span><span class="seat is-taken">A5</span><span class="seat is-taken">A6</span><span class="seat is-vip">A7</span><span class="seat is-vip">A8</span><span class="seat is-taken">A9</span><span class="seat is-free">A10</span>
            <span class="seat is-taken">B1</span><span class="seat is-taken">B2</span><span class="seat is-taken">B3</span><span class="seat is-taken">B4</span><span class="seat is-free">B5</span><span class="seat is-free">B6</span><span class="seat is-taken">B7</span><span class="seat is-taken">B8</span><span class="seat is-taken">B9</span><span class="seat is-taken">B10</span>
            <span class="seat is-taken">C1</span><span class="seat is-taken">C2</span><span class="seat is-free">C3</span><span class="seat is-taken">C4</span><span class="seat is-taken">C5</span><span class="seat is-taken">C6</span><span class="seat is-free">C7</span><span class="seat is-free">C8</span><span class="seat is-taken">C9</span><span class="seat is-taken">C10</span>
          </div>
          <div class="ui-legend">
            <span><i class="dot-vip"></i> Egresado</span>
            <span><i class="dot-taken"></i> Acompañante asignado</span>
            <span><i class="dot-free"></i> Butaca libre</span>
          </div>
        </div>`
    },
    porteria: {
      metrics: [
        { label: 'Ingresos validados', value: '124 / 148', sub: 'Lectura QR promedio: 0.8s' },
        { label: 'Acompañantes en sala', value: '356', sub: 'Validación grupal en puerta' },
        { label: 'Modo offline', value: 'Activo', sub: 'Respaldo local automático' }
      ],
      html: `
        <table class="dash-table">
          <thead>
            <tr><th>Hora</th><th>Egresado</th><th>DNI</th><th>Grupo</th><th>Control</th></tr>
          </thead>
          <tbody>
            <tr><td>18:14 hs</td><td><strong>Echeverría, Martín</strong></td><td>41.209.882</td><td>Egresado + 3</td><td><span class="dash-pill is-ok">INGRESÓ</span></td></tr>
            <tr><td>18:12 hs</td><td><strong>Gómez, Valentina</strong></td><td>42.518.104</td><td>Egresado + 2</td><td><span class="dash-pill is-ok">INGRESÓ</span></td></tr>
            <tr><td>18:09 hs</td><td><strong>Pereyra, Tomás</strong></td><td>40.119.550</td><td>Egresado + 4</td><td><span class="dash-pill is-ok">INGRESÓ</span></td></tr>
            <tr><td>18:05 hs</td><td><strong>Acosta, Camila</strong></td><td>42.771.203</td><td>Egresado + 2</td><td><span class="dash-pill is-ok">INGRESÓ</span></td></tr>
          </tbody>
        </table>`
    }
  };

  const tabButtons = document.querySelectorAll('.tab-btn');
  const dashboardContent = document.getElementById('dashboardContent');
  const dashboardView = document.getElementById('dashboardView');

  const renderDashboardTab = (key) => {
    const data = tabData[key];
    if (!data || !dashboardContent) return;

    const metricCards = dashboardContent.querySelectorAll('.metric-card');
    data.metrics.forEach((m, idx) => {
      if (!metricCards[idx]) return;
      metricCards[idx].querySelector('.metric-label').textContent = m.label;
      metricCards[idx].querySelector('.metric-value').textContent = m.value;
      metricCards[idx].querySelector('.metric-sub').textContent = m.sub;
    });

    if (dashboardView) {
      dashboardView.innerHTML = data.html;
    }
  };

  if (tabButtons.length && dashboardContent) {
    renderDashboardTab('ceremonias');
    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.tab;
        if (!tabData[key]) return;

        tabButtons.forEach((b) => {
          b.classList.remove('is-active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-selected', 'true');

        renderDashboardTab(key);
        dashboardContent.setAttribute('aria-labelledby', btn.id);
      });
    });
  }

  // 5. Formulario accesible con validación post-interacción
  const contactForm = document.getElementById('contactForm');
  const formFeedback = document.getElementById('formFeedback');
  if (contactForm && formFeedback) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const inputs = contactForm.querySelectorAll('input[required]');
      let isValid = true;

      inputs.forEach((input) => {
        const valid = input.checkValidity();
        input.setAttribute('aria-invalid', String(!valid));
        if (!valid) isValid = false;
      });

      if (!isValid) {
        formFeedback.textContent = 'Revisá los campos marcados antes de enviar.';
        return;
      }

      const nombre = contactForm.querySelector('#nombre').value.trim();
      formFeedback.textContent = `¡Gracias, ${nombre}! Recibimos tu solicitud. El equipo de SiGIC te contactará a la brevedad.`;
      contactForm.reset();
      inputs.forEach((input) => input.removeAttribute('aria-invalid'));
    });
  }

  // 6. Scroll-reveal escalonado de alto impacto
  const revealTargets = document.querySelectorAll(
    '.organ-header, .organ-visual, .organ-zone, .feature-card, .caso-display-card, .devices-card-layout, .diff-slider-wrapper, .web-mockup, .faq-item, .cta-banner'
  );

  if (!prefersReducedMotion && 'IntersectionObserver' in window && revealTargets.length) {
    revealTargets.forEach(el => el.classList.add('reveal'));
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealTargets.forEach((el, index) => {
      // Retraso escalonado sutil para elementos contiguos (como tarjetas)
      if (el.classList.contains('organ-zone') || el.classList.contains('feature-card') || el.classList.contains('faq-item')) {
        el.style.transitionDelay = `${(index % 4) * 80}ms`;
      }
      revealObserver.observe(el);
    });
  } else {
    revealTargets.forEach(el => el.classList.remove('reveal'));
  }

  // 7. Typed Annotation (Efecto máquina de escribir para la sección de dispositivos)
  const typedAnnotations = document.querySelectorAll('[data-typed-annotation]');
  if (!prefersReducedMotion && 'IntersectionObserver' in window && typedAnnotations.length) {
    const typeObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        typeObserver.unobserve(entry.target);
        const visual = entry.target.querySelector('[data-typed-visual]');
        if (!visual) return;

        const phrase = visual.textContent.trim();
        const letters = Array.from(phrase);
        let cursor = 0;
        entry.target.setAttribute('data-typing', '');
        visual.textContent = '';

        const typeChar = () => {
          if (cursor === letters.length) {
            visual.textContent = phrase;
            entry.target.removeAttribute('data-typing');
            return;
          }
          const letter = letters[cursor++];
          visual.textContent += letter;
          const delay = /[,.]/.test(letter) ? 180 : letter === ' ' ? 70 : 42 + (cursor % 4) * 8;
          setTimeout(typeChar, delay);
        };
        setTimeout(typeChar, 120);
      });
    }, { threshold: 0.6 });

    typedAnnotations.forEach((ann) => typeObserver.observe(ann));
  }

  // 8. Selector Interactivo de Dispositivos (Celular / Tablet / Notebook)
  // Medidas matemáticas calibradas al 100% sobre los marcos ultra-clean
  const deviceFramesData = [
    {
      id: 'phone',
      name: 'telefono-clean',
      cap: 300,
      ratio: '490 / 993',
      top: '0%',
      left: '0%',
      width: '100%',
      inset: '2.216% 5.510% 2.316% 5.510%',
      radius: '38px',
      tabParam: 'porteria'
    },
    {
      id: 'tablet',
      name: 'tablet-clean',
      cap: 640,
      ratio: '925 / 647',
      top: '0%',
      left: '0%',
      width: '100%',
      inset: '4.791% 3.459% 4.791% 3.459%',
      radius: '22px',
      tabParam: 'anfiteatro'
    },
    {
      id: 'notebook',
      name: 'notebook-clean',
      cap: 780,
      ratio: '1004 / 642',
      top: '0%',
      left: '0%',
      width: '100%',
      inset: '3.115% 7.371% 23.676% 7.371%',
      radius: '8px',
      tabParam: 'padron'
    }
  ];

  const deviceTabs = [...document.querySelectorAll('.device-btn')];
  const devicePanel = document.querySelector('#device-stage');
  const deviceViewport = document.querySelector('.device-viewport');
  const deviceFrameImg = document.querySelector('.device-overlay-frame');

  let currentDeviceIdx = 0;
  let requestedDeviceIdx = 0;
  let deviceMotion = null;

  function applyDeviceFrame(index) {
    if (!deviceViewport || !deviceFrameImg) return;
    const frame = deviceFramesData[index];

    deviceViewport.style.setProperty('--cap', `${frame.cap}px`);
    deviceViewport.style.setProperty('--device-ratio', frame.ratio);
    deviceViewport.style.setProperty('--frame-top', frame.top);
    deviceViewport.style.setProperty('--frame-left', frame.left);
    deviceViewport.style.setProperty('--frame-width', frame.width);
    deviceViewport.style.setProperty('--screen-inset', frame.inset);
    deviceViewport.style.setProperty('--screen-radius', frame.radius);

    deviceFrameImg.src = `assets/${frame.name}.webp`;
    deviceFrameImg.onerror = () => {
      deviceFrameImg.src = `assets/${frame.name}.png`;
    };

    // Sincronizar la vista interna del iframe según el dispositivo seleccionado:
    // Celular => Muestra 'SiGIC Accesos' (app oficial de portería Flutter)
    // Tablet / Notebook => Muestra el Dashboard real de SiGIC
    const screenIframe = document.querySelector('.screen-surface iframe');
    if (screenIframe && screenIframe.contentWindow) {
      try {
        screenIframe.contentWindow.postMessage({
          type: 'SET_DEVICE_MODE',
          device: frame.id
        }, '*');
      } catch (e) {}
    }

    if (devicePanel) {
      devicePanel.setAttribute('aria-labelledby', deviceTabs[index]?.id || '');
    }

    deviceTabs.forEach((tab, i) => {
      tab.classList.toggle('is-active', i === index);
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });

    currentDeviceIdx = index;
  }

  async function switchDevice(index) {
    if (index === requestedDeviceIdx) return;
    requestedDeviceIdx = index;
    deviceMotion?.cancel();

    if (prefersReducedMotion || index === currentDeviceIdx || !deviceViewport) {
      applyDeviceFrame(index);
      return;
    }

    const direction = index > currentDeviceIdx ? 1 : -1;
    const exitAnim = deviceViewport.animate(
      [
        { opacity: 1, transform: 'translateX(0)' },
        { opacity: 0, transform: `translateX(${-direction * 60}px)` }
      ],
      { duration: 160, fill: 'forwards', easing: 'ease-in' }
    );

    deviceMotion = exitAnim;
    const finished = await exitAnim.finished.then(() => true).catch(() => false);
    if (!finished || deviceMotion !== exitAnim) return;

    applyDeviceFrame(index);
    exitAnim.cancel();

    deviceMotion = deviceViewport.animate(
      [
        { opacity: 0, transform: `translateX(${direction * 60}px)` },
        { opacity: 1, transform: 'translateX(0)' }
      ],
      { duration: 240, easing: 'ease-out' }
    );
  }

  if (deviceTabs.length && deviceViewport) {
    applyDeviceFrame(0);
    deviceTabs.forEach((tab, i) => {
      tab.addEventListener('click', () => switchDevice(i));
    });
  }

  // 9. Casos de Uso Institucionales estilo Visor Sur GIS
  const topTabs = document.querySelectorAll('.caso-top-tab');
  const casoPillBadge = document.getElementById('casoPillBadge');
  const casoPillText = document.getElementById('casoPillText');
  const casoHeroTitle = document.getElementById('casoHeroTitle');
  const casoHeroTagline = document.getElementById('casoHeroTagline');
  const casoHeroDesc = document.getElementById('casoHeroDesc');
  const btnCasoPrimary = document.getElementById('btnCasoPrimary');
  const btnCasoSecondary = document.getElementById('btnCasoSecondary');
  const casoWindowBeltranTitle = document.getElementById('casoWindowBeltranTitle');
  const casoWindowMode = document.getElementById('casoWindowMode');
  const casoWindowCanvas = document.getElementById('casoWindowCanvas');
  const casoCaptionText = document.getElementById('casoCaptionText');
  const feature1Title = document.getElementById('feature1Title');
  const feature1Desc = document.getElementById('feature1Desc');
  const feature2Title = document.getElementById('feature2Title');
  const feature2Desc = document.getElementById('feature2Desc');
  const feature3Title = document.getElementById('feature3Title');
  const feature3Desc = document.getElementById('feature3Desc');
  const noteBoldLabel = document.getElementById('noteBoldLabel');
  const noteTextContent = document.getElementById('noteTextContent');
  const btnCopyDemoLink = document.getElementById('btnCopyDemoLink');

  const institutionsData = {
    beltran: {
      pill: 'Colación activa · Demo en vivo',
      title: 'Caso Beltrán',
      tagline: 'La colación institucional del Instituto Beltrán, en tiempo real.',
      desc: 'Explorá la ceremonia configurada con asignación de butacas, egresados con DNI, tokens OTP y validación de credenciales QR en portería.',
      primaryBtnText: 'Abrir SiGIC Beltrán ↗',
      primaryBtnHref: APP_URL,
      secondaryBtnText: 'Ver flujo de colación ↗',
      secondaryBtnHref: 'manual.html',
      windowTitle: 'SiGIC Beltrán',
      windowMode: 'Consola Operativa en Vivo',
      caption: 'Distribución oficial y panel de colación · Instituto Beltrán',
      f1T: 'Padrón y DNI verificado',
      f1D: '162 egresados oficiales con legajo y validación automática de asignaturas cumplidas.',
      f2T: 'Anfiteatro y Butacas',
      f2D: 'Aforo de 580 asientos con sectores para graduados, familiares y mesa académica.',
      f3T: 'Pase Digital Cifrado',
      f3D: 'Acceso grupal con código QR dinámico y sincronización de actas 100% offline.',
      noteBold: 'Caso Beltrán en vivo',
      noteText: 'El sistema opera en producción conectando secretaría académica con el equipo de control de accesos.',
      html: `
        <div class="visor-beltran-pro" style="background:#07101e; border-radius:12px; overflow:hidden; border:1px solid rgba(255,255,255,0.08); box-shadow:0 20px 40px rgba(0,0,0,0.6);">
          <!-- Mini Sub-Navbar interactiva del visor -->
          <div style="background:#0b192e; padding:10px 14px; border-bottom:1px solid rgba(255,255,255,0.08); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#10b981; box-shadow:0 0 10px #10b981;"></span>
              <strong style="color:#ffffff; font-size:12px; font-weight:800; letter-spacing:0.02em;">Colación Beltrán 2026</strong>
              <span style="background:rgba(2,132,199,0.25); color:#38bdf8; border:1px solid rgba(56,189,248,0.3); font-size:9.5px; padding:2px 7px; border-radius:4px; font-weight:700;">EN CURSO</span>
            </div>
            <div style="display:flex; gap:6px;">
              <button class="btn-subview is-active" id="btnViewPlano" style="background:#0284c7; color:#fff; border:none; padding:5px 12px; border-radius:6px; font-size:11px; font-weight:700; cursor:pointer;">Plano Anfiteatro</button>
              <button class="btn-subview" id="btnViewPadron" style="background:rgba(255,255,255,0.06); color:#cbd5e1; border:1px solid rgba(255,255,255,0.1); padding:5px 12px; border-radius:6px; font-size:11px; font-weight:600; cursor:pointer;">Padrón Oficial</button>
              <button class="btn-subview" id="btnViewCredencial" style="background:rgba(255,255,255,0.06); color:#cbd5e1; border:1px solid rgba(255,255,255,0.1); padding:5px 12px; border-radius:6px; font-size:11px; font-weight:600; cursor:pointer;">Pase Digital QR</button>
            </div>
          </div>

          <!-- Contenido dinámico del visor con capturas reales e interfaces fotorrealistas -->
          <div id="subviewContainer" style="padding:14px; min-height:280px;">
            <!-- VISTA 1: CAPTURA REAL DEL PLANO DEL ANFITEATRO -->
            <div id="subviewPlano" style="display:block;">
              <div style="position:relative; border-radius:10px; overflow:hidden; border:1px solid rgba(255,255,255,0.1); background:#020617; box-shadow:0 8px 24px rgba(0,0,0,0.5);">
                <img src="diseno_anfiteatro.png" alt="Plano de Asientos Oficial Auditorio Beltrán" style="width:100%; height:auto; max-height:230px; object-fit:cover; display:block; filter:contrast(1.05) saturate(1.1);" />
                
                <!-- Overlay badge interactivo sobre la foto real -->
                <div style="position:absolute; bottom:10px; left:10px; right:10px; background:rgba(7,16,30,0.92); backdrop-filter:blur(8px); border:1px solid rgba(255,255,255,0.15); border-radius:8px; padding:8px 12px; display:flex; justify-content:space-between; align-items:center;">
                  <div>
                    <span style="color:#38bdf8; font-size:11px; font-weight:800; display:block;">AUDITORIO BELTRÁN · 580 BUTACAS</span>
                    <strong style="color:#ffffff; font-size:12px;">Echeverría, Martín · Fila A (Butaca 4)</strong>
                  </div>
                  <span style="background:#10b981; color:#fff; font-size:9.5px; font-weight:800; padding:3px 8px; border-radius:4px;">162/162 OCUPADAS</span>
                </div>
              </div>
            </div>

            <!-- VISTA 2: CAPTURA REAL DE GESTIÓN DE GRADUADOS -->
            <div id="subviewPadron" style="display:none;">
              <div style="position:relative; border-radius:10px; overflow:hidden; border:1px solid rgba(255,255,255,0.1); background:#020617; box-shadow:0 8px 24px rgba(0,0,0,0.5);">
                <img src="gestion_graduados.png" alt="Padrón Oficial de Egresados SiGIC" style="width:100%; height:auto; max-height:230px; object-fit:cover; object-position:top; display:block;" />
                
                <div style="position:absolute; bottom:10px; left:10px; right:10px; background:rgba(7,16,30,0.92); backdrop-filter:blur(8px); border:1px solid rgba(255,255,255,0.15); border-radius:8px; padding:8px 12px; display:flex; justify-content:space-between; align-items:center;">
                  <div>
                    <span style="color:#34d399; font-size:11px; font-weight:800; display:block;">PADRÓN SINCRONIZADO CON EXCEL</span>
                    <strong style="color:#ffffff; font-size:12px;">162 Egresados cargados con DNI y Legajo</strong>
                  </div>
                  <span style="background:#0284c7; color:#fff; font-size:9.5px; font-weight:800; padding:3px 8px; border-radius:4px;">IMPORTACIÓN OK</span>
                </div>
              </div>
            </div>

            <!-- VISTA 3: CAPTURA REAL DE CREDENCIAL DIGITAL -->
            <div id="subviewCredencial" style="display:none;">
              <div style="position:relative; border-radius:10px; overflow:hidden; border:1px solid rgba(255,255,255,0.1); background:#020617; box-shadow:0 8px 24px rgba(0,0,0,0.5); text-align:center;">
                <img src="credencial_digital.png" alt="Credencial Digital con QR Institucional" style="width:100%; height:auto; max-height:230px; object-fit:contain; background:#07101e; display:block; margin:0 auto; padding:8px 0;" />
                
                <div style="position:absolute; bottom:10px; left:10px; right:10px; background:rgba(7,16,30,0.92); backdrop-filter:blur(8px); border:1px solid rgba(255,255,255,0.15); border-radius:8px; padding:8px 12px; display:flex; justify-content:space-between; align-items:center;">
                  <div>
                    <span style="color:#38bdf8; font-size:11px; font-weight:800; display:block;">PASE DIGITAL GRUPAL</span>
                    <strong style="color:#ffffff; font-size:12px;">QR Seguro con Hash de Validación Offline</strong>
                  </div>
                  <span style="background:#10b981; color:#fff; font-size:9.5px; font-weight:800; padding:3px 8px; border-radius:4px;">VÁLIDO 100%</span>
                </div>
              </div>
            </div>
          </div>
        </div>`
    },
    utn: {
      pill: 'Sede Regional · Operativo Masivo',
      title: 'Caso UTN',
      tagline: 'Acreditación y gestión de múltiples facultades y carreras de ingeniería.',
      desc: 'Centralizá cohortes masivas de graduados de distintas especialidades, sincronizando múltiples puertas de acceso sin colas ni planillas de papel.',
      primaryBtnText: 'Ver despliegue UTN ↗',
      primaryBtnHref: '#contacto',
      secondaryBtnText: 'Solicitar cotización ↗',
      secondaryBtnHref: '#contacto',
      windowTitle: 'SiGIC UTN · Sede Regional',
      windowMode: 'Operativo Multi-Puerta',
      caption: 'Monitoreo de flujo y pases QR por puerta en tiempo real',
      f1T: 'Filtrado por Especialidad',
      f1D: 'Segmentá por Ingeniería en Sistemas, Mecánica, Química o Electrónica en una sola ceremonia.',
      f2T: 'Acceso por Puertas Múltiples',
      f2D: 'Asigná torniquetes y accesos diferenciados para autoridades, graduados y familiares.',
      f3T: 'Cierre de Actas Instantáneo',
      f3D: 'Generá al término del acto el informe oficial de asistencia y entrega de títulos firmado digitalmente.',
      noteBold: 'Uso universitario',
      noteText: 'Diseñado para eventos de alta concurrencia de más de 1.500 asistentes con validación offline continua.',
      html: `
        <div style="background:#071324; border-radius:10px; padding:16px; border:1px solid rgba(255,255,255,0.08);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <strong style="color:#ffffff; font-size:0.88rem;">Operativo de Acreditación Simultánea · Puertas A, B y C</strong>
            <span style="font-family:var(--font-mono); font-size:0.75rem; color:#34d399; background:rgba(16,185,129,0.15); padding:3px 8px; border-radius:4px;">TIEMPO MEDIO: 0.7s</span>
          </div>
          <table class="dash-table" style="font-size:0.82rem; margin:0;">
            <thead><tr><th>Punto de Control</th><th>Especialidad</th><th>Acreditados</th><th>Capacidad</th><th>Estado</th></tr></thead>
            <tbody>
              <tr><td><strong>Puerta 1 (Principal)</strong></td><td>Ing. en Sistemas</td><td>310 / 320</td><td>97%</td><td><span class="dash-pill is-ok">FLUIDO</span></td></tr>
              <tr><td><strong>Puerta 2 (Norte)</strong></td><td>Ing. Mecánica / Química</td><td>245 / 260</td><td>94%</td><td><span class="dash-pill is-ok">FLUIDO</span></td></tr>
              <tr><td><strong>Puerta 3 (Autoridades)</strong></td><td>Docentes y Entregadores</td><td>42 / 42</td><td>100%</td><td><span class="dash-pill is-ok">COMPLETO</span></td></tr>
            </tbody>
          </table>
        </div>`
    },
    unla: {
      pill: 'Actos por Turnos · Control Integral',
      title: 'Caso UNLa',
      tagline: 'Coordinación de actos escalonados y rotación de anfiteatro.',
      desc: 'Administrá turnos continuos con reseteo automático de butacas y acreditación instantánea de nuevos contingentes entre ceremonias.',
      primaryBtnText: 'Ver solución UNLa ↗',
      primaryBtnHref: '#contacto',
      secondaryBtnText: 'Pedir demo ↗',
      secondaryBtnHref: '#contacto',
      windowTitle: 'SiGIC UNLa · Aula Magna',
      windowMode: 'Rotación por Turnos 10:00 / 15:00 / 18:30 hs',
      caption: 'Cronograma dinámico y habilitación progresiva de credenciales QR',
      f1T: 'Turnos Escalonados',
      f1D: 'Habilitá el ingreso de cada turno 45 minutos antes sin solapamiento de acompañantes en el hall.',
      f2T: 'Despacho de Diplomas',
      f2D: 'Orden estricto de llamada al estrado sincronizado con la pantalla del presentador y locutor.',
      f3T: 'Pase Grupal Inteligente',
      f3D: 'Un solo código QR acredita al egresado y a todos sus invitados autorizados en el turno.',
      noteBold: 'Uso en campus',
      noteText: 'Permite llevar a cabo hasta 3 actos diarios en la misma sala con auditoría total de ocupación.',
      html: `
        <div style="background:#071324; border-radius:10px; padding:16px; border:1px solid rgba(255,255,255,0.08);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <strong style="color:#ffffff; font-size:0.88rem;">Rotación de Turnos · Aula Magna Bicentenario</strong>
            <span style="font-family:var(--font-mono); font-size:0.75rem; color:#38bdf8; background:rgba(2,132,199,0.2); padding:3px 8px; border-radius:4px;">TURNO 2 EN CURSO</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px;">
            <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); padding:10px; border-radius:6px;">
              <small style="color:#94a3b8; font-size:10px;">TURNO 1 (10:00 hs)</small>
              <div style="font-weight:700; color:#a7f3d0; font-size:13px; margin:4px 0;">Finalizado con éxito</div>
              <span style="font-size:11px; color:#64748b;">180 títulos entregados</span>
            </div>
            <div style="background:rgba(2,132,199,0.15); border:1px solid rgba(56,189,248,0.4); padding:10px; border-radius:6px;">
              <small style="color:#7dd3fc; font-size:10px;">TURNO 2 (15:00 hs)</small>
              <div style="font-weight:800; color:#38bdf8; font-size:13px; margin:4px 0;">En desarrollo (Activo)</div>
              <span style="font-size:11px; color:#cbd5e1;">Acreditación al 98%</span>
            </div>
            <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); padding:10px; border-radius:6px;">
              <small style="color:#94a3b8; font-size:10px;">TURNO 3 (18:30 hs)</small>
              <div style="font-weight:700; color:#cbd5e1; font-size:13px; margin:4px 0;">Padrón listo</div>
              <span style="font-size:11px; color:#64748b;">Ingreso habilitará 17:45</span>
            </div>
          </div>
        </div>`
    },
    unlz: {
      pill: 'Anfiteatro Central · Pases QR',
      title: 'Caso UNLZ',
      tagline: 'Gestión masiva de anfiteatro al aire libre y pases familiares.',
      desc: 'Solución integral de asignación de asientos y pases digitales con control perimetral para ceremonias multitudinarias en predios universitarios.',
      primaryBtnText: 'Ver caso UNLZ ↗',
      primaryBtnHref: '#contacto',
      secondaryBtnText: 'Consultar ↗',
      secondaryBtnHref: '#contacto',
      windowTitle: 'SiGIC UNLZ · Anfiteatro Central',
      windowMode: 'Control Perimetral y Accesos',
      caption: 'Aforo extendido y verificación de tickets digitales sin conexión celular',
      f1T: 'Aforo Extendido',
      f1D: 'Mapeo de grandes superficies con delimitación de sectores VIP, graduados e invitados generales.',
      f2T: 'QR Grupal Intransferible',
      f2D: 'Protección contra duplicados y reingresos no autorizados mediante hashes temporales.',
      f3T: 'Integración Beltrán Sync',
      f3D: 'Importación directa desde SIU Guaraní o planillas Excel de secretaría académica.',
      noteBold: 'Uso en predio',
      noteText: 'Funciona en auditorios y espacios abiertos donde la señal 4G suele colapsar durante el acto.',
      html: `
        <div style="background:#071324; border-radius:10px; padding:16px; border:1px solid rgba(255,255,255,0.08);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <strong style="color:#ffffff; font-size:0.88rem;">Anfiteatro Abierto · Control de Aforo</strong>
            <span style="font-family:var(--font-mono); font-size:0.75rem; color:#34d399; background:rgba(16,185,129,0.15); padding:3px 8px; border-radius:4px;">1.420 ASISTENTES</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px;">
            <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); padding:8px; border-radius:6px; text-align:center;">
              <span style="font-size:10px; color:#94a3b8; display:block;">SECTOR A</span>
              <strong style="font-size:15px; color:#38bdf8;">100%</strong>
              <small style="font-size:9.5px; color:#64748b; display:block;">Graduados</small>
            </div>
            <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); padding:8px; border-radius:6px; text-align:center;">
              <span style="font-size:10px; color:#94a3b8; display:block;">SECTOR B</span>
              <strong style="font-size:15px; color:#ffffff;">96%</strong>
              <small style="font-size:9.5px; color:#64748b; display:block;">Familias</small>
            </div>
            <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); padding:8px; border-radius:6px; text-align:center;">
              <span style="font-size:10px; color:#94a3b8; display:block;">SECTOR C</span>
              <strong style="font-size:15px; color:#ffffff;">91%</strong>
              <small style="font-size:9.5px; color:#64748b; display:block;">Invitados</small>
            </div>
            <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); padding:8px; border-radius:6px; text-align:center;">
              <span style="font-size:10px; color:#94a3b8; display:block;">AUTORIDADES</span>
              <strong style="font-size:15px; color:#34d399;">100%</strong>
              <small style="font-size:9.5px; color:#64748b; display:block;">Mesa académica</small>
            </div>
          </div>
        </div>`
    }
  };

  const renderInstitutionCase = (instKey) => {
    const data = institutionsData[instKey];
    if (!data) return;

    if (casoPillText) casoPillText.textContent = data.pill;
    if (casoHeroTitle) casoHeroTitle.textContent = data.title;
    if (casoHeroTagline) casoHeroTagline.textContent = data.tagline;
    if (casoHeroDesc) casoHeroDesc.textContent = data.desc;

    if (btnCasoPrimary) {
      btnCasoPrimary.textContent = data.primaryBtnText;
      btnCasoPrimary.setAttribute('href', data.primaryBtnHref);
    }
    if (btnCasoSecondary) {
      btnCasoSecondary.querySelector('span').textContent = data.secondaryBtnText;
      btnCasoSecondary.setAttribute('href', data.secondaryBtnHref);
    }

    if (casoWindowBeltranTitle) casoWindowBeltranTitle.textContent = data.windowTitle;
    if (casoWindowMode) casoWindowMode.textContent = data.windowMode;
    if (casoCaptionText) casoCaptionText.textContent = data.caption;

    if (feature1Title) feature1Title.textContent = data.f1T;
    if (feature1Desc) feature1Desc.textContent = data.f1D;
    if (feature2Title) feature2Title.textContent = data.f2T;
    if (feature2Desc) feature2Desc.textContent = data.f2D;
    if (feature3Title) feature3Title.textContent = data.f3T;
    if (feature3Desc) feature3Desc.textContent = data.f3D;

    if (noteBoldLabel) noteBoldLabel.textContent = data.noteBold;
    if (noteTextContent) noteTextContent.textContent = data.noteText;

    if (casoWindowCanvas) {
      casoWindowCanvas.innerHTML = data.html;
      bindBeltranSubviews();
      bindSeatClicks();
    }
  };

  function bindBeltranSubviews() {
    const btnPlano = document.getElementById('btnViewPlano');
    const btnPadron = document.getElementById('btnViewPadron');
    const btnCredencial = document.getElementById('btnViewCredencial');
    const subPlano = document.getElementById('subviewPlano');
    const subPadron = document.getElementById('subviewPadron');
    const subCredencial = document.getElementById('subviewCredencial');

    if (!btnPlano || !subPlano) return;

    const activateSubview = (activeBtn, activeSub) => {
      [btnPlano, btnPadron, btnCredencial].forEach((b) => {
        if (!b) return;
        b.style.background = 'rgba(255,255,255,0.06)';
        b.style.color = '#cbd5e1';
      });
      activeBtn.style.background = '#0284c7';
      activeBtn.style.color = '#ffffff';

      [subPlano, subPadron, subCredencial].forEach((s) => {
        if (!s) return;
        s.style.display = 'none';
      });
      activeSub.style.display = 'block';
    };

    btnPlano.addEventListener('click', () => activateSubview(btnPlano, subPlano));
    if (btnPadron && subPadron) btnPadron.addEventListener('click', () => activateSubview(btnPadron, subPadron));
    if (btnCredencial && subCredencial) btnCredencial.addEventListener('click', () => activateSubview(btnCredencial, subCredencial));
  }

  topTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const instKey = tab.dataset.institution;
      if (!institutionsData[instKey]) return;

      topTabs.forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');

      renderInstitutionCase(instKey);
    });
  });

  if (topTabs.length) {
    renderInstitutionCase('beltran');
  }

  function bindSeatClicks() {
    const seats = document.querySelectorAll('.c-seat');
    seats.forEach((seat) => {
      seat.addEventListener('click', () => {
        seats.forEach((s) => s.style.background = '#087fbd');
        seat.style.background = '#38bdf8';
        seat.style.color = '#0b1324';
      });
    });
  }

  if (btnCopyDemoLink) {
    btnCopyDemoLink.addEventListener('click', () => {
      navigator.clipboard.writeText(APP_URL).then(() => {
        btnCopyDemoLink.querySelector('span').textContent = '¡Copiado!';
        setTimeout(() => {
          btnCopyDemoLink.querySelector('span').textContent = 'Copiar enlace';
        }, 2000);
      });
    });
  }

  // Interacción del celular real en la sección 'Sin señal, igual anda'
  const btnScanAgain = document.getElementById('btnScanAgain');
  const toastOfflineScan = document.getElementById('toastOfflineScan');
  if (btnScanAgain && toastOfflineScan) {
    btnScanAgain.addEventListener('click', () => {
      toastOfflineScan.style.display = 'block';
      setTimeout(() => {
        toastOfflineScan.style.display = 'none';
      }, 2400);
    });
  }

  // 10. Slider Interactivo Antes y Después (Sin SiGIC vs Con SiGIC)
  const diffSliderWrap = document.getElementById('diffSliderWrap');
  const diffBeforeLayer = document.getElementById('diffBeforeLayer');
  const diffHandle = document.getElementById('diffHandle');

  if (diffSliderWrap && diffBeforeLayer && diffHandle) {
    let isDragging = false;

    const updateSliderPosition = (clientX) => {
      const rect = diffSliderWrap.getBoundingClientRect();
      let offsetX = clientX - rect.left;
      if (offsetX < 0) offsetX = 0;
      if (offsetX > rect.width) offsetX = rect.width;

      const percentage = (offsetX / rect.width) * 100;
      diffBeforeLayer.style.width = `${percentage}%`;
      diffHandle.style.left = `${percentage}%`;
    };

    const startDrag = (e) => {
      isDragging = true;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      updateSliderPosition(clientX);
    };

    const doDrag = (e) => {
      if (!isDragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      updateSliderPosition(clientX);
    };

    const stopDrag = () => {
      isDragging = false;
    };

    diffSliderWrap.addEventListener('mousedown', startDrag);
    window.addEventListener('mousemove', doDrag);
    window.addEventListener('mouseup', stopDrag);

    diffSliderWrap.addEventListener('touchstart', startDrag, { passive: true });
    window.addEventListener('touchmove', doDrag, { passive: true });
    window.addEventListener('touchend', stopDrag);
  }

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    revealTargets.forEach((el, i) => {
      el.classList.add('reveal');
      el.style.transitionDelay = `${(i % 3) * 80}ms`;
    });

    if (noteEl) {
      noteEl.textContent = '';
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');

          if (entry.target.classList.contains('offline-box') && noteEl && !noteTyped) {
            noteTyped = true;
            noteEl.classList.add('is-typing');
            let idx = 0;
            const typeTimer = setInterval(() => {
              idx += 1;
              noteEl.textContent = noteFullText.slice(0, idx);
              if (idx >= noteFullText.length) {
                clearInterval(typeTimer);
                setTimeout(() => noteEl.classList.remove('is-typing'), 1200);
              }
            }, 42);
          }

          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.14 }
    );

    revealTargets.forEach((el) => observer.observe(el));
  }
});
