import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../modelos/ceremonia.dart';
import '../../modelos/estadisticas_acceso.dart';
import '../../modelos/usuario_sesion.dart';
import '../../nucleo/tema/controlador_tema.dart';
import '../../nucleo/tema/tema_sigic.dart';
import '../../servicios/servicio_api.dart';
import '../../servicios/servicio_release.dart';
import '../../servicios/servicio_shorebird.dart';
import '../../widgets/modales_autenticacion.dart';
import '../../widgets/sigic_ui.dart';

/// Versión que se muestra al pie de Ajustes.
const String _versionApp = '1.2.2';

class PestanaAjustes extends StatefulWidget {
  const PestanaAjustes({
    super.key,
    required this.servicioApi,
    required this.servicioShorebird,
    required this.alCambiarSesion,
  });

  final ServicioApi servicioApi;
  final ServicioShorebird servicioShorebird;
  final VoidCallback alCambiarSesion;

  @override
  State<PestanaAjustes> createState() => _PestanaAjustesState();
}

enum _EstadoActualizacion { sinRevisar, buscando, alDia, hayNueva }

class _PestanaAjustesState extends State<PestanaAjustes> {
  final ServicioRelease _servicioRelease = ServicioRelease();
  ReleaseDisponible? _releaseDisponible;
  _EstadoActualizacion _estadoActualizacion = _EstadoActualizacion.sinRevisar;
  bool _iniciandoSesion = false;
  bool? _conexionActiva;
  UsuarioSesion? _usuario;

  Ceremonia? _ceremonia;
  EstadisticasAcceso? _estadisticas;
  bool _cargandoCeremonia = false;

  @override
  void initState() {
    super.initState();
    _cargarDatos();
  }

  Future<void> _cargarDatos() async {
    final apiUrl = await widget.servicioApi.obtenerApiUrl();
    final usuario = await widget.servicioApi.obtenerUsuarioGuardado();
    if (!mounted) return;
    setState(() => _usuario = usuario);
    if (usuario != null) {
      final ok = await widget.servicioApi.probarConexion(apiUrl);
      if (!mounted) return;
      setState(() => _conexionActiva = ok);
      await _cargarCeremonia();
    }
  }

  Future<void> _cargarCeremonia() async {
    if (!mounted) return;
    setState(() => _cargandoCeremonia = true);
    try {
      final resultados = await Future.wait([
        widget.servicioApi.obtenerCeremoniaActiva(),
        widget.servicioApi.obtenerEstadisticas(),
      ]);
      if (!mounted) return;
      setState(() {
        _ceremonia = resultados[0] as Ceremonia?;
        _estadisticas = resultados[1] as EstadisticasAcceso?;
      });
    } catch (_) {
      // Sin conexión por un momento: se reintenta al volver a entrar.
    } finally {
      if (mounted) setState(() => _cargandoCeremonia = false);
    }
  }

  void _mostrarModalBienvenidaUsuario(UsuarioSesion usuario) {
    if (!mounted) return;
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => ModalBienvenidaSesion(
        usuario: usuario,
        alContinuar: () => Navigator.of(context).pop(),
      ),
    );
  }

  void _mostrarDialogoErrorLogin(String mensaje) {
    if (!mounted) return;
    mostrarDialogoErrorLogin(context, mensaje, _abrirEscanerLoginQR);
  }

  void _mostrarAyuda() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (context) => const ModalGuiaInicioSesion(),
    );
  }

  void _abrirLoginConCorreo() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => ModalLoginManual(
        servicioApi: widget.servicioApi,
        alEscanearQR: _abrirEscanerLoginQR,
        alIniciarExito: (usuario) async {
          setState(() => _usuario = usuario);
          widget.alCambiarSesion();
          await _cargarDatos();
          _mostrarModalBienvenidaUsuario(usuario);
        },
      ),
    );
  }

  void _mostrarModalConfiguracionServidor() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => ModalConfiguracionServidor(
        servicioApi: widget.servicioApi,
        alGuardar: (nuevaUrl) async {
          await widget.servicioApi.guardarApiUrl(nuevaUrl);
          await _cargarDatos();
          if (mounted) {
            avisoRapido(context, 'Conexión guardada.', tipo: TipoAviso.exito);
          }
        },
        alEscanearQR: _abrirEscanerLoginQR,
      ),
    );
  }

  Future<void> _abrirEscanerLoginQR() async {
    final codigo = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => const _ModalEscanerLoginQR(),
    );

    if (codigo != null && codigo.trim().isNotEmpty) {
      await _procesarLoginConQR(codigo.trim());
    }
  }

  Future<void> _procesarLoginConQR(String codigo) async {
    setState(() => _iniciandoSesion = true);
    try {
      if (codigo.startsWith('sigic-config:')) {
        final url = codigo.substring('sigic-config:'.length).trim();
        if (widget.servicioApi.esDireccionLocal(url)) {
          throw Exception(
            'Ese código no sirve para el celular. Pedí uno nuevo en la compu.',
          );
        }
        await widget.servicioApi.guardarApiUrl(url);
        if (mounted) {
          avisoRapido(context, 'Conexión guardada.', tipo: TipoAviso.exito);
        }
        return;
      }

      var token = codigo;
      if (codigo.startsWith('sigic-login:')) {
        token = codigo.substring('sigic-login:'.length).trim();
      }

      final usuario = await widget.servicioApi.iniciarSesionConToken(token);
      if (!mounted) return;
      setState(() => _usuario = usuario);
      widget.alCambiarSesion();
      await _cargarDatos();
      _mostrarModalBienvenidaUsuario(usuario);
    } catch (error) {
      _mostrarDialogoErrorLogin(textoDeError(error));
    } finally {
      if (mounted) setState(() => _iniciandoSesion = false);
    }
  }

  Future<void> _cambiarCeremonia() async {
    try {
      final ceremonias = await widget.servicioApi
          .obtenerCeremoniasAutorizadas();
      if (!mounted) return;
      if (ceremonias.isEmpty) {
        avisoRapido(context, 'No tenés ceremonias asignadas por ahora.');
        return;
      }
      final elegida = await elegirCeremonia(context, ceremonias);
      if (elegida == null || elegida.activa) return;
      await widget.servicioApi.activarCeremonia(elegida.id);
      if (!mounted) return;
      avisoRapido(
        context,
        'Ahora controlás: ${elegida.nombre}',
        tipo: TipoAviso.exito,
      );
      widget.alCambiarSesion();
      await _cargarCeremonia();
    } catch (e) {
      if (mounted) avisoRapido(context, textoDeError(e), tipo: TipoAviso.error);
    }
  }

  Future<void> _copiarResumen() async {
    final ceremonia = _ceremonia;
    final stats = _estadisticas;
    final ahora = DateFormat("d/MM/yyyy 'a las' HH:mm", 'es_AR')
        .format(DateTime.now());

    final buffer = StringBuffer()
      ..writeln('SiGIC · Resumen de ingresos')
      ..writeln(ceremonia?.nombre ?? 'Ceremonia')
      ..writeln(ceremonia?.lugar ?? 'Instituto Tecnológico Beltrán')
      ..writeln('Actualizado el $ahora')
      ..writeln('');
    if (stats != null) {
      buffer
        ..writeln(
          'Adentro: ${stats.presentes} de ${stats.totalInvitados} '
          '(${stats.porcentajeAsistencia}%)',
        )
        ..writeln('Graduados: ${stats.totalEgresados}')
        ..writeln('Faltan: ${stats.ausentes}');
    } else {
      buffer.writeln('Todavía no hay números para mostrar.');
    }

    await Clipboard.setData(ClipboardData(text: buffer.toString().trim()));
    if (mounted) {
      avisoRapido(
        context,
        'Resumen copiado. Ya lo podés pegar en un mensaje.',
        tipo: TipoAviso.exito,
      );
    }
  }

  Future<void> _cerrarSesion() async {
    final confirmar = await confirmarSigic(
      context,
      titulo: '¿Cerrar sesión?',
      mensaje: 'Para volver a usar la app en este celular vas a tener que ingresar de nuevo.',
      accion: 'Cerrar sesión',
    );
    if (!confirmar) return;
    await widget.servicioApi.cerrarSesionDispositivo();
    if (!mounted) return;
    setState(() {
      _usuario = null;
      _ceremonia = null;
      _estadisticas = null;
      _conexionActiva = null;
    });
    widget.alCambiarSesion();
  }

  Future<void> _buscarActualizacion() async {
    setState(() => _estadoActualizacion = _EstadoActualizacion.buscando);
    try {
      final mensajeParche = await widget.servicioShorebird
          .buscarYDescargarActualizacion();
      final release = await _servicioRelease.buscarNuevaRelease();
      if (!mounted) return;
      setState(() {
        _releaseDisponible = release;
        _estadoActualizacion = release != null
            ? _EstadoActualizacion.hayNueva
            : _EstadoActualizacion.alDia;
      });
      if (release != null) {
        avisoRapido(context, 'Hay una versión nueva para descargar.');
      } else if (mensajeParche != null) {
        avisoRapido(
          context,
          'Se descargó una mejora. Se aplica la próxima vez que abras la app.',
          tipo: TipoAviso.exito,
        );
      } else {
        avisoRapido(context, 'Tenés la última versión.', tipo: TipoAviso.exito);
      }
    } catch (_) {
      if (!mounted) return;
      setState(() => _estadoActualizacion = _EstadoActualizacion.sinRevisar);
      avisoRapido(
        context,
        'No se pudo revisar. Probá de nuevo con conexión.',
        tipo: TipoAviso.aviso,
      );
    }
  }

  Future<void> _descargarNueva() async {
    final uri = Uri.tryParse(_releaseDisponible?.apkUrl ?? '');
    if (uri != null) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  void _mostrarAcercaDe() {
    mostrarHojaSigic<void>(
      context,
      titulo: 'Acerca de SiGIC',
      contenido: (contexto) => const _ContenidoAcercaDe(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final usuario = _usuario;

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: _cargarDatos,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 28),
            children: [
              Text(
                'Ajustes',
                style: TextStyle(
                  fontSize: 27,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.6,
                  color: p.texto,
                ),
              ),
              const SizedBox(height: 16),
              if (usuario == null)
                _TarjetaSinSesion(
                  cargando: _iniciandoSesion,
                  alEscanearQR: _abrirEscanerLoginQR,
                  alIngresarConCorreo: _abrirLoginConCorreo,
                )
              else
                _TarjetaPerfil(usuario: usuario),
              if (usuario != null) ...[
                const SizedBox(height: 18),
                const TituloSeccion('Ceremonia'),
                _TarjetaCeremonia(
                  ceremonia: _ceremonia,
                  estadisticas: _estadisticas,
                  cargando: _cargandoCeremonia,
                  mostrarNumeros: usuario.esAdministrativo,
                  alCambiar: _cambiarCeremonia,
                  alCopiarResumen: _copiarResumen,
                ),
              ],
              const SizedBox(height: 18),
              const TituloSeccion('Apariencia'),
              ValueListenableBuilder<ThemeMode>(
                valueListenable: modoTemaSigic,
                builder: (context, modo, _) => SelectorSegmentado<ThemeMode>(
                  opciones: const {
                    ThemeMode.light: 'Claro',
                    ThemeMode.dark: 'Oscuro',
                    ThemeMode.system: 'Automático',
                  },
                  valor: modo,
                  alCambiar: (valor) => modoTemaSigic.value = valor,
                ),
              ),
              const SizedBox(height: 18),
              const TituloSeccion('La app'),
              TarjetaSigic(
                padding: EdgeInsets.zero,
                child: Column(
                  children: [
                    FilaOpcion(
                      icono: Icons.sync_rounded,
                      fondoIcono: p.exitoSuave,
                      colorIcono: p.exitoTexto,
                      titulo: 'Buscar actualizaciones',
                      onTap: _estadoActualizacion ==
                              _EstadoActualizacion.buscando
                          ? null
                          : _buscarActualizacion,
                      extremo: _EtiquetaActualizacion(
                        estado: _estadoActualizacion,
                      ),
                    ),
                    if (_releaseDisponible != null)
                      FilaOpcion(
                        icono: Icons.download_rounded,
                        fondoIcono: p.primarioSuave,
                        colorIcono: p.primarioTexto,
                        titulo: 'Descargar la versión ${_releaseDisponible!.version}',
                        subtitulo: _releaseDisponible!.notes.trim().isEmpty
                            ? null
                            : _releaseDisponible!.notes.trim(),
                        onTap: _descargarNueva,
                      ),
                    if (usuario != null)
                      FilaOpcion(
                        icono: _conexionActiva == false
                            ? Icons.wifi_off_rounded
                            : Icons.wifi_rounded,
                        fondoIcono: _conexionActiva == false
                            ? p.avisoSuave
                            : p.primarioSuave,
                        colorIcono: _conexionActiva == false
                            ? p.avisoTexto
                            : p.primarioTexto,
                        titulo: 'Conexión',
                        subtitulo: switch (_conexionActiva) {
                          true => 'Todo conectado',
                          false => 'Sin conexión en este momento',
                          null => 'Revisando…',
                        },
                        onTap: _mostrarModalConfiguracionServidor,
                      ),
                    FilaOpcion(
                      icono: Icons.help_outline_rounded,
                      titulo: 'Ayuda',
                      subtitulo: 'Cómo ingresar y usar la app',
                      onTap: _mostrarAyuda,
                    ),
                    FilaOpcion(
                      icono: Icons.info_outline_rounded,
                      fondoIcono: p.neutroSuave,
                      colorIcono: p.textoSuave,
                      titulo: 'Acerca de SiGIC',
                      divisor: false,
                      onTap: _mostrarAcercaDe,
                    ),
                  ],
                ),
              ),
              if (usuario != null) ...[
                const SizedBox(height: 18),
                BotonSecundario(
                  texto: 'Cerrar sesión',
                  icono: Icons.logout_rounded,
                  color: p.errorTexto,
                  colorBorde: p.errorSuave,
                  onPressed: _cerrarSesion,
                ),
              ],
              const SizedBox(height: 16),
              Center(
                child: Text(
                  'SiGIC $_versionApp · Instituto Tecnológico Beltrán',
                  style: TextStyle(fontSize: 12, color: p.textoTenue),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _TarjetaPerfil extends StatelessWidget {
  const _TarjetaPerfil({required this.usuario});

  final UsuarioSesion usuario;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return TarjetaSigic(
      child: Row(
        children: [
          AvatarIniciales(
            nombre: usuario.nombre,
            tamano: 54,
            fondo: p.primario,
            color: Colors.white,
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  usuario.nombre,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 16.5,
                    fontWeight: FontWeight.w800,
                    color: p.texto,
                  ),
                ),
                if (usuario.email.isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Text(
                    usuario.email,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 12.5, color: p.textoSuave),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          EtiquetaSigic(
            texto: rolAmable(usuario.rol),
            fondo: p.primarioSuave,
            color: p.primarioTexto,
          ),
        ],
      ),
    );
  }
}

class _TarjetaSinSesion extends StatelessWidget {
  const _TarjetaSinSesion({
    required this.cargando,
    required this.alEscanearQR,
    required this.alIngresarConCorreo,
  });

  final bool cargando;
  final VoidCallback alEscanearQR;
  final VoidCallback alIngresarConCorreo;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return TarjetaSigic(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'No iniciaste sesión',
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w800,
              color: p.texto,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            'Entrá con tu Pase QR o con tu correo del Instituto.',
            style: TextStyle(fontSize: 13.5, color: p.textoSuave),
          ),
          const SizedBox(height: 16),
          BotonPrincipal(
            texto: 'Escanear Pase QR',
            icono: Icons.qr_code_scanner_rounded,
            cargando: cargando,
            onPressed: alEscanearQR,
          ),
          const SizedBox(height: 10),
          BotonSecundario(
            texto: 'Ingresar con correo',
            icono: Icons.mail_outline_rounded,
            onPressed: alIngresarConCorreo,
          ),
        ],
      ),
    );
  }
}

class _TarjetaCeremonia extends StatelessWidget {
  const _TarjetaCeremonia({
    required this.ceremonia,
    required this.estadisticas,
    required this.cargando,
    required this.mostrarNumeros,
    required this.alCambiar,
    required this.alCopiarResumen,
  });

  final Ceremonia? ceremonia;
  final EstadisticasAcceso? estadisticas;
  final bool cargando;
  final bool mostrarNumeros;
  final VoidCallback alCambiar;
  final VoidCallback alCopiarResumen;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final c = ceremonia;
    final stats = estadisticas;
    final fecha = c == null
        ? null
        : DateFormat("EEE d 'de' MMM", 'es_AR').format(c.fecha);

    return TarjetaSigic(
      padding: EdgeInsets.zero,
      child: Column(
        children: [
          FilaOpcion(
            icono: Icons.school_outlined,
            titulo: c?.nombre ?? (cargando ? 'Cargando…' : 'Sin ceremonia elegida'),
            subtitulo: c == null
                ? 'Tocá para elegir una'
                : '${fecha![0].toUpperCase()}${fecha.substring(1)} · ${c.lugar}',
            divisor: mostrarNumeros && stats != null,
            onTap: alCambiar,
            extremo: Text(
              c == null ? 'Elegir' : 'Cambiar',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w700,
                color: p.primarioTexto,
              ),
            ),
          ),
          if (mostrarNumeros && stats != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        '${stats.presentes}',
                        style: TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.8,
                          color: p.texto,
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.only(bottom: 4, left: 6),
                        child: Text(
                          'de ${stats.totalInvitados} adentro',
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w600,
                            color: p.textoSuave,
                          ),
                        ),
                      ),
                      const Spacer(),
                      Text(
                        '${stats.porcentajeAsistencia}%',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: p.primarioTexto,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(6),
                    child: LinearProgressIndicator(
                      value: stats.totalInvitados == 0
                          ? 0
                          : (stats.presentes / stats.totalInvitados)
                                .clamp(0.0, 1.0),
                      minHeight: 7,
                      backgroundColor: p.neutroSuave,
                      valueColor: const AlwaysStoppedAnimation(
                        TemaSigic.azulBrillante,
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Graduados: ${stats.totalEgresados} · Faltan: ${stats.ausentes}',
                          style: TextStyle(fontSize: 12.5, color: p.textoSuave),
                        ),
                      ),
                      TextButton.icon(
                        onPressed: alCopiarResumen,
                        icon: const Icon(Icons.copy_rounded, size: 17),
                        label: const Text('Copiar resumen'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _EtiquetaActualizacion extends StatelessWidget {
  const _EtiquetaActualizacion({required this.estado});

  final _EstadoActualizacion estado;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return switch (estado) {
      _EstadoActualizacion.buscando => SizedBox(
          width: 18,
          height: 18,
          child: CircularProgressIndicator(
            strokeWidth: 2.2,
            color: p.primarioTexto,
          ),
        ),
      _EstadoActualizacion.alDia => EtiquetaSigic(
          texto: 'Al día',
          fondo: p.exitoSuave,
          color: p.exitoTexto,
        ),
      _EstadoActualizacion.hayNueva => EtiquetaSigic(
          texto: 'Nueva',
          fondo: p.primarioSuave,
          color: p.primarioTexto,
        ),
      _EstadoActualizacion.sinRevisar => EtiquetaSigic(
          texto: 'Revisar',
          fondo: p.neutroSuave,
          color: p.textoSuave,
        ),
    };
  }
}

class _ContenidoAcercaDe extends StatelessWidget {
  const _ContenidoAcercaDe();

  static const _equipo = [
    'Cancelo Julián',
    'Alfonso Alan Alexis',
    'Contreras Villalba Sol Heilin',
    'Frassia Matías',
    'Santillán Luis Gabriel',
  ];

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Container(
              width: 56,
              height: 56,
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: p.borde),
              ),
              child: Image.asset(
                'assets/imagenes/logo-oficial.png',
                fit: BoxFit.contain,
              ),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'SiGIC Móvil',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                      color: p.texto,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Control de ingresos para las colaciones',
                    style: TextStyle(fontSize: 13, color: p.textoSuave),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Text(
          'Hecha por estudiantes de la Tecnicatura Superior en Analista de Sistemas del Instituto Tecnológico Beltrán.',
          style: TextStyle(fontSize: 13.5, height: 1.5, color: p.textoSuave),
        ),
        const SizedBox(height: 16),
        const TituloSeccion('Equipo'),
        TarjetaSigic(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
          child: Column(
            children: [
              for (final nombre in _equipo)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 7),
                  child: Row(
                    children: [
                      AvatarIniciales(nombre: nombre, tamano: 34),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          nombre,
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: p.texto,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Center(
          child: Text(
            'Versión $_versionApp',
            style: TextStyle(fontSize: 12, color: p.textoTenue),
          ),
        ),
      ],
    );
  }
}

class _ModalEscanerLoginQR extends StatefulWidget {
  const _ModalEscanerLoginQR();

  @override
  State<_ModalEscanerLoginQR> createState() => _ModalEscanerLoginQRState();
}

class _ModalEscanerLoginQRState extends State<_ModalEscanerLoginQR> {
  final MobileScannerController _controlador = MobileScannerController(
    facing: CameraFacing.back,
    detectionSpeed: DetectionSpeed.noDuplicates,
    formats: const [BarcodeFormat.qrCode],
  );
  bool _linterna = false;
  bool _detectado = false;

  @override
  void dispose() {
    _controlador.dispose();
    super.dispose();
  }

  void _onDetect(BarcodeCapture captura) {
    if (_detectado) return;
    for (final barcode in captura.barcodes) {
      final valor = barcode.rawValue;
      if (valor != null && valor.trim().isNotEmpty) {
        _detectado = true;
        Navigator.of(context).pop(valor.trim());
        break;
      }
    }
  }

  Future<void> _alternarLinterna() async {
    try {
      await _controlador.toggleTorch();
      if (mounted) {
        setState(() => _linterna = !_linterna);
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: MediaQuery.of(context).size.height * 0.72,
      decoration: const BoxDecoration(
        color: Color(0xFF0F172A),
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        children: [
          Container(
            margin: const EdgeInsets.only(top: 10, bottom: 8),
            width: 40,
            height: 4,
            decoration: BoxDecoration(
              color: Colors.white24,
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: const [
                      Text(
                        'Escaneá tu Pase QR',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      SizedBox(height: 2),
                      Text(
                        'Lo encontrás en SiGIC Web, al lado de tu nombre',
                        style: TextStyle(
                          color: Color(0xFF94A3B8),
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: _alternarLinterna,
                  icon: Icon(
                    _linterna ? Icons.flash_on : Icons.flash_off,
                    color: _linterna ? const Color(0xFFF59E0B) : Colors.white70,
                  ),
                  tooltip: 'Linterna',
                ),
                IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close, color: Colors.white70),
                  tooltip: 'Cerrar',
                ),
              ],
            ),
          ),
          const Divider(color: Colors.white12, height: 1),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(20),
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    MobileScanner(
                      controller: _controlador,
                      onDetect: _onDetect,
                    ),
                    Container(
                      width: 230,
                      height: 230,
                      decoration: BoxDecoration(
                        border: Border.all(
                          color: const Color(0xFF38BDF8),
                          width: 2.5,
                        ),
                        borderRadius: BorderRadius.circular(16),
                        boxShadow: [
                          BoxShadow(
                            color: const Color(0xFF38BDF8).withValues(
                              alpha: 0.25,
                            ),
                            blurRadius: 16,
                            spreadRadius: 2,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          const Padding(
            padding: EdgeInsets.fromLTRB(16, 0, 16, 16),
            child: Text(
              'Centrá el código dentro del cuadro',
              textAlign: TextAlign.center,
              style: TextStyle(
                color: Color(0xFF64748B),
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

