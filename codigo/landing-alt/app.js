document.addEventListener('DOMContentLoaded', () => {
  // 1. Enlaces dinámicos (Local vs Producción)
  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const APP_URL = isLocal
    ? 'http://localhost:3000'
    : (window.location.origin.includes('sigic.com.ar') ? 'https://app.sigic.com.ar' : `${window.location.origin}/app`);

  document.querySelectorAll('[data-app-link]').forEach((el) => {
    el.href = APP_URL;
  });

  // 2. Toggle Light / Dark Mode
  const html = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const savedTheme = localStorage.getItem('sigic_alt_theme');
  if (savedTheme === 'dark' || savedTheme === 'light') {
    html.setAttribute('data-site-theme', savedTheme);
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = html.getAttribute('data-site-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-site-theme', next);
      localStorage.setItem('sigic_alt_theme', next);
    });
  }

  // 3. Header scroll hairline
  const header = document.getElementById('siteHeader');
  window.addEventListener('scroll', () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
  }, { passive: true });

  // 4. Simulador interactivo en Hero
  const demoCommands = [
    { text: 'Echeverría Martín · Fila A · +3 acompañantes', name: 'Echeverría, Martín', sub: 'Analista de Sistemas · 3 acompañantes', seat: 'Butaca A4', color: '#c8e39b', icon: '✓' },
    { text: 'Gómez Valentina · Confirmada · +2 familiares', name: 'Gómez, Valentina', sub: 'Confirmó asistencia · 2 acompañantes', seat: 'Butaca A5', color: '#f4a6c0', icon: '★' },
    { text: 'Sosa Lucas · Pase grupal validado en puerta', name: 'Sosa, Lucas', sub: 'Ingreso acreditado · Puerta A', seat: 'Butaca B1', color: '#e9d27a', icon: '⚡' },
    { text: 'Ferreyra Sofía · Eligió docente entregador', name: 'Ferreyra, Sofía', sub: 'Prof. García · 2 acompañantes', seat: 'Butaca B4', color: '#d9c2f0', icon: '🎓' }
  ];
  let cmdIdx = 0;
  const typedCommand = document.getElementById('typedCommand');
  const demoSendBtn = document.getElementById('demoSendBtn');
  const demoFeedRows = document.getElementById('demoFeedRows');

  if (demoSendBtn && demoFeedRows && typedCommand) {
    demoSendBtn.addEventListener('click', () => {
      cmdIdx = (cmdIdx + 1) % demoCommands.length;
      const item = demoCommands[cmdIdx];
      typedCommand.textContent = item.text;

      const row = document.createElement('div');
      row.className = 'feed-row';
      row.innerHTML = `
        <div class="feed-row-left">
          <span class="row-badge" style="--c: ${item.color};">${item.icon}</span>
          <div>
            <div class="row-title">${item.name}</div>
            <div class="row-sub">${item.sub}</div>
          </div>
        </div>
        <span class="row-right tabular">${item.seat}</span>
      `;
      demoFeedRows.prepend(row);
      if (demoFeedRows.children.length > 3) {
        demoFeedRows.lastElementChild.remove();
      }
    });
  }

  // 5. Story Chapters + Sticky Phone + Floating Callouts
  const chaptersData = [
    {
      glowA: 'rgba(56, 189, 248, 0.46)',
      glowB: 'rgba(8, 127, 189, 0.38)',
      left: { icon: '✓', color: '#34d399', text: '162 egresados importados' },
      right: { icon: '⚡', color: '#38bdf8', text: '0 errores en el padrón' },
      phoneHtml: `
        <div>
          <div style="font-size:0.75rem; font-weight:700; color:#5a5a5a; margin-bottom:10px;">Padrón · Colación 2026</div>
          <div style="font-family:var(--font-display); font-weight:800; font-size:1.5rem; letter-spacing:-0.03em; margin-bottom:14px;">162 listos</div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div style="padding:10px 12px; border-radius:14px; background:#f7f5f1; display:flex; justify-content:space-between; font-size:0.82rem;">
              <strong>Echeverría, M.</strong><span>TSAS</span>
            </div>
            <div style="padding:10px 12px; border-radius:14px; background:#f7f5f1; display:flex; justify-content:space-between; font-size:0.82rem;">
              <strong>Gómez, V.</strong><span>TSAS</span>
            </div>
            <div style="padding:10px 12px; border-radius:14px; background:#f7f5f1; display:flex; justify-content:space-between; font-size:0.82rem;">
              <strong>Sosa, L.</strong><span>TSAS</span>
            </div>
          </div>
        </div>
        <div style="padding:12px; border-radius:999px; background:var(--start-grad); text-align:center; font-weight:800; font-size:0.85rem;">
          Excel sincronizado ✓
        </div>
      `
    },
    {
      glowA: 'rgba(52, 211, 153, 0.42)',
      glowB: 'rgba(56, 189, 248, 0.40)',
      left: { icon: '✉', color: '#38bdf8', text: 'Invitación enviada' },
      right: { icon: '★', color: '#34d399', text: '91% ya confirmó' },
      phoneHtml: `
        <div>
          <div style="font-size:0.75rem; font-weight:700; color:#5a5a5a; margin-bottom:10px;">Portal del Egresado</div>
          <div style="font-family:var(--font-display); font-weight:800; font-size:1.4rem; letter-spacing:-0.03em; margin-bottom:14px;">¡Hola, Martín!</div>
          <div style="padding:14px; border-radius:16px; background:#f7f5f1; font-size:0.82rem; line-height:1.5; margin-bottom:12px;">
            Confirmá tu asistencia al acto del <strong>Instituto Beltrán</strong> y sumá hasta 3 acompañantes.
          </div>
          <div style="padding:10px 12px; border-radius:12px; border:1px solid rgba(20,20,20,0.12); font-size:0.8rem;">
            Acompañantes: <strong>3 registrados</strong>
          </div>
        </div>
        <div style="padding:12px; border-radius:999px; background:#141414; color:#ffffff; text-align:center; font-weight:700; font-size:0.85rem;">
          Asistencia confirmada
        </div>
      `
    },
    {
      glowA: 'rgba(8, 127, 189, 0.48)',
      glowB: 'rgba(96, 165, 250, 0.42)',
      left: { icon: '💺', color: '#38bdf8', text: '580 butacas totales' },
      right: { icon: '✓', color: '#34d399', text: 'Sin superposiciones' },
      phoneHtml: `
        <div>
          <div style="font-size:0.75rem; font-weight:700; color:#5a5a5a; margin-bottom:10px;">Auditorio Beltrán</div>
          <div style="font-family:var(--font-display); font-weight:800; font-size:1.4rem; letter-spacing:-0.03em; margin-bottom:12px;">Fila A · Butaca 4</div>
          <div style="padding:8px; border-radius:10px; background:#141414; color:#fff; text-align:center; font-size:0.7rem; font-weight:700; letter-spacing:0.08em; margin-bottom:10px;">
            ESCENARIO
          </div>
          <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:6px;">
            <span style="padding:8px 0; border-radius:8px; background:#f7f5f1; text-align:center; font-size:0.72rem; font-weight:700;">A1</span>
            <span style="padding:8px 0; border-radius:8px; background:#f7f5f1; text-align:center; font-size:0.72rem; font-weight:700;">A2</span>
            <span style="padding:8px 0; border-radius:8px; background:#f7f5f1; text-align:center; font-size:0.72rem; font-weight:700;">A3</span>
            <span style="padding:8px 0; border-radius:8px; background:var(--start-grad); text-align:center; font-size:0.72rem; font-weight:800;">A4</span>
          </div>
        </div>
        <div style="font-size:0.78rem; color:#5a5a5a; text-align:center; font-weight:600;">
          Ubicación reservada para vos y tu familia
        </div>
      `
    },
    {
      glowA: 'rgba(56, 189, 248, 0.48)',
      glowB: 'rgba(52, 211, 153, 0.42)',
      left: { icon: '⚡', color: '#34d399', text: 'Ingreso en 0.8 seg' },
      right: { icon: '🛡', color: '#38bdf8', text: 'Funciona sin señal' },
      phoneHtml: `
        <div>
          <div style="font-size:0.75rem; font-weight:700; color:#5a5a5a; margin-bottom:10px;">Portería · Puerta A</div>
          <div style="padding:18px; border-radius:20px; background:#f7f5f1; text-align:center; margin-bottom:12px;">
            <div style="width:76px; height:76px; margin:0 auto 10px; border-radius:14px; background:#141414; color:#fff; display:grid; place-items:center; font-weight:800; font-size:0.9rem;">QR OK</div>
            <strong style="display:block; font-size:0.95rem;">Martín Echeverría</strong>
            <small style="color:#5a5a5a; font-size:0.75rem;">Titular + 3 acompañantes</small>
          </div>
        </div>
        <div style="padding:12px; border-radius:999px; background:#c8e39b; color:#141414; text-align:center; font-weight:800; font-size:0.85rem;">
          Pase grupal validado ✓
        </div>
      `
    }
  ];

  const chapters = document.querySelectorAll('.chapter');
  const storyGlow = document.getElementById('storyGlow');
  const calloutLeft = document.getElementById('calloutLeft');
  const calloutRight = document.getElementById('calloutRight');
  const phoneScreenContent = document.getElementById('phoneScreenContent');

  function activateChapter(idx) {
    const data = chaptersData[idx];
    if (!data) return;
    chapters.forEach((c, i) => c.classList.toggle('is-active', i === idx));
    if (storyGlow) {
      storyGlow.style.setProperty('--landing-glow-a', data.glowA);
      storyGlow.style.setProperty('--landing-glow-b', data.glowB);
    }
    if (calloutLeft) {
      calloutLeft.innerHTML = `<span class="row-badge" style="--c: ${data.left.color}; width:28px; height:28px; font-size:0.8rem;">${data.left.icon}</span><span>${data.left.text}</span>`;
    }
    if (calloutRight) {
      calloutRight.innerHTML = `<span class="row-badge" style="--c: ${data.right.color}; width:28px; height:28px; font-size:0.8rem;">${data.right.icon}</span><span>${data.right.text}</span>`;
    }
    if (phoneScreenContent) {
      phoneScreenContent.innerHTML = data.phoneHtml;
    }
  }

  if (chapters.length) {
    activateChapter(0);
    chapters.forEach((ch, idx) => {
      ch.addEventListener('click', () => activateChapter(idx));
    });

    if ('IntersectionObserver' in window) {
      const chObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.dataset.chapter || 0);
            activateChapter(idx);
          }
        });
      }, { threshold: 0.55 });
      chapters.forEach((ch) => chObserver.observe(ch));
    }
  }

  // 6. Mac Window Tabs
  const macTabsData = {
    ceremonia: {
      num: '148 / 162',
      label: 'Egresados confirmados · Beltrán 2026',
      rows: [
        { title: 'Colación de Grado 2026', sub: 'Auditorio Beltrán · 18:30 hs', right: 'Activa', color: '#c8e39b', icon: '●' },
        { title: 'Tec. Sup. en Analista de Sistemas', sub: '162 egresados en padrón', right: '91% conf.', color: '#f4a6c0', icon: '★' },
        { title: 'Docentes entregadores', sub: '18 profesores asignados', right: 'Listo', color: '#e9d27a', icon: '✓' }
      ]
    },
    anfiteatro: {
      num: '560 / 580',
      label: 'Butacas ocupadas · 3 sectores',
      rows: [
        { title: 'Sector Egresados (Filas A–C)', sub: 'Ubicación frente al escenario', right: '148 lug.', color: '#f7c59f', icon: '💺' },
        { title: 'Sector Familias (Platea)', sub: 'Acompañantes agrupados', right: '412 lug.', color: '#c8e39b', icon: '👥' },
        { title: 'Butacas disponibles', sub: 'Reserva de protocolo', right: '20 libres', color: '#d9c2f0', icon: '○' }
      ]
    },
    porteria: {
      num: '0.8 seg',
      label: 'Tiempo promedio de ingreso en puerta',
      rows: [
        { title: 'Puerta Principal · Hall', sub: 'Escaneo QR grupal activo', right: '124 ing.', color: '#c8e39b', icon: '⚡' },
        { title: 'Respaldo sin conexión', sub: 'Sincronización automática', right: 'Activo', color: '#e9d27a', icon: '🛡' },
        { title: 'Cierre de actas', sub: 'Registro de asistencia en vivo', right: 'Al día', color: '#f4a6c0', icon: '✓' }
      ]
    }
  };

  const macTabs = document.querySelectorAll('.mac-tab');
  const macSummaryCenter = document.getElementById('macSummaryCenter');
  const macListCard = document.getElementById('macListCard');

  function renderMacTab(key) {
    const data = macTabsData[key];
    if (!data) return;
    if (macSummaryCenter) {
      macSummaryCenter.innerHTML = `
        <div class="constellation-num tabular">${data.num}</div>
        <div class="constellation-label">${data.label}</div>
      `;
    }
    if (macListCard) {
      macListCard.innerHTML = data.rows.map((r, i) => `
        <div class="feed-row" style="${i === 0 ? 'border-top:none;' : ''}">
          <div class="feed-row-left">
            <span class="row-badge" style="--c: ${r.color};">${r.icon}</span>
            <div>
              <div class="row-title">${r.title}</div>
              <div class="row-sub">${r.sub}</div>
            </div>
          </div>
          <span class="row-right tabular">${r.right}</span>
        </div>
      `).join('');
    }
  }

  if (macTabs.length) {
    renderMacTab('ceremonia');
    macTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        macTabs.forEach((t) => t.classList.remove('is-active'));
        tab.classList.add('is-active');
        renderMacTab(tab.dataset.macTab);
      });
    });
  }
});
