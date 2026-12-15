// Rutas de la API: Ceremonias: alta, activación, estado, personal autorizado y estrado.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar, pool } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_OPERACION } from '@/servidor/autenticacion/verificar-sesion';
import { obtenerCache, guardarCache, invalidarCache } from '@/servidor/base-datos/cache-memoria';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasCeremonias: Ruta[] = [
  // CEREMONIAS
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'ceremonias/autorizadas',
    manejar: async ({ req, headers }) => {
      const auth = await obtenerUsuarioAutenticado(req, ROLES_OPERACION);
      if (!auth.valido) {
        return NextResponse.json(
          { error: auth.error || 'Sesión requerida' },
          { status: auth.statusCode || 401, headers }
        );
      }

      const usuario = auth.datos!;
      const esGestion = Boolean(usuario.rol && ROLES_GESTION.includes(usuario.rol));
      if (esGestion) {
        const result = await consultar(`
          SELECT c.*, TRUE AS autorizado
          FROM ceremonias c
          ORDER BY c.activa DESC, c.fecha DESC
        `);
        return NextResponse.json(result.rows, { headers });
      }

      const result = await consultar(`
            SELECT c.*, TRUE AS autorizado
            FROM ceremonias c
            INNER JOIN ceremonias_usuarios_autorizados cua ON cua.ceremonia_id = c.id
            WHERE cua.usuario_id = $1
            ORDER BY c.activa DESC, c.fecha DESC
          `, [usuario.id]);

      return NextResponse.json(result.rows, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'ceremonias',
    manejar: async ({ headers }) => {
      const result = await consultar(`
        SELECT c.*,
          COUNT(DISTINCT e.id)::int AS total_egresados,
          COUNT(DISTINCT e.id) FILTER (WHERE e.invitacion_enviada)::int AS invitaciones_enviadas,
          COUNT(DISTINCT e.id) FILTER (WHERE e.estado = 'ACEPTADO')::int AS egresados_confirmados,
          COUNT(DISTINCT e.id) FILTER (WHERE e.invitacion_enviada AND COALESCE(e.estado, '') NOT IN ('ACEPTADO', 'RECHAZADO'))::int AS respuestas_pendientes,
          COUNT(DISTINCT e.id) FILTER (WHERE e.estado = 'RECHAZADO')::int AS egresados_rechazados,
          COUNT(DISTINCT e.id) FILTER (WHERE e.estado = 'ACEPTADO' AND e.estado_flujo = 'COMPLETO')::int AS grupos_completos,
          COUNT(DISTINCT e.id) FILTER (WHERE e.asiento_id IS NOT NULL)::int AS egresados_con_butaca,
          COUNT(i.id) FILTER (WHERE i.presente IS TRUE)::int AS asistencias,
          EXISTS(SELECT 1 FROM configuracion_anfiteatro ca WHERE ca.ceremonia_id = c.id) AS plano_configurado
        FROM ceremonias c
        LEFT JOIN egresados e ON e.ceremonia_id = c.id
        LEFT JOIN invitados i ON i.egresado_id = e.id
        GROUP BY c.id
        ORDER BY c.fecha DESC
      `);
      return NextResponse.json(result.rows, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'ceremonias/activa',
    manejar: async ({ headers }) => {
      const cached = obtenerCache('ceremonias:activa');
      if (cached) return NextResponse.json(cached, { headers });

      const result = await consultar('SELECT * FROM ceremonias WHERE activa = 1 LIMIT 1');
      if (result.rows.length === 0) {
        return NextResponse.json(null, { status: 200, headers });
      }
      guardarCache('ceremonias:activa', result.rows[0], 30);
      return NextResponse.json(result.rows[0], { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'ceremonias' && slug[2] === 'autorizados' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const ceremoniaId = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(
        'SELECT usuario_id FROM ceremonias_usuarios_autorizados WHERE ceremonia_id = $1',
        [ceremoniaId]
      );
      return NextResponse.json(result.rows.map((r: any) => r.usuario_id), { headers });
    },
  },
  // EN ESTRADO (PROYECCIÓN EN VIVO)
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'ceremonias' && slug[1] === 'en-estrado',
    manejar: async ({ slug, headers }) => {
      const cerId = slug[2] || 'activa';
      const enEstradoKey = `en_estrado:${cerId}`;
      const data = obtenerCache(enEstradoKey);
      return NextResponse.json(data || { enEstrado: null, timestamp: new Date().toISOString() }, { headers });
    },
  },
  // ACTUALIZAR GRADUADO EN ESTRADO (PROYECCIÓN EN VIVO)
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'ceremonias/en-estrado',
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { ceremoniaId, graduado } = body;
      const enEstradoKey = `en_estrado:${ceremoniaId || 'activa'}`;
      guardarCache(enEstradoKey, { enEstrado: graduado || null, timestamp: new Date().toISOString() }, 3600);
      return NextResponse.json({ ok: true, graduado }, { headers });
    },
  },
  // CEREMONIAS
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'ceremonias',
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { nombre, fecha, lugar, max_invitados, max_entregadores, fecha_limite_confirmacion, fecha_limite_respuesta } = body;
      if (!nombre || !fecha) {
        return NextResponse.json({ error: 'El nombre y la fecha son obligatorios' }, { status: 400, headers });
      }

      const id = `cer-${Date.now()}`;
      const limite = fecha_limite_confirmacion || fecha_limite_respuesta || null;
      const limiteSanitizado = (typeof limite === 'string' && limite.trim().length > 0) ? limite.trim() : null;

      await consultar(
        'INSERT INTO ceremonias (id, nombre, fecha, lugar, max_invitados, max_entregadores, fecha_limite_confirmacion, activa) VALUES ($1, $2, $3, $4, $5, $6, $7, 0)',
        [
          id,
          nombre.trim(),
          fecha.trim(),
          lugar?.trim() || 'Sede Beltrán',
          max_invitados ? Number(max_invitados) : 4,
          max_entregadores ? Number(max_entregadores) : 3,
          limiteSanitizado
        ]
      );

      invalidarCache('ceremonias');
      invalidarCache('ceremonias:activa');
      invalidarCache('setup:status');

      await registrarAuditoria({
        accion: 'CREAR_CEREMONIA',
        entidad: 'ceremonias',
        entidadId: id,
        detalles: { nombre: nombre.trim(), fecha: fecha.trim(), lugar: lugar?.trim() || 'Sede Beltrán' },
        req
      });

      return NextResponse.json({ ok: true, mensaje: 'Ceremonia creada con éxito', id }, { status: 201, headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ slug }) => slug[0] === 'ceremonias' && slug[2] === 'autorizar-todos' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const ceremoniaId = slug[1];
      await consultar(
        `INSERT INTO ceremonias_usuarios_autorizados (ceremonia_id, usuario_id)
         SELECT $1, id FROM usuarios_sistema WHERE rol = 'PORTERIA' AND activo = 1
         ON CONFLICT (ceremonia_id, usuario_id) DO NOTHING`,
        [ceremoniaId]
      );
      return NextResponse.json({ ok: true, mensaje: 'Todo el personal activo ha sido autorizado en esta ceremonia' }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ slug }) => slug[0] === 'ceremonias' && slug[2] === 'desautorizar-todos' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const ceremoniaId = slug[1];
      await consultar(
        'DELETE FROM ceremonias_usuarios_autorizados WHERE ceremonia_id = $1',
        [ceremoniaId]
      );
      return NextResponse.json({ ok: true, mensaje: 'Se revocaron los accesos de la ceremonia' }, { headers });
    },
  },
  // CEREMONIAS
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'ceremonias' && slug[2] === 'activar' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      if (!auth.valido || !auth.datos) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });
      }

      const usuario = auth.datos;
      const esGestion = usuario.rol && ROLES_GESTION.includes(usuario.rol);
      if (!esGestion) {
        // Si no es de gestión administrativa, verificar si el usuario tiene restricciones asignadas
        const tieneAsignaciones = await consultar(
          'SELECT 1 FROM ceremonias_usuarios_autorizados WHERE usuario_id = $1',
          [usuario.id]
        );
        if (tieneAsignaciones.rowCount && tieneAsignaciones.rowCount > 0) {
          const asignado = await consultar(
            'SELECT 1 FROM ceremonias_usuarios_autorizados WHERE ceremonia_id = $1 AND usuario_id = $2',
            [id, usuario.id]
          );
          if (!asignado.rowCount || asignado.rowCount === 0) {
            return NextResponse.json({ error: 'No tenés permisos para activar esta ceremonia' }, { status: 403, headers });
          }
        }
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        // Serializa el cambio para que nunca puedan coexistir dos entornos activos.
        await client.query("SELECT pg_advisory_xact_lock(hashtext('sigic-ceremonia-activa'))");
        await client.query('UPDATE ceremonias SET activa = 0 WHERE activa = 1');
        const result = await client.query(`
          UPDATE ceremonias
          SET activa = 1,
              estado_operativo = CASE WHEN estado_operativo = 'BORRADOR' THEN 'CONFIGURACION' ELSE estado_operativo END
          WHERE id = $1`, [id]);
        if (result.rowCount === 0) {
          await client.query('ROLLBACK');
          return NextResponse.json({ error: 'Ceremonia no encontrada' }, { status: 404, headers });
        }
        await client.query('COMMIT');
        invalidarCache('ceremonias');
        invalidarCache('configuracion');
        invalidarCache('anfiteatro');
        invalidarCache('setup:status');

        await registrarAuditoria({
          usuarioId: usuario?.id,
          usuarioCorreo: usuario?.email,
          rol: usuario?.rol,
          accion: 'ACTIVAR_CEREMONIA',
          entidad: 'ceremonias',
          entidadId: id,
          detalles: { ceremoniaId: id },
          req
        });

        return NextResponse.json({ ok: true, mensaje: 'Ceremonia activada correctamente' }, { headers });
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'ceremonias' && slug[2] === 'estado' && slug[1],
    manejar: async ({ req, slug, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const siguiente = String(body?.estado || '').toUpperCase();
      const permitidos = ['BORRADOR', 'CONFIGURACION', 'CONVOCATORIA', 'PREPARACION', 'EN_VIVO', 'FINALIZADA'];
      if (!permitidos.includes(siguiente)) return NextResponse.json({ error: 'Estado operativo inválido' }, { status: 400, headers });

      const indicadores = await consultar(`
        SELECT COUNT(e.id)::int AS egresados,
          COUNT(e.id) FILTER (WHERE e.invitacion_enviada)::int AS invitaciones,
          COUNT(e.id) FILTER (
            WHERE e.estado = 'ACEPTADO'
              AND (e.asiento_id IS NULL OR COALESCE(e.estado_asignacion_butacas, '') <> 'CONFIRMADA')
          )::int AS grupos_sin_ubicacion_confirmada,
          COUNT(e.id) FILTER (WHERE e.estado = 'ACEPTADO')::int AS graduados_aceptados,
          EXISTS(SELECT 1 FROM configuracion_anfiteatro ca WHERE ca.ceremonia_id = c.id) AS plano
        FROM ceremonias c LEFT JOIN egresados e ON e.ceremonia_id = c.id
        WHERE c.id = $1 GROUP BY c.id`, [slug[1]]);
      const info = indicadores.rows[0];
      if (!info) return NextResponse.json({ error: 'Ceremonia no encontrada' }, { status: 404, headers });
      if (siguiente === 'CONVOCATORIA' && !Number(info.egresados)) return NextResponse.json({ error: 'Agregá al menos un graduado antes de convocar' }, { status: 409, headers });
      if (siguiente === 'PREPARACION' && !info.plano) return NextResponse.json({ error: 'Configurá el plano de butacas antes de preparar la ceremonia' }, { status: 409, headers });
      if (siguiente === 'EN_VIVO' && !Number(info.graduados_aceptados)) return NextResponse.json({ error: 'No hay graduados aceptados para abrir la acreditación' }, { status: 409, headers });
      if (siguiente === 'EN_VIVO' && Number(info.grupos_sin_ubicacion_confirmada)) return NextResponse.json({ error: `Faltan confirmar las butacas de ${info.grupos_sin_ubicacion_confirmada} grupo(s) antes de abrir la acreditación` }, { status: 409, headers });

      const result = await consultar(`
        UPDATE ceremonias SET estado_operativo = $1::varchar,
          finalizada_en = CASE WHEN $1::varchar = 'FINALIZADA' THEN CURRENT_TIMESTAMP ELSE finalizada_en END,
          activa = CASE WHEN $1::varchar = 'FINALIZADA' THEN 0 ELSE activa END
        WHERE id = $2 RETURNING *`, [siguiente, slug[1]]);

      // AUDITORÍA INMUTABLE: CAMBIO DE ESTADO OPERATIVO DE CEREMONIA
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'CAMBIAR_ESTADO_CEREMONIA',
        entidad: 'ceremonias',
        entidadId: slug[1],
        detalles: { nuevoEstado: siguiente, ceremonia: result.rows[0]?.nombre },
        req,
      });

      return NextResponse.json({ ok: true, ceremonia: result.rows[0] }, { headers });
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'ceremonias' && slug[2] === 'autorizados' && slug[3] && slug[1],
    manejar: async ({ req, slug, headers, body }) => {
      const ceremoniaId = slug[1];
      const userId = slug[3];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { autorizado } = body;
      if (autorizado) {
        await consultar(
          `INSERT INTO ceremonias_usuarios_autorizados (ceremonia_id, usuario_id)
           VALUES ($1, $2)
           ON CONFLICT (ceremonia_id, usuario_id) DO NOTHING`,
          [ceremoniaId, userId]
        );
      } else {
        await consultar(
          'DELETE FROM ceremonias_usuarios_autorizados WHERE ceremonia_id = $1 AND usuario_id = $2',
          [ceremoniaId, userId]
        );
      }
      return NextResponse.json({ ok: true }, { headers });
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'ceremonias' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers, body }) => {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { nombre, fecha, lugar, max_invitados, max_entregadores, fecha_limite_confirmacion, fecha_limite_respuesta, fecha_limite_grupo, fecha_cierre_butacas } = body;
      const limite = fecha_limite_confirmacion !== undefined ? fecha_limite_confirmacion : fecha_limite_respuesta;
      const result = await consultar(
        `UPDATE ceremonias SET nombre = COALESCE($1, nombre), fecha = COALESCE($2, fecha), lugar = COALESCE($3, lugar),
          max_invitados = COALESCE($4, max_invitados), max_entregadores = COALESCE($5, max_entregadores),
          fecha_limite_confirmacion = $6, fecha_limite_respuesta = $6, fecha_limite_grupo = $7, fecha_cierre_butacas = $8
         WHERE id = $9 RETURNING *`,
        [nombre || null, fecha || null, lugar || null, max_invitados || null, max_entregadores || null,
          limite || null, fecha_limite_grupo || null, fecha_cierre_butacas || null, id]
      );

      if (result.rowCount === 0) {
        return NextResponse.json({ error: 'Ceremonia no encontrada' }, { status: 404, headers });
      }

      // AUDITORÍA INMUTABLE: EDICIÓN DE PARÁMETROS DE CEREMONIA
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'EDITAR_CEREMONIA',
        entidad: 'ceremonias',
        entidadId: id,
        detalles: {
          nombre: result.rows[0]?.nombre,
          fecha: result.rows[0]?.fecha,
          lugar: result.rows[0]?.lugar,
          maxInvitados: result.rows[0]?.max_invitados,
        },
        req,
      });

      return NextResponse.json({ ok: true, mensaje: 'Ceremonia actualizada correctamente', ceremonia: result.rows[0] }, { headers });
    },
  },
  // CEREMONIAS
  {
    metodo: 'DELETE',
    coincide: ({ slug }) => slug[0] === 'ceremonias' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const ceremoniaPrevia = (await consultar('SELECT id, nombre, fecha, lugar, activa FROM ceremonias WHERE id = $1', [id])).rows[0];

      const result = await consultar('DELETE FROM ceremonias WHERE id = $1', [id]);
      if (result.rowCount === 0) {
        return NextResponse.json({ error: 'Ceremonia no encontrada' }, { status: 404, headers });
      }

      invalidarCache('ceremonias');
      invalidarCache('ceremonias:activa');
      invalidarCache('setup:status');

      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'ELIMINAR_CEREMONIA',
        entidad: 'ceremonias',
        entidadId: id,
        detalles: ceremoniaPrevia || { id },
        req
      });

      return NextResponse.json({ ok: true, mensaje: 'Ceremonia eliminada con éxito' }, { headers });
    },
  },
];
