// SiGIC · landing versión 1.0: menú, animaciones y demostraciones.
(function () {
  'use strict';

  var reducirMovimiento =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // En local, los botones llevan a la plataforma local.
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    document.querySelectorAll('[data-app]').forEach(function (enlace) {
      enlace.href = enlace.href.replace('https://app.sigic.com.ar', 'http://localhost:3000');
    });
  }

  var anio = document.getElementById('anio');
  if (anio) anio.textContent = String(new Date().getFullYear());

  // ─── Encabezado y menú ────────────────────────────────────
  var encabezado = document.getElementById('encabezado');
  function alDesplazar() {
    encabezado.classList.toggle('con-fondo', window.scrollY > 8);
  }
  window.addEventListener('scroll', alDesplazar, { passive: true });
  alDesplazar();

  var botonMenu = document.getElementById('botonMenu');
  var menu = document.getElementById('menu');
  function cerrarMenu() {
    menu.classList.remove('abierto');
    botonMenu.setAttribute('aria-expanded', 'false');
    botonMenu.setAttribute('aria-label', 'Abrir menú');
  }
  botonMenu.addEventListener('click', function () {
    var abierto = menu.classList.toggle('abierto');
    botonMenu.setAttribute('aria-expanded', String(abierto));
    botonMenu.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
  });
  menu.querySelectorAll('a').forEach(function (enlace) {
    enlace.addEventListener('click', cerrarMenu);
  });
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape') cerrarMenu();
  });

  // ─── Aparición al desplazar ───────────────────────────────
  var revelables = document.querySelectorAll('.revelar');
  if ('IntersectionObserver' in window && !reducirMovimiento) {
    var observador = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (entrada) {
          if (entrada.isIntersecting) {
            entrada.target.classList.add('visible');
            observador.unobserve(entrada.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );
    revelables.forEach(function (elemento) {
      observador.observe(elemento);
    });
  } else {
    revelables.forEach(function (elemento) {
      elemento.classList.add('visible');
    });
  }

  // ─── QR decorativo del pase ───────────────────────────────
  // Dibujo fijo que se arma de a poco; no es un QR real.
  document.querySelectorAll('.qr').forEach(function (qr) {
    var lado = 21;
    var semilla = 0;
    var texto = qr.getAttribute('data-qr') || 'SIGIC';
    for (var c = 0; c < texto.length; c++) semilla = (semilla * 31 + texto.charCodeAt(c)) >>> 0;
    function azar() {
      semilla = (semilla * 1103515245 + 12345) >>> 0;
      return (semilla >>> 16) / 65536;
    }
    function esOjo(f, k) {
      var esquinas = [[0, 0], [0, lado - 7], [lado - 7, 0]];
      for (var e = 0; e < esquinas.length; e++) {
        var df = f - esquinas[e][0];
        var dk = k - esquinas[e][1];
        if (df >= 0 && df < 7 && dk >= 0 && dk < 7) {
          var borde = df === 0 || df === 6 || dk === 0 || dk === 6;
          var centro = df >= 2 && df <= 4 && dk >= 2 && dk <= 4;
          return borde || centro ? 1 : 0;
        }
      }
      return -1;
    }
    var celdas = [];
    var fragmento = document.createDocumentFragment();
    for (var f = 0; f < lado; f++) {
      for (var k = 0; k < lado; k++) {
        var celda = document.createElement('i');
        var ojo = esOjo(f, k);
        var lleno = ojo === -1 ? azar() > 0.52 : ojo === 1;
        if (!lleno) celda.className = 'h';
        fragmento.appendChild(celda);
        if (lleno) celdas.push(celda);
      }
    }
    qr.appendChild(fragmento);

    if (reducirMovimiento) {
      celdas.forEach(function (celda) {
        celda.classList.add('v');
      });
      return;
    }
    celdas.sort(function () {
      return azar() - 0.5;
    });
    var indice = 0;
    var porTanda = Math.ceil(celdas.length / 24);
    setTimeout(function pintar() {
      for (var n = 0; n < porTanda && indice < celdas.length; n++) celdas[indice++].classList.add('v');
      if (indice < celdas.length) setTimeout(pintar, 40);
    }, 700);
  });

  // ─── Contadores "en vivo" ─────────────────────────────────
  var total = 310;
  var adentro = 142;
  var numero = document.getElementById('adentro');
  var numeroApp = document.getElementById('adentroApp');
  var barra = document.getElementById('barraAdentro');
  var barraApp = document.getElementById('barraApp');

  function mostrarAdentro() {
    var porcentaje = Math.round((adentro / total) * 100) + '%';
    if (numero) numero.textContent = String(adentro);
    if (numeroApp) numeroApp.textContent = String(adentro);
    if (barra) barra.style.width = porcentaje;
    if (barraApp) barraApp.style.width = porcentaje;
  }

  // ─── Puerta: escaneos que pasan y uno que se rechaza ──────
  var puerta = document.getElementById('puerta');
  var feed = document.getElementById('feed');
  var personas = [
    { nombre: 'Martina Rossi + 3', ok: true, suma: 4 },
    { nombre: 'Tomás Díaz + 2', ok: true, suma: 3 },
    { nombre: 'Pedro Gómez', ok: false, suma: 0 },
    { nombre: 'Valentina Sosa + 4', ok: true, suma: 5 },
    { nombre: 'Lucas Fernández', ok: true, suma: 1 },
    { nombre: 'Credencial desconocida', ok: false, suma: 0 }
  ];
  var turno = 1;
  var minuto = 4;

  function agregarAlFeed(persona) {
    if (!feed) return;
    minuto = (minuto + 1) % 60;
    var fila = document.createElement('div');
    fila.className = 'fila-feed ' + (persona.ok ? 'ok' : 'no');
    var icono = document.createElement('span');
    var texto = document.createElement('div');
    var nombre = document.createElement('b');
    var detalle = document.createElement('small');
    nombre.textContent = persona.nombre;
    detalle.textContent =
      (persona.ok ? 'Puede pasar' : 'No puede pasar') + ' · 19:' + (minuto < 10 ? '0' : '') + minuto;
    texto.appendChild(nombre);
    texto.appendChild(detalle);
    fila.appendChild(icono);
    fila.appendChild(texto);
    feed.insertBefore(fila, feed.firstChild);
    while (feed.children.length > 4) feed.removeChild(feed.lastChild);
  }

  function escanear() {
    var persona = personas[turno % personas.length];
    turno++;
    if (puerta) {
      puerta.setAttribute('data-estado', persona.ok ? 'ok' : 'no');
      var nombre = puerta.querySelector('.resultado-ok span:last-child');
      if (nombre && persona.ok) nombre.textContent = persona.nombre;
      var motivo = puerta.querySelector('.resultado-no span:last-child');
      if (motivo && !persona.ok) {
        motivo.textContent = persona.nombre === 'Credencial desconocida' ? 'Código desconocido' : 'Es de otra ceremonia';
      }
      puerta.classList.add('mostrar');
    }
    if (persona.ok) {
      adentro = Math.min(total, adentro + persona.suma);
      if (adentro >= total) adentro = 142;
      mostrarAdentro();
    }
    agregarAlFeed(persona);
    setTimeout(function () {
      if (puerta) puerta.classList.remove('mostrar');
    }, 2200);
  }

  mostrarAdentro();
  if (!reducirMovimiento) {
    setTimeout(function () {
      escanear();
      setInterval(escanear, 3600);
    }, 1600);
  } else if (puerta) {
    puerta.classList.add('mostrar');
  }

  // ─── Recorrido: el paso activo avanza solo ────────────────
  var pasos = document.querySelectorAll('#recorrido .paso');
  var pasoActual = 0;
  function marcarPaso(indice) {
    pasos.forEach(function (paso, i) {
      paso.classList.toggle('activo', i === indice);
    });
  }
  pasos.forEach(function (paso, i) {
    paso.addEventListener('mouseenter', function () {
      pasoActual = i;
      marcarPaso(i);
    });
  });
  marcarPaso(0);
  if (!reducirMovimiento && pasos.length) {
    setInterval(function () {
      pasoActual = (pasoActual + 1) % pasos.length;
      marcarPaso(pasoActual);
    }, 2400);
  }
})();
