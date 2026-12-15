import { Armchair, GraduationCap, Building2, Palette, Wrench } from 'lucide-react'

export const PESTANAS = [
  { id: 'institucion', texto: 'Institución', icono: Building2 },
  { id: 'carreras', texto: 'Carreras y materias', icono: GraduationCap },
  { id: 'auditorio', texto: 'Auditorio', icono: Armchair },
  { id: 'apariencia', texto: 'Apariencia', icono: Palette },
  { id: 'soporte', texto: 'Soporte técnico', icono: Wrench },
]

/** Datos de la institución que salen en credenciales, correos y certificados. */
export const CAMPOS_INSTITUCION = [
  { clave: 'nombre_institucion', etiqueta: 'Nombre de la institución', ayuda: 'Sale en credenciales, certificados y correos.' },
  { clave: 'sigla_institucion', etiqueta: 'Sigla', ayuda: 'Ej.: ITB.' },
  { clave: 'direccion_institucion', etiqueta: 'Dirección', ayuda: 'Se muestra en los correos y en las credenciales.' },
  { clave: 'contacto_email_institucion', etiqueta: 'Correo de contacto', ayuda: 'Para que escriban graduados y familias.', tipo: 'email' },
  { clave: 'contacto_telefono_institucion', etiqueta: 'Teléfono de contacto', ayuda: 'Para consultas por teléfono.', tipo: 'tel' },
  { clave: 'carrera_principal', etiqueta: 'Carrera principal', ayuda: 'La carrera más importante de la institución.' },
]

export const CAMPOS_CEREMONIA = [
  { clave: 'max_invitados', etiqueta: 'Acompañantes por graduado', ayuda: 'Cuántas personas puede llevar cada graduado.', tipo: 'number' },
]

/** Opciones técnicas: las maneja el equipo de soporte. */
export const INTERRUPTORES = [
  { clave: 'mostrar_presentacion_inicial', etiqueta: 'Pantalla de bienvenida', ayuda: 'Muestra la portada antes del ingreso del personal.' },
  { clave: 'modo_mantenimiento', etiqueta: 'Portal de graduados en pausa', ayuda: 'Mientras esté prendido, los graduados no pueden entrar a su portal.' },
  { clave: 'acceso_oculto_egresado', etiqueta: 'Ingreso de graduados escondido', ayuda: 'Saca el botón de graduados de la portada; se entra con 5 toques en el logo.' },
  { clave: 'acceso_directo_admin', etiqueta: 'Entrada directa del personal', ayuda: 'Permite entrar por la dirección /admin sin pasar por la portada.' },
]

export const CAMPOS_SOPORTE = [
  { clave: 'formato_identificador', etiqueta: 'Formato del identificador', ayuda: 'Ej.: {CARRERA}-{LEGAJO}-{AÑO}' },
  { clave: 'campos_identificador', etiqueta: 'Datos que arman el identificador', ayuda: 'Separados por coma. Ej.: carrera,legajo,anio_inscripcion' },
]

const APAGADOS_POR_DEFECTO = { modo_mantenimiento: false }

export function interruptorActivo(ajustes, clave) {
  const valor = ajustes[clave]
  if (valor === undefined) return APAGADOS_POR_DEFECTO[clave] ?? true
  return valor !== 'false'
}

export const aniosDe = (carrera) => Array.from({ length: carrera?.duracion_anios || 3 }, (_, i) => i + 1)
