// Rutas de la API: Profesores, carreras, materias y estudiantes habilitados.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar, pool } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_LECTURA } from '@/servidor/autenticacion/verificar-sesion';
import { obtenerCache, guardarCache, invalidarCache } from '@/servidor/base-datos/cache-memoria';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasAcademico: Ruta[] = [
  // PROFESORES
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'profesores',
    manejar: async ({ headers }) => {
      const cached = obtenerCache('profesores:activos');
      if (cached) return NextResponse.json(cached, { headers });

      const result = await consultar(`
        SELECT p.*,
               COALESCE(
                 JSON_AGG(
                   JSON_BUILD_OBJECT(
                     'id', m.id,
                     'nombre', m.nombre,
                     'anio_cursada', m.anio_cursada,
                     'carrera', c.nombre,
                     'carrera_sigla', c.sigla
                   ) ORDER BY m.anio_cursada, m.nombre
                 ) FILTER (WHERE m.id IS NOT NULL),
                 '[]'::json
               ) AS materias_asignadas,
               COUNT(m.id)::int AS total_materias_asignadas
        FROM profesores p
        LEFT JOIN materias m ON m.profesor_titular_id = p.id AND m.activa = 1
        LEFT JOIN carreras c ON c.id = m.carrera_id
        WHERE p.activo = 1
        GROUP BY p.id
        ORDER BY p.nombre
      `);
      guardarCache('profesores:activos', result.rows, 60);
      return NextResponse.json(result.rows, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'profesores' && Boolean(slug[1]) && !slug[2],
    manejar: async ({ slug, headers }) => {
      const id = slug[1];
      const result = await consultar(`
        SELECT p.*,
               COALESCE(
                 JSON_AGG(
                   JSON_BUILD_OBJECT(
                     'id', m.id,
                     'nombre', m.nombre,
                     'anio_cursada', m.anio_cursada,
                     'carrera', c.nombre,
                     'carrera_sigla', c.sigla
                   ) ORDER BY m.anio_cursada, m.nombre
                 ) FILTER (WHERE m.id IS NOT NULL),
                 '[]'::json
               ) AS materias_asignadas,
               COUNT(m.id)::int AS total_materias_asignadas
        FROM profesores p
        LEFT JOIN materias m ON m.profesor_titular_id = p.id AND m.activa = 1
        LEFT JOIN carreras c ON c.id = m.carrera_id
        WHERE p.id = $1 AND p.activo = 1
        GROUP BY p.id
      `, [id]);

      if (result.rowCount === 0) {
        return NextResponse.json({ error: 'Profesor no encontrado' }, { status: 404, headers });
      }
      return NextResponse.json(result.rows[0], { headers });
    },
  },
  // CARRERAS Y MATERIAS (GESTIÓN ACADÉMICA)
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'carreras',
    manejar: async ({ headers }) => {
      const result = await consultar(`
        SELECT c.*,
          COUNT(DISTINCT m.id)::int AS total_materias,
          COUNT(DISTINCT e.id)::int AS total_graduados
        FROM carreras c
        LEFT JOIN materias m ON m.carrera_id = c.id
        LEFT JOIN egresados e ON UPPER(TRIM(COALESCE(e.carrera, ''))) = UPPER(TRIM(c.nombre))
        GROUP BY c.id
        ORDER BY c.activa DESC, c.nombre ASC
      `);
      return NextResponse.json(result.rows, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'materias',
    manejar: async ({ req, headers }) => {
      const carreraId = req.nextUrl?.searchParams?.get('carrera_id');
      let sql = `
        SELECT m.*, c.nombre AS carrera_nombre, p.nombre AS profesor_nombre
        FROM materias m
        INNER JOIN carreras c ON c.id = m.carrera_id
        LEFT JOIN profesores p ON p.id = m.profesor_titular_id
      `;
      const params: any[] = [];
      if (carreraId) {
        sql += ` WHERE m.carrera_id = $1 `;
        params.push(carreraId);
      }
      sql += ` ORDER BY m.anio_cursada ASC, m.nombre ASC`;
      const result = await consultar(sql, params);
      return NextResponse.json(result.rows, { headers });
    },
  },
  // PADRON DE ESTUDIANTES HABILITADOS (ACADEMICO OFICIAL)
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'estudiantes-habilitados',
    manejar: async ({ req, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_LECTURA);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const carreraIds = req.nextUrl?.searchParams?.get('carreras');
      const busqueda = req.nextUrl?.searchParams?.get('q')?.trim() || '';

      if (req.nextUrl?.searchParams?.get('limpiar') === 'true') {
        await consultar('TRUNCATE TABLE estudiantes_habilitados');
        return NextResponse.json({ ok: true, mensaje: 'Padrón de estudiantes limpiado correctamente' }, { headers });
      }

      let sql = 'SELECT id, dni, legajo, nombre, correo, telefono, carrera_id, carrera_nombre, promedio, estado_academico, materias_aprobadas, total_materias, cohorte, creado_en FROM estudiantes_habilitados WHERE 1=1';
      const params: any[] = [];

      if (carreraIds) {
        const lista = carreraIds.split(',').map((s: string) => s.trim().toUpperCase()).filter(Boolean);
        if (lista.length > 0) {
          params.push(lista);
          sql += ' AND UPPER(carrera_id) = ANY($' + params.length + ') ';
        }
      }

      if (busqueda) {
        params.push('%' + busqueda + '%');
        sql += ' AND (nombre ILIKE $' + params.length + ' OR dni ILIKE $' + params.length + ' OR legajo ILIKE $' + params.length + ') ';
      }

      sql += ' ORDER BY carrera_id ASC, nombre ASC ';
      const result = await consultar(sql, params);
      return NextResponse.json(result.rows, { headers });
    },
  },
  // PROFESORES
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'profesores/importar' || path === 'profesores/bulk',
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const lista = Array.isArray(body?.profesores)
        ? body.profesores
        : (Array.isArray(body?.docentes) ? body.docentes : (Array.isArray(body) ? body : []));

      if (lista.length === 0) {
        return NextResponse.json({ error: 'Se requiere una lista de profesores para importar' }, { status: 400, headers });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        let agregados = 0;
        let actualizados = 0;

        for (const item of lista) {
          const nombre = String(item.nombre || item['Nombre Completo'] || item.Nombre || '').trim();
          if (!nombre) continue;
          const dni = item.dni || item.DNI ? String(item.dni || item.DNI).trim() : null;
          let materia = item.materia || item.Materia || '';
          if (item.carrera || item.Carrera) {
            const carr = String(item.carrera || item.Carrera).trim();
            if (!materia.includes(' | ') && carr) {
              materia = `${carr} | ${materia}`;
            }
          }
          materia = String(materia).trim() || null;

          if (dni) {
            const existente = await client.query(
              'SELECT id FROM profesores WHERE dni = $1 LIMIT 1',
              [dni]
            );
            if (existente.rowCount && existente.rowCount > 0) {
              await client.query(
                'UPDATE profesores SET nombre = $1, materia = COALESCE($2, materia), activo = 1 WHERE id = $3',
                [nombre, materia, existente.rows[0].id]
              );
              actualizados++;
              continue;
            }
          }

          await client.query(
            'INSERT INTO profesores (nombre, dni, materia, activo) VALUES ($1, $2, $3, 1)',
            [nombre, dni, materia]
          );
          agregados++;
        }

        await client.query('COMMIT');
        invalidarCache('profesores:*');

        const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
        await registrarAuditoria({
          usuarioId: auth.datos?.id,
          usuarioCorreo: auth.datos?.email || auth.datos?.correo,
          rol: auth.datos?.rol,
          accion: 'IMPORTAR_PROFESORES',
          entidad: 'profesores',
          entidadId: 'lote_masivo',
          detalles: { agregados, actualizados, total: agregados + actualizados },
          req
        });

        return NextResponse.json({
          ok: true,
          mensaje: `Importación completada: ${agregados} nuevos, ${actualizados} actualizados.`,
          agregados,
          actualizados,
          total: agregados + actualizados
        }, { status: 201, headers });
      } catch (err: any) {
        await client.query('ROLLBACK');
        console.error('Error en importación masiva de profesores:', err);
        return NextResponse.json({ error: err.message || 'Error al importar profesores' }, { status: 500, headers });
      } finally {
        client.release();
      }
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'profesores',
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { nombre, dni, materia, materias_ids } = body;
      if (!nombre) {
        return NextResponse.json({ error: 'El nombre del profesor es obligatorio' }, { status: 400, headers });
      }

      const result = await consultar(
        'INSERT INTO profesores (nombre, dni, materia) VALUES ($1, $2, $3) RETURNING *',
        [nombre.trim(), dni ? dni.trim() : null, materia ? materia.trim() : null]
      );
      const nuevoProf = result.rows[0];

      if (Array.isArray(materias_ids) && materias_ids.length > 0) {
        await consultar(
          'UPDATE materias SET profesor_titular_id = $1 WHERE id = ANY($2::text[])',
          [nuevoProf.id, materias_ids]
        );
      }

      invalidarCache('profesores:*');

      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'CREAR_PROFESOR',
        entidad: 'profesores',
        entidadId: String(nuevoProf.id),
        detalles: {
          nombre: nuevoProf.nombre,
          dni: nuevoProf.dni,
          materia: nuevoProf.materia,
          materias_ids: Array.isArray(materias_ids) ? materias_ids : []
        },
        req
      });

      return NextResponse.json(nuevoProf, { status: 201, headers });
    },
  },
  // CARRERAS Y MATERIAS (POST / CREACIÓN)
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'carreras',
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { nombre, sigla, duracion_anios } = body;
      if (!nombre || !String(nombre).trim()) {
        return NextResponse.json({ error: 'El nombre de la carrera es obligatorio' }, { status: 400, headers });
      }

      const duracion = parseInt(duracion_anios, 10) || 3;
      const result = await consultar(
        `INSERT INTO carreras (nombre, sigla, duracion_anios, activa)
         VALUES ($1, $2, $3, 1)
         ON CONFLICT (nombre) DO UPDATE SET sigla = EXCLUDED.sigla, duracion_anios = EXCLUDED.duracion_anios, activa = 1
         RETURNING *`,
        [nombre.trim(), sigla ? String(sigla).trim().toUpperCase() : null, duracion]
      );
      return NextResponse.json(result.rows[0], { status: 201, headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'materias',
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { carrera_id, nombre, anio_cursada, profesor_titular_id } = body;
      if (!carrera_id || !nombre || !String(nombre).trim()) {
        return NextResponse.json({ error: 'Carrera y nombre de la materia son obligatorios' }, { status: 400, headers });
      }

      const anio = parseInt(anio_cursada, 10) || 1;
      const result = await consultar(
        `INSERT INTO materias (carrera_id, nombre, anio_cursada, profesor_titular_id, activa)
         VALUES ($1, $2, $3, $4, 1)
         ON CONFLICT (carrera_id, nombre) DO UPDATE SET anio_cursada = EXCLUDED.anio_cursada, profesor_titular_id = EXCLUDED.profesor_titular_id, activa = 1
         RETURNING *`,
        [carrera_id, nombre.trim(), anio, profesor_titular_id || null]
      );
      return NextResponse.json(result.rows[0], { status: 201, headers });
    },
  },
  // PROFESORES
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'profesores' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers, body }) => {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { nombre, dni, materia, materias_ids } = body;
      if (!nombre) {
        return NextResponse.json({ error: 'El nombre del profesor es obligatorio' }, { status: 400, headers });
      }

      const result = await consultar(
        'UPDATE profesores SET nombre = $1, dni = $2, materia = $3 WHERE id = $4 RETURNING *',
        [nombre.trim(), dni ? dni.trim() : null, materia ? materia.trim() : null, id]
      );

      if (result.rowCount === 0) {
        return NextResponse.json({ error: 'Profesor no encontrado' }, { status: 404, headers });
      }

      if (Array.isArray(materias_ids)) {
        // Desvincular las que ya no tenga y vincular las nuevas
        await consultar('UPDATE materias SET profesor_titular_id = NULL WHERE profesor_titular_id = $1', [id]);
        if (materias_ids.length > 0) {
          await consultar(
            'UPDATE materias SET profesor_titular_id = $1 WHERE id = ANY($2::text[])',
            [id, materias_ids]
          );
        }
      }

      invalidarCache('profesores:*');

      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'EDITAR_PROFESOR',
        entidad: 'profesores',
        entidadId: String(id),
        detalles: {
          nombre: result.rows[0]?.nombre,
          dni: result.rows[0]?.dni,
          materia: result.rows[0]?.materia,
          materias_ids: Array.isArray(materias_ids) ? materias_ids : []
        },
        req
      });

      return NextResponse.json(result.rows[0], { headers });
    },
  },
  // PROFESORES
  {
    metodo: 'DELETE',
    coincide: ({ slug }) => slug[0] === 'profesores' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(
        'UPDATE profesores SET activo = 0 WHERE id = $1 RETURNING *',
        [id]
      );

      if (result.rowCount === 0) {
        return NextResponse.json({ error: 'Profesor no encontrado' }, { status: 404, headers });
      }

      invalidarCache('profesores:*');

      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'DESACTIVAR_PROFESOR',
        entidad: 'profesores',
        entidadId: String(id),
        detalles: { nombre: result.rows[0]?.nombre, dni: result.rows[0]?.dni, materia: result.rows[0]?.materia },
        req
      });

      return NextResponse.json({ ok: true, mensaje: 'Profesor desactivado correctamente' }, { headers });
    },
  },
];
