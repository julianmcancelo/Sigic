/* SiGIC 1.0 · landing: bento animado, demostraciones y pasos animados */
(function () {
  'use strict';

  var consultaMovimiento = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var quieto = consultaMovimiento ? consultaMovimiento.matches : false;
  var M = 'assets/maquetas/';

  /* ───────── Datos del bento ───────── */
  // Cada cuadrado rota sus características. tipo: nb (compu), tb (tablet), ph (celular).
  var CUADRADOS = [
    { tema: '', items: [
      { t: 'Inicio guiado', d: 'Los 5 pasos de la colación, con lo que falta en cada uno.', img: 'nb-panel', tipo: 'nb' },
      { t: 'Modo oscuro', d: 'Más simple, más prolijo y en modo claro. Si preferís el oscuro, también está.', img: 'nb-oscuro', tipo: 'nb' },
      { t: 'Buscador rápido', d: 'Con Ctrl K saltás a cualquier sección sin pasar por menús.', img: 'nb-buscador', tipo: 'nb' },
      { t: 'Reportes y acta', d: 'Confirmados, butacas y llegadas, con el acta del acto lista para bajar.', img: 'nb-reportes', tipo: 'nb' }
    ] },
    { tema: 't-azul', items: [
      { t: 'El anfiteatro, tal cual es.', d: 'Filas de distinto largo, pasillos y sectores por color.', img: 'tb-plano', tipo: 'tb' },
      { t: 'Ceremonias', d: 'Cada acto con su fecha, lugar y cupo de invitados.', img: 'tb-ceremonias', tipo: 'tb' },
      { t: 'Invitaciones', d: 'Quién falta invitar, quién confirmó y a quién le falta la credencial.', img: 'tb-invitaciones', tipo: 'tb' }
    ] },
    { tema: '', items: [
      { t: 'Un manual que se entiende.', d: 'Guía paso a paso, con buscador, para sacarse las dudas sin preguntarle a nadie.', enlace: 'Abrir el manual', href: '/manual' },
      { t: 'El panel en el celular', d: 'La web se acomoda al teléfono para organizar desde cualquier lado.', img: 'ph-web', tipo: 'ph' }
    ] },
    { tema: 't-oscura', items: [
      { t: 'Todo más cuidado.', d: 'Las claves y los datos de los graduados quedaron mejor protegidos. Tranquilos, de eso nos ocupamos nosotros.', lista: ['Acceso con código, sin contraseñas', 'Sesión verificada y protegida', 'Sólo entra la ceremonia del día'] },
      { t: 'Escaneo en la puerta', d: 'La cámara lee la credencial y queda lista para el siguiente.', img: 'ph-camara', tipo: 'ph' }
    ] },
    { tema: '', items: [
      { t: 'Entrar a la ceremonia, más fácil.', d: 'Se acredita con el celular. La compu queda de respaldo, por si las moscas.', img: 'ph-resultado', tipo: 'ph' },
      { t: 'QR ya usado', d: 'Si una credencial ya entró, la app avisa al instante.', img: 'ph-ya-ingreso', tipo: 'ph' },
      { t: 'Asistencia en vivo', d: 'Quién llegó y quién falta, grupo por grupo.', img: 'ph-asistencia', tipo: 'ph' }
    ] },
    { tema: '', items: [
      { t: 'La app, siempre al día.', d: 'El QR para bajarla trae siempre la última versión, y sólo deja pasar a la gente de la ceremonia del día.', img: 'ph-escaner', tipo: 'ph', enlace: 'Bajar la app para Android', href: 'https://github.com/julianmcancelo/Sigic/releases/latest/download/SiGIC-Porteria.apk' },
      { t: 'Iniciá sesión en segundos', d: 'Entrás con tu pase QR o con tu correo, y listo para recibir invitados.', img: 'ph-sesion', tipo: 'ph' }
    ] }
  ];

  // Puntos de cada demostración: [x %, y %, leyenda] sobre la imagen con su marco.
  var DEMOS = {
    'nb-panel': [[24.6, 16.1, 'Te saluda y te dice el día y la hora.'], [50.0, 36.2, 'Los 5 pasos de la colación, con su estado.'], [77.2, 49.4, 'Un botón te lleva al paso que sigue.']],
    'nb-oscuro': [[70.9, 7.5, 'Un toque en la barra cambia el tema.'], [50.0, 35.7, 'Los pasos se leen igual de claros.'], [76.4, 48.9, 'Y los botones siguen resaltando.']],
    'nb-buscador': [[49.3, 16.0, 'Ctrl K abre el buscador desde cualquier lado.'], [40.7, 20.8, 'Filtrás por antes, durante o sistema.'], [39.7, 35.4, 'Un clic y estás en la sección.']],
    'nb-reportes': [[49.5, 43.0, 'Confirmados, butacas y llegadas de un vistazo.'], [31.8, 69.1, 'El detalle de graduados e invitados.'], [80.2, 30.6, 'El acta del acto, lista para bajar.']],
    'tb-plano': [[47.5, 28.1, 'Cada sector tiene su color.'], [49.3, 43.3, 'El escenario siempre como referencia.'], [49.3, 63.7, 'Tocás una butaca y ves quién se sienta.']],
    'tb-ceremonias': [[85.1, 33.3, 'Creás una ceremonia nueva desde acá.'], [24.2, 42.1, 'En curso, próximas y terminadas.'], [21.7, 58.1, 'Fecha, lugar y cupo de cada acto.']],
    'tb-invitaciones': [[45.1, 50.4, 'Filtros: falta invitar, confirmaron, sin correo…'], [43.5, 59.5, 'Buscás por nombre, DNI o carrera.'], [83.0, 33.3, 'Ves cómo le llega el correo al graduado.']],
    'ph-web': [[41.7, 14.0, 'El mismo panel, en el teléfono.'], [49.8, 56.5, 'Los pasos se acomodan en dos columnas.'], [49.8, 83.6, 'Y el próximo paso, siempre a mano.']],
    'ph-camara': [[49.8, 18.3, 'La cámara se abre lista para leer.'], [49.8, 41.9, 'Centrás la credencial en el cuadro.'], [49.8, 90.8, 'Linterna o búsqueda a mano si hace falta.']],
    'ph-resultado': [[49.8, 25.2, 'Aparece el graduado con su butaca.'], [49.8, 56.3, 'Marcás quién del grupo entra.'], [49.8, 94.3, 'Y pasan todos juntos.']],
    'ph-ya-ingreso': [[49.8, 35.6, 'Aviso claro si el QR ya se usó.'], [49.8, 62.1, 'Con el nombre y la hora en que entró.'], [49.8, 88.5, 'Y seguís con el siguiente.']],
    'ph-asistencia': [[49.8, 18.3, 'Cuántos entraron y cuántos faltan.'], [49.8, 33.3, 'Filtrás todos, faltan o adentro.'], [49.8, 59.8, 'El avance de cada grupo.']],
    'ph-escaner': [[49.8, 23.5, 'La ceremonia activa y cuántos entraron.'], [49.8, 40.2, 'Escanear credencial, a un toque.'], [49.8, 73.6, 'Los últimos ingresos al instante.']],
    'ph-sesion': [[49.8, 25.2, 'Entrás sin escribir la contraseña.'], [49.8, 51.1, 'Con tu pase QR…'], [49.8, 58.6, '…o con tu correo del Instituto.']]
  };

  // Formas del bento: [fila, columna, ancho en columnas] para cada lugar.
  var FORMA_A = [[0, 0, 2], [0, 2, 1], [1, 0, 1], [1, 1, 2], [2, 0, 1], [2, 1, 2]];
  var FORMA_B = [[0, 0, 1], [0, 1, 2], [1, 0, 2], [1, 2, 1], [2, 0, 2], [2, 2, 1]];
  var ACOMODOS = [[FORMA_A, [0, 1, 2, 3, 4, 5]], [FORMA_B, [1, 0, 3, 2, 5, 4]], [FORMA_A, [3, 4, 1, 0, 5, 2]], [FORMA_B, [4, 2, 0, 5, 1, 3]]];

  function encuadre(tipo, ancho) {
    if (tipo === 'ph') {
      return ancho
        ? { txt: '48%', left: 'auto', right: '9%', width: '200px', height: '406px', bottom: '-150px', pos: 'center top' }
        : { txt: 'calc(100% - 60px)', left: 'calc(50% - 82px)', right: 'auto', width: '164px', height: '332px', bottom: '-150px', pos: 'center top' };
    }
    if (tipo === 'tb') {
      return ancho
        ? { txt: '40%', left: 'auto', right: '-40px', width: '60%', height: '300px', bottom: '-30px', pos: 'right bottom' }
        : { txt: 'calc(100% - 60px)', left: '30px', right: 'auto', width: '330px', height: '231px', bottom: '-60px', pos: 'left bottom' };
    }
    if (tipo === 'nb') {
      return ancho
        ? { txt: '40%', left: 'auto', right: '-50px', width: '64%', height: '290px', bottom: '-28px', pos: 'right bottom' }
        : { txt: 'calc(100% - 60px)', left: '24px', right: 'auto', width: '360px', height: '230px', bottom: '-48px', pos: 'left bottom' };
    }
    return { txt: 'calc(100% - 60px)' };
  }

  function crear(etiqueta, clase, texto) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto) el.textContent = texto;
    return el;
  }

  /* ───────── Bento ───────── */
  var bento = document.getElementById('bento');
  var demo = document.getElementById('demo');
  var estado = { idx: [0, 0, 0, 0, 0, 0], acomodo: 0, turno: 0, encima: -1, demo: -1, paso: -1, cerrado: false };
  var tarjetas = [];
  var esperaDemo = null;

  function escritorio() { return window.innerWidth > 900; }
  function punteroFino() { return window.matchMedia ? window.matchMedia('(pointer: fine)').matches : true; }

  if (bento) {
    CUADRADOS.forEach(function (cuadro, k) {
      var art = crear('article', 'tarjeta ' + cuadro.tema);
      var caras = [];
      cuadro.items.forEach(function (it, m) {
        var texto = crear('div', 'cara-texto');
        texto.appendChild(crear('h3', '', it.t));
        texto.appendChild(crear('p', '', it.d));
        if (it.enlace) { var a = crear('a', '', it.enlace + ' →'); a.href = it.href; texto.appendChild(a); }
        if (it.lista) {
          var lista = crear('div', 'cara-lista');
          it.lista.forEach(function (l) { lista.appendChild(crear('span', '', l)); });
          texto.appendChild(lista);
        }
        if (m !== 0) texto.setAttribute('aria-hidden', 'true');
        art.appendChild(texto);
        var img = null;
        if (it.img) {
          img = crear('img', 'cara-img');
          img.src = M + it.img + '.webp';
          img.alt = it.t + ' en SiGIC';
          art.appendChild(img);
        }
        caras.push({ texto: texto, img: img });
      });
      var pista = crear('div', 'pista');
      pista.setAttribute('aria-hidden', 'true');
      pista.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/></svg>Mantené para ver la demo';
      art.appendChild(pista);
      var puntos = crear('div', 'puntos');
      if (cuadro.items.length > 1) {
        cuadro.items.forEach(function (it, m) {
          var b = crear('button');
          b.type = 'button';
          b.setAttribute('aria-label', 'Ver ' + it.t);
          b.addEventListener('click', function () { estado.idx[k] = m; pintar(); });
          puntos.appendChild(b);
        });
      }
      art.appendChild(puntos);
      art.addEventListener('mouseenter', function () { entrar(k); });
      bento.insertBefore(art, demo);
      tarjetas.push({ el: art, caras: caras, puntos: puntos });
    });

    bento.addEventListener('mouseleave', function () {
      clearTimeout(esperaDemo);
      estado.encima = -1; estado.demo = -1; estado.cerrado = false; estado.paso = -1;
      pintar();
    });

    window.addEventListener('resize', pintar);
  }

  function entrar(k) {
    clearTimeout(esperaDemo);
    estado.encima = k;
    pintar();
    var it = CUADRADOS[k].items[estado.idx[k]];
    if (estado.demo !== -1 || estado.cerrado || !it.img || !escritorio() || !punteroFino()) return;
    tarjetas[k].el.classList.add('cargando');
    esperaDemo = setTimeout(function () {
      if (estado.encima === k && estado.demo === -1 && !estado.cerrado) {
        estado.demo = k; estado.paso = -1;
        pintar();
      }
    }, 900);
  }

  function pintar() {
    if (!bento) return;
    var grande = escritorio();
    var acomodo = ACOMODOS[estado.acomodo];
    var forma = acomodo[0], perm = acomodo[1];
    tarjetas.forEach(function (t, k) {
      var lugar = forma[perm[k]];
      var fila = lugar[0], col = lugar[1], n = lugar[2];
      var ancho = grande ? n === 2 : bento.clientWidth > 560;
      if (grande) {
        t.el.style.left = 'calc((100% - 36px) / 3 * ' + col + ' + ' + (18 * col) + 'px)';
        t.el.style.top = (fila * 358) + 'px';
        t.el.style.width = 'calc((100% - 36px) / 3 * ' + n + ' + ' + (18 * (n - 1)) + 'px)';
      }
      t.el.classList.toggle('elevada', estado.encima === k && estado.demo === -1);
      if (!(estado.encima === k && estado.demo === -1 && !estado.cerrado)) t.el.classList.remove('cargando');
      var act = estado.idx[k];
      var item = CUADRADOS[k].items[act];
      t.el.classList.toggle('con-demo', !!item.img && grande);
      t.caras.forEach(function (c, m) {
        var it = CUADRADOS[k].items[m];
        var e = encuadre(it.tipo, ancho);
        var on = m === act;
        c.texto.classList.toggle('activa', on);
        c.texto.style.width = e.txt;
        if (on) c.texto.removeAttribute('aria-hidden'); else c.texto.setAttribute('aria-hidden', 'true');
        if (c.img) {
          c.img.classList.toggle('activa', on);
          c.img.style.left = e.left; c.img.style.right = e.right; c.img.style.width = e.width;
          c.img.style.height = e.height; c.img.style.bottom = e.bottom; c.img.style.objectPosition = e.pos;
        }
      });
      Array.prototype.forEach.call(t.puntos.children, function (b, m) { b.classList.toggle('activo', m === act); });
      // La pista sólo aparece en tarjetas con demostración
      t.el.querySelector('.pista').style.display = item.img && grande && punteroFino() ? '' : 'none';
    });
    pintarDemo();
  }

  /* ───────── Demostración ───────── */
  var dTitulo = document.getElementById('demoTitulo');
  var dDesc = document.getElementById('demoDesc');
  var dEquipo = document.getElementById('demoEquipo');
  var dPasos = document.getElementById('demoPasos');
  var dOtras = document.getElementById('demoOtras');
  var dLienzo = document.getElementById('demoLienzo');
  var dImg = document.getElementById('demoImg');
  var dFoco = document.getElementById('demoFoco');
  var dCursor = document.getElementById('demoCursor');
  var dLeyenda = document.getElementById('demoLeyenda');
  var MEDIDAS = { nb: [640, 409, 2.0, 260, 90], tb: [600, 420, 1.9, 250, 90], ph: [306, 620, 1.45, 270, 84] };
  var ultimaDemo = 0;

  if (demo) {
    document.getElementById('demoCerrar').addEventListener('click', function () {
      clearTimeout(esperaDemo);
      estado.demo = -1; estado.cerrado = true; estado.paso = -1;
      pintar();
    });
  }

  function pintarDemo() {
    if (!demo) return;
    var abierta = estado.demo !== -1;
    if (abierta) ultimaDemo = estado.demo;
    var k = ultimaDemo;
    var items = CUADRADOS[k].items;
    var m = estado.idx[k];
    if (!items[m].img) m = items.findIndex(function (x) { return x.img; });
    var it = items[m];
    var med = MEDIDAS[it.tipo];
    var W = med[0], H = med[1], Z = med[2], RW = med[3], RH = med[4];
    var pts = DEMOS[it.img] || [];
    var paso = estado.paso;
    var pt = paso >= 0 && pts[paso] ? pts[paso] : [50, 50, ''];
    var z = paso >= 0 ? Z : 1;
    var px = pt[0] / 100 * W, py = pt[1] / 100 * H;
    var tx = paso >= 0 ? (W / 2 - z * px) : 0, ty = paso >= 0 ? (H / 2 - z * py) : 0;

    // Se abre desde el cuadrado
    var t = tarjetas[k].el;
    demo.style.transformOrigin = (t.offsetLeft + t.offsetWidth / 2) + 'px ' + (t.offsetTop + t.offsetHeight / 2) + 'px';
    if (abierta) { demo.hidden = false; requestAnimationFrame(function () { demo.classList.add('abierta'); }); }
    else { demo.classList.remove('abierta'); }

    dTitulo.textContent = it.t;
    dDesc.textContent = it.d;
    dEquipo.textContent = 'DEMOSTRACIÓN · ' + { nb: 'COMPU', tb: 'TABLET', ph: 'CELULAR' }[it.tipo];
    if (dImg.getAttribute('src') !== M + it.img + '.webp') dImg.src = M + it.img + '.webp';
    dImg.alt = it.t + ' en SiGIC';
    dLienzo.style.width = W + 'px'; dLienzo.style.height = H + 'px';
    dLienzo.style.marginLeft = (-W / 2) + 'px'; dLienzo.style.marginTop = (-H / 2) + 'px';
    dLienzo.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) scale(' + z + ')';
    dFoco.style.left = pt[0] + '%'; dFoco.style.top = pt[1] + '%';
    dFoco.style.width = (RW / Z) + 'px'; dFoco.style.height = (RH / Z) + 'px';
    dFoco.style.borderWidth = (2.5 / Z) + 'px'; dFoco.style.borderRadius = (14 / Z) + 'px';
    dFoco.style.opacity = paso >= 0 ? 1 : 0;
    dCursor.style.left = 'calc(' + pt[0] + '% + ' + (RW / Z / 2 - 6 / Z) + 'px)';
    dCursor.style.top = 'calc(' + pt[1] + '% + ' + (RH / Z / 2 - 8 / Z) + 'px)';
    dCursor.style.transform = 'scale(' + (1 / Z) + ')';
    dCursor.style.opacity = paso >= 0 ? 1 : 0;
    dLeyenda.textContent = paso >= 0 && pts[paso] ? pts[paso][2] : 'Mirá cómo funciona, paso a paso.';

    dPasos.innerHTML = '';
    pts.forEach(function (q, i) {
      var li = crear('li');
      var b = crear('button');
      b.type = 'button';
      b.className = i === paso ? 'activo' : '';
      var num = crear('i', '', String(i + 1));
      b.appendChild(num);
      b.appendChild(document.createTextNode(q[2]));
      b.addEventListener('click', function () { estado.paso = i; pintarDemo(); });
      li.appendChild(b);
      dPasos.appendChild(li);
    });
    dOtras.innerHTML = '';
    items.forEach(function (x, j) {
      if (!x.img) return;
      var b = crear('button', j === m ? 'activo' : '', x.t);
      b.type = 'button';
      b.addEventListener('click', function () { estado.idx[k] = j; estado.paso = -1; pintar(); });
      dOtras.appendChild(b);
    });
  }

  /* ───────── Relojes ───────── */
  function avanzarBento() {
    if (estado.encima !== -1 || estado.demo !== -1) return;
    estado.turno++;
    var k = estado.turno % 6;
    estado.idx[k] = (estado.idx[k] + 1) % CUADRADOS[k].items.length;
    if (estado.turno % 4 === 0) estado.acomodo = (estado.acomodo + 1) % 4;
    pintar();
  }

  function avanzarDemo() {
    if (estado.demo === -1) return;
    var k = estado.demo;
    if (estado.paso < 2) { estado.paso++; pintarDemo(); return; }
    var items = CUADRADOS[k].items;
    var m = estado.idx[k];
    for (var i = 1; i <= items.length; i++) { var c = (m + i) % items.length; if (items[c].img) { m = c; break; } }
    estado.idx[k] = m; estado.paso = -1;
    pintar();
  }

  /* ───────── Agradecimiento ───────── */
  var rota = document.getElementById('rota');
  var chips = document.getElementById('graciasChips');
  var palabra = 0;
  function avanzarGracias() {
    if (!rota) return;
    var anterior = palabra;
    palabra = (palabra + 1) % 3;
    Array.prototype.forEach.call(rota.children, function (s, i) {
      s.classList.toggle('activa', i === palabra);
      s.classList.toggle('salio', i === anterior);
    });
    Array.prototype.forEach.call(chips.children, function (c, i) { c.classList.toggle('activa', i === palabra); });
  }

  /* ───────── Pasos 1 a 4 ───────── */
  var correo = document.querySelector('.correo');
  var invitados = document.querySelector('.invitados');
  var filasInv = invitados ? invitados.querySelectorAll('.invitado') : [];
  var invCuenta = document.getElementById('invCuenta');
  var invBarra = document.getElementById('invBarra');
  var sala = document.getElementById('paso3');
  var plano = document.getElementById('plano');
  var salaCuenta = document.getElementById('salaCuenta');
  var salaBarra = document.getElementById('salaBarra');
  var wallet = document.getElementById('paso4');
  var puerta = document.getElementById('puerta');
  var pTitulo = document.getElementById('puertaTitulo');
  var pDetalle = document.getElementById('puertaDetalle');
  var butacas = [];

  // Plano de la sala: 7 filas de 14 butacas con pasillo al medio
  if (plano) {
    'ABCDEFG'.split('').forEach(function (letra, r) {
      var fila = crear('div', 'fila');
      fila.appendChild(crear('i', '', letra));
      for (var c = 0; c < 14; c++) {
        var b = crear('span', 'butaca' + (c === 7 ? ' pasillo' : ''));
        b.style.transitionDelay = (c * 25) + 'ms';
        fila.appendChild(b);
        butacas.push({ el: b, r: r, c: c });
      }
      plano.appendChild(fila);
    });
  }

  // QR de la credencial (dibujo, no se lee)
  var qr = document.getElementById('qr');
  if (qr) {
    var marco = function (x, y) {
      var cs = [[0, 0], [14, 0], [0, 14]];
      for (var i = 0; i < 3; i++) {
        var dx = x - cs[i][0], dy = y - cs[i][1];
        if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) return (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)) ? 1 : 0;
      }
      return -1;
    };
    var html = '';
    for (var y = 0; y < 21; y++) for (var x = 0; x < 21; x++) {
      var f = marco(x, y);
      var on = f === -1 ? (((x * 31 + y * 17 + x * y * 7) % 11) < 5) : f === 1;
      html += on ? '<i class="n"></i>' : '<i></i>';
    }
    qr.innerHTML = html;
  }

  function pintarPasos(tick, final) {
    // Paso 1: el correo llega, se ilumina el código y se toca el botón
    var p1 = final ? 2 : tick % 6;
    if (correo) {
      correo.setAttribute('data-f', String(p1));
      var boton = correo.querySelector('.correo-boton');
      if (boton) {
        var rc = correo.getBoundingClientRect(), rb = boton.getBoundingClientRect();
        correo.style.setProperty('--cursor-x', (rb.left - rc.left + rb.width * 0.55) + 'px');
        correo.style.setProperty('--cursor-y', (rb.top - rc.top + rb.height * 0.45) + 'px');
      }
    }
    // Paso 2: los invitados se confirman uno por uno
    var p2 = final ? 6 : tick % 7;
    var n = Math.min(p2, 3);
    Array.prototype.forEach.call(filasInv, function (f, i) {
      var ok = i < n;
      f.classList.toggle('ok', ok);
      f.classList.toggle('nuevo', ok && i === n - 1 && p2 <= 3);
      f.querySelector('.inv-estado').textContent = ok ? 'Pase enviado' : 'Pendiente';
    });
    if (invCuenta) invCuenta.textContent = n;
    if (invBarra) invBarra.style.width = Math.round(n / 3 * 100) + '%';
    if (invitados) invitados.classList.toggle('sin-juramento', p2 < 4);
    // Paso 3: se reparten las butacas y aparece la B-14
    var p3 = final ? 6 : tick % 8;
    var asignados = 0;
    butacas.forEach(function (b) {
      var tipo = '';
      if (b.r <= 2 && p3 >= (b.r <= 1 ? 2 : 3)) tipo = 'grad';
      if (b.r === 3 && p3 >= 3 && b.c < 12) tipo = 'acomp';
      if ((b.r === 4 || b.r === 5) && p3 >= 4 && b.c < (b.r === 4 ? 12 : 8)) tipo = 'acomp';
      if (b.r === 6 && (b.c === 6 || b.c === 7)) tipo = 'res';
      if (tipo === 'grad' || tipo === 'acomp') asignados++;
      var mia = b.r === 1 && b.c === 13 && p3 >= 5;
      b.el.className = 'butaca' + (b.c === 7 ? ' pasillo' : '') + (tipo ? ' ' + tipo : '') + (mia ? ' mia' : '');
    });
    if (salaCuenta) salaCuenta.textContent = asignados;
    if (salaBarra) salaBarra.style.width = Math.round(asignados / 74 * 100) + '%';
    if (sala) { sala.classList.toggle('apretando', p3 === 1); sala.classList.toggle('con-cartel', p3 >= 5); }
    // Paso 4: escanea, deja pasar, vuelve a escanear y rechaza otra ceremonia
    var q = final ? 2 : tick % 8;
    var est = (q <= 1 || q === 5) ? 'scan' : (q <= 4 ? 'ok' : 'no');
    if (puerta) {
      puerta.setAttribute('data-estado', est);
      wallet.setAttribute('data-estado', est);
      pTitulo.textContent = est === 'ok' ? 'Puede pasar' : (est === 'no' ? 'No puede pasar' : 'Escaneando…');
      pDetalle.textContent = est === 'ok' ? 'Martina Rossi + 3 · Butaca B-14' : (est === 'no' ? 'La credencial es de otra ceremonia' : 'Apuntá al QR de la credencial');
    }
  }

  /* ───────── Arranque ───────── */
  var relojes = [];
  var tick = 0;
  function arrancar() {
    relojes.forEach(clearInterval);
    relojes = [];
    if (quieto) {
      pintarPasos(0, true);
      if (rota) rota.parentNode.classList.add('quieto');
      return;
    }
    relojes.push(setInterval(avanzarBento, 2600));
    relojes.push(setInterval(avanzarDemo, 2400));
    relojes.push(setInterval(avanzarGracias, 2200));
    relojes.push(setInterval(function () { tick++; pintarPasos(tick, false); }, 1100));
  }

  pintar();
  pintarPasos(0, quieto);
  arrancar();

  if (consultaMovimiento) {
    var cambio = function () { quieto = consultaMovimiento.matches; arrancar(); pintarPasos(tick, quieto); };
    if (consultaMovimiento.addEventListener) consultaMovimiento.addEventListener('change', cambio);
    else if (consultaMovimiento.addListener) consultaMovimiento.addListener(cambio);
  }
})();
