// Rutas de la API: Egresados: acreditación de grupo e invitados presentes.
// Dividido de egresados.ts sin cambiar la lógica (ver BITACORA.md, entrada 43). El orden de las rutas se conserva.
import { NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_OPERACION } from '@/servidor/autenticacion/verificar-sesion';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';
import { validarAcreditacionEnCeremonia } from '@/servidor/api/acceso-ceremonia';

export const rutasEgresadosPresentismo: Ruta[] = [
  // ACREDITACIÓN DE GRUPO (EGRESADO + ACOMPAÑANTES)
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'presente-grupo' && slug[1],
    manejar: async ({ req, slug, headers, body }) => {
      const egresadoId = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { acreditarEgresado = true, invitadoIds = [] } = body || {};
      const rechazo = await validarAcreditacionEnCeremonia(req, headers, {
        egresadoIds: [String(egresadoId)],
        invitadoIds: Array.isArray(invitadoIds) ? invitadoIds.map(String) : [],
      });
      if (rechazo) return rechazo;

      if (acreditarEgresado) {
        await consultar(
          'UPDATE egresados SET presente = TRUE, fecha_presente = COALESCE(fecha_presente, CURRENT_TIMESTAMP) WHERE id = $1',
          [egresadoId]
        );
      }

      let invitadosAcreditados = 0;
      if (Array.isArray(invitadoIds) && invitadoIds.length > 0) {
        const placeholders = invitadoIds.map((_, i) => `$${i + 2}`).join(',');
        const resInvs = await consultar(
          `UPDATE invitados SET presente = TRUE, fecha_presente = COALESCE(fecha_presente, CURRENT_TIMESTAMP) 
           WHERE egresado_id = $1 AND id IN (${placeholders})`,
          [egresadoId, ...invitadoIds]
        );
        invitadosAcreditados = resInvs.rowCount || 0;
      } else {
        const resInvs = await consultar(
          'UPDATE invitados SET presente = TRUE, fecha_presente = COALESCE(fecha_presente, CURRENT_TIMESTAMP) WHERE egresado_id = $1',
          [egresadoId]
        );
        invitadosAcreditados = resInvs.rowCount || 0;
      }

      const egrActual = await consultar('SELECT * FROM egresados WHERE id = $1', [egresadoId]);
      const invsActual = await consultar('SELECT * FROM invitados WHERE egresado_id = $1 ORDER BY nombre ASC', [egresadoId]);

      const auth = await obtenerUsuarioAutenticado(req, ROLES_OPERACION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'ACREDITACION_PRESENTE_GRUPO',
        entidad: 'egresados',
        entidadId: egresadoId,
        detalles: {
          egresadoId,
          egresadoNombre: egrActual.rows[0]?.nombre,
          egresadoDni: egrActual.rows[0]?.dni,
          egresadoAcreditado: Boolean(acreditarEgresado),
          invitadosAcreditados,
          invitadoIdsSolicitados: Array.isArray(invitadoIds) ? invitadoIds : []
        },
        req
      });

      return NextResponse.json({
        ok: true,
        mensaje: 'Grupo acreditado exitosamente.',
        egresado: egrActual.rows[0] || null,
        invitados: invsActual.rows,
        egresadoAcreditado: Boolean(acreditarEgresado),
        invitadosAcreditados
      }, { headers });
    },
  },
  // INVITADOS (PRESENTE / MASIVO / UPDATE)
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'presente' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });
      const rechazo = await validarAcreditacionEnCeremonia(req, headers, { egresadoIds: [String(id)] });
      if (rechazo) return rechazo;

      const result = await consultar(
        'UPDATE egresados SET presente = TRUE, fecha_presente = CURRENT_TIMESTAMP WHERE id = $1 AND COALESCE(presente, FALSE) = FALSE RETURNING *',
        [id]
      );
      if (result.rowCount === 0) {
        const existente = await consultar('SELECT presente, fecha_presente FROM egresados WHERE id = $1', [id]);
        if (existente.rows[0]?.presente === true) {
          return NextResponse.json({
            ok: true,
            yaAcreditado: true,
            mensaje: 'El graduado ya estaba acreditado.',
            fecha_presente: existente.rows[0].fecha_presente,
          }, { headers });
        }
        return NextResponse.json({ error: 'Graduado no encontrado' }, { status: 404, headers });
      }
      await registrarAuditoria({
        accion: 'ACREDITACION_INGRESO_GRADUADO',
        entidad: 'egresados',
        entidadId: id,
        detalles: { nombre: result.rows[0]?.nombre, dni: result.rows[0]?.dni, asiento: result.rows[0]?.asiento_id },
        req
      });

      return NextResponse.json({ ok: true, yaAcreditado: false, mensaje: 'Ingreso del graduado confirmado', graduado: result.rows[0] }, { headers });
    },
  },
];
