import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../modelos/ceremonia_autorizada.dart';
import '../nucleo/tema/tema_sigic.dart';

/// Piezas visuales compartidas del rediseño de SiGIC Móvil.

/// Dos letras para el avatar de una persona ("Martina Rossi" → "MR").
String inicialesDe(String nombre) {
  final partes = nombre
      .trim()
      .split(RegExp(r'\s+'))
      .where((p) => p.isNotEmpty)
      .toList();
  if (partes.isEmpty) return '?';
  if (partes.length == 1) return partes.first[0].toUpperCase();
  return (partes[0][0] + partes[1][0]).toUpperCase();
}

/// Primer nombre para saludar.
String primerNombre(String nombre) {
  final limpio = nombre.trim();
  if (limpio.isEmpty) return '';
  return limpio.split(RegExp(r'\s+')).first;
}

/// Nombre amable del rol del usuario.
String rolAmable(String rol) {
  switch (rol.toUpperCase()) {
    case 'PORTERIA':
      return 'Portería';
    case 'SEGURIDAD':
      return 'Seguridad';
    case 'ADMINISTRATIVO':
    case 'ADMIN':
    case 'SUPER_ADMIN':
      return 'Administración';
    case 'SOPORTE':
      return 'Soporte';
    default:
      if (rol.isEmpty) return 'Personal';
      return rol[0].toUpperCase() + rol.substring(1).toLowerCase();
  }
}

/// Mensaje de error sin el "Exception: " de Dart.
String textoDeError(Object error) =>
    error.toString().replaceFirst('Exception: ', '');

/// Tarjeta blanca con borde suave, la base de casi todas las pantallas.
class TarjetaSigic extends StatelessWidget {
  const TarjetaSigic({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.onTap,
    this.color,
    this.colorBorde,
    this.radio = 22,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;
  final Color? color;
  final Color? colorBorde;
  final double radio;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final forma = BorderRadius.circular(radio);
    return Material(
      color: color ?? p.superficie,
      shape: RoundedRectangleBorder(
        borderRadius: forma,
        side: BorderSide(color: colorBorde ?? p.borde),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(padding: padding, child: child),
      ),
    );
  }
}

/// Cuadrito redondeado con un ícono adentro.
class IconoCaja extends StatelessWidget {
  const IconoCaja({
    super.key,
    required this.icono,
    required this.fondo,
    required this.color,
    this.tamano = 40,
    this.tamanoIcono,
    this.radio,
  });

  final IconData icono;
  final Color fondo;
  final Color color;
  final double tamano;
  final double? tamanoIcono;
  final double? radio;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: tamano,
      height: tamano,
      decoration: BoxDecoration(
        color: fondo,
        borderRadius: BorderRadius.circular(radio ?? tamano * 0.32),
      ),
      alignment: Alignment.center,
      child: Icon(icono, color: color, size: tamanoIcono ?? tamano * 0.5),
    );
  }
}

/// Avatar con iniciales.
class AvatarIniciales extends StatelessWidget {
  const AvatarIniciales({
    super.key,
    required this.nombre,
    this.tamano = 44,
    this.fondo,
    this.color,
  });

  final String nombre;
  final double tamano;
  final Color? fondo;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Container(
      width: tamano,
      height: tamano,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: fondo ?? p.primarioSuave,
        borderRadius: BorderRadius.circular(tamano * 0.32),
      ),
      child: Text(
        inicialesDe(nombre),
        style: TextStyle(
          color: color ?? p.primarioTexto,
          fontWeight: FontWeight.w800,
          fontSize: tamano * 0.34,
        ),
      ),
    );
  }
}

/// Etiqueta chica de estado ("Adentro", "Falta", "En línea").
class EtiquetaSigic extends StatelessWidget {
  const EtiquetaSigic({
    super.key,
    required this.texto,
    required this.fondo,
    required this.color,
    this.punto = false,
  });

  final String texto;
  final Color fondo;
  final Color color;
  final bool punto;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: fondo,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (punto) ...[
            Container(
              width: 7,
              height: 7,
              decoration: BoxDecoration(color: color, shape: BoxShape.circle),
            ),
            const SizedBox(width: 6),
          ],
          Text(
            texto,
            style: TextStyle(
              color: color,
              fontSize: 12,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}

/// Título de sección en mayúsculas chicas ("CEREMONIA", "APARIENCIA").
class TituloSeccion extends StatelessWidget {
  const TituloSeccion(this.texto, {super.key});

  final String texto;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 4, 4, 8),
      child: Text(
        texto.toUpperCase(),
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.6,
          color: p.textoSuave,
        ),
      ),
    );
  }
}

/// Botón grande principal, con estado de carga.
class BotonPrincipal extends StatelessWidget {
  const BotonPrincipal({
    super.key,
    required this.texto,
    required this.onPressed,
    this.icono,
    this.iconoAlFinal = false,
    this.cargando = false,
    this.color,
    this.alto = 54,
  });

  final String texto;
  final VoidCallback? onPressed;
  final IconData? icono;
  final bool iconoAlFinal;
  final bool cargando;
  final Color? color;
  final double alto;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final fondo = color ?? p.primario;
    final contenido = cargando
        ? const SizedBox(
            width: 20,
            height: 20,
            child: CircularProgressIndicator(
              strokeWidth: 2.4,
              color: Colors.white,
            ),
          )
        : Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icono != null && !iconoAlFinal) ...[
                Icon(icono, size: 20),
                const SizedBox(width: 8),
              ],
              Flexible(
                child: Text(
                  texto,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 15.5,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              if (icono != null && iconoAlFinal) ...[
                const SizedBox(width: 8),
                Icon(icono, size: 19),
              ],
            ],
          );

    return SizedBox(
      height: alto,
      width: double.infinity,
      child: FilledButton(
        onPressed: cargando ? null : onPressed,
        style: FilledButton.styleFrom(
          backgroundColor: fondo,
          foregroundColor: Colors.white,
          disabledBackgroundColor: fondo.withValues(alpha: 0.45),
          disabledForegroundColor: Colors.white.withValues(alpha: 0.9),
          elevation: 0,
          minimumSize: Size.fromHeight(alto),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
        ),
        child: contenido,
      ),
    );
  }
}

/// Botón secundario con borde.
class BotonSecundario extends StatelessWidget {
  const BotonSecundario({
    super.key,
    required this.texto,
    required this.onPressed,
    this.icono,
    this.color,
    this.colorBorde,
    this.alto = 50,
  });

  final String texto;
  final VoidCallback? onPressed;
  final IconData? icono;
  final Color? color;
  final Color? colorBorde;
  final double alto;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return SizedBox(
      height: alto,
      width: double.infinity,
      child: OutlinedButton(
        onPressed: onPressed,
        style: OutlinedButton.styleFrom(
          backgroundColor: p.superficie,
          foregroundColor: color ?? p.texto,
          side: BorderSide(color: colorBorde ?? p.borde),
          minimumSize: Size.fromHeight(alto),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icono != null) ...[
              Icon(icono, size: 19, color: color ?? p.primarioTexto),
              const SizedBox(width: 10),
            ],
            Flexible(
              child: Text(
                texto,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 14.5,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Fila de lista con ícono, título, subtítulo y algo a la derecha.
class FilaOpcion extends StatelessWidget {
  const FilaOpcion({
    super.key,
    required this.icono,
    required this.titulo,
    this.subtitulo,
    this.fondoIcono,
    this.colorIcono,
    this.extremo,
    this.onTap,
    this.divisor = true,
  });

  final IconData icono;
  final String titulo;
  final String? subtitulo;
  final Color? fondoIcono;
  final Color? colorIcono;
  final Widget? extremo;
  final VoidCallback? onTap;
  final bool divisor;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return InkWell(
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minHeight: 62),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        decoration: BoxDecoration(
          border: divisor
              ? Border(bottom: BorderSide(color: p.bordeSuave))
              : null,
        ),
        child: Row(
          children: [
            IconoCaja(
              icono: icono,
              fondo: fondoIcono ?? p.cianSuave,
              color: colorIcono ?? p.cianTexto,
              tamano: 38,
              tamanoIcono: 19,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    titulo,
                    style: TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w700,
                      color: p.texto,
                    ),
                  ),
                  if (subtitulo != null && subtitulo!.isNotEmpty) ...[
                    const SizedBox(height: 2),
                    Text(
                      subtitulo!,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 12.5, color: p.textoSuave),
                    ),
                  ],
                ],
              ),
            ),
            if (extremo != null) ...[const SizedBox(width: 8), extremo!]
            else if (onTap != null)
              Icon(Icons.chevron_right_rounded, color: p.textoTenue),
          ],
        ),
      ),
    );
  }
}

/// Selector segmentado tipo "Todos · Faltan · Adentro".
class SelectorSegmentado<T> extends StatelessWidget {
  const SelectorSegmentado({
    super.key,
    required this.opciones,
    required this.valor,
    required this.alCambiar,
  });

  final Map<T, String> opciones;
  final T valor;
  final ValueChanged<T> alCambiar;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: p.neutroSuave,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: opciones.entries.map((entrada) {
          final activo = entrada.key == valor;
          return Expanded(
            child: Semantics(
              selected: activo,
              button: true,
              child: GestureDetector(
                onTap: () => alCambiar(entrada.key),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  height: 40,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: activo ? p.superficie : Colors.transparent,
                    borderRadius: BorderRadius.circular(12),
                    boxShadow: activo
                        ? const [
                            BoxShadow(
                              color: Color(0x1F102A43),
                              blurRadius: 4,
                              offset: Offset(0, 1),
                            ),
                          ]
                        : null,
                  ),
                  child: Text(
                    entrada.value,
                    style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                      color: activo ? p.primarioTexto : p.textoSuave,
                    ),
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

/// Hoja inferior con manija, título y botón de cerrar.
class HojaSigic extends StatelessWidget {
  const HojaSigic({
    super.key,
    required this.titulo,
    required this.child,
    this.subtitulo,
    this.icono,
  });

  final String titulo;
  final String? subtitulo;
  final IconData? icono;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final inferior = MediaQuery.of(context).viewInsets.bottom;
    return Container(
      decoration: BoxDecoration(
        color: p.superficie,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
      ),
      padding: EdgeInsets.only(bottom: inferior),
      child: SafeArea(
        top: false,
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 10, 20, 22),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: p.borde,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (icono != null) ...[
                    IconoCaja(
                      icono: icono!,
                      fondo: p.primarioSuave,
                      color: p.primarioTexto,
                      tamano: 48,
                      tamanoIcono: 24,
                    ),
                    const SizedBox(width: 12),
                  ],
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          titulo,
                          style: TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.4,
                            color: p.texto,
                          ),
                        ),
                        if (subtitulo != null) ...[
                          const SizedBox(height: 4),
                          Text(
                            subtitulo!,
                            style: TextStyle(
                              fontSize: 13.5,
                              height: 1.4,
                              color: p.textoSuave,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Material(
                    color: p.neutroSuave,
                    borderRadius: BorderRadius.circular(14),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () => Navigator.of(context).maybePop(),
                      child: SizedBox(
                        width: 44,
                        height: 44,
                        child: Icon(
                          Icons.close_rounded,
                          size: 20,
                          color: p.textoSuave,
                          semanticLabel: 'Cerrar',
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 18),
              child,
            ],
          ),
        ),
      ),
    );
  }
}

/// Abre una [HojaSigic] como hoja inferior.
Future<T?> mostrarHojaSigic<T>(
  BuildContext context, {
  required String titulo,
  String? subtitulo,
  IconData? icono,
  required Widget Function(BuildContext contexto) contenido,
}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.transparent,
    builder: (contexto) => HojaSigic(
      titulo: titulo,
      subtitulo: subtitulo,
      icono: icono,
      child: contenido(contexto),
    ),
  );
}

/// Mensaje simple con un botón "Entendido".
Future<void> mostrarAvisoSigic(
  BuildContext context, {
  required String titulo,
  required String mensaje,
  bool esError = false,
}) {
  final p = PaletaSigic.de(context);
  return showDialog<void>(
    context: context,
    builder: (contexto) => AlertDialog(
      icon: Icon(
        esError ? Icons.error_outline_rounded : Icons.info_outline_rounded,
        color: esError ? p.errorTexto : p.primarioTexto,
        size: 32,
      ),
      title: Text(titulo, textAlign: TextAlign.center),
      content: Text(mensaje, textAlign: TextAlign.center),
      actionsAlignment: MainAxisAlignment.center,
      actions: [
        FilledButton(
          onPressed: () => Navigator.of(contexto).pop(),
          style: FilledButton.styleFrom(minimumSize: const Size(160, 48)),
          child: const Text('Entendido'),
        ),
      ],
    ),
  );
}

/// Pregunta con "Cancelar" y una acción. Devuelve true si confirma.
Future<bool> confirmarSigic(
  BuildContext context, {
  required String titulo,
  required String mensaje,
  required String accion,
}) async {
  final respuesta = await showDialog<bool>(
    context: context,
    builder: (contexto) => AlertDialog(
      title: Text(titulo),
      content: Text(mensaje),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(contexto).pop(false),
          child: const Text('Cancelar'),
        ),
        FilledButton(
          onPressed: () => Navigator.of(contexto).pop(true),
          style: FilledButton.styleFrom(minimumSize: const Size(110, 46)),
          child: Text(accion),
        ),
      ],
    ),
  );
  return respuesta == true;
}

/// Aviso corto abajo de la pantalla.
void avisoRapido(
  BuildContext context,
  String mensaje, {
  TipoAviso tipo = TipoAviso.normal,
}) {
  final color = switch (tipo) {
    TipoAviso.exito => TemaSigic.exitoFuerte,
    TipoAviso.aviso => const Color(0xFFB45309),
    TipoAviso.error => const Color(0xFFB91C1C),
    TipoAviso.normal => const Color(0xFF102A43),
  };
  final icono = switch (tipo) {
    TipoAviso.exito => Icons.check_circle_rounded,
    TipoAviso.aviso => Icons.info_rounded,
    TipoAviso.error => Icons.error_rounded,
    TipoAviso.normal => Icons.info_outline_rounded,
  };
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        backgroundColor: color,
        content: Row(
          children: [
            Icon(icono, color: Colors.white, size: 20),
            const SizedBox(width: 10),
            Expanded(child: Text(mensaje)),
          ],
        ),
      ),
    );
}

enum TipoAviso { normal, exito, aviso, error }

/// Hoja para elegir la ceremonia de este celular. Devuelve la elegida.
Future<CeremoniaAutorizada?> elegirCeremonia(
  BuildContext context,
  List<CeremoniaAutorizada> ceremonias,
) {
  return showModalBottomSheet<CeremoniaAutorizada>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.transparent,
    builder: (contexto) => _HojaCeremonias(ceremonias: ceremonias),
  );
}

class _HojaCeremonias extends StatefulWidget {
  const _HojaCeremonias({required this.ceremonias});

  final List<CeremoniaAutorizada> ceremonias;

  @override
  State<_HojaCeremonias> createState() => _HojaCeremoniasState();
}

class _HojaCeremoniasState extends State<_HojaCeremonias> {
  late String? _seleccion = widget.ceremonias
      .where((c) => c.activa)
      .map((c) => c.id)
      .firstOrNull;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final mes = DateFormat('MMM', 'es_AR');
    final hora = DateFormat('HH:mm', 'es_AR');
    final elegida = widget.ceremonias
        .where((c) => c.id == _seleccion)
        .firstOrNull;

    return HojaSigic(
      titulo: 'Elegí la ceremonia',
      subtitulo: 'Este celular va a controlar el ingreso de la que elijas.',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ...widget.ceremonias.map((c) {
            final activa = c.id == _seleccion;
            final fecha = c.fecha;
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Semantics(
                selected: activa,
                child: Material(
                  color: activa ? p.primarioSuave : p.superficie,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(18),
                    side: BorderSide(
                      color: activa ? p.primario : p.borde,
                      width: activa ? 2 : 1,
                    ),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: () => setState(() => _seleccion = c.id),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Row(
                        children: [
                          Container(
                            width: 48,
                            height: 52,
                            decoration: BoxDecoration(
                              color: p.superficie,
                              borderRadius: BorderRadius.circular(13),
                              border: Border.all(color: p.borde),
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Text(
                                  fecha == null
                                      ? '—'
                                      : mes
                                            .format(fecha)
                                            .replaceAll('.', '')
                                            .toUpperCase(),
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w800,
                                    color: p.errorTexto,
                                  ),
                                ),
                                Text(
                                  fecha == null ? '?' : '${fecha.day}',
                                  style: TextStyle(
                                    fontSize: 19,
                                    height: 1.1,
                                    fontWeight: FontWeight.w900,
                                    color: p.texto,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  c.nombre,
                                  style: TextStyle(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w800,
                                    color: p.texto,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  [
                                    if (fecha != null && (fecha.hour != 0 || fecha.minute != 0))
                                      hora.format(fecha),
                                    c.lugar,
                                  ].join(' · '),
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    color: p.textoSuave,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          Container(
                            width: 24,
                            height: 24,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: activa ? p.primario : Colors.transparent,
                              border: activa
                                  ? null
                                  : Border.all(color: p.borde, width: 2),
                            ),
                            child: activa
                                ? const Icon(
                                    Icons.check_rounded,
                                    size: 16,
                                    color: Colors.white,
                                  )
                                : null,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            );
          }),
          const SizedBox(height: 8),
          BotonPrincipal(
            texto: 'Usar esta ceremonia',
            onPressed: elegida == null
                ? null
                : () => Navigator.of(context).pop(elegida),
          ),
        ],
      ),
    );
  }
}

/// Estado vacío o de error, centrado y amable.
class EstadoVacio extends StatelessWidget {
  const EstadoVacio({
    super.key,
    required this.icono,
    required this.titulo,
    this.mensaje,
    this.accion,
    this.alAccion,
  });

  final IconData icono;
  final String titulo;
  final String? mensaje;
  final String? accion;
  final VoidCallback? alAccion;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 28, horizontal: 12),
      child: Column(
        children: [
          IconoCaja(
            icono: icono,
            fondo: p.primarioSuave,
            color: p.primarioTexto,
            tamano: 60,
            tamanoIcono: 28,
          ),
          const SizedBox(height: 14),
          Text(
            titulo,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 16.5,
              fontWeight: FontWeight.w800,
              color: p.texto,
            ),
          ),
          if (mensaje != null) ...[
            const SizedBox(height: 6),
            Text(
              mensaje!,
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13.5, height: 1.45, color: p.textoSuave),
            ),
          ],
          if (accion != null && alAccion != null) ...[
            const SizedBox(height: 16),
            SizedBox(
              width: 200,
              child: BotonSecundario(texto: accion!, onPressed: alAccion),
            ),
          ],
        ],
      ),
    );
  }
}
