import 'package:flutter/material.dart';
import '../../modelos/ceremonia.dart';
import '../../modelos/ceremonia_autorizada.dart';
import '../../modelos/grupo_asistencia.dart';
import '../../nucleo/tema/tema_sigic.dart';
import '../../servicios/servicio_api.dart';
import '../../servicios/servicio_feedback.dart';
import '../../servicios/servicio_offline.dart';
import '../../widgets/sigic_ui.dart';

class PestanaAsistencia extends StatefulWidget {
  const PestanaAsistencia({
    super.key,
    required this.servicioApi,
    required this.revisionSesion,
  });

  final ServicioApi servicioApi;
  final int revisionSesion;

  @override
  State<PestanaAsistencia> createState() => _PestanaAsistenciaState();
}

class _PestanaAsistenciaState extends State<PestanaAsistencia> {
  List<GrupoAsistencia> _grupos = const [];
  Ceremonia? _ceremonia;
  List<CeremoniaAutorizada> _ceremoniasAutorizadas = const [];
  bool _cargando = true;
  String? _error;
  String _filtro = 'todos';
  String _busqueda = '';
  int _pendientesSync = 0;

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  @override
  void didUpdateWidget(covariant PestanaAsistencia oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.revisionSesion != widget.revisionSesion) {
      _cargar();
    }
  }

  Future<void> _cargar() async {
    if (mounted) {
      setState(() {
        _cargando = true;
        _error = null;
      });
    }
    try {
      final gruposFuture = widget.servicioApi.obtenerAsistencia();
      final cerActivaFuture = widget.servicioApi.obtenerCeremoniaActiva();
      final cerAutorizadasFuture = widget.servicioApi.obtenerCeremoniasAutorizadas();

      final resultados = await Future.wait([
        gruposFuture,
        cerActivaFuture,
        cerAutorizadasFuture,
      ]);

      if (!mounted) return;

      final grupos = resultados[0] as List<GrupoAsistencia>;
      final cerActiva = resultados[1] as Ceremonia?;
      final cerAutorizadas = resultados[2] as List<CeremoniaAutorizada>;

      // Sincronizar cola si hay conexion y elementos pendientes
      final offline = ServicioOffline();
      final pendientesIniciales = await offline.cantidadPendientes();
      if (pendientesIniciales > 0) {
        final sync = await offline.sincronizarCola(widget.servicioApi);
        if (sync > 0 && mounted) {
          avisoRapido(
            context,
            sync == 1
                ? 'Se envió 1 ingreso que estaba guardado.'
                : 'Se enviaron $sync ingresos que estaban guardados.',
            tipo: TipoAviso.exito,
          );
        }
      }
      final pendientesRestantes = await offline.cantidadPendientes();

      // Guardar en cache local para disponibilidad offline
      if (grupos.isNotEmpty) {
        await offline.guardarPadronLocal(grupos);
      }

      setState(() {
        _grupos = grupos;
        _ceremonia = cerActiva;
        _ceremoniasAutorizadas = cerAutorizadas;
        _pendientesSync = pendientesRestantes;
        _cargando = false;
      });
    } catch (error) {
      if (!mounted) return;
      final offline = ServicioOffline();
      final pendientes = await offline.cantidadPendientes();
      // Intento de rescate desde cache local offline
      final padronCache = await offline.obtenerPadronLocal();
      if (padronCache.isNotEmpty) {
        setState(() {
          _grupos = padronCache;
          _pendientesSync = pendientes;
          _error = 'Sin conexión: mostrando la última lista guardada.';
          _cargando = false;
        });
      } else {
        setState(() {
          _error = error.toString().replaceFirst('Exception: ', '');
          _pendientesSync = pendientes;
          _cargando = false;
        });
      }
    }
  }

  Future<void> _cambiarCeremonia(CeremoniaAutorizada seleccionada) async {
    if (seleccionada.activa) return;

    final confirmar = await confirmarSigic(
      context,
      titulo: '¿Cambiar de ceremonia?',
      mensaje: 'Vas a ver la lista de "${seleccionada.nombre}".',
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
        'Ahora ves: ${seleccionada.nombre}',
        tipo: TipoAviso.exito,
      );
      await _cargar();
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _cargando = false;
      });
      _mostrarError(error);
    }
  }

  Future<void> _mostrarSelectorCeremonias() async {
    if (_ceremoniasAutorizadas.isEmpty) return;
    final elegida = await elegirCeremonia(context, _ceremoniasAutorizadas);
    if (elegida != null && !elegida.activa) {
      await _cambiarCeremonia(elegida);
    }
  }

  Future<void> _acreditarGraduado(String id) async {
    try {
      await widget.servicioApi.acreditarGraduado(id);
      await ServicioFeedback.accesoPermitido();
      await _cargar();
    } catch (error) {
      // Si falla la red, encolar offline y dar feedback positivo al operador
      await ServicioOffline().encolarAcreditacion(id: id, tipo: 'egresado');
      await ServicioFeedback.accesoPermitido();
      if (mounted) {
        avisoRapido(
          context,
          'Sin conexión: quedó guardado y se envía solo cuando vuelva.',
          tipo: TipoAviso.aviso,
        );
      }
      await _cargar();
    }
  }

  Future<void> _acreditarInvitado(String id) async {
    try {
      await widget.servicioApi.acreditarInvitado(id);
      await ServicioFeedback.accesoPermitido();
      await _cargar();
    } catch (error) {
      await ServicioOffline().encolarAcreditacion(id: id, tipo: 'invitado');
      await ServicioFeedback.accesoPermitido();
      if (mounted) {
        avisoRapido(
          context,
          'Sin conexión: quedó guardado y se envía solo cuando vuelva.',
          tipo: TipoAviso.aviso,
        );
      }
      await _cargar();
    }
  }

  void _mostrarError(Object error) {
    if (!mounted) {
      return;
    }
    avisoRapido(context, textoDeError(error), tipo: TipoAviso.error);
  }

  List<GrupoAsistencia> get _gruposVisibles {
    final termino = _busqueda.trim().toLowerCase();
    return _grupos.where((grupo) {
      final coincideFiltro = switch (_filtro) {
        'faltan' =>
          !grupo.presente || grupo.invitados.any((item) => !item.presente),
        'adentro' =>
          grupo.presente && grupo.invitados.every((item) => item.presente),
        _ => true,
      };
      final coincideBusqueda =
          termino.isEmpty ||
          grupo.nombre.toLowerCase().contains(termino) ||
          grupo.dni.contains(termino) ||
          grupo.legajo.toLowerCase().contains(termino) ||
          grupo.invitados.any(
            (item) =>
                item.nombre.toLowerCase().contains(termino) ||
                item.dni.contains(termino),
          );
      return coincideFiltro && coincideBusqueda;
    }).toList();
  }

  Future<void> _sincronizarPendientesManual() async {
    final offline = ServicioOffline();
    final cant = await offline.sincronizarCola(widget.servicioApi);
    if (!mounted) return;
    if (cant > 0) {
      avisoRapido(
        context,
        cant == 1
            ? 'Se envió 1 ingreso guardado.'
            : 'Se enviaron $cant ingresos guardados.',
        tipo: TipoAviso.exito,
      );
      await _cargar();
    } else {
      final quedan = await offline.cantidadPendientes();
      if (!mounted) return;
      avisoRapido(
        context,
        quedan > 0
            ? 'Todavía no hay conexión. Quedan $quedan por enviar.'
            : 'No hay nada pendiente de enviar.',
        tipo: quedan > 0 ? TipoAviso.aviso : TipoAviso.normal,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final adentro = _grupos.fold<int>(
      0,
      (total, grupo) => total + grupo.personasPresentes,
    );
    final total = _grupos.fold<int>(
      0,
      (cantidad, grupo) => cantidad + grupo.totalPersonas,
    );
    final faltan = (total - adentro).clamp(0, total);
    final grupos = _gruposVisibles;

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: _cargar,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 28),
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Asistencia',
                          style: TextStyle(
                            fontSize: 27,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.6,
                            color: p.texto,
                          ),
                        ),
                        if (_ceremonia != null) ...[
                          const SizedBox(height: 3),
                          Text(
                            _ceremonia!.nombre,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: p.textoSuave,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  if (_ceremoniasAutorizadas.length > 1)
                    OutlinedButton(
                      onPressed: _mostrarSelectorCeremonias,
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(0, 40),
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        backgroundColor: p.superficie,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      child: const Text('Cambiar'),
                    ),
                ],
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: _CajaNumero(
                      etiqueta: 'Adentro',
                      valor: adentro,
                      color: p.exitoTexto,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _CajaNumero(
                      etiqueta: 'Faltan',
                      valor: faltan,
                      color: p.avisoTexto,
                    ),
                  ),
                ],
              ),
              if (_pendientesSync > 0) ...[
                const SizedBox(height: 12),
                TarjetaSigic(
                  color: p.avisoSuave,
                  colorBorde: p.avisoSuave,
                  padding: const EdgeInsets.fromLTRB(16, 10, 8, 10),
                  child: Row(
                    children: [
                      Icon(Icons.cloud_upload_outlined, color: p.avisoTexto),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          _pendientesSync == 1
                              ? 'Hay 1 ingreso guardado sin enviar.'
                              : 'Hay $_pendientesSync ingresos guardados sin enviar.',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: p.avisoTexto,
                          ),
                        ),
                      ),
                      TextButton(
                        onPressed: _cargando ? null : _sincronizarPendientesManual,
                        style: TextButton.styleFrom(
                          foregroundColor: p.avisoTexto,
                        ),
                        child: const Text('Enviar'),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 14),
              TextField(
                onChanged: (valor) => setState(() => _busqueda = valor),
                textInputAction: TextInputAction.search,
                decoration: InputDecoration(
                  hintText: 'Buscar por nombre, DNI o legajo',
                  prefixIcon: const Icon(Icons.search_rounded),
                  fillColor: p.superficie,
                ),
              ),
              const SizedBox(height: 12),
              SelectorSegmentado<String>(
                opciones: const {
                  'todos': 'Todos',
                  'faltan': 'Faltan',
                  'adentro': 'Adentro',
                },
                valor: _filtro,
                alCambiar: (valor) => setState(() => _filtro = valor),
              ),
              const SizedBox(height: 14),
              if (_cargando)
                const Padding(
                  padding: EdgeInsets.all(40),
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (_error != null && _grupos.isEmpty)
                TarjetaSigic(
                  child: EstadoVacio(
                    icono: Icons.wifi_off_rounded,
                    titulo: 'No se pudo cargar la lista',
                    mensaje: _error,
                    accion: 'Reintentar',
                    alAccion: _cargar,
                  ),
                )
              else ...[
                if (_error != null) ...[
                  Row(
                    children: [
                      Icon(Icons.wifi_off_rounded, size: 16, color: p.avisoTexto),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          _error!,
                          style: TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                            color: p.avisoTexto,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                ],
                if (grupos.isEmpty)
                  TarjetaSigic(
                    child: EstadoVacio(
                      icono: Icons.search_off_rounded,
                      titulo: _busqueda.trim().isEmpty
                          ? 'No hay nadie en esta lista'
                          : 'No encontramos a nadie',
                      mensaje: _busqueda.trim().isEmpty
                          ? null
                          : 'Probá con otro nombre o con el DNI.',
                    ),
                  )
                else
                  TarjetaSigic(
                    padding: EdgeInsets.zero,
                    child: Column(
                      children: [
                        for (var i = 0; i < grupos.length; i++)
                          _FilaGrupo(
                            grupo: grupos[i],
                            ultimo: i == grupos.length - 1,
                            alAcreditarGraduado: () =>
                                _acreditarGraduado(grupos[i].id),
                            alAcreditarInvitado: _acreditarInvitado,
                          ),
                      ],
                    ),
                  ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _CajaNumero extends StatelessWidget {
  const _CajaNumero({
    required this.etiqueta,
    required this.valor,
    required this.color,
  });

  final String etiqueta;
  final int valor;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return TarjetaSigic(
      radio: 18,
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            etiqueta,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: color,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            '$valor',
            style: TextStyle(
              fontSize: 27,
              fontWeight: FontWeight.w900,
              letterSpacing: -0.8,
              color: p.texto,
            ),
          ),
        ],
      ),
    );
  }
}

/// Un graduado con sus invitados. Se toca para ver quién falta.
class _FilaGrupo extends StatefulWidget {
  const _FilaGrupo({
    required this.grupo,
    required this.ultimo,
    required this.alAcreditarGraduado,
    required this.alAcreditarInvitado,
  });

  final GrupoAsistencia grupo;
  final bool ultimo;
  final VoidCallback alAcreditarGraduado;
  final ValueChanged<String> alAcreditarInvitado;

  @override
  State<_FilaGrupo> createState() => _FilaGrupoState();
}

class _FilaGrupoState extends State<_FilaGrupo> {
  bool _abierto = false;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final g = widget.grupo;
    final dentro = g.personasPresentes;
    final total = g.totalPersonas;
    final completo = dentro >= total;
    final nadie = dentro == 0;
    final color = completo
        ? p.exitoTexto
        : (nadie ? p.avisoTexto : p.primarioTexto);
    final fondoAvatar = completo
        ? p.exitoSuave
        : (nadie ? p.avisoSuave : p.primarioSuave);
    final detalle = [
      if (g.asientoId.isNotEmpty) 'Butaca ${g.asientoId}',
      if (g.dni.isNotEmpty) 'DNI ${g.dni}',
    ].join(' · ');

    return Container(
      decoration: BoxDecoration(
        border: widget.ultimo
            ? null
            : Border(bottom: BorderSide(color: p.bordeSuave)),
      ),
      child: Column(
        children: [
          InkWell(
            onTap: () => setState(() => _abierto = !_abierto),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
              child: Row(
                children: [
                  AvatarIniciales(
                    nombre: g.nombre,
                    tamano: 42,
                    fondo: fondoAvatar,
                    color: color,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          g.nombre,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 14.5,
                            fontWeight: FontWeight.w700,
                            color: p.texto,
                          ),
                        ),
                        if (detalle.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(
                            detalle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(fontSize: 12, color: p.textoSuave),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        '$dentro/$total',
                        style: TextStyle(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                          color: color,
                        ),
                      ),
                      const SizedBox(height: 5),
                      SizedBox(
                        width: 44,
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(4),
                          child: LinearProgressIndicator(
                            value: total == 0 ? 0 : dentro / total,
                            minHeight: 4,
                            backgroundColor: p.neutroSuave,
                            valueColor: AlwaysStoppedAnimation(color),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(width: 4),
                  Icon(
                    _abierto
                        ? Icons.expand_less_rounded
                        : Icons.expand_more_rounded,
                    color: p.textoTenue,
                    size: 22,
                  ),
                ],
              ),
            ),
          ),
          AnimatedCrossFade(
            duration: const Duration(milliseconds: 200),
            crossFadeState: _abierto
                ? CrossFadeState.showSecond
                : CrossFadeState.showFirst,
            firstChild: const SizedBox(width: double.infinity),
            secondChild: Container(
              width: double.infinity,
              color: p.fondo,
              padding: const EdgeInsets.fromLTRB(14, 4, 14, 8),
              child: Column(
                children: [
                  _FilaIntegrante(
                    nombre: g.nombre,
                    detalle: g.carrera.isEmpty
                        ? 'Graduado/a'
                        : 'Graduado/a · ${g.carrera}',
                    adentro: g.presente,
                    alPasar: widget.alAcreditarGraduado,
                  ),
                  for (final invitado in g.invitados)
                    _FilaIntegrante(
                      nombre: invitado.nombre,
                      detalle: invitado.relacion.isEmpty
                          ? 'Invitado/a'
                          : 'Invitado/a · ${invitado.relacion}',
                      adentro: invitado.presente,
                      alPasar: () => widget.alAcreditarInvitado(invitado.id),
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _FilaIntegrante extends StatelessWidget {
  const _FilaIntegrante({
    required this.nombre,
    required this.detalle,
    required this.adentro,
    required this.alPasar,
  });

  final String nombre;
  final String detalle;
  final bool adentro;
  final VoidCallback alPasar;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          Icon(
            adentro ? Icons.check_circle_rounded : Icons.radio_button_unchecked,
            size: 20,
            color: adentro ? TemaSigic.exito : p.textoTenue,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  nombre,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: p.texto,
                  ),
                ),
                Text(
                  detalle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 11.5, color: p.textoSuave),
                ),
              ],
            ),
          ),
          if (adentro)
            Text(
              'Adentro',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: p.exitoTexto,
              ),
            )
          else
            SizedBox(
              height: 36,
              child: FilledButton(
                onPressed: alPasar,
                style: FilledButton.styleFrom(
                  minimumSize: const Size(64, 36),
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(11),
                  ),
                  textStyle: const TextStyle(
                    fontSize: 13,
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
