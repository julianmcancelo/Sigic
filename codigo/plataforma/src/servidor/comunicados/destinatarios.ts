// Reglas para elegir a quién le llega un correo de «Enviar un correo» (/enviar).
// Funciones puras: reciben las filas de la base y devuelven la lista final.

export type GrupoDestinatarios = 'TODOS' | 'CONFIRMARON' | 'SIN_RESPONDER' | 'ACOMPANANTES' | 'ELEGIDOS';
export const GRUPOS_DESTINATARIOS: GrupoDestinatarios[] = ['TODOS', 'CONFIRMARON', 'SIN_RESPONDER', 'ACOMPANANTES', 'ELEGIDOS'];

export type FilaGraduado = { id: string; nombre: string; correo?: string | null; carrera?: string | null; estado?: string | null; estado_flujo?: string | null };
export type FilaAcompanante = { id: string; nombre: string; correo?: string | null; egresado_id: string; carrera?: string | null; estado_graduado?: string | null };

export type Destinatario = { tipo: 'graduado' | 'acompanante'; id: string; nombre: string; correo: string; carrera?: string | null };

export type Filtro = { grupo: GrupoDestinatarios; carrera?: string | null; ids?: string[] };

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const correoValido = (correo: unknown) => CORREO_VALIDO.test(String(correo || '').trim());

export const confirmo = (g: Pick<FilaGraduado, 'estado'>) => g.estado === 'ACEPTADO' || g.estado === 'CONFIRMADO';
export const noAsiste = (g: Pick<FilaGraduado, 'estado' | 'estado_flujo'>) => g.estado === 'RECHAZADO' || g.estado_flujo === 'RECHAZADO';

/**
 * Devuelve la lista de destinatarios (sin correos repetidos) y cuántos del grupo
 * quedaron afuera por no tener un correo válido.
 */
export function elegirDestinatarios(graduados: FilaGraduado[], acompanantes: FilaAcompanante[], filtro: Filtro) {
  const carrera = filtro.carrera && filtro.carrera !== 'TODAS' ? filtro.carrera.trim() : null;
  const deLaCarrera = (c?: string | null) => !carrera || String(c || '').trim() === carrera;
  let candidatos: Destinatario[] = [];
  let sinCorreo = 0;

  const sumar = (tipo: Destinatario['tipo'], fila: { id: string; nombre: string; correo?: string | null; carrera?: string | null }) => {
    if (!correoValido(fila.correo)) { sinCorreo++; return; }
    candidatos.push({ tipo, id: String(fila.id), nombre: fila.nombre, correo: String(fila.correo).trim().toLowerCase(), carrera: fila.carrera || null });
  };

  if (filtro.grupo === 'ACOMPANANTES') {
    acompanantes.filter((a) => deLaCarrera(a.carrera) && a.estado_graduado !== 'RECHAZADO').forEach((a) => sumar('acompanante', a));
  } else {
    const elegidos = new Set((filtro.ids || []).map(String));
    const cumple = {
      TODOS: () => true,
      CONFIRMARON: confirmo,
      SIN_RESPONDER: (g: FilaGraduado) => !confirmo(g) && !noAsiste(g),
      ELEGIDOS: (g: FilaGraduado) => elegidos.has(String(g.id)),
    }[filtro.grupo] || (() => false);
    // Si se eligió a mano, la carrera no filtra: ya se eligió a cada persona.
    graduados.filter((g) => cumple(g) && (filtro.grupo === 'ELEGIDOS' || deLaCarrera(g.carrera))).forEach((g) => sumar('graduado', g));
  }

  const vistos = new Set<string>();
  candidatos = candidatos.filter((d) => (vistos.has(d.correo) ? false : (vistos.add(d.correo), true)));
  return { destinatarios: candidatos, sinCorreo };
}

/** Lista de correos permitidos para usar /enviar (variable ENVIO_MASIVO_PERMITIDOS). Vacía = cualquiera del equipo de gestión. */
export function correosPermitidos(valor = process.env.ENVIO_MASIVO_PERMITIDOS) {
  return String(valor || '').split(',').map((c) => c.trim().toLowerCase()).filter(Boolean);
}
