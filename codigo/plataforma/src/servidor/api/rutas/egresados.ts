// Rutas de la API: Egresados: padrón, invitaciones, OTP, credenciales, asientos y presentismo.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { obtenerOrigenGraduados } from '@/servidor/origen/origen-publico';
import { consultar, pool } from '@/servidor/base-datos/conexion';
import { firmar } from '@/servidor/autenticacion/tokens';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_OPERACION, ROLES_LECTURA } from '@/servidor/autenticacion/verificar-sesion';
import * as GestorOTP from '@/servidor/autenticacion/otp';
import { enviarCorreo, generarPlantillaCierreInscripcion, generarPlantillaInvitacion, generarPlantillaOTP } from '@/servidor/correo/correo';
import crypto from 'crypto';
import { generarPaseGoogleWallet } from '@/servidor/billetera/billetera-google';
import { invalidarCache } from '@/servidor/base-datos/cache-memoria';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { prepararIdentificadorGraduado, ocultarCorreo, verificarLimiteIntentos, esAutorizadoPersonalOEgresado, esPersonalValido, registrarAuditoriaOTP } from '@/servidor/api/ayudantes';
import { despacharCredencialEgresado } from '@/servidor/api/credenciales';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasEgresados: Ruta[] = [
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
  // EGRESADOS (CREATE / IMPORT / EMAIL / OTP)
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'egresados',
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { nombre, legajo, dni, correo, carrera, anio_inscripcion, promedio, ceremonia_id, identidad_confirmada } = body;
      if (!nombre || !dni) {
        return NextResponse.json({ error: 'Nombre y DNI son obligatorios' }, { status: 400, headers });
      }

      let ceremoniaIdFinal = ceremonia_id;
      if (ceremoniaIdFinal) {
        const existeCer = await consultar('SELECT id FROM ceremonias WHERE id = $1 LIMIT 1', [ceremoniaIdFinal]);
        if (existeCer.rows.length === 0) {
          ceremoniaIdFinal = null;
        }
      }
      if (!ceremoniaIdFinal) {
        const ceremoniaActiva = await consultar(
          'SELECT id FROM ceremonias WHERE activa = 1 ORDER BY fecha DESC, id DESC LIMIT 1'
        );
        ceremoniaIdFinal = ceremoniaActiva.rows[0]?.id;
      }
      if (!ceremoniaIdFinal) {
        return NextResponse.json({
          error: 'No hay una ceremonia activa. Activá una ceremonia antes de registrar graduados.'
        }, { status: 409, headers });
      }

      const dniLimpio = String(dni).replace(/\D/g, '');
      const identidadPrevia = await consultar(
        `SELECT id, nombre, correo, carrera FROM egresados
         WHERE REGEXP_REPLACE(COALESCE(dni, ''), '[^0-9]', '', 'g') = $1
         ORDER BY id DESC LIMIT 1`,
        [dniLimpio]
      );
      if (identidadPrevia.rows.length > 0 && identidad_confirmada !== true) {
        return NextResponse.json({
          error: 'Este DNI ya pertenece a una persona registrada. Confirmá su identidad antes de crear una nueva inscripción.',
          codigo: 'REQUIERE_CONFIRMACION_IDENTIDAD',
          persona: identidadPrevia.rows[0]
        }, { status: 409, headers });
      }

      // Una misma persona puede tener nuevas graduaciones. El duplicado sólo existe
      // dentro de la misma ceremonia, carrera y cohorte.
      const existente = await consultar(
        `SELECT id FROM egresados
         WHERE ceremonia_id = $1
           AND UPPER(COALESCE(legajo,'')) = UPPER(COALESCE($2,''))
           AND UPPER(COALESCE(carrera,'')) = UPPER(COALESCE($3,''))
           AND COALESCE(anio_inscripcion, 0) = COALESCE($4, 0)`,
        [ceremoniaIdFinal, legajo?.trim() || '', carrera?.trim() || null, anio_inscripcion ? parseInt(anio_inscripcion) : 0]
      );
      if (existente.rows.length > 0) {
        return NextResponse.json({ error: 'Esta inscripción ya existe para la misma ceremonia, carrera y año' }, { status: 409, headers });
      }

      const identidadEnCeremonia = await consultar(
        `SELECT id FROM egresados
         WHERE ceremonia_id = $1
           AND REGEXP_REPLACE(COALESCE(dni, ''), '[^0-9]', '', 'g') = $2`,
        [ceremoniaIdFinal, dniLimpio]
      );
      if (identidadEnCeremonia.rows.length > 0) {
        return NextResponse.json({ error: 'Esta persona ya tiene una inscripción en la ceremonia activa. Podés editar su registro existente.' }, { status: 409, headers });
      }

      // Validar que no se haya graduado ni registrado previamente en esa misma carrera
      if (carrera?.trim()) {
        const graduacionPreviaEnCarrera = await consultar(
          `SELECT e.id, e.carrera, c.nombre as ceremonia_nombre
           FROM egresados e
           LEFT JOIN ceremonias c ON c.id = e.ceremonia_id
           WHERE REGEXP_REPLACE(COALESCE(e.dni, ''), '[^0-9]', '', 'g') = $1
             AND UPPER(TRIM(COALESCE(e.carrera, ''))) = UPPER(TRIM(COALESCE($2, '')))
             AND e.estado != 'RECHAZADO'
           LIMIT 1`,
          [dniLimpio, carrera.trim()]
        );
        if (graduacionPreviaEnCarrera.rows.length > 0) {
          const prev = graduacionPreviaEnCarrera.rows[0];
          return NextResponse.json({
            error: `Esta persona ya registra una graduación o inscripción previa en la carrera "${carrera}"${prev.ceremonia_nombre ? ` (${prev.ceremonia_nombre})` : ''}. No es posible registrar dos veces a un egresado en la misma carrera.`
          }, { status: 409, headers });
        }
      }

      const anioNum = (anio_inscripcion && !isNaN(parseInt(String(anio_inscripcion), 10))) ? parseInt(String(anio_inscripcion), 10) : null;
      const promNum = (promedio && !isNaN(parseFloat(String(promedio).replace(',', '.')))) ? parseFloat(String(promedio).replace(',', '.')) : null;
      const token = body.token || crypto.randomBytes(4).toString('hex').toUpperCase();

      const { correo_personal, telefono } = body;
      const correoPersonalLimpio = correo_personal ? String(correo_personal).trim().toLowerCase() : null;
      const telefonoLimpio = telefono ? String(telefono).trim() : null;

      const result = await consultar(
        `INSERT INTO egresados (
           nombre, legajo, dni, correo, correo_personal, telefono, token, ceremonia_id, carrera, anio_inscripcion, promedio,
           identidad_corrobada_en, estado, estado_flujo
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP, 'PENDIENTE', 'SIN_INVITAR'
         ) RETURNING *`,
        [
          nombre.trim(), 
          legajo?.trim() || '',
          dniLimpio,
          correo ? correo.trim().toLowerCase() : null, 
          correoPersonalLimpio,
          telefonoLimpio,
          token, 
          ceremoniaIdFinal,
          carrera ? carrera.trim() : null, 
          anioNum, 
          promNum
        ]
      );
      invalidarCache('setup:status');
      invalidarCache('egresados:*');

      const nuevoGraduado = result.rows[0];

      // AUDITORÍA INMUTABLE: ALTA INDIVIDUAL DE EGRESADO
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'CREAR_EGRESADO',
        entidad: 'egresados',
        entidadId: nuevoGraduado.id,
        detalles: {
          nombre: nuevoGraduado.nombre,
          dni: nuevoGraduado.dni,
          legajo: nuevoGraduado.legajo,
          carrera: nuevoGraduado.carrera,
          ceremoniaId: ceremoniaIdFinal,
        },
        req,
      });

      return NextResponse.json(nuevoGraduado, { status: 201, headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'egresados/bulk' || path === 'egresados/importar',
    manejar: async ({ req, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const egresadosLista = Array.isArray(body?.egresados)
        ? body.egresados
        : (Array.isArray(body?.graduados) ? body.graduados : (Array.isArray(body) ? body : []));

      if (egresadosLista.length === 0) {
        return NextResponse.json({ error: 'Se requiere una lista de egresados para importar' }, { status: 400, headers });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Determinar ceremonia de destino: asignada en body o la ceremonia activa oficial
        let ceremoniaIdDestino = body?.ceremonia_id;
        if (!ceremoniaIdDestino) {
          const resActiva = await client.query(
            'SELECT id FROM ceremonias WHERE activa = 1 ORDER BY fecha DESC, id DESC LIMIT 1'
          );
          ceremoniaIdDestino = resActiva.rows[0]?.id;
        }

        if (!ceremoniaIdDestino) {
          await client.query('ROLLBACK');
          return NextResponse.json({
            error: 'No hay una ceremonia activa configurada en el sistema. Active una ceremonia antes de importar graduados.'
          }, { status: 409, headers });
        }

        // Consultar padron preexistente en la ceremonia para deteccion de duplicados
        const resExistentes = await client.query(
          'SELECT id, nombre, dni, legajo, correo FROM egresados WHERE ceremonia_id = $1 OR ceremonia_id IS NULL',
          [ceremoniaIdDestino]
        );
        const dnisRegistrados = new Set(
          resExistentes.rows.map(r => String(r.dni || '').replace(/\D/g, '')).filter(Boolean)
        );
        const legajosRegistrados = new Set(
          resExistentes.rows.map(r => String(r.legajo || '').trim().toUpperCase()).filter(Boolean)
        );

        const exitosos: any[] = [];
        const conflictos: any[] = [];

        for (const e of egresadosLista) {
          const nombreLimpio = String(e.nombre || '').trim();
          const dniLimpio = String(e.dni || '').replace(/\D/g, '');
          const legajoLimpio = String(e.legajo || '').trim().toUpperCase();
          const correoLimpio = e.correo ? String(e.correo).trim().toLowerCase() : null;

          if (!nombreLimpio || (!dniLimpio && !legajoLimpio)) {
            conflictos.push({
              egresado: nombreLimpio || 'Sin nombre',
              dni: e.dni || '-',
              legajo: e.legajo || '-',
              motivo: 'Registro incompleto: se requiere nombre y DNI o Legajo'
            });
            continue;
          }

          // Deteccion rigurosa de alumno ya cargado previamente en la base de datos
          const yaExistePorDni = Boolean(dniLimpio && dnisRegistrados.has(dniLimpio));
          const yaExistePorLegajo = Boolean(legajoLimpio && legajosRegistrados.has(legajoLimpio));

          if (yaExistePorDni || yaExistePorLegajo) {
            conflictos.push({
              egresado: nombreLimpio,
              dni: e.dni,
              legajo: e.legajo,
              motivo: yaExistePorDni
                ? 'El alumno ya se encuentra registrado previamente en esta ceremonia (DNI duplicado)'
                : 'El alumno ya se encuentra registrado previamente en esta ceremonia (Legajo duplicado)'
            });
            continue;
          }

          const token = crypto.randomBytes(4).toString('hex').toUpperCase();
          const insertResult = await client.query(
            `INSERT INTO egresados (
               nombre, legajo, dni, correo, token, ceremonia_id, carrera, anio_inscripcion, promedio,
               identidad_corrobada_en, estado, estado_flujo
             ) VALUES (
               $1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP, 'PENDIENTE', 'SIN_INVITAR'
             ) RETURNING *`,
            [
              nombreLimpio,
              e.legajo ? String(e.legajo).trim() : '',
              dniLimpio,
              correoLimpio,
              token,
              e.ceremonia_id || ceremoniaIdDestino,
              e.carrera ? String(e.carrera).trim() : null,
              e.anio_inscripcion ? parseInt(String(e.anio_inscripcion), 10) : null,
              e.promedio ? parseFloat(String(e.promedio)) : null
            ]
          );

          if (insertResult.rows.length > 0) {
            const nuevoEgr = insertResult.rows[0];
            exitosos.push(nuevoEgr);
            if (dniLimpio) dnisRegistrados.add(dniLimpio);
            if (legajoLimpio) legajosRegistrados.add(legajoLimpio);
          } else {
            conflictos.push({
              egresado: nombreLimpio,
              dni: e.dni,
              legajo: e.legajo,
              motivo: 'Inscripción duplicada detectada por restricción única en base de datos'
            });
          }
        }

        await client.query('COMMIT');
        invalidarCache('egresados:*');

        await registrarAuditoria({
          accion: 'IMPORTAR_GRADUADOS',
          entidad: 'egresados',
          entidadId: String(ceremoniaIdDestino),
          detalles: { importados: exitosos.length, conflictos: conflictos.length, total: egresadosLista.length },
          req
        });

        return NextResponse.json({
          ok: true,
          importados: exitosos.length,
          exitosos,
          conflictos,
          errores: 0,
          total: egresadosLista.length,
          mensaje: `Importación completada: ${exitosos.length} registrados con éxito en la base de datos${conflictos.length > 0 ? `, ${conflictos.length} alumnos ya existían previamente.` : '.'}`
        }, { headers });
      } catch (error: any) {
        await client.query('ROLLBACK');
        console.error('Error durante la importación masiva:', error);
        return NextResponse.json({
          error: 'Error durante la importación masiva en base de datos',
          detalle: error.message
        }, { status: 500, headers });
      } finally {
        client.release();
      }
    },
  },
  {
    metodo: 'POST',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'enviar-invitacion' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const graduadoId = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const graduadoRes = await consultar('SELECT * FROM egresados WHERE id = $1', [graduadoId]);
      const graduado = graduadoRes.rows[0];
      if (!graduado) return NextResponse.json({ error: 'Graduado no encontrado' }, { status: 404, headers });
      if (!graduado.correo) return NextResponse.json({ error: 'El graduado no tiene un correo configurado' }, { status: 400, headers });

      // La invitación debe volver al mismo entorno que la generó. Esto evita
      // que una variable global de producción mande la invitación a otro login.
      const hostBase = obtenerOrigenGraduados(req);
      const linkAcceso = `${hostBase}/?token=${graduado.token}`;
      const plantilla = generarPlantillaInvitacion(graduado.nombre, linkAcceso, hostBase);
      
      await enviarCorreo(graduado.correo, 'Invitación a Ceremonia de Colación - SiGIC', plantilla);
      const actualizado = await consultar(
        `UPDATE egresados
         SET invitacion_enviada = TRUE,
             invitacion_ultimo_envio_en = CURRENT_TIMESTAMP,
             invitacion_envios_count = COALESCE(invitacion_envios_count, 0) + 1,
             estado_flujo = CASE
               WHEN estado_flujo IS NULL OR estado_flujo = '' OR estado_flujo = 'SIN_INVITAR' THEN 'PENDIENTE'
               ELSE estado_flujo
             END
         WHERE id = $1
         RETURNING id, invitacion_enviada, invitacion_ultimo_envio_en, invitacion_envios_count, estado_flujo, estado`,
        [graduadoId]
      );
      return NextResponse.json({ ok: true, mensaje: 'Invitación enviada correctamente', graduado: actualizado.rows[0] }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'corroborar' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const actualizado = await consultar(
        `UPDATE egresados SET identidad_corrobada_en = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING id, identidad_corrobada_en`,
        [slug[1]]
      );
      if (!actualizado.rows[0]) return NextResponse.json({ error: 'Graduado no encontrado' }, { status: 404, headers });
      return NextResponse.json({ ok: true, graduado: actualizado.rows[0] }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'enviar-credencial' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      try {
        const resultado = await despacharCredencialEgresado(slug[1], req);
        if (!resultado.ok) {
          return NextResponse.json({ error: resultado.error || 'No se pudo enviar la credencial' }, { status: resultado.status || 500, headers });
        }
        return NextResponse.json(resultado, { headers });
      } catch (error: any) {
        console.error('Error al enviar credencial:', error);
        return NextResponse.json({ error: error.message || 'No se pudo enviar la credencial' }, { status: 500, headers });
      }
    },
  },
  {
    metodo: 'POST',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'wallet' && slug[1],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      const esAutorizado = await esAutorizadoPersonalOEgresado(req, id, ROLES_GESTION);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const datos = await consultar(
        `SELECT e.*, 
                COALESCE(c.nombre, (SELECT nombre FROM ceremonias WHERE activa = 1 LIMIT 1), 'Ceremonia de Colación') AS ceremonia_nombre,
                COALESCE(c.fecha, (SELECT fecha FROM ceremonias WHERE activa = 1 LIMIT 1), '2026-08-27') AS ceremonia_fecha,
                COALESCE(c.lugar, (SELECT lugar FROM ceremonias WHERE activa = 1 LIMIT 1), 'Sede Beltrán') AS ceremonia_lugar
         FROM egresados e LEFT JOIN ceremonias c ON c.id = e.ceremonia_id WHERE e.id = $1`,
        [id]
      );
      const graduado = datos.rows[0];
      if (!graduado) return NextResponse.json({ error: 'Graduado no encontrado' }, { status: 404, headers });
      if (graduado.estado !== 'ACEPTADO') return NextResponse.json({ error: 'La credencial se genera cuando el graduado confirma su participación' }, { status: 409, headers });

      const hostBase = obtenerOrigenGraduados(req);
      const acceso = `${hostBase}/?token=${graduado.token}`;
      try {
        const paseGoogleWallet = await generarPaseGoogleWallet({
          graduadoId: graduado.id,
          token: graduado.token,
          nombre: graduado.nombre,
          ceremoniaId: graduado.ceremonia_id || 'cer-activa',
          ceremonia: graduado.ceremonia_nombre,
          fecha: graduado.ceremonia_fecha,
          lugar: graduado.ceremonia_lugar,
          asiento: graduado.asiento_id,
          acceso,
        });

        if (paseGoogleWallet) {
          await consultar(
            `UPDATE egresados SET google_wallet_object_id = COALESCE($2, google_wallet_object_id),
              google_wallet_actualizado_en = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [id, paseGoogleWallet.objectId]
          );
          return NextResponse.json({ ok: true, url: paseGoogleWallet.url, objectId: paseGoogleWallet.objectId }, { headers });
        } else {
          return NextResponse.json({ ok: false, noConfigurado: true, mensaje: 'Google Wallet no está configurado en el servidor' }, { headers });
        }
      } catch (error: any) {
        console.error('Error al generar pase de Google Wallet:', error);
        return NextResponse.json({ error: 'No se pudo generar el pase de Google Wallet', detalle: error.message }, { status: 500, headers });
      }
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'egresados/solicitar-otp',
    manejar: async ({ req, headers, body }) => {
      const { identificador, esCorreo, normalizado } = prepararIdentificadorGraduado(body.identificador || body.email);
      const inscripcionId = body.inscripcionId;
      if (!identificador || !normalizado) {
        return NextResponse.json({ error: 'Ingresá tu correo electrónico o DNI' }, { status: 400, headers });
      }

      const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
      const limiteAlumno = await verificarLimiteIntentos(`otp-req-id-${normalizado}`, 5, 10 * 60 * 1000);
      const limiteRed = await verificarLimiteIntentos(`otp-req-ip-${ip}`, 30, 10 * 60 * 1000);
      if (!limiteAlumno.permitido || !limiteRed.permitido) {
        const segundosRestantes = Math.max(limiteAlumno.segundosRestantes, limiteRed.segundosRestantes);
        return NextResponse.json({
          error: `Demasiadas solicitudes. Esperá ${segundosRestantes} segundos.`,
          segundosRestantes
        }, { status: 429, headers });
      }

      const condicionAcceso = esCorreo
        ? 'LOWER(e.correo) = $1'
        : "REGEXP_REPLACE(COALESCE(e.dni, ''), '[^0-9]', '', 'g') = $1";
      const result = await consultar(`
        SELECT e.*, c.nombre AS ceremonia_nombre, c.fecha AS ceremonia_fecha,
               c.lugar AS ceremonia_lugar, c.activa AS ceremonia_activa
        FROM egresados e
        JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE ${condicionAcceso}
        ORDER BY c.activa DESC, c.fecha DESC, e.id DESC
      `, [normalizado]);
      
      if (!inscripcionId && result.rows.length > 1) {
        return NextResponse.json({
          ok: true,
          requiereSeleccion: true,
          inscripciones: result.rows.map((registro: any) => ({
            id: registro.id,
            carrera: registro.carrera || 'Carrera sin especificar',
            estado: registro.estado,
            ceremonia: registro.ceremonia_nombre,
            fecha: registro.ceremonia_fecha,
            lugar: registro.ceremonia_lugar,
            activa: Boolean(registro.ceremonia_activa)
          }))
        }, { headers });
      }

      const graduado = inscripcionId
        ? result.rows.find((registro: any) => String(registro.id) === String(inscripcionId))
        : result.rows[0];
      if (!graduado) return NextResponse.json({ error: 'Correo o DNI no registrado en esta ceremonia' }, { status: 404, headers });
      if (!graduado.correo) return NextResponse.json({ error: 'Tu registro no tiene un correo asociado. Contactá a la institución.' }, { status: 400, headers });
      
      const { codigo: otp, hash: otpHash } = GestorOTP.generar({ longitud: 6, minutosExpiracion: 10 });

      // El vencimiento se calcula en la base de datos para evitar diferencias de zona horaria
      // entre el servidor, PostgreSQL y el navegador del graduado.
      await consultar(
        `UPDATE egresados
         SET otp = $1, otp_expira = CURRENT_TIMESTAMP + INTERVAL '10 minutes'
         WHERE id = $2`,
        [otp, graduado.id]
      );
      const hostBase = new URL(req.url).origin;
      const htmlOTP = generarPlantillaOTP(otp, hostBase);
      const envio = await enviarCorreo(graduado.correo, 'Tu código de acceso - SiGIC', htmlOTP);
      await registrarAuditoriaOTP(graduado.id, otpHash, ip, 'ENVIADO');
      return NextResponse.json({
        ok: true,
        mensaje: 'Código enviado correctamente',
        destino: ocultarCorreo(graduado.correo),
        inscripcionId: graduado.id,
        expiraEnSegundos: 600,
        proveedor: envio.proveedor || 'smtp'
      }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'egresados/verificar-otp',
    manejar: async ({ req, headers, body }) => {
      const { identificador, esCorreo, normalizado } = prepararIdentificadorGraduado(body.identificador || body.email);
      const { otp: otpStr, inscripcionId } = body;
      if (!identificador || !normalizado || !otpStr) return NextResponse.json({ error: 'Correo o DNI y código OTP requeridos' }, { status: 400, headers });

      const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
      const limiteAlumno = await verificarLimiteIntentos(`otp-ver-id-${normalizado}`, 10, 10 * 60 * 1000);
      const limiteRed = await verificarLimiteIntentos(`otp-ver-ip-${ip}`, 60, 10 * 60 * 1000);
      if (!limiteAlumno.permitido || !limiteRed.permitido) {
        const segundosRestantes = Math.max(limiteAlumno.segundosRestantes, limiteRed.segundosRestantes);
        return NextResponse.json({
          error: `Demasiados intentos. Esperá ${segundosRestantes} segundos.`,
          segundosRestantes
        }, { status: 429, headers });
      }

      const condicionAcceso = esCorreo
        ? 'LOWER(e.correo) = $1'
        : "REGEXP_REPLACE(COALESCE(e.dni, ''), '[^0-9]', '', 'g') = $1";
      const result = await consultar(`
        SELECT e.*, c.nombre AS ceremonia_nombre, c.fecha AS ceremonia_fecha,
               c.lugar AS ceremonia_lugar, c.activa AS ceremonia_activa,
               COALESCE(EXTRACT(EPOCH FROM (e.otp_expira - CURRENT_TIMESTAMP)), -1) AS otp_segundos_restantes
        FROM egresados e
        JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE ${condicionAcceso}
        ORDER BY c.activa DESC, c.fecha DESC, e.id DESC
      `, [normalizado]);
      
      const graduado = inscripcionId
        ? result.rows.find((registro: any) => String(registro.id) === String(inscripcionId))
        : result.rows[0];
      if (!graduado) return NextResponse.json({ error: 'Graduado no registrado' }, { status: 404, headers });

      const otpHash = GestorOTP.hashear(otpStr);
      const segundosRestantesOTP = Number(graduado.otp_segundos_restantes);
      const otpVigente = Number.isFinite(segundosRestantesOTP) && segundosRestantesOTP > 0;
      const estadoOTP = GestorOTP.verificar(otpStr, graduado.otp, otpVigente);

      await registrarAuditoriaOTP(graduado.id, otpHash, ip, estadoOTP);

      if (estadoOTP === 'EXPIRADO') return NextResponse.json({ error: 'El código OTP ha expirado' }, { status: 400, headers });
      if (estadoOTP === 'CODIGO_INVALIDO') return NextResponse.json({ error: 'Código incorrecto' }, { status: 400, headers });

      // Un único consumo incluso con verificaciones concurrentes.
      const consumido = await consultar(
        'UPDATE egresados SET otp = NULL, otp_expira = NULL WHERE id = $1 AND otp = $2 AND otp_expira > CURRENT_TIMESTAMP RETURNING id',
        [graduado.id, graduado.otp]
      );
      if (!consumido.rowCount) return NextResponse.json({ error: 'El código ya fue utilizado o expiró.' }, { status: 400, headers });
      delete graduado.otp;
      delete graduado.otp_expira;

      const tokenSesion = firmar({ tipo: 'egresado', id: graduado.id, nombre: graduado.nombre }, 4 * 60 * 60);
      const dniHistorial = String(graduado.dni || '').replace(/\D/g, '');
      const historial = await consultar(`
        SELECT e.id, e.nombre, e.legajo, e.dni, e.correo, e.carrera, e.anio_inscripcion,
               e.promedio, e.estado, e.ceremonia_id, c.nombre AS ceremonia_nombre,
               c.fecha AS ceremonia_fecha, c.lugar AS ceremonia_lugar, c.activa AS ceremonia_activa
        FROM egresados e
        JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE ${dniHistorial
          ? "REGEXP_REPLACE(COALESCE(e.dni, ''), '[^0-9]', '', 'g') = $1"
          : 'LOWER(e.correo) = LOWER($1)'}
        ORDER BY c.fecha DESC, e.carrera ASC
      `, [dniHistorial || graduado.correo]);

      return NextResponse.json({
        ok: true,
        token_sesion: tokenSesion,
        egresado: graduado,
        historial: historial.rows
      }, { headers });
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers, body }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      const isEgresadoPropio = await esAutorizadoPersonalOEgresado(req, slug[1], ROLES_GESTION);
      if (!isPersonal && !isEgresadoPropio) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const campos: string[] = [];
      const valores: any[] = [];
      let i = 1;

      if (body.nombre !== undefined) { campos.push(`nombre = $${i++}`); valores.push(body.nombre.trim()); }
      if (body.dni !== undefined) { campos.push(`dni = $${i++}`); valores.push(body.dni.replace(/\D/g, '')); }
      if (body.legajo !== undefined) { campos.push(`legajo = $${i++}`); valores.push(body.legajo?.trim() || null); }
      if (body.correo !== undefined) { campos.push(`correo = $${i++}`); valores.push(body.correo?.trim() || null); }
      if (body.correo_personal !== undefined) { campos.push(`correo_personal = $${i++}`); valores.push(body.correo_personal?.trim() || null); }
      if (body.telefono !== undefined) { campos.push(`telefono = $${i++}`); valores.push(body.telefono?.trim() || null); }
      if (body.carrera !== undefined) { campos.push(`carrera = $${i++}`); valores.push(body.carrera?.trim() || null); }
      if (body.anio_inscripcion !== undefined) { campos.push(`anio_inscripcion = $${i++}`); valores.push(body.anio_inscripcion || null); }
      if (body.promedio !== undefined) { campos.push(`promedio = $${i++}`); valores.push(body.promedio || null); }
      if (body.formula_juramento !== undefined) { campos.push(`formula_juramento = $${i++}`); valores.push(body.formula_juramento); }
      if (body.formulaJuramento !== undefined) { campos.push(`formula_juramento = $${i++}`); valores.push(body.formulaJuramento); }
      if (body.comentarios !== undefined) { campos.push(`comentarios = $${i++}`); valores.push(body.comentarios); }
      if (body.diploma_entregado !== undefined) { campos.push(`diploma_entregado = $${i++}`); valores.push(Boolean(body.diploma_entregado)); }
      if (body.menciones !== undefined) { campos.push(`menciones = $${i++}`); valores.push(body.menciones); }

      if (campos.length === 0) {
        return NextResponse.json({ error: 'No se enviaron campos para actualizar' }, { status: 400, headers });
      }

      valores.push(slug[1]);
      const actualizado = await consultar(
        `UPDATE egresados SET ${campos.join(', ')} WHERE id = $${i} RETURNING *`,
        valores
      );
      if (!actualizado.rows[0]) return NextResponse.json({ error: 'Graduado no encontrado' }, { status: 404, headers });

      // AUDITORÍA INMUTABLE: ACTUALIZACIÓN DE DATOS DE EGRESADO
      const auth = await obtenerUsuarioAutenticado(req);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol || 'EGRESADO',
        accion: 'ACTUALIZAR_DATOS_EGRESADO',
        entidad: 'egresados',
        entidadId: slug[1],
        detalles: { camposActualizados: campos, valoresActualizados: body },
        req,
      });

      return NextResponse.json({ ok: true, graduado: actualizado.rows[0] }, { headers });
    },
  },
  // ACREDITACIÓN DE GRUPO (EGRESADO + ACOMPAÑANTES)
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[2] === 'presente-grupo' && slug[1],
    manejar: async ({ req, slug, headers, body }) => {
      const egresadoId = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { acreditarEgresado = true, invitadoIds = [] } = body || {};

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
  // EGRESADOS (VACIAS O INDIVIDUAL)
  {
    metodo: 'DELETE',
    coincide: ({ path }) => path === 'egresados',
    manejar: async ({ req, headers }) => {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);

      // Vacia los egresados de la ceremonia activa
      await consultar('DELETE FROM egresados WHERE ceremonia_id IN (SELECT id FROM ceremonias WHERE activa = 1)');

      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'VACIAR_EGRESADOS_CEREMONIA',
        entidad: 'egresados',
        entidadId: 'ceremonia_activa',
        detalles: { motivo: 'Vaciado masivo de egresados de la ceremonia activa' },
        req,
      });

      return NextResponse.json({ ok: true, mensaje: 'Se vació la lista de egresados de la ceremonia activa' }, { headers });
    },
  },
  {
    metodo: 'DELETE',
    coincide: ({ slug }) => slug[0] === 'egresados' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers }) => {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      const egrExistente = await consultar('SELECT id, nombre, dni, legajo FROM egresados WHERE id = $1', [id]);

      const result = await consultar('DELETE FROM egresados WHERE id = $1', [id]);
      if (result.rowCount === 0) {
        return NextResponse.json({ error: 'Graduado no encontrado' }, { status: 404, headers });
      }

      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'ELIMINAR_EGRESADO',
        entidad: 'egresados',
        entidadId: id,
        detalles: egrExistente.rows[0] || { id },
        req,
      });

      return NextResponse.json({ ok: true, mensaje: 'Graduado eliminado con éxito' }, { headers });
    },
  },
];
