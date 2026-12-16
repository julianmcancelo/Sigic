import { marcoCorreo, parrafo, aviso, notaChica, escaparHTML, COLORES_CORREO as C } from '../base';

export const ASUNTO_CODIGO = 'Tu código para entrar';

/** Código de 6 números para entrar al portal del graduado. Vence a los 10 minutos. */
export function generarPlantillaOTP(codigo: string, _hostBase?: string) {
  const caja = `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 20px;"><tr>
    <td bgcolor="${C.suave}" style="padding:16px 28px;border-radius:14px;font-family:'Courier New', Courier, monospace;font-size:34px;font-weight:700;letter-spacing:8px;color:${C.marca};">${escaparHTML(codigo)}</td>
  </tr></table>`;
  return marcoCorreo({
    tituloDocumento: ASUNTO_CODIGO,
    vistaPrevia: `Tu código es ${codigo}. Vence en 10 minutos.`,
    titulo: 'Tu código para entrar',
    contenido: [
      parrafo('Hola. Escribí este código en la pantalla para entrar a tu portal de graduación:'),
      caja,
      aviso('Vence en <strong>10 minutos</strong>. Si se vence, pedí uno nuevo desde la misma pantalla.', 'alerta'),
      notaChica('Si no lo pediste vos, ignorá este correo: sin el código nadie puede entrar.'),
    ].join(''),
    pie: 'Te llega este correo porque alguien pidió entrar a tu portal de graduación.',
  });
}

