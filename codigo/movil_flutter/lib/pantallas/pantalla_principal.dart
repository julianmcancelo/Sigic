import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import '../nucleo/tema/tema_sigic.dart';
import '../servicios/servicio_almacenamiento.dart';
import '../servicios/servicio_api.dart';
import '../servicios/servicio_shorebird.dart';
import '../servicios/servicio_release.dart';
import '../servicios/servicio_estado_remoto.dart';
import 'pantalla_inicio_sistema.dart';
import 'pantalla_bloqueo_remoto.dart';
import '../widgets/modales_autenticacion.dart';
import 'pestanas/pestana_asistencia.dart';
import 'pestanas/pestana_ajustes.dart';
import 'pestanas/pestana_escaner.dart';

class PantallaPrincipal extends StatefulWidget {
  const PantallaPrincipal({super.key});

  @override
  State<PantallaPrincipal> createState() => _PantallaPrincipalState();
}

class _PantallaPrincipalState extends State<PantallaPrincipal> {
  late final ServicioApi _servicioApi;
  late final ServicioShorebird _servicioShorebird;
  final ServicioRelease _servicioRelease = ServicioRelease();
  final ServicioEstadoRemoto _servicioEstadoRemoto = ServicioEstadoRemoto();

  int _indiceActual = 0;
  String? _mensajeShorebird;
  ReleaseDisponible? _releasePendiente;
  EstadoRemoto? _estadoRemoto;
  bool _reintentandoEstadoRemoto = false;
  int _revisionSesion = 0;
  bool _inicializandoSistema = true;
  bool _tieneSesion = false;
  bool _buscandoActualizaciones = false;
  String _estadoInicio = 'Preparando todo…';
  Timer? _timerHeartbeat;

  @override
  void initState() {
    super.initState();
    final almacenamiento = ServicioAlmacenamiento();
    _servicioApi = ServicioApi(almacenamiento);
    _servicioShorebird = ServicioShorebird();
    _verificarSesion();
    _inicializarShorebird();
    _iniciarHeartbeat();
  }

  @override
  void dispose() {
    _timerHeartbeat?.cancel();
    super.dispose();
  }

  void _iniciarHeartbeat() {
    _timerHeartbeat = Timer.periodic(const Duration(seconds: 45), (_) async {
      _servicioApi.pingDispositivo();
      final remoto = await _servicioEstadoRemoto.consultar();
      if (!mounted || remoto == null) return;
      if (remoto.bloqueado != (_estadoRemoto?.bloqueado ?? false)) {
        setState(() => _estadoRemoto = remoto);
      }
    });
  }

  Future<void> _reintentarEstadoRemoto() async {
    setState(() => _reintentandoEstadoRemoto = true);
    final remoto = await _servicioEstadoRemoto.consultar();
    if (!mounted) return;
    setState(() {
      _reintentandoEstadoRemoto = false;
      if (remoto != null) _estadoRemoto = remoto;
    });
  }

  Future<void> _verificarSesion() async {
    final token = await _servicioApi.obtenerTokenGuardado();

    if (mounted) {
      setState(() {
        _tieneSesion = token != null && token.isNotEmpty;
      });
    }
  }

  void _mostrarAvisoAccesoRequerido() {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: const Row(
            children: [
              Icon(Icons.lock_outline_rounded, color: Colors.white, size: 20),
              SizedBox(width: 10),
              Expanded(
                child: Text('Iniciá sesión para ver Asistencia y Ajustes.'),
              ),
            ],
          ),
          action: SnackBarAction(
            label: 'Ingresar',
            textColor: const Color(0xFF7DD3FC),
            onPressed: _abrirModalLoginDesdePrincipal,
          ),
          duration: const Duration(seconds: 4),
        ),
      );
  }

  Future<void> _abrirModalLoginDesdePrincipal() async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => ModalLoginManual(
        servicioApi: _servicioApi,
        alIniciarExito: (usuario) {
          _verificarSesion();
          setState(() {
            _revisionSesion++;
          });
          showModalBottomSheet<void>(
            context: context,
            isScrollControlled: true,
            backgroundColor: Colors.transparent,
            builder: (context) => ModalBienvenidaSesion(
              usuario: usuario,
              alContinuar: () => Navigator.of(context).pop(),
            ),
          );
        },
      ),
    );
  }

  Future<void> _buscarActualizacionesEnSplash() async {
    setState(() {
      _buscandoActualizaciones = true;
      _estadoInicio = 'Buscando novedades…';
    });
    try {
      final mensaje = await _servicioShorebird.buscarYDescargarActualizacion();
      final release = await _servicioRelease.buscarNuevaRelease();
      if (!mounted) return;
      setState(() {
        _buscandoActualizaciones = false;
        _mensajeShorebird = mensaje;
        _releasePendiente = release;
        _estadoInicio =
            mensaje ??
            (release != null
                ? 'Hay una versión nueva disponible.'
                : 'Todo al día.');
      });
      if (release != null) {
        await _avisarNuevaRelease();
      }
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _buscandoActualizaciones = false;
        _estadoInicio = 'No se pudo verificar actualizaciones.';
      });
    }
  }

  Future<void> _inicializarShorebird() async {
    final inicio = DateTime.now();
    final resultados = await Future.wait<dynamic>([
      _servicioShorebird.buscarYDescargarActualizacion(),
      _servicioEstadoRemoto.consultar(),
    ]);
    final mensaje = resultados[0] as String?;
    final remoto = resultados[1] as EstadoRemoto?;
    final transcurrido = DateTime.now().difference(inicio);
    final espera = const Duration(milliseconds: 1200) - transcurrido;
    if (espera > Duration.zero) {
      await Future<void>.delayed(espera);
    }
    if (!mounted) {
      return;
    }
    setState(() {
      _mensajeShorebird = mensaje;
      if (remoto != null) _estadoRemoto = remoto;
      _estadoInicio = mensaje ?? '¡Listo!';
      _inicializandoSistema = false;
    });
    if (remoto?.bloqueado == true) return;
    _servicioApi.registrarDispositivo();
    _avisarNuevaRelease();
  }

  Future<void> _avisarNuevaRelease() async {
    final release = await _servicioRelease.buscarNuevaRelease();
    if (!mounted || release == null) return;
    setState(() {
      _releasePendiente = release;
    });
    await showDialog<void>(
      context: context,
      barrierDismissible: !release.required,
      builder: (context) => AlertDialog(
        icon: const Icon(
          Icons.system_update_rounded,
          size: 34,
          color: TemaSigic.azulPrincipal,
        ),
        title: const Text('Hay una versión nueva', textAlign: TextAlign.center),
        content: Text(
          release.notes.trim().isEmpty
              ? 'Descargá SiGIC ${release.version} para tener las últimas mejoras.'
              : release.notes,
          textAlign: TextAlign.center,
        ),
        actionsAlignment: MainAxisAlignment.center,
        actions: [
          if (!release.required)
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Más tarde'),
            ),
          FilledButton(
            onPressed: () async {
              final url = Uri.tryParse(release.apkUrl);
              if (url != null) {
                await launchUrl(url, mode: LaunchMode.externalApplication);
              }
            },
            style: FilledButton.styleFrom(minimumSize: const Size(150, 48)),
            child: const Text('Descargar'),
          ),
        ],
      ),
    );
  }

  DateTime? _ultimoToqueAtras;

  void _manejarRetroceso() {
    if (_indiceActual != 0) {
      setState(() {
        _indiceActual = 0;
      });
      return;
    }

    final ahora = DateTime.now();
    if (_ultimoToqueAtras == null ||
        ahora.difference(_ultimoToqueAtras!) > const Duration(seconds: 2)) {
      _ultimoToqueAtras = ahora;
      ScaffoldMessenger.of(context).hideCurrentSnackBar();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Tocá de nuevo para salir'),
          duration: Duration(seconds: 2),
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    SystemNavigator.pop();
  }

  @override
  Widget build(BuildContext context) {
    if (_inicializandoSistema) {
      return PantallaInicioSistema(
        estado: _estadoInicio,
        alBuscarActualizaciones: _buscarActualizacionesEnSplash,
        alContinuar: () => setState(() => _inicializandoSistema = false),
        buscando: _buscandoActualizaciones,
      );
    }

    if (_estadoRemoto?.bloqueado == true) {
      return PantallaBloqueoRemoto(
        titulo: _estadoRemoto!.titulo,
        mensaje: _estadoRemoto!.mensaje,
        reintentando: _reintentandoEstadoRemoto,
        alReintentar: _reintentarEstadoRemoto,
      );
    }

    final pantallas = [
      PestanaEscaner(
        servicioApi: _servicioApi,
        mensajeShorebird: _mensajeShorebird,
        revisionSesion: _revisionSesion,
        alCambiarSesion: () {
          _verificarSesion();
          setState(() {
            _revisionSesion++;
          });
        },
      ),
      PestanaAsistencia(
        servicioApi: _servicioApi,
        revisionSesion: _revisionSesion,
      ),
      PestanaAjustes(
        servicioApi: _servicioApi,
        servicioShorebird: _servicioShorebird,
        alCambiarSesion: () {
          _verificarSesion();
          setState(() {
            _revisionSesion++;
            _indiceActual = 0;
          });
        },
      ),
    ];

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        _manejarRetroceso();
      },
      child: Scaffold(
        body: IndexedStack(index: _indiceActual, children: pantallas),
        bottomNavigationBar: DecoratedBox(
          decoration: BoxDecoration(
            border: Border(
              top: BorderSide(color: PaletaSigic.de(context).borde),
            ),
          ),
          child: NavigationBar(
            labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
            selectedIndex: _indiceActual,
            onDestinationSelected: (indice) {
              if (indice != 0 && !_tieneSesion) {
                _mostrarAvisoAccesoRequerido();
                return;
              }
              setState(() {
                _indiceActual = indice;
              });
            },
            destinations: [
              const NavigationDestination(
                icon: Icon(Icons.qr_code_scanner_rounded),
                selectedIcon: Icon(Icons.qr_code_scanner_rounded),
                label: 'Escanear',
              ),
              NavigationDestination(
                icon: Icon(
                  _tieneSesion
                      ? Icons.people_alt_outlined
                      : Icons.lock_outline_rounded,
                ),
                selectedIcon: const Icon(Icons.people_alt_rounded),
                label: 'Asistencia',
              ),
              NavigationDestination(
                icon: Badge(
                  isLabelVisible: _releasePendiente != null,
                  backgroundColor: TemaSigic.error,
                  smallSize: 8,
                  child: Icon(
                    _tieneSesion
                        ? Icons.tune_rounded
                        : Icons.lock_outline_rounded,
                  ),
                ),
                selectedIcon: Badge(
                  isLabelVisible: _releasePendiente != null,
                  backgroundColor: TemaSigic.error,
                  smallSize: 8,
                  child: const Icon(Icons.tune_rounded),
                ),
                label: 'Ajustes',
              ),
            ],
          ),
        ),
      ),
    );
  }
}
