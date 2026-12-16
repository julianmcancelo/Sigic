/**
 * Pinceles para pintar sectores del plano. Los colores son el código del
 * plano (los mismos que dibuja SeleccionAsientos), por eso no usan tokens.
 */
export const PINCELES = [
  { id: 'egresado', etiqueta: 'Graduados', color: 'bg-blue-600 text-white', descripcion: 'Sólo para quienes reciben el diploma' },
  { id: 'acompanante', etiqueta: 'Acompañantes', color: 'bg-emerald-600 text-white', descripcion: 'Familiares e invitados' },
  { id: 'ocupado', etiqueta: 'Reservada', color: 'bg-red-600 text-white', descripcion: 'Ya reservada para esta ceremonia' },
  { id: 'disponible', etiqueta: 'Libre', color: 'bg-pista border border-tenue/50 text-texto-secundario', descripcion: 'Cualquiera puede ocuparla' },
  { id: 'bloqueado', etiqueta: 'Bloqueada / Autoridades', color: 'bg-slate-900 text-white', descripcion: 'Directivos, autoridades y docentes, o pasillo' },
  { id: 'discapacitado', etiqueta: 'Preferencial', color: 'bg-purple-600 text-white', descripcion: 'Personas con movilidad reducida' },
  { id: 'padrino', etiqueta: 'Padrinos de diploma', color: 'bg-amber-500 text-white', descripcion: 'Quienes entregan el diploma' },
]
