import 'package:flutter/material.dart';

/// Colores y tema de SiGIC Móvil.
///
/// La paleta sale del diseño "SiGIC Móvil · Rediseño": azul institucional,
/// un cian de acento y fondos claros y limpios. Todo lo que dibujan las
/// pantallas toma sus colores de [PaletaSigic.de], así el modo oscuro
/// funciona sin tocar cada pantalla.
class TemaSigic {
  static const Color azulPrincipal = Color(0xFF075985);
  static const Color azulBrillante = Color(0xFF06B6D4);
  static const Color fondoClaro = Color(0xFFF5F7F8);
  static const Color fondoOscuro = Color(0xFF08131E);
  static const Color exito = Color(0xFF10B981);
  static const Color exitoFuerte = Color(0xFF047857);
  static const Color aviso = Color(0xFFF59E0B);
  static const Color error = Color(0xFFEF4444);

  static ThemeData get temaClaro => _construir(PaletaSigic.clara);
  static ThemeData get temaOscuro => _construir(PaletaSigic.oscura);

  static ThemeData _construir(PaletaSigic p) {
    final esOscuro = p.brillo == Brightness.dark;
    final esquema = ColorScheme.fromSeed(
      seedColor: azulPrincipal,
      brightness: p.brillo,
      primary: p.primario,
      surface: p.superficie,
    );

    final bordeCampo = OutlineInputBorder(
      borderRadius: BorderRadius.circular(16),
      borderSide: BorderSide(color: p.borde),
    );

    return ThemeData(
      useMaterial3: true,
      brightness: p.brillo,
      colorScheme: esquema,
      scaffoldBackgroundColor: p.fondo,
      extensions: [p],
      appBarTheme: AppBarTheme(
        centerTitle: false,
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        foregroundColor: p.texto,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      cardTheme: CardThemeData(
        color: p.superficie,
        elevation: 0,
        shadowColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(22),
          side: BorderSide(color: p.borde),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: p.primario,
          foregroundColor: Colors.white,
          minimumSize: const Size.fromHeight(52),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          textStyle: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: p.texto,
          minimumSize: const Size.fromHeight(50),
          side: BorderSide(color: p.borde),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: p.primarioTexto,
          textStyle: const TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: const Color(0xFF102A43),
        contentTextStyle: const TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.w600,
        ),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: p.superficie,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        titleTextStyle: TextStyle(
          color: p.texto,
          fontSize: 19,
          fontWeight: FontWeight.w800,
        ),
        contentTextStyle: TextStyle(
          color: p.textoSuave,
          fontSize: 14,
          height: 1.45,
        ),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: p.superficie,
        surfaceTintColor: Colors.transparent,
        modalBackgroundColor: p.superficie,
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(color: p.primario),
      dividerTheme: DividerThemeData(color: p.bordeSuave, thickness: 1),
      inputDecorationTheme: InputDecorationTheme(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
        filled: true,
        fillColor: p.campo,
        hintStyle: TextStyle(color: p.textoTenue, fontWeight: FontWeight.w500),
        labelStyle: TextStyle(color: p.textoSuave),
        prefixIconColor: p.textoTenue,
        suffixIconColor: p.textoTenue,
        border: bordeCampo,
        enabledBorder: bordeCampo,
        focusedBorder: bordeCampo.copyWith(
          borderSide: BorderSide(color: p.primario, width: 1.6),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 72,
        backgroundColor: p.superficie,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        indicatorColor: azulBrillante.withValues(alpha: esOscuro ? 0.22 : 0.15),
        iconTheme: WidgetStateProperty.resolveWith(
          (estados) => IconThemeData(
            size: 23,
            color: estados.contains(WidgetState.selected)
                ? p.primarioTexto
                : p.textoTenue,
          ),
        ),
        labelTextStyle: WidgetStateProperty.resolveWith(
          (estados) => TextStyle(
            fontSize: 12,
            color: estados.contains(WidgetState.selected)
                ? p.primarioTexto
                : p.textoTenue,
            fontWeight: estados.contains(WidgetState.selected)
                ? FontWeight.w800
                : FontWeight.w600,
          ),
        ),
      ),
    );
  }
}

/// Colores de SiGIC según el tema (claro u oscuro).
@immutable
class PaletaSigic extends ThemeExtension<PaletaSigic> {
  const PaletaSigic({
    required this.brillo,
    required this.fondo,
    required this.superficie,
    required this.campo,
    required this.borde,
    required this.bordeSuave,
    required this.texto,
    required this.textoSuave,
    required this.textoTenue,
    required this.primario,
    required this.primarioTexto,
    required this.primarioSuave,
    required this.cianSuave,
    required this.cianTexto,
    required this.exitoSuave,
    required this.exitoTexto,
    required this.avisoSuave,
    required this.avisoTexto,
    required this.errorSuave,
    required this.errorTexto,
    required this.neutroSuave,
  });

  final Brightness brillo;
  final Color fondo;
  final Color superficie;
  final Color campo;
  final Color borde;
  final Color bordeSuave;
  final Color texto;
  final Color textoSuave;
  final Color textoTenue;
  final Color primario;
  final Color primarioTexto;
  final Color primarioSuave;
  final Color cianSuave;
  final Color cianTexto;
  final Color exitoSuave;
  final Color exitoTexto;
  final Color avisoSuave;
  final Color avisoTexto;
  final Color errorSuave;
  final Color errorTexto;
  final Color neutroSuave;

  static const clara = PaletaSigic(
    brillo: Brightness.light,
    fondo: Color(0xFFF5F7F8),
    superficie: Colors.white,
    campo: Color(0xFFF8FBFD),
    borde: Color(0xFFE2EAF0),
    bordeSuave: Color(0xFFEEF3F7),
    texto: Color(0xFF102A43),
    textoSuave: Color(0xFF52667A),
    textoTenue: Color(0xFF5B7083),
    primario: Color(0xFF075985),
    primarioTexto: Color(0xFF075985),
    primarioSuave: Color(0xFFE0F2FE),
    cianSuave: Color(0xFFECFEFF),
    cianTexto: Color(0xFF0E7490),
    exitoSuave: Color(0xFFD1FAE5),
    exitoTexto: Color(0xFF047857),
    avisoSuave: Color(0xFFFEF3C7),
    avisoTexto: Color(0xFF92400E),
    errorSuave: Color(0xFFFEE2E2),
    errorTexto: Color(0xFFB91C1C),
    neutroSuave: Color(0xFFE8EEF3),
  );

  static const oscura = PaletaSigic(
    brillo: Brightness.dark,
    fondo: Color(0xFF08131E),
    superficie: Color(0xFF0F1D2C),
    campo: Color(0xFF13253A),
    borde: Color(0xFF1F3550),
    bordeSuave: Color(0xFF182B41),
    texto: Color(0xFFE6EEF5),
    textoSuave: Color(0xFFA9BCCD),
    textoTenue: Color(0xFF93A7BA),
    primario: Color(0xFF0284C7),
    primarioTexto: Color(0xFF7DD3FC),
    primarioSuave: Color(0xFF0C3550),
    cianSuave: Color(0xFF0B3440),
    cianTexto: Color(0xFF67E8F9),
    exitoSuave: Color(0xFF0B3B2E),
    exitoTexto: Color(0xFF6EE7B7),
    avisoSuave: Color(0xFF3D2D0B),
    avisoTexto: Color(0xFFFCD34D),
    errorSuave: Color(0xFF3F1515),
    errorTexto: Color(0xFFFCA5A5),
    neutroSuave: Color(0xFF162A40),
  );

  /// La paleta del tema actual.
  static PaletaSigic de(BuildContext context) =>
      Theme.of(context).extension<PaletaSigic>() ??
      (Theme.of(context).brightness == Brightness.dark ? oscura : clara);

  @override
  PaletaSigic copyWith() => this;

  @override
  PaletaSigic lerp(ThemeExtension<PaletaSigic>? other, double t) {
    if (other is! PaletaSigic) return this;
    return t < 0.5 ? this : other;
  }
}
