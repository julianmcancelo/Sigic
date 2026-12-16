// Rutas de la API: egresados (reúne los archivos egresados-*.ts en el mismo orden que antes).
// El orden importa: dentro de un mismo tramo de URL gana la primera ruta que coincide.
import { rutasEgresadosConsulta } from '@/servidor/api/rutas/egresados-consulta';
import { rutasEgresadosAlta } from '@/servidor/api/rutas/egresados-alta';
import { rutasEgresadosPresentismo } from '@/servidor/api/rutas/egresados-presentismo';
import { rutasEgresadosAsientos } from '@/servidor/api/rutas/egresados-asientos';
import { rutasEgresadosVacias } from '@/servidor/api/rutas/egresados-vacias';
import type { Ruta } from '@/servidor/api/enrutador';

export const rutasEgresados: Ruta[] = [
  ...rutasEgresadosConsulta,
  ...rutasEgresadosAlta,
  ...rutasEgresadosPresentismo,
  ...rutasEgresadosAsientos,
  ...rutasEgresadosVacias,
];
