// Rutas de la API: Acreditación sin conexión: manifiesto y sincronización por lotes.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { ROLES_OPERACION } from '@/servidor/autenticacion/verificar-sesion';
import { esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasAcreditacion: Ruta[] = [
  // MANIFIESTO OFFLINE PARA PORTERÍA
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'acreditacion' && slug[1] === 'manifiesto',
    manejar: async ({ req, slug, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const cerIdParam = slug[2];
      let ceremonia: any = null;
      if (cerIdParam) {
        const cRes = await consultar('SELECT id, nombre, fecha, lugar, activa FROM ceremonias WHERE id = $1', [cerIdParam]);
        ceremonia = cRes.rows[0];
      } else {
        const cRes = await consultar('SELECT id, nombre, fecha, lugar, activa FROM ceremonias WHERE activa = 1 LIMIT 1');
        ceremonia = cRes.rows[0];
      }

      if (!ceremonia) {
        return NextResponse.json({ error: 'No se encontró la ceremonia' }, { status: 404, headers });
      }

      const egresadosRes = await consultar(`
        SELECT id, nombre, dni, legajo, carrera, token, asiento_id, presente, fecha_presente, estado
        FROM egresados
        WHERE ceremonia_id = $1 AND estado = 'ACEPTADO'
        ORDER BY nombre ASC
      `, [ceremonia.id]);

      const invitadosRes = await consultar(`
        SELECT i.id, i.egresado_id, i.nombre, i.dni, i.asiento_id, i.presente, i.fecha_presente, i.menor_en_brazos
        FROM invitados i
        JOIN egresados e ON e.id = i.egresado_id
        WHERE e.ceremonia_id = $1 AND e.estado = 'ACEPTADO'
        ORDER BY i.nombre ASC
      `, [ceremonia.id]);

      const invitadosPorEgresado = new Map<string, any[]>();
      invitadosRes.rows.forEach(inv => {
        if (!invitadosPorEgresado.has(inv.egresado_id)) {
          invitadosPorEgresado.set(inv.egresado_id, []);
        }
        invitadosPorEgresado.get(inv.egresado_id)!.push(inv);
      });

      const egresadosConInvitados = egresadosRes.rows.map(egr => ({
        ...egr,
        invitados: invitadosPorEgresado.get(egr.id) || []
      }));

      return NextResponse.json({
        ceremoniaId: ceremonia.id,
        ceremoniaNombre: ceremonia.nombre,
        fechaDescarga: new Date().toISOString(),
        egresados: egresadosConInvitados
      }, { headers });
    },
  },
  // SINCRONIZACIÓN EN LOTE (OFFLINE ACREDITACIÓN)
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'acreditacion/sincronizar-lote',
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const items = Array.isArray(body.items) ? body.items : [];
      let procesados = 0;

      for (const item of items) {
        const { egresadoId, invitadoIds, acreditarEgresado, timestamp } = item;
        const fechaValida = timestamp || new Date().toISOString();

        if (acreditarEgresado && egresadoId) {
          await consultar(
            'UPDATE egresados SET presente = TRUE, fecha_presente = COALESCE(fecha_presente, $1) WHERE id = $2',
            [fechaValida, egresadoId]
          );
        }

        if (Array.isArray(invitadoIds) && invitadoIds.length > 0) {
          await consultar(
            'UPDATE invitados SET presente = TRUE, fecha_presente = COALESCE(fecha_presente, $1) WHERE id = ANY($2::text[])',
            [fechaValida, invitadoIds]
          );
        }
        procesados++;
      }

      return NextResponse.json({ ok: true, procesados, mensaje: `${procesados} acreditaciones sincronizadas` }, { headers });
    },
  },
];
