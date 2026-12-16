import type { NextRequest } from 'next/server';
import { origenPortalGraduados } from '@/servidor/origen/origen-graduados';

export function obtenerOrigenGraduados(req: NextRequest) {
  return origenPortalGraduados(obtenerOrigenPublico(req));
}

const ORIGEN_PRODUCCION = 'https://app.sigic.com.ar';

export function obtenerOrigenPublico(req: NextRequest) {
  const hostSolicitud = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  if (hostSolicitud.toLowerCase().endsWith('.sigic.com.ar')) {
    const protocolo = req.headers.get('x-forwarded-proto') || 'https';
    return `${protocolo}://${hostSolicitud}`;
  }
  return ORIGEN_PRODUCCION;
}
