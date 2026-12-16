import { marcoCorreo, parrafo, datos } from '../base';

export type DatosAlertaLicencia = {
  idIncidente: string;
  tipoAlerta: string;
  dominio: string;
  ip: string;
  navegador: string;
  fecha?: Date;
};

export function asuntoAlertaLicencia({ tipoAlerta, dominio, idIncidente }: DatosAlertaLicencia) {
  return `Alerta de licencia: ${tipoAlerta} en ${dominio} (${idIncidente})`;
}

/** Aviso al dueño cuando SiGIC detecta un uso sin licencia. */
export function generarPlantillaAlertaLicencia(d: DatosAlertaLicencia) {
  return marcoCorreo({
    tituloDocumento: asuntoAlertaLicencia(d),
    vistaPrevia: `Se detectó ${d.tipoAlerta} en ${d.dominio}.`,
    titulo: 'Alerta de licencia',
    contenido: [
      parrafo('SiGIC detectó un uso que no coincide con la licencia. Estos son los datos que quedaron registrados:'),
      datos([
        ['Qué pasó', d.tipoAlerta],
        ['Dónde', d.dominio],
        ['Dirección IP', d.ip],
        ['Navegador', d.navegador],
        ['Cuándo', (d.fecha || new Date()).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })],
        ['Número de incidente', d.idIncidente],
      ]),
    ].join(''),
    pie: 'Aviso automático de seguridad de SiGIC.',
  });
}
