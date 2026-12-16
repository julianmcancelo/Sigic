// Rutas de la API: Invitados (acompañantes): búsqueda, alta, edición y presentismo.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar, pool } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_OPERACION, ROLES_LECTURA } from '@/servidor/autenticacion/verificar-sesion';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { esAutorizadoPersonalOEgresado, esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';
import {
  responderBusquedaCredencial,
  validarAcreditacionEnCeremonia,
  auditarIngresoInvitado,
} from '@/servidor/api/acceso-ceremonia';

export const rutasInvitados: Ruta[] = [
  // INVITADOS
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'invitados',
    manejar: async ({ req, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_LECTURA);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const ceremoniaId = req.nextUrl.searchParams.get('ceremoniaId');
      const condicionCeremonia = ceremoniaId ? 'c.id = $1' : 'c.activa = 1';

      const queryStr = `
        SELECT i.*, e.nombre as "egresadoNombre", e.legajo as "egresadoLegajo",
               EXISTS (
                 SELECT 1 FROM entregadores ent 
                 WHERE ent.egresado_id = i.egresado_id 
                   AND (ent.invitado_id = i.id OR (ent.tipo = 'FAMILIAR' AND LOWER(TRIM(ent.nombre)) = LOWER(TRIM(i.nombre))))
               ) as "es_padrino",
               (
                 SELECT ent.orden FROM entregadores ent 
                 WHERE ent.egresado_id = i.egresado_id 
                   AND (ent.invitado_id = i.id OR (ent.tipo = 'FAMILIAR' AND LOWER(TRIM(ent.nombre)) = LOWER(TRIM(i.nombre))))
                 ORDER BY ent.orden ASC
                 LIMIT 1
               ) as "orden_padrino"
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE ${condicionCeremonia}
        ORDER BY i.creado_en DESC
      `;
      const result = await consultar(queryStr, ceremoniaId ? [ceremoniaId] : []);
      return NextResponse.json(result.rows, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'invitados' && slug[1] === 'buscar' && slug[2],
    manejar: async ({ req, slug, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      // Sólo responde si la credencial es de la ceremonia activa (ver BITACORA.md, entrada 53).
      const codigoRaw = slug.slice(2).join('/');
      let codigoDecodificado = codigoRaw;
      try {
        codigoDecodificado = decodeURIComponent(codigoRaw);
      } catch {
        codigoDecodificado = codigoRaw;
      }
      return responderBusquedaCredencial(req, codigoDecodificado, headers);
    },
  },
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'invitados' && slug[1] === 'egresado' && slug[2],
    manejar: async ({ req, slug, headers }) => {
      const egresadoId = slug[2];
      const esAutorizado = await esAutorizadoPersonalOEgresado(req, egresadoId, ROLES_LECTURA);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(`
        SELECT i.*,
               EXISTS (
                 SELECT 1 FROM entregadores ent 
                 WHERE ent.egresado_id = i.egresado_id 
                   AND (ent.invitado_id = i.id OR (ent.tipo = 'FAMILIAR' AND LOWER(TRIM(ent.nombre)) = LOWER(TRIM(i.nombre))))
               ) as "es_padrino",
               (
                 SELECT ent.orden FROM entregadores ent 
                 WHERE ent.egresado_id = i.egresado_id 
                   AND (ent.invitado_id = i.id OR (ent.tipo = 'FAMILIAR' AND LOWER(TRIM(ent.nombre)) = LOWER(TRIM(i.nombre))))
                 ORDER BY ent.orden ASC
                 LIMIT 1
               ) as "orden_padrino"
        FROM invitados i
        WHERE i.egresado_id = $1
        ORDER BY i.nombre ASC
      `, [egresadoId]);
      return NextResponse.json(result.rows, { headers });
    },
  },
  // INVITADOS
  {
    metodo: 'POST',
    coincide: ({ slug, path }) => path === 'invitados/buscar' || (slug[0] === 'invitados' && slug[1] === 'buscar'),
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const codigoRaw = String(body.codigo || '').trim();
      if (!codigoRaw) {
        return NextResponse.json({ error: 'Código de acreditación requerido' }, { status: 400, headers });
      }
      // Sólo responde si la credencial es de la ceremonia activa (ver BITACORA.md, entrada 53).
      return responderBusquedaCredencial(req, codigoRaw, headers);
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'invitados',
    manejar: async ({ req, headers, body }) => {
      const { token, egresadoId, invitados: nuevos } = body;

      if ((!token && !egresadoId) || !Array.isArray(nuevos) || nuevos.length === 0) {
        return NextResponse.json({ error: 'Datos obligatorios faltantes' }, { status: 400, headers });
      }

      // Check permissions
      if (!token) {
        const esAutorizado = await esAutorizadoPersonalOEgresado(req, egresadoId, ROLES_GESTION);
        if (!esAutorizado) return NextResponse.json({ error: 'Sesión requerida para registrar invitados.' }, { status: 401, headers });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const egrRes = token 
          ? await client.query('SELECT * FROM egresados WHERE UPPER(token) = UPPER($1)', [token])
          : await client.query('SELECT * FROM egresados WHERE id = $1', [egresadoId]);
        
        const egresado = egrRes.rows[0];
        if (!egresado) {
          throw new Error('Autorización fallida: No se encontró egresado');
        }

        const actualesRes = await client.query('SELECT COUNT(*) as total FROM invitados WHERE egresado_id = $1', [egresado.id]);
        const totalActual = parseInt(actualesRes.rows[0].total || '0');

        const configCeremonia = egresado.ceremonia_id 
          ? await client.query('SELECT max_invitados FROM ceremonias WHERE id = $1', [egresado.ceremonia_id])
          : { rows: [] };
        
        let maxInvitados = configCeremonia.rows[0]?.max_invitados ? parseInt(configCeremonia.rows[0].max_invitados) : null;
        if (!maxInvitados) {
          const configResult = await client.query("SELECT valor FROM configuracion_sistema WHERE clave IN ('max_invitados', 'max_invitados_por_egresado') ORDER BY clave LIMIT 1");
          maxInvitados = configResult.rows.length > 0 ? parseInt(configResult.rows[0].valor) : 4;
        }

        if (totalActual + nuevos.length > maxInvitados) {
          throw new Error(`Cupos insuficientes. Ya tienes ${totalActual} registrados y quieres añadir ${nuevos.length}. El máximo es ${maxInvitados}.`);
        }

        for (const inv of nuevos) {
          const dniLimpio = String(inv.dni || '').replace(/\D/g, '');
          if (dniLimpio) {
            const existRes = await client.query(
              `SELECT i.id, i.nombre, e.nombre AS titular
               FROM invitados i
               JOIN egresados e ON e.id = i.egresado_id
               WHERE e.ceremonia_id = $1
                 AND e.id != $2
                 AND REGEXP_REPLACE(COALESCE(i.dni, ''), '[^0-9]', '', 'g') = $3`,
              [egresado.ceremonia_id, egresado.id, dniLimpio]
            );
            if (existRes.rows.length > 0) {
              const prev = existRes.rows[0];
              throw new Error(`El DNI ${inv.dni} ya está registrado como acompañante (${prev.nombre}) de ${prev.titular} en esta ceremonia.`);
            }
          }
        }

        const registrosFinales = [];
        for (const inv of nuevos) {
          const dniLimpio = inv.dni.replace(/\s/g, '');
          const insRes = await client.query(
            `INSERT INTO invitados (egresado_id, nombre, dni, telefono, correo, relacion, discapacidad)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [egresado.id, inv.nombre.trim(), dniLimpio, String(inv.telefono || '').trim() || null, (inv.correo || '').trim() || null, inv.relacion, inv.discapacidad ? 1 : 0]
          );
          registrosFinales.push(insRes.rows[0]);
        }

        if (egresado.estado_asignacion_butacas === 'CONFIRMADA') {
          await client.query(
            "UPDATE egresados SET estado_asignacion_butacas = 'PENDIENTE_REVISION' WHERE id = $1",
            [egresado.id]
          );
        }

        await client.query('COMMIT');

        // AUDITORÍA INMUTABLE: REGISTRO DE INVITADOS / ACOMPAÑANTES
        await registrarAuditoria({
          usuarioId: egresado.id,
          usuarioCorreo: egresado.correo,
          rol: 'EGRESADO',
          accion: 'REGISTRAR_INVITADOS',
          entidad: 'invitados',
          entidadId: egresado.id,
          detalles: {
            egresado: egresado.nombre,
            cantidad: registrosFinales.length,
            invitados: registrosFinales.map((i: any) => ({ nombre: i.nombre, dni: i.dni, relacion: i.relacion })),
          },
          req,
        });

        return NextResponse.json(registrosFinales, { status: 201, headers });
      } catch (error: any) {
        await client.query('ROLLBACK');
        console.error("Error en POST invitados:", error);
        return NextResponse.json({ error: error.message }, { status: error.message.includes('Autorización') ? 403 : 400, headers });
      } finally {
        client.release();
      }
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'invitados' && slug[2] === 'presente' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });
      const rechazo = await validarAcreditacionEnCeremonia(req, headers, { invitadoIds: [String(id)] });
      if (rechazo) return rechazo;

      const result = await consultar(
        "UPDATE invitados SET presente = TRUE, fecha_presente = CURRENT_TIMESTAMP WHERE id = $1 AND presente = FALSE RETURNING *",
        [id]
      );
      if (result.rowCount === 0) {
        const existente = await consultar('SELECT presente, fecha_presente FROM invitados WHERE id = $1', [id]);
        if (existente.rows[0]?.presente === true) {
          return NextResponse.json({
            ok: true,
            yaAcreditado: true,
            mensaje: 'El invitado ya estaba acreditado.',
            fecha_presente: existente.rows[0].fecha_presente,
          }, { headers });
        }
        return NextResponse.json({ error: 'Invitado no encontrado' }, { status: 404, headers });
      }
      await auditarIngresoInvitado(req, result.rows[0]);
      return NextResponse.json({ ok: true, yaAcreditado: false, mensaje: 'Ingreso confirmado', invitado: result.rows[0] }, { headers });
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ path }) => path === 'invitados/presente-masivo',
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { ids } = body;
      if (!Array.isArray(ids) || ids.length === 0) return NextResponse.json({ error: 'IDs requeridos' }, { status: 400, headers });
      const rechazo = await validarAcreditacionEnCeremonia(req, headers, { invitadoIds: ids.map(String) });
      if (rechazo) return rechazo;

      const placeholders = ids.map((_, index) => `$${index + 1}`).join(',');
      const result = await consultar(
        `UPDATE invitados SET presente = TRUE, fecha_presente = CURRENT_TIMESTAMP WHERE id IN (${placeholders}) AND presente = FALSE`,
        ids
      );

      const auth = await obtenerUsuarioAutenticado(req, ROLES_OPERACION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'ACREDITACION_PRESENTE_MASIVO_INVITADOS',
        entidad: 'invitados',
        entidadId: 'lote_masivo',
        detalles: {
          totalIds: ids.length,
          acreditados: result.rowCount,
          omitidos: ids.length - (result.rowCount || 0),
          ids
        },
        req
      });

      return NextResponse.json({
        ok: true,
        cantidad_ingresos: result.rowCount,
        cantidad_omitidos: ids.length - (result.rowCount || 0),
        mensaje: result.rowCount === 1
          ? 'Se acreditó 1 invitado.'
          : `Se acreditaron ${result.rowCount || 0} invitados.`,
      }, { headers });
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'invitados' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers, body }) => {
      const id = slug[1];
      
      // lookup egresado owner for invitados
      const checkRes = await consultar('SELECT egresado_id FROM invitados WHERE id = $1', [id]);
      const egresadoId = checkRes.rows[0]?.egresado_id;
      if (!egresadoId) return NextResponse.json({ error: 'Invitado no encontrado' }, { status: 404, headers });

      const esAutorizado = await esAutorizadoPersonalOEgresado(req, egresadoId, ROLES_GESTION);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { nombre, dni, telefono, correo, relacion, discapacidad } = body;
      const result = await consultar(
        `UPDATE invitados 
         SET nombre = $1, dni = $2, telefono = $3, correo = $4, relacion = $5, discapacidad = $6
         WHERE id = $7 RETURNING *`,
        [nombre, dni, String(telefono || '').trim() || null, String(correo || '').trim() || null, relacion, discapacidad ? 1 : 0, id]
      );
      if (nombre) {
        await consultar('UPDATE entregadores SET nombre = $1 WHERE invitado_id = $2', [nombre, id]);
      }
      return NextResponse.json(result.rows[0], { headers });
    },
  },
  // INVITADOS
  {
    metodo: 'DELETE',
    coincide: ({ slug }) => slug[0] === 'invitados' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      
      const checkRes = await consultar('SELECT egresado_id, asiento_id, asiento_solicitado_id FROM invitados WHERE id = $1', [id]);
      const invitado = checkRes.rows[0];
      if (!invitado) return NextResponse.json({ error: 'Invitado no encontrado' }, { status: 404, headers });
      const egresadoId = invitado.egresado_id;

      const esAutorizado = await esAutorizadoPersonalOEgresado(req, egresadoId, ROLES_GESTION);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      await consultar('DELETE FROM entregadores WHERE invitado_id = $1', [id]);
      await consultar('DELETE FROM invitados WHERE id = $1', [id]);

      // Si el grupo estaba CONFIRMADA o si el invitado eliminado tenía asiento asignado, pasar a PENDIENTE_REVISION
      const egresadoRes = await consultar('SELECT estado_asignacion_butacas FROM egresados WHERE id = $1', [egresadoId]);
      if (egresadoRes.rows[0]?.estado_asignacion_butacas === 'CONFIRMADA' || invitado.asiento_id || invitado.asiento_solicitado_id) {
        await consultar("UPDATE egresados SET estado_asignacion_butacas = 'PENDIENTE_REVISION' WHERE id = $1", [egresadoId]);
      }

      const auth = await obtenerUsuarioAutenticado(req);
      const esAdmin = auth.valido && auth.datos?.tipo === 'personal';
      const usuarioId = auth.datos?.id || egresadoId;
      const usuarioCorreo = auth.datos?.email || auth.datos?.correo;
      const rol = esAdmin ? (auth.datos?.rol || 'ADMINISTRATIVO') : 'EGRESADO';

      await registrarAuditoria({
        usuarioId,
        usuarioCorreo,
        rol,
        accion: 'ELIMINAR_INVITADO',
        entidad: 'invitados',
        entidadId: String(id),
        detalles: {
          egresadoId,
          invitado: {
            id,
            asiento_id: invitado.asiento_id,
            asiento_solicitado_id: invitado.asiento_solicitado_id
          }
        },
        req
      });

      return NextResponse.json({ ok: true, mensaje: 'Invitado eliminado' }, { headers });
    },
  },
];
