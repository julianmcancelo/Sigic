// Enrutador de la API: reemplaza la cadena de `if` del antiguo catch-all.
//
// Cada archivo de `servidor/api/rutas/` exporta una lista ordenada de rutas.
// Para un pedido se recorren, en orden, las rutas del mismo método cuya
// condición coincide. La primera que devuelve una respuesta gana; si un
// manejador termina sin devolver nada, se sigue con la siguiente ruta
// (igual que un `if` sin `return` en el código anterior).
//
// Todas las condiciones fijan el primer tramo de la URL, así que rutas de
// archivos distintos nunca compiten entre sí: sólo importa el orden dentro
// de cada archivo.
import { NextRequest, NextResponse } from 'next/server';
import { cabecerasCors } from '@/servidor/api/ayudantes';
import { rutasSistema } from '@/servidor/api/rutas/sistema';
import { rutasEstadisticas } from '@/servidor/api/rutas/estadisticas';
import { rutasConfiguracion } from '@/servidor/api/rutas/configuracion';
import { rutasCeremonias } from '@/servidor/api/rutas/ceremonias';
import { rutasAcademico } from '@/servidor/api/rutas/academico';
import { rutasEntregadores } from '@/servidor/api/rutas/entregadores';
import { rutasUsuarios } from '@/servidor/api/rutas/usuarios';
import { rutasAcreditacion } from '@/servidor/api/rutas/acreditacion';
import { rutasAuditoria } from '@/servidor/api/rutas/auditoria';
import { rutasDispositivos } from '@/servidor/api/rutas/dispositivos';
import { rutasInvitados } from '@/servidor/api/rutas/invitados';
import { rutasEgresados } from '@/servidor/api/rutas/egresados';
import { rutasSeguridad } from '@/servidor/api/rutas/seguridad';

export type MetodoHttp = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** Datos del pedido que recibe cada ruta (mismos nombres que en el código anterior). */
export interface ContextoRuta {
  req: NextRequest;
  /** Tramos de la URL después de `/api/`. */
  slug: string[];
  /** Los tramos unidos con `/` (por ejemplo `ceremonias/activa`). */
  path: string;
  /** Cabeceras CORS que acompañan toda respuesta. */
  headers: ReturnType<typeof cabecerasCors>;
  /** Cuerpo JSON del pedido (objeto vacío en GET/DELETE o si no es JSON). */
  body: any;
}

export interface Ruta {
  metodo: MetodoHttp;
  coincide: (contexto: ContextoRuta) => unknown;
  manejar: (contexto: ContextoRuta) => Promise<Response | undefined | void>;
}

export const RUTAS: Ruta[] = [
  ...rutasSistema,
  ...rutasEstadisticas,
  ...rutasConfiguracion,
  ...rutasCeremonias,
  ...rutasAcademico,
  ...rutasEntregadores,
  ...rutasUsuarios,
  ...rutasAcreditacion,
  ...rutasAuditoria,
  ...rutasDispositivos,
  ...rutasInvitados,
  ...rutasEgresados,
  ...rutasSeguridad,
];

export async function despachar(metodo: MetodoHttp, contexto: ContextoRuta): Promise<Response> {
  const { path, headers } = contexto;
  try {
    for (const ruta of RUTAS) {
      if (ruta.metodo !== metodo || !ruta.coincide(contexto)) continue;
      const respuesta = await ruta.manejar(contexto);
      if (respuesta !== undefined) return respuesta;
    }
    return NextResponse.json({ error: `Ruta ${metodo} '${path}' no encontrada` }, { status: 404, headers });
  } catch (error: any) {
    console.error(`Error en ${metodo} /api/${path}:`, error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500, headers });
  }
}
