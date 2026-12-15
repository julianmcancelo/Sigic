// Rutas de la API: Egresados: asientos, entregador y respuestas.
// Dividido de egresados.ts sin cambiar la lógica (ver BITACORA.md, entrada 43). El orden de las rutas se conserva.
import { NextResponse } from 'next/server';
import { obtenerOrigenGraduados } from '@/servidor/origen/origen-publico';
import { consultar, pool } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION } from '@/servidor/autenticacion/verificar-sesion';
import { enviarCorreo, generarPlantillaCierreInscripcion } from '@/servidor/correo/correo';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { esAutorizadoPersonalOEgresado, esPersonalValido } from '@/servidor/api/ayudantes';
import { despacharCredencialEgresado } from '@/servidor/api/credenciales';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasEgresadosAsientos: Ruta[] = [
  // EGRESADOS (ASIENTOS / ENTREGADOR / RESPONDER)
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'finalizar-inscripcion' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      const autorizado = await esAutorizadoPersonalOEgresado(req, id, ROLES_GESTION);
      if (!autorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const resultado = await consultar(
        `SELECT e.id, e.nombre, e.correo, e.perfil_finalizado_en, e.aviso_edicion_enviado_en,
                e.formula_juramento, c.nombre AS ceremonia_nombre, c.fecha AS ceremonia_fecha,
                c.lugar AS ceremonia_lugar, c.fecha_limite_confirmacion, c.fecha_limite_grupo
         FROM egresados e
         LEFT JOIN ceremonias c ON c.id = e.ceremonia_id
         WHERE e.id = $1`,
        [id]
      );
      const graduado = resultado.rows[0];
      if (!graduado) return NextResponse.json({ error: 'Graduado no encontrado' }, { status: 404, headers });

      const invitadosRes = await consultar(
        'SELECT nombre, relacion, discapacidad FROM invitados WHERE egresado_id = $1 ORDER BY creado_en ASC',
        [id]
      );
      const entregadoresRes = await consultar(
        `SELECT ent.nombre as entregador_nombre, ent.tipo, ent.orden, p.nombre as profesor_nombre
         FROM entregadores ent
         LEFT JOIN profesores p ON ent.profesor_id = p.id
         WHERE ent.egresado_id = $1
         ORDER BY ent.orden ASC`,
        [id]
      ).catch(() => ({ rows: [] }));

      const padrinosDetalle = entregadoresRes.rows.map((r: any) => ({
        nombre: r.profesor_nombre || r.entregador_nombre || 'Padrino asignado',
        tipo: r.tipo,
        orden: Number(r.orden)
      }));

      let avisoEnviado = false;
      if (graduado.correo) {
        try {
          const hostBase = obtenerOrigenGraduados(req);
          await enviarCorreo(
            graduado.correo,
            `Inscripción confirmada · ${graduado.ceremonia_nombre || 'Ceremonia de Colación'}`,
            generarPlantillaCierreInscripcion(graduado.nombre, hostBase, {
              formulaJuramento: graduado.formula_juramento,
              ceremonia: graduado.ceremonia_nombre,
              fecha: graduado.ceremonia_fecha,
              lugar: graduado.ceremonia_lugar,
              fechaLimite: graduado.fecha_limite_confirmacion || graduado.fecha_limite_grupo,
              acompanantes: invitadosRes.rows,
              padrinos: padrinosDetalle
            })
          );
          avisoEnviado = true;
        } catch (error) {
          // El cierre es más importante que una notificación. Permitimos reintentarla luego.
          console.error('No se pudo enviar el aviso de edición:', error);
        }
      }

      const actualizado = await consultar(
        `UPDATE egresados
         SET estado_flujo = 'COMPLETO',
             perfil_finalizado_en = COALESCE(perfil_finalizado_en, CURRENT_TIMESTAMP),
             aviso_edicion_enviado_en = CASE
               WHEN $2 THEN COALESCE(aviso_edicion_enviado_en, CURRENT_TIMESTAMP)
               ELSE aviso_edicion_enviado_en
             END
         WHERE id = $1
         RETURNING perfil_finalizado_en, aviso_edicion_enviado_en, estado_flujo`,
        [id, avisoEnviado]
      );
      return NextResponse.json({
        ok: true,
        mensaje: avisoEnviado
          ? 'Inscripción confirmada y correo de respaldo enviado. Podés volver a editar antes de la fecha límite.'
          : 'Inscripción confirmada. Podés volver a editar desde el portal antes de la fecha límite.',
        avisoEnviado,
        graduado: actualizado.rows[0],
      }, { headers });
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'asientos' && slug[1],
    manejar: async ({ req, slug, headers, body }) => {
      const id = slug[1];
      const esPersonal = await esPersonalValido(req, ROLES_GESTION);
      const esGraduado = await esAutorizadoPersonalOEgresado(req, id, ROLES_GESTION);
      if (!esGraduado) return NextResponse.json({ error: 'No autorizado para modificar este grupo' }, { status: 403, headers });

      const normalizarAsiento = (valor: unknown) => {
        if (valor === null || valor === undefined || valor === '') return null;
        return String(valor).trim();
      };
      const egresadoAsiento = normalizarAsiento(body.egresadoAsiento ?? body.asientoId);
      const invitadosAsientos = body.invitadosAsientos && typeof body.invitadosAsientos === 'object'
        ? Object.fromEntries(Object.entries(body.invitadosAsientos).map(([invitadoId, asiento]) => [invitadoId, normalizarAsiento(asiento)]))
        : {};
      const asignaciones = [egresadoAsiento, ...Object.values(invitadosAsientos)].filter(Boolean) as string[];

      if (new Set(asignaciones).size !== asignaciones.length) {
        return NextResponse.json({ error: 'Una misma butaca no puede asignarse a dos personas del grupo' }, { status: 400, headers });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const graduadoRes = await client.query('SELECT ceremonia_id, estado_asignacion_butacas FROM egresados WHERE id = $1 FOR UPDATE', [id]);
        if (graduadoRes.rowCount === 0) {
          await client.query('ROLLBACK');
          return NextResponse.json({ error: 'Graduado no encontrado' }, { status: 404, headers });
        }
        const { ceremonia_id: ceremoniaId, estado_asignacion_butacas: estadoActual } = graduadoRes.rows[0];

        if (!esPersonal && estadoActual === 'CONFIRMADA') {
          await client.query('ROLLBACK');
          return NextResponse.json({
            error: 'Las butacas de tu grupo ya fueron confirmadas por la administración y no pueden modificarse. Si necesitás realizar un cambio, comunicate con la institución.'
          }, { status: 409, headers });
        }

        const idsInvitados = Object.keys(invitadosAsientos);

        const cantidadInvitados = await client.query('SELECT COUNT(*)::int AS cantidad FROM invitados WHERE egresado_id = $1', [id]);
        if (!egresadoAsiento || Object.values(invitadosAsientos).filter(Boolean).length !== cantidadInvitados.rows[0].cantidad) {
          await client.query('ROLLBACK');
          return NextResponse.json({ error: 'Asigná una butaca a cada integrante antes de enviar la propuesta o confirmarla' }, { status: 400, headers });
        }

        if (idsInvitados.length > 0) {
          const placeholders = idsInvitados.map((_, indice) => `$${indice + 2}`).join(', ');
          const invitadosRes = await client.query(
            `SELECT id FROM invitados WHERE egresado_id = $1 AND id IN (${placeholders})`,
            [id, ...idsInvitados]
          );
          if (invitadosRes.rowCount !== idsInvitados.length) {
            await client.query('ROLLBACK');
            return NextResponse.json({ error: 'La asignación contiene acompañantes que no pertenecen al graduado' }, { status: 400, headers });
          }
        }

        // Serializa cada butaca solicitada: dos operadores no pueden reservarla a la vez.
        for (const asiento of asignaciones.sort()) {
          await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`butaca:${ceremoniaId}:${asiento}`]);
        }

        if (asignaciones.length > 0) {
          const ocupados = await client.query(
            `SELECT asiento_id FROM egresados WHERE ceremonia_id = $1 AND id <> $2 AND asiento_id = ANY($3)
             UNION SELECT asiento_solicitado_id AS asiento_id FROM egresados WHERE ceremonia_id = $1 AND id <> $2 AND asiento_solicitado_id = ANY($3)
             UNION
             SELECT i.asiento_id FROM invitados i JOIN egresados e ON e.id = i.egresado_id
             WHERE e.ceremonia_id = $1 AND e.id <> $2 AND i.asiento_id = ANY($3)
             UNION SELECT i.asiento_solicitado_id AS asiento_id FROM invitados i JOIN egresados e ON e.id = i.egresado_id
             WHERE e.ceremonia_id = $1 AND e.id <> $2 AND i.asiento_solicitado_id = ANY($3)`,
            [ceremoniaId, id, asignaciones]
          );
          if ((ocupados.rowCount || 0) > 0) {
            await client.query('ROLLBACK');
            return NextResponse.json({ error: `La butaca ${ocupados.rows[0].asiento_id} acaba de ser asignada a otro grupo. Actualizá el mapa e intentá de nuevo.` }, { status: 409, headers });
          }
        }

        const planoRes = await client.query(
          'SELECT mapa_roles FROM configuracion_anfiteatro WHERE ceremonia_id = $1 ORDER BY actualizado_en DESC LIMIT 1',
          [ceremoniaId]
        );
        const mapaRoles = planoRes.rows[0]?.mapa_roles
          ? (typeof planoRes.rows[0].mapa_roles === 'string' ? JSON.parse(planoRes.rows[0].mapa_roles) : planoRes.rows[0].mapa_roles)
          : {};
        const noAsignables = asignaciones.find(asiento => ['autoridad', 'reservado', 'bloqueado'].includes(mapaRoles[asiento]));
        if (noAsignables) {
          await client.query('ROLLBACK');
          return NextResponse.json({ error: `La butaca ${noAsignables} pertenece a un sector reservado y no se puede asignar.` }, { status: 400, headers });
        }

        // El graduado no puede sentarse en el sector de padrinos
        if (egresadoAsiento && mapaRoles[egresadoAsiento] === 'padrino') {
          await client.query('ROLLBACK');
          return NextResponse.json({
            error: `La butaca ${egresadoAsiento} pertenece al sector exclusivo para padrinos y no puede asignarse al graduado.`
          }, { status: 400, headers });
        }

        // Verificar que los asientos de sector padrino solo se asignen a acompañantes que son padrinos activos
        const tieneAsientosPadrinos = Object.values(invitadosAsientos).some(asiento => asiento && mapaRoles[asiento] === 'padrino');
        if (tieneAsientosPadrinos) {
          const padrinosRes = await client.query(
            `SELECT invitado_id FROM entregadores WHERE egresado_id = $1 AND invitado_id IS NOT NULL`,
            [id]
          );
          const idsPadrinosSet = new Set(padrinosRes.rows.map((r: any) => r.invitado_id));

          for (const [invitadoId, asiento] of Object.entries(invitadosAsientos)) {
            if (asiento && mapaRoles[asiento] === 'padrino' && !idsPadrinosSet.has(invitadoId)) {
              await client.query('ROLLBACK');
              return NextResponse.json({
                error: `La butaca ${asiento} pertenece al sector exclusivo para padrinos y solo puede asignarse a un padrino o entregador de diploma.`
              }, { status: 400, headers });
            }
          }
        }

        const columna = esPersonal ? 'asiento_id' : 'asiento_solicitado_id';
        await client.query(
          `UPDATE egresados SET ${columna} = $1, estado_asignacion_butacas = $2 WHERE id = $3`,
          [egresadoAsiento, esPersonal ? 'CONFIRMADA' : 'PENDIENTE_REVISION', id]
        );
        await client.query(`UPDATE invitados SET ${columna} = NULL WHERE egresado_id = $1`, [id]);
        for (const [invitadoId, asiento] of Object.entries(invitadosAsientos)) {
          await client.query(`UPDATE invitados SET ${columna} = $1 WHERE id = $2 AND egresado_id = $3`, [asiento, invitadoId, id]);
        }
        if (esPersonal) {
          await client.query('UPDATE egresados SET asiento_solicitado_id = NULL WHERE id = $1', [id]);
          await client.query('UPDATE invitados SET asiento_solicitado_id = NULL WHERE egresado_id = $1', [id]);
        }

        let graduadoConfirmado: any = null;
        let invitadosConfirmados: any[] = [];
        try {
          const estadoGraduado = await client.query(
            `SELECT id, asiento_id, asiento_solicitado_id, estado_asignacion_butacas
             FROM egresados WHERE id = $1`,
            [id]
          );
          const estadoInvitados = await client.query(
            `SELECT id, asiento_id, asiento_solicitado_id
             FROM invitados WHERE egresado_id = $1 ORDER BY creado_en ASC`,
            [id]
          );
          graduadoConfirmado = estadoGraduado.rows[0];
          invitadosConfirmados = estadoInvitados.rows;

          await client.query('COMMIT');
        } catch (errCommit: any) {
          throw errCommit;
        }
        client.release();

        const auth = await obtenerUsuarioAutenticado(req);
        const esAdmin = auth.valido && auth.datos?.tipo === 'personal';
        const usuarioId = auth.datos?.id || id;
        const usuarioCorreo = auth.datos?.email || auth.datos?.correo;
        const rol = esAdmin ? (auth.datos?.rol || 'ADMINISTRATIVO') : 'EGRESADO';

        await registrarAuditoria({
          usuarioId,
          usuarioCorreo,
          rol,
          accion: esPersonal ? 'CONFIRMAR_ASIENTOS_ADMIN' : 'SOLICITAR_ASIENTOS_EGRESADO',
          entidad: 'egresados',
          entidadId: id,
          detalles: {
            egresadoId: id,
            ceremoniaId,
            modo: esPersonal ? 'ADMINISTRATIVO' : 'EGRESADO',
            egresadoAsiento,
            invitadosAsientos,
            totalAsignados: asignaciones.length,
            estadoAsignacion: esPersonal ? 'CONFIRMADA' : 'PENDIENTE_REVISION'
          },
          req
        });

        let resultadoCredencial: any = null;
        if (esPersonal) {
          try {
            resultadoCredencial = await despacharCredencialEgresado(id, req);
          } catch (errEnvio: any) {
            console.error('No se pudo despachar la credencial por correo tras confirmar butacas:', errEnvio);
            resultadoCredencial = { ok: false, error: errEnvio.message };
          }
        }

        return NextResponse.json({
          ok: true,
          asignados: asignaciones.length,
          graduado: graduadoConfirmado,
          invitados: invitadosConfirmados,
          credencialEnviada: Boolean(resultadoCredencial?.ok && resultadoCredencial?.credencialEnviada),
          mensajeCredencial: resultadoCredencial?.mensaje || (resultadoCredencial?.error ? `Aviso de correo: ${resultadoCredencial.error}` : null),
        }, { headers });
      } catch (error: any) {
        try { await client.query('ROLLBACK'); } catch {}
        try { client.release(); } catch {}
        console.error('Error al asignar butacas:', error);
        return NextResponse.json({ error: 'No se pudo guardar la asignación de butacas', detalle: error.message }, { status: 500, headers });
      }
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'entregador' && slug[1],
    manejar: async ({ req, slug, headers, body }) => {
      const id = slug[1];
      const esAutorizado = await esAutorizadoPersonalOEgresado(req, id, ROLES_GESTION);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { nombre } = body;
      await consultar('UPDATE egresados SET entregador_nombre = $1 WHERE id = $2', [nombre, id]);
      return NextResponse.json({ ok: true, entregador_nombre: nombre }, { headers });
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'responder-invitacion' && slug[1],
    manejar: async ({ req, slug, headers, body }) => {
      const id = slug[1];
      const esAutorizado = await esAutorizadoPersonalOEgresado(req, id, ROLES_GESTION);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { respuesta, acompañantes, asientoId } = body;
      const respuestaRecibida = String(respuesta).toUpperCase();
      const respuestaUpper = respuestaRecibida === 'CONFIRMADO' ? 'ACEPTADO' : respuestaRecibida;

      if (!['ACEPTADO', 'RECHAZADO'].includes(respuestaUpper)) {
        return NextResponse.json({ error: 'Respuesta inválida. Debe ser ACEPTADO o RECHAZADO' }, { status: 400, headers });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        if (respuestaUpper === 'RECHAZADO') {
          // Si rechaza, borramos sus invitados ya guardados y liberamos su asiento
          await client.query('DELETE FROM invitados WHERE egresado_id = $1', [id]);
          await client.query(
            "UPDATE egresados SET estado = 'RECHAZADO', asiento_id = NULL, entregador_nombre = NULL WHERE id = $1",
            [id]
          );
        } else {
          // Si confirma
          const formulaJura = body.formulaJuramento || body.formula_juramento;
          const comentariosTxt = body.comentarios;
          await client.query(
            `UPDATE egresados 
             SET estado = 'ACEPTADO', 
                 asiento_id = COALESCE($1, asiento_id),
                 formula_juramento = COALESCE($3, formula_juramento, 'PATRIA'),
                 comentarios = COALESCE($4, comentarios)
             WHERE id = $2`,
            [asientoId || null, id, formulaJura || null, comentariosTxt || null]
          );

          if (Array.isArray(acompañantes)) {
            // Eliminar los invitados anteriores
            await client.query('DELETE FROM invitados WHERE egresado_id = $1', [id]);
            
            // Insertar los nuevos
            for (const ac of acompañantes) {
              const dniLimpio = String(ac.dni).replace(/\s/g, '');
              await client.query(
                `INSERT INTO invitados (egresado_id, nombre, dni, telefono, correo, relacion, menor_en_brazos, discapacidad) 
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [id, ac.nombre.trim(), dniLimpio, String(ac.telefono || '').trim() || null, (ac.correo || '').trim() || null, ac.relacion, Boolean(ac.menor_en_brazos || ac.menorEnBrazos), ac.discapacidad ? 1 : 0]
              );
            }
          }
        }

        await client.query('COMMIT');
      } catch (error: any) {
        await client.query('ROLLBACK');
        console.error("Error en responder invitación:", error);
        return NextResponse.json({ error: 'Error al registrar respuesta', detalle: error.message }, { status: 500, headers });
      } finally {
        client.release();
      }

      const auth = await obtenerUsuarioAutenticado(req);
      const esAdmin = auth.valido && auth.datos?.tipo === 'personal';
      const usuarioId = auth.datos?.id || id;
      const usuarioCorreo = auth.datos?.email || auth.datos?.correo;
      const rol = esAdmin ? (auth.datos?.rol || 'ADMINISTRATIVO') : 'EGRESADO';

      await registrarAuditoria({
        usuarioId,
        usuarioCorreo,
        rol,
        accion: respuestaUpper === 'RECHAZADO' ? 'RECHAZAR_INVITACION' : 'ACEPTAR_INVITACION',
        entidad: 'egresados',
        entidadId: id,
        detalles: {
          egresadoId: id,
          respuesta: respuestaUpper,
          asientoId: asientoId || null,
          formulaJuramento: body.formulaJuramento || body.formula_juramento || null,
          cantidadAcompañantes: Array.isArray(acompañantes) ? acompañantes.length : 0
        },
        req
      });

      return NextResponse.json({ ok: true }, { headers });
    },
  },
];
