import { marcoCorreo, parrafo, datos, pasos, boton, enlaceRespaldo, notaChica, escaparHTML, primerNombre, fechaLegible } from '../base';

export type DetalleInvitacion = {
  ceremonia?: string | null;
  fecha?: string | null;
  lugar?: string | null;
  /** true cuando ya se le había mandado la invitación: sale como recordatorio. */
  recordatorio?: boolean;
};

export function asuntoInvitacion(recordatorio = false) {
  return recordatorio ? 'Te recordamos: confirmá si venís a la colación' : 'Te invitamos a tu colación';
}

/** Invitación a la ceremonia (o recordatorio, si ya se le había mandado). */
export function generarPlantillaInvitacion(nombre: string, enlace: string, _hostBase?: string, detalle: DetalleInvitacion = {}) {
  const quien = escaparHTML(primerNombre(nombre));
  const titulo = detalle.recordatorio ? `${primerNombre(nombre)}, todavía no nos respondiste` : `¡Te esperamos en la colación, ${primerNombre(nombre)}!`;
  const apertura = detalle.recordatorio
    ? parrafo(`Hola, ${quien}. Hace unos días te mandamos la invitación a la ceremonia de graduación y todavía no sabemos si venís. Contanos así te guardamos el lugar.`)
    : parrafo(`Hola, ${quien}. Llegó el momento de festejar todo lo que hiciste: te invitamos a la ceremonia de graduación del Beltrán.`);
  const contenido = [
    apertura,
    datos([
      ['Ceremonia', detalle.ceremonia],
      ['Fecha', fechaLegible(detalle.fecha)],
      ['Lugar', detalle.lugar],
    ]),
    parrafo('Desde tu portal lo resolvés en un par de minutos:'),
    pasos([
      ['Confirmá si venís', 'Y elegí cómo querés hacer el juramento.'],
      ['Sumá a quienes te acompañan', 'Cargá a tu familia o amigos, y a quien te entrega el diploma.'],
      ['Recibí tu credencial', 'Te llega con un código QR para entrar con tu grupo.'],
    ]),
    boton('Abrir mi portal', enlace),
    enlaceRespaldo(enlace),
    notaChica('Este enlace es sólo para vos: no lo compartas. Si tenés alguna duda, acercate a la secretaría del instituto.'),
  ].join('');
  return marcoCorreo({
    tituloDocumento: asuntoInvitacion(detalle.recordatorio),
    vistaPrevia: detalle.recordatorio ? 'Confirmá si venís así te guardamos el lugar.' : 'Confirmá si venís y sumá a quienes te acompañan.',
    titulo,
    contenido,
  });
}
