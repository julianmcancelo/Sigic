// Rutas de la API: Seguridad: licenciamiento Ed25519 y custodia de propiedad intelectual.
// Dividido de seguridad.ts sin cambiar la lógica (ver BITACORA.md, entrada 43). El orden de las rutas se conserva.
import { NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_LECTURA } from '@/servidor/autenticacion/verificar-sesion';
import { verificarIntegridadCadenaAuditoria } from '@/servidor/auditoria/auditoria';
import { obtenerEstadoLicenciaActual, obtenerUriProvisionamientoTOTP, EQUIPO_OFICIAL_SIGIC, registrarAlertaForense, asegurarTablasSeguridadLicencia, CLAVE_PUBLICA_ED25519_PEM } from '@/servidor/seguridad/licencia';
import { esCuentaDueno } from '@/servidor/seguridad/cuentas-dueno';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasSeguridadLicencia: Ruta[] = [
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
];
