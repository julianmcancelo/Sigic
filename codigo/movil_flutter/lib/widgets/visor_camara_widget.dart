import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../modelos/estadisticas_acceso.dart';

/// Cámara para escanear QR, con el cuadro guía, la linterna y
/// el acceso a "Buscar a mano".
class VisorCamaraWidget extends StatefulWidget {
  const VisorCamaraWidget({
    super.key,
    required this.controlador,
    required this.alDetectarCodigo,
    required this.alCerrar,
    this.alBuscarAMano,
    this.estadisticas,
    this.token,
    this.nombreCeremonia,
    this.enVivo = false,
  });

  final MobileScannerController controlador;
  final ValueChanged<String> alDetectarCodigo;
  final VoidCallback alCerrar;
  final VoidCallback? alBuscarAMano;
  final EstadisticasAcceso? estadisticas;

  /// Sin token la cámara se usa para leer el Pase QR de inicio de sesión.
  final String? token;
  final String? nombreCeremonia;
  final bool enVivo;

  @override
  State<VisorCamaraWidget> createState() => _VisorCamaraWidgetState();
}

class _VisorCamaraWidgetState extends State<VisorCamaraWidget>
    with SingleTickerProviderStateMixin {
  bool _linternaEncendida = false;

  late final AnimationController _linea = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1800),
  )..repeat(reverse: true);

  @override
  void dispose() {
    _linea.dispose();
    super.dispose();
  }

  Future<void> _alternarLinterna() async {
    try {
      await widget.controlador.toggleTorch();
      if (!mounted) return;
      setState(() {
        _linternaEncendida = !_linternaEncendida;
      });
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final paraIniciarSesion = widget.token == null;
    final stats = widget.estadisticas;
    final chip = paraIniciarSesion
        ? 'Iniciar sesión'
        : (widget.nombreCeremonia ??
              (stats == null
                  ? null
                  : '${stats.presentes} de ${stats.totalInvitados} adentro'));

    return ColoredBox(
      color: const Color(0xFF0B1622),
      child: Stack(
        fit: StackFit.expand,
        children: [
          MobileScanner(
            controller: widget.controlador,
            onDetect: (captura) {
              for (final codigo in captura.barcodes) {
                final valor = codigo.rawValue;
                if (valor != null && valor.trim().isNotEmpty) {
                  widget.alDetectarCodigo(valor.trim());
                  break;
                }
              }
            },
          ),
          // Oscurece los bordes para que se note el cuadro.
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Color(0xCC0B1622),
                  Color(0x330B1622),
                  Color(0x330B1622),
                  Color(0xE60B1622),
                ],
                stops: [0, 0.3, 0.62, 1],
              ),
            ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
              child: Column(
                children: [
                  Row(
                    children: [
                      _BotonRedondo(
                        icono: Icons.arrow_back_rounded,
                        etiqueta: 'Volver',
                        alTocar: widget.alCerrar,
                      ),
                      const Spacer(),
                      if (chip != null)
                        Flexible(
                          flex: 6,
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 9,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              chip,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 32),
                  Text(
                    paraIniciarSesion
                        ? 'Escaneá tu Pase QR'
                        : 'Escaneá el QR',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 24,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.4,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    paraIniciarSesion
                        ? 'Lo encontrás en SiGIC Web, al lado de tu nombre'
                        : widget.enVivo
                        ? 'La cámara sigue lista para el siguiente'
                        : 'Centrá la credencial dentro del cuadro',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: Color(0xFFC3D3E2),
                      fontSize: 14,
                    ),
                  ),
                  const Spacer(),
                  SizedBox(
                    width: 270,
                    height: 270,
                    child: Stack(
                      children: [
                        const Positioned.fill(child: _Esquinas()),
                        Positioned.fill(
                          child: AnimatedBuilder(
                            animation: _linea,
                            builder: (context, _) => Align(
                              alignment: Alignment(
                                0,
                                -0.78 + 1.56 * _linea.value,
                              ),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 28,
                                ),
                                child: Container(
                                  height: 3,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF22D3EE),
                                    borderRadius: BorderRadius.circular(3),
                                    boxShadow: const [
                                      BoxShadow(
                                        color: Color(0x8C22D3EE),
                                        blurRadius: 16,
                                        spreadRadius: 2,
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Spacer(flex: 2),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      _BotonPildora(
                        icono: _linternaEncendida
                            ? Icons.flashlight_on_rounded
                            : Icons.flashlight_off_rounded,
                        texto: 'Linterna',
                        activo: _linternaEncendida,
                        alTocar: _alternarLinterna,
                      ),
                      if (widget.alBuscarAMano != null && !paraIniciarSesion) ...[
                        const SizedBox(width: 12),
                        _BotonPildora(
                          icono: Icons.keyboard_alt_outlined,
                          texto: 'Buscar a mano',
                          alTocar: widget.alBuscarAMano!,
                        ),
                      ],
                    ],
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

class _Esquinas extends StatelessWidget {
  const _Esquinas();

  @override
  Widget build(BuildContext context) {
    const color = Color(0xFF22D3EE);
    const lado = BorderSide(color: color, width: 5);
    const radio = Radius.circular(30);
    Widget esquina(Alignment a, BorderRadius r, Border b) => Align(
      alignment: a,
      child: Container(
        width: 56,
        height: 56,
        decoration: BoxDecoration(border: b, borderRadius: r),
      ),
    );

    return Stack(
      children: [
        esquina(
          Alignment.topLeft,
          const BorderRadius.only(topLeft: radio),
          const Border(top: lado, left: lado),
        ),
        esquina(
          Alignment.topRight,
          const BorderRadius.only(topRight: radio),
          const Border(top: lado, right: lado),
        ),
        esquina(
          Alignment.bottomLeft,
          const BorderRadius.only(bottomLeft: radio),
          const Border(bottom: lado, left: lado),
        ),
        esquina(
          Alignment.bottomRight,
          const BorderRadius.only(bottomRight: radio),
          const Border(bottom: lado, right: lado),
        ),
      ],
    );
  }
}

class _BotonRedondo extends StatelessWidget {
  const _BotonRedondo({
    required this.icono,
    required this.etiqueta,
    required this.alTocar,
  });

  final IconData icono;
  final String etiqueta;
  final VoidCallback alTocar;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white.withValues(alpha: 0.14),
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: alTocar,
        borderRadius: BorderRadius.circular(14),
        child: SizedBox(
          width: 46,
          height: 46,
          child: Icon(icono, color: Colors.white, semanticLabel: etiqueta),
        ),
      ),
    );
  }
}

class _BotonPildora extends StatelessWidget {
  const _BotonPildora({
    required this.icono,
    required this.texto,
    required this.alTocar,
    this.activo = false,
  });

  final IconData icono;
  final String texto;
  final VoidCallback alTocar;
  final bool activo;

  @override
  Widget build(BuildContext context) {
    final fondo = activo
        ? const Color(0xFFFDE68A)
        : Colors.white.withValues(alpha: 0.14);
    final color = activo ? const Color(0xFF78350F) : Colors.white;
    return Material(
      color: fondo,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: alTocar,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icono, size: 19, color: color),
              const SizedBox(width: 8),
              Text(
                texto,
                style: TextStyle(
                  color: color,
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
