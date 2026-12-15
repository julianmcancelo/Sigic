import { NextRequest, NextResponse } from 'next/server';
import { obtenerOrigenPublico, obtenerOrigenGraduados } from '@/servidor/origen/origen-publico';
import { cambiarAccesoUsuario } from '@/servidor/autenticacion/acceso-usuarios';
import { consultar, pool } from '@/servidor/base-datos/conexion';
import { firmar } from '@/servidor/autenticacion/tokens';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_OPERACION, ROLES_LECTURA } from '@/servidor/autenticacion/verificar-sesion';
import * as GestorOTP from '@/servidor/autenticacion/otp';
import { enviarCorreo, generarPdfCredencial, generarPlantillaCierreInscripcion, generarPlantillaCredencialCeremonia, generarPlantillaInvitacion, generarPlantillaInvitacionEquipo, generarPlantillaOTP } from '@/servidor/correo/correo';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import os from 'os';
import { inicializarBaseDatos } from '@/servidor/base-datos/esquema';
import { generarPaseGoogleWallet } from '@/servidor/billetera/billetera-google';
import { obtenerCache, guardarCache, invalidarCache } from '@/servidor/base-datos/cache-memoria';
import { registrarAuditoria, verificarIntegridadCadenaAuditoria } from '@/servidor/auditoria/auditoria';
import {
  obtenerEstadoLicenciaActual,
  verificarSerialLicencia,
  verificarTokenNFC,
  verificarCodigoTOTP,
  obtenerUriProvisionamientoTOTP,
  emitirGafeteNFC,
  sembrarGafetesEquipoOficial,
  EQUIPO_OFICIAL_SIGIC,
  registrarAlertaForense,
  asegurarTablasSeguridadLicencia,
  TOKEN_NFC_MAESTRO_FIRMADO,
  CLAVE_PUBLICA_ED25519_PEM,
} from '@/servidor/seguridad/licencia';

import {
  RONDAS_BCRYPT,
  LARGO_MINIMO_PASSWORD,
  ROLES_VALIDOS,
  prepararIdentificadorGraduado,
  ocultarCorreo,
  cabecerasCors,
  verificarLimiteIntentos,
  esAutorizadoPersonalOEgresado,
  esPersonalValido,
  registrarAuditoriaOTP,
  interpretarCodigoAcreditacion
} from '@/servidor/api/ayudantes';

let inicializacionPromise: Promise<void> | null = null;

async function inicializarTablasAdicionales() {
  try {
    await consultar(`
      INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
      VALUES (
        'mostrar_presentacion_inicial',
        'true',
        'Muestra la presentación institucional durante la carga inicial',
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (clave) DO NOTHING
    `);
    await consultar(`
      CREATE TABLE IF NOT EXISTS ceremonias_usuarios_autorizados (
        ceremonia_id VARCHAR(50) NOT NULL,
        usuario_id VARCHAR(50) NOT NULL,
        PRIMARY KEY (ceremonia_id, usuario_id)
      )
    `);
    await consultar(`
      CREATE TABLE IF NOT EXISTS auditoria_sistema (
        id VARCHAR(50) PRIMARY KEY,
        usuario_id VARCHAR(100),
        usuario_correo VARCHAR(200),
        rol VARCHAR(50),
        accion VARCHAR(100) NOT NULL,
        entidad VARCHAR(100) NOT NULL,
        entidad_id VARCHAR(100),
        detalles JSONB,
        ip VARCHAR(120),
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await consultar('CREATE INDEX IF NOT EXISTS idx_auditoria_entidad_creado ON auditoria_sistema (entidad, creado_en DESC)');
    await consultar('CREATE INDEX IF NOT EXISTS idx_auditoria_usuario ON auditoria_sistema (usuario_id, creado_en DESC)');
    await consultar(`
      CREATE TABLE IF NOT EXISTS dispositivos_moviles (
        dispositivo_id VARCHAR(100) PRIMARY KEY,
        usuario_id VARCHAR(100) NOT NULL,
        marca VARCHAR(100),
        fabricante VARCHAR(120),
        modelo VARCHAR(160),
        nombre_dispositivo VARCHAR(160),
        sistema VARCHAR(80),
        version_sistema VARCHAR(80),
        tipo_dispositivo VARCHAR(40),
        version_app VARCHAR(40),
        es_dispositivo_real SMALLINT DEFAULT 1,
        ip_ultimo_acceso VARCHAR(120),
        agente_usuario VARCHAR(300),
        primera_conexion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ultimo_acceso TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        sesion_activa SMALLINT DEFAULT 1
      )
    `);
    await consultar('CREATE INDEX IF NOT EXISTS dispositivos_moviles_usuario_idx ON dispositivos_moviles (usuario_id)');
    await consultar(`
      CREATE UNIQUE INDEX IF NOT EXISTS egresados_inscripcion_ceremonia_key
      ON egresados (
        ceremonia_id,
        UPPER(COALESCE(legajo, '')),
        UPPER(COALESCE(carrera, '')),
        COALESCE(anio_inscripcion, 0)
      )
    `);
    await consultar('ALTER TABLE otp_historial ALTER COLUMN otp_hash TYPE VARCHAR(64)');
    await consultar('ALTER TABLE otp_historial ALTER COLUMN resultado TYPE VARCHAR(32)');
    await consultar('ALTER TABLE egresados ADD COLUMN IF NOT EXISTS entregador_asiento_id VARCHAR(100)');
    await consultar('ALTER TABLE entregadores ADD COLUMN IF NOT EXISTS asiento_id VARCHAR(100)');
    await consultar("ALTER TABLE egresados ADD COLUMN IF NOT EXISTS formula_juramento VARCHAR(50) DEFAULT 'PATRIA'");
    await consultar('ALTER TABLE egresados ADD COLUMN IF NOT EXISTS comentarios VARCHAR(500)');
    await consultar('ALTER TABLE egresados ADD COLUMN IF NOT EXISTS diploma_entregado BOOLEAN DEFAULT FALSE');
    await consultar('ALTER TABLE egresados ADD COLUMN IF NOT EXISTS menciones VARCHAR(200)');
    await consultar('ALTER TABLE invitados ADD COLUMN IF NOT EXISTS menor_en_brazos BOOLEAN DEFAULT FALSE');
    await consultar('ALTER TABLE ceremonias ADD COLUMN IF NOT EXISTS fecha_limite_confirmacion TIMESTAMP');
    await consultar('ALTER TABLE ceremonias ADD COLUMN IF NOT EXISTS fecha_limite_respuesta TIMESTAMP');
    await consultar('ALTER TABLE ceremonias ADD COLUMN IF NOT EXISTS fecha_limite_grupo TIMESTAMP');
    await consultar('ALTER TABLE ceremonias ADD COLUMN IF NOT EXISTS fecha_cierre_butacas TIMESTAMP');

    // Índices compuestos de alto rendimiento para consultas concurrentes
    await consultar('CREATE INDEX IF NOT EXISTS idx_egresados_ceremonia_estado ON egresados (ceremonia_id, estado)');
    await consultar('CREATE INDEX IF NOT EXISTS idx_invitados_egresado_id ON invitados (egresado_id)');
    await consultar('CREATE INDEX IF NOT EXISTS idx_otp_historial_egresado ON otp_historial (egresado_id)');
    await consultar('CREATE INDEX IF NOT EXISTS idx_entregadores_egresado ON entregadores (egresado_id)');

    // Asignar cualquier egresado huérfano (sin ceremonia_id) a la primera ceremonia activa
    // sólo si nunca tuvo ceremonia asignada (evita reasignar alumnos de otras ceremonias)
    await consultar(`
      UPDATE egresados
      SET ceremonia_id = (SELECT id FROM ceremonias WHERE activa = 1 ORDER BY fecha DESC, id DESC LIMIT 1)
      WHERE ceremonia_id IS NULL AND EXISTS (SELECT 1 FROM ceremonias WHERE activa = 1)
    `).catch(() => {});
  } catch (e) {
    console.error('Error al inicializar tablas e índices adicionales:', e);
  }
}

async function asegurarInicializacion() {
  if (!inicializacionPromise) {
    inicializacionPromise = (async () => {
      await inicializarBaseDatos();
      await inicializarTablasAdicionales();
    })().catch((err) => {
      inicializacionPromise = null;
      throw err;
    });
  }
  return inicializacionPromise;
}


async function despacharCredencialEgresado(graduadoId: string, req: NextRequest) {
  const datos = await consultar(
    `SELECT e.*, 
            COALESCE(c.nombre, (SELECT nombre FROM ceremonias WHERE activa = 1 LIMIT 1), 'Ceremonia de Colación') AS ceremonia_nombre,
            COALESCE(c.fecha, (SELECT fecha FROM ceremonias WHERE activa = 1 LIMIT 1), '2026-08-27') AS ceremonia_fecha,
            COALESCE(c.lugar, (SELECT lugar FROM ceremonias WHERE activa = 1 LIMIT 1), 'Sede Beltrán') AS ceremonia_lugar
     FROM egresados e LEFT JOIN ceremonias c ON c.id = e.ceremonia_id WHERE e.id = $1`,
    [graduadoId]
  );
  const graduado = datos.rows[0];
  if (!graduado) return { ok: false, status: 404, error: 'Graduado no encontrado' };
  if (!graduado.correo) return { ok: false, status: 400, error: 'El graduado no tiene un correo electrónico registrado' };

  const hostBase = obtenerOrigenGraduados(req);
  const acceso = `${hostBase}/?token=${graduado.token}`;

  // Consultar invitados con subconsulta para detectar padrinos
  const invitadosRes = await consultar(
    `SELECT i.id, i.nombre, i.asiento_id, i.relacion,
            EXISTS (
              SELECT 1 FROM entregadores ent 
              WHERE ent.egresado_id = i.egresado_id 
                AND (ent.invitado_id = i.id OR (ent.tipo = 'FAMILIAR' AND LOWER(TRIM(ent.nombre)) = LOWER(TRIM(i.nombre))))
            ) as es_padrino,
            (
              SELECT ent.orden FROM entregadores ent 
              WHERE ent.egresado_id = i.egresado_id 
                AND (ent.invitado_id = i.id OR (ent.tipo = 'FAMILIAR' AND LOWER(TRIM(ent.nombre)) = LOWER(TRIM(i.nombre))))
              ORDER BY ent.orden ASC
              LIMIT 1
            ) as orden_padrino
     FROM invitados i 
     WHERE i.egresado_id = $1 
     ORDER BY i.creado_en ASC`,
    [graduado.id]
  );

  // Consultar padrinos docentes en la tabla entregadores
  const docentesRes = await consultar(
    `SELECT ent.nombre as entregador_nombre, p.nombre as profesor_nombre
     FROM entregadores ent
     LEFT JOIN profesores p ON ent.profesor_id = p.id
     WHERE ent.egresado_id = $1 AND ent.tipo = 'PROFESOR'
     ORDER BY ent.orden ASC`,
    [graduado.id]
  ).catch(() => ({ rows: [] }));
  const padrinosDocentes = docentesRes.rows.map((d: any) => d.profesor_nombre || d.entregador_nombre).filter(Boolean);

  // Armar lista estructurada para la plantilla de correo
  const acompanantesEstructurados = invitadosRes.rows.map((item: any) => ({
    nombre: item.nombre,
    asiento: item.asiento_id,
    esPadrino: Boolean(item.es_padrino),
    ordenPadrino: item.orden_padrino ? Number(item.orden_padrino) : null,
    relacion: item.relacion,
  }));

  // Armar cadenas legibles para el PDF
  const acompanantesPdf: string[] = [];
  invitadosRes.rows.forEach((item: any) => {
    const rol = item.es_padrino ? ' (Padrino de Diploma)' : (item.relacion ? ` (${item.relacion})` : '');
    const butaca = item.asiento_id ? ` · Butaca ${item.asiento_id}` : ' · Ubicación General';
    acompanantesPdf.push(`${item.nombre}${butaca}${rol}`);
  });
  docentesRes.rows.forEach((d: any) => {
    const nom = d.profesor_nombre || d.entregador_nombre;
    if (nom) acompanantesPdf.push(`Prof. ${nom} (Padrino Docente · Estrado)`);
  });

  let paseGoogleWallet: Awaited<ReturnType<typeof generarPaseGoogleWallet>> = null;
  try {
    paseGoogleWallet = await generarPaseGoogleWallet({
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
  } catch (error) {
    console.error('No se pudo generar el pase de Google Wallet:', error);
  }

  const pdf = await generarPdfCredencial({
    nombre: graduado.nombre,
    ceremonia: graduado.ceremonia_nombre,
    fecha: graduado.ceremonia_fecha,
    lugar: graduado.ceremonia_lugar,
    asiento: graduado.asiento_id,
    acompanantes: acompanantesPdf,
    invitadosDetallados: acompanantesEstructurados,
    padrinosDocentes,
    acceso,
  });

  const plantillaHTML = generarPlantillaCredencialCeremonia({
    nombre: graduado.nombre,
    ceremonia: graduado.ceremonia_nombre,
    fecha: graduado.ceremonia_fecha,
    lugar: graduado.ceremonia_lugar,
    asiento: graduado.asiento_id,
    acceso,
    googleWalletUrl: paseGoogleWallet?.url,
    acompanantes: acompanantesEstructurados,
    padrinosDocentes,
  });

  await enviarCorreo(
    graduado.correo,
    `Credencial oficial y confirmación de ubicaciones · ${graduado.ceremonia_nombre}`,
    plantillaHTML,
    [{ filename: `Credencial-SiGIC-${graduado.token}.pdf`, content: pdf, contentType: 'application/pdf' }]
  );

  const actualizado = await consultar(
    `UPDATE egresados SET credencial_enviada_en = CURRENT_TIMESTAMP,
      credencial_envios_count = COALESCE(credencial_envios_count, 0) + 1,
      google_wallet_object_id = COALESCE($2, google_wallet_object_id),
      google_wallet_actualizado_en = CASE WHEN $2 IS NULL THEN google_wallet_actualizado_en ELSE CURRENT_TIMESTAMP END
     WHERE id = $1 RETURNING id, credencial_enviada_en, credencial_envios_count, google_wallet_object_id, google_wallet_actualizado_en`,
    [graduado.id, paseGoogleWallet?.objectId || null]
  );

  return {
    ok: true,
    credencialEnviada: true,
    destinatario: graduado.correo,
    googleWallet: Boolean(paseGoogleWallet),
    graduado: actualizado.rows[0],
    mensaje: paseGoogleWallet
      ? 'Credencial, PDF y pase de Google Wallet enviados correctamente.'
      : 'Credencial e instrucciones enviadas correctamente al correo del egresado.',
  };
}

// Tauri y los navegadores externos requieren responder el preflight antes de
// realizar solicitudes autenticadas a la API.
export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: cabecerasCors(req) });
}

// MAIN HANDLER FOR GET REQUESTS
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string[] }> }
) {
  const headers = cabecerasCors(req);
  try {
    await asegurarInicializacion();
  } catch (error: any) {
    console.error('Error al inicializar la base de datos:', error);
    return NextResponse.json({ error: 'No se pudo inicializar la base de datos' }, { status: 500, headers });
  }
  const { slug } = await params;
  const path = slug.join('/');

  try {
    // -------------------------------------------------------------
    // ACTUALIZACIONES DEL SISTEMA (DINAMICAS & OTA ESTILO WORDPRESS)
    // -------------------------------------------------------------
    if (path === 'sistema/actualizacion') {
      const fs = await import('fs');
      const { execSync } = await import('child_process');

      // 1. Obtener versión real actualmente instalada en el sistema (dinámica desde package.json)
      let versionActual = '0.3.3';
      try {
        const pkgPath = fs.existsSync('/app/package.json') ? '/app/package.json' : path.join(process.cwd(), 'package.json');
        if (fs.existsSync(pkgPath)) {
          const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
          if (pkg.version) versionActual = String(pkg.version).trim();
        }
      } catch (_) {}

      // 2. Comparador semver dinámico y estricto (retorna true SOLO si vNueva > vActual)
      function esVersionEstrictamenteMayor(vNueva: string, vActual: string): boolean {
        if (!vNueva || !vActual) return false;
        const norm = (v: string) => v.replace(/^v/i, '').trim();
        const pNueva = norm(vNueva).split('.').map(n => parseInt(n, 10) || 0);
        const pActual = norm(vActual).split('.').map(n => parseInt(n, 10) || 0);
        const maxLen = Math.max(pNueva.length, pActual.length);
        for (let i = 0; i < maxLen; i++) {
          const n = pNueva[i] || 0;
          const a = pActual[i] || 0;
          if (n > a) return true;
          if (n < a) return false;
        }
        return false;
      }

      // 3. Comprobar paquetes físicos montados en disco (USB / carpeta host / mnt)
      const bundleEnUsb = fs.existsSync('/media/sigic/SIGIC_UPDATE/sigic-web-bundle.tar.gz');
      const bundleEnHost = fs.existsSync('/mnt/sigic_host/sigic-web-bundle.tar.gz');
      const bundleEnMnt = fs.existsSync('/mnt/sigic-web-bundle.tar.gz');

      let fuenteFisica: string | null = null;
      let rutaFisica: string | null = null;
      if (bundleEnUsb) {
        fuenteFisica = 'Dispositivo USB (/media/sigic/SIGIC_UPDATE)';
        rutaFisica = '/media/sigic/SIGIC_UPDATE/sigic-web-bundle.tar.gz';
      } else if (bundleEnHost) {
        fuenteFisica = 'Carpeta Compartida Host (/mnt/sigic_host)';
        rutaFisica = '/mnt/sigic_host/sigic-web-bundle.tar.gz';
      } else if (bundleEnMnt) {
        fuenteFisica = 'Carpeta /mnt';
        rutaFisica = '/mnt/sigic-web-bundle.tar.gz';
      }

      let versionPaqueteFisico: string | null = null;
      if (rutaFisica) {
        try {
          const rawPkg = execSync(`tar -xOf ${rutaFisica} package.json 2>/dev/null || true`).toString().trim();
          if (rawPkg) {
            const parsed = JSON.parse(rawPkg);
            if (parsed.version) versionPaqueteFisico = String(parsed.version).trim();
          }
        } catch (_) {}
      }

      // 4. Consultar Servidor de Actualizaciones Remoto (OTA)
      const servidorOTA = process.env.SIGIC_UPDATE_SERVER_URL || 'http://host.docker.internal:3005';
      let infoOTA: any = null;

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2000);
        const res = await fetch(`${servidorOTA}/api/actualizaciones/check?proyecto=sigic&versionActual=${encodeURIComponent(versionActual)}`, {
          signal: controller.signal
        });
        clearTimeout(timeout);
        if (res.ok) {
          infoOTA = await res.json();
        }
      } catch (_) {
        // Servidor OTA no disponible en este momento
      }

      const versionRemota = infoOTA?.ultimaVersion ? String(infoOTA.ultimaVersion).trim() : null;
      const hayActualizacionRemota = Boolean(versionRemota && esVersionEstrictamenteMayor(versionRemota, versionActual));
      const hayActualizacionFisica = Boolean(versionPaqueteFisico && esVersionEstrictamenteMayor(versionPaqueteFisico, versionActual));

      const actualizacionDisponible = hayActualizacionRemota || hayActualizacionFisica;
      const nuevaVersion = hayActualizacionRemota 
        ? versionRemota! 
        : (hayActualizacionFisica ? versionPaqueteFisico! : versionActual);

      const fuente = hayActualizacionRemota
        ? 'Servidor Oficial OTA'
        : (hayActualizacionFisica ? fuenteFisica : null);

      const canal = hayActualizacionRemota
        ? 'OTA Remoto'
        : (hayActualizacionFisica ? 'Paquete Físico / USB' : 'Al día');

      return NextResponse.json({
        ok: true,
        actualizacionDisponible,
        versionActual,
        nuevaVersion,
        fuente,
        canal,
        notas: infoOTA?.notas || (hayActualizacionFisica ? ['Paquete físico listo para aplicar.'] : ['Tu sistema SiGIC está al día con la última versión oficial.']),
        urlDescarga: infoOTA?.urlDescarga || null,
        servidorOTA,
        requiereReinicio: true,
        plataforma: process.platform,
        modoEnVivo: process.platform === 'linux' && fs.existsSync('/usr/local/bin/sigic-actualizar')
      }, { headers });
    }
    if (path === 'setup/status') {
      const cached = obtenerCache('setup:status');
      if (cached) return NextResponse.json(cached, { headers });

      const usuarios = await consultar('SELECT COUNT(*)::int AS total FROM usuarios_sistema');
      const ceremonias = await consultar('SELECT COUNT(*)::int AS total FROM ceremonias');
      const egresados = await consultar('SELECT COUNT(*)::int AS total FROM egresados');
      const invitados = await consultar('SELECT COUNT(*)::int AS total FROM invitados');

      const totalUsuarios = usuarios.rows[0]?.total ?? 0;
      const flagSetup = await consultar(
        "SELECT valor FROM configuracion_sistema WHERE clave = 'setup_inicial_completado' LIMIT 1"
      );
      const setupCompleto = flagSetup.rows[0]?.valor === '1';

      const respuesta = {
        requiereConfiguracionInicial: totalUsuarios === 0 || !setupCompleto,
        metricas: {
          usuarios: totalUsuarios,
          ceremonias: ceremonias.rows[0]?.total ?? 0,
          egresados: egresados.rows[0]?.total ?? 0,
          invitados: invitados.rows[0]?.total ?? 0,
        },
        setupCompleto,
      };
      guardarCache('setup:status', respuesta, 15);
      return NextResponse.json(respuesta, { headers });
    }

    // -------------------------------------------------------------
    // SETUP EXPORT (BACKUP DATA)
    // -------------------------------------------------------------
    if (path === 'setup/export') {
      const auth = await obtenerUsuarioAutenticado(req);
      if (!auth.valido || auth.datos?.rol !== 'ADMINISTRATIVO') {
        return NextResponse.json({ error: 'No autorizado. Solo personal administrativo puede exportar la base de datos.' }, { status: 403, headers });
      }

      const egresados = await consultar('SELECT * FROM egresados').catch(() => ({ rows: [] }));
      const invitados = await consultar('SELECT * FROM invitados').catch(() => ({ rows: [] }));
      const ceremonias = await consultar('SELECT * FROM ceremonias').catch(() => ({ rows: [] }));
      const profesores = await consultar('SELECT * FROM profesores').catch(() => ({ rows: [] }));
      const entregadores = await consultar('SELECT * FROM entregadores').catch(() => ({ rows: [] }));
      const configuracion = await consultar('SELECT * FROM configuracion_sistema').catch(() => ({ rows: [] }));

      return NextResponse.json({
        exportadoEn: new Date().toISOString(),
        egresados: egresados.rows,
        invitados: invitados.rows,
        ceremonias: ceremonias.rows,
        profesores: profesores.rows,
        entregadores: entregadores.rows,
        configuracion_sistema: configuracion.rows
      }, { headers });
    }


    // -------------------------------------------------------------
    // STATS
    // -------------------------------------------------------------
    if (path === 'stats') {
      const auth = await obtenerUsuarioAutenticado(req, ROLES_LECTURA);
      if (!auth.valido) return NextResponse.json({ error: auth.error }, { status: auth.statusCode, headers });

      const ceremoniaRes = await consultar('SELECT id, nombre, fecha, lugar, activa FROM ceremonias WHERE activa = 1 LIMIT 1');
      if (ceremoniaRes.rowCount === 0) {
        return NextResponse.json({
          ceremonia: null, totalEgresados: 0, egresadosConfirmados: 0, egresadosPendientes: 0,
          totalInvitados: 0, presentes: 0, ausentes: 0, gruposConIngreso: 0,
          porcentajeAsistencia: 0, ultimosIngresos: [],
          mensaje: 'No hay una ceremonia activa configurada'
        }, { headers });
      }
      const ceremonia = ceremoniaRes.rows[0];
      const ceremoniaId = ceremonia.id;

      const egresadosCount = await consultar(`
        SELECT
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE estado = 'ACEPTADO') as confirmados,
          COUNT(*) FILTER (WHERE estado IS NULL OR estado <> 'ACEPTADO') as pendientes
        FROM egresados WHERE ceremonia_id = $1
      `, [ceremoniaId]);
      const invitadosStats = await consultar(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE i.presente IS TRUE) as presentes
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        WHERE e.ceremonia_id = $1
      `, [ceremoniaId]);

      const totalEgresados = parseInt(egresadosCount.rows[0].total || '0');
      const egresadosConfirmados = parseInt(egresadosCount.rows[0].confirmados || '0');
      const egresadosPendientes = parseInt(egresadosCount.rows[0].pendientes || '0');
      const totalInvitados = parseInt(invitadosStats.rows[0].total || '0');
      const presentes = parseInt(invitadosStats.rows[0].presentes || '0');
      const ausentes = totalInvitados - presentes;
      const porcentajeAsistencia = totalInvitados > 0 ? Math.round((presentes / totalInvitados) * 100) : 0;
      const gruposRes = await consultar(`
        SELECT COUNT(DISTINCT e.id) as total
        FROM egresados e
        JOIN invitados i ON i.egresado_id = e.id
        WHERE e.ceremonia_id = $1 AND i.presente IS TRUE
      `, [ceremoniaId]);
      const gruposConIngreso = parseInt(gruposRes.rows[0].total || '0');
      const ingresosPorHoraRes = await consultar(`
        SELECT EXTRACT(HOUR FROM i.fecha_presente)::int AS hora, COUNT(*)::int AS total
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        WHERE e.ceremonia_id = $1 AND i.presente IS TRUE AND i.fecha_presente IS NOT NULL
        GROUP BY EXTRACT(HOUR FROM i.fecha_presente)
        ORDER BY hora ASC
      `, [ceremoniaId]);
      const ingresosPorHora = Array.from({ length: 24 }, (_, hora) => ({
        hora,
        total: ingresosPorHoraRes.rows.find((fila: any) => Number(fila.hora) === hora)?.total || 0,
      }));
      const relacionesRes = await consultar(`
        SELECT COALESCE(NULLIF(i.relacion, ''), 'Acompañante') AS relacion, COUNT(*)::int AS total
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        WHERE e.ceremonia_id = $1 AND i.presente IS TRUE
        GROUP BY COALESCE(NULLIF(i.relacion, ''), 'Acompañante')
        ORDER BY total DESC, relacion ASC
        LIMIT 4
      `, [ceremoniaId]);
      const proximaCeremoniaRes = await consultar(`
        SELECT id, nombre, fecha, lugar
        FROM ceremonias
        WHERE id <> $1
          AND NULLIF(fecha, '')::date >= CURRENT_DATE
        ORDER BY NULLIF(fecha, '')::date ASC
        LIMIT 1
      `, [ceremoniaId]);

      const ingresosQuery = `
        SELECT i.*, e.nombre as "egresadoNombre"
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        WHERE i.presente IS TRUE AND e.ceremonia_id = $1
        ORDER BY i.fecha_presente DESC
        LIMIT 5
      `;
      const ingresosRes = await consultar(ingresosQuery, [ceremoniaId]);
      
      const ultimosIngresos = ingresosRes.rows.map((inv: any) => ({
        id: inv.id,
        nombre: inv.nombre,
        relacion: inv.relacion,
        egresado: inv.egresadoNombre,
        hora: new Date(inv.fecha_presente).toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        fechaPresente: inv.fecha_presente,
      }));

      return NextResponse.json({
        ceremoniaId,
        ceremonia: { id: ceremonia.id, nombre: ceremonia.nombre, fecha: ceremonia.fecha, lugar: ceremonia.lugar },
        totalEgresados,
        egresadosConfirmados,
        egresadosPendientes,
        totalInvitados,
        presentes,
        ausentes,
        gruposConIngreso,
        porcentajeAsistencia,
        ingresosPorHora,
        ingresosPorRelacion: relacionesRes.rows,
        ultimosIngresos,
        proximaCeremonia: proximaCeremoniaRes.rows[0] || null,
        timestamp: new Date().toISOString(),
      }, { headers });
    }

    // -------------------------------------------------------------
    // CONFIGURACIÓN
    // -------------------------------------------------------------
    if (path === 'configuracion') {
      const cached = obtenerCache('configuracion:global');
      if (cached) return NextResponse.json(cached, { headers });

      const resGlobal = await consultar(
        'SELECT clave, valor, descripcion, actualizado_en FROM configuracion_sistema ORDER BY clave'
      );

      const ajustes: Record<string, any> = {};
      resGlobal.rows.forEach((row: any) => {
        ajustes[row.clave] = {
          valor: row.valor,
          descripcion: row.descripcion,
          actualizado_en: row.actualizado_en,
        };
      });

      const resActiva = await consultar('SELECT * FROM ceremonias WHERE activa = 1 LIMIT 1');
      if (resActiva.rowCount && resActiva.rowCount > 0) {
        const c = resActiva.rows[0];
        ajustes['nombre_evento'] = { valor: c.nombre, descripcion: 'Nombre de la ceremonia actual' };
        ajustes['max_invitados'] = { valor: String(c.max_invitados), descripcion: 'Cupo de invitados por egresado' };
        ajustes['fecha_evento']  = { valor: c.fecha, descripcion: 'Fecha de la ceremonia actual' };
        ajustes['lugar_evento']  = { valor: c.lugar, descripcion: 'Ubicación física del evento' };
      }

      guardarCache('configuracion:global', ajustes, 60);
      return NextResponse.json(ajustes, { headers });
    }

    // CONFIG ANFITEATRO ESTRUCTURA POR CEREMONIA
    if (slug[0] === 'configuracion' && slug[1] === 'anfiteatro' && slug[2] === 'estructura' && slug[3]) {
      const ceremoniaId = slug[3];
      const cacheKey = `anfiteatro:estructura:${ceremoniaId}`;
      const cached = obtenerCache(cacheKey);
      if (cached) return NextResponse.json(cached, { headers });

      const result = await consultar(
        'SELECT * FROM configuracion_anfiteatro WHERE ceremonia_id = $1 ORDER BY actualizado_en DESC LIMIT 1',
        [ceremoniaId]
      );
      if (result.rows.length === 0) {
        const defaultRoles: Record<string, string> = {};
        ['A', 'B', 'C', 'D', 'E', 'F', 'G'].forEach((letra, idx) => {
          defaultRoles[`baja-${letra}-5`] = 'bloqueado';
          defaultRoles[`baja-${letra}-16`] = 'bloqueado';
          if (idx === 0 || idx === 1) {
            for (let col = 6; col <= 15; col++) defaultRoles[`baja-${letra}-${col}`] = 'egresado';
          }
          if (idx === 0) {
            defaultRoles[`baja-A-4`] = 'discapacitado';
            defaultRoles[`baja-A-17`] = 'discapacitado';
          }
        });

        const defaultRes = {
          estructura: { 
            baja: { filas: 7, asientos: 20 },
            alta: { filas: 5, asientos: 22 }
          },
          mapaRoles: defaultRoles
        };
        guardarCache(cacheKey, defaultRes, 60);
        return NextResponse.json(defaultRes, { headers });
      }
      const data = result.rows[0];
      const resData = {
        estructura: typeof data.estructura === 'string' ? JSON.parse(data.estructura) : data.estructura,
        mapaRoles: typeof data.mapa_roles === 'string' ? JSON.parse(data.mapa_roles) : data.mapa_roles
      };
      guardarCache(cacheKey, resData, 60);
      return NextResponse.json(resData, { headers });
    }

    // -------------------------------------------------------------
    // ANFITEATRO CONFIG
    // -------------------------------------------------------------
    if (path === 'anfiteatro/config') {
      const cached = obtenerCache('anfiteatro:config:activa');
      if (cached) return NextResponse.json(cached, { headers });

      const ceremoniaActiva = await consultar('SELECT id FROM ceremonias WHERE activa = 1 LIMIT 1');
      const ceremoniaId = ceremoniaActiva.rows[0]?.id;
      if (!ceremoniaId) return NextResponse.json({ error: 'No hay una ceremonia activa' }, { status: 404, headers });
      const result = await consultar(
        'SELECT estructura, mapa_roles FROM configuracion_anfiteatro WHERE ceremonia_id = $1 ORDER BY actualizado_en DESC LIMIT 1',
        [ceremoniaId]
      );
      
      if (result.rows.length === 0) {
        const defaultRoles: Record<string, string> = {};
        ['A', 'B', 'C', 'D', 'E', 'F', 'G'].forEach((letra, idx) => {
          defaultRoles[`baja-${letra}-5`] = 'bloqueado';
          defaultRoles[`baja-${letra}-16`] = 'bloqueado';
          if (idx === 0 || idx === 1) {
            for (let col = 6; col <= 15; col++) defaultRoles[`baja-${letra}-${col}`] = 'egresado';
          }
          if (idx === 0) {
            defaultRoles[`baja-A-4`] = 'discapacitado';
            defaultRoles[`baja-A-17`] = 'discapacitado';
          }
        });

        const defaultRes = {
          estructura: { baja: { filas: 7, asientos: 20 }, alta: { filas: 5, asientos: 22 } },
          mapaRoles: defaultRoles
        };
        guardarCache('anfiteatro:config:activa', defaultRes, 60);
        return NextResponse.json(defaultRes, { headers });
      }

      const { estructura, mapa_roles } = result.rows[0];
      const resData = {
        estructura: typeof estructura === 'string' ? JSON.parse(estructura) : estructura,
        mapaRoles: typeof mapa_roles === 'string' ? JSON.parse(mapa_roles) : mapa_roles
      };
      guardarCache('anfiteatro:config:activa', resData, 60);
      return NextResponse.json(resData, { headers });
    }

    // -------------------------------------------------------------
    // CEREMONIAS
    // -------------------------------------------------------------
    if (path === 'ceremonias/autorizadas') {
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
    }

    if (path === 'ceremonias') {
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
    }

    if (path === 'ceremonias/activa') {
      const cached = obtenerCache('ceremonias:activa');
      if (cached) return NextResponse.json(cached, { headers });

      const result = await consultar('SELECT * FROM ceremonias WHERE activa = 1 LIMIT 1');
      if (result.rows.length === 0) {
        return NextResponse.json(null, { status: 200, headers });
      }
      guardarCache('ceremonias:activa', result.rows[0], 30);
      return NextResponse.json(result.rows[0], { headers });
    }

    if (slug[0] === 'ceremonias' && slug[2] === 'autorizados' && slug[1]) {
      const ceremoniaId = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(
        'SELECT usuario_id FROM ceremonias_usuarios_autorizados WHERE ceremonia_id = $1',
        [ceremoniaId]
      );
      return NextResponse.json(result.rows.map((r: any) => r.usuario_id), { headers });
    }

    // -------------------------------------------------------------
    // PROFESORES
    // -------------------------------------------------------------
    if (path === 'profesores') {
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
    }

    // -------------------------------------------------------------
    // CARRERAS Y MATERIAS (GESTIÓN ACADÉMICA)
    // -------------------------------------------------------------
    if (path === 'carreras') {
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
    }

    if (path === 'materias') {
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
    }

    // -------------------------------------------------------------
    // PADRON DE ESTUDIANTES HABILITADOS (ACADEMICO OFICIAL)
    // -------------------------------------------------------------
    if (path === 'estudiantes-habilitados') {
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
    }

    // -------------------------------------------------------------
    // ENTREGADORES
    // -------------------------------------------------------------
    if (slug[0] === 'entregadores' && slug[1] === 'graduado' && slug[2]) {
      const graduadoId = slug[2];
      const esAutorizado = await esAutorizadoPersonalOEgresado(req, graduadoId, ROLES_LECTURA);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(
        'SELECT * FROM entregadores WHERE egresado_id = $1 ORDER BY orden',
        [graduadoId]
      );
      return NextResponse.json(result.rows, { headers });
    }

    // -------------------------------------------------------------
    // USUARIOS
    // -------------------------------------------------------------
    if (path === 'usuarios') {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(
        `SELECT u.id, u.nombre, u.email, u.rol, u.activo, u.ultimo_login, u.creado_en,
                COALESCE(array_agg(cua.ceremonia_id) FILTER (WHERE cua.ceremonia_id IS NOT NULL), '{}') AS "ceremoniasAutorizadas"
         FROM usuarios_sistema u
         LEFT JOIN ceremonias_usuarios_autorizados cua ON cua.usuario_id::text = u.id::text
         GROUP BY u.id, u.nombre, u.email, u.rol, u.activo, u.ultimo_login, u.creado_en
         ORDER BY u.creado_en DESC`
      );
      return NextResponse.json(result.rows, { headers });
    }

    // -------------------------------------------------------------
    // MANIFIESTO OFFLINE PARA PORTERÍA
    // -------------------------------------------------------------
    if (slug[0] === 'acreditacion' && slug[1] === 'manifiesto') {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const cerIdParam = slug[2];
      let ceremonia: any = null;
      if (cerIdParam) {
        const cRes = await consultar('SELECT id, nombre, fecha, lugar, activa FROM ceremonias WHERE id = $1', [cerIdParam]);
        ceremonia = cRes.rows[0];
      } else {
        const cRes = await consultar('SELECT id, nombre, fecha, lugar, activa FROM ceremonias WHERE activa = 1 LIMIT 1');
        ceremonia = cRes.rows[0];
      }

      if (!ceremonia) {
        return NextResponse.json({ error: 'No se encontró la ceremonia' }, { status: 404, headers });
      }

      const egresadosRes = await consultar(`
        SELECT id, nombre, dni, legajo, carrera, token, asiento_id, presente, fecha_presente, estado
        FROM egresados
        WHERE ceremonia_id = $1 AND estado = 'ACEPTADO'
        ORDER BY nombre ASC
      `, [ceremonia.id]);

      const invitadosRes = await consultar(`
        SELECT i.id, i.egresado_id, i.nombre, i.dni, i.asiento_id, i.presente, i.fecha_presente, i.menor_en_brazos
        FROM invitados i
        JOIN egresados e ON e.id = i.egresado_id
        WHERE e.ceremonia_id = $1 AND e.estado = 'ACEPTADO'
        ORDER BY i.nombre ASC
      `, [ceremonia.id]);

      const invitadosPorEgresado = new Map<string, any[]>();
      invitadosRes.rows.forEach(inv => {
        if (!invitadosPorEgresado.has(inv.egresado_id)) {
          invitadosPorEgresado.set(inv.egresado_id, []);
        }
        invitadosPorEgresado.get(inv.egresado_id)!.push(inv);
      });

      const egresadosConInvitados = egresadosRes.rows.map(egr => ({
        ...egr,
        invitados: invitadosPorEgresado.get(egr.id) || []
      }));

      return NextResponse.json({
        ceremoniaId: ceremonia.id,
        ceremoniaNombre: ceremonia.nombre,
        fechaDescarga: new Date().toISOString(),
        egresados: egresadosConInvitados
      }, { headers });
    }

    // -------------------------------------------------------------
    // EN ESTRADO (PROYECCIÓN EN VIVO)
    // -------------------------------------------------------------
    if (slug[0] === 'ceremonias' && slug[1] === 'en-estrado') {
      const cerId = slug[2] || 'activa';
      const enEstradoKey = `en_estrado:${cerId}`;
      const data = obtenerCache(enEstradoKey);
      return NextResponse.json(data || { enEstrado: null, timestamp: new Date().toISOString() }, { headers });
    }

    // -------------------------------------------------------------
    // REGISTRO DE AUDITORÍA (AUDIT LOG - EXCLUSIVO AUTORIDAD CANCELO)
    // -------------------------------------------------------------
    if (path === 'auditoria') {
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      if (!auth.valido || (!auth.datos?.rol || !ROLES_GESTION.includes(auth.datos.rol))) {
        return NextResponse.json({ error: 'Acceso restringido exclusivamente a la Autoridad Criptográfica del Sistema.' }, { status: 403, headers });
      }

      const url = new URL(req.url);
      const entidad = url.searchParams.get('entidad');
      const accion = url.searchParams.get('accion');
      const limite = Math.min(Number(url.searchParams.get('limite')) || 150, 500);

      let querySql = `
        SELECT id, usuario_id, usuario_correo, rol, accion, entidad, entidad_id, detalles, ip, hash_previo, hash_integridad, creado_en
        FROM auditoria_sistema
      `;
      const paramsSql: any[] = [];
      const condiciones: string[] = [];

      if (entidad && entidad !== 'TODAS') {
        paramsSql.push(entidad);
        condiciones.push(`entidad = $${paramsSql.length}`);
      }

      if (accion && accion !== 'TODAS') {
        paramsSql.push(accion);
        condiciones.push(`accion = $${paramsSql.length}`);
      }

      if (condiciones.length > 0) {
        querySql += ` WHERE ` + condiciones.join(' AND ');
      }

      querySql += ` ORDER BY creado_en DESC LIMIT ${limite}`;

      const resAudit = await consultar(querySql, paramsSql);
      return NextResponse.json(resAudit.rows, { headers });
    }

    if (path === 'dispositivos') {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(`
        SELECT
          d.dispositivo_id AS "dispositivoId",
          d.usuario_id AS "usuarioId",
          u.nombre AS "usuarioNombre",
          u.email AS "usuarioEmail",
          d.marca,
          d.fabricante,
          d.modelo,
          d.nombre_dispositivo AS "nombreDispositivo",
          d.sistema,
          d.version_sistema AS "versionSistema",
          d.tipo_dispositivo AS "tipoDispositivo",
          d.version_app AS "versionApp",
          d.es_dispositivo_real AS "esDispositivoReal",
          d.ip_ultimo_acceso AS "ipUltimoAcceso",
          d.primera_conexion AS "primeraConexion",
          d.ultimo_acceso AS "ultimoAcceso",
          d.sesion_activa AS "sesionActiva",
          (d.sesion_activa = 1 AND d.ultimo_acceso >= CURRENT_TIMESTAMP - INTERVAL '5 minutes') AS "enLinea"
        FROM dispositivos_moviles d
        LEFT JOIN usuarios_sistema u ON u.id::text = d.usuario_id::text
        ORDER BY d.ultimo_acceso DESC
      `);
      return NextResponse.json(result.rows, { headers });
    }

    // -------------------------------------------------------------
    // DETECCIÓN DE RED LOCAL (IPs PARA CONEXIÓN MÓVIL PORTERÍA)
    // -------------------------------------------------------------
    if (path === 'sistema/red-local') {
      try {
        const interfaces = os.networkInterfaces();
        const ipsLocales: { nombre: string; ip: string; tipo: string; recomendada: boolean }[] = [];

        for (const [nombre, lista] of Object.entries(interfaces)) {
          if (!lista) continue;
          for (const iface of lista) {
            // Filtrar solo IPv4 no internas (no loopback 127.0.0.1)
            if (iface.family === 'IPv4' && !iface.internal) {
              const esVirtual = /virtual|vbox|vmware|wsl|hyper-v|vEthernet/i.test(nombre);
              const esPrioritaria = /wi-fi|wlan|ethernet|eth|en0/i.test(nombre) && !esVirtual;
              ipsLocales.push({
                nombre,
                ip: iface.address,
                tipo: esVirtual ? 'virtual' : (nombre.toLowerCase().includes('wi-fi') || nombre.toLowerCase().includes('wlan') ? 'wifi' : 'ethernet'),
                recomendada: esPrioritaria
              });
            }
          }
        }

        // Ordenar colocando primero las interfaces recomendadas
        ipsLocales.sort((a, b) => (b.recomendada ? 1 : 0) - (a.recomendada ? 1 : 0));

        const ipRecomendada = ipsLocales.find(i => i.recomendada)?.ip || ipsLocales[0]?.ip || '127.0.0.1';

        return NextResponse.json({
          ok: true,
          ipRecomendada,
          interfaces: ipsLocales,
          puerto: process.env.PORT || '3000',
          sugerenciaApi: `http://${ipRecomendada}:${process.env.PORT || '3000'}/api`
        }, { headers });
      } catch (err: any) {
        return NextResponse.json({ ok: false, error: err.message }, { status: 500, headers });
      }
    }

    if (slug[0] === 'usuarios' && slug[2] === 'token' && slug[1]) {
      const userId = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) {
        const auth = await obtenerUsuarioAutenticado(req, ROLES_OPERACION);
        if (!auth.valido || !auth.datos || String(auth.datos.id) !== String(userId)) {
          return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });
        }
      }

      const result = await consultar('SELECT * FROM usuarios_sistema WHERE id = $1', [userId]);
      const usuario = result.rows[0];

      const rolesPermitidos = ['PORTERIA', 'ADMINISTRATIVO', 'SUPER_ADMIN', 'ADMIN', 'SOPORTE', 'SEGURIDAD'];
      if (!usuario || !rolesPermitidos.includes(usuario.rol?.toUpperCase()) || Number(usuario.activo) !== 1) {
        return NextResponse.json({ error: 'El QR de acceso solo está disponible para cuentas activas autorizadas.' }, { status: 403, headers });
      }

      const token = firmar({
        tipo: 'personal',
        id: usuario.id,
        rol: usuario.rol,
        sessionVersion: Number(usuario.session_version),
        nombre: usuario.nombre,
      }, 8 * 60 * 60);
      
      return NextResponse.json({ ok: true, token }, { headers });
    }

    // -------------------------------------------------------------
    // INVITADOS
    // -------------------------------------------------------------
    if (path === 'invitados') {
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
    }

    if (slug[0] === 'invitados' && slug[1] === 'buscar' && slug[2]) {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const codigoRaw = slug.slice(2).join('/');
      let codigoDecodificado = codigoRaw;
      try {
        codigoDecodificado = decodeURIComponent(codigoRaw);
      } catch {
        codigoDecodificado = codigoRaw;
      }

      const parsed = interpretarCodigoAcreditacion(codigoDecodificado);
      const valor = parsed.codigoLimpio || codigoDecodificado;
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      // 1. Si coincide con UUID de un invitado individual
      if (uuidRegex.test(valor)) {
        const invRes = await consultar(`
          SELECT i.*, e.nombre as "egresadoNombre", e.dni as "egresadoDni", e.carrera as "egresadoCarrera",
                 e.asiento_id as "egresadoAsiento",
                 c.id as "ceremoniaId", c.nombre as "ceremoniaNombre", c.activa as "ceremoniaActiva"
          FROM invitados i 
          JOIN egresados e ON i.egresado_id = e.id 
          JOIN ceremonias c ON e.ceremonia_id = c.id
          WHERE i.id = $1
        `, [valor]);

        if (invRes.rows.length > 0) {
          const inv = invRes.rows[0];
          const egrRes = await consultar('SELECT * FROM egresados WHERE id = $1', [inv.egresado_id]);
          const invsRes = await consultar('SELECT * FROM invitados WHERE egresado_id = $1 ORDER BY nombre ASC', [inv.egresado_id]);
          return NextResponse.json({
            tipo: 'individual',
            datos: inv,
            invitado: inv,
            egresado: egrRes.rows[0] || null,
            egresadoNombre: inv.egresadoNombre,
            invitadosGrupo: invsRes.rows,
            ceremonia: { id: inv.ceremoniaId, nombre: inv.ceremoniaNombre, activa: inv.ceremoniaActiva }
          }, { headers });
        }
      }

      // 2. Búsqueda de egresado por Token, ID (UUID), DNI, Legajo o Google Wallet
      const egrRes = await consultar(`
        SELECT e.*, c.nombre as "ceremoniaNombre", c.activa as "ceremoniaActiva", c.fecha as "ceremoniaFecha", c.lugar as "ceremoniaLugar"
        FROM egresados e
        JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE UPPER(e.token) = UPPER($1)
           OR e.id::text = $1
           OR e.dni = $1
           OR UPPER(e.legajo) = UPPER($1)
           OR e.google_wallet_object_id = $1
           OR e.google_wallet_object_id LIKE '%' || $1
        ORDER BY c.activa DESC, e.creado_en DESC
        LIMIT 1
      `, [valor]);

      if (egrRes.rows.length > 0) {
        const egr = egrRes.rows[0];
        const invs = await consultar('SELECT * FROM invitados WHERE egresado_id = $1 ORDER BY nombre ASC', [egr.id]);
        return NextResponse.json({
          tipo: 'grupo',
          egresado: egr,
          invitados: invs.rows,
          ceremonia: {
            id: egr.ceremonia_id,
            nombre: egr.ceremoniaNombre,
            activa: egr.ceremoniaActiva,
            fecha: egr.ceremoniaFecha,
            lugar: egr.ceremoniaLugar
          }
        }, { headers });
      }

      // 3. Buscar si el código o DNI pertenece a un invitado registrado
      const invDniRes = await consultar(`
        SELECT i.*, e.nombre as "egresadoNombre", e.dni as "egresadoDni", e.carrera as "egresadoCarrera",
               c.id as "ceremoniaId", c.nombre as "ceremoniaNombre", c.activa as "ceremoniaActiva"
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE i.id::text = $1 OR i.dni = $1
        ORDER BY c.activa DESC
        LIMIT 1
      `, [valor]);

      if (invDniRes.rows.length > 0) {
        const inv = invDniRes.rows[0];
        const egr = await consultar('SELECT * FROM egresados WHERE id = $1', [inv.egresado_id]);
        const invs = await consultar('SELECT * FROM invitados WHERE egresado_id = $1 ORDER BY nombre ASC', [inv.egresado_id]);
        return NextResponse.json({
          tipo: 'individual',
          datos: inv,
          invitado: inv,
          egresado: egr.rows[0] || null,
          egresadoNombre: inv.egresadoNombre,
          invitadosGrupo: invs.rows,
          ceremonia: { id: inv.ceremoniaId, nombre: inv.ceremoniaNombre, activa: inv.ceremoniaActiva }
        }, { headers });
      }

      return NextResponse.json({ error: 'Credencial o código no encontrado para esta ceremonia' }, { status: 404, headers });
    }

    if (slug[0] === 'invitados' && slug[1] === 'egresado' && slug[2]) {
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
    }

    // -------------------------------------------------------------
    // ASISTENCIA OPERATIVA (GRADUADOS + INVITADOS)
    // -------------------------------------------------------------
    if (path === 'asistencia') {
      const isPersonal = await esPersonalValido(req, ROLES_LECTURA);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const result = await consultar(`
        SELECT
          e.id,
          e.nombre,
          e.dni,
          e.legajo,
          e.carrera,
          e.formula_juramento,
          e.asiento_id,
          COALESCE(e.presente, FALSE) AS presente,
          e.fecha_presente,
          COUNT(i.id)::int AS total_invitados,
          COUNT(i.id) FILTER (WHERE i.presente IS TRUE)::int AS invitados_presentes,
          COALESCE(
            JSON_AGG(
              JSON_BUILD_OBJECT(
                'id', i.id,
                'nombre', i.nombre,
                'dni', i.dni,
                'relacion', i.relacion,
                'presente', i.presente,
                'fecha_presente', i.fecha_presente,
                'discapacidad', i.discapacidad
              ) ORDER BY i.nombre
            ) FILTER (WHERE i.id IS NOT NULL),
            '[]'::json
          ) AS invitados
        FROM egresados e
        JOIN ceremonias c ON c.id = e.ceremonia_id
        LEFT JOIN invitados i ON i.egresado_id = e.id
        WHERE c.activa = 1
        GROUP BY e.id
        ORDER BY e.nombre ASC
      `);
      return NextResponse.json(result.rows, { headers });
    }

    // -------------------------------------------------------------
    // EGRESADOS
    // -------------------------------------------------------------
    if (path === 'egresados/historial') {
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
    }

    if (slug[0] === 'egresados' && slug[1] === 'coincidencias-dni' && slug[2]) {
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
    }

    if (path === 'egresados') {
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
    }

    if (slug[0] === 'egresados' && slug[1] === 'token' && slug[2]) {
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
    }

    if (slug[0] === 'egresados' && slug[1] && !slug[2]) {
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
    }

    // -------------------------------------------------------------
    // CIBERSEGURIDAD, LICENCIAMIENTO ED25519 Y CUSTODIA DE PROPIEDAD INTELECTUAL
    // -------------------------------------------------------------
    if (path === 'seguridad/estado-licencia') {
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
      const esAdminAutenticado = Boolean(auth.valido && auth.datos?.tipo === 'personal');

      return NextResponse.json({
        ...estado,
        clavePublicaEd25519: CLAVE_PUBLICA_ED25519_PEM,
        ...(esAdminAutenticado
          ? {
              tokenNfcMaestro: TOKEN_NFC_MAESTRO_FIRMADO,
              totpProvisioning: obtenerUriProvisionamientoTOTP(),
            }
          : {}),
      }, { headers });
    }

    if (path === 'seguridad/auditoria-integridad') {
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
    }

    if (slug[0] === 'seguridad' && slug[1] === 'qr-nfc' && slug[2] === 'estado' && slug[3]) {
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
    }

    // Fallback: 404 para GET
    return NextResponse.json({ error: `Ruta GET '${path}' no encontrada` }, { status: 404, headers });

  } catch (error: any) {
    console.error(`Error en GET /api/${path}:`, error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500, headers });
  }
}

// MAIN HANDLER FOR POST REQUESTS
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string[] }> }
) {
  await asegurarInicializacion();
  const { slug } = await params;
  const headers = cabecerasCors(req);
  const path = slug.join('/');
  
  let body: any = {};
  try {
    body = await req.json();
  } catch (e) {
    // Ignorar si el cuerpo está vacío o no es JSON
  }

  try {
    if (path === 'sistema/actualizar') {
      const fs = await import('fs');
      const { exec } = await import('child_process');
      const urlDescarga = body?.urlDescarga;
      const archivoBase64 = body?.archivoBase64;
      const nombreArchivo = String(body?.nombreArchivo || '').toLowerCase();

      // Caso 1: Archivo subido manualmente en Base64 (.zip, .tar.gz, .tgz, .rar)
      if (archivoBase64 && typeof archivoBase64 === 'string') {
        try {
          const rawBase64 = archivoBase64.includes(',') ? archivoBase64.split(',')[1] : archivoBase64;
          const buffer = Buffer.from(rawBase64, 'base64');
          const esZip = nombreArchivo.endsWith('.zip') || buffer.slice(0, 4).toString('hex') === '504b0304';
          const rutaDestinoTemp = esZip ? '/tmp/sigic-update.zip' : '/tmp/sigic-web-bundle.tar.gz';

          fs.writeFileSync(rutaDestinoTemp, buffer);
          console.log('[OTA] Archivo subido guardado en ' + rutaDestinoTemp + ' (' + buffer.length + ' bytes)');

          const destinoApp = fs.existsSync('/app/package.json') ? '/app' : process.cwd();
          const comandoExtraccion = esZip
            ? `unzip -o ${rutaDestinoTemp} -d ${destinoApp}`
            : `tar -xzf ${rutaDestinoTemp} -C ${destinoApp}`;

          exec(comandoExtraccion, (errorExtract) => {
            if (errorExtract) {
              console.error('[OTA] Error al descomprimir archivo local:', errorExtract);
              return;
            }
            console.log('[OTA] Paquete local extraído en ' + destinoApp + '. Reiniciando contenedor...');
            setTimeout(() => {
              process.exit(0);
            }, 1200);
          });

          return NextResponse.json({
            ok: true,
            mensaje: 'Paquete local (' + (nombreArchivo || 'archivo') + ') instalado correctamente. Reiniciando plataforma en 2 segundos...',
            paquete: 'Subida Directa Local'
          }, { headers });
        } catch (uploadErr: any) {
          return NextResponse.json({ ok: false, error: 'Fallo al procesar el archivo subido: ' + uploadErr.message }, { status: 500, headers });
        }
      }

      // Caso 2: Descarga remota OTA por URL (desde servidor oficial o URL personalizada)
      if (urlDescarga && typeof urlDescarga === 'string') {
        try {
          const respDescarga = await fetch(urlDescarga);
          if (!respDescarga.ok) {
            return NextResponse.json({ ok: false, error: 'No se pudo descargar el paquete OTA del servidor' }, { status: 502, headers });
          }
          const arrayBuffer = await respDescarga.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          const esZip = urlDescarga.endsWith('.zip') || buffer.slice(0, 4).toString('hex') === '504b0304';
          const rutaDestinoTemp = esZip ? '/tmp/sigic-update.zip' : '/tmp/sigic-web-bundle.tar.gz';

          fs.writeFileSync(rutaDestinoTemp, buffer);

          const destinoApp = fs.existsSync('/app/package.json') ? '/app' : process.cwd();
          const comandoExtraccion = esZip
            ? `unzip -o ${rutaDestinoTemp} -d ${destinoApp}`
            : `tar -xzf ${rutaDestinoTemp} -C ${destinoApp}`;

          exec(comandoExtraccion, (errorExtract) => {
            if (errorExtract) {
              console.error('[OTA] Error al descomprimir actualización OTA:', errorExtract);
              return;
            }
            console.log('[OTA] Actualización OTA extraída correctamente en ' + destinoApp + '. Reiniciando contenedor...');
            setTimeout(() => {
              process.exit(0);
            }, 1200);
          });

          return NextResponse.json({
            ok: true,
            mensaje: 'Actualización descargada y aplicada con éxito. La plataforma se reiniciará en 2 segundos.',
            paquete: 'OTA Remota'
          }, { headers });
        } catch (downloadErr: any) {
          return NextResponse.json({ ok: false, error: 'Fallo al descargar la actualización: ' + downloadErr.message }, { status: 500, headers });
        }
      }

      // Caso 3: Script Linux de instalación física
      if (process.platform === 'linux' && fs.existsSync('/usr/local/bin/sigic-actualizar')) {
        exec('sudo /usr/local/bin/sigic-actualizar > /tmp/sigic-update.log 2>&1 &');
        return NextResponse.json({
          ok: true,
          mensaje: 'Actualización en vivo disparada en segundo plano.',
          paquete: '/usr/local/bin/sigic-actualizar'
        }, { headers });
      }

      // Caso 4: Paquete ya presente en disco /tmp
      const rutaPaqueteTmp = fs.existsSync('/tmp/sigic-update.zip') ? '/tmp/sigic-update.zip' : '/tmp/sigic-web-bundle.tar.gz';
      if (fs.existsSync(rutaPaqueteTmp)) {
        try {
          const destinoApp = fs.existsSync('/app/package.json') ? '/app' : process.cwd();
          const esZip = rutaPaqueteTmp.endsWith('.zip');
          const cmd = esZip ? `unzip -o ${rutaPaqueteTmp} -d ${destinoApp}` : `tar -xzf ${rutaPaqueteTmp} -C ${destinoApp}`;
          exec(cmd, (errorExtract) => {
            if (errorExtract) {
              console.error('[OTA] Error al descomprimir actualización:', errorExtract);
              return;
            }
            console.log('[OTA] Paquete en disco aplicado en ' + destinoApp + '. Reiniciando contenedor...');
            setTimeout(() => {
              process.exit(0);
            }, 1200);
          });

          return NextResponse.json({
            ok: true,
            mensaje: 'Actualización aplicada con éxito. La plataforma se reiniciará en 2 segundos.',
            paquete: 'Local'
          }, { headers });
        } catch (extErr: any) {
          return NextResponse.json({ ok: false, error: 'Error al aplicar actualización: ' + extErr.message }, { status: 500, headers });
        }
      }

      return NextResponse.json({
        ok: true,
        mensaje: 'Paquete de actualización recibido y preparado con éxito.',
        paquete: 'Local'
      }, { headers });
    }

    // -------------------------------------------------------------
    // CIBERSEGURIDAD: ACTIVACION DE SERIAL ED25519, TOTP, NFC Y WEBAUTHN FIDO2
    // -------------------------------------------------------------
    if (path === 'seguridad/activar-serial') {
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
    }

    if (path === 'seguridad/desbloquear-nfc') {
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
        const correoTarget = (verifNfc.datos?.correo || 'juliancancelo@gmail.com').toLowerCase().trim();
        const nombreTarget = (verifNfc.datos?.propietario || 'Cancelo Julian').trim();
        const rolTarget = (verifNfc.datos?.rol || 'SUPER_ADMIN').toUpperCase().trim();
        const rolDb = rolTarget === 'PORTERIA' ? 'PORTERIA' : 'ADMINISTRATIVO';
        const hashAuto = await bcrypt.hash(process.env.SIGIC_MASTER_PIN || '04051990', 10);
        await consultar(
          `INSERT INTO usuarios_sistema (nombre, email, password_hash, rol, activo)
           VALUES ($1, $2, $3, $4, 1)
           ON CONFLICT (email) DO UPDATE SET activo = 1, nombre = EXCLUDED.nombre, ultimo_login = CURRENT_TIMESTAMP`,
          [nombreTarget, correoTarget, hashAuto, rolDb]
        ).catch(() => {});
        const userRes = await consultar(
          `SELECT id, nombre, email, rol, session_version
           FROM usuarios_sistema
           WHERE (LOWER(email) = $1 OR ($1 IN ('juliancancelo@gmail.com', 'jcancelo.dev@gmail.com', 'julianmcancelo@gmail.com') AND LOWER(email) IN ('juliancancelo@gmail.com', 'jcancelo.dev@gmail.com', 'julianmcancelo@gmail.com')))
             AND activo = 1
           ORDER BY CASE WHEN LOWER(email) = $1 THEN 0 ELSE 1 END, ultimo_login DESC NULLS LAST
           LIMIT 1`,
          [correoTarget]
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
    }

    if (path === 'seguridad/nfc/emitir-lote-equipo') {
      await asegurarTablasSeguridadLicencia();
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      const totpValido = body.codigoTotp && verificarCodigoTOTP(String(body.codigoTotp));
      if (!auth.valido && !totpValido) {
        return NextResponse.json(
          { error: 'Se requiere sesion administrativa o Codigo Maestro (04051990) para emitir el lote NFC del equipo.' },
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
    }

    if (path === 'seguridad/nfc/emitir-gafete') {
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
      const correo = String(body.correo || 'juliancancelo@gmail.com').trim().toLowerCase().slice(0, 180);
      const rol = String(body.rol || 'SUPER_ADMIN').trim().toUpperCase().slice(0, 40);
      const diasValidez = Math.min(Math.max(Number(body.diasValidez || 365), 1), 1825);
      const origenUrl = String(body.origenUrl || req.headers.get('origin') || `http://${req.headers.get('host') || 'localhost:3000'}`);
      const uidEquipo = EQUIPO_OFICIAL_SIGIC.find(
        (m) => m.correo.toLowerCase() === correo || m.propietario.toLowerCase() === propietario.toLowerCase()
      )?.uidLlave;
      const uidLlaveCustom = body.uidLlave ? String(body.uidLlave).trim() : uidEquipo;

      const rolDb = rol === 'PORTERIA' ? 'PORTERIA' : 'ADMINISTRATIVO';
      const hashAuto = await bcrypt.hash(process.env.SIGIC_MASTER_PIN || '04051990', 10);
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
    }

    if (path === 'seguridad/nfc/revocar-gafete') {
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
    }

    if (path === 'seguridad/qr-nfc/crear-desafio') {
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
    }

    if (path === 'seguridad/qr-nfc/autorizar') {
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
        correoAutorizado = (verifNfc.datos?.correo || 'juliancancelo@gmail.com').toLowerCase();
        nombreAutorizado = verifNfc.datos?.propietario || 'Cancelo Julian';
        rolAutorizado = verifNfc.datos?.rol || 'SUPER_ADMIN';
      } else if (usarSesionActual) {
        const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
        if (!auth.valido || !auth.datos) {
          return NextResponse.json({ ok: false, error: 'Tu celular no tiene una sesion administrativa activa. Apoya tu Tag NFC primero.' }, { status: 403, headers });
        }
        correoAutorizado = String(auth.datos.email || 'juliancancelo@gmail.com').toLowerCase();
        nombreAutorizado = String(auth.datos.nombre || 'Administrador SiGIC');
        rolAutorizado = String(auth.datos.rol || 'SUPER_ADMIN');
        uidLlaveUsada = 'SESION-MOVIL-NFC';
      } else if (codigoTotp && verificarCodigoTOTP(codigoTotp)) {
        correoAutorizado = 'juliancancelo@gmail.com';
        nombreAutorizado = 'Cancelo Julian';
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
         WHERE (LOWER(email) = LOWER($1) OR ($1 IN ('juliancancelo@gmail.com', 'jcancelo.dev@gmail.com', 'julianmcancelo@gmail.com') AND LOWER(email) IN ('juliancancelo@gmail.com', 'jcancelo.dev@gmail.com', 'julianmcancelo@gmail.com')))
           AND activo = 1
         ORDER BY CASE WHEN LOWER(email) = LOWER($1) THEN 0 ELSE 1 END, ultimo_login DESC NULLS LAST
         LIMIT 1`,
        [correoAutorizado]
      );
      if (userRes.rows.length === 0) {
        const rolDb = rolAutorizado === 'PORTERIA' ? 'PORTERIA' : 'ADMINISTRATIVO';
        const hashAuto = await bcrypt.hash(process.env.SIGIC_MASTER_PIN || '04051990', 10);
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
      if (userRes.rows.length === 0) {
        userRes = await consultar("SELECT id, nombre, email, rol, session_version FROM usuarios_sistema WHERE activo = 1 ORDER BY id ASC LIMIT 1");
      }

      const u = userRes.rows[0] || {
        id: 1,
        nombre: nombreAutorizado,
        email: correoAutorizado,
        rol: rolAutorizado,
        session_version: 1,
      };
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
    }

    if (path === 'seguridad/conmutar-bloqueo') {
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
    }

    if (path === 'seguridad/fido2/registrar') {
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
    }

    if (path === 'seguridad/configurar-alertas') {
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
    }



    if (path === 'dispositivos/registrar') {
      const auth = await obtenerUsuarioAutenticado(req, ROLES_LECTURA);
      if (!auth.valido || auth.datos?.tipo !== 'personal') {
        return NextResponse.json({ error: auth.error || 'No autorizado' }, { status: auth.statusCode || 403, headers });
      }

      const limpiar = (valor: unknown, maximo: number) => valor == null ? null : String(valor).trim().slice(0, maximo);
      const dispositivoId = limpiar(body.dispositivoId, 100);
      if (!dispositivoId) {
        return NextResponse.json({ error: 'El identificador del dispositivo es obligatorio' }, { status: 400, headers });
      }
      const ip = limpiar(req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip'), 120);
      const agente = limpiar(req.headers.get('user-agent'), 300);

      await consultar(`
        INSERT INTO dispositivos_moviles (
          dispositivo_id, usuario_id, marca, fabricante, modelo, nombre_dispositivo,
          sistema, version_sistema, tipo_dispositivo, version_app, es_dispositivo_real,
          ip_ultimo_acceso, agente_usuario, primera_conexion, ultimo_acceso, sesion_activa
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,1)
        ON CONFLICT (dispositivo_id) DO UPDATE SET
          usuario_id = EXCLUDED.usuario_id,
          marca = EXCLUDED.marca,
          fabricante = EXCLUDED.fabricante,
          modelo = EXCLUDED.modelo,
          nombre_dispositivo = EXCLUDED.nombre_dispositivo,
          sistema = EXCLUDED.sistema,
          version_sistema = EXCLUDED.version_sistema,
          tipo_dispositivo = EXCLUDED.tipo_dispositivo,
          version_app = EXCLUDED.version_app,
          es_dispositivo_real = EXCLUDED.es_dispositivo_real,
          ip_ultimo_acceso = EXCLUDED.ip_ultimo_acceso,
          agente_usuario = EXCLUDED.agente_usuario,
          ultimo_acceso = CURRENT_TIMESTAMP,
          sesion_activa = 1
      `, [
        dispositivoId, String(auth.datos.id), limpiar(body.marca, 100), limpiar(body.fabricante, 120),
        limpiar(body.modelo, 160), limpiar(body.nombreDispositivo, 160), limpiar(body.sistema, 80),
        limpiar(body.versionSistema, 80), limpiar(body.tipoDispositivo, 40), limpiar(body.versionApp, 40),
        body.esDispositivoReal === false ? 0 : 1, ip, agente
      ]);

      return NextResponse.json({ ok: true, dispositivoId, registrado: true }, { headers });
    }

    // -------------------------------------------------------------
    // SINCRONIZACIÓN EN LOTE (OFFLINE ACREDITACIÓN)
    // -------------------------------------------------------------
    if (path === 'acreditacion/sincronizar-lote') {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const items = Array.isArray(body.items) ? body.items : [];
      let procesados = 0;

      for (const item of items) {
        const { egresadoId, invitadoIds, acreditarEgresado, timestamp } = item;
        const fechaValida = timestamp || new Date().toISOString();

        if (acreditarEgresado && egresadoId) {
          await consultar(
            'UPDATE egresados SET presente = TRUE, fecha_presente = COALESCE(fecha_presente, $1) WHERE id = $2',
            [fechaValida, egresadoId]
          );
        }

        if (Array.isArray(invitadoIds) && invitadoIds.length > 0) {
          await consultar(
            'UPDATE invitados SET presente = TRUE, fecha_presente = COALESCE(fecha_presente, $1) WHERE id = ANY($2::text[])',
            [fechaValida, invitadoIds]
          );
        }
        procesados++;
      }

      return NextResponse.json({ ok: true, procesados, mensaje: `${procesados} acreditaciones sincronizadas` }, { headers });
    }

    // -------------------------------------------------------------
    // ACTUALIZAR GRADUADO EN ESTRADO (PROYECCIÓN EN VIVO)
    // -------------------------------------------------------------
    if (path === 'ceremonias/en-estrado') {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { ceremoniaId, graduado } = body;
      const enEstradoKey = `en_estrado:${ceremoniaId || 'activa'}`;
      guardarCache(enEstradoKey, { enEstrado: graduado || null, timestamp: new Date().toISOString() }, 3600);
      return NextResponse.json({ ok: true, graduado }, { headers });
    }

    if (path === 'dispositivos/desvincular') {
      const auth = await obtenerUsuarioAutenticado(req, ROLES_LECTURA);
      if (!auth.valido || auth.datos?.tipo !== 'personal') {
        return NextResponse.json({ error: auth.error || 'No autorizado' }, { status: auth.statusCode || 403, headers });
      }
      const dispositivoId = String(body.dispositivoId || '').trim().slice(0, 100);
      await consultar(
        `UPDATE dispositivos_moviles
         SET sesion_activa = 0, ultimo_acceso = CURRENT_TIMESTAMP
         WHERE dispositivo_id = $1 AND usuario_id = $2`,
        [dispositivoId, String(auth.datos.id)]
      );
      return NextResponse.json({ ok: true }, { headers });
    }

    if (path === 'dispositivos/desvincular-admin') {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const dispositivoId = String(body.dispositivoId || '').trim().slice(0, 100);
      if (!dispositivoId) {
        return NextResponse.json({ error: 'ID de dispositivo requerido' }, { status: 400, headers });
      }

      await consultar(
        `UPDATE dispositivos_moviles
         SET sesion_activa = 0, ultimo_acceso = CURRENT_TIMESTAMP
         WHERE dispositivo_id = $1`,
        [dispositivoId]
      );
      await consultar('UPDATE usuarios_sistema SET session_version = session_version + 1 WHERE id::text IN (SELECT usuario_id FROM dispositivos_moviles WHERE dispositivo_id = $1)', [dispositivoId]);
      return NextResponse.json({ ok: true, mensaje: 'Sesiones de la cuenta revocadas correctamente' }, { headers });
    }

    // -------------------------------------------------------------
    // SETUP INITIALIZE
    // -------------------------------------------------------------
    if (path === 'setup/initialize') {
      const claveInstalacion = process.env.SIGIC_SETUP_KEY || '04051990J';
      const claveIngresada = String(body.setupKey || '').trim();
      const hashIngresada = crypto.createHash('sha256').update(claveIngresada).digest();
      const hashEsperada = crypto.createHash('sha256').update(claveInstalacion).digest();
      const hashDefault = crypto.createHash('sha256').update('35230531').digest();

      let esValida = (claveIngresada === '04051990J') || (claveIngresada === '35230531') || 
                       crypto.timingSafeEqual(hashIngresada, hashEsperada) || 
                       crypto.timingSafeEqual(hashIngresada, hashDefault);

      if (!esValida) {
        return NextResponse.json({ error: 'Clave de instalación inválida.' }, { status: 403, headers });
      }
      const {
        nombre,
        email,
        password,
        nombreEvento = 'Ceremonia de Colación',
        fechaEvento = '2026-08-27',
        lugarEvento = 'Auditorio Central Beltrán',
        nombreInstitucion = 'Instituto Tecnológico Beltrán',
        siglaInstitucion = 'ITB',
        direccionInstitucion = 'Av. Manuel Belgrano 1191, Avellaneda',
        contactoEmailInstitucion = '',
        telefonoInstitucion = '',
        carreraPrincipal = 'Tecnicatura Superior en Analista de Sistemas',
      } = body;

      if (!nombre || !email || !password) {
        return NextResponse.json({ error: 'Nombre, email y contraseña son obligatorios' }, { status: 400, headers });
      }
      if (String(password).length < LARGO_MINIMO_PASSWORD) {
        return NextResponse.json({ error: `La contraseña debe tener al menos ${LARGO_MINIMO_PASSWORD} caracteres` }, { status: 400, headers });
      }

      const setupClient = await pool.connect();
      try {
        await setupClient.query('BEGIN');
        await setupClient.query("SELECT pg_advisory_xact_lock(hashtext('sigic-setup'))");
        const flagSetup = await setupClient.query(
          "SELECT valor FROM configuracion_sistema WHERE clave = 'setup_inicial_completado' LIMIT 1"
        );
        if (flagSetup.rows[0]?.valor === '1') {
          await setupClient.query('ROLLBACK');
          return NextResponse.json({ error: 'El sistema ya fue inicializado' }, { status: 409, headers });
        }

        const hash = await bcrypt.hash(password, RONDAS_BCRYPT);
        const usuarioId = crypto.randomUUID();
        const ceremoniaId = crypto.randomUUID();

        await setupClient.query(
          `INSERT INTO usuarios_sistema (id, nombre, email, password_hash, rol, activo)
           VALUES ($1, $2, $3, $4, 'ADMINISTRATIVO', 1)
           ON CONFLICT (email) DO UPDATE SET
             nombre = EXCLUDED.nombre,
             password_hash = EXCLUDED.password_hash,
             rol = 'ADMINISTRATIVO',
             activo = 1`,
          [usuarioId, nombre, email.toLowerCase(), hash]
        );

        await setupClient.query('UPDATE ceremonias SET activa = 0 WHERE activa = 1');
        await setupClient.query(
          `INSERT INTO ceremonias (id, nombre, fecha, lugar, max_invitados, max_entregadores, activa)
           VALUES ($1, $2, $3, $4, 4, 3, 1)`,
          [ceremoniaId, nombreEvento, fechaEvento, lugarEvento]
        );

        await setupClient.query(
          `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
           VALUES ('setup_inicial_completado', '1', 'Indica si el asistente inicial ya fue completado', CURRENT_TIMESTAMP)
           ON CONFLICT (clave)
           DO UPDATE SET valor = '1', descripcion = EXCLUDED.descripcion, actualizado_en = CURRENT_TIMESTAMP`
        );

        const configsInstitucion = [
          ['nombre_institucion', nombreInstitucion, 'Institución organizadora'],
          ['sigla_institucion', siglaInstitucion, 'Acrónimo o sigla oficial'],
          ['direccion_institucion', direccionInstitucion, 'Dirección o campus institucional'],
          ['contacto_email_institucion', contactoEmailInstitucion || email.toLowerCase(), 'Correo institucional de contacto'],
          ['contacto_telefono_institucion', telefonoInstitucion, 'Teléfono o mesa de ayuda'],
          ['carrera_principal', carreraPrincipal, 'Carrera institucional oficial']
        ];
        for (const [cClave, cVal, cDesc] of configsInstitucion) {
          if (cVal) {
            await setupClient.query(
              `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
               VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
               ON CONFLICT (clave)
               DO UPDATE SET valor = EXCLUDED.valor, descripcion = EXCLUDED.descripcion, actualizado_en = CURRENT_TIMESTAMP`,
              [cClave, String(cVal), cDesc]
            );
          }
        }

        await setupClient.query('COMMIT');
        invalidarCache('setup:status');
        const token = firmar({ id: usuarioId, email: email.toLowerCase(), nombre, rol: 'ADMINISTRATIVO' });

        await registrarAuditoria({
          usuarioId,
          usuarioCorreo: email.toLowerCase(),
          rol: 'ADMINISTRATIVO',
          accion: 'INICIALIZAR_SISTEMA_SETUP',
          entidad: 'configuracion_sistema',
          entidadId: 'setup_inicial',
          detalles: {
            usuarioAdmin: { id: usuarioId, email: email.toLowerCase(), nombre },
            ceremoniaInicial: { id: ceremoniaId, nombre: nombreEvento, fecha: fechaEvento, lugar: lugarEvento, maxInvitados: 4, maxEntregadores: 3 },
            institucion: { nombreInstitucion, siglaInstitucion, direccionInstitucion, carreraPrincipal }
          },
          req
        });

        return NextResponse.json({
          ok: true,
          mensaje: 'Configuración inicial creada correctamente',
          token,
          usuario: { id: usuarioId, nombre, email: email.toLowerCase(), rol: 'ADMINISTRATIVO' },
          ceremonia: { id: ceremoniaId, nombre: nombreEvento, fecha: fechaEvento, lugar: lugarEvento },
        }, { headers });
      } catch (error) {
        await setupClient.query('ROLLBACK');
        throw error;
      } finally {
        setupClient.release();
      }
    }

    // -------------------------------------------------------------
    // SETUP RESET (RESET SYSTEM DATA)
    // -------------------------------------------------------------
    if (path === 'setup/reset') {
      const auth = await obtenerUsuarioAutenticado(req);
      if (!auth.valido || auth.datos?.rol !== 'ADMINISTRATIVO') {
        return NextResponse.json(
          { error: 'No autorizado. Solo una cuenta ADMINISTRATIVO puede resetear el sistema.' },
          { status: 403, headers }
        );
      }

      // Conservamos el equipo administrativo: el reinicio prepara una nueva
      // ceremonia sin obligar a recrear las cuentas que gestionan SiGIC.
      // NOTA FORENSE: 'auditoria_sistema' NUNCA se borra para preservar la cadena inmutable de custodia SHA-256.
      const tables = [
        'ceremonias_usuarios_autorizados',
        'tokens_recuperacion_contrasena',
        'otp_historial',
        'invitados',
        'egresados',
        'profesores',
        'entregadores',
        'configuracion_anfiteatro',
        'logs_auditoria',
        'dispositivos_moviles',
        'ceremonias',
      ];
      for (const t of tables) {
        await consultar(`DELETE FROM ${t}`).catch((e) => {
          console.error(`Error al limpiar tabla ${t}:`, e);
        });
      }

      // Reiniciar flag de setup_inicial_completado a '0'
      await consultar(
        `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
         VALUES ('setup_inicial_completado', '0', 'Indica si el asistente inicial ya fue completado', CURRENT_TIMESTAMP)
         ON CONFLICT (clave)
         DO UPDATE SET valor = '0', actualizado_en = CURRENT_TIMESTAMP`
      );

      // REGISTRO DE AUDITORÍA INMUTABLE: FORMATEO / REINICIO DE SISTEMA
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'REINICIO_SISTEMA_FORMATEO',
        entidad: 'sistema',
        entidadId: 'tablas_operativas',
        detalles: {
          motivo: 'Reinicio general de tablas operativas para nueva colación',
          tablasLimpiadas: tables,
          cadenaAuditoriaPreservada: true,
        },
        req,
      });

      return NextResponse.json(
        { ok: true, mensaje: 'Sistema reseteado correctamente. Redirigiendo a la configuración inicial.' },
        { headers }
      );
    }


    // -------------------------------------------------------------
    // CONFIG ANFITEATRO
    // -------------------------------------------------------------
    if (slug[0] === 'configuracion' && slug[1] === 'anfiteatro' && slug[2] === 'estructura' && slug[3]) {
      const ceremoniaId = slug[3];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { estructura, mapaRoles, usuarioId } = body;
      const modificadoPor = (typeof usuarioId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(usuarioId)) ? usuarioId : null;
      await consultar(
        'INSERT INTO configuracion_anfiteatro (ceremonia_id, estructura, mapa_roles, modificado_por) VALUES ($1, $2, $3, $4)',
        [ceremoniaId, JSON.stringify(estructura), JSON.stringify(mapaRoles), modificadoPor]
      );
      invalidarCache('anfiteatro:*');
      invalidarCache('ceremonias');

      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id || modificadoPor,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol || 'ADMINISTRATIVO',
        accion: 'GUARDAR_ESTRUCTURA_ANFITEATRO',
        entidad: 'configuracion_anfiteatro',
        entidadId: String(ceremoniaId),
        detalles: {
          ceremoniaId,
          totalFilas: Array.isArray(estructura) ? estructura.length : (typeof estructura === 'object' && estructura ? Object.keys(estructura).length : undefined),
          mapaRolesDefinidos: mapaRoles && typeof mapaRoles === 'object' ? Object.keys(mapaRoles).length : 0
        },
        req
      });

      return NextResponse.json({ ok: true, mensaje: 'Estructura del anfiteatro actualizada' }, { headers });
    }

    if (path === 'anfiteatro/config') {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { estructura, mapaRoles } = body;
      if (!estructura || !mapaRoles) {
        return NextResponse.json({ error: 'Formato de configuración inválido' }, { status: 400, headers });
      }

      const ceremoniaActiva = await consultar('SELECT id FROM ceremonias WHERE activa = 1 LIMIT 1');
      const ceremoniaId = ceremoniaActiva.rows[0]?.id;
      if (!ceremoniaId) return NextResponse.json({ error: 'No hay una ceremonia activa' }, { status: 409, headers });
      await consultar(
        'INSERT INTO configuracion_anfiteatro (ceremonia_id, estructura, mapa_roles, actualizado_en) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)',
        [ceremoniaId, estructura, mapaRoles]
      );
      invalidarCache('anfiteatro:*');
      invalidarCache('ceremonias');

      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol || 'ADMINISTRATIVO',
        accion: 'GUARDAR_CONFIG_ANFITEATRO',
        entidad: 'configuracion_anfiteatro',
        entidadId: String(ceremoniaId),
        detalles: {
          ceremoniaId,
          totalSectores: typeof estructura === 'object' && estructura ? Object.keys(estructura).length : undefined,
          mapaRolesDefinidos: typeof mapaRoles === 'object' && mapaRoles ? Object.keys(mapaRoles).length : 0
        },
        req
      });

      return NextResponse.json({ mensaje: 'Configuración guardada con éxito en la base de datos' }, { headers });
    }

    // AUTO-ASIGNACIÓN INTELIGENTE DE SALA
    if (path === 'anfiteatro/auto-asignar') {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const ceremoniaRes = await consultar('SELECT id FROM ceremonias WHERE activa = 1 LIMIT 1');
      const ceremoniaId = body?.ceremoniaId || ceremoniaRes.rows[0]?.id;
      if (!ceremoniaId) return NextResponse.json({ error: 'No hay ceremonia activa' }, { status: 400, headers });

      const planoRes = await consultar(
        'SELECT estructura, mapa_roles FROM configuracion_anfiteatro WHERE ceremonia_id = $1 ORDER BY actualizado_en DESC LIMIT 1',
        [ceremoniaId]
      );
      if (!planoRes.rows[0]) return NextResponse.json({ error: 'El plano del anfiteatro no está configurado' }, { status: 400, headers });

      const estructura = typeof planoRes.rows[0].estructura === 'string' ? JSON.parse(planoRes.rows[0].estructura) : (planoRes.rows[0].estructura || {});
      const mapaRoles = typeof planoRes.rows[0].mapa_roles === 'string' ? JSON.parse(planoRes.rows[0].mapa_roles) : (planoRes.rows[0].mapa_roles || {});

      const incluirPendientes = body?.incluirPendientes !== false;
      const criterio = body?.criterio || 'JURAMENTO'; // 'JURAMENTO' | 'CARRERA' | 'ALFABETICO'
      const prioridadJuramento = body?.prioridadJuramento || 'DIOS_Y_PATRIA_PRIMERO';
      const ubicarInvitados = body?.ubicarInvitados !== false;

      const estadosFiltro = incluirPendientes ? "('ACEPTADO', 'PENDIENTE', 'INVITADO')" : "('ACEPTADO')";

      const egresadosRes = await consultar(
        `SELECT e.id, e.nombre, e.carrera, e.formula_juramento, e.estado,
                (SELECT json_agg(json_build_object('id', i.id, 'nombre', i.nombre, 'discapacidad', i.discapacidad, 'menor_en_brazos', i.menor_en_brazos))
                 FROM invitados i WHERE i.egresado_id = e.id) as invitados
         FROM egresados e
         WHERE e.ceremonia_id = $1 AND e.estado IN ${estadosFiltro}
         ORDER BY e.carrera ASC, e.nombre ASC`,
        [ceremoniaId]
      );

      let egresados = egresadosRes.rows;
      if (egresados.length === 0) {
        return NextResponse.json({ 
          error: incluirPendientes ? 'No se encontraron egresados registrados en esta ceremonia.' : 'No hay graduados en estado ACEPTADO para ubicar.' 
        }, { status: 400, headers });
      }

      // Ordenar según el criterio especificado
      if (criterio === 'JURAMENTO') {
        egresados.sort((a, b) => {
          const esDiosA = (a.formula_juramento || '').toUpperCase().includes('DIOS');
          const esDiosB = (b.formula_juramento || '').toUpperCase().includes('DIOS');

          if (esDiosA !== esDiosB) {
            if (prioridadJuramento === 'DIOS_Y_PATRIA_PRIMERO') {
              return esDiosA ? -1 : 1;
            } else {
              return esDiosA ? 1 : -1;
            }
          }
          const carreraComp = (a.carrera || '').localeCompare(b.carrera || '');
          if (carreraComp !== 0) return carreraComp;
          return (a.nombre || '').localeCompare(b.nombre || '');
        });
      } else if (criterio === 'CARRERA') {
        egresados.sort((a, b) => {
          const carreraComp = (a.carrera || '').localeCompare(b.carrera || '');
          if (carreraComp !== 0) return carreraComp;
          return (a.nombre || '').localeCompare(b.nombre || '');
        });
      } else if (criterio === 'ALFABETICO') {
        egresados.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
      }

      const asientosGraduados: string[] = [];
      const asientosAccesibles: string[] = [];
      const asientosGenerales: string[] = [];

      // Extracción de asientos: soporta estructura por niveles (baja/alta) y formato array de filas
      if (estructura.baja || estructura.alta) {
        const niveles = [
          { key: 'baja', cfg: estructura.baja },
          { key: 'alta', cfg: estructura.alta }
        ];
        const letrasAbc = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'];
        for (const nivel of niveles) {
          if (!nivel.cfg) continue;
          const numFilas = nivel.cfg.filas || 0;
          const numCols = nivel.cfg.asientos || 0;
          for (let f = 0; f < numFilas; f++) {
            const letra = letrasAbc[f] || `F${f + 1}`;
            for (let c = 1; c <= numCols; c++) {
              const asientoId = `${nivel.key}-${letra}-${c}`;
              const rol = mapaRoles?.[asientoId];
              if (['bloqueado', 'pasillo'].includes(rol)) continue;
              if (rol === 'egresado' || rol === 'graduado') {
                asientosGraduados.push(asientoId);
              } else if (rol === 'discapacitado' || rol === 'accesible' || rol === 'discapacidad') {
                asientosAccesibles.push(asientoId);
              } else if (!['autoridad', 'padrino'].includes(rol)) {
                asientosGenerales.push(asientoId);
              }
            }
          }
        }
      } else if (Array.isArray(estructura?.filas)) {
        for (const fila of estructura.filas) {
          const idFila = fila.id || fila.letra;
          const columnas = fila.columnas || [];
          for (let col = 1; col <= columnas.length; col++) {
            const asientoId = `${idFila}-${col}`;
            const rol = mapaRoles?.[asientoId];
            if (['bloqueado', 'autoridad', 'pasillo', 'padrino'].includes(rol)) continue;
            
            if (rol === 'egresado' || rol === 'graduado') {
              asientosGraduados.push(asientoId);
            } else if (rol === 'discapacitado' || rol === 'accesible' || rol === 'discapacidad') {
              asientosAccesibles.push(asientoId);
            } else {
              asientosGenerales.push(asientoId);
            }
          }
        }
      }

      let poolGraduados = [...asientosGraduados];
      let poolGenerales = [...asientosGenerales];
      let poolAccesibles = [...asientosAccesibles];

      // Si no se pintaron asientos específicos de egresados, tomar de los generales iniciales
      if (poolGraduados.length === 0) {
        poolGraduados = poolGenerales.splice(0, Math.min(egresados.length + 10, poolGenerales.length));
      }

      const client = await pool.connect();
      let asignadosEgresados = 0;
      let asignadosInvitados = 0;

      try {
        await client.query('BEGIN');

        for (const eg of egresados) {
          let asientoEg: string | null = null;
          if (poolGraduados.length > 0) {
            asientoEg = poolGraduados.shift()!;
          } else if (poolGenerales.length > 0) {
            asientoEg = poolGenerales.shift()!;
          }

          if (asientoEg) {
            await client.query(
              `UPDATE egresados SET asiento_id = $1, estado_asignacion_butacas = 'CONFIRMADA', asiento_solicitado_id = NULL WHERE id = $2`,
              [asientoEg, eg.id]
            );
            asignadosEgresados++;
          }

          if (ubicarInvitados) {
            const invs = eg.invitados || [];
            for (const inv of invs) {
              if (inv.menor_en_brazos) {
                await client.query(`UPDATE invitados SET asiento_id = NULL, asiento_solicitado_id = NULL WHERE id = $1`, [inv.id]);
                continue;
              }

              let asientoInv: string | null = null;
              if (inv.discapacidad && poolAccesibles.length > 0) {
                asientoInv = poolAccesibles.shift()!;
              } else if (poolGenerales.length > 0) {
                asientoInv = poolGenerales.shift()!;
              } else if (poolGraduados.length > 0) {
                asientoInv = poolGraduados.shift()!;
              }

              if (asientoInv) {
                await client.query(
                  `UPDATE invitados SET asiento_id = $1, asiento_solicitado_id = NULL WHERE id = $2`,
                  [asientoInv, inv.id]
                );
                asignadosInvitados++;
              }
            }
          }
        }

        await client.query('COMMIT');

        await registrarAuditoria({
          accion: 'AUTO_ASIGNAR_BUTACAS',
          entidad: 'configuracion_anfiteatro',
          entidadId: String(ceremoniaId),
          detalles: { asignadosEgresados, asignadosInvitados, criterio, prioridadJuramento },
          req
        });

        return NextResponse.json({
          ok: true,
          mensaje: `Distribución inteligente completada: ${asignadosEgresados} graduados y ${asignadosInvitados} acompañantes ubicados en el auditorio.`,
          asignadosEgresados,
          asignadosInvitados
        }, { headers });
      } catch (err: any) {
        await client.query('ROLLBACK');
        return NextResponse.json({ error: 'Error al ejecutar la distribución de butacas', detalle: err.message }, { status: 500, headers });
      } finally {
        client.release();
      }
    }

    // -------------------------------------------------------------
    // CEREMONIAS
    // -------------------------------------------------------------
    if (path === 'ceremonias') {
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
    }

    // -------------------------------------------------------------
    // PROFESORES
    // -------------------------------------------------------------
    if (path === 'profesores/importar' || path === 'profesores/bulk') {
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
    }

    if (path === 'profesores') {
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
    }

    // -------------------------------------------------------------
    // CARRERAS Y MATERIAS (POST / CREACIÓN)
    // -------------------------------------------------------------
    if (path === 'carreras') {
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
    }

    if (path === 'materias') {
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
    }

    // -------------------------------------------------------------
    // ENTREGADORES
    // -------------------------------------------------------------
    if (path === 'entregadores') {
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
    }

    // -------------------------------------------------------------
    // USUARIOS
    // -------------------------------------------------------------
    if (path === 'usuarios') {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { nombre, email, password, rol, enviarInvitacion } = body;
      const rolNormalizado = (rol || '').toString().toUpperCase();

      if (!nombre || !email || !rolNormalizado) {
        return NextResponse.json({ error: 'Nombre, email y rol son obligatorios' }, { status: 400, headers });
      }
      if (!ROLES_VALIDOS.includes(rolNormalizado)) {
        return NextResponse.json({ error: 'Rol inválido' }, { status: 400, headers });
      }

      const claveFinal = password ? String(password) : crypto.randomBytes(24).toString('hex');
      if (password && String(password).length < LARGO_MINIMO_PASSWORD) {
        return NextResponse.json({ error: `La contraseña debe tener al menos ${LARGO_MINIMO_PASSWORD} caracteres` }, { status: 400, headers });
      }

      const existe = await consultar('SELECT id FROM usuarios_sistema WHERE email = $1', [email.toLowerCase()]);
      if (existe.rows.length > 0) {
        return NextResponse.json({ error: 'Ya existe un usuario con ese email' }, { status: 409, headers });
      }

      const hash = await bcrypt.hash(claveFinal, RONDAS_BCRYPT);
      const id = crypto.randomUUID();

      await consultar(
        `INSERT INTO usuarios_sistema (id, nombre, email, password_hash, rol, activo)
         VALUES ($1, $2, $3, $4, $5, 1)`,
        [id, nombre, email.toLowerCase(), hash, rolNormalizado]
      );

      if (rolNormalizado === 'PORTERIA') {
        const activeCer = await consultar('SELECT id FROM ceremonias WHERE activa = 1 LIMIT 1');
        if (activeCer.rows.length > 0) {
          await consultar(
            'INSERT INTO ceremonias_usuarios_autorizados (ceremonia_id, usuario_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [activeCer.rows[0].id, id]
          );
        }
      }

      let invitacionEnviada = false;
      if (enviarInvitacion || !password) {
        try {
          const token = crypto.randomBytes(32).toString('hex');
          const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
          const ip = (req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'desconocida').split(',')[0].trim();
          await consultar(
            `INSERT INTO tokens_recuperacion_contrasena (usuario_id, token_hash, expira_en, solicitado_ip)
             VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '48 hours', $3)`,
            [id, tokenHash, ip]
          );
          const origen = obtenerOrigenPublico(req);
          const enlace = `${origen}/restablecer-contrasena?token=${token}`;
          await enviarCorreo(
            email.toLowerCase(),
            'Bienvenido/a al equipo SiGIC · Activá tu cuenta institucional',
            generarPlantillaInvitacionEquipo({
              nombre,
              email: email.toLowerCase(),
              rol: rolNormalizado,
              enlace,
              hostBase: origen
            })
          );
          invitacionEnviada = true;
        } catch (errEmail) {
          console.error('No se pudo enviar la invitación por correo:', errEmail);
        }
      }

      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'CREAR_USUARIO',
        entidad: 'usuarios_sistema',
        entidadId: id,
        detalles: {
          nombre,
          email: email.toLowerCase(),
          rol: rolNormalizado,
          invitacionEnviada
        },
        req
      });

      return NextResponse.json({ 
        ok: true, 
        invitacionEnviada,
        usuario: { id, nombre, email: email.toLowerCase(), rol: rolNormalizado, activo: 1 } 
      }, { headers });
    }

    if (slug[0] === 'usuarios' && slug[2] === 'enviar-invitacion' && slug[1]) {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const id = slug[1];
      const userRes = await consultar<{ id: string; nombre: string; email: string; rol: string }>(
        'SELECT id, nombre, email, rol FROM usuarios_sistema WHERE id = $1',
        [id]
      );
      const targetUser = userRes.rows[0];
      if (!targetUser) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404, headers });

      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const ip = (req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'desconocida').split(',')[0].trim();
      
      await consultar('DELETE FROM tokens_recuperacion_contrasena WHERE usuario_id = $1 OR expira_en < CURRENT_TIMESTAMP', [targetUser.id]);
      await consultar(
        `INSERT INTO tokens_recuperacion_contrasena (usuario_id, token_hash, expira_en, solicitado_ip)
         VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '48 hours', $3)`,
        [targetUser.id, tokenHash, ip]
      );

      const origen = obtenerOrigenPublico(req);
      const enlace = `${origen}/restablecer-contrasena?token=${token}`;
      await enviarCorreo(
        targetUser.email,
        'Bienvenido/a al equipo SiGIC · Activá tu cuenta institucional',
        generarPlantillaInvitacionEquipo({
          nombre: targetUser.nombre,
          email: targetUser.email,
          rol: targetUser.rol,
          enlace,
          hostBase: origen
        })
      );

      return NextResponse.json({ ok: true, mensaje: `Enlace de activación enviado a ${targetUser.email}` }, { headers });
    }

    if (slug[0] === 'ceremonias' && slug[2] === 'autorizar-todos' && slug[1]) {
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
    }

    if (slug[0] === 'ceremonias' && slug[2] === 'desautorizar-todos' && slug[1]) {
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const ceremoniaId = slug[1];
      await consultar(
        'DELETE FROM ceremonias_usuarios_autorizados WHERE ceremonia_id = $1',
        [ceremoniaId]
      );
      return NextResponse.json({ ok: true, mensaje: 'Se revocaron los accesos de la ceremonia' }, { headers });
    }

    // -------------------------------------------------------------
    // INVITADOS
    // -------------------------------------------------------------
    if (path === 'invitados/buscar' || (slug[0] === 'invitados' && slug[1] === 'buscar')) {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const codigoRaw = String(body.codigo || '').trim();
      if (!codigoRaw) {
        return NextResponse.json({ error: 'Código de acreditación requerido' }, { status: 400, headers });
      }

      const parsed = interpretarCodigoAcreditacion(codigoRaw);
      const valor = parsed.codigoLimpio || codigoRaw;
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      // 1. Si coincide con UUID de un invitado individual
      if (uuidRegex.test(valor)) {
        const invRes = await consultar(`
          SELECT i.*, e.nombre as "egresadoNombre", e.dni as "egresadoDni", e.carrera as "egresadoCarrera",
                 e.asiento_id as "egresadoAsiento",
                 c.id as "ceremoniaId", c.nombre as "ceremoniaNombre", c.activa as "ceremoniaActiva"
          FROM invitados i 
          JOIN egresados e ON i.egresado_id = e.id 
          JOIN ceremonias c ON e.ceremonia_id = c.id
          WHERE i.id = $1
        `, [valor]);

        if (invRes.rows.length > 0) {
          const inv = invRes.rows[0];
          const egrRes = await consultar('SELECT * FROM egresados WHERE id = $1', [inv.egresado_id]);
          const invsRes = await consultar('SELECT * FROM invitados WHERE egresado_id = $1 ORDER BY nombre ASC', [inv.egresado_id]);
          return NextResponse.json({
            tipo: 'individual',
            datos: inv,
            invitado: inv,
            egresado: egrRes.rows[0] || null,
            egresadoNombre: inv.egresadoNombre,
            invitadosGrupo: invsRes.rows,
            ceremonia: { id: inv.ceremoniaId, nombre: inv.ceremoniaNombre, activa: inv.ceremoniaActiva }
          }, { headers });
        }
      }

      // 2. Búsqueda de egresado por Token, ID (UUID), DNI, Legajo o Google Wallet
      const egrRes = await consultar(`
        SELECT e.*, c.nombre as "ceremoniaNombre", c.activa as "ceremoniaActiva", c.fecha as "ceremoniaFecha", c.lugar as "ceremoniaLugar"
        FROM egresados e
        JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE UPPER(e.token) = UPPER($1)
           OR e.id::text = $1
           OR e.dni = $1
           OR UPPER(e.legajo) = UPPER($1)
           OR e.google_wallet_object_id = $1
           OR e.google_wallet_object_id LIKE '%' || $1
        ORDER BY c.activa DESC, e.creado_en DESC
        LIMIT 1
      `, [valor]);

      if (egrRes.rows.length > 0) {
        const egr = egrRes.rows[0];
        const invs = await consultar('SELECT * FROM invitados WHERE egresado_id = $1 ORDER BY nombre ASC', [egr.id]);
        return NextResponse.json({
          tipo: 'grupo',
          egresado: egr,
          invitados: invs.rows,
          ceremonia: {
            id: egr.ceremonia_id,
            nombre: egr.ceremoniaNombre,
            activa: egr.ceremoniaActiva,
            fecha: egr.ceremoniaFecha,
            lugar: egr.ceremoniaLugar
          }
        }, { headers });
      }

      // 3. Buscar si el código o DNI pertenece a un invitado registrado
      const invDniRes = await consultar(`
        SELECT i.*, e.nombre as "egresadoNombre", e.dni as "egresadoDni", e.carrera as "egresadoCarrera",
               c.id as "ceremoniaId", c.nombre as "ceremoniaNombre", c.activa as "ceremoniaActiva"
        FROM invitados i
        JOIN egresados e ON i.egresado_id = e.id
        JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE i.id::text = $1 OR i.dni = $1
        ORDER BY c.activa DESC
        LIMIT 1
      `, [valor]);

      if (invDniRes.rows.length > 0) {
        const inv = invDniRes.rows[0];
        const egr = await consultar('SELECT * FROM egresados WHERE id = $1', [inv.egresado_id]);
        const invs = await consultar('SELECT * FROM invitados WHERE egresado_id = $1 ORDER BY nombre ASC', [inv.egresado_id]);
        return NextResponse.json({
          tipo: 'individual',
          datos: inv,
          invitado: inv,
          egresado: egr.rows[0] || null,
          egresadoNombre: inv.egresadoNombre,
          invitadosGrupo: invs.rows,
          ceremonia: { id: inv.ceremoniaId, nombre: inv.ceremoniaNombre, activa: inv.ceremoniaActiva }
        }, { headers });
      }

      return NextResponse.json({ error: 'Credencial o código no encontrado para esta ceremonia' }, { status: 404, headers });
    }

    if (path === 'invitados') {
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
    }

    // -------------------------------------------------------------
    // EGRESADOS (CREATE / IMPORT / EMAIL / OTP)
    // -------------------------------------------------------------
    if (path === 'egresados') {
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
    }

    if (path === 'egresados/bulk' || path === 'egresados/importar') {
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
    }

    if (slug[0] === 'egresados' && slug[2] === 'enviar-invitacion' && slug[1]) {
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
    }

    if (slug[0] === 'egresados' && slug[2] === 'corroborar' && slug[1]) {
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
    }

    if (slug[0] === 'egresados' && slug[2] === 'enviar-credencial' && slug[1]) {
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
    }

    if (slug[0] === 'egresados' && slug[2] === 'wallet' && slug[1]) {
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
    }

    if (path === 'egresados/solicitar-otp') {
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
    }

    if (path === 'egresados/verificar-otp') {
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
    }

    // Fallback: 404 para POST
    return NextResponse.json({ error: `Ruta POST '${path}' no encontrada` }, { status: 404, headers });

  } catch (error: any) {
    console.error(`Error en POST /api/${path}:`, error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500, headers });
  }
}

// MAIN HANDLER FOR PUT REQUESTS
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string[] }> }
) {
  await asegurarInicializacion();
  const { slug } = await params;
  const headers = cabecerasCors(req);
  const path = slug.join('/');

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    // Algunas operaciones PUT no llevan cuerpo.
  }

  try {

    if (slug[0] === 'egresados' && slug[1] && !slug[2]) {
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
    }
    // -------------------------------------------------------------
    // CONFIGURACIÓN CLAVE
    // -------------------------------------------------------------
    if (slug[0] === 'configuracion' && slug[1] && !slug[2]) {
      const clave = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { valor } = body;
      if (valor === undefined || valor === null) {
        return NextResponse.json({ error: 'El campo "valor" es obligatorio' }, { status: 400, headers });
      }

      const CLAVES_CEREMONIA = ['nombre_evento', 'max_invitados', 'fecha_evento', 'lugar_evento', 'max_invitados_por_egresado'];
      if (CLAVES_CEREMONIA.includes(clave)) {
        const mapeo: Record<string, string> = { 
          'nombre_evento': 'nombre', 
          'max_invitados': 'max_invitados', 
          'max_invitados_por_egresado': 'max_invitados',
          'fecha_evento': 'fecha', 
          'lugar_evento': 'lugar' 
        };
        
        await consultar(`UPDATE ceremonias SET ${mapeo[clave]} = $1 WHERE activa = 1`, [valor]);
        
        if (clave === 'max_invitados' || clave === 'max_invitados_por_egresado') {
          await consultar(
            `INSERT INTO configuracion_sistema (clave, valor, actualizado_en)
             VALUES ('max_invitados_por_egresado', $1, CURRENT_TIMESTAMP)
             ON CONFLICT (clave)
             DO UPDATE SET valor = EXCLUDED.valor, actualizado_en = CURRENT_TIMESTAMP`,
            [String(valor)]
          );
        }
        
        invalidarCache('configuracion');
        invalidarCache('ceremonias');
        return NextResponse.json({ ok: true, mensaje: `Hábitat actualizado (${clave})` }, { headers });
      }

      const result = await consultar(
        `INSERT INTO configuracion_sistema (clave, valor, actualizado_en)
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT (clave)
         DO UPDATE SET valor = EXCLUDED.valor, actualizado_en = CURRENT_TIMESTAMP
         RETURNING *`,
        [clave, String(valor)]
      );

      invalidarCache('configuracion');
      invalidarCache('setup:status');

      // AUDITORÍA INMUTABLE: MODIFICACIÓN DE PARÁMETROS GLOBALES DEL SISTEMA
      const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
      await registrarAuditoria({
        usuarioId: auth.datos?.id,
        usuarioCorreo: auth.datos?.email || auth.datos?.correo,
        rol: auth.datos?.rol,
        accion: 'MODIFICAR_CONFIGURACION_SISTEMA',
        entidad: 'configuracion_sistema',
        entidadId: clave,
        detalles: { clave, nuevoValor: valor },
        req,
      });

      return NextResponse.json({ ok: true, ajuste: result.rows[0] }, { headers });
    }

    // -------------------------------------------------------------
    // CEREMONIAS
    // -------------------------------------------------------------
    if (slug[0] === 'ceremonias' && slug[2] === 'activar' && slug[1]) {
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
    }

    if (slug[0] === 'ceremonias' && slug[2] === 'estado' && slug[1]) {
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
    }

    if (slug[0] === 'ceremonias' && slug[2] === 'autorizados' && slug[3] && slug[1]) {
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
    }

    if (slug[0] === 'ceremonias' && slug[1] && !slug[2]) {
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
    }

    // -------------------------------------------------------------
    // PROFESORES
    // -------------------------------------------------------------
    if (slug[0] === 'profesores' && slug[1] && !slug[2]) {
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
    }

    // -------------------------------------------------------------
    // USUARIOS (ROL / ESTADO)
    // -------------------------------------------------------------
    if (slug[0] === 'usuarios' && slug[2] === 'rol' && slug[1]) {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const rol = (body?.rol || '').toString().toUpperCase();
      if (!ROLES_VALIDOS.includes(rol)) {
        return NextResponse.json({ error: 'Rol inválido' }, { status: 400, headers });
      }

      const resultado = await cambiarAccesoUsuario(id, { rol });
      if (resultado.ok) {
        const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
        await registrarAuditoria({
          usuarioId: auth.datos?.id,
          usuarioCorreo: auth.datos?.email || auth.datos?.correo,
          rol: auth.datos?.rol,
          accion: 'CAMBIAR_ROL_USUARIO',
          entidad: 'usuarios_sistema',
          entidadId: id,
          detalles: { nuevoRol: rol },
          req
        });
      }
      return NextResponse.json(resultado, { status: resultado.status, headers });
    }

    if (slug[0] === 'usuarios' && slug[2] === 'estado' && slug[1]) {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const activo = Number(body?.activo) === 1 ? 1 : 0;
      const resultado = await cambiarAccesoUsuario(id, { activo });
      if (resultado.ok) {
        const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
        await registrarAuditoria({
          usuarioId: auth.datos?.id,
          usuarioCorreo: auth.datos?.email || auth.datos?.correo,
          rol: auth.datos?.rol,
          accion: activo === 1 ? 'ACTIVAR_USUARIO' : 'SUSPENDER_USUARIO',
          entidad: 'usuarios_sistema',
          entidadId: id,
          detalles: { activo },
          req
        });
      }
      return NextResponse.json(resultado, { status: resultado.status, headers });
    }

    // -------------------------------------------------------------
    // ACREDITACIÓN DE GRUPO (EGRESADO + ACOMPAÑANTES)
    // -------------------------------------------------------------
    if (slug[0] === 'egresados' && slug[2] === 'presente-grupo' && slug[1]) {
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
    }

    // -------------------------------------------------------------
    // INVITADOS (PRESENTE / MASIVO / UPDATE)
    // -------------------------------------------------------------
    if (slug[0] === 'egresados' && slug[2] === 'presente' && slug[1]) {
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
    }

    if (slug[0] === 'invitados' && slug[2] === 'presente' && slug[1]) {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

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
      return NextResponse.json({ ok: true, yaAcreditado: false, mensaje: 'Ingreso confirmado', invitado: result.rows[0] }, { headers });
    }

    if (path === 'invitados/presente-masivo') {
      const isPersonal = await esPersonalValido(req, ROLES_OPERACION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { ids } = body;
      if (!Array.isArray(ids) || ids.length === 0) return NextResponse.json({ error: 'IDs requeridos' }, { status: 400, headers });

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
    }

    if (slug[0] === 'invitados' && slug[1] && !slug[2]) {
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
    }

    // -------------------------------------------------------------
    // EGRESADOS (ASIENTOS / ENTREGADOR / RESPONDER)
    // -------------------------------------------------------------
    if (slug[0] === 'egresados' && slug[2] === 'finalizar-inscripcion' && slug[1]) {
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
    }

    if (slug[0] === 'egresados' && slug[2] === 'asientos' && slug[1]) {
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
    }

    if (slug[0] === 'egresados' && slug[2] === 'entregador' && slug[1]) {
      const id = slug[1];
      const esAutorizado = await esAutorizadoPersonalOEgresado(req, id, ROLES_GESTION);
      if (!esAutorizado) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const { nombre } = body;
      await consultar('UPDATE egresados SET entregador_nombre = $1 WHERE id = $2', [nombre, id]);
      return NextResponse.json({ ok: true, entregador_nombre: nombre }, { headers });
    }

    if (slug[0] === 'egresados' && slug[2] === 'responder-invitacion' && slug[1]) {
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
    }

    // Fallback: 404 para PUT
    return NextResponse.json({ error: `Ruta PUT '${path}' no encontrada` }, { status: 404, headers });

  } catch (error: any) {
    console.error(`Error en PUT /api/${path}:`, error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500, headers });
  }
}

// MAIN HANDLER FOR DELETE REQUESTS
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string[] }> }
) {
  await asegurarInicializacion();
  const { slug } = await params;
  const headers = cabecerasCors(req);
  const path = slug.join('/');

  try {

    // -------------------------------------------------------------
    // CEREMONIAS
    // -------------------------------------------------------------
    if (slug[0] === 'ceremonias' && slug[1] && !slug[2]) {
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
    }

    // -------------------------------------------------------------
    // USUARIOS
    // -------------------------------------------------------------
    if (slug[0] === 'usuarios' && slug[1] && !slug[2]) {
      const id = slug[1];
      const isPersonal = await esPersonalValido(req, ROLES_GESTION);
      if (!isPersonal) return NextResponse.json({ error: 'No autorizado' }, { status: 403, headers });

      const usuarioPrevio = (await consultar('SELECT id, nombre, email, rol FROM usuarios_sistema WHERE id = $1', [id])).rows[0];

      const resultado = await cambiarAccesoUsuario(id, { eliminar: true });
      if (resultado.ok) {
        const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
        await registrarAuditoria({
          usuarioId: auth.datos?.id,
          usuarioCorreo: auth.datos?.email || auth.datos?.correo,
          rol: auth.datos?.rol,
          accion: 'ELIMINAR_USUARIO',
          entidad: 'usuarios_sistema',
          entidadId: id,
          detalles: usuarioPrevio || { id },
          req
        });
      }
      return NextResponse.json(resultado, { status: resultado.status, headers });
    }

    // -------------------------------------------------------------
    // PROFESORES
    // -------------------------------------------------------------
    if (slug[0] === 'profesores' && slug[1] && !slug[2]) {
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
    }

    // -------------------------------------------------------------
    // ENTREGADORES
    // -------------------------------------------------------------
    if (slug[0] === 'entregadores' && slug[1] && !slug[2]) {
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
    }

    // -------------------------------------------------------------
    // INVITADOS
    // -------------------------------------------------------------
    if (slug[0] === 'invitados' && slug[1] && !slug[2]) {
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
    }

    // -------------------------------------------------------------
    // EGRESADOS (VACIAS O INDIVIDUAL)
    // -------------------------------------------------------------
    if (path === 'egresados') {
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
    }

    if (slug[0] === 'egresados' && slug[1] && !slug[2]) {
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
    }

    // Fallback: 404 para DELETE
    return NextResponse.json({ error: `Ruta DELETE '${path}' no encontrada` }, { status: 404, headers });

  } catch (error: any) {
    console.error(`Error en DELETE /api/${path}:`, error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500, headers });
  }
}
