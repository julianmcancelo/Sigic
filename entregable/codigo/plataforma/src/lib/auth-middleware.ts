import { NextRequest } from 'next/server';
import { verificar, DatosToken } from './tokens';
import { query } from './db';
import { inicializarBaseDatos } from './schema';

export interface AuthResult {
  valido: boolean;
  datos?: DatosToken;
  error?: string;
  statusCode?: number;
}

// Roles de gestión permitidos
export const ROLES_GESTION = ['ADMINISTRATIVO', 'SUPER_ADMIN', 'ADMIN', 'SOPORTE'];
export const ROLES_OPERACION = [...ROLES_GESTION, 'PORTERIA', 'SEGURIDAD'];
export const ROLES_LECTURA = [...ROLES_OPERACION, 'AUDITOR'];

/**
 * Autentica y valida los permisos de una petición HTTP en las API Routes de Next.js.
 */
export async function obtenerUsuarioAutenticado(
  req: NextRequest,
  rolesPermitidos?: string[]
): Promise<AuthResult> {
  const cabecera = req.headers.get('authorization') || '';
  const tokenCabecera = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : '';
  const tokenCookie = req.cookies.get('sigic_admin_session')?.value || '';
  // Una credencial explícita inválida nunca debe heredar otra sesión por cookie.
  const token = cabecera ? tokenCabecera : tokenCookie;
  if (!token) {
    return {
      valido: false,
      error: 'Sesión requerida. Iniciá sesión para continuar.',
      statusCode: 401
    };
  }

  // Soporte de sesión de demostración / expositor (solo si DEMO_MODE está habilitado)
  const esModoDemoExplicito =
    process.env.DEMO_MODE === 'true' &&
    (req.headers.get('x-sigic-demo') === '1' || token.startsWith('bypass-') || token.startsWith('porteria-movil-'));
  if (esModoDemoExplicito) {
    let datosBypass: DatosToken | null = null;
    if (token.startsWith('bypass-admin-') || token === 'bypass-admin-token' || token === 'bypass-admin') {
      datosBypass = {
        tipo: 'personal',
        id: 'bypass-admin',
        rol: 'ADMINISTRATIVO',
        nombre: 'Administrador Demo',
        email: 'admin.demo@beltran.edu.ar',
        correo: 'admin.demo@beltran.edu.ar'
      };
    } else if (token.startsWith('bypass-porteria-') || token.startsWith('porteria-movil-') || token === 'bypass-porteria') {
      datosBypass = {
        tipo: 'personal',
        id: 'porteria-movil',
        rol: 'PORTERIA',
        nombre: 'Lector Móvil Portería',
        email: 'porteria.movil@beltran.edu.ar',
        correo: 'porteria.movil@beltran.edu.ar'
      };
    } else if (token.startsWith('bypass-egresado-')) {
      const egresadoId = token.replace('bypass-egresado-', '');
      datosBypass = {
        tipo: 'egresado',
        id: egresadoId,
        nombre: 'Egresado Demo'
      };
    }

    if (datosBypass) {
      if (rolesPermitidos && (!datosBypass.rol || !rolesPermitidos.includes(datosBypass.rol))) {
        return {
          valido: false,
          error: 'No tenés permisos suficientes para esta operación.',
          statusCode: 403
        };
      }
      return { valido: true, datos: datosBypass };
    }
  }

  const resultado = verificar(token);

  if (!resultado.valido) {
    let mensajeError = 'Sesión inválida o expirada. Volvé a iniciar sesión.';
    if (resultado.motivo === 'EXPIRADO') {
      mensajeError = 'Tu sesión ha expirado. Volvé a iniciar sesión.';
    }
    return {
      valido: false,
      error: mensajeError,
      statusCode: 401
    };
  }

  const datos = resultado.datos!;

  if (datos.tipo === 'personal') {
    if (String(datos.id).startsWith('bypass-') || datos.id === '1' && datos.nombre === 'Administrador Demo') {
      // Sesión de demostración autorizada
    } else {
      await inicializarBaseDatos();
      const resultadoUsuario = await query(
        'SELECT rol, activo, session_version, nombre, email FROM usuarios_sistema WHERE id = $1',
        [datos.id]
      );
      const usuario = resultadoUsuario.rows[0];
      const versionDb = Number(usuario?.session_version || 1);
      const versionToken = Number(datos.sessionVersion || 1);
      const esSesionNfcVigente = Boolean((datos as any).autorizadoPorNfc);
      if (!usuario || Number(usuario.activo) !== 1 ||
          !ROLES_OPERACION.includes(usuario.rol) ||
          (!esSesionNfcVigente && versionToken !== versionDb)) {
        return { valido: false, error: 'Sesión revocada. Volvé a iniciar sesión.', statusCode: 401 };
      }
      datos.rol = usuario.rol;
      datos.nombre = usuario.nombre;
      datos.email = usuario.email;
      datos.correo = usuario.email;
    }
  }

  // Si se exige un rol de personal y no coincide
  if (rolesPermitidos && rolesPermitidos.length > 0) {
    if (datos.tipo !== 'personal' || !datos.rol || !rolesPermitidos.includes(datos.rol)) {
      return {
        valido: false,
        error: 'No tenés permisos para realizar esta acción.',
        statusCode: 403
      };
    }
  }

  return { valido: true, datos };
}
