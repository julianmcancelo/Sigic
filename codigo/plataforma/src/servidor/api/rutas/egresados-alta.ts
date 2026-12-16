// Rutas de la API: Egresados: alta, importación, correo y código de un solo uso (OTP).
// Dividido de egresados.ts sin cambiar la lógica (ver BITACORA.md, entrada 43). El orden de las rutas se conserva.
import { NextResponse } from 'next/server';
import { obtenerOrigenGraduados } from '@/servidor/origen/origen-publico';
import { consultar, pool } from '@/servidor/base-datos/conexion';
import { firmar } from '@/servidor/autenticacion/tokens';
import { obtenerUsuarioAutenticado, ROLES_GESTION } from '@/servidor/autenticacion/verificar-sesion';
import * as GestorOTP from '@/servidor/autenticacion/otp';
import { enviarCorreo, generarPlantillaInvitacion, generarPlantillaOTP, asuntoInvitacion, ASUNTO_CODIGO } from '@/servidor/correo/correo';
import crypto from 'crypto';
import { generarPaseGoogleWallet } from '@/servidor/billetera/billetera-google';
import { invalidarCache } from '@/servidor/base-datos/cache-memoria';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { prepararIdentificadorGraduado, ocultarCorreo, verificarLimiteIntentos, esAutorizadoPersonalOEgresado, esPersonalValido, registrarAuditoriaOTP } from '@/servidor/api/ayudantes';
import { despacharCredencialEgresado } from '@/servidor/api/credenciales';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasEgresadosAlta: Ruta[] = [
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
      // Si ya se le había mandado, sale como recordatorio.
      const recordatorio = Boolean(graduado.invitacion_enviada);
      const ceremoniaRes = graduado.ceremonia_id
        ? await consultar('SELECT nombre, fecha, lugar FROM ceremonias WHERE id = $1', [graduado.ceremonia_id]).catch(() => ({ rows: [] as any[] }))
        : { rows: [] as any[] };
      const ceremonia = ceremoniaRes.rows[0] || {};
      const fechaCeremonia = ceremonia.fecha instanceof Date ? ceremonia.fecha.toISOString() : ceremonia.fecha;
      const plantilla = generarPlantillaInvitacion(graduado.nombre, linkAcceso, hostBase, {
        ceremonia: ceremonia.nombre, fecha: fechaCeremonia, lugar: ceremonia.lugar, recordatorio,
      });

      await enviarCorreo(graduado.correo, asuntoInvitacion(recordatorio), plantilla);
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
      const envio = await enviarCorreo(graduado.correo, ASUNTO_CODIGO, htmlOTP);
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
];
