import { esAutoridadCancelo } from './autoridad-cancelo';

export type RolOficial = 'ADMINISTRATIVO' | 'PORTERIA';

export const ROLES_OFICIALES: readonly RolOficial[] = ['ADMINISTRATIVO', 'PORTERIA'];

/**
 * Normaliza roles legacy (SUPER_ADMIN, ADMIN, SOPORTE -> ADMINISTRATIVO; SEGURIDAD -> PORTERIA)
 * al modelo oficial vigente en la base de datos.
 */
export function normalizarRol(usuario: any): RolOficial {
  const rolRaw = String(usuario?.rol || '').toUpperCase().trim();
  if (rolRaw === 'PORTERIA' || rolRaw === 'SEGURIDAD') {
    return 'PORTERIA';
  }
  return 'ADMINISTRATIVO';
}

export function esPorteria(usuario: any): boolean {
  return normalizarRol(usuario) === 'PORTERIA';
}

export function esAdministrativo(usuario: any): boolean {
  return normalizarRol(usuario) === 'ADMINISTRATIVO';
}

export const VISTAS_POR_ROL: Record<RolOficial, readonly string[]> = {
  ADMINISTRATIVO: [
    'bienvenida',
    'dashboard',
    'gestion-ceremonias',
    'ceremonias',
    'gestion-graduados',
    'estudiantes',
    'convocatoria',
    'preparacion-ceremonia',
    'preparacion',
    'butacas',
    'despacho-credenciales',
    'credenciales',
    'seleccion-asientos',
    'diseno-anfiteatro',
    'gestion-profesores',
    'profesores',
    'control-ingreso',
    'acreditacion',
    'estado-ceremonia',
    'envivo',
    'panel-reportes',
    'reportes',
    'gestion-porteria',
    'seguridad',
    'ajustes',
    'configuracion',
    'manual-usuario',
    'manual',
    'landing-page',
    'landing',
    'asistente-operativo',
    'operaciones-demo',
  ],
  PORTERIA: [
    'control-ingreso',
    'acreditacion',
    'estado-ceremonia',
    'envivo',
    'manual-usuario',
    'manual',
  ],
};

/**
 * Devuelve la vista inicial correspondiente al rol del usuario.
 */
export function obtenerVistaInicial(usuario: any): string {
  return esPorteria(usuario) ? 'control-ingreso' : 'bienvenida';
}

/**
 * Determina si un usuario tiene permiso para acceder a una vista/módulo.
 */
export function puedeAccederVista(usuario: any, vistaId: string): boolean {
  if (!usuario) return false;
  const vista = String(vistaId || '').trim();
  if (!vista) return false;

  if (vista === 'centro-control' || vista === 'infraestructura') {
    return esAutoridadCancelo(usuario);
  }

  const rol = normalizarRol(usuario);
  return VISTAS_POR_ROL[rol].includes(vista);
}

/**
 * Filtra una lista de ítems con propiedad `id` dejando solo los permitidos para el usuario.
 */
export function filtrarVistasPermitidas<T extends { id: string }>(usuario: any, items: T[]): T[] {
  return items.filter((item) => puedeAccederVista(usuario, item.id));
}
