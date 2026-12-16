import 'package:flutter/material.dart';

import '../modelos/usuario_sesion.dart';
import '../nucleo/tema/tema_sigic.dart';
import '../servicios/servicio_api.dart';
import 'sigic_ui.dart';

/// Ayuda: cómo entrar a la app, en pocas palabras.
class ModalGuiaInicioSesion extends StatelessWidget {
  const ModalGuiaInicioSesion({super.key});

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return HojaSigic(
      titulo: '¿Cómo entro?',
      subtitulo: 'Tenés dos formas de ingresar.',
      icono: Icons.help_outline_rounded,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _PasoGuia(
            numero: '1',
            icono: Icons.qr_code_scanner_rounded,
            fondo: p.cianSuave,
            color: p.cianTexto,
            titulo: 'Con tu Pase QR (lo más rápido)',
            descripcion:
                'En la compu, abrí SiGIC y tocá "Pase QR" al lado de tu nombre. Después, en el celular, tocá "Escanear Pase QR" y apuntá al código.',
          ),
          const SizedBox(height: 10),
          _PasoGuia(
            numero: '2',
            icono: Icons.mail_outline_rounded,
            fondo: p.primarioSuave,
            color: p.primarioTexto,
            titulo: 'Con tu correo',
            descripcion:
                'Usá tu correo del Instituto (por ejemplo usuario@itbeltran.com.ar) y tu contraseña de siempre.',
          ),
          const SizedBox(height: 10),
          _PasoGuia(
            numero: '3',
            icono: Icons.badge_outlined,
            fondo: p.exitoSuave,
            color: p.exitoTexto,
            titulo: '¿Qué puedo hacer?',
            descripcion:
                'Portería puede escanear y dejar pasar. Administración, además, ve cuánta gente entró y puede cambiar la ceremonia.',
          ),
          const SizedBox(height: 18),
          BotonPrincipal(
            texto: 'Entendido',
            onPressed: () => Navigator.of(context).pop(),
          ),
        ],
      ),
    );
  }
}

class _PasoGuia extends StatelessWidget {
  const _PasoGuia({
    required this.numero,
    required this.icono,
    required this.fondo,
    required this.color,
    required this.titulo,
    required this.descripcion,
  });

  final String numero;
  final IconData icono;
  final Color fondo;
  final Color color;
  final String titulo;
  final String descripcion;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return TarjetaSigic(
      radio: 18,
      padding: const EdgeInsets.all(14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          IconoCaja(
            icono: icono,
            fondo: fondo,
            color: color,
            tamano: 40,
            tamanoIcono: 20,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  titulo,
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    color: p.texto,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  descripcion,
                  style: TextStyle(
                    fontSize: 13,
                    height: 1.45,
                    color: p.textoSuave,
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

/// Bienvenida después de iniciar sesión.
class ModalBienvenidaSesion extends StatelessWidget {
  const ModalBienvenidaSesion({
    super.key,
    required this.usuario,
    required this.alContinuar,
  });

  final UsuarioSesion usuario;
  final VoidCallback alContinuar;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final esAdmin = usuario.esAdministrativo;

    return Container(
      decoration: BoxDecoration(
        color: p.superficie,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 10, 24, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: p.borde,
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
              const SizedBox(height: 24),
              Container(
                width: 84,
                height: 84,
                decoration: BoxDecoration(
                  color: p.exitoSuave,
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: Container(
                  width: 56,
                  height: 56,
                  decoration: const BoxDecoration(
                    color: TemaSigic.exito,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.check_rounded,
                    color: Colors.white,
                    size: 32,
                  ),
                ),
              ),
              const SizedBox(height: 18),
              Text(
                '¡Hola, ${primerNombre(usuario.nombre)}!',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.5,
                  color: p.texto,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                esAdmin
                    ? 'Ya podés escanear, ver la asistencia y cambiar la ceremonia.'
                    : 'Ya podés escanear y dejar pasar a graduados e invitados.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 14.5,
                  height: 1.45,
                  color: p.textoSuave,
                ),
              ),
              const SizedBox(height: 14),
              EtiquetaSigic(
                texto: rolAmable(usuario.rol),
                fondo: p.primarioSuave,
                color: p.primarioTexto,
              ),
              const SizedBox(height: 22),
              BotonPrincipal(texto: 'Empezar', onPressed: alContinuar),
            ],
          ),
        ),
      ),
    );
  }
}

/// Aviso cuando no se pudo iniciar sesión.
void mostrarDialogoErrorLogin(
  BuildContext context,
  String mensaje,
  VoidCallback alEscanearQR,
) {
  final p = PaletaSigic.de(context);
  showDialog<void>(
    context: context,
    builder: (contexto) => AlertDialog(
      icon: Icon(Icons.error_outline_rounded, color: p.errorTexto, size: 34),
      title: const Text('No pudimos ingresar', textAlign: TextAlign.center),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(mensaje, textAlign: TextAlign.center),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: p.cianSuave,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Text(
              'Probá con tu Pase QR: entrás sin escribir la contraseña.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13, color: p.cianTexto),
            ),
          ),
        ],
      ),
      actionsAlignment: MainAxisAlignment.center,
      actions: [
        TextButton(
          onPressed: () => Navigator.of(contexto).pop(),
          child: const Text('Reintentar'),
        ),
        FilledButton.icon(
          onPressed: () {
            Navigator.of(contexto).pop();
            alEscanearQR();
          },
          style: FilledButton.styleFrom(minimumSize: const Size(140, 46)),
          icon: const Icon(Icons.qr_code_scanner_rounded, size: 18),
          label: const Text('Usar Pase QR'),
        ),
      ],
    ),
  );
}

/// Conexión de la app: normalmente no hay que tocar nada.
class ModalConfiguracionServidor extends StatefulWidget {
  const ModalConfiguracionServidor({
    super.key,
    required this.servicioApi,
    required this.alGuardar,
    required this.alEscanearQR,
  });

  final ServicioApi servicioApi;
  final ValueChanged<String> alGuardar;
  final VoidCallback alEscanearQR;

  @override
  State<ModalConfiguracionServidor> createState() =>
      _ModalConfiguracionServidorState();
}

class _ModalConfiguracionServidorState
    extends State<ModalConfiguracionServidor> {
  final TextEditingController _controlador = TextEditingController();
  bool _probando = false;
  bool? _conexionExitosa;
  String _entornoSeleccionado = 'produccion';

  @override
  void initState() {
    super.initState();
    _cargarUrl();
  }

  @override
  void dispose() {
    _controlador.dispose();
    super.dispose();
  }

  Future<void> _cargarUrl() async {
    final url = await widget.servicioApi.obtenerApiUrl();
    if (!mounted) return;
    setState(() {
      _controlador.text = url;
      _entornoSeleccionado = widget.servicioApi.esEntornoDemo(url)
          ? 'demo'
          : widget.servicioApi.esEntornoProduccion(url)
          ? 'produccion'
          : 'personalizado';
    });
    _probarConexion();
  }

  Future<void> _probarConexion() async {
    setState(() {
      _probando = true;
      _conexionExitosa = null;
    });
    final ok = await widget.servicioApi.probarConexion(
      _controlador.text.trim(),
    );
    if (!mounted) return;
    setState(() {
      _probando = false;
      _conexionExitosa = ok;
    });
  }

  void _seleccionarPreset(String preset) {
    setState(() {
      _entornoSeleccionado = preset;
      if (preset == 'produccion') {
        _controlador.text = ServicioApi.urlBasePorDefecto;
      } else if (preset == 'demo') {
        _controlador.text = 'http://192.168.0.18:3000/api';
      }
    });
    _probarConexion();
  }

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);

    final (fondoEstado, colorEstado, iconoEstado, textoEstado) =
        switch (_conexionExitosa) {
          true => (
            p.exitoSuave,
            p.exitoTexto,
            Icons.wifi_rounded,
            'Todo conectado',
          ),
          false => (
            p.errorSuave,
            p.errorTexto,
            Icons.wifi_off_rounded,
            'No se pudo conectar',
          ),
          null => (
            p.neutroSuave,
            p.textoSuave,
            Icons.sync_rounded,
            'Revisando la conexión…',
          ),
        };

    return HojaSigic(
      titulo: 'Conexión',
      subtitulo: 'Normalmente no hace falta tocar nada acá.',
      icono: Icons.wifi_rounded,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: fondoEstado,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Row(
              children: [
                if (_probando)
                  SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(
                      strokeWidth: 2.4,
                      color: colorEstado,
                    ),
                  )
                else
                  Icon(iconoEstado, color: colorEstado),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    textoEstado,
                    style: TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w800,
                      color: colorEstado,
                    ),
                  ),
                ),
                TextButton(
                  onPressed: _probando ? null : _probarConexion,
                  style: TextButton.styleFrom(foregroundColor: colorEstado),
                  child: const Text('Probar'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          const TituloSeccion('¿Dónde estás?'),
          _OpcionConexion(
            titulo: 'Con internet',
            detalle: 'Lo normal, en cualquier lugar.',
            icono: Icons.public_rounded,
            seleccionada: _entornoSeleccionado == 'produccion',
            alTocar: () => _seleccionarPreset('produccion'),
          ),
          const SizedBox(height: 8),
          _OpcionConexion(
            titulo: 'En el salón, sin internet',
            detalle: 'Usa la red del lugar del evento.',
            icono: Icons.router_outlined,
            seleccionada: _entornoSeleccionado == 'demo',
            alTocar: () => _seleccionarPreset('demo'),
          ),
          const SizedBox(height: 8),
          _OpcionConexion(
            titulo: 'Otra',
            detalle: 'Si te pasaron una dirección especial.',
            icono: Icons.edit_outlined,
            seleccionada: _entornoSeleccionado == 'personalizado',
            alTocar: () =>
                setState(() => _entornoSeleccionado = 'personalizado'),
          ),
          if (_entornoSeleccionado == 'personalizado') ...[
            const SizedBox(height: 10),
            TextField(
              controller: _controlador,
              keyboardType: TextInputType.url,
              autocorrect: false,
              decoration: const InputDecoration(
                hintText: 'Dirección que te pasaron',
                prefixIcon: Icon(Icons.link_rounded),
              ),
              onSubmitted: (_) => _probarConexion(),
            ),
          ],
          const SizedBox(height: 18),
          BotonPrincipal(
            texto: 'Guardar',
            onPressed: () {
              widget.alGuardar(_controlador.text.trim());
              Navigator.of(context).pop();
            },
          ),
          const SizedBox(height: 10),
          BotonSecundario(
            texto: 'Escanear QR de conexión',
            icono: Icons.qr_code_scanner_rounded,
            onPressed: () {
              Navigator.of(context).pop();
              widget.alEscanearQR();
            },
          ),
        ],
      ),
    );
  }
}

class _OpcionConexion extends StatelessWidget {
  const _OpcionConexion({
    required this.titulo,
    required this.detalle,
    required this.icono,
    required this.seleccionada,
    required this.alTocar,
  });

  final String titulo;
  final String detalle;
  final IconData icono;
  final bool seleccionada;
  final VoidCallback alTocar;

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    return Semantics(
      selected: seleccionada,
      child: Material(
        color: seleccionada ? p.primarioSuave : p.superficie,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(
            color: seleccionada ? p.primario : p.borde,
            width: seleccionada ? 2 : 1,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: alTocar,
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                Icon(icono, color: p.primarioTexto),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        titulo,
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: p.texto,
                        ),
                      ),
                      Text(
                        detalle,
                        style: TextStyle(fontSize: 12.5, color: p.textoSuave),
                      ),
                    ],
                  ),
                ),
                if (seleccionada)
                  Icon(Icons.check_circle_rounded, color: p.primario),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Ingreso con correo y contraseña.
class ModalLoginManual extends StatefulWidget {
  const ModalLoginManual({
    super.key,
    required this.servicioApi,
    required this.alIniciarExito,
    this.alEscanearQR,
  });

  final ServicioApi servicioApi;
  final void Function(UsuarioSesion usuario) alIniciarExito;

  /// Si se pasa, aparece el botón "Escanear Pase QR".
  final VoidCallback? alEscanearQR;

  @override
  State<ModalLoginManual> createState() => _ModalLoginManualState();
}

class _ModalLoginManualState extends State<ModalLoginManual> {
  final TextEditingController _controladorCorreo = TextEditingController();
  final TextEditingController _controladorClave = TextEditingController();
  bool _ocultarClave = true;
  bool _cargando = false;
  String? _error;

  @override
  void dispose() {
    _controladorCorreo.dispose();
    _controladorClave.dispose();
    super.dispose();
  }

  Future<void> _ejecutarLogin() async {
    final correo = _controladorCorreo.text.trim();
    final clave = _controladorClave.text.trim();

    if (correo.isEmpty || clave.isEmpty) {
      setState(() {
        _error = 'Completá el correo y la contraseña.';
      });
      return;
    }

    setState(() {
      _cargando = true;
      _error = null;
    });

    try {
      final usuario = await widget.servicioApi.iniciarSesionConCredenciales(
        email: correo,
        contrasena: clave,
      );
      if (!mounted) return;
      Navigator.of(context).pop();
      widget.alIniciarExito(usuario);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = textoDeError(e);
      });
    } finally {
      if (mounted) {
        setState(() => _cargando = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = PaletaSigic.de(context);
    final alEscanearQR = widget.alEscanearQR;

    return HojaSigic(
      titulo: 'Bienvenido',
      subtitulo: 'Ingresá con tu correo del Instituto.',
      icono: Icons.person_outline_rounded,
      child: AutofillGroup(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _Etiqueta(texto: 'Correo electrónico', color: p.textoSuave),
            TextField(
              controller: _controladorCorreo,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.next,
              autocorrect: false,
              autofillHints: const [AutofillHints.email],
              decoration: const InputDecoration(
                hintText: 'usuario@itbeltran.com.ar',
                prefixIcon: Icon(Icons.mail_outline_rounded),
              ),
            ),
            const SizedBox(height: 14),
            _Etiqueta(texto: 'Contraseña', color: p.textoSuave),
            TextField(
              controller: _controladorClave,
              obscureText: _ocultarClave,
              textInputAction: TextInputAction.done,
              autofillHints: const [AutofillHints.password],
              onSubmitted: (_) => _ejecutarLogin(),
              decoration: InputDecoration(
                hintText: 'Tu contraseña',
                prefixIcon: const Icon(Icons.lock_outline_rounded),
                suffixIcon: IconButton(
                  tooltip: _ocultarClave
                      ? 'Mostrar contraseña'
                      : 'Ocultar contraseña',
                  icon: Icon(
                    _ocultarClave
                        ? Icons.visibility_outlined
                        : Icons.visibility_off_outlined,
                  ),
                  onPressed: () =>
                      setState(() => _ocultarClave = !_ocultarClave),
                ),
              ),
            ),
            if (_error != null) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: p.errorSuave,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.error_outline_rounded,
                      size: 20,
                      color: p.errorTexto,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        _error!,
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: p.errorTexto,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 18),
            BotonPrincipal(
              texto: 'Iniciar sesión',
              icono: Icons.arrow_forward_rounded,
              iconoAlFinal: true,
              cargando: _cargando,
              onPressed: _ejecutarLogin,
            ),
            if (alEscanearQR != null) ...[
              const SizedBox(height: 16),
              Row(
                children: [
                  const Expanded(child: Divider()),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    child: Text(
                      'o más rápido',
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: p.textoTenue,
                      ),
                    ),
                  ),
                  const Expanded(child: Divider()),
                ],
              ),
              const SizedBox(height: 16),
              BotonSecundario(
                texto: 'Escanear Pase QR',
                icono: Icons.qr_code_scanner_rounded,
                onPressed: () {
                  Navigator.of(context).pop();
                  alEscanearQR();
                },
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _Etiqueta extends StatelessWidget {
  const _Etiqueta({required this.texto, required this.color});

  final String texto;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(left: 2, bottom: 7),
      child: Text(
        texto,
        style: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    );
  }
}
