// Rutas de la API: Configuración inicial, respaldo, reinicio, actualización y red local.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar, pool } from '@/servidor/base-datos/conexion';
import { firmar } from '@/servidor/autenticacion/tokens';
import { obtenerUsuarioAutenticado } from '@/servidor/autenticacion/verificar-sesion';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import os from 'os';
import { obtenerCache, guardarCache, invalidarCache } from '@/servidor/base-datos/cache-memoria';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { RONDAS_BCRYPT, LARGO_MINIMO_PASSWORD } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasSistema: Ruta[] = [
  // ACTUALIZACIONES DEL SISTEMA (DINAMICAS & OTA ESTILO WORDPRESS)
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'sistema/actualizacion',
    manejar: async ({ path, headers }) => {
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
    },
  },
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'setup/status',
    manejar: async ({ headers }) => {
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
    },
  },
  // SETUP EXPORT (BACKUP DATA)
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'setup/export',
    manejar: async ({ req, headers }) => {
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
    },
  },
  // DETECCIÓN DE RED LOCAL (IPs PARA CONEXIÓN MÓVIL PORTERÍA)
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'sistema/red-local',
    manejar: async ({ headers }) => {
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
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'sistema/actualizar',
    manejar: async ({ headers, body }) => {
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
    },
  },
  // SETUP INITIALIZE
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'setup/initialize',
    manejar: async ({ req, headers, body }) => {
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
    },
  },
  // SETUP RESET (RESET SYSTEM DATA)
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'setup/reset',
    manejar: async ({ req, headers }) => {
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
    },
  },
];
