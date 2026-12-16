// «Enviar un correo» (/enviar): el organizador le manda un mensaje a muchos.
//
// - GET  /api/comunicados/permiso        ¿puede usarlo quien pide?
// - POST /api/comunicados/destinatarios  arma la lista en el servidor
// - POST /api/comunicados/prueba         se lo manda sólo a quien lo escribe
// - POST /api/comunicados/enviar         manda a una tanda chica (hasta 5)
//
// El navegador manda las tandas una tras otra y muestra el avance; así ningún
// pedido tarda demasiado. Los correos siempre se buscan acá en la base: nunca se
// usan los que manda el navegador.
import { NextRequest, NextResponse } from 'next/server';
import { consultar } from '@/servidor/base-datos/conexion';
import { obtenerUsuarioAutenticado, ROLES_GESTION } from '@/servidor/autenticacion/verificar-sesion';
import { registrarAuditoria } from '@/servidor/auditoria/auditoria';
import { enviarCorreo, generarPlantillaComunicado } from '@/servidor/correo/correo';
import { LARGO_MAXIMO_ASUNTO, LARGO_MAXIMO_MENSAJE } from '@/compartido/correo';
import { elegirDestinatarios, correosPermitidos, GRUPOS_DESTINATARIOS, correoValido, type GrupoDestinatarios } from '@/servidor/comunicados/destinatarios';
import type { Ruta } from '@/servidor/api/enrutador';

export const TANDA_MAXIMA = 5;
const PAUSA_ENTRE_CORREOS_MS = 400;

async function verificarPermiso(req: NextRequest) {
  const auth = await obtenerUsuarioAutenticado(req, ROLES_GESTION);
  if (!auth.valido) return { ok: false as const, status: auth.statusCode || 401, error: auth.error || 'Iniciá sesión para continuar.' };
  const permitidos = correosPermitidos();
  const correo = String(auth.datos?.email || '').toLowerCase();
  if (permitidos.length && !permitidos.includes(correo)) {
    return { ok: false as const, status: 403, error: 'Este apartado es sólo para quien organiza los envíos.' };
  }
  return { ok: true as const, datos: auth.datos! };
}

async function leerCeremonia(ceremoniaId: unknown) {
  const id = String(ceremoniaId || '').trim();
  if (!id) return null;
  const res = await consultar('SELECT id, nombre FROM ceremonias WHERE id = $1', [id]);
  return res.rows[0] || null;
}

async function filasDeCeremonia(ceremoniaId: string) {
  const [graduados, acompanantes] = await Promise.all([
    consultar('SELECT id, nombre, correo, carrera, estado, estado_flujo FROM egresados WHERE ceremonia_id = $1 ORDER BY nombre', [ceremoniaId]),
    consultar(
      `SELECT i.id, i.nombre, i.correo, i.egresado_id, e.carrera, e.estado AS estado_graduado
       FROM invitados i JOIN egresados e ON e.id = i.egresado_id
       WHERE e.ceremonia_id = $1 ORDER BY i.nombre`,
      [ceremoniaId]
    ),
  ]);
  return { graduados: graduados.rows, acompanantes: acompanantes.rows };
}

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

type PedidoDestinatario = { tipo?: string; id?: string | number };
type FilaPersona = { id: string; nombre: string; correo?: string | null };
const SIN_FILAS = { rows: [] as FilaPersona[] };

export const rutasComunicados: Ruta[] = [
  {
    metodo: 'GET',
    coincide: ({ path }) => path === 'comunicados/permiso',
    manejar: async ({ req, headers }) => {
      const permiso = await verificarPermiso(req);
      if (!permiso.ok) return NextResponse.json({ permitido: false, error: permiso.error }, { status: permiso.status, headers });
      return NextResponse.json({ permitido: true, nombre: permiso.datos.nombre || '', correo: permiso.datos.email || '' }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'comunicados/destinatarios',
    manejar: async ({ req, headers, body }) => {
      const permiso = await verificarPermiso(req);
      if (!permiso.ok) return NextResponse.json({ error: permiso.error }, { status: permiso.status, headers });
      const ceremonia = await leerCeremonia(body?.ceremoniaId);
      if (!ceremonia) return NextResponse.json({ error: 'Elegí una ceremonia.' }, { status: 400, headers });
      const grupo = String(body?.grupo || '') as GrupoDestinatarios;
      if (!GRUPOS_DESTINATARIOS.includes(grupo)) return NextResponse.json({ error: 'Elegí a quién se lo mandás.' }, { status: 400, headers });

      const { graduados, acompanantes } = await filasDeCeremonia(String(ceremonia.id));
      const ids = Array.isArray(body?.ids) ? body.ids.map(String).slice(0, 5000) : [];
      const resultado = elegirDestinatarios(graduados, acompanantes, { grupo, carrera: body?.carrera, ids });
      return NextResponse.json({ ceremonia: { id: ceremonia.id, nombre: ceremonia.nombre }, ...resultado }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'comunicados/prueba',
    manejar: async ({ req, headers, body }) => {
      const permiso = await verificarPermiso(req);
      if (!permiso.ok) return NextResponse.json({ error: permiso.error }, { status: permiso.status, headers });
      const destino = String(permiso.datos.email || '').trim();
      if (!correoValido(destino)) return NextResponse.json({ error: 'Tu cuenta no tiene un correo cargado.' }, { status: 400, headers });
      const asunto = String(body?.asunto || '').replace(/[\r\n]+/g, ' ').trim().slice(0, LARGO_MAXIMO_ASUNTO) || 'Prueba';
      const mensaje = String(body?.mensaje || '').trim().slice(0, LARGO_MAXIMO_MENSAJE) || '(Sin mensaje)';
      const resultado = await enviarCorreo(destino, `[Prueba] ${asunto}`, generarPlantillaComunicado({ nombre: permiso.datos.nombre, asunto, mensaje }));
      return NextResponse.json({ ok: true, correo: destino, simulado: 'simulado' in resultado && Boolean(resultado.simulado) }, { headers });
    },
  },
  {
    metodo: 'POST',
    coincide: ({ path }) => path === 'comunicados/enviar',
    manejar: async ({ req, headers, body }) => {
      const permiso = await verificarPermiso(req);
      if (!permiso.ok) return NextResponse.json({ error: permiso.error }, { status: permiso.status, headers });
      const ceremonia = await leerCeremonia(body?.ceremoniaId);
      if (!ceremonia) return NextResponse.json({ error: 'Elegí una ceremonia.' }, { status: 400, headers });

      const asunto = String(body?.asunto || '').replace(/[\r\n]+/g, ' ').trim();
      const mensaje = String(body?.mensaje || '').trim();
      if (!asunto || asunto.length > LARGO_MAXIMO_ASUNTO) return NextResponse.json({ error: `El asunto tiene que tener entre 1 y ${LARGO_MAXIMO_ASUNTO} letras.` }, { status: 400, headers });
      if (!mensaje || mensaje.length > LARGO_MAXIMO_MENSAJE) return NextResponse.json({ error: `El mensaje tiene que tener entre 1 y ${LARGO_MAXIMO_MENSAJE} letras.` }, { status: 400, headers });

      const pedidos: PedidoDestinatario[] = Array.isArray(body?.destinatarios) ? body.destinatarios : [];
      if (!pedidos.length) return NextResponse.json({ error: 'No hay a quién mandarle.' }, { status: 400, headers });
      if (pedidos.length > TANDA_MAXIMA) return NextResponse.json({ error: `Se mandan de a ${TANDA_MAXIMA} por vez.` }, { status: 400, headers });

      const idsGraduados = pedidos.filter((d) => d?.tipo === 'graduado').map((d) => String(d.id));
      const idsAcompanantes = pedidos.filter((d) => d?.tipo === 'acompanante').map((d) => String(d.id));
      const [g, a] = await Promise.all([
        idsGraduados.length
          ? consultar('SELECT id, nombre, correo FROM egresados WHERE ceremonia_id = $1 AND id::text = ANY($2::text[])', [ceremonia.id, idsGraduados])
          : SIN_FILAS,
        idsAcompanantes.length
          ? consultar('SELECT i.id, i.nombre, i.correo FROM invitados i JOIN egresados e ON e.id = i.egresado_id WHERE e.ceremonia_id = $1 AND i.id::text = ANY($2::text[])', [ceremonia.id, idsAcompanantes])
          : SIN_FILAS,
      ]);
      const encontrados = new Map<string, FilaPersona>();
      (g.rows as FilaPersona[]).forEach((f) => encontrados.set(`graduado:${f.id}`, f));
      (a.rows as FilaPersona[]).forEach((f) => encontrados.set(`acompanante:${f.id}`, f));

      const resultados: Array<{ tipo: string; id: string; ok: boolean; error?: string }> = [];
      for (const [i, pedido] of pedidos.entries()) {
        const clave = `${pedido?.tipo}:${pedido?.id}`;
        const fila = encontrados.get(clave);
        const tipo = String(pedido?.tipo || '');
        if (!fila) { resultados.push({ tipo, id: String(pedido?.id), ok: false, error: 'No está en esta ceremonia.' }); continue; }
        if (!correoValido(fila.correo)) { resultados.push({ tipo, id: String(fila.id), ok: false, error: 'No tiene correo.' }); continue; }
        if (i > 0) await pausa(PAUSA_ENTRE_CORREOS_MS);
        try {
          await enviarCorreo(String(fila.correo).trim(), asunto, generarPlantillaComunicado({ nombre: fila.nombre, asunto, mensaje }));
          resultados.push({ tipo, id: String(fila.id), ok: true });
        } catch (error) {
          resultados.push({ tipo, id: String(fila.id), ok: false, error: 'No se pudo mandar.' });
          console.warn('[COMUNICADO] Falló un envío:', error instanceof Error ? error.message : error);
        }
      }

      const enviados = resultados.filter((r) => r.ok).length;
      await registrarAuditoria({
        usuarioId: permiso.datos.id,
        usuarioCorreo: permiso.datos.email,
        rol: permiso.datos.rol,
        accion: 'COMUNICADO_ENVIADO',
        entidad: 'ceremonias',
        entidadId: String(ceremonia.id),
        detalles: { asunto, enviados, fallidos: resultados.length - enviados },
        req,
      });
      return NextResponse.json({ ok: true, resultados }, { headers });
    },
  },
];
