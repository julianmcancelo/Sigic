// Rutas de la API: Ajustes del sistema y estructura del anfiteatro.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar, pool } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION } from '@/servidor/autenticacion/verificar-sesion';
import { obtenerCache, guardarCache, invalidarCache } from '@/servidor/base-datos/cache-memoria';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasConfiguracion: Ruta[] = [
  // CONFIGURACIÓN
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'configuracion',
    manejar: async ({ headers }) => {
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
    },
  },
  // CONFIG ANFITEATRO ESTRUCTURA POR CEREMONIA
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'configuracion' && slug[1] === 'anfiteatro' && slug[2] === 'estructura' && slug[3],
    manejar: async ({ slug, headers }) => {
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
    },
  },
  // ANFITEATRO CONFIG
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'anfiteatro/config',
    manejar: async ({ headers }) => {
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
    },
  },
  // CONFIG ANFITEATRO
  {
    metodo: 'POST',
    coincide: ({ slug }) => slug[0] === 'configuracion' && slug[1] === 'anfiteatro' && slug[2] === 'estructura' && slug[3],
    manejar: async ({ req, slug, headers, body }) => {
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
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'anfiteatro/config',
    manejar: async ({ req, headers, body }) => {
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
    },
  },
  // AUTO-ASIGNACIÓN INTELIGENTE DE SALA
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'anfiteatro/auto-asignar',
    manejar: async ({ req, headers, body }) => {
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
    },
  },
  // CONFIGURACIÓN CLAVE
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'configuracion' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers, body }) => {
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
    },
  },
];
