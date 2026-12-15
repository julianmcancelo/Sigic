// Rutas de la API: Usuarios del sistema (personal): alta, rol, estado, invitación y QR de acceso.
// Extraídas sin cambios del antiguo app/api/[...slug]/route.ts (ver BITACORA.md, entrada 3).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide
// y devuelve una respuesta.
import { NextResponse } from 'next/server';
import { obtenerOrigenPublico } from '@/servidor/origen/origen-publico';
import { cambiarAccesoUsuario } from '@/servidor/autenticacion/acceso-usuarios';
import { consultar } from '@/servidor/base-datos/conexion';
import { firmar } from '@/servidor/autenticacion/tokens';
import { obtenerUsuarioAutenticado, ROLES_GESTION, ROLES_OPERACION } from '@/servidor/autenticacion/verificar-sesion';
import { enviarCorreo, generarPlantillaInvitacionEquipo } from '@/servidor/correo/correo';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { RONDAS_BCRYPT, LARGO_MINIMO_PASSWORD, ROLES_VALIDOS, esPersonalValido } from '@/servidor/api/ayudantes';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasUsuarios: Ruta[] = [
  // USUARIOS
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'usuarios',
    manejar: async ({ req, headers }) => {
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
    },
  },
  {
    metodo: 'GET',
    coincide: ({ slug }) => slug[0] === 'usuarios' && slug[2] === 'token' && slug[1],
    manejar: async ({ req, slug, headers }) => {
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
    },
  },
  // USUARIOS
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'usuarios',
    manejar: async ({ req, headers, body }) => {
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
    },
  },
  {
    metodo: 'POST',
    coincide: ({ slug }) => slug[0] === 'usuarios' && slug[2] === 'enviar-invitacion' && slug[1],
    manejar: async ({ req, slug, headers }) => {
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
    },
  },
  // USUARIOS (ROL / ESTADO)
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'usuarios' && slug[2] === 'rol' && slug[1],
    manejar: async ({ req, slug, headers, body }) => {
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
    },
  },
  {
    metodo: 'PUT',
    coincide: ({ slug }) => slug[0] === 'usuarios' && slug[2] === 'estado' && slug[1],
    manejar: async ({ req, slug, headers, body }) => {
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
    },
  },
  // USUARIOS
  {
    metodo: 'DELETE',
    coincide: ({ slug }) => slug[0] === 'usuarios' && slug[1] && !slug[2],
    manejar: async ({ req, slug, headers }) => {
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
    },
  },
];
