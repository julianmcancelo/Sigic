// Rutas de la API: Entregadores de diploma (padrinos y profesores).
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_LECTURA } from '@/servidor/autenticacion/verificar-sesion';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { esAutorizadoPersonalOEgresado } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasEntregadores: Ruta[] = [
  // ENTREGADORES
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'entregadores' && slug[1] === 'graduado' && slug[2],
    manejar: async ({ req, slug, headers }) => {
      const graduadoId = slug[2];
      const esAutorizado = await esAutorizadoPersonalOEgresado(req, graduadoId, ROLES_LECTURA);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(
        'SELECT * FROM entregadores WHERE egresado_id = $1 ORDER BY orden',
        [graduadoId]
      );
      return NextResponse.json(result.rows, { headers });
    },
  },
  // ENTREGADORES
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'entregadores',
    manejar: async ({ req, headers, body }) => {
      const egresado_id = body.egresado_id;
      const esAutorizado = await esAutorizadoPersonalOEgresado(req, egresado_id);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { tipo, profesor_id, invitado_id, nombre, orden } = body;
      if (!egresado_id || !tipo || !nombre) {
        return NextResponse.json({ error: 'egresado_id, tipo y nombre son obligatorios' }, { status: 400, headers });
      }
      if (!['PROFESOR', 'FAMILIAR'].includes(tipo)) {
        return NextResponse.json({ error: 'El tipo debe ser PROFESOR o FAMILIAR' }, { status: 400, headers });
      }

      const limiteRes = await consultar(
        `SELECT c.max_entregadores 
         FROM ceremonias c 
         JOIN egresados e ON e.ceremonia_id = c.id 
         WHERE e.id = $1`,
        [egresado_id]
      );

      if (limiteRes.rowCount === 0) {
        return NextResponse.json({ error: 'No se encontró la ceremonia del graduado' }, { status: 404, headers });
      }

      const maxEntregadores = limiteRes.rows[0].max_entregadores || 3;
      const entregadoresRes = await consultar('SELECT id, orden, profesor_id, invitado_id FROM entregadores WHERE egresado_id = $1 ORDER BY orden ASC', [egresado_id]);
      const entregadoresExistentes = entregadoresRes.rows;

      if (entregadoresExistentes.length >= maxEntregadores) {
        return NextResponse.json({ error: `El graduado ya tiene el máximo de entregadores permitidos (${maxEntregadores})` }, { status: 400, headers });
      }

      const esUUID = (v: any) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
      const profId = esUUID(profesor_id) ? profesor_id : null;
      const invId = esUUID(invitado_id) ? invitado_id : null;

      if (profId && entregadoresExistentes.some((e: any) => e.profesor_id === profId)) {
        return NextResponse.json({ error: 'Este profesor ya fue seleccionado como padrino' }, { status: 400, headers });
      }
      if (invId && entregadoresExistentes.some((e: any) => e.invitado_id === invId)) {
        return NextResponse.json({ error: 'Este acompañante ya fue seleccionado como padrino' }, { status: 400, headers });
      }

      const ordenesOcupados = new Set(entregadoresExistentes.map((e: any) => Number(e.orden)));
      let ordenFinal: number | null = orden ? Number(orden) : null;
      if (!ordenFinal || ordenesOcupados.has(ordenFinal)) {
        for (let i = 1; i <= maxEntregadores + 5; i++) {
          if (!ordenesOcupados.has(i)) {
            ordenFinal = i;
            break;
          }
        }
      }
      if (!ordenFinal) ordenFinal = (Math.max(0, ...Array.from(ordenesOcupados)) + 1);

      try {
        // Eliminar cualquier colisión previa en ese slot de orden si existiese
        await consultar('DELETE FROM entregadores WHERE egresado_id = $1 AND orden = $2', [egresado_id, ordenFinal]);

        const result = await consultar(
          `INSERT INTO entregadores (egresado_id, tipo, profesor_id, invitado_id, nombre, orden) 
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
          [egresado_id, tipo, profId, invId, nombre.trim(), ordenFinal]
        );

        const auth = await obtenerUsuarioAutenticado(req);
        const esAdmin = auth.valido && auth.datos?.tipo === 'personal';
        const usuarioId = auth.datos?.id || egresado_id;
        const usuarioCorreo = auth.datos?.email || auth.datos?.correo;
        const rol = esAdmin ? (auth.datos?.rol || 'ADMINISTRATIVO') : 'EGRESADO';

        await registrarAuditoria({
          usuarioId,
          usuarioCorreo,
          rol,
          accion: 'ASIGNAR_ENTREGADOR',
          entidad: 'entregadores',
          entidadId: String(result.rows[0].id),
          detalles: {
            egresadoId: egresado_id,
            tipo,
            profesorId: profId,
            invitadoId: invId,
            nombre: nombre.trim(),
            orden: ordenFinal
          },
          req
        });

        return NextResponse.json(result.rows[0], { status: 201, headers });
      } catch (error: any) {
        console.error('Error insertando entregador:', error);
        return NextResponse.json({ error: error.message || 'Error al guardar entregador/padrino' }, { status: 500, headers });
      }
    },
  },
  // ENTREGADORES
  {
    metodo: 'DELETE',
    coincide: ({ slug }) => slug[0] === 'entregadores' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      
      const checkRes = await consultar('SELECT egresado_id FROM entregadores WHERE id = $1', [id]);
      const egresadoId = checkRes.rows[0]?.egresado_id;
      if (!egresadoId) return NextResponse.json({ error: 'Entregador no encontrado' }, { status: 404, headers });

      const esAutorizado = await esAutorizadoPersonalOEgresado(req, egresadoId, ROLES_GESTION);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar('DELETE FROM entregadores WHERE id = $1 RETURNING *', [id]);

      const auth = await obtenerUsuarioAutenticado(req);
      const esAdmin = auth.valido && auth.datos?.tipo === 'personal';
      const usuarioId = auth.datos?.id || egresadoId;
      const usuarioCorreo = auth.datos?.email || auth.datos?.correo;
      const rol = esAdmin ? (auth.datos?.rol || 'ADMINISTRATIVO') : 'EGRESADO';

      await registrarAuditoria({
        usuarioId,
        usuarioCorreo,
        rol,
        accion: 'REMOVER_ENTREGADOR',
        entidad: 'entregadores',
        entidadId: String(id),
        detalles: {
          egresadoId,
          entregador: result.rows[0] || { id }
        },
        req
      });

      return NextResponse.json({ ok: true, mensaje: 'Entregador removido correctamente' }, { headers });
    },
  },
];
