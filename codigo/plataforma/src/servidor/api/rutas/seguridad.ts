// Rutas de la API: Licencia, llaves NFC y FIDO2, TOTP, bloqueo y acceso por QR.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { firmar } from '@/servidor/autenticacion/tokens';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_LECTURA } from '@/servidor/autenticacion/verificar-sesion';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { registrarAuditoria, verificarIntegridadCadenaAuditoria } from '@/servidor/auditoria/auditoria';
import { obtenerEstadoLicenciaActual, verificarSerialLicencia, verificarTokenNFC, verificarCodigoTOTP, obtenerUriProvisionamientoTOTP, emitirGafeteNFC, sembrarGafetesEquipoOficial, EQUIPO_OFICIAL_SIGIC, registrarAlertaForense, asegurarTablasSeguridadLicencia, CLAVE_PUBLICA_ED25519_PEM } from '@/servidor/seguridad/licencia';
import { cuentasDueno, esCuentaDueno } from '@/servidor/seguridad/cuentas-dueno';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasSeguridad: Ruta[] = [
  // CIBERSEGURIDAD, LICENCIAMIENTO ED25519 Y CUSTODIA DE PROPIEDAD INTELECTUAL
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'seguridad/estado-licencia',
    manejar: async ({ req, headers }) => {
      const hostActual = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost';
      const estado = await obtenerEstadoLicenciaActual(hostActual);

      if (estado.bloqueado && estado.motivo === 'DOMINIO_NO_AUTORIZADO') {
        const ip = (req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1').slice(0, 120);
        const ua = (req.headers.get('user-agent') || 'Desconocido').slice(0, 280);
        await registrarAlertaForense({
          tipoAlerta: 'EJECUCION_DOMINIO_NO_AUTORIZADO',
          dominioDetectado: estado.dominioDetectado,
          ipOrigen: ip,
          agenteUsuario: ua,
          detalles: { hostHeader: hostActual, motivo: estado.motivo },
        });
      }

      const auth = await obtenerUsuarioAutenticado(req, ROLES_LECTURA);
      // El código TOTP es personal: sólo lo ve el dueño (SIGIC_CUENTAS_DUENO).
      const esDueno = Boolean(auth.valido && auth.datos?.tipo === 'personal' && esCuentaDueno(auth.datos?.email));
      const provisionamiento = esDueno ? obtenerUriProvisionamientoTOTP() : null;

      return NextResponse.json({
        ...estado,
        clavePublicaEd25519: CLAVE_PUBLICA_ED25519_PEM,
        ...(provisionamiento ? { totpProvisioning: provisionamiento } : {}),
      }, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'seguridad/auditoria-integridad',
    manejar: async ({ req, headers }) => {
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      if (!auth.valido || (!auth.datos?.rol || !ROLES_GESTION.includes(auth.datos.rol))) {
        return NextResponse.json({ error: 'Acceso restringido a la Autoridad Criptográfica.' }, { status: 403, headers });
      }

      await asegurarTablasSeguridadLicencia();
      const cadena = await verificarIntegridadCadenaAuditoria();
      const alertasRes = await consultar(
        'SELECT id, tipo_alerta, dominio_detectado, ip_origen, agente_usuario, detalles, creado_en FROM alertas_seguridad_licencia ORDER BY creado_en DESC LIMIT 25'
      ).catch(() => ({ rows: [] }));
      const llavesRes = await consultar(
        'SELECT credencial_id, nombre_llave, propietario, transporte, usos_count, ultimo_uso, creado_en FROM llaves_seguridad_fido2 ORDER BY creado_en DESC'
      ).catch(() => ({ rows: [] }));
      const gafetesRes = await consultar(
        'SELECT uid_llave, propietario, correo, rol, token_nfc, url_nfc, activo, dispositivos_vinculados, ultimo_dispositivo, ultimo_uso, expira_en, creado_en FROM gafetes_nfc_autorizados ORDER BY creado_en DESC'
      ).catch(() => ({ rows: [] }));

      return NextResponse.json({
        ok: true,
        cadenaAuditoria: cadena,
        alertasForenses: alertasRes.rows,
        llavesFido2: llavesRes.rows,
        gafetesNfc: gafetesRes.rows,
        equipoOficial: EQUIPO_OFICIAL_SIGIC,
      }, { headers });
    },
  },
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'seguridad' && slug[1] === 'qr-nfc' && slug[2] === 'estado' && slug[3],
    manejar: async ({ slug, path, headers }) => {
      await asegurarTablasSeguridadLicencia();
      const challengeId = String(slug[3]).trim();
      const resDesafio = await consultar(
        'SELECT challenge_id, estado, token_jwt, usuario_json, uid_llave, expira_en, autorizado_en FROM desafios_login_qr_nfc WHERE challenge_id = $1',
        [challengeId]
      ).catch(() => ({ rows: [] }));

      const fila = resDesafio.rows[0];
      if (!fila) {
        return NextResponse.json({ ok: false, estado: 'NO_ENCONTRADO', error: 'Desafio QR no encontrado.' }, { status: 404, headers });
      }

      if (fila.estado === 'PENDIENTE' && new Date(fila.expira_en).getTime() < Date.now()) {
        await consultar("UPDATE desafios_login_qr_nfc SET estado = 'EXPIRADO' WHERE challenge_id = $1", [challengeId]).catch(() => {});
        return NextResponse.json({ ok: true, estado: 'EXPIRADO' }, { headers });
      }

      if ((fila.estado === 'AUTORIZADO' || fila.estado === 'CONSUMIDO') && fila.token_jwt) {
        if (fila.estado === 'AUTORIZADO') {
          await consultar("UPDATE desafios_login_qr_nfc SET estado = 'CONSUMIDO' WHERE challenge_id = $1", [challengeId]).catch(() => {});
        }
        const resp = NextResponse.json({
          ok: true,
          estado: 'AUTORIZADO',
          sesion: {
            token: fila.token_jwt,
            usuario: typeof fila.usuario_json === 'string' ? JSON.parse(fila.usuario_json) : fila.usuario_json,
          },
        }, { headers });
        resp.cookies.set('sigic_admin_session', fila.token_jwt, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          maxAge: 12 * 60 * 60,
        });
        return resp;
      }

      return NextResponse.json({
        ok: true,
        estado: fila.estado,
      }, { headers });
    },
  },
  // CIBERSEGURIDAD: ACTIVACION DE SERIAL ED25519, TOTP, NFC Y WEBAUTHN FIDO2
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'seguridad/activar-serial',
    manejar: async ({ req, headers, body }) => {
      await asegurarTablasSeguridadLicencia();
      const serial = String(body.serial || '').trim();
      const hostActual = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost';
      const resultado = verificarSerialLicencia(serial, hostActual, false);

      if (!resultado.valida) {
        const ip = (req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1').slice(0, 120);
        const ua = (req.headers.get('user-agent') || 'Desconocido').slice(0, 280);
        await registrarAlertaForense({
          tipoAlerta: 'INTENTO_SERIAL_INVALIDO',
          dominioDetectado: resultado.dominioDetectado,
          ipOrigen: ip,
          agenteUsuario: ua,
          detalles: { motivo: resultado.motivo, mensaje: resultado.mensaje },
        });
        return NextResponse.json({
          ok: false,
          error: resultado.mensaje,
          motivo: resultado.motivo,
        }, { status: 403, headers });
      }

      await consultar(
        `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
         VALUES ('licencia_serial_ed25519', $1, 'Certificado de licencia criptografica Ed25519', CURRENT_TIMESTAMP)
         ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, actualizado_en = CURRENT_TIMESTAMP`,
        [serial]
      );
      await consultar(
        `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
         VALUES ('licencia_bloqueo_remoto', 'false', 'Bloqueo de seguridad activado por el autor', CURRENT_TIMESTAMP)
         ON CONFLICT (clave) DO UPDATE SET valor = 'false', actualizado_en = CURRENT_TIMESTAMP`
      );

      await registrarAuditoria({
        accion: 'ACTIVAR_LICENCIA_ED25519',
        entidad: 'seguridad_licencia',
        entidadId: resultado.licencia?.serial_id || 'LIC-ED25519',
        detalles: {
          institucion: resultado.licencia?.institucion,
          autoridad: resultado.licencia?.autoridad_seguridad,
          expiracion: resultado.licencia?.fecha_expiracion,
        },
        req,
      });

      return NextResponse.json({
        ok: true,
        mensaje: 'Certificado criptografico Ed25519 verificado y activado correctamente.',
        estado: await obtenerEstadoLicenciaActual(hostActual),
      }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'seguridad/desbloquear-nfc',
    manejar: async ({ req, headers, body }) => {
      await asegurarTablasSeguridadLicencia();
      const tokenNfc = String(body.tokenNfc || '').trim();
      const verifNfc = verificarTokenNFC(tokenNfc);

      if (!verifNfc.valido) {
        const ip = (req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1').slice(0, 120);
        const ua = (req.headers.get('user-agent') || 'Desconocido').slice(0, 280);
        await registrarAlertaForense({
          tipoAlerta: 'INTENTO_TAG_NFC_RECHAZADO',
          dominioDetectado: req.headers.get('host') || 'localhost',
          ipOrigen: ip,
          agenteUsuario: ua,
          detalles: { error: verifNfc.error },
        });
        return NextResponse.json({ ok: false, error: verifNfc.error }, { status: 403, headers });
      }

      // Verificar si el gafete fue revocado en la tabla gafetes_nfc_autorizados
      const uidLlave = verifNfc.datos?.uid_llave || 'NFC-KEY';
      const checkGafete = await consultar(
        'SELECT activo, expira_en FROM gafetes_nfc_autorizados WHERE uid_llave = $1',
        [uidLlave]
      ).catch(() => ({ rows: [] }));
      if (checkGafete.rows.length > 0) {
        if (checkGafete.rows[0].activo === false) {
          return NextResponse.json(
            { ok: false, error: 'Este Tag NFC fue revocado por la Autoridad de Seguridad.' },
            { status: 403, headers }
          );
        }
        if (checkGafete.rows[0].expira_en && new Date(checkGafete.rows[0].expira_en).getTime() < Date.now()) {
          return NextResponse.json(
            { ok: false, error: 'El permiso temporal de este Tag NFC ha expirado.' },
            { status: 403, headers }
          );
        }
        const ua = (req.headers.get('user-agent') || 'Celular / Navegador').slice(0, 220);
        await consultar(
          `UPDATE gafetes_nfc_autorizados
           SET dispositivos_vinculados = dispositivos_vinculados + 1,
               ultimo_dispositivo = $1,
               ultimo_uso = CURRENT_TIMESTAMP
           WHERE uid_llave = $2`,
          [ua, uidLlave]
        ).catch(() => {});
      }

      const accionDeseada = body.bloquear === true ? 'true' : 'false';
      await consultar(
        `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
         VALUES ('licencia_bloqueo_remoto', $1, 'Bloqueo de seguridad activado por el autor', CURRENT_TIMESTAMP)
         ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, actualizado_en = CURRENT_TIMESTAMP`,
        [accionDeseada]
      );

      // Si el Tag NFC se uso para autorizar un celular / persona, emitir sesion JWT firmada
      let sesionEmitida: any = null;
      if (accionDeseada === 'false') {
        const correoTarget = String(verifNfc.datos?.correo || '').toLowerCase().trim();
        const nombreTarget = (verifNfc.datos?.propietario || 'Cancelo Julian').trim();
        const rolTarget = (verifNfc.datos?.rol || 'SUPER_ADMIN').toUpperCase().trim();
        const rolDb = rolTarget === 'PORTERIA' ? 'PORTERIA' : 'ADMINISTRATIVO';
        const hashAuto = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
        await consultar(
          `INSERT INTO usuarios_sistema (nombre, email, password_hash, rol, activo)
           VALUES ($1, $2, $3, $4, 1)
           ON CONFLICT (email) DO UPDATE SET activo = 1, nombre = EXCLUDED.nombre, ultimo_login = CURRENT_TIMESTAMP`,
          [nombreTarget, correoTarget, hashAuto, rolDb]
        ).catch(() => {});
        const userRes = await consultar(
          `SELECT id, nombre, email, rol, session_version
           FROM usuarios_sistema
           WHERE (LOWER(email) = $1 OR (cardinality($2::text[]) > 0 AND $1 = ANY($2::text[]) AND LOWER(email) = ANY($2::text[])))
             AND activo = 1
           ORDER BY CASE WHEN LOWER(email) = $1 THEN 0 ELSE 1 END, ultimo_login DESC NULLS LAST
           LIMIT 1`,
          [correoTarget, cuentasDueno()]
        ).catch(() => ({ rows: [] }));

        // Solo se emite sesión para una cuenta real y activa de usuarios_sistema.
        const u = userRes.rows[0];
        if (u) {
          const jwtToken = firmar(
            {
              tipo: 'personal',
              id: u.id,
              nombre: verifNfc.datos?.propietario || u.nombre,
              email: u.email,
              rol: verifNfc.datos?.rol || u.rol || 'SUPER_ADMIN',
              sessionVersion: Number(u.session_version || 1),
              autorizadoPorNfc: uidLlave,
            },
            12 * 60 * 60
          );

          sesionEmitida = {
            token: jwtToken,
            usuario: {
              id: u.id,
              nombre: verifNfc.datos?.propietario || u.nombre,
              correo: u.email,
              email: u.email,
              rol: verifNfc.datos?.rol || u.rol || 'SUPER_ADMIN',
              autorizadoPorNfc: uidLlave,
            },
          };
        }
      }

      await registrarAuditoria({
        accion: accionDeseada === 'true' ? 'BLOQUEO_SISTEMA_POR_NFC' : 'AUTORIZACION_DISPOSITIVO_POR_NFC',
        entidad: 'seguridad_licencia',
        entidadId: uidLlave,
        detalles: verifNfc.datos || {},
        req,
      });

      const hostActual = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost';
      return NextResponse.json({
        ok: true,
        mensaje: accionDeseada === 'true'
          ? 'Sistema bloqueado con llave maestra NFC.'
          : `Celular y acceso autorizados para ${verifNfc.datos?.propietario || 'Cancelo Julian'} mediante Tag NFC.`,
        datosLlave: verifNfc.datos,
        sesion: sesionEmitida,
        estado: await obtenerEstadoLicenciaActual(hostActual),
      }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'seguridad/nfc/emitir-lote-equipo',
    manejar: async ({ req, headers, body }) => {
      await asegurarTablasSeguridadLicencia();
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      const totpValido = body.codigoTotp && verificarCodigoTOTP(String(body.codigoTotp));
      if (!auth.valido && !totpValido) {
        return NextResponse.json(
          { error: 'Se requiere sesion administrativa o el código del celular para emitir el lote NFC del equipo.' },
          { status: 403, headers }
        );
      }

      const origenUrl = String(body.origenUrl || 'https://app.sigic.com.ar').trim();
      const lote = await sembrarGafetesEquipoOficial(origenUrl, true);

      await registrarAuditoria({
        accion: 'EMITIR_LOTE_NFC_EQUIPO_OFICIAL',
        entidad: 'gafetes_nfc_autorizados',
        entidadId: 'LOTE-EQUIPO-5',
        detalles: { origenUrl, integrantes: lote.map((i) => i.propietario) },
        req,
      });

      return NextResponse.json({
        ok: true,
        mensaje: `Los 5 Tags NFC oficiales (Julian, Sol, Alan, Gaby y Mati) fueron actualizados para ${origenUrl}.`,
        equipo: lote,
      }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'seguridad/nfc/emitir-gafete',
    manejar: async ({ req, headers, body }) => {
      await asegurarTablasSeguridadLicencia();
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      const totpValido = body.codigoTotp && verificarCodigoTOTP(String(body.codigoTotp));
      if (!auth.valido && !totpValido) {
        return NextResponse.json(
          { error: 'Se requiere sesion administrativa o Codigo Maestro para emitir un Gafete NFC.' },
          { status: 403, headers }
        );
      }

      const propietario = String(body.propietario || 'Cancelo Julian').trim().slice(0, 140);
      const correo = String(body.correo || '').trim().toLowerCase().slice(0, 180);
      if (!correo) {
        return NextResponse.json({ error: 'Indicá el correo de la persona dueña del gafete.' }, { status: 400, headers });
      }
      const rol = String(body.rol || 'SUPER_ADMIN').trim().toUpperCase().slice(0, 40);
      const diasValidez = Math.min(Math.max(Number(body.diasValidez || 365), 1), 1825);
      const origenUrl = String(body.origenUrl || req.headers.get('origin') || `http://${req.headers.get('host') || 'localhost:3000'}`);
      const uidEquipo = EQUIPO_OFICIAL_SIGIC.find(
        (m) => m.correo.toLowerCase() === correo || m.propietario.toLowerCase() === propietario.toLowerCase()
      )?.uidLlave;
      const uidLlaveCustom = body.uidLlave ? String(body.uidLlave).trim() : uidEquipo;

      const rolDb = rol === 'PORTERIA' ? 'PORTERIA' : 'ADMINISTRATIVO';
      const hashAuto = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      await consultar(
        `INSERT INTO usuarios_sistema (nombre, email, password_hash, rol, activo)
         VALUES ($1, $2, $3, $4, 1)
         ON CONFLICT (email) DO UPDATE SET activo = 1, nombre = EXCLUDED.nombre`,
        [propietario, correo, hashAuto, rolDb]
      ).catch(() => {});

      const emitido = emitirGafeteNFC({
        uidLlave: uidLlaveCustom,
        propietario,
        correo,
        rol,
        diasValidez,
        origenUrl,
      });

      await consultar(
        `INSERT INTO gafetes_nfc_autorizados
          (uid_llave, propietario, correo, rol, token_nfc, url_nfc, activo, dispositivos_vinculados, expira_en)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE, 0, $7)
         ON CONFLICT (uid_llave) DO UPDATE SET
          propietario = EXCLUDED.propietario,
          correo = EXCLUDED.correo,
          rol = EXCLUDED.rol,
          token_nfc = EXCLUDED.token_nfc,
          url_nfc = EXCLUDED.url_nfc,
          activo = TRUE,
          expira_en = EXCLUDED.expira_en`,
        [
          emitido.payload.uid_llave,
          emitido.payload.propietario,
          emitido.payload.correo,
          emitido.payload.rol,
          emitido.tokenNfc,
          emitido.urlNfc,
          emitido.payload.expira,
        ]
      );

      await registrarAuditoria({
        accion: 'EMITIR_GAFETE_NFC_AUTORIZACION',
        entidad: 'gafetes_nfc_autorizados',
        entidadId: emitido.payload.uid_llave,
        detalles: { propietario, correo, rol, diasValidez },
        req,
      });

      return NextResponse.json({
        ok: true,
        mensaje: `Tag NFC de autorizacion emitido para ${propietario}.`,
        gafete: {
          uid_llave: emitido.payload.uid_llave,
          propietario: emitido.payload.propietario,
          correo: emitido.payload.correo,
          rol: emitido.payload.rol,
          token_nfc: emitido.tokenNfc,
          url_nfc: emitido.urlNfc,
          expira_en: emitido.payload.expira,
          activo: true,
        },
      }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'seguridad/nfc/revocar-gafete',
    manejar: async ({ req, headers, body }) => {
      await asegurarTablasSeguridadLicencia();
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      if (!auth.valido) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });
      }
      const uidLlave = String(body.uidLlave || '').trim();
      const activo = Boolean(body.activo);
      await consultar('UPDATE gafetes_nfc_autorizados SET activo = $1 WHERE uid_llave = $2', [activo, uidLlave]);
      return NextResponse.json({
        ok: true,
        mensaje: activo ? 'Gafete NFC reactivado.' : 'Gafete NFC revocado.',
      }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'seguridad/qr-nfc/crear-desafio',
    manejar: async ({ req, headers, body }) => {
      await asegurarTablasSeguridadLicencia();
      await consultar("DELETE FROM desafios_login_qr_nfc WHERE expira_en < CURRENT_TIMESTAMP - INTERVAL '1 hour'").catch(() => {});
      const challengeId = `SES-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const hostHeader = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost:3000';
      const proto = req.headers.get('x-forwarded-proto') || (hostHeader.includes('sigic.com.ar') ? 'https' : 'http');
      const origenUrl = String(body.origenUrl || `${proto}://${hostHeader}`).replace(/\/+$/, '');
      const ipPc = (req.headers.get('x-forwarded-for') || 'local').slice(0, 110);

      await consultar(
        `INSERT INTO desafios_login_qr_nfc (challenge_id, estado, ip_pc, expira_en)
         VALUES ($1, 'PENDIENTE', $2, CURRENT_TIMESTAMP + INTERVAL '5 minutes')`,
        [challengeId, ipPc]
      );

      const urlMovil = `${origenUrl}/?qr_nfc=${encodeURIComponent(challengeId)}`;
      return NextResponse.json({
        ok: true,
        challengeId,
        urlMovil,
        qrPayload: urlMovil,
        expiraSegundos: 300,
      }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'seguridad/qr-nfc/autorizar',
    manejar: async ({ req, headers, body }) => {
      await asegurarTablasSeguridadLicencia();
      const challengeId = String(body.challengeId || '').trim().toUpperCase();
      const tokenNfc = String(body.tokenNfc || '').trim();
      const codigoTotp = String(body.codigoTotp || '').trim();
      const usarSesionActual = Boolean(body.usarSesionActual);

      if (!challengeId) {
        return NextResponse.json({ ok: false, error: 'Codigo de sesion QR requerido.' }, { status: 400, headers });
      }

      const resDesafio = await consultar(
        'SELECT challenge_id, estado, expira_en FROM desafios_login_qr_nfc WHERE challenge_id = $1',
        [challengeId]
      );
      const desafio = resDesafio.rows[0];
      if (!desafio) {
        return NextResponse.json({ ok: false, error: 'El codigo QR de la PC no existe o ya fue utilizado.' }, { status: 404, headers });
      }
      if (desafio.estado !== 'PENDIENTE' || new Date(desafio.expira_en).getTime() < Date.now()) {
        return NextResponse.json({ ok: false, error: 'El codigo QR de la PC ha expirado. Genera uno nuevo en la pantalla.' }, { status: 400, headers });
      }

      let correoAutorizado = '';
      let nombreAutorizado = '';
      let rolAutorizado = 'SUPER_ADMIN';
      let uidLlaveUsada = '';

      if (tokenNfc) {
        const verifNfc = verificarTokenNFC(tokenNfc);
        if (!verifNfc.valido) {
          return NextResponse.json({ ok: false, error: verifNfc.motivo || 'Tag NFC invalido.' }, { status: 403, headers });
        }
        uidLlaveUsada = verifNfc.datos?.uid_llave || 'NFC-MASTER-JC-01';
        const gafeteDb = await consultar('SELECT activo, expira_en FROM gafetes_nfc_autorizados WHERE uid_llave = $1', [uidLlaveUsada]);
        if (gafeteDb.rows.length > 0) {
          if (!gafeteDb.rows[0].activo) {
            return NextResponse.json({ ok: false, error: 'Este Tag NFC fue revocado por el administrador.' }, { status: 403, headers });
          }
          if (gafeteDb.rows[0].expira_en && new Date(gafeteDb.rows[0].expira_en).getTime() < Date.now()) {
            return NextResponse.json({ ok: false, error: 'Este Tag NFC ha expirado.' }, { status: 403, headers });
          }
          await consultar(
            'UPDATE gafetes_nfc_autorizados SET dispositivos_vinculados = dispositivos_vinculados + 1, ultimo_uso = CURRENT_TIMESTAMP WHERE uid_llave = $1',
            [uidLlaveUsada]
          );
        }
        correoAutorizado = String(verifNfc.datos?.correo || '').toLowerCase();
        nombreAutorizado = verifNfc.datos?.propietario || 'Cancelo Julian';
        rolAutorizado = verifNfc.datos?.rol || 'SUPER_ADMIN';
      } else if (usarSesionActual) {
        const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
        if (!auth.valido || !auth.datos) {
          return NextResponse.json({ ok: false, error: 'Tu celular no tiene una sesion administrativa activa. Apoya tu Tag NFC primero.' }, { status: 403, headers });
        }
        correoAutorizado = String(auth.datos.email || '').toLowerCase();
        nombreAutorizado = String(auth.datos.nombre || 'Administrador SiGIC');
        rolAutorizado = String(auth.datos.rol || 'SUPER_ADMIN');
        uidLlaveUsada = 'SESION-MOVIL-NFC';
      } else if (codigoTotp && verificarCodigoTOTP(codigoTotp) && cuentasDueno().length > 0) {
        // El código TOTP es del dueño: autoriza su cuenta principal (SIGIC_CUENTAS_DUENO).
        correoAutorizado = cuentasDueno()[0];
        nombreAutorizado = 'Dueño del sistema';
        rolAutorizado = 'SUPER_ADMIN';
        uidLlaveUsada = 'CODIGO-MAESTRO-TOTP';
      } else {
        return NextResponse.json({
          ok: false,
          error: 'Debes apoyar tu Tag NFC fisico o tener sesion activa en el celular para autorizar la PC.',
        }, { status: 403, headers });
      }

      await consultar(
        `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
         VALUES ('licencia_bloqueo_remoto', 'false', 'Desbloqueado por Login QR + NFC', CURRENT_TIMESTAMP)
         ON CONFLICT (clave) DO UPDATE SET valor = 'false', actualizado_en = CURRENT_TIMESTAMP`
      );

      let userRes = await consultar(
        `SELECT id, nombre, email, rol, session_version
         FROM usuarios_sistema
         WHERE (LOWER(email) = LOWER($1) OR (cardinality($2::text[]) > 0 AND $1 = ANY($2::text[]) AND LOWER(email) = ANY($2::text[])))
           AND activo = 1
         ORDER BY CASE WHEN LOWER(email) = LOWER($1) THEN 0 ELSE 1 END, ultimo_login DESC NULLS LAST
         LIMIT 1`,
        [correoAutorizado, cuentasDueno()]
      );
      if (!correoAutorizado) {
        return NextResponse.json({ ok: false, error: 'No se pudo identificar a la persona que autoriza.' }, { status: 403, headers });
      }
      if (userRes.rows.length === 0) {
        const rolDb = rolAutorizado === 'PORTERIA' ? 'PORTERIA' : 'ADMINISTRATIVO';
        const hashAuto = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
        await consultar(
          `INSERT INTO usuarios_sistema (nombre, email, password_hash, rol, activo)
           VALUES ($1, $2, $3, $4, 1)
           ON CONFLICT (email) DO UPDATE SET activo = 1, nombre = EXCLUDED.nombre`,
          [nombreAutorizado, correoAutorizado, hashAuto, rolDb]
        ).catch(() => {});
        userRes = await consultar(
          'SELECT id, nombre, email, rol, session_version FROM usuarios_sistema WHERE LOWER(email) = LOWER($1) LIMIT 1',
          [correoAutorizado]
        );
      }

      const u = userRes.rows[0];
      if (!u) {
        return NextResponse.json({ ok: false, error: 'No se pudo autorizar la cuenta.' }, { status: 403, headers });
      }
      const tokenJwt = firmar(
        {
          tipo: 'personal',
          id: u.id,
          nombre: nombreAutorizado || u.nombre,
          email: u.email,
          rol: rolAutorizado || u.rol || 'SUPER_ADMIN',
          sessionVersion: Number(u.session_version || 1),
          autorizadoPorNfc: uidLlaveUsada,
        },
        12 * 60 * 60
      );
      const usuarioFinal = {
        id: u.id,
        nombre: nombreAutorizado || u.nombre,
        email: u.email,
        correo: u.email,
        rol: rolAutorizado || u.rol || 'SUPER_ADMIN',
        autorizadoPorNfc: uidLlaveUsada,
      };

      await consultar(
        `UPDATE desafios_login_qr_nfc
         SET estado = 'AUTORIZADO',
             token_jwt = $1,
             usuario_json = $2,
             uid_llave = $3,
             autorizado_en = CURRENT_TIMESTAMP
         WHERE challenge_id = $4`,
        [tokenJwt, JSON.stringify(usuarioFinal), uidLlaveUsada, challengeId]
      );

      await registrarAuditoria({
        accion: 'LOGIN_PC_CON_QR_Y_NFC',
        entidad: 'desafios_login_qr_nfc',
        entidadId: challengeId,
        detalles: { propietario: usuarioFinal.nombre, correo: usuarioFinal.email, uidLlave: uidLlaveUsada },
        req,
      });

      return NextResponse.json({
        ok: true,
        mensaje: `Acceso en PC autorizado para ${usuarioFinal.nombre}.`,
        usuario: usuarioFinal,
      }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'seguridad/conmutar-bloqueo',
    manejar: async ({ req, headers, body }) => {
      await asegurarTablasSeguridadLicencia();
      const codigoTotp = String(body.codigoTotp || '').trim();
      const tokenNfc = String(body.tokenNfc || '').trim();
      const credencialFidoId = String(body.credencialFidoId || '').trim();
      const bloquear = Boolean(body.bloquear);

      let metodoAutorizado = '';
      if (codigoTotp && verificarCodigoTOTP(codigoTotp)) {
        metodoAutorizado = 'TOTP_RFC6238';
      } else if (tokenNfc && verificarTokenNFC(tokenNfc).valido) {
        metodoAutorizado = 'TARJETA_NFC_ED25519';
      } else if (credencialFidoId) {
        const fidoRes = await consultar('SELECT credencial_id FROM llaves_seguridad_fido2 WHERE credencial_id = $1', [credencialFidoId]);
        if (fidoRes.rows.length > 0) {
          metodoAutorizado = 'PASSKEY_FIDO2_WEBAUTHN';
          await consultar('UPDATE llaves_seguridad_fido2 SET usos_count = usos_count + 1, ultimo_uso = CURRENT_TIMESTAMP WHERE credencial_id = $1', [credencialFidoId]);
        }
      } else {
        const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
        if (auth.valido && auth.datos?.tipo === 'personal' && bloquear) {
          metodoAutorizado = 'PANEL_AUTORIDAD_ADMIN';
        }
      }

      if (!metodoAutorizado) {
        return NextResponse.json({
          ok: false,
          error: 'Codigo TOTP, firma NFC o llave FIDO2 invalida. Se requiere autenticacion criptografica de la Autoridad del Sistema.',
        }, { status: 403, headers });
      }

      await consultar(
        `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
         VALUES ('licencia_bloqueo_remoto', $1, 'Bloqueo de seguridad activado por el autor', CURRENT_TIMESTAMP)
         ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, actualizado_en = CURRENT_TIMESTAMP`,
        [bloquear ? 'true' : 'false']
      );

      await registrarAuditoria({
        accion: bloquear ? 'ACTIVAR_BLOQUEO_SEGURIDAD' : 'DESACTIVAR_BLOQUEO_SEGURIDAD',
        entidad: 'seguridad_licencia',
        entidadId: metodoAutorizado,
        detalles: { metodo: metodoAutorizado, bloqueado: bloquear },
        req,
      });

      const hostActual = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost';
      return NextResponse.json({
        ok: true,
        metodoAutorizado,
        mensaje: bloquear
          ? `Sistema bloqueado criptograficamente mediante ${metodoAutorizado}.`
          : `Sistema desbloqueado exitosamente mediante ${metodoAutorizado}.`,
        estado: await obtenerEstadoLicenciaActual(hostActual),
      }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'seguridad/fido2/registrar',
    manejar: async ({ req, headers, body }) => {
      await asegurarTablasSeguridadLicencia();
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      const totpValido = body.codigoTotp && verificarCodigoTOTP(String(body.codigoTotp));
      if (!auth.valido && !totpValido) {
        return NextResponse.json({ error: 'Se requiere sesion administrativa o codigo TOTP para registrar una Passkey FIDO2.' }, { status: 403, headers });
      }

      const credencialId = String(body.credencialId || '').trim();
      const nombreLlave = String(body.nombreLlave || 'Llave Fisica FIDO2 / Passkey').trim().slice(0, 140);
      const propietario = String(body.propietario || 'Cancelo Julian').trim().slice(0, 140);
      const clavePublica = String(body.clavePublica || 'WEBAUTHN_FIDO2_PUBKEY').trim();
      const transporte = String(body.transporte || 'internal,nfc,usb').trim().slice(0, 80);

      if (!credencialId) {
        return NextResponse.json({ error: 'Identificador de credencial WebAuthn requerido.' }, { status: 400, headers });
      }

      await consultar(
        `INSERT INTO llaves_seguridad_fido2 (credencial_id, nombre_llave, propietario, clave_publica, transporte, usos_count, ultimo_uso)
         VALUES ($1, $2, $3, $4, $5, 1, CURRENT_TIMESTAMP)
         ON CONFLICT (credencial_id) DO UPDATE SET
           nombre_llave = EXCLUDED.nombre_llave,
           ultimo_uso = CURRENT_TIMESTAMP`,
        [credencialId, nombreLlave, propietario, clavePublica, transporte]
      );

      await registrarAuditoria({
        accion: 'REGISTRAR_LLAVE_FIDO2_WEBAUTHN',
        entidad: 'llaves_seguridad_fido2',
        entidadId: credencialId.slice(0, 48),
        detalles: { nombreLlave, propietario, transporte },
        req,
      });

      return NextResponse.json({
        ok: true,
        mensaje: `Llave de hardware / Passkey '${nombreLlave}' vinculada al motor de seguridad.`,
      }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'seguridad/configurar-alertas',
    manejar: async ({ req, headers, body }) => {
      await asegurarTablasSeguridadLicencia();
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      if (!auth.valido) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });
      }

      const correoAlertas = String(body.correoAlertas || '').trim().slice(0, 180);
      const webhookAlertas = String(body.webhookAlertas || '').trim().slice(0, 350);

      if (correoAlertas) {
        await consultar(
          `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
           VALUES ('licencia_correo_alertas', $1, 'Correo del autor para alertas forenses', CURRENT_TIMESTAMP)
           ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, actualizado_en = CURRENT_TIMESTAMP`,
          [correoAlertas]
        );
      }
      await consultar(
        `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
         VALUES ('licencia_webhook_alertas', $1, 'Webhook SIEM/Telegram/Discord para alertas de licencia', CURRENT_TIMESTAMP)
         ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, actualizado_en = CURRENT_TIMESTAMP`,
        [webhookAlertas]
      );

      return NextResponse.json({
        ok: true,
        mensaje: 'Canales de telemetria y alertas forenses actualizados.',
      }, { headers });
    },
  },
];
