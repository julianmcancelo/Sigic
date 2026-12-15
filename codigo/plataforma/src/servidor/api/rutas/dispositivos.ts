// Rutas de la API: Dispositivos móviles de portería vinculados.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_LECTURA } from '@/servidor/autenticacion/verificar-sesion';
import { esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasDispositivos: Ruta[] = [
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'dispositivos',
    manejar: async ({ req, headers }) => {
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
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'dispositivos/registrar',
    manejar: async ({ req, headers, body }) => {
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
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'dispositivos/desvincular',
    manejar: async ({ req, headers, body }) => {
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
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'dispositivos/desvincular-admin',
    manejar: async ({ req, headers, body }) => {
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
    },
  },
];
