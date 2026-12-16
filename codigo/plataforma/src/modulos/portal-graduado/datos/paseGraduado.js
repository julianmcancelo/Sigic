/** Datos del pase confirmado del graduado: fecha, lugar, enlaces y QR (sin React). */

const HORA_INICIO = 18 // hora argentina
const DURACION_HORAS = 3
const DESFASE_ARGENTINA = 3 // UTC-3, sin horario de verano

/** Fecha de la ceremonia como Date (o null si no hay una válida). */
export function fechaDeCeremonia(graduado) {
  const valor = graduado?.ceremonia_fecha || graduado?.fecha_evento
  if (!valor) return null
  const texto = String(valor).trim()
  const fecha = texto.includes('T') ? new Date(texto) : new Date(`${texto.slice(0, 10)}T${String(HORA_INICIO).padStart(2, '0')}:00:00-03:00`)
  return Number.isNaN(fecha.getTime()) ? null : fecha
}

/** «Jueves 27 de agosto de 2026», o «Fecha a confirmar». */
export function textoFechaCeremonia(fecha) {
  if (!fecha) return 'Fecha a confirmar'
  const texto = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' }).format(fecha)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function lugarDeCeremonia(graduado) {
  return graduado?.ceremonia_sede || graduado?.ceremonia_lugar || graduado?.sede || 'Auditorio Central · Sede Beltrán'
}

export function nombreDeCeremonia(graduado) {
  return graduado?.ceremonia_nombre || 'Ceremonia de Colación de Grados'
}

/** «Fila A 12» o «A asignar». */
export function textoButaca(asientoId) {
  return asientoId ? `Fila ${String(asientoId).replace('-', ' ')}` : 'A asignar'
}

export function enlaceParaCompartir(origen, graduado) {
  return `${origen}/?token=${graduado?.token || ''}`
}

/** Lo que lee Portería al escanear. No cambiar el formato. */
export function valorQr(graduado, asientos) {
  return JSON.stringify({ id: graduado?.id, token: graduado?.token, dni: graduado?.dni, asientos })
}

// ── Calendario ─────────────────────────────────────────────────────────────

/** Inicio y fin del acto en UTC, a partir de la fecha de la ceremonia. */
function horarioDelActo(fecha) {
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(fecha)
  const [anio, mes, d] = dia.split('-').map(Number)
  const inicio = new Date(Date.UTC(anio, mes - 1, d, HORA_INICIO + DESFASE_ARGENTINA))
  const fin = new Date(inicio.getTime() + DURACION_HORAS * 3600 * 1000)
  return { inicio, fin }
}

const formatoCalendario = (fecha) => fecha.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** Enlaces y archivo .ics para agendar el acto. null si no hay fecha. */
export function datosCalendario({ fecha, graduado, lugar, enlace }) {
  if (!fecha) return null
  const { inicio, fin } = horarioDelActo(fecha)
  const anio = inicio.getUTCFullYear()
  const titulo = `Colación Beltrán ${anio} - ${graduado?.nombre || 'Graduado'}`
  const detalle = `Ceremonia de Colación del Instituto Tecnológico Beltrán.\nGraduado: ${graduado?.nombre || ''}\nCredencial: ${enlace}`
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(titulo)}&dates=${formatoCalendario(inicio)}/${formatoCalendario(fin)}&details=${encodeURIComponent(detalle)}&location=${encodeURIComponent(lugar)}`
  const outlook = `https://outlook.live.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(detalle)}&location=${encodeURIComponent(lugar)}&startdt=${inicio.toISOString()}&enddt=${fin.toISOString()}`
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SiGIC//Instituto Tecnologico Beltran//ES',
    'BEGIN:VEVENT',
    `SUMMARY:${titulo}`,
    `DESCRIPTION:Ceremonia de Colacion Instituto Tecnologico Beltran. Tu credencial: ${enlace}`,
    `LOCATION:${lugar}`,
    `DTSTART:${formatoCalendario(inicio)}`,
    `DTEND:${formatoCalendario(fin)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  return { google, outlook, ics, nombreArchivo: `colacion-beltran-${anio}.ics` }
}

// ── Compartir ──────────────────────────────────────────────────────────────

export function enlacesMensajeria(enlace) {
  const texto = `¡Hola! Ya tengo confirmada mi entrada y las de mis acompañantes para el Acto de Colación en el Instituto Beltrán.\n\nPodés ver nuestra credencial y butacas acá:\n${enlace}`
  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(texto)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(enlace)}&text=${encodeURIComponent('Nuestra credencial para la Colación Beltrán')}`,
  }
}
