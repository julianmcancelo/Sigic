/**
 * Plantillas HTML de los correos oficiales de SiGIC, con la misma estética que el ingreso y el portal:
 * fondo claro, tarjeta blanca redondeada, titular grande y botón en píldora.
 *
 * Los clientes de correo no entienden variables CSS ni hojas de estilo: todo va con tablas y estilos
 * en línea, y los colores son los valores claros de `compartido/diseno/tokens.css`.
 * Este archivo no usa nada de Node, así que también se puede usar para la vista previa.
 */

const C = {
  fondo: '#F5F5F7',
  superficie: '#FFFFFF',
  entrada: '#F5F7FA',
  borde: '#E2E8F0',
  texto: '#0E1E45',
  secundario: '#2A3756',
  apagado: '#5A6680',
  tenue: '#8A95A8',
  primario: '#1662D6',
  suave: '#E6F0FD',
  exito: '#15803D',
  exitoSuave: '#E8F5EC',
  alerta: '#B45309',
  alertaSuave: '#FEF3E2',
}

const FUENTE = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const LOGO = 'https://raw.githubusercontent.com/julianmcancelo/Sigic/master/codigo/plataforma/public/logo.png'
const SEDE = 'Av. Manuel Belgrano 1191, Avellaneda, Buenos Aires'

export function escaparHTML(valor: string) {
  return String(valor || '').replace(/[&<>"']/g, caracter => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[caracter] || caracter);
}

export function formatearFechaLegible(fechaStr: string) {
  if (!fechaStr) return 'Fecha a confirmar';
  try {
    const limpia = fechaStr.includes('T') ? fechaStr : `${fechaStr.trim()}T12:00:00`;
    const d = new Date(limpia);
    if (!isNaN(d.getTime())) {
      return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    }
  } catch {}
  return fechaStr;
}

/* ───────────── Piezas ───────────── */

type Tono = 'acento' | 'exito' | 'alerta';
const TONOS: Record<Tono, { fondo: string; texto: string }> = {
  acento: { fondo: C.suave, texto: C.primario },
  exito: { fondo: C.exitoSuave, texto: C.exito },
  alerta: { fondo: C.alertaSuave, texto: C.alerta },
};

/** Documento completo: fondo, tarjeta, encabezado con logo y pie. */
function marco({ titulo, resumen, contenido, ancho = 600 }: { titulo: string; resumen: string; contenido: string; ancho?: number }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escaparHTML(titulo)}</title>
</head>
<body style="margin:0;padding:0;background:${C.fondo};font-family:${FUENTE};-webkit-font-smoothing:antialiased;color:${C.texto};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escaparHTML(resumen)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${C.fondo}" style="background:${C.fondo};">
<tr><td align="center" style="padding:32px 14px 40px;">
  <table role="presentation" width="${ancho}" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:${ancho}px;">
    <tr><td style="padding:0 6px 18px;">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
        <td style="vertical-align:middle;"><img src="${LOGO}" alt="SiGIC" width="36" height="36" style="display:block;width:36px;height:36px;border-radius:10px;background:${C.superficie};border:1px solid ${C.borde};"></td>
        <td style="vertical-align:middle;padding-left:10px;font-family:${FUENTE};">
          <div style="font-size:14px;font-weight:700;letter-spacing:-0.2px;color:${C.texto};line-height:1.2;">SiGIC</div>
          <div style="font-size:11px;color:${C.apagado};line-height:1.3;">Instituto Tecnológico Beltrán</div>
        </td>
      </tr></table>
    </td></tr>
    <tr><td bgcolor="${C.superficie}" style="background:${C.superficie};border:1px solid ${C.borde};border-radius:24px;padding:36px 32px;font-family:${FUENTE};">
${contenido}
    </td></tr>
    <tr><td align="center" style="padding:24px 16px 0;font-family:${FUENTE};font-size:11px;line-height:1.6;color:${C.tenue};">
      <strong style="color:${C.apagado};font-weight:600;">Instituto Tecnológico Beltrán</strong> · ${SEDE}<br>
      SiGIC © 2026 · Sistema Institucional de Gestión de Colaciones
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

function etiqueta(texto: string, tono: Tono = 'acento') {
  const t = TONOS[tono];
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 16px;"><tr><td style="background:${t.fondo};border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;color:${t.texto};">${escaparHTML(texto)}</td></tr></table>`;
}

/** Titular grande y bajada. `tituloHTML` ya viene escapado. */
function titular(tituloHTML: string, bajadaHTML = '') {
  return `<h1 style="margin:0;font-size:30px;line-height:1.12;font-weight:800;letter-spacing:-0.8px;color:${C.texto};">${tituloHTML}</h1>
${bajadaHTML ? `<p style="margin:12px 0 0;font-size:15px;line-height:1.6;color:${C.apagado};">${bajadaHTML}</p>` : ''}`;
}

function parrafo(html: string, { margen = '20px 0 0', tamano = 15, color = C.secundario } = {}) {
  return `<p style="margin:${margen};font-size:${tamano}px;line-height:1.6;color:${color};">${html}</p>`;
}

function subtitulo(texto: string) {
  return `<h2 style="margin:28px 0 12px;font-size:17px;line-height:1.3;font-weight:700;letter-spacing:-0.2px;color:${C.texto};">${escaparHTML(texto)}</h2>`;
}

/** Botón en píldora que funciona también en Outlook. */
function boton(texto: string, enlace: string, { fondo = C.primario, margen = '28px 0 0' } = {}) {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:${margen};"><tr>
<td bgcolor="${fondo}" style="background:${fondo};border-radius:999px;">
<a href="${escaparHTML(enlace)}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${FUENTE};font-size:15px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:999px;">${escaparHTML(texto)} &rarr;</a>
</td></tr></table>`;
}

function enlaceAlternativo(enlace: string) {
  return parrafo(
    `¿El botón no abre? Copiá este enlace en tu navegador:<br><a href="${escaparHTML(enlace)}" style="color:${C.primario};word-break:break-all;text-decoration:underline;">${escaparHTML(enlace)}</a>`,
    { margen: '16px 0 0', tamano: 12, color: C.apagado },
  );
}

/** Caja gris redondeada. */
function caja(contenido: string, { fondo = C.entrada, margen = '24px 0 0', relleno = '18px 20px' } = {}) {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:${margen};"><tr><td bgcolor="${fondo}" style="background:${fondo};border-radius:16px;padding:${relleno};font-family:${FUENTE};">${contenido}</td></tr></table>`;
}

/** Dato con etiqueta chica arriba. `valorHTML` ya viene escapado. */
function dato(etiquetaTexto: string, valorHTML: string, colorValor = C.texto) {
  return `<div style="font-size:11px;font-weight:600;color:${C.apagado};line-height:1.4;">${escaparHTML(etiquetaTexto)}</div><div style="margin-top:2px;font-size:15px;font-weight:700;color:${colorValor};line-height:1.4;">${valorHTML}</div>`;
}

/** Fila de datos en columnas iguales. */
function datosEnFila(columnas: string[]) {
  const ancho = Math.floor(100 / columnas.length);
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>${columnas
    .map((c, i) => `<td width="${ancho}%" valign="top" style="padding:${i === 0 ? '0 12px 0 0' : '0 12px'};">${c}</td>`)
    .join('')}</tr></table>`;
}

/** Pasos numerados. El detalle ya viene escapado. */
function pasos(lista: Array<{ titulo: string; detalle: string }>) {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${lista
    .map((p, i) => `<tr>
<td width="40" valign="top" style="padding:${i === 0 ? '0' : '16px'} 0 0;"><div style="width:28px;height:28px;line-height:28px;text-align:center;border-radius:999px;background:${C.primario};color:#FFFFFF;font-size:13px;font-weight:700;">${i + 1}</div></td>
<td valign="top" style="padding:${i === 0 ? '3px' : '19px'} 0 0;font-family:${FUENTE};"><div style="font-size:15px;font-weight:700;color:${C.texto};line-height:1.4;">${escaparHTML(p.titulo)}</div><div style="margin-top:2px;font-size:13px;color:${C.apagado};line-height:1.55;">${p.detalle}</div></td>
</tr>`)
    .join('')}</table>`;
}

/** Lista de personas con su butaca a la derecha. */
function filaPersona({ nombre, detalle, butaca, destacada = false, primera = false }: { nombre: string; detalle?: string; butaca?: string; destacada?: boolean; primera?: boolean }) {
  const fondo = destacada ? C.suave : C.entrada;
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:${primera ? '0' : '8px'} 0 0;"><tr><td bgcolor="${fondo}" style="background:${fondo};border-radius:14px;padding:12px 16px;font-family:${FUENTE};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td valign="middle"><div style="font-size:14px;font-weight:700;color:${C.texto};line-height:1.4;">${escaparHTML(nombre)}</div>${detalle ? `<div style="font-size:12px;color:${C.apagado};line-height:1.4;">${escaparHTML(detalle)}</div>` : ''}</td>
${butaca ? `<td align="right" valign="middle" style="white-space:nowrap;padding-left:12px;"><span style="display:inline-block;background:${C.superficie};border:1px solid ${C.borde};border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700;color:${C.secundario};">${escaparHTML(butaca)}</span></td>` : ''}
</tr></table></td></tr></table>`;
}

function nota(html: string, tono: Tono = 'acento') {
  const t = TONOS[tono];
  return caja(`<div style="font-size:13px;line-height:1.6;color:${C.secundario};">${html}</div>`, { fondo: t.fondo });
}

/* ───────────── Plantillas ───────────── */

/** Invitación a la ceremonia con el enlace al portal del graduado. */
export function generarPlantillaInvitacion(nombreEgresado: string, linkRegistro: string, _hostBase?: string) {
  return marco({
    titulo: 'Invitación a la ceremonia de colación',
    resumen: 'Te invitamos a la ceremonia de colación. Confirmá tu lugar desde el portal del graduado.',
    contenido: `
${etiqueta('Convocatoria oficial')}
${titular(`¡Felicitaciones, ${escaparHTML(nombreEgresado)}!`, 'Te invitamos a la <strong style="color:' + C.texto + ';">ceremonia de colación</strong>. Tu esfuerzo llega a su momento más lindo y queremos celebrarlo con vos y tu familia.')}
${subtitulo('Cómo confirmar tu lugar')}
${pasos([
  { titulo: 'Confirmá tu asistencia', detalle: 'Entrás con tu correo y elegís tu fórmula de juramento.' },
  { titulo: 'Sumá a tu grupo', detalle: 'Cargás a tus acompañantes y a tu padrino o docente entregador.' },
  { titulo: 'Bajá tu credencial', detalle: 'Tu pase con QR para todo el grupo, también en Google Wallet.' },
])}
${boton('Ir al portal del graduado', linkRegistro)}
${enlaceAlternativo(linkRegistro)}
`,
  });
}

/** Código de 6 números para entrar al portal del graduado. */
export function generarPlantillaOTP(codigo: string, _hostBase?: string) {
  const limpio = escaparHTML(String(codigo || ''));
  const mitad = Math.ceil(limpio.length / 2);
  const separado = limpio.length === 6 ? `${limpio.slice(0, mitad)}&nbsp;${limpio.slice(mitad)}` : limpio;
  return marco({
    ancho: 520,
    titulo: 'Tu código de acceso',
    resumen: `Tu código de acceso a SiGIC es ${codigo}. Vence en 10 minutos.`,
    contenido: `
${etiqueta('Ingreso seguro')}
${titular('Tu código de acceso', 'Escribilo en el portal para entrar. No hace falta contraseña.')}
${caja(`<div style="text-align:center;font-family:'SF Mono',Menlo,Consolas,'Courier New',monospace;font-size:40px;font-weight:700;letter-spacing:8px;color:${C.texto};line-height:1.2;">${separado}</div>`, { relleno: '22px 16px' })}
${parrafo(`<span style="display:inline-block;background:${C.alertaSuave};color:${C.alerta};border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;">Vence en 10 minutos</span>`, { margen: '16px 0 0' })}
${parrafo('Si no pediste este código, ignorá este correo: nadie puede entrar sin él.', { tamano: 13, color: C.apagado })}
`,
  });
}

/** Alta de una cuenta del equipo con enlace de activación. */
export function generarPlantillaInvitacionEquipo({
  nombre,
  email,
  rol,
  enlace,
}: {
  nombre: string;
  email: string;
  rol: string;
  enlace: string;
  hostBase?: string;
}) {
  const descripcionesRol: Record<string, { titulo: string; desc: string }> = {
    ADMINISTRATIVO: {
      titulo: 'Personal Administrativo',
      desc: 'Gestión y edición de ceremonias, graduados, anfiteatro y despacho de convocatorias.',
    },
    PORTERIA: {
      titulo: 'Personal de Acreditación y Portería',
      desc: 'Escaneo y validación de credenciales QR y control de accesos el día del evento.',
    },
  };
  const infoRol = descripcionesRol[rol] || {
    titulo: rol || 'Operador de Sistema',
    desc: 'Acceso a las herramientas operativas de SiGIC según los permisos asignados.',
  };

  return marco({
    titulo: 'Bienvenido/a al equipo de SiGIC',
    resumen: 'Se creó tu cuenta en SiGIC. Activala con el enlace de este correo.',
    contenido: `
${etiqueta('Cuenta del equipo')}
${titular(`Hola, ${escaparHTML(nombre)}`, 'Se creó tu cuenta en <strong style="color:' + C.texto + ';">SiGIC</strong> para colaborar en la organización de las ceremonias de colación.')}
${caja(`
${datosEnFila([dato('Usuario', `<span style="font-family:'SF Mono',Menlo,Consolas,monospace;font-size:14px;">${escaparHTML(email)}</span>`), dato('Rol', escaparHTML(infoRol.titulo), C.primario)])}
<div style="margin-top:14px;padding-top:12px;border-top:1px solid ${C.borde};font-size:13px;line-height:1.55;color:${C.apagado};">${escaparHTML(infoRol.desc)}</div>
`)}
${boton('Activar mi cuenta', enlace)}
${enlaceAlternativo(enlace)}
${parrafo('El enlace es personal, se usa una sola vez y vence en <strong style="color:' + C.texto + ';">48 horas</strong>.', { tamano: 13, color: C.apagado })}
`,
  });
}

/** Enlace para crear una contraseña nueva de una cuenta del equipo. */
export function generarPlantillaRecuperacionContrasena(nombre: string, enlace: string, _hostBase?: string) {
  return marco({
    ancho: 560,
    titulo: 'Creá tu contraseña nueva',
    resumen: 'Pediste una contraseña nueva para SiGIC. El enlace vence en 30 minutos.',
    contenido: `
${etiqueta('Acceso del personal')}
${titular('Una contraseña nueva', `Hola, ${escaparHTML(nombre)}. Recibimos un pedido para cambiar la contraseña de tu cuenta en SiGIC.`)}
${boton('Crear contraseña nueva', enlace)}
${enlaceAlternativo(enlace)}
${nota('El enlace se usa una sola vez y vence en <strong>30 minutos</strong>. Si no lo pediste vos, ignorá este correo: tu contraseña actual sigue funcionando.')}
`,
  });
}

export type DetalleCierreInscripcion = {
  formulaJuramento?: string;
  acompanantes?: Array<{ nombre: string; relacion?: string; discapacidad?: boolean }>;
  padrinos?: Array<{ nombre: string; tipo?: string; orden?: number }>;
  ceremonia?: string;
  fecha?: string;
  lugar?: string;
  fechaLimite?: string;
};

/** Resumen de la inscripción cuando el graduado la confirma. */
export function generarPlantillaCierreInscripcion(nombre: string, hostBase: string, detalle: DetalleCierreInscripcion = {}) {
  const acceso = `${hostBase}/`;
  const formulas: Record<string, string> = { DIOS_Y_PATRIA: 'Por Dios y por la Patria', PATRIA: 'Por la Patria' };
  const formulaTexto = formulas[detalle.formulaJuramento || 'PATRIA'] || detalle.formulaJuramento || 'Por la Patria';
  const fechaLimiteTexto = detalle.fechaLimite ? formatearFechaLegible(detalle.fechaLimite) : null;
  const acompanantes = detalle.acompanantes || [];
  const padrinos = detalle.padrinos || [];
  const primerNombre = String(nombre || '').trim().split(/\s+/)[0] || nombre;

  const columnasActo = [
    ...(detalle.fecha ? [dato('Fecha', escaparHTML(formatearFechaLegible(detalle.fecha)))] : []),
    ...(detalle.lugar ? [dato('Lugar', escaparHTML(detalle.lugar))] : []),
  ];

  return marco({
    titulo: 'Inscripción confirmada · SiGIC',
    resumen: 'Tu inscripción quedó confirmada. Acá tenés el resumen de lo que elegiste.',
    contenido: `
${etiqueta('Inscripción confirmada', 'exito')}
${titular(`¡Listo, ${escaparHTML(primerNombre)}!`, `Tu inscripción para <strong style="color:${C.texto};">${escaparHTML(detalle.ceremonia || 'la ceremonia de colación')}</strong> quedó guardada. Guardá este correo para consultar lo que elegiste.`)}
${columnasActo.length ? caja(datosEnFila(columnasActo)) : ''}
${subtitulo('Lo que elegiste')}
${caja(dato('Fórmula de juramento', escaparHTML(formulaTexto)), { margen: '0' })}
${subtitulo(`Tu grupo · ${acompanantes.length} ${acompanantes.length === 1 ? 'acompañante' : 'acompañantes'}`)}
${acompanantes.length > 0
  ? acompanantes.map((a, i) => filaPersona({ nombre: a.nombre, detalle: [a.relacion, a.discapacidad ? 'Accesible' : ''].filter(Boolean).join(' · '), primera: i === 0 })).join('')
  : parrafo('Asistís sin acompañantes.', { margen: '0', tamano: 14, color: C.apagado })}
${padrinos.length > 0 ? `${subtitulo(`Padrinos y entregadores · ${padrinos.length}/3`)}${padrinos
  .map((p, i) => filaPersona({ nombre: `${p.orden ? `${p.orden}° · ` : ''}${p.nombre}`, detalle: p.tipo === 'PROFESOR' ? 'Docente' : 'Familiar', primera: i === 0 }))
  .join('')}` : ''}
${nota(`Podés entrar al portal y cambiar tus datos cuando quieras <strong>antes de la fecha límite${fechaLimiteTexto ? ` (${escaparHTML(fechaLimiteTexto)})` : ''}</strong>. Si alguien de tu grupo no puede ir, sacalo del portal antes de esa fecha así reasignamos su lugar.`, 'exito')}
${boton('Abrir mi portal', acceso)}
`,
  });
}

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

/** Credencial final: butacas confirmadas, indicaciones del día y enlace al pase (el PDF va adjunto). */
export function generarPlantillaCredencialCeremonia({
  nombre,
  ceremonia,
  fecha,
  hora,
  lugar,
  asiento,
  acceso,
  googleWalletUrl,
  acompanantes = [],
  padrinosDocentes = [],
  indicaciones,
}: ParametrosCredencialCeremonia) {
  const fechaTexto = formatearFechaLegible(fecha);
  const horaTexto = hora ? `${hora} hs` : '18:30 hs';
  const padrinosFamiliares = acompanantes.filter(item => item.esPadrino);
  const acompanantesRegulares = acompanantes.filter(item => !item.esPadrino);
  const primerNombre = String(nombre || '').trim().split(/\s+/)[0] || nombre;

  const grupo = [
    filaPersona({ nombre, detalle: 'Graduado/a', butaca: asiento ? `Butaca ${asiento}` : 'Ubicación reservada', destacada: true, primera: true }),
    ...padrinosFamiliares.map(p => filaPersona({ nombre: p.nombre, detalle: `Padrino de diploma${p.ordenPadrino ? ` · ${p.ordenPadrino}°` : ''}`, butaca: p.asiento ? `Butaca ${p.asiento}` : 'Por asignar' })),
    ...acompanantesRegulares.map(a => filaPersona({ nombre: a.nombre, detalle: a.relacion || 'Acompañante', butaca: a.asiento ? `Butaca ${a.asiento}` : 'Ubicación general' })),
  ].join('');

  return marco({
    ancho: 620,
    titulo: `Tu credencial · ${ceremonia}`,
    resumen: `Tus butacas están confirmadas para ${ceremonia}. Tu credencial con QR va adjunta.`,
    contenido: `
${etiqueta('Butacas confirmadas', 'exito')}
${titular(`Todo listo, ${escaparHTML(primerNombre)}.`, `Tus butacas y las de tu grupo para <strong style="color:${C.texto};">${escaparHTML(ceremonia)}</strong> están confirmadas.`)}
${caja(`
${datosEnFila([dato('Fecha', escaparHTML(fechaTexto)), dato('Llegá', '45 min antes', C.primario), dato('Empieza', escaparHTML(horaTexto))])}
<div style="margin-top:14px;padding-top:12px;border-top:1px solid ${C.borde};">${dato('Lugar', `${escaparHTML(lugar || 'Auditorio Central · Instituto Tecnológico Beltrán')}<span style="font-weight:400;color:${C.apagado};font-size:13px;"> · Av. Manuel Belgrano 1191, Avellaneda</span>`)}</div>
`)}
${subtitulo('Tu grupo y sus butacas')}
${grupo}
${padrinosDocentes.length > 0 ? parrafo(`<strong style="color:${C.texto};">Padrino/a docente:</strong> ${padrinosDocentes.map(p => `Prof. ${escaparHTML(p)}`).join(', ')} · en el estrado académico.`, { margen: '12px 0 0', tamano: 13, color: C.apagado }) : ''}
${boton('Ver mi credencial y el QR', acceso)}
${googleWalletUrl ? boton('Guardar en Google Wallet', googleWalletUrl, { fondo: C.texto, margen: '10px 0 0' }) : ''}
${subtitulo('El día del acto')}
${pasos([
  { titulo: 'Llegá 45 minutos antes', detalle: 'En la mesa de recepción te acreditás, te colocás los atributos protocolares y firmás el Libro de Actas de Graduados.' },
  { titulo: 'Mostrá tu QR en Portería', detalle: 'Es el pase de todo tu grupo: entren juntos o mostrá la credencial en el puesto de acreditación para que pasen todos.' },
  { titulo: 'Ocupen sus butacas', detalle: 'Están numeradas por sector. Vos vas a las filas de egresados; tus acompañantes y tu padrino, a las butacas de este correo.' },
  { titulo: 'Subí al estrado', detalle: 'Cuando te nombren, subís con tu padrino o madrina de diploma para la entrega y la foto institucional.' },
  { titulo: 'Vestimenta y accesibilidad', detalle: 'Formal o elegante sport. Si alguien necesita asistencia o una butaca adaptada, avisá en Portería al entrar.' },
])}
${indicaciones ? nota(`<strong>Nota del Instituto:</strong> ${escaparHTML(indicaciones)}`, 'alerta') : ''}
${nota('<strong>Tu credencial va adjunta en PDF</strong>, con el QR en alta resolución. Guardala en el celular o llevala impresa.', 'exito')}
`,
  });
}

/** Correo de prueba que se manda desde Ajustes. */
export function generarPlantillaPrueba(fechaTexto: string) {
  return marco({
    ancho: 520,
    titulo: 'Prueba de correo · SiGIC',
    resumen: 'El correo de SiGIC funciona.',
    contenido: `
${etiqueta('Prueba de funcionamiento', 'exito')}
${titular('El correo de SiGIC funciona', 'Este mensaje salió desde el panel de administración.')}
${parrafo(`Enviado el ${escaparHTML(fechaTexto)}.`, { tamano: 12, color: C.tenue })}
`,
  });
}
