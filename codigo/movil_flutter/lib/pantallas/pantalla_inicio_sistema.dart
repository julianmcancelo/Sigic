import 'package:flutter/material.dart';

import '../nucleo/tema/tema_sigic.dart';
import '../widgets/sigic_ui.dart';

/// Pantalla de inicio: clara, simple y con el logo de SiGIC.
class PantallaInicioSistema extends StatefulWidget {
  const PantallaInicioSistema({
    super.key,
    required this.estado,
    this.alBuscarActualizaciones,
    this.alContinuar,
    this.buscando = false,
  });

  /// Texto de lo que se está preparando (se muestra debajo del logo).
  final String estado;

  /// Se conserva por compatibilidad; las actualizaciones viven en Ajustes.
  final Future<void> Function()? alBuscarActualizaciones;
  final VoidCallback? alContinuar;
  final bool buscando;

  @override
  State<PantallaInicioSistema> createState() => _PantallaInicioSistemaState();
}

class _PantallaInicioSistemaState extends State<PantallaInicioSistema>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animacion = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 700),
  )..forward();

  @override
  void dispose() {
    _animacion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final entrada = CurvedAnimation(
      parent: _animacion,
      curve: Curves.easeOutCubic,
    );

    return Scaffold(
      backgroundColor: p.fondo,
      body: Stack(
        children: [
          // Círculos suaves de fondo.
          Positioned(
            left: -90,
            top: -120,
            child: _Circulo(diametro: 340, color: p.primarioSuave),
          ),
          Positioned(
            right: -110,
            bottom: 140,
            child: _Circulo(diametro: 260, color: p.cianSuave),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(28, 0, 28, 28),
              child: Column(
                children: [
                  Expanded(
                    child: FadeTransition(
                      opacity: entrada,
                      child: SlideTransition(
                        position: Tween<Offset>(
                          begin: const Offset(0, 0.06),
                          end: Offset.zero,
                        ).animate(entrada),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Container(
                              width: 116,
                              height: 116,
                              padding: const EdgeInsets.all(18),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(34),
                                border: Border.all(color: p.borde),
                                boxShadow: const [
                                  BoxShadow(
                                    color: Color(0x29075985),
                                    blurRadius: 40,
                                    offset: Offset(0, 18),
                                  ),
                                ],
                              ),
                              child: Image.asset(
                                'assets/imagenes/logo-oficial.png',
                                fit: BoxFit.contain,
                                semanticLabel: 'Logo de SiGIC',
                              ),
                            ),
                            const SizedBox(height: 28),
                            Text(
                              'SiGIC',
                              style: TextStyle(
                                fontSize: 46,
                                height: 1,
                                fontWeight: FontWeight.w900,
                                letterSpacing: -1.4,
                                color: p.primarioTexto,
                              ),
                            ),
                            const SizedBox(height: 12),
                            ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 270),
                              child: Text(
                                'Control de ingresos para las colaciones del Instituto Beltrán',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 15,
                                  height: 1.45,
                                  fontWeight: FontWeight.w600,
                                  color: p.textoSuave,
                                ),
                              ),
                            ),
                            const SizedBox(height: 34),
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                SizedBox(
                                  width: 18,
                                  height: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2.6,
                                    color: TemaSigic.azulBrillante,
                                    backgroundColor: p.borde,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Flexible(
                                  child: Text(
                                    _textoAmable(widget.estado, widget.buscando),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 13.5,
                                      fontWeight: FontWeight.w600,
                                      color: p.textoSuave,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  if (widget.alContinuar != null)
                    BotonPrincipal(
                      texto: 'Empezar',
                      icono: Icons.arrow_forward_rounded,
                      iconoAlFinal: true,
                      alto: 56,
                      onPressed: widget.alContinuar,
                    ),
                  const SizedBox(height: 16),
                  Text(
                    'Instituto Tecnológico Beltrán',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                      color: p.textoTenue,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// Traduce los estados internos a algo que se entienda sin saber de sistemas.
  static String _textoAmable(String estado, bool buscando) {
    if (buscando) return 'Buscando novedades…';
    final e = estado.toLowerCase();
    if (e.contains('disponible')) return 'Hay una versión nueva disponible';
    if (e.contains('al dia') || e.contains('al día')) return 'Todo al día';
    if (e.contains('iniciando') || e.contains('verificado')) return '¡Listo!';
    if (e.contains('no se pudo')) return 'Sin conexión, seguimos igual';
    return 'Preparando todo…';
  }
}

class _Circulo extends StatelessWidget {
  const _Circulo({required this.diametro, required this.color});

  final double diametro;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: diametro,
      height: diametro,
      decoration: BoxDecoration(color: color, shape: BoxShape.circle),
    );
  }
}
