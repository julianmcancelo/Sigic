// Rutas de la API: Estadísticas del panel y asistencia operativa.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_LECTURA } from '@/servidor/autenticacion/verificar-sesion';
import { esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasEstadisticas: Ruta[] = [
  // STATS
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'stats',
    manejar: async ({ req, headers }) => {
      const auth = await obtenerUsuarioAutenticado(req, ROLES_LECTURA);
      if (!auth.valido) return NextResponse.json({ error: auth.error }, { status: auth.statusCode, headers });

      const ceremoniaRes = await consultar('SELECT id, nombre, fecha, lugar, activa FROM ceremonias WHERE activa = 1 LIMIT 1');
      if (ceremoniaRes.rowCount === 0) {
        return NextResponse.json({
          ceremonia: null, totalEgresados: 0, egresadosConfirmados: 0, egresadosPendientes: 0,
          totalInvitados: 0, presentes: 0, ausentes: 0, gruposConIngreso: 0,
          porcentajeAsistencia: 0, ultimosIngresos: [],
          mensaje: 'No hay una ceremonia activa configurada'
        }, { headers });
      }
      const ceremonia = ceremoniaRes.rows[0];
      const ceremoniaId = ceremonia.id;

      const egresadosCount = await consultar(`
        SELECT
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE estado = 'ACEPTADO') as confirmados,
          COUNT(*) FILTER (WHERE estado IS NULL OR estado <> 'ACEPTADO') as pendientes
        FROM egresados WHERE ceremonia_id = $1
      `, [ceremoniaId]);
      const invitadosStats = await consultar(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE i.presente IS TRUE) as presentes
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        WHERE e.ceremonia_id = $1
      `, [ceremoniaId]);

      const totalEgresados = parseInt(egresadosCount.rows[0].total || '0');
      const egresadosConfirmados = parseInt(egresadosCount.rows[0].confirmados || '0');
      const egresadosPendientes = parseInt(egresadosCount.rows[0].pendientes || '0');
      const totalInvitados = parseInt(invitadosStats.rows[0].total || '0');
      const presentes = parseInt(invitadosStats.rows[0].presentes || '0');
      const ausentes = totalInvitados - presentes;
      const porcentajeAsistencia = totalInvitados > 0 ? Math.round((presentes / totalInvitados) * 100) : 0;
      const gruposRes = await consultar(`
        SELECT COUNT(DISTINCT e.id) as total
        FROM egresados e
        JOIN invitados i ON i.egresado_id = e.id
        WHERE e.ceremonia_id = $1 AND i.presente IS TRUE
      `, [ceremoniaId]);
      const gruposConIngreso = parseInt(gruposRes.rows[0].total || '0');
      const ingresosPorHoraRes = await consultar(`
        SELECT EXTRACT(HOUR FROM i.fecha_presente)::int AS hora, COUNT(*)::int AS total
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        WHERE e.ceremonia_id = $1 AND i.presente IS TRUE AND i.fecha_presente IS NOT NULL
        GROUP BY EXTRACT(HOUR FROM i.fecha_presente)
        ORDER BY hora ASC
      `, [ceremoniaId]);
      const ingresosPorHora = Array.from({ length: 24 }, (_, hora) => ({
        hora,
        total: ingresosPorHoraRes.rows.find((fila: any) => Number(fila.hora) === hora)?.total || 0,
      }));
      const relacionesRes = await consultar(`
        SELECT COALESCE(NULLIF(i.relacion, ''), 'Acompañante') AS relacion, COUNT(*)::int AS total
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        WHERE e.ceremonia_id = $1 AND i.presente IS TRUE
        GROUP BY COALESCE(NULLIF(i.relacion, ''), 'Acompañante')
        ORDER BY total DESC, relacion ASC
        LIMIT 4
      `, [ceremoniaId]);
      const proximaCeremoniaRes = await consultar(`
        SELECT id, nombre, fecha, lugar
        FROM ceremonias
        WHERE id <> $1
          AND NULLIF(fecha, '')::date >= CURRENT_DATE
        ORDER BY NULLIF(fecha, '')::date ASC
        LIMIT 1
      `, [ceremoniaId]);

      const ingresosQuery = `
        SELECT i.*, e.nombre as "egresadoNombre"
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        WHERE i.presente IS TRUE AND e.ceremonia_id = $1
        ORDER BY i.fecha_presente DESC
        LIMIT 5
      `;
      const ingresosRes = await consultar(ingresosQuery, [ceremoniaId]);
      
      const ultimosIngresos = ingresosRes.rows.map((inv: any) => ({
        id: inv.id,
        nombre: inv.nombre,
        relacion: inv.relacion,
        egresado: inv.egresadoNombre,
        hora: new Date(inv.fecha_presente).toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        fechaPresente: inv.fecha_presente,
      }));

      return NextResponse.json({
        ceremoniaId,
        ceremonia: { id: ceremonia.id, nombre: ceremonia.nombre, fecha: ceremonia.fecha, lugar: ceremonia.lugar },
        totalEgresados,
        egresadosConfirmados,
        egresadosPendientes,
        totalInvitados,
        presentes,
        ausentes,
        gruposConIngreso,
        porcentajeAsistencia,
        ingresosPorHora,
        ingresosPorRelacion: relacionesRes.rows,
        ultimosIngresos,
        proximaCeremonia: proximaCeremoniaRes.rows[0] || null,
        timestamp: new Date().toISOString(),
      }, { headers });
    },
  },
  // ASISTENCIA OPERATIVA (GRADUADOS + INVITADOS)
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'asistencia',
    manejar: async ({ req, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_LECTURA);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(`
        SELECT
          e.id,
          e.nombre,
          e.dni,
          e.legajo,
          e.carrera,
          e.formula_juramento,
          e.asiento_id,
          COALESCE(e.presente, FALSE) AS presente,
          e.fecha_presente,
          COUNT(i.id)::int AS total_invitados,
          COUNT(i.id) FILTER (WHERE i.presente IS TRUE)::int AS invitados_presentes,
          COALESCE(
            JSON_AGG(
              JSON_BUILD_OBJECT(
                'id', i.id,
                'nombre', i.nombre,
                'dni', i.dni,
                'relacion', i.relacion,
                'presente', i.presente,
                'fecha_presente', i.fecha_presente,
                'discapacidad', i.discapacidad
              ) ORDER BY i.nombre
            ) FILTER (WHERE i.id IS NOT NULL),
            '[]'::json
          ) AS invitados
        FROM egresados e
        JOIN ceremonias c ON c.id = e.ceremonia_id
        LEFT JOIN invitados i ON i.egresado_id = e.id
        WHERE c.activa = 1
        GROUP BY e.id
        ORDER BY e.nombre ASC
      `);
      return NextResponse.json(result.rows, { headers });
    },
  },
];
