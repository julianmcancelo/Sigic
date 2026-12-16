import { Armchair, BookOpen, DoorOpen, LayoutDashboard, ShieldCheck, Smartphone } from 'lucide-react'

/** Textos de la bienvenida a la versión 1.0 de la pantalla de inicio. Tono de compañeros, sin jerga. */
export const BIENVENIDA = {
  chapita: 'Versión 1.0 · ya está lista',
  saludo: '¡Hola, equipo!',
  titulo: ['¡Llegamos', 'a', 'la', 'versión'],
  tituloDestacado: '1.0!',
  intro: 'Después de muchas pruebas, ideas y algún que otro «¿y si lo hacemos así?», SiGIC quedó terminado. Esto es lo que armamos juntos:',
  cierre: 'Gracias a todos los que probaron, preguntaron y opinaron. Ahora sí: a disfrutar las ceremonias.',
  repetir: 'Ver la presentación otra vez',
}

/** Lo más importante que trae la versión 1.0, contado para quien usa el sistema todos los días. */
export const NOVEDADES = [
  { icono: LayoutDashboard, titulo: 'Pantallas nuevas y más claras', texto: 'Rehicimos todo para el uso de cada día: más simple, más prolijo y en modo claro. Si preferís el oscuro, también está.' },
  { icono: BookOpen, titulo: 'Un manual que se entiende', texto: 'Una guía paso a paso, con buscador, para sacarse las dudas sin tener que preguntarle a nadie.' },
  { icono: DoorOpen, titulo: 'Entrar a la ceremonia, más fácil', texto: 'En la puerta se acredita con el celular. La compu queda de respaldo, por si las moscas.' },
  { icono: Armchair, titulo: 'El anfiteatro, tal cual es', texto: 'El plano se arma a medida: filas de distinto largo, pasillos y la curva de la sala.' },
  { icono: ShieldCheck, titulo: 'Todo más cuidado', texto: 'Las claves y los datos de los graduados quedaron mejor protegidos. Tranquilos, de eso nos ocupamos nosotros.' },
  { icono: Smartphone, titulo: 'La app, siempre al día', texto: 'El QR para bajarla trae siempre la última versión, y sólo deja pasar a la gente de la ceremonia del día.' },
]
