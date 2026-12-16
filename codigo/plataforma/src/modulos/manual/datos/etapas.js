import { CalendarCheck, FileSpreadsheet, LayoutGrid, LifeBuoy, Mail, Smartphone } from 'lucide-react'

/** Los temas del manual agrupados por momento de la ceremonia. */
export const ETAPAS = [
  { id: 'preparar', titulo: 'Preparar la ceremonia', temas: ['empezar', 'graduados', 'invitaciones', 'portal', 'butacas', 'celulares'] },
  { id: 'acto', titulo: 'El día del acto', temas: ['dia-del-acto', 'colores-puerta', 'problemas'] },
  { id: 'despues', titulo: 'Después y ayuda', temas: ['reportes', 'palabras', 'preguntas', 'equipo'] },
]

/** Accesos directos de la portada: lo que el personal quiere resolver, no el nombre del tema. */
export const TAREAS = [
  { tema: 'graduados', icono: FileSpreadsheet, titulo: 'Cargar a los graduados', texto: 'Uno por uno o desde un Excel.' },
  { tema: 'invitaciones', icono: Mail, titulo: 'Mandar las invitaciones', texto: 'Y qué hacer si alguien no la recibe.' },
  { tema: 'butacas', icono: LayoutGrid, titulo: 'Armar el salón y las butacas', texto: 'Colores, protocolo y movilidad reducida.' },
  { tema: 'celulares', icono: Smartphone, titulo: 'Preparar los celulares de la puerta', texto: 'Vincularlos antes del acto.' },
  { tema: 'dia-del-acto', icono: CalendarCheck, titulo: 'Controlar el ingreso', texto: 'Escanear y marcar quién llegó.' },
  { tema: 'problemas', icono: LifeBuoy, titulo: 'Algo falló y no sé qué hacer', texto: 'QR que no lee, sin internet, sin luz.' },
]

/** Minutos de lectura aproximados, a 200 palabras por minuto. */
export function minutosDeLectura(texto) {
  const palabras = String(texto || '').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(palabras / 200))
}

/** Fragmento del texto alrededor de la primera coincidencia, para mostrar en los resultados. */
export function fragmentoAlrededor(texto, consultaNormalizada, normalizar) {
  const plano = String(texto)
  const i = normalizar(plano).indexOf(consultaNormalizada)
  if (i < 0) return plano.slice(0, 110)
  const desde = Math.max(0, i - 40)
  const hasta = Math.min(plano.length, i + consultaNormalizada.length + 70)
  return `${desde > 0 ? '…' : ''}${plano.slice(desde, hasta)}${hasta < plano.length ? '…' : ''}`
}
