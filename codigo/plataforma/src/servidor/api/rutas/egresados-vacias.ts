// Rutas de la API: Egresados: altas vacías o individuales.
// Dividido de egresados.ts sin cambiar la lógica (ver BITACORA.md, entrada 43). El orden de las rutas se conserva.
import { NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION } from '@/servidor/autenticacion/verificar-sesion';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasEgresadosVacias: Ruta[] = [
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
