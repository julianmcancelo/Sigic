// Respuestas HTTP del control de acceso por ceremonia activa.
// La regla vive en servidor/acreditacion/control-acceso.ts; acá se arma la
// respuesta y se graba cada rechazo en la auditoría.
import { NextRequest, NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_OPERACION } from '@/servidor/autenticacion/verificar-sesion';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { interpretarCodigoAcreditacion } from '@/servidor/api/ayudantes';
import {
  resolverCredencial,
  obtenerCeremoniaOperativa,
  idsFueraDeCeremonia,
  mensajeRechazo,
  estadoHttpRechazo,
  codigoParaLog,
} from '@/servidor/acreditacion/control-acceso';

async function datosOperador(req: NextRequest) {
  const auth = await obtenerUsuarioAutenticado(req, ROLES_OPERACION);
  return {
    usuarioId: auth.datos?.id,
    usuarioCorreo: auth.datos?.email || auth.datos?.correo,
    rol: auth.datos?.rol,
  };
}

/**
 * Busca una credencial escaneada y responde solo si es de la ceremonia activa.
 * Todo rechazo (otra ceremonia, código desconocido o sin ceremonia activa)
 * se responde con un código claro y queda grabado en la auditoría.
 */
export async function responderBusquedaCredencial(req: NextRequest, codigoRaw: string, headers: HeadersInit) {
  const parsed = interpretarCodigoAcreditacion(codigoRaw);
  const valor = parsed.codigoLimpio || codigoRaw;
  const resultado = await resolverCredencial(consultar, valor);

  if (resultado.estado === 'RECHAZADA') {
    await registrarAuditoria({
      ...(await datosOperador(req)),
      accion: 'ESCANEO_RECHAZADO',
      entidad: 'acreditacion',
      entidadId: resultado.ceremoniaActiva?.id ?? null,
      detalles: {
        motivo: resultado.motivo,
        codigo: codigoParaLog(valor),
        ceremoniaActiva: resultado.ceremoniaActiva?.nombre ?? null,
        ceremoniaCredencial: resultado.ceremoniaCredencial?.nombre ?? null,
        persona: resultado.persona?.nombre ?? null,
      },
      req,
    });
    return NextResponse.json({
      error: mensajeRechazo(resultado),
      codigo: resultado.motivo,
      ceremoniaActiva: resultado.ceremoniaActiva
        ? { id: resultado.ceremoniaActiva.id, nombre: resultado.ceremoniaActiva.nombre }
        : null,
      ceremoniaCredencial: resultado.ceremoniaCredencial,
      persona: resultado.persona,
    }, { status: estadoHttpRechazo(resultado.motivo), headers });
  }

  const ceremonia = {
    id: resultado.ceremonia.id,
    nombre: resultado.ceremonia.nombre,
    activa: 1,
    fecha: resultado.ceremonia.fecha,
    lugar: resultado.ceremonia.lugar,
  };

  if (resultado.tipo === 'individual') {
    return NextResponse.json({
      tipo: 'individual',
      datos: resultado.invitado,
      invitado: resultado.invitado,
      egresado: resultado.egresado,
      egresadoNombre: resultado.egresado?.nombre ?? resultado.invitado?.egresadoNombre ?? '',
      invitadosGrupo: resultado.invitadosGrupo,
      ceremonia,
    }, { headers });
  }

  return NextResponse.json({
    tipo: 'grupo',
    egresado: resultado.egresado,
    invitados: resultado.invitadosGrupo,
    ceremonia,
  }, { headers });
}

/**
 * Antes de acreditar: exige ceremonia activa y que todos los ids sean de ella.
 * Si algo no corresponde, devuelve el rechazo (y lo graba en la auditoría);
 * si está todo bien devuelve null.
 */
export async function validarAcreditacionEnCeremonia(
  req: NextRequest,
  headers: HeadersInit,
  datos: { egresadoIds?: string[]; invitadoIds?: string[] }
): Promise<NextResponse | null> {
  const activa = await obtenerCeremoniaOperativa(consultar);

  if (!activa) {
    await registrarAuditoria({
      ...(await datosOperador(req)),
      accion: 'ACREDITACION_RECHAZADA',
      entidad: 'acreditacion',
      entidadId: null,
      detalles: { motivo: 'SIN_CEREMONIA_ACTIVA', ...datos },
      req,
    });
    return NextResponse.json({
      error: 'No hay una ceremonia activa. Elegí la ceremonia antes de acreditar.',
      codigo: 'SIN_CEREMONIA_ACTIVA',
    }, { status: 409, headers });
  }

  const fuera = await idsFueraDeCeremonia(consultar, activa.id, datos);
  if (fuera.egresados.length > 0 || fuera.invitados.length > 0) {
    await registrarAuditoria({
      ...(await datosOperador(req)),
      accion: 'ACREDITACION_RECHAZADA',
      entidad: 'acreditacion',
      entidadId: activa.id,
      detalles: {
        motivo: 'OTRA_CEREMONIA',
        ceremoniaActiva: activa.nombre,
        egresadosFuera: fuera.egresados,
        invitadosFuera: fuera.invitados,
      },
      req,
    });
    return NextResponse.json({
      error: `Hay personas que no son de "${activa.nombre}". No se registró ningún ingreso.`,
      codigo: 'OTRA_CEREMONIA',
      egresadosFuera: fuera.egresados,
      invitadosFuera: fuera.invitados,
    }, { status: 409, headers });
  }
  return null;
}

/** Registra en la auditoría el ingreso de un invitado suelto. */
export async function auditarIngresoInvitado(req: NextRequest, invitado: Record<string, unknown> | undefined) {
  await registrarAuditoria({
    ...(await datosOperador(req)),
    accion: 'ACREDITACION_INGRESO_INVITADO',
    entidad: 'invitados',
    entidadId: invitado?.id == null ? null : String(invitado.id),
    detalles: { nombre: invitado?.nombre, dni: invitado?.dni, egresadoId: invitado?.egresado_id },
    req,
  });
}

export { obtenerCeremoniaOperativa, idsFueraDeCeremonia };
