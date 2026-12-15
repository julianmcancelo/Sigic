// Tokens de diseño de SiGIC para JavaScript.
//
// COLORES apunta a las variables CSS de tokens.css, así que cambia solo con el
// tema (claro/oscuro). Usalo en estilos en línea: style={{ color: COLORES.texto }}.
// PALETA tiene los valores reales, para lo que no entiende variables CSS
// (PDF, canvas, correos). Mantenela igual que tokens.css.

const NOMBRES = [
  'fondo', 'superficie', 'borde', 'texto', 'textoSecundario', 'apagado', 'tenue', 'suave',
  'entrada', 'pista', 'acento', 'primario', 'sobrePrimario', 'marca', 'sobreMarca',
  'exito', 'exitoSuave', 'alerta', 'alertaSuave', 'peligro', 'peligroSuave',
]

const aVariable = (nombre) => `var(--sg-${nombre.replace(/[A-Z]/g, (l) => '-' + l.toLowerCase())})`

/** Colores como variables CSS: { superficie: 'var(--sg-superficie)', ... } */
export const COLORES = Object.freeze(Object.fromEntries(NOMBRES.map((n) => [n, aVariable(n)])))

export const SOMBRA_TARJETA = 'var(--sg-sombra)'

/** Valores reales de cada modo (copia de tokens.css). */
export const PALETA = Object.freeze({
  claro: {
    fondo: '#F5F7FA', superficie: '#FFFFFF', borde: '#E2E8F0', texto: '#0E1E45', textoSecundario: '#2A3756',
    apagado: '#5A6680', tenue: '#8A95A8', suave: '#E6F0FD', entrada: '#F8FAFC', pista: '#E8EDF4',
    acento: '#1662D6', primario: '#1662D6', sobrePrimario: '#FFFFFF', marca: '#0E1E45', sobreMarca: '#FFFFFF',
    exito: '#15803D', exitoSuave: '#DCFCE7', alerta: '#B45309', alertaSuave: '#FEF3C7', peligro: '#B91C1C', peligroSuave: '#FEE2E2',
  },
  oscuro: {
    fondo: '#0B111E', superficie: '#111A2E', borde: '#1E2C47', texto: '#F1F5F9', textoSecundario: '#CBD5E1',
    apagado: '#94A3B8', tenue: '#64748B', suave: 'rgba(22, 98, 214, .18)', entrada: '#0E1729', pista: '#1E2C47',
    acento: '#60A5FA', primario: '#1662D6', sobrePrimario: '#FFFFFF', marca: '#E6E8EB', sobreMarca: '#0B111E',
    exito: '#4ADE80', exitoSuave: 'rgba(22, 163, 74, .18)', alerta: '#FBBF24', alertaSuave: 'rgba(245, 158, 11, .18)', peligro: '#F87171', peligroSuave: 'rgba(220, 38, 38, .18)',
  },
})

/** Une clases de Tailwind ignorando las vacías: unirClases('a', cond && 'b'). */
export function unirClases(...clases) {
  return clases.filter(Boolean).join(' ')
}
