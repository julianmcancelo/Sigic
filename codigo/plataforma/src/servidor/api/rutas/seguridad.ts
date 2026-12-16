// Rutas de la API: seguridad (reúne los archivos seguridad-*.ts en el mismo orden que antes).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide.
import { rutasSeguridadLicencia } from '@/servidor/api/rutas/seguridad-licencia';
import { rutasSeguridadActivacion } from '@/servidor/api/rutas/seguridad-activacion';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasSeguridad: Ruta[] = [
  ...rutasSeguridadLicencia,
  ...rutasSeguridadActivacion,
];
