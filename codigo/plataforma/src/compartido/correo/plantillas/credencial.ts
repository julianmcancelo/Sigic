import { marcoCorreo, parrafo, datos, subtitulo, pasos, aviso, boton, enlaceRespaldo, escaparHTML, primerNombre, fechaLegible, butacaLegible } from '../base';

export type AcompananteCredencial = {
  nombre: string;
  asiento?: string | null;
  esPadrino?: boolean;
  ordenPadrino?: number | null;
  relacion?: string | null;
};

export type ParametrosCredencialCeremonia = {
  nombre: string;
  ceremonia: string;
  fecha: string;
  hora?: string;
  lugar: string;
  asiento?: string | null;
  acceso: string;
  googleWalletUrl?: string | null;
  acompanantes?: AcompananteCredencial[];
  padrinosDocentes?: string[];
  indicaciones?: string;
};

export function asuntoCredencial(ceremonia?: string) {
  return `Tu credencial para la colación${ceremonia ? ` · ${ceremonia}` : ''}`;
}

/** Credencial con las butacas del grupo y lo que hay que saber para el día. Va con el PDF adjunto. */
export function generarPlantillaCredencialCeremonia({
  nombre, ceremonia, fecha, hora, lugar, asiento, acceso, googleWalletUrl, acompanantes = [], padrinosDocentes = [], indicaciones,
}: ParametrosCredencialCeremonia) {
  const butaca = (id?: string | null) => butacaLegible(id) || 'Te la damos en la puerta';
  const filas: Array<[string, string]> = [
    [`${nombre} (vos)`, butaca(asiento)],
    ...acompanantes.filter((a) => a.esPadrino).map((a): [string, string] => [`${a.nombre} (te entrega el diploma)`, butaca(a.asiento)]),
    ...acompanantes.filter((a) => !a.esPadrino).map((a): [string, string] => [`${a.nombre}${a.relacion ? ` (${a.relacion})` : ''}`, butaca(a.asiento)]),
    ...padrinosDocentes.map((p): [string, string] => [`${p} (docente, te entrega el diploma)`, 'En el escenario']),
  ];
  const botones = boton('Ver mi credencial', acceso) + (googleWalletUrl ? boton('Guardar en Google Wallet', googleWalletUrl, { secundario: true }) : '');
  return marcoCorreo({
    tituloDocumento: asuntoCredencial(ceremonia),
    vistaPrevia: 'Ya están confirmadas las butacas de tu grupo. Te adjuntamos la credencial.',
    titulo: `${primerNombre(nombre)}, ¡ya tenés tu credencial!`,
    contenido: [
      parrafo(`Ya están confirmadas tu butaca y las de tu grupo. Acá tenés todo lo que necesitás para el día de la ceremonia.`),
      datos([
        ['Ceremonia', ceremonia],
        ['Fecha', fechaLegible(fecha)],
        ['Hora', `${hora || '18:30'} (llegá 45 minutos antes)`],
        ['Lugar', lugar || 'Instituto Tecnológico Beltrán'],
      ]),
      subtitulo('Dónde se sienta cada uno'),
      datos(filas),
      botones,
      enlaceRespaldo(acceso),
      aviso('<strong>Te adjuntamos la credencial en PDF.</strong> Podés mostrarla en el celular o llevarla impresa. El código QR sirve para todo tu grupo.', 'exito'),
      subtitulo('Para el día de la ceremonia'),
      pasos([
        ['Llegá 45 minutos antes', 'Así te acreditás con tiempo y te preparamos para el acto.'],
        ['Entren juntos', 'En la puerta escanean tu código QR y pasa todo tu grupo.'],
        ['Cada uno a su butaca', 'Vos te sentás con los graduados y tu grupo, en las butacas que figuran más arriba.'],
        ['Cuando te nombren', 'Subís al escenario con quien te entrega el diploma.'],
        ['Vestimenta formal', 'Si alguien necesita una butaca accesible o ayuda, avisá en la puerta.'],
      ]),
      indicaciones ? aviso(`<strong>Una cosa más:</strong> ${escaparHTML(indicaciones)}`) : '',
    ].join(''),
  });
}
