import { NextRequest, NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { firmar } from '@/servidor/autenticacion/tokens';
import bcrypt from 'bcryptjs';
import { inicializarBaseDatos } from '@/servidor/base-datos/esquema';

import { verificarLimiteIntentos } from '@/servidor/autenticacion/limite-intentos';
import { ROLES_OPERACION } from '@/servidor/autenticacion/verificar-sesion';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';

/**
 * POST /api/auth/login
 * Autentica un usuario del sistema (ADMINISTRATIVO, PORTERIA)
 */
export async function POST(req: NextRequest) {
  try {
    await inicializarBaseDatos();
    // Obtener IP del cliente de forma segura en Next.js
    const ip = (req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1').split(',')[0].trim();

    // Verificar rate limit
    const control = await verificarLimiteIntentos(`login-ip:${ip}`, 8, 10 * 60 * 1000);
    if (!control.permitido) {
      return NextResponse.json(
        {
          error: 'Demasiados intentos de inicio de sesión. Esperá unos minutos y volvé a intentar.',
          segundosRestantes: control.segundosRestantes
        },
        {
          status: 429,
          headers: { 'Retry-After': String(control.segundosRestantes) }
        }
      );
    }

    const body = await req.json();
    const { email, password } = body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password || email.length > 254 || password.length > 1024) {
      return NextResponse.json({ error: 'Email y contraseña requeridos' }, { status: 400 });
    }

    const emailLimpio = String(email).toLowerCase().trim();
    const controlCuenta = await verificarLimiteIntentos(`login-cuenta:${emailLimpio}`, 5, 10 * 60 * 1000);
    if (!controlCuenta.permitido) {
      return NextResponse.json(
        { error: 'Demasiados intentos de inicio de sesión. Esperá unos minutos y volvé a intentar.', segundosRestantes: controlCuenta.segundosRestantes },
        { status: 429, headers: { 'Retry-After': String(controlCuenta.segundosRestantes) } }
      );
    }

    // 1. Buscar usuario en base de datos PostgreSQL
    let result = await consultar(
      'SELECT id, nombre, email, password_hash, rol, activo, session_version FROM usuarios_sistema WHERE email = $1 AND activo = 1',
      [emailLimpio]
    );
    let usuario = result.rows[0];

    // Fallback a cuentas alias del administrador principal si no se encuentra por correo exacto
    if (!usuario) {
      const ALIASES_DEV: Record<string, string[]> = {
        'jcancelo.dev@gmail.com': ['juliancancelo@gmail.com', 'julianmcancelo@gmail.com'],
        'julianmcancelo@gmail.com': ['juliancancelo@gmail.com', 'jcancelo.dev@gmail.com'],
        'juliancancelo@gmail.com': ['julianmcancelo@gmail.com', 'jcancelo.dev@gmail.com'],
      };
      const posibles = ALIASES_DEV[emailLimpio];
      if (posibles) {
        const fallbackRes = await consultar(
          'SELECT id, nombre, email, password_hash, rol, activo, session_version FROM usuarios_sistema WHERE email = ANY($1::text[]) AND activo = 1 ORDER BY ultimo_login DESC NULLS LAST LIMIT 1',
          [posibles]
        );
        if (fallbackRes.rows[0]) {
          usuario = fallbackRes.rows[0];
        }
      }
    }

    if (!usuario || !ROLES_OPERACION.includes(usuario.rol)) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    // 2. Validar contraseña hasheada
    const passwordValido = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordValido) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    // El personal de portería puede iniciar sesión si tiene al menos una ceremonia
    // asignada. Las operaciones de acreditación validan aparte la ceremonia activa.
    if (usuario.rol === 'PORTERIA') {
      const authCheck = await consultar(
        'SELECT 1 FROM ceremonias_usuarios_autorizados WHERE usuario_id = $1 LIMIT 1',
        [usuario.id]
      );
      if (authCheck.rows.length === 0) {
        return NextResponse.json({ error: 'No tenés ceremonias autorizadas. Contactá a administración.' }, { status: 403 });
      }
    }

    // 3. Actualizar fecha del último login y registrar auditoría
    await consultar('UPDATE usuarios_sistema SET ultimo_login = CURRENT_TIMESTAMP WHERE id = $1', [usuario.id]);
    await registrarAuditoria({
      usuarioId: usuario.id,
      usuarioCorreo: usuario.email,
      rol: usuario.rol,
      accion: 'INICIO_SESION',
      entidad: 'usuarios_sistema',
      entidadId: usuario.id,
      detalles: { metodo: 'credenciales_password', nombre: usuario.nombre },
      req
    });

    // 4. Firmar token JWT de sesión (8 horas de vida)
    const token = firmar({
      tipo: 'personal',
      id: usuario.id,
      rol: usuario.rol,
      sessionVersion: Number(usuario.session_version),
      nombre: usuario.nombre
    }, 8 * 60 * 60);

    const respuesta = NextResponse.json({
      ok: true,
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol
      }
    });

    respuesta.cookies.set('sigic_admin_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 8 * 60 * 60
    });
    respuesta.headers.set('Cache-Control', 'no-store');
    return respuesta;

  } catch (error) {
    console.error('Error en API Login:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor durante la autenticación' },
      { status: 500 }
    );
  }
}
