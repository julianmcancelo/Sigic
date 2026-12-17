import 'dart:convert';
import 'package:http/http.dart' as http;

class EstadoRemoto {
  final bool bloqueado;
  final String titulo;
  final String mensaje;

  const EstadoRemoto({
    required this.bloqueado,
    required this.titulo,
    required this.mensaje,
  });
}

/// Consulta el estado remoto centralizado en https://sigic.com.ar/estado.json.
/// Política fail-open: ante falta de red, timeout o error de parseo retorna null.
class ServicioEstadoRemoto {
  static const String _urlEstado = 'https://sigic.com.ar/estado.json';
  static const Duration _timeout = Duration(seconds: 4);

  Future<EstadoRemoto?> consultar() async {
    try {
      final res = await http
          .get(
            Uri.parse(_urlEstado),
            headers: const {
              'Accept': 'application/json',
              'Cache-Control': 'no-cache',
            },
          )
          .timeout(_timeout);

      if (res.statusCode != 200) return null;

      final datos = jsonDecode(res.body);
      if (datos is! Map<String, dynamic>) return null;

      final global = datos['global'] is Map<String, dynamic>
          ? datos['global'] as Map<String, dynamic>
          : <String, dynamic>{};
      final movil = datos['movil'] is Map<String, dynamic>
          ? datos['movil'] as Map<String, dynamic>
          : <String, dynamic>{};

      final bloqueado =
          (global['bloqueado'] == true) || (movil['bloqueado'] == true);

      final titulo = _textoNoVacio(movil['titulo']) ??
          _textoNoVacio(global['titulo']) ??
          'App en pausa';
      final mensaje = _textoNoVacio(movil['mensaje']) ??
          _textoNoVacio(global['mensaje']) ??
          'Esta aplicación fue deshabilitada temporalmente por el administrador.';

      return EstadoRemoto(
        bloqueado: bloqueado,
        titulo: titulo,
        mensaje: mensaje,
      );
    } catch (_) {
      // Fail-open: nunca bloquear la portería por falta de internet.
      return null;
    }
  }

  String? _textoNoVacio(dynamic valor) {
    if (valor == null) return null;
    final texto = valor.toString().trim();
    return texto.isEmpty ? null : texto;
  }
}
