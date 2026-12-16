import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../modelos/ceremonia.dart';
import '../../modelos/ceremonia_autorizada.dart';
import '../../modelos/estadisticas_acceso.dart';
import '../../modelos/resultado_escaneo.dart';
import '../../modelos/usuario_sesion.dart';
import '../../nucleo/tema/tema_sigic.dart';
import '../../servicios/servicio_api.dart';
import '../../servicios/servicio_feedback.dart';
import '../../widgets/modales_autenticacion.dart';
import '../../widgets/sigic_ui.dart';
import '../../widgets/visor_camara_widget.dart';

class PestanaEscaner extends StatefulWidget {
  const PestanaEscaner({
    super.key,
    required this.servicioApi,
    required this.revisionSesion,
    this.mensajeShorebird,
    this.alCambiarSesion,
  });

  final ServicioApi servicioApi;
  final int revisionSesion;
  final String? mensajeShorebird;
  final VoidCallback? alCambiarSesion;

  @override
  State<PestanaEscaner> createState() => _PestanaEscanerState();
}

class _PestanaEscanerState extends State<PestanaEscaner> {
  UsuarioSesion? _usuario;
  Ceremonia? _ceremonia;
  List<CeremoniaAutorizada> _ceremoniasAutorizadas = const [];
  EstadisticasAcceso? _estadisticas;
  String? _token;
  String? _error;
  String _mensajeSesion = 'Comprobando credenciales...';
  EstadoSesion _estadoSesion = EstadoSesion.comprobando;
  bool _cargando = true;
  bool _cargandoEscaneo = false;
  bool _mostrandoCamara = false;
  bool _escaneoBloqueado = false;
  ResultadoEscaneo? _resultado;

  /// Rechazo del último escaneo (otra ceremonia, desconocido, etc.).
  ExcepcionApi? _rechazo;
  final TextEditingController _controladorCodigoManual =
      TextEditingController();

  final MobileScannerController _controladorCamara = MobileScannerController(
    facing: CameraFacing.back,
    detectionSpeed: DetectionSpeed.noDuplicates,
    formats: const [BarcodeFormat.qrCode],
  );

  @override
  void initState() {
    super.initState();
    _cargarPantalla();
  }

  @override
  void didUpdateWidget(covariant PestanaEscaner oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.revisionSesion != widget.revisionSesion) {
      _cargarPantalla();
    }
  }

  @override
  void dispose() {
    _controladorCodigoManual.dispose();
    _controladorCamara.dispose();
    super.dispose();
  }

  Future<void> _cargarPantalla() async {
    setState(() {
      _cargando = true;
      _error = null;
      _estadoSesion = EstadoSesion.comprobando;
      _mensajeSesion = 'Comprobando credenciales...';
    });

    try {
      final token = await widget.servicioApi.obtenerTokenGuardado();
      final usuario = await widget.servicioApi.obtenerUsuarioGuardado();

      Ceremonia? ceremonia;
      List<CeremoniaAutorizada> ceremoniasAutorizadas = const [];
      EstadisticasAcceso? estadisticas;
      UsuarioSesion? usuarioValidado = usuario;
      EstadoSesion estadoSesion = EstadoSesion.invitado;
      String mensajeSesion = 'Sin sesion de porteria';

      if (token != null) {
        try {
          final resultados = await Future.wait([
            widget.servicioApi.obtenerSesionActual(),
            widget.servicioApi.obtenerCeremoniaActiva(),
            widget.servicioApi.obtenerCeremoniasAutorizadas(),
            widget.servicioApi.obtenerEstadisticas(),
          ]);
          usuarioValidado = resultados[0] as UsuarioSesion?;
          ceremonia = resultados[1] as Ceremonia?;
          ceremoniasAutorizadas = resultados[2] as List<CeremoniaAutorizada>;
          estadisticas = resultados[3] as EstadisticasAcceso?;
          estadoSesion = EstadoSesion.autenticado;
          mensajeSesion = 'Sesion verificada y protegida';
        } catch (error) {
          if (usuario != null) {
            estadoSesion = EstadoSesion.sinConexion;
            mensajeSesion = 'Sin conexion. Sesion pendiente de validar';
          } else {
            estadoSesion = EstadoSesion.expirada;
            mensajeSesion = 'La sesion vencio. Inicia sesion nuevamente';
          }
        }
      }

      if (!mounted) {
        return;
      }

      setState(() {
        _token = token;
        _usuario = usuarioValidado;
        _ceremonia = ceremonia;
        _ceremoniasAutorizadas = ceremoniasAutorizadas;
        _estadisticas = estadisticas;
        _estadoSesion = estadoSesion;
        _mensajeSesion = mensajeSesion;
        _cargando = false;
        _mostrandoCamara = false;
      });
    } catch (error) {
      if (!mounted) {
        return;
      }
      setState(() {
        _error = error.toString();
        _estadoSesion = EstadoSesion.sinConexion;
        _mensajeSesion = 'No fue posible verificar la aplicacion';
        _cargando = false;
      });
    }
  }

  Future<void> _cambiarCeremonia(CeremoniaAutorizada seleccionada) async {
    if (seleccionada.activa) return;

    final confirmar = await confirmarSigic(
      context,
      titulo: '¿Cambiar de ceremonia?',
      mensaje: 'Este celular va a controlar el ingreso de "${seleccionada.nombre}".',
      accion: 'Cambiar',
    );

    if (confirmar != true) return;

    setState(() {
      _cargando = true;
      _error = null;
    });

    try {
      await widget.servicioApi.activarCeremonia(seleccionada.id);
      if (!mounted) return;
      avisoRapido(
        context,
        'Ahora controlás: ${seleccionada.nombre}',
        tipo: TipoAviso.exito,
      );
      await _cargarPantalla();
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _cargando = false;
      });
      await _mostrarMensaje(
        'No se pudo cambiar',
        error.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  Future<void> _mostrarSelectorCeremonias() async {
    if (_ceremoniasAutorizadas.isEmpty) return;
    final elegida = await elegirCeremonia(context, _ceremoniasAutorizadas);
    if (elegida != null && !elegida.activa) {
      await _cambiarCeremonia(elegida);
    }
  }

  Future<void> _procesarCodigo(String codigo) async {
    if (_escaneoBloqueado ||
        _cargandoEscaneo ||
        _resultado != null ||
        _rechazo != null) {
      return;
    }

    setState(() {
      _escaneoBloqueado = true;
      _cargandoEscaneo = true;
      _error = null;
    });

    try {
      if (codigo.startsWith('sigic-config:')) {
        final url = codigo.substring('sigic-config:'.length).trim();
        if (widget.servicioApi.esDireccionLocal(url)) {
          throw Exception(
            'Ese código no sirve para el celular. Pedí uno nuevo en la compu.',
          );
        }
        // Con la sesión abierta, un QR de conexión no cambia nada sin preguntar.
        if (_token != null) {
          final seguir = await confirmarSigic(
            context,
            titulo: '¿Cambiar la conexión?',
            mensaje:
                'Este QR conecta la app a otro servidor y cierra tu sesión. Hacelo solo si te lo pidió un coordinador.',
            accion: 'Cambiar',
          );
          if (!seguir) return;
        }
        await widget.servicioApi.guardarApiUrl(url);
        await _mostrarMensaje(
          '¡Listo!',
          'La app quedó conectada correctamente.',
        );
        await _cargarPantalla();
        _cerrarCamara();
        return;
      }

      if (codigo.startsWith('sigic-login:') ||
          codigo.startsWith('sigic-auth:') ||
          codigo.startsWith('sigic-token:')) {
        var token = codigo;
        if (codigo.startsWith('sigic-login:')) {
          token = codigo.substring('sigic-login:'.length).trim();
        } else if (codigo.startsWith('sigic-auth:')) {
          token = codigo.substring('sigic-auth:'.length).trim();
        } else if (codigo.startsWith('sigic-token:')) {
          token = codigo.substring('sigic-token:'.length).trim();
        }
        // Con la sesión abierta, un Pase QR de otra persona no la reemplaza
        // sin preguntar.
        if (_token != null && _usuario != null) {
          final seguir = await confirmarSigic(
            context,
            titulo: '¿Cambiar de usuario?',
            mensaje:
                'Este es un Pase QR de ingreso. Si seguís, se cierra la sesión de ${primerNombre(_usuario!.nombre)} y entra otra persona.',
            accion: 'Cambiar',
          );
          if (!seguir) return;
        }
        final usuario = await widget.servicioApi.iniciarSesionConToken(token);
        _cerrarCamara();
        await _cargarPantalla();
        widget.alCambiarSesion?.call();
        _mostrarModalBienvenida(usuario);
        return;
      }

      if (_estadoSesion == EstadoSesion.invitado) {
        throw Exception(
          'Primero iniciá sesión con tu Pase QR o con tu correo.',
        );
      }

      final resultado = await widget.servicioApi.buscarInvitadoOGrupo(codigo);
      if (!mounted) {
        return;
      }
      setState(() {
        _resultado = resultado;
      });
    } on ExcepcionApi catch (error) {
      if (error.esRechazoDeAcceso) {
        _mostrarRechazo(error);
      } else {
        await _mostrarMensaje('Error', error.mensaje);
      }
    } on ExcepcionApi catch (error) {
      if (error.esRechazoDeAcceso) {
        _mostrarRechazo(error);
      } else {
        await _mostrarMensaje('Error', error.mensaje);
      }
    } catch (error) {
      await _mostrarMensaje(
        'Error',
        error.toString().replaceFirst('Exception: ', ''),
      );
    } finally {
      if (mounted) {
        setState(() {
          _cargandoEscaneo = false;
          _escaneoBloqueado = false;
        });
      }
    }
  }

  Future<void> _acreditarInvitado(String id) async {
    setState(() {
      _cargandoEscaneo = true;
    });
    try {
      final respuesta = await widget.servicioApi.acreditarInvitado(id);
      await _cargarPantalla();
      if (!mounted) {
        return;
      }
      final actualizado = _resultado?.marcarInvitadoPresente(id);
      setState(() {
        _resultado = actualizado;
      });
      final yaAcreditado = respuesta['yaAcreditado'] == true;

      if (yaAcreditado) {
        ServicioFeedback.accesoDenegado();
      } else {
        ServicioFeedback.accesoPermitido();
      }

      if (actualizado?.tipo == TipoResultadoEscaneo.individual) {
        // Escaneo continuo: mostramos confirmacion breve y volvemos a la
        // camara automaticamente, sin salir de la pantalla de escaneo.
        if (mounted) {
          avisoRapido(
            context,
            yaAcreditado ? 'Esta persona ya había entrado' : '¡Listo, puede pasar!',
            tipo: yaAcreditado ? TipoAviso.aviso : TipoAviso.exito,
          );
        }
        await Future.delayed(const Duration(milliseconds: 700));
        if (mounted && _resultado?.tipo == TipoResultadoEscaneo.individual) {
          setState(() {
            _resultado = null;
          });
        }
      } else {
        if (mounted) {
          avisoRapido(
            context,
            yaAcreditado ? 'Esta persona ya había entrado' : '¡Listo, puede pasar!',
            tipo: yaAcreditado ? TipoAviso.aviso : TipoAviso.exito,
          );
        }
      }
    } on ExcepcionApi catch (error) {
      if (error.esRechazoDeAcceso) {
        _mostrarRechazo(error);
      } else {
        await _mostrarMensaje('Error', error.mensaje);
      }
    } catch (error) {
      await _mostrarMensaje(
        'Error',
        error.toString().replaceFirst('Exception: ', ''),
      );
    } finally {
      if (mounted) {
        setState(() {
          _cargandoEscaneo = false;
        });
      }
    }
  }

  Future<void> _acreditarGraduado(String id) async {
    setState(() => _cargandoEscaneo = true);
    try {
      final respuesta = await widget.servicioApi.acreditarGraduado(id);
      await _cargarPantalla();
      if (!mounted) return;
      setState(() => _resultado = _resultado?.marcarGraduadoPresente());
      final yaAcreditado = respuesta['yaAcreditado'] == true;
      if (yaAcreditado) {
        ServicioFeedback.accesoDenegado();
      } else {
        ServicioFeedback.accesoPermitido();
      }
      if (mounted) {
        avisoRapido(
          context,
          yaAcreditado ? 'El graduado ya había entrado' : '¡Listo, el graduado puede pasar!',
          tipo: yaAcreditado ? TipoAviso.aviso : TipoAviso.exito,
        );
      }
    } on ExcepcionApi catch (error) {
      if (error.esRechazoDeAcceso) {
        _mostrarRechazo(error);
      } else {
        await _mostrarMensaje('Error', error.mensaje);
      }
    } catch (error) {
      await _mostrarMensaje(
        'Error',
        error.toString().replaceFirst('Exception: ', ''),
      );
    } finally {
      if (mounted) setState(() => _cargandoEscaneo = false);
    }
  }

  Future<void> _acreditarPendientes() async {
    final resultado = _resultado;
    if (resultado == null || resultado.tipo != TipoResultadoEscaneo.grupal) {
      return;
    }
    final ids = resultado.invitadosGrupo
        .where((item) => !item.presente)
        .map((item) => item.id)
        .toList();
    if (ids.isEmpty) {
      if (mounted) avisoRapido(context, 'Ya entraron todos los invitados.');
      return;
    }
    setState(() {
      _cargandoEscaneo = true;
    });
    try {
      final respuesta = await widget.servicioApi.acreditarInvitadosMasivo(ids);
      await _cargarPantalla();
      if (!mounted) {
        return;
      }
      var actualizado = resultado;
      for (final id in ids) {
        actualizado = actualizado.marcarInvitadoPresente(id);
      }
      setState(() {
        _resultado = actualizado;
      });
      final acreditados =
          int.tryParse('${respuesta['cantidad_ingresos']}') ?? ids.length;
      final omitidos = int.tryParse('${respuesta['cantidad_omitidos']}') ?? 0;
      final detalleOmitidos = omitidos > 0
          ? ' ($omitidos ya estaban adentro)'
          : '';
      ServicioFeedback.accesoPermitido();
      if (mounted) {
        avisoRapido(
          context,
          acreditados == 1
              ? '¡Listo! Pasó 1 persona$detalleOmitidos'
              : '¡Listo! Pasaron $acreditados personas$detalleOmitidos',
          tipo: TipoAviso.exito,
        );
      }
    } on ExcepcionApi catch (error) {
      if (error.esRechazoDeAcceso) {
        _mostrarRechazo(error);
      } else {
        await _mostrarMensaje('Error', error.mensaje);
      }
    } catch (error) {
      await _mostrarMensaje(
        'Error',
        error.toString().replaceFirst('Exception: ', ''),
      );
    } finally {
      if (mounted) {
        setState(() {
          _cargandoEscaneo = false;
        });
      }
    }
  }

  Future<void> _abrirModalLoginManual() async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => ModalLoginManual(
        servicioApi: widget.servicioApi,
        alEscanearQR: _abrirCamara,
        alIniciarExito: (usuario) {
          widget.alCambiarSesion?.call();
          _mostrarModalBienvenida(usuario);
          _cargarPantalla();
        },
      ),
    );
  }

  void _mostrarModalBienvenida(UsuarioSesion usuario) {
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

  void _abrirCamara() {
    setState(() {
      _resultado = null;
      _controladorCodigoManual.clear();
      _mostrandoCamara = true;
    });
  }

  void _cerrarCamara() {
    if (!mounted) {
      return;
    }
    setState(() {
      _mostrandoCamara = false;
      _resultado = null;
    });
  }

  void _abrirIngresoManual() {
    mostrarHojaSigic<void>(
      context,
      titulo: 'Buscar a mano',
      subtitulo: 'Escribí el DNI o el legajo de la persona.',
      icono: Icons.keyboard_alt_outlined,
      contenido: (contexto) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(
            controller: _controladorCodigoManual,
            autofocus: true,
            textCapitalization: TextCapitalization.characters,
            textInputAction: TextInputAction.search,
            decoration: const InputDecoration(
              hintText: 'DNI o legajo',
              prefixIcon: Icon(Icons.search_rounded),
            ),
            onSubmitted: (_) => _procesarManual(contexto),
          ),
          const SizedBox(height: 14),
          BotonPrincipal(
            texto: 'Buscar',
            icono: Icons.search_rounded,
            onPressed: () => _procesarManual(contexto),
          ),
        ],
      ),
    );
  }

  void _procesarManual(BuildContext contexto) {
    final codigo = _controladorCodigoManual.text.trim();
    if (codigo.isEmpty) return;
    Navigator.of(contexto).pop();
    _procesarCodigo(codigo);
  }

  void _cerrarTarjetaFlotante() {
    setState(() {
      _resultado = null;
      _rechazo = null;
    });
  }

  /// Muestra el rechazo en rojo, con vibración y sonido de alerta.
  /// El servidor ya lo dejó grabado en la auditoría.
  void _mostrarRechazo(ExcepcionApi error) {
    ServicioFeedback.accesoDenegado();
    if (!mounted) return;
    setState(() {
      _resultado = null;
      _rechazo = error;
    });
  }

  Future<void> _mostrarMensaje(String titulo, String mensaje) async {
    if (!mounted) {
      return;
    }
    await mostrarAvisoSigic(
      context,
      titulo: titulo == 'Error' ? 'Algo no salió bien' : titulo,
      mensaje: mensaje,
      esError: titulo == 'Error' || titulo.startsWith('No se pudo'),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_cargando) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    final tieneAccionAtras =
        _resultado != null || _rechazo != null || _mostrandoCamara;

    return PopScope(
      canPop: !tieneAccionAtras,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        if (_resultado != null || _rechazo != null) {
          _cerrarTarjetaFlotante();
        } else if (_mostrandoCamara) {
          _cerrarCamara();
        }
      },
      child: Scaffold(
        body: SafeArea(
          top: !_mostrandoCamara,
          bottom: false,
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 250),
            child: _mostrandoCamara
                ? _construirVistaCamaraConTarjeta(context)
                : _construirVistaInicioConTarjeta(context),
          ),
        ),
      ),
    );
  }

  // ─── INICIO ────────────────────────────────────────────────────

  Widget _construirVistaInicio(BuildContext context) {
    final p = PaletaSigic.de(context);
    final sinSesion = _token == null;

    return RefreshIndicator(
      key: const ValueKey('inicio'),
      onRefresh: _cargarPantalla,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 28),
        children: [
          _construirEncabezado(p),
          const SizedBox(height: 16),
          if (sinSesion) ...[
            _TarjetaIniciarSesion(
              alEscanearQR: _abrirCamara,
              alIngresarConCorreo: _abrirModalLoginManual,
            ),
            const SizedBox(height: 14),
            TarjetaSigic(
              padding: EdgeInsets.zero,
              child: FilaOpcion(
                icono: Icons.help_outline_rounded,
                titulo: '¿Cómo entro?',
                subtitulo: 'Con tu Pase QR o tu correo',
                divisor: false,
                onTap: () {
                  showModalBottomSheet<void>(
                    context: context,
                    isScrollControlled: true,
                    useSafeArea: true,
                    backgroundColor: Colors.transparent,
                    builder: (context) => const ModalGuiaInicioSesion(),
                  );
                },
              ),
            ),
          ] else ...[
            if (_ceremonia != null)
              _TarjetaCeremoniaActiva(
                ceremonia: _ceremonia!,
                estadisticas: _estadisticas,
                puedeCambiar: _ceremoniasAutorizadas.length > 1,
                onCambiarCeremonia: _mostrarSelectorCeremonias,
              )
            else if (_ceremoniasAutorizadas.isNotEmpty)
              TarjetaSigic(
                colorBorde: const Color(0xFFFDE68A),
                color: p.avisoSuave,
                onTap: _mostrarSelectorCeremonias,
                child: Row(
                  children: [
                    IconoCaja(
                      icono: Icons.event_available_rounded,
                      fondo: p.superficie,
                      color: p.avisoTexto,
                      tamano: 44,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Elegí una ceremonia',
                            style: TextStyle(
                              fontSize: 15.5,
                              fontWeight: FontWeight.w800,
                              color: p.avisoTexto,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Tocá acá para elegir cuál controla este celular.',
                            style: TextStyle(
                              fontSize: 12.5,
                              color: p.avisoTexto,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Icon(Icons.chevron_right_rounded, color: p.avisoTexto),
                  ],
                ),
              ),
            const SizedBox(height: 12),
            _BotonEscanear(alTocar: _abrirCamara),
            const SizedBox(height: 12),
            _construirBuscadorDinamico(context, p),
          ],
          if (_estadoSesion == EstadoSesion.sinConexion ||
              _estadoSesion == EstadoSesion.expirada) ...[
            const SizedBox(height: 12),
            _AvisoEstado(
              sinConexion: _estadoSesion == EstadoSesion.sinConexion,
              alReintentar: _cargarPantalla,
              alIngresar: _abrirModalLoginManual,
            ),
          ],
          if (_error != null &&
              _estadoSesion != EstadoSesion.sinConexion &&
              _estadoSesion != EstadoSesion.expirada) ...[
            const SizedBox(height: 12),
            _AvisoEstado(
              sinConexion: true,
              alReintentar: _cargarPantalla,
              alIngresar: _abrirModalLoginManual,
            ),
          ],
        ],
      ),
    );
  }

  Widget _construirEncabezado(PaletaSigic p) {
    final usuario = _usuario;
    final sinSesion = _token == null;

    final etiqueta = switch (_estadoSesion) {
      EstadoSesion.autenticado => EtiquetaSigic(
          texto: 'En línea',
          fondo: p.exitoSuave,
          color: p.exitoTexto,
          punto: true,
        ),
      EstadoSesion.sinConexion => EtiquetaSigic(
          texto: 'Sin conexión',
          fondo: p.avisoSuave,
          color: p.avisoTexto,
          punto: true,
        ),
      EstadoSesion.expirada => EtiquetaSigic(
          texto: 'Sesión vencida',
          fondo: p.errorSuave,
          color: p.errorTexto,
          punto: true,
        ),
      _ => EtiquetaSigic(
          texto: 'Sin sesión',
          fondo: p.avisoSuave,
          color: p.avisoTexto,
          punto: true,
        ),
    };

    return Row(
      children: [
        if (sinSesion || usuario == null)
          Container(
            width: 44,
            height: 44,
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: p.borde),
            ),
            child: Image.asset(
              'assets/imagenes/logo-oficial.png',
              fit: BoxFit.contain,
              semanticLabel: 'SiGIC',
            ),
          )
        else
          AvatarIniciales(
            nombre: usuario.nombre,
            fondo: p.primario,
            color: Colors.white,
          ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                sinSesion || usuario == null
                    ? 'Instituto Beltrán'
                    : rolAmable(usuario.rol),
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: p.textoSuave,
                ),
              ),
              const SizedBox(height: 1),
              Text(
                sinSesion || usuario == null
                    ? 'SiGIC Accesos'
                    : 'Hola, ${primerNombre(usuario.nombre)}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 21,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.4,
                  color: p.texto,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 8),
        Tooltip(message: _mensajeSesion, child: etiqueta),
      ],
    );
  }

  Widget _construirBuscadorDinamico(BuildContext context, PaletaSigic p) {
    void buscar() {
      final codigo = _controladorCodigoManual.text.trim();
      if (codigo.isEmpty) return;
      FocusScope.of(context).unfocus();
      if (_resultado != null) {
        setState(() => _resultado = null);
      }
      _procesarCodigo(codigo);
    }

    return TarjetaSigic(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.keyboard_alt_outlined,
                size: 19,
                color: p.primarioTexto,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  '¿No anda el QR? Buscalo a mano',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: p.texto,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _controladorCodigoManual,
                  textCapitalization: TextCapitalization.characters,
                  textInputAction: TextInputAction.search,
                  onSubmitted: (_) => buscar(),
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    hintText: 'DNI o legajo',
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 14,
                    ),
                    suffixIcon: _controladorCodigoManual.text.isEmpty
                        ? null
                        : IconButton(
                            tooltip: 'Borrar',
                            icon: const Icon(Icons.close_rounded, size: 19),
                            onPressed: () {
                              _controladorCodigoManual.clear();
                              setState(() {});
                            },
                          ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              SizedBox(
                width: 52,
                height: 52,
                child: FilledButton(
                  onPressed: _cargandoEscaneo ? null : buscar,
                  style: FilledButton.styleFrom(
                    padding: EdgeInsets.zero,
                    minimumSize: const Size(52, 52),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                  child: _cargandoEscaneo
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.4,
                            color: Colors.white,
                          ),
                        )
                      : const Icon(
                          Icons.search_rounded,
                          semanticLabel: 'Buscar',
                        ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _construirVistaInicioConTarjeta(BuildContext context) {
    return Stack(
      key: const ValueKey('inicio-con-tarjeta'),
      children: [
        Positioned.fill(child: _construirVistaInicio(context)),
        if (_resultado != null || _rechazo != null)
          Positioned.fill(
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: _cerrarTarjetaFlotante,
              child: Container(
                color: const Color(0x8C08131E),
                alignment: Alignment.bottomCenter,
                child: GestureDetector(
                  onTap: () {},
                  child: _construirHojaResultado(context),
                ),
              ),
            ),
          ),
      ],
    );
  }

  /// Hoja de abajo: el resultado del escaneo o el rechazo.
  Widget _construirHojaResultado(BuildContext context) {
    final rechazo = _rechazo;
    if (rechazo != null) {
      return _construirContenedorHoja(
        context,
        _TarjetaRechazo(error: rechazo, alCerrar: _cerrarTarjetaFlotante),
      );
    }
    return _construirTarjetaFlotante(context, _resultado!);
  }

  // ─── CAMARA + TARJETA FLOTANTE ─────────────────────────────────

  Widget _construirVistaCamaraConTarjeta(BuildContext context) {
    return Stack(
      key: const ValueKey('camara'),
      children: [
        Positioned.fill(
          child: kIsWeb
              ? _construirVistaEscaneoWeb(context)
              : VisorCamaraWidget(
                  controlador: _controladorCamara,
                  alDetectarCodigo: _procesarCodigo,
                  alCerrar: _cerrarCamara,
                  alBuscarAMano: _abrirIngresoManual,
                  estadisticas: _estadisticas,
                  token: _token,
                  nombreCeremonia: _ceremonia?.nombre,
                  enVivo: _resultado?.tipo == TipoResultadoEscaneo.individual,
                ),
        ),
        if (_resultado != null || _rechazo != null)
          Positioned.fill(
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () {},
              child: Align(
                alignment: Alignment.bottomCenter,
                child: _construirHojaResultado(context),
              ),
            ),
          ),
      ],
    );
  }

  Widget _construirContenedorHoja(BuildContext context, Widget contenido) {
    final p = PaletaSigic.de(context);
    return ConstrainedBox(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.82,
      ),
      child: Container(
        width: double.infinity,
        margin: const EdgeInsets.only(top: 40),
        decoration: BoxDecoration(
          color: p.superficie,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
          boxShadow: const [
            BoxShadow(
              color: Color(0x40000000),
              blurRadius: 30,
              offset: Offset(0, -10),
            ),
          ],
        ),
        child: SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 10, 20, 18),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    margin: const EdgeInsets.only(bottom: 14),
                    decoration: BoxDecoration(
                      color: p.borde,
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
                Flexible(child: SingleChildScrollView(child: contenido)),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _construirTarjetaFlotante(
    BuildContext context,
    ResultadoEscaneo resultado,
  ) {
    final Widget contenido;
    if (resultado.tipo == TipoResultadoEscaneo.individual &&
        resultado.invitado != null) {
      contenido = _TarjetaFlotanteInvitado(
        invitado: resultado.invitado!,
        egresadoNombre: resultado.egresadoNombre ?? '',
        cargando: _cargandoEscaneo,
        alAcreditar: () => _acreditarInvitado(resultado.invitado!.id),
        alCerrar: _cerrarTarjetaFlotante,
      );
    } else if (resultado.tipo == TipoResultadoEscaneo.grupal &&
        resultado.grupoEgresado != null) {
      contenido = _TarjetaFlotanteGrupo(
        resultado: resultado,
        cargando: _cargandoEscaneo,
        alAcreditarGraduado: _acreditarGraduado,
        alAcreditarInvitado: _acreditarInvitado,
        alAcreditarPendientes: _acreditarPendientes,
        alCerrar: _cerrarTarjetaFlotante,
      );
    } else {
      contenido = const SizedBox.shrink();
    }
    return _construirContenedorHoja(context, contenido);
  }

  Widget _construirVistaEscaneoWeb(BuildContext context) {
    final p = PaletaSigic.de(context);
    return ColoredBox(
      color: p.fondo,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        children: [
          Row(
            children: [
              IconButton.filledTonal(
                onPressed: _cerrarCamara,
                tooltip: 'Volver',
                icon: const Icon(Icons.arrow_back_rounded),
              ),
              const SizedBox(width: 10),
              Text(
                'Escanear',
                style: TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                  color: p.texto,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          TarjetaSigic(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Icon(
                  Icons.qr_code_2_rounded,
                  size: 64,
                  color: p.primarioTexto,
                ),
                const SizedBox(height: 10),
                Text(
                  'Desde el navegador la cámara puede no funcionar. Pegá o escribí el código acá.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 13.5,
                    height: 1.45,
                    color: p.textoSuave,
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: _controladorCodigoManual,
                  minLines: 1,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    hintText: 'Código, DNI o legajo',
                  ),
                ),
                const SizedBox(height: 14),
                BotonPrincipal(
                  texto: 'Buscar',
                  icono: Icons.search_rounded,
                  cargando: _cargandoEscaneo,
                  onPressed: () {
                    final codigo = _controladorCodigoManual.text.trim();
                    if (codigo.isEmpty) {
                      _mostrarMensaje(
                        'Falta el código',
                        'Escribí o pegá un código para buscar.',
                      );
                      return;
                    }
                    _procesarCodigo(codigo);
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

enum EstadoSesion { comprobando, autenticado, invitado, sinConexion, expirada }

/// Tarjeta para iniciar sesión cuando el celular no tiene sesión.
class _TarjetaIniciarSesion extends StatelessWidget {
  const _TarjetaIniciarSesion({
    required this.alEscanearQR,
    required this.alIngresarConCorreo,
  });

  final VoidCallback alEscanearQR;
  final VoidCallback alIngresarConCorreo;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return TarjetaSigic(
      padding: const EdgeInsets.fromLTRB(20, 22, 20, 20),
      radio: 24,
      child: Column(
        children: [
          Container(
            width: 160,
            height: 160,
            decoration: BoxDecoration(
              color: p.primarioSuave.withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(28),
              border: Border.all(color: p.borde),
            ),
            child: Stack(
              alignment: Alignment.center,
              children: [
                const Positioned.fill(child: _EsquinasVisor(margen: 14, largo: 26, grosor: 3)),
                Container(
                  width: 72,
                  height: 72,
                  decoration: BoxDecoration(
                    color: p.primario,
                    borderRadius: BorderRadius.circular(22),
                    boxShadow: const [
                      BoxShadow(
                        color: Color(0x4D075985),
                        blurRadius: 24,
                        offset: Offset(0, 10),
                      ),
                    ],
                  ),
                  child: const Icon(
                    Icons.lock_outline_rounded,
                    color: Colors.white,
                    size: 34,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          Text(
            'Iniciá sesión',
            style: TextStyle(
              fontSize: 21,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.4,
              color: p.texto,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Entrá con tu cuenta para empezar a recibir a graduados e invitados.',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 14, height: 1.5, color: p.textoSuave),
          ),
          const SizedBox(height: 20),
          BotonPrincipal(
            texto: 'Escanear Pase QR',
            icono: Icons.qr_code_scanner_rounded,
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

/// Las cuatro esquinas del visor, como en el diseño.
class _EsquinasVisor extends StatelessWidget {
  const _EsquinasVisor({
    required this.margen,
    required this.largo,
    required this.grosor,
  });

  final double margen;
  final double largo;
  final double grosor;

  @override
  Widget build(BuildContext context) {
    final c = PaletaSigic.de(context).primario;
    final lado = BorderSide(color: c, width: grosor);
    final radio = Radius.circular(largo * 0.4);
    Widget esquina(Alignment alineacion) {
      final arriba = alineacion.y < 0;
      final izquierda = alineacion.x < 0;
      return Align(
        alignment: alineacion,
        child: Container(
          width: largo,
          height: largo,
          decoration: BoxDecoration(
            border: Border(
              top: arriba ? lado : BorderSide.none,
              bottom: arriba ? BorderSide.none : lado,
              left: izquierda ? lado : BorderSide.none,
              right: izquierda ? BorderSide.none : lado,
            ),
            borderRadius: BorderRadius.only(
              topLeft: arriba && izquierda ? radio : Radius.zero,
              topRight: arriba && !izquierda ? radio : Radius.zero,
              bottomLeft: !arriba && izquierda ? radio : Radius.zero,
              bottomRight: !arriba && !izquierda ? radio : Radius.zero,
            ),
          ),
        ),
      );
    }

    return Padding(
      padding: EdgeInsets.all(margen),
      child: Stack(
        children: [
          esquina(Alignment.topLeft),
          esquina(Alignment.topRight),
          esquina(Alignment.bottomLeft),
          esquina(Alignment.bottomRight),
        ],
      ),
    );
  }
}

/// Tarjeta azul con la ceremonia activa y cuántos entraron.
class _TarjetaCeremoniaActiva extends StatelessWidget {
  const _TarjetaCeremoniaActiva({
    required this.ceremonia,
    required this.estadisticas,
    this.onCambiarCeremonia,
    this.puedeCambiar = false,
  });

  final Ceremonia ceremonia;
  final EstadisticasAcceso? estadisticas;
  final VoidCallback? onCambiarCeremonia;
  final bool puedeCambiar;

  @override
  Widget build(BuildContext context) {
    final stats = estadisticas;
    final total = stats?.totalInvitados ?? 0;
    final presentes = stats?.presentes ?? 0;
    final avance = total > 0 ? (presentes / total).clamp(0.0, 1.0) : 0.0;
    final porcentaje = stats == null
        ? 0
        : (stats.porcentajeAsistencia > 0
              ? stats.porcentajeAsistencia
              : (avance * 100).round());
    final fecha = DateFormat("EEE d 'de' MMM · HH:mm", 'es_AR')
        .format(ceremonia.fecha);

    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: TemaSigic.azulPrincipal,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Stack(
        children: [
          Positioned(
            right: -40,
            top: -50,
            child: Container(
              width: 170,
              height: 170,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(
                  color: Colors.white.withValues(alpha: 0.06),
                  width: 26,
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                width: 7,
                                height: 7,
                                decoration: const BoxDecoration(
                                  color: Color(0xFF22D3EE),
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 7),
                              const Text(
                                'CEREMONIA DE HOY',
                                style: TextStyle(
                                  color: Color(0xFFA5F3FC),
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.9,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            ceremonia.nombre,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 18,
                              height: 1.25,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${fecha[0].toUpperCase()}${fecha.substring(1)} · ${ceremonia.lugar}',
                            style: const TextStyle(
                              color: Color(0xFFBAE6FD),
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (puedeCambiar && onCambiarCeremonia != null) ...[
                      const SizedBox(width: 10),
                      Material(
                        color: Colors.white.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(12),
                        child: InkWell(
                          onTap: onCambiarCeremonia,
                          borderRadius: BorderRadius.circular(12),
                          child: const Padding(
                            padding: EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 10,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.swap_horiz_rounded,
                                  size: 16,
                                  color: Colors.white,
                                ),
                                SizedBox(width: 6),
                                Text(
                                  'Cambiar',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                if (stats != null) ...[
                  const SizedBox(height: 16),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text.rich(
                        TextSpan(
                          children: [
                            TextSpan(
                              text: '$presentes',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 32,
                                fontWeight: FontWeight.w900,
                                letterSpacing: -1,
                              ),
                            ),
                            TextSpan(
                              text: ' / $total adentro',
                              style: const TextStyle(
                                color: Color(0xFFBAE6FD),
                                fontSize: 14.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const Spacer(),
                      Text(
                        '$porcentaje%',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(6),
                    child: LinearProgressIndicator(
                      value: avance,
                      minHeight: 7,
                      backgroundColor: Colors.white.withValues(alpha: 0.16),
                      valueColor: const AlwaysStoppedAnimation(
                        Color(0xFF22D3EE),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Botón grande "Escanear credencial".
class _BotonEscanear extends StatelessWidget {
  const _BotonEscanear({required this.alTocar});

  final VoidCallback alTocar;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return TarjetaSigic(
      onTap: alTocar,
      child: Row(
        children: [
          Container(
            width: 64,
            height: 64,
            decoration: BoxDecoration(
              color: TemaSigic.azulBrillante,
              borderRadius: BorderRadius.circular(20),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x5906B6D4),
                  blurRadius: 18,
                  offset: Offset(0, 8),
                ),
              ],
            ),
            child: const Icon(
              Icons.qr_code_scanner_rounded,
              color: Colors.white,
              size: 32,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Escanear credencial',
                  style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                    color: p.texto,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  'Apuntá al QR del graduado o invitado',
                  style: TextStyle(fontSize: 13, color: p.textoSuave),
                ),
              ],
            ),
          ),
          Icon(Icons.chevron_right_rounded, color: p.primarioTexto, size: 26),
        ],
      ),
    );
  }
}

/// Aviso cuando no hay conexión o la sesión venció.
class _AvisoEstado extends StatelessWidget {
  const _AvisoEstado({
    required this.sinConexion,
    required this.alReintentar,
    required this.alIngresar,
  });

  final bool sinConexion;
  final VoidCallback alReintentar;
  final VoidCallback alIngresar;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final fondo = sinConexion ? p.avisoSuave : p.errorSuave;
    final color = sinConexion ? p.avisoTexto : p.errorTexto;
    return TarjetaSigic(
      color: fondo,
      colorBorde: fondo,
      child: Row(
        children: [
          Icon(
            sinConexion ? Icons.wifi_off_rounded : Icons.lock_clock_outlined,
            color: color,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              sinConexion
                  ? 'Sin conexión. Podés seguir y se guarda todo cuando vuelva.'
                  : 'Tu sesión venció. Volvé a ingresar.',
              style: TextStyle(
                fontSize: 13,
                height: 1.4,
                fontWeight: FontWeight.w600,
                color: color,
              ),
            ),
          ),
          TextButton(
            onPressed: sinConexion ? alReintentar : alIngresar,
            style: TextButton.styleFrom(foregroundColor: color),
            child: Text(sinConexion ? 'Reintentar' : 'Ingresar'),
          ),
        ],
      ),
    );
  }
}

/// Resultado de escanear el QR de un invitado.
class _TarjetaFlotanteInvitado extends StatelessWidget {
  const _TarjetaFlotanteInvitado({
    required this.invitado,
    required this.egresadoNombre,
    required this.cargando,
    required this.alAcreditar,
    required this.alCerrar,
  });

  final InvitadoEscaneado invitado;
  final String egresadoNombre;
  final bool cargando;
  final VoidCallback alAcreditar;
  final VoidCallback alCerrar;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final yaEntro = invitado.presente;
    final hora = _horaDe(invitado.fechaPresente);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            AvatarIniciales(
              nombre: invitado.nombre,
              tamano: 56,
              fondo: yaEntro ? p.avisoSuave : p.primarioSuave,
              color: yaEntro ? p.avisoTexto : p.primarioTexto,
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    invitado.nombre,
                    style: TextStyle(
                      fontSize: 21,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.4,
                      color: p.texto,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    [
                      if (invitado.relacion.isNotEmpty) invitado.relacion,
                      if (egresadoNombre.isNotEmpty) 'Invitado de $egresadoNombre',
                    ].join(' · '),
                    style: TextStyle(fontSize: 13, color: p.textoSuave),
                  ),
                ],
              ),
            ),
          ],
        ),
        if (invitado.discapacidad) ...[
          const SizedBox(height: 12),
          Align(
            alignment: Alignment.centerLeft,
            child: EtiquetaSigic(
              texto: 'Necesita accesibilidad',
              fondo: p.cianSuave,
              color: p.cianTexto,
            ),
          ),
        ],
        const SizedBox(height: 16),
        if (yaEntro) ...[
          _BannerYaEntro(hora: hora),
          const SizedBox(height: 14),
          BotonPrincipal(texto: 'Seguir escaneando', onPressed: alCerrar),
        ] else ...[
          BotonPrincipal(
            texto: 'Dejar pasar',
            icono: Icons.check_rounded,
            color: TemaSigic.exitoFuerte,
            cargando: cargando,
            alto: 56,
            onPressed: alAcreditar,
          ),
          const SizedBox(height: 6),
          TextButton(onPressed: alCerrar, child: const Text('Cancelar')),
        ],
      ],
    );
  }
}

/// Resultado de escanear el QR de un graduado con sus invitados.
class _TarjetaFlotanteGrupo extends StatelessWidget {
  const _TarjetaFlotanteGrupo({
    required this.resultado,
    required this.cargando,
    required this.alAcreditarGraduado,
    required this.alAcreditarInvitado,
    required this.alAcreditarPendientes,
    required this.alCerrar,
  });

  final ResultadoEscaneo resultado;
  final bool cargando;
  final ValueChanged<String> alAcreditarGraduado;
  final ValueChanged<String> alAcreditarInvitado;
  final VoidCallback alAcreditarPendientes;
  final VoidCallback alCerrar;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final grupo = resultado.grupoEgresado!;
    final invitados = resultado.invitadosGrupo;
    final pendientes = invitados.where((item) => !item.presente).length;
    final jura = grupo.formulaJuramento;
    final todosAdentro = grupo.presente && pendientes == 0;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            AvatarIniciales(nombre: grupo.nombre, tamano: 56),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    grupo.nombre,
                    style: TextStyle(
                      fontSize: 21,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.4,
                      color: p.texto,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    grupo.carrera.isEmpty
                        ? 'Graduado/a'
                        : 'Graduado/a · ${grupo.carrera}',
                    style: TextStyle(fontSize: 13, color: p.textoSuave),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            if (grupo.asientoId.isNotEmpty)
              EtiquetaSigic(
                texto: 'Butaca ${grupo.asientoId}',
                fondo: p.primarioSuave,
                color: p.primarioTexto,
              ),
            EtiquetaSigic(
              texto: '${invitados.length + 1} personas',
              fondo: p.neutroSuave,
              color: p.textoSuave,
            ),
            if (jura != null && jura.isNotEmpty)
              EtiquetaSigic(
                texto: jura.toUpperCase().contains('DIOS')
                    ? 'Jura por Dios y la Patria'
                    : 'Jura por la Patria',
                fondo: p.avisoSuave,
                color: p.avisoTexto,
              ),
          ],
        ),
        const SizedBox(height: 16),
        if (todosAdentro) ...[
          const _BannerListo(texto: 'Ya entraron todos los del grupo'),
          const SizedBox(height: 14),
        ],
        Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: p.borde),
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            children: [
              Container(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: p.bordeSuave)),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        '¿Quiénes entran?',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: p.texto,
                        ),
                      ),
                    ),
                    Text(
                      pendientes == 0 && grupo.presente
                          ? 'Todos adentro'
                          : 'Faltan ${pendientes + (grupo.presente ? 0 : 1)}',
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: p.textoSuave,
                      ),
                    ),
                  ],
                ),
              ),
              _FilaPersona(
                nombre: grupo.nombre,
                detalle: 'Graduado/a',
                adentro: grupo.presente,
                cargando: cargando,
                alPasar: () => alAcreditarGraduado(grupo.id),
              ),
              ...invitados.map(
                (invitado) => _FilaPersona(
                  nombre: invitado.nombre,
                  detalle: invitado.relacion.isEmpty
                      ? 'Invitado/a'
                      : 'Invitado/a · ${invitado.relacion}',
                  adentro: invitado.presente,
                  accesibilidad: invitado.discapacidad,
                  cargando: cargando,
                  alPasar: () => alAcreditarInvitado(invitado.id),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        if (pendientes > 0)
          BotonPrincipal(
            texto: pendientes == 1
                ? 'Dejar pasar al invitado'
                : 'Dejar pasar a los $pendientes invitados',
            icono: Icons.check_rounded,
            color: TemaSigic.exitoFuerte,
            cargando: cargando,
            alto: 56,
            onPressed: alAcreditarPendientes,
          )
        else
          BotonPrincipal(texto: 'Seguir escaneando', onPressed: alCerrar),
        if (pendientes > 0) ...[
          const SizedBox(height: 6),
          TextButton(onPressed: alCerrar, child: const Text('Cerrar')),
        ],
      ],
    );
  }
}

/// Una persona dentro del grupo, con su estado.
class _FilaPersona extends StatelessWidget {
  const _FilaPersona({
    required this.nombre,
    required this.detalle,
    required this.adentro,
    required this.cargando,
    required this.alPasar,
    this.accesibilidad = false,
  });

  final String nombre;
  final String detalle;
  final bool adentro;
  final bool cargando;
  final bool accesibilidad;
  final VoidCallback alPasar;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Container(
      constraints: const BoxConstraints(minHeight: 62),
      padding: const EdgeInsets.fromLTRB(16, 10, 12, 10),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: p.bordeSuave)),
      ),
      child: Row(
        children: [
          Container(
            width: 28,
            height: 28,
            decoration: BoxDecoration(
              color: adentro ? p.exitoSuave : p.neutroSuave,
              borderRadius: BorderRadius.circular(9),
            ),
            child: Icon(
              adentro ? Icons.check_rounded : Icons.person_outline_rounded,
              size: 17,
              color: adentro ? p.exitoTexto : p.textoTenue,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  nombre,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w700,
                    color: p.texto,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  accesibilidad ? '$detalle · Accesibilidad' : detalle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 12, color: p.textoSuave),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          if (adentro)
            EtiquetaSigic(
              texto: 'Adentro',
              fondo: p.exitoSuave,
              color: p.exitoTexto,
            )
          else
            SizedBox(
              height: 40,
              child: FilledButton(
                onPressed: cargando ? null : alPasar,
                style: FilledButton.styleFrom(
                  minimumSize: const Size(78, 40),
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  backgroundColor: p.primario,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                  textStyle: const TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                child: const Text('Pasa'),
              ),
            ),
        ],
      ),
    );
  }
}

/// Aviso amarillo: esta persona ya había entrado.
class _BannerYaEntro extends StatelessWidget {
  const _BannerYaEntro({this.hora});

  final String? hora;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: p.avisoSuave,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: const BoxDecoration(
              color: TemaSigic.aviso,
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.priority_high_rounded,
              color: Colors.white,
              size: 22,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Ya había entrado',
                  style: TextStyle(
                    fontSize: 15.5,
                    fontWeight: FontWeight.w800,
                    color: p.avisoTexto,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  hora == null
                      ? 'Este QR ya se usó. Si está afuera, avisá a un coordinador.'
                      : 'Entró a las $hora. Si está afuera, avisá a un coordinador.',
                  style: TextStyle(
                    fontSize: 12.5,
                    height: 1.4,
                    color: p.avisoTexto,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Aviso verde de "listo".
class _BannerListo extends StatelessWidget {
  const _BannerListo({required this.texto});

  final String texto;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: p.exitoSuave,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: TemaSigic.exito,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(Icons.check_rounded, color: Colors.white),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              texto,
              style: TextStyle(
                fontSize: 14.5,
                fontWeight: FontWeight.w800,
                color: p.exitoTexto,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

String? _horaDe(String? fechaIso) {
  if (fechaIso == null || fechaIso.isEmpty) return null;
  final fecha = DateTime.tryParse(fechaIso);
  if (fecha == null) return null;
  return DateFormat('HH:mm', 'es_AR').format(fecha.toLocal());
}

/// Rechazo en rojo: credencial de otra ceremonia, desconocida o sin
/// ceremonia activa. No deja pasar y explica por qué.
class _TarjetaRechazo extends StatelessWidget {
  const _TarjetaRechazo({required this.error, required this.alCerrar});

  final ExcepcionApi error;
  final VoidCallback alCerrar;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final persona = (error.datos['persona'] as Map?)?['nombre']?.toString();
    final otra = (error.datos['ceremoniaCredencial'] as Map?)?['nombre']
        ?.toString();
    final activa = (error.datos['ceremoniaActiva'] as Map?)?['nombre']
        ?.toString();

    final (titulo, icono) = switch (error.codigo) {
      'OTRA_CEREMONIA' => ('Es de otra ceremonia', Icons.event_busy_rounded),
      'SIN_CEREMONIA_ACTIVA' => (
        'No hay ceremonia elegida',
        Icons.event_note_rounded,
      ),
      _ => ('Código desconocido', Icons.help_outline_rounded),
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child: Container(
            width: 84,
            height: 84,
            decoration: BoxDecoration(
              color: p.errorSuave,
              shape: BoxShape.circle,
            ),
            alignment: Alignment.center,
            child: Container(
              width: 58,
              height: 58,
              decoration: const BoxDecoration(
                color: Color(0xFFDC2626),
                shape: BoxShape.circle,
              ),
              child: Icon(icono, color: Colors.white, size: 30),
            ),
          ),
        ),
        const SizedBox(height: 14),
        Text(
          'No puede pasar',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w800,
            letterSpacing: 0.6,
            color: p.errorTexto,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          titulo,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 23,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.4,
            color: p.texto,
          ),
        ),
        const SizedBox(height: 8),
        Text(
          error.mensaje,
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 14.5, height: 1.45, color: p.textoSuave),
        ),
        if (persona != null || otra != null || activa != null) ...[
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: p.fondo,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: p.borde),
            ),
            child: Column(
              children: [
                if (persona != null && persona.isNotEmpty)
                  _FilaDato(etiqueta: 'Persona', valor: persona),
                if (otra != null && otra.isNotEmpty)
                  _FilaDato(etiqueta: 'Su ceremonia', valor: otra),
                if (activa != null && activa.isNotEmpty)
                  _FilaDato(etiqueta: 'Esta ceremonia', valor: activa),
              ],
            ),
          ),
        ],
        const SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.verified_user_outlined, size: 16, color: p.textoTenue),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                'Quedó registrado en el historial de seguridad.',
                style: TextStyle(fontSize: 12, color: p.textoTenue),
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        BotonPrincipal(texto: 'Seguir escaneando', onPressed: alCerrar),
      ],
    );
  }
}

class _FilaDato extends StatelessWidget {
  const _FilaDato({required this.etiqueta, required this.valor});

  final String etiqueta;
  final String valor;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 112,
            child: Text(
              etiqueta,
              style: TextStyle(fontSize: 13, color: p.textoSuave),
            ),
          ),
          Expanded(
            child: Text(
              valor,
              style: TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
                color: p.texto,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
