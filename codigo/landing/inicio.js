// SiGIC 1.0 · landing: presentación, bienvenida a la versión 1.0 y demostraciones.
(function () {
  'use strict';

  var sinMovimiento =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // En local, los botones llevan a la plataforma local.
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    document.querySelectorAll('[data-app-link]').forEach(function (enlace) {
      enlace.href = 'http://localhost:3000';
    });
  }

  function $(id) {
    return document.getElementById(id);
  }

  // ─── Logo que sigue al mouse ──────────────────────────────
  var logo = $('logoFlotante');
  if (logo && !sinMovimiento) {
    window.addEventListener('pointermove', function (evento) {
      var x = evento.clientX / window.innerWidth - 0.5;
      var y = evento.clientY / window.innerHeight - 0.5;
      logo.style.transform =
        'perspective(600px) rotateY(' + (x * 14).toFixed(1) + 'deg) rotateX(' + (y * -14).toFixed(1) + 'deg)';
    });
  }

  // ─── Momentos de la portada ───────────────────────────────
  // «presentacion» (título que se escribe y la goma borra) → «saliendo» → «bienvenida».
  var presentacion = $('presentacion');
  var pasosPresentacion = $('pasosPresentacion');
  var bienvenida = $('bienvenida');
  var novedades = $('novedades');
  var confeti = $('confeti');
  var temporizadorTitulo = null;

  var INICIO = 'El día de tu graduación, ';
  var CON_ERROR = INICIO + 'sin complicasiones';
  var A_CORREGIR = INICIO + 'sin complica';
  var CORRECTO = INICIO + 'sin complicaciones.';

  var capa = $('typedLayer');
  var parteA = $('typedA');
  var parteB = $('typedB');
  var cursor = $('caretWrap');
  var goma = $('eraserBox');

  function armarPasos() {
    var pasos = [{ espera: 700 }];
    function escribir(texto, desde) {
      for (var i = desde + 1; i <= texto.length; i++) {
        pasos.push({ texto: texto.slice(0, i), espera: 50 + Math.random() * 70 });
      }
    }
    escribir(CON_ERROR, 0);
    pasos.push({ espera: 550 });
    for (var i = CON_ERROR.length - 1; i >= A_CORREGIR.length; i--) {
      pasos.push({ texto: CON_ERROR.slice(0, i), espera: 55 });
    }
    pasos.push({ espera: 250 });
    escribir(CORRECTO, A_CORREGIR.length);
    pasos.push({ espera: 2800 });
    pasos.push({ goma: true, x: 100, espera: 300 });
    for (var k = 1; k <= 45; k++) pasos.push({ x: 100 - k * (104 / 45), espera: 32 });
    pasos.push({ goma: false, espera: 250 });
    pasos.push({ texto: '', x: 100, espera: 200 });
    return pasos;
  }

  function animarTitulo(alTerminar) {
    var texto = '';
    var x = 100;
    var conGoma = false;
    var pasos = armarPasos();
    var indice = 0;

    function dibujar() {
      var borrando = conGoma || x < 100;
      var xLimitada = Math.max(x, -4).toFixed(1);
      var x0 = (borrando ? x - 4 : x).toFixed(1);
      var mascara = 'linear-gradient(90deg, #000 ' + x0 + '%, transparent ' + xLimitada + '%)';
      parteA.textContent = texto.slice(0, INICIO.length);
      parteB.textContent = texto.length > INICIO.length ? texto.slice(INICIO.length) : '';
      capa.style.webkitMaskImage = mascara;
      capa.style.maskImage = mascara;
      cursor.style.opacity = borrando ? '0' : '1';
      goma.style.left = xLimitada + '%';
      goma.style.opacity = conGoma ? '1' : '0';
    }

    function siguiente() {
      if (indice >= pasos.length) {
        alTerminar();
        return;
      }
      var paso = pasos[indice++];
      if ('texto' in paso) texto = paso.texto;
      if ('x' in paso) x = paso.x;
      if ('goma' in paso) conGoma = paso.goma;
      dibujar();
      temporizadorTitulo = setTimeout(siguiente, paso.espera || 0);
    }

    dibujar();
    siguiente();
  }

  function reiniciarAnimacion(elemento) {
    // Vuelve a disparar las animaciones CSS de un bloque que reaparece.
    var piezas = [elemento].concat(Array.prototype.slice.call(elemento.querySelectorAll('.up, .entrar, .palabra, .novedad')));
    piezas.forEach(function (el) {
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    });
  }

  function tirarConfeti() {
    if (!confeti || sinMovimiento) return;
    var colores = ['#1662d6', '#0b1220', '#12b076', '#f5a524', '#f3a6b7', '#1aa3e8'];
    confeti.innerHTML = '';
    for (var i = 0; i < 40; i++) {
      var p = document.createElement('span');
      p.className = 'papelito' + (i % 3 === 0 ? ' redondo' : '');
      p.style.left = ((i * 37) % 100) + '%';
      p.style.background = colores[i % colores.length];
      p.style.animationDelay = (i % 9) * 0.12 + 's';
      p.style.animationDuration = 2.6 + (i % 5) * 0.35 + 's';
      p.style.setProperty('--deriva', ((i % 7) - 3) * 22 + 'px');
      p.style.setProperty('--giro', 360 + (i % 4) * 180 + 'deg');
      confeti.appendChild(p);
    }
    setTimeout(function () {
      confeti.innerHTML = '';
    }, 5200);
  }

  function mostrarBienvenida(conConfeti) {
    presentacion.hidden = true;
    pasosPresentacion.hidden = true;
    presentacion.classList.remove('borrar');
    pasosPresentacion.classList.remove('borrar');
    bienvenida.hidden = false;
    novedades.hidden = false;
    reiniciarAnimacion(bienvenida);
    reiniciarAnimacion(novedades);
    if (conConfeti) tirarConfeti();
  }

  function terminarPresentacion() {
    presentacion.classList.add('borrar');
    pasosPresentacion.classList.add('borrar');
    setTimeout(function () {
      mostrarBienvenida(true);
    }, 700);
  }

  function empezarPresentacion() {
    clearTimeout(temporizadorTitulo);
    bienvenida.hidden = true;
    novedades.hidden = true;
    presentacion.hidden = false;
    pasosPresentacion.hidden = false;
    reiniciarAnimacion(presentacion);
    reiniciarAnimacion(pasosPresentacion);
    animarTitulo(terminarPresentacion);
  }

  if (sinMovimiento) {
    mostrarBienvenida(false);
    $('repetir').hidden = true;
  } else {
    empezarPresentacion();
  }

  $('repetir').addEventListener('click', function () {
    empezarPresentacion();
    var botonPase = $('botonPase');
    if (botonPase) botonPase.focus({ preventScroll: true });
  });

  // ─── Aparición al desplazar ───────────────────────────────
  var revelables = document.querySelectorAll('.revelar');
  var alMostrar = [];

  function alVerse(elemento, accion) {
    alMostrar.push({ elemento: elemento, accion: accion, hecho: false });
  }

  function lanzarAcciones(contenedor) {
    alMostrar.forEach(function (item) {
      if (!item.hecho && contenedor.contains(item.elemento)) {
        item.hecho = true;
        item.accion();
      }
    });
  }

  // ─── Demo 2: los invitados se confirman de a uno ──────────
  var lista = $('lista');
  if (lista) {
    alVerse(lista, function () {
      var filas = lista.querySelectorAll('.lista-fila, .lista-juramento');
      var cuenta = $('cuentaLista');
      function tildar() {
        var confirmados = 0;
        filas.forEach(function (fila) {
          fila.classList.remove('hecho');
        });
        if (cuenta) cuenta.textContent = '0';
        filas.forEach(function (fila, i) {
          setTimeout(function () {
            fila.classList.add('hecho');
            if (fila.classList.contains('lista-fila')) {
              confirmados++;
              if (cuenta) cuenta.textContent = String(confirmados);
            }
          }, sinMovimiento ? 0 : 500 + i * 650);
        });
      }
      tildar();
      if (!sinMovimiento) setInterval(tildar, 7000);
    });
  }

  // ─── Demo 3: la sala se va completando ────────────────────
  var plano = $('plano');
  if (plano) {
    var largos = [10, 12, 14, 14, 16];
    var butacas = [];
    var tuya = null;
    largos.forEach(function (cantidad, f) {
      var fila = document.createElement('div');
      fila.className = 'fila-sala';
      var mitad = Math.floor(cantidad / 2);
      for (var b = 0; b < cantidad; b++) {
        if (b === mitad) {
          var pasillo = document.createElement('span');
          pasillo.className = 'butaca pasillo';
          fila.appendChild(pasillo);
        }
        var butaca = document.createElement('span');
        butaca.className = 'butaca';
        fila.appendChild(butaca);
        if (f === 1 && b === 9) tuya = butaca;
        else butacas.push(butaca);
      }
      plano.appendChild(fila);
    });

    alVerse(plano, function () {
      // Orden fijo, mezclado, para que siempre se vea igual.
      var orden = butacas
        .map(function (butaca, i) {
          return { butaca: butaca, clave: (i * 7919) % 97 };
        })
        .sort(function (a, b) {
          return a.clave - b.clave;
        })
        .map(function (item) {
          return item.butaca;
        });
      var ocupar = Math.round(orden.length * 0.62);
      function llenar() {
        orden.forEach(function (butaca) {
          butaca.classList.remove('ocupada');
        });
        if (tuya) tuya.classList.remove('tuya');
        orden.slice(0, ocupar).forEach(function (butaca, i) {
          setTimeout(function () {
            butaca.classList.add('ocupada');
          }, sinMovimiento ? 0 : i * 28);
        });
        setTimeout(function () {
          if (tuya) tuya.classList.add('tuya');
        }, sinMovimiento ? 0 : ocupar * 28 + 200);
      }
      llenar();
      if (!sinMovimiento) setInterval(llenar, 9000);
    });
  }

  // ─── Demo 4: la puerta valida y a veces rechaza ───────────
  document.querySelectorAll('.qr').forEach(function (qr) {
    // Dibujo fijo con forma de QR; no es un código real.
    var lado = 21;
    var semilla = 0;
    var texto = qr.getAttribute('data-qr') || 'SIGIC';
    for (var c = 0; c < texto.length; c++) semilla = (semilla * 31 + texto.charCodeAt(c)) >>> 0;
    function azar() {
      semilla = (semilla * 1103515245 + 12345) >>> 0;
      return (semilla >>> 16) / 65536;
    }
    function ojo(f, k) {
      var esquinas = [[0, 0], [0, lado - 7], [lado - 7, 0]];
      for (var e = 0; e < esquinas.length; e++) {
        var df = f - esquinas[e][0];
        var dk = k - esquinas[e][1];
        if (df >= 0 && df < 7 && dk >= 0 && dk < 7) {
          return df === 0 || df === 6 || dk === 0 || dk === 6 || (df >= 2 && df <= 4 && dk >= 2 && dk <= 4) ? 1 : 0;
        }
      }
      return -1;
    }
    var fragmento = document.createDocumentFragment();
    for (var f = 0; f < lado; f++) {
      for (var k = 0; k < lado; k++) {
        var celda = document.createElement('i');
        var o = ojo(f, k);
        if (!(o === -1 ? azar() > 0.52 : o === 1)) celda.className = 'h';
        fragmento.appendChild(celda);
      }
    }
    qr.appendChild(fragmento);
  });

  var puerta = $('puerta');
  if (puerta) {
    var casos = [
      { ok: true, titulo: 'Puede pasar', detalle: 'Martina Rossi + 3 · Butaca B-14' },
      { ok: true, titulo: 'Puede pasar', detalle: 'Tomás Díaz + 2 · Butaca C-03' },
      { ok: false, titulo: 'No puede pasar', detalle: 'El pase es de otra ceremonia' },
      { ok: true, titulo: 'Puede pasar', detalle: 'Lucas Fernández · Butaca D-11' }
    ];
    var caso = 0;
    var titulo = $('puertaTitulo');
    var detalle = $('puertaDetalle');
    var resultado = puerta.querySelector('.puerta-resultado');
    alVerse(puerta, function () {
      if (sinMovimiento) return;
      setInterval(function () {
        caso = (caso + 1) % casos.length;
        var actual = casos[caso];
        puerta.setAttribute('data-estado', actual.ok ? 'ok' : 'no');
        titulo.textContent = actual.titulo;
        detalle.textContent = actual.detalle;
        resultado.classList.remove('cambio');
        void resultado.offsetWidth;
        resultado.classList.add('cambio');
      }, 2600);
    });
  }

  if ('IntersectionObserver' in window && !sinMovimiento) {
    var observador = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (entrada) {
          if (!entrada.isIntersecting) return;
          entrada.target.classList.add('visible');
          observador.unobserve(entrada.target);
          lanzarAcciones(entrada.target);
        });
      },
      { threshold: 0.2, rootMargin: '0px 0px -40px 0px' }
    );
    revelables.forEach(function (elemento) {
      observador.observe(elemento);
    });
  } else {
    revelables.forEach(function (elemento) {
      elemento.classList.add('visible');
    });
    lanzarAcciones(document.body);
  }
})();
