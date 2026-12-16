// Rutas de la API: Egresados: consulta, historial y datos del padrón.
// Dividido de egresados.ts sin cambiar la lógica (ver BITACORA.md, entrada 43). El orden de las rutas se conserva.
import { NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { firmar } from '@/servidor/autenticacion/tokens';
import { ROLES_LECTURA } from '@/servidor/autenticacion/verificar-sesion';
import { esAutorizadoPersonalOEgresado, esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasEgresadosConsulta: Ruta[] = [
  // EGRESADOS
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'egresados/historial',
    manejar: async ({ req, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_LECTURA);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const termino = String(req.nextUrl.searchParams.get('q') || '').trim();
      if (termino.length < 2) return NextResponse.json([], { headers });

      const dni = termino.replace(/\D/g, '');
      const esDni = dni.length >= 7;
      const condicion = esDni
        ? "REGEXP_REPLACE(COALESCE(e.dni, ''), '[^0-9]', '', 'g') = $1"
        : "(e.nombre ILIKE $1 OR e.legajo ILIKE $1 OR e.correo ILIKE $1)";
      const valor = esDni ? dni : `%${termino}%`;

      const result = await consultar(`
        SELECT e.id, e.nombre, e.dni, e.legajo, e.correo, e.carrera, e.estado,
               e.estado_flujo, e.ceremonia_id, c.nombre AS ceremonia_nombre,
               c.fecha AS ceremonia_fecha, c.lugar AS ceremonia_lugar, c.activa AS ceremonia_activa
        FROM egresados e
        LEFT JOIN ceremonias c ON c.id = e.ceremonia_id
        WHERE ${condicion}
        ORDER BY c.fecha DESC NULLS LAST, e.nombre ASC
        LIMIT 60
      `, [valor]);

      return NextResponse.json(result.rows, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[1] === 'coincidencias-dni' && slug[2],
    manejar: async ({ req, slug, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_LECTURA);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const dniLimpio = String(slug[2]).replace(/\D/g, '');
      if (dniLimpio.length < 7) {
        return NextResponse.json({ error: 'Ingresá un DNI válido' }, { status: 400, headers });
      }

      const coincidencias = await consultar(`
        SELECT e.id, e.nombre, e.dni, e.correo, e.legajo, e.carrera,
               e.anio_inscripcion, e.promedio, e.estado,
               c.id AS ceremonia_id, c.nombre AS ceremonia_nombre,
               c.fecha AS ceremonia_fecha, c.lugar AS ceremonia_lugar,
               c.activa AS ceremonia_activa
        FROM egresados e
        LEFT JOIN ceremonias c ON c.id = e.ceremonia_id
        WHERE REGEXP_REPLACE(COALESCE(e.dni, ''), '[^0-9]', '', 'g') = $1
        ORDER BY c.fecha DESC NULLS LAST, e.id DESC
      `, [dniLimpio]);

      return NextResponse.json({
        existe: coincidencias.rows.length > 0,
        coincidencias: coincidencias.rows
      }, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'egresados',
    manejar: async ({ req, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_LECTURA);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const ceremoniaId = req.nextUrl.searchParams.get('ceremoniaId');
      const esPadronGeneral = Boolean(ceremoniaId === 'todas' || ceremoniaId === 'general' || ceremoniaId === 'global');
      const condicionCeremonia = esPadronGeneral
        ? 'TRUE'
        : (ceremoniaId 
          ? '(e.ceremonia_id = $1)' 
          : '(e.ceremonia_id = (SELECT id FROM ceremonias WHERE activa = 1 ORDER BY fecha DESC, id DESC LIMIT 1))');

      const queryStr = `
        SELECT 
          e.*, 
          c.nombre as "ceremoniaNombre", 
          c.max_entregadores,
          COALESCE(inv.total_invitados, 0)::int AS cantidad_invitados,
          COALESCE(ent.total_entregadores, 0)::int AS cantidad_entregadores
        FROM egresados e
        LEFT JOIN ceremonias c ON e.ceremonia_id = c.id
        LEFT JOIN (
          SELECT egresado_id, COUNT(*)::int AS total_invitados 
          FROM invitados 
          GROUP BY egresado_id
        ) inv ON inv.egresado_id = e.id
        LEFT JOIN (
          SELECT egresado_id, COUNT(*)::int AS total_entregadores 
          FROM entregadores 
          GROUP BY egresado_id
        ) ent ON ent.egresado_id = e.id
        WHERE ${condicionCeremonia}
        ORDER BY e.nombre
      `;
      const result = await consultar(queryStr, (!esPadronGeneral && ceremoniaId) ? [ceremoniaId] : []);
      return NextResponse.json(result.rows, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[1] === 'token' && slug[2],
    manejar: async ({ slug, headers }) => {
      const token = slug[2];
      const result = await consultar(`
        SELECT e.*, c.nombre AS ceremonia_nombre, c.fecha AS ceremonia_fecha, c.lugar AS ceremonia_lugar, c.activa AS ceremonia_activa, c.max_invitados AS ceremonia_max_invitados
        FROM egresados e
        JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE UPPER(e.token) = UPPER($1) AND c.activa = 1
      `, [token]);
      
      const graduado = result.rows[0];
      if (!graduado) {
        return NextResponse.json({ error: 'El código de acceso es incorrecto o no pertenece al hábitat activo' }, { status: 404, headers });
      }
      
      const tokenSesion = firmar({
        tipo: 'egresado',
        id: graduado.id,
        nombre: graduado.nombre
      }, 4 * 60 * 60);

      return NextResponse.json({
        ok: true,
        egresado: graduado,
        token_sesion: tokenSesion
      }, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      const esAutorizado = await esAutorizadoPersonalOEgresado(req, id, ROLES_LECTURA);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(`
        SELECT e.*, c.nombre AS ceremonia_nombre, c.fecha AS ceremonia_fecha, c.lugar AS ceremonia_lugar, c.activa AS ceremonia_activa, c.max_invitados AS ceremonia_max_invitados
        FROM egresados e
        LEFT JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE e.id = $1
      `, [id]);
      if (result.rows.length === 0) {
        return NextResponse.json({ error: 'Graduado no encontrado' }, { status: 404, headers });
      }
      return NextResponse.json(result.rows[0], { headers });
    },
  },
];
