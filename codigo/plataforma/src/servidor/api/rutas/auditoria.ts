// Rutas de la API: Registro de auditoría.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION } from '@/servidor/autenticacion/verificar-sesion';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasAuditoria: Ruta[] = [
  // REGISTRO DE AUDITORÍA (AUDIT LOG - EXCLUSIVO AUTORIDAD CANCELO)
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'auditoria',
    manejar: async ({ req, headers }) => {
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
    },
  },
];
