// Marco y piezas comunes de todos los correos de SiGIC.
//
// Los correos se arman con tablas y estilos en línea porque es lo único que
// respetan todos los clientes (Gmail, Outlook, Apple Mail, celulares). Nada de
// degradados, sombras ni fuentes externas: no se ven en todos lados.
// Este archivo no usa nada del servidor, así la vista previa del navegador
// muestra exactamente el mismo correo que se manda.

/** Colores del modo claro del sistema de diseño (tokens.css). */
export const COLORES_CORREO = {
  fondo: '#F5F7FA',
  tarjeta: '#FFFFFF',
  borde: '#E2E8F0',
  marca: '#0E1E45',
  texto: '#2A3756',
  apagado: '#5A6680',
  tenue: '#8A95A8',
  primario: '#1662D6',
  suave: '#E6F0FD',
  exito: '#15803D',
  exitoSuave: '#DCFCE7',
  alerta: '#B45309',
  alertaSuave: '#FEF3C7',
  peligro: '#B91C1C',
  peligroSuave: '#FEE2E2',
} as const;

const C = COLORES_CORREO;
export const FUENTE = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
export const LOGO_CORREO = 'https://raw.githubusercontent.com/julianmcancelo/Sigic/master/codigo/plataforma/public/logo-oficial.png';
export const NOMBRE_INSTITUTO = 'Instituto Tecnológico Beltrán';

export function escaparHTML(valor: unknown) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[c] || c);
}

/** Primer nombre para saludar («García, Sofía» → «Sofía»; «Sofía García» → «Sofía»). */
export function primerNombre(nombre: unknown) {
  const limpio = String(nombre ?? '').trim();
  if (!limpio) return '';
  const parte = limpio.includes(',') ? limpio.split(',')[1].trim() : limpio;
  return parte.split(/\s+/)[0] || limpio;
}

/** «2026-12-18» → «18 de diciembre de 2026». Si no se entiende, la devuelve como vino. */
export function fechaLegible(fecha?: string | null) {
  if (!fecha) return '';
  const texto = String(fecha);
  const d = new Date(texto.includes('T') ? texto : `${texto.trim()}T12:00:00`);
  if (isNaN(d.getTime())) return texto;
  return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' }).format(d);
}

/** Butaca «baja-C-4» → «Platea baja · Fila C · Butaca 4». Si no tiene ese formato, se muestra tal cual. */
export function butacaLegible(id?: string | null) {
  if (!id) return '';
  const partes = String(id).split('-');
  if (partes.length !== 3) return String(id);
  const [planta, fila, numero] = partes;
  const plantas: Record<string, string> = { baja: 'Platea baja', alta: 'Pullman' };
  return `${plantas[planta] || planta} · Fila ${fila} · Butaca ${numero}`;
}

// ---------- Piezas ----------

export function parrafo(html: string, estilo = '') {
  return `<p style="margin:0 0 16px;font-family:${FUENTE};font-size:16px;line-height:1.6;color:${C.texto};${estilo}">${html}</p>`;
}

export function subtitulo(texto: string) {
  return `<p style="margin:28px 0 10px;font-family:${FUENTE};font-size:13px;font-weight:700;color:${C.apagado};">${escaparHTML(texto)}</p>`;
}

/** Botón que se ve igual en Outlook (celda con color de fondo + enlace con relleno). */
export function boton(texto: string, enlace: string, { secundario = false } = {}) {
  const fondo = secundario ? C.tarjeta : C.primario;
  const color = secundario ? C.primario : '#FFFFFF';
  const borde = secundario ? `border:1px solid ${C.borde};` : '';
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 8px;">
  <tr><td align="center" bgcolor="${fondo}" style="border-radius:12px;${borde}">
    <a href="${escaparHTML(enlace)}" target="_blank" style="display:inline-block;padding:14px 26px;font-family:${FUENTE};font-size:16px;font-weight:700;line-height:1.2;color:${color};text-decoration:none;border-radius:12px;">${escaparHTML(texto)}</a>
  </td></tr>
</table>`;
}

/** Por si el botón no abre: el enlace escrito. */
export function enlaceRespaldo(enlace: string) {
  return `<p style="margin:12px 0 0;font-family:${FUENTE};font-size:13px;line-height:1.5;color:${C.apagado};">Si el botón no abre, copiá este enlace en el navegador:<br><a href="${escaparHTML(enlace)}" target="_blank" style="color:${C.primario};word-break:break-all;">${escaparHTML(enlace)}</a></p>`;
}

/** Filas «dato: valor» dentro de un recuadro gris claro. Los valores se escapan. */
export function datos(filas: Array<[string, string | null | undefined]>) {
  const visibles = filas.filter(([, valor]) => valor !== null && valor !== undefined && String(valor).trim() !== '');
  if (!visibles.length) return '';
  const celdas = visibles.map(([dato, valor], i) => `<tr>
      <td style="padding:12px 18px;${i ? `border-top:1px solid ${C.borde};` : ''}font-family:${FUENTE};">
        <span style="display:block;font-size:13px;color:${C.apagado};">${escaparHTML(dato)}</span>
        <span style="display:block;margin-top:2px;font-size:16px;font-weight:700;color:${C.marca};">${escaparHTML(valor)}</span>
      </td></tr>`).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${C.fondo}" style="margin:8px 0 20px;border:1px solid ${C.borde};border-radius:14px;">${celdas}</table>`;
}

/** Lista de pasos numerados. Cada paso: [título, detalle]. El HTML del detalle no se escapa. */
export function pasos(lista: Array<[string, string]>) {
  const filas = lista.map(([titulo, detalle], i) => `<tr>
      <td width="36" valign="top" style="padding:0 0 14px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td align="center" width="26" height="26" bgcolor="${C.suave}" style="border-radius:13px;font-family:${FUENTE};font-size:13px;font-weight:700;color:${C.primario};">${i + 1}</td></tr></table>
      </td>
      <td valign="top" style="padding:2px 0 14px;font-family:${FUENTE};font-size:15px;line-height:1.5;color:${C.texto};">
        <strong style="color:${C.marca};">${escaparHTML(titulo)}</strong><br>${detalle}
      </td></tr>`).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:4px 0 12px;">${filas}</table>`;
}

/** Recuadro de color para algo importante. tono: info | exito | alerta | peligro. */
export function aviso(html: string, tono: 'info' | 'exito' | 'alerta' | 'peligro' = 'info') {
  const colores = {
    info: [C.suave, C.marca],
    exito: [C.exitoSuave, '#14532D'],
    alerta: [C.alertaSuave, '#78350F'],
    peligro: [C.peligroSuave, '#7F1D1D'],
  }[tono];
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 20px;"><tr>
    <td bgcolor="${colores[0]}" style="padding:14px 18px;border-radius:12px;font-family:${FUENTE};font-size:15px;line-height:1.55;color:${colores[1]};">${html}</td>
  </tr></table>`;
}

/** Texto chico y gris, para cerrar. */
export function notaChica(html: string) {
  return `<p style="margin:24px 0 0;font-family:${FUENTE};font-size:13px;line-height:1.55;color:${C.apagado};">${html}</p>`;
}

/** Convierte texto escrito a mano en párrafos (respeta los renglones y vuelve clickeables los enlaces). */
export function textoAParrafos(texto: string) {
  return String(texto || '')
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((bloque) => bloque.trim())
    .filter(Boolean)
    .map((bloque) => {
      const conEnlaces = escaparHTML(bloque).replace(/(https?:\/\/[^\s<]+)/g, (url) => `<a href="${url}" target="_blank" style="color:${C.primario};word-break:break-all;">${url}</a>`);
      return parrafo(conEnlaces.replace(/\n/g, '<br>'));
    })
    .join('');
}

// ---------- Marco ----------

export type OpcionesMarco = {
  /** Título de la pestaña y del correo (no se ve en todos los clientes). */
  tituloDocumento: string;
  /** Texto corto que muchos clientes muestran al lado del asunto. */
  vistaPrevia: string;
  /** Título grande arriba del contenido. */
  titulo: string;
  /** Contenido en HTML (armado con las piezas de arriba). */
  contenido: string;
  /** Línea del pie. Por defecto explica por qué le llega el correo. */
  pie?: string;
};

export function marcoCorreo({ tituloDocumento, vistaPrevia, titulo, contenido, pie }: OpcionesMarco) {
  const pieTexto = pie ?? 'Te llega este correo porque sos parte de la ceremonia de graduación.';
  return `<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escaparHTML(tituloDocumento)}</title>
<style>
  body { margin:0; padding:0; }
  a { color:${C.primario}; }
  @media only screen and (max-width: 620px) {
    .sg-contenedor { padding:12px 8px !important; }
    .sg-cuerpo { padding:24px 20px !important; }
    .sg-titulo { font-size:24px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${C.fondo};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${C.fondo};">${escaparHTML(vistaPrevia)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${C.fondo}" style="background-color:${C.fondo};">
  <tr><td align="center" class="sg-contenedor" style="padding:32px 16px;">
    <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
      <tr><td style="padding:0 4px 16px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
          <td valign="middle" style="padding-right:12px;"><img src="${LOGO_CORREO}" alt="" width="40" height="40" style="display:block;width:40px;height:40px;border:0;border-radius:10px;"></td>
          <td valign="middle" style="font-family:${FUENTE};font-size:15px;font-weight:700;color:${C.marca};">${NOMBRE_INSTITUTO}</td>
        </tr></table>
      </td></tr>
      <tr><td bgcolor="${C.tarjeta}" style="background-color:${C.tarjeta};border:1px solid ${C.borde};border-top:4px solid ${C.primario};border-radius:16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr><td class="sg-cuerpo" style="padding:36px 40px 32px;">
            <h1 class="sg-titulo" style="margin:0 0 20px;font-family:${FUENTE};font-size:26px;line-height:1.25;font-weight:700;color:${C.marca};">${escaparHTML(titulo)}</h1>
            ${contenido}
          </td></tr>
        </table>
      </td></tr>
      <tr><td align="center" style="padding:20px 24px 8px;font-family:${FUENTE};font-size:12px;line-height:1.6;color:${C.tenue};">
        ${escaparHTML(pieTexto)}<br>
        ${NOMBRE_INSTITUTO} · Av. Manuel Belgrano 1191, Avellaneda
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}
