import {
  AlertTriangle, BarChart3, BookOpen, CalendarCheck, HelpCircle, Heart,
  LayoutGrid, Mail, ScanLine, Smartphone, TrafficCone, Users, UserCheck,
} from 'lucide-react'

/**
 * Todo el texto del manual, escrito para el personal administrativo.
 *
 * Cada tema tiene bloques. Tipos de bloque:
 *  - parrafo:   { texto }                     (admite **negrita**)
 *  - pasos:     { titulo?, items: [texto] }   lista numerada
 *  - lista:     { titulo?, items: [{ titulo, texto }] }
 *  - checklist: { titulo, items: [texto] }    lista para tildar
 *  - aviso:     { tono: 'info' | 'alerta', titulo, texto }
 *  - imagenes:  { items: [{ src, titulo, descripcion, movil? }] }
 *  - colores:   { items: [{ nombre, clase, texto }] }
 *  - preguntas: { items: [{ pregunta, respuesta }] }
 *  - equipo:    { integrantes: [nombre], pie }
 */

const v = '?v=20261023'
const img = (nombre, versionar = true) => [`/manual/${nombre}.png${versionar ? v : ''}`, `/${nombre}.png${versionar ? v : ''}`]

export const SECCIONES = [
  {
    id: 'empezar',
    titulo: 'Antes de empezar',
    icono: CalendarCheck,
    resumen: 'Cómo entrar y por qué importa la ceremonia activa.',
    bloques: [
      { tipo: 'pasos', titulo: 'Para entrar al sistema', items: [
        'Abrí la página de SiGIC y tocá **Gestión**.',
        'Escribí tu correo institucional y tu contraseña.',
        'Vas a ver el panel con todas las secciones.',
      ] },
      { tipo: 'checklist', titulo: 'Antes de mandar nada, comprobá', items: [
        'La **ceremonia correcta** está marcada como activa.',
        'Los graduados están cargados en esa ceremonia.',
        'El salón y la cantidad de butacas están definidos.',
      ] },
      { tipo: 'parrafo', texto: 'Podés tener varias ceremonias cargadas, pero **solo una está activa** a la vez. Todo lo que pasa en el sistema (las butacas que eligen los graduados, las invitaciones y el control en la puerta) se hace sobre la ceremonia activa.' },
      { tipo: 'aviso', tono: 'info', titulo: 'Acordate', texto: 'Antes de cargar graduados o mandar invitaciones, fijate en **Ceremonias** que la ceremonia correcta esté marcada como activa.' },
      { tipo: 'imagenes', items: [
        { src: img('gestion_ceremonias'), titulo: 'Ceremonias', descripcion: 'Listado de ceremonias. La activa está destacada.' },
      ] },
    ],
  },
  {
    id: 'graduados',
    titulo: 'El panel y los graduados',
    icono: Users,
    resumen: 'Qué muestra el panel y cómo cargar el listado de graduados.',
    bloques: [
      { tipo: 'parrafo', texto: 'El panel muestra de un vistazo cuántos graduados e invitados hay, cuántos ya llegaron y cuánto lugar queda en el salón. Desde ahí entrás a cada sección.' },
      { tipo: 'imagenes', items: [
        { src: [`/manual/panel_admin.png${v}`], titulo: 'Panel principal', descripcion: 'Resumen de la ceremonia activa y accesos a cada sección.' },
      ] },
      { tipo: 'pasos', titulo: 'Para cargar graduados', items: [
        'Entrá a **Graduados**.',
        'Agregalos de a uno con **Agregar**, o cargá todos juntos desde un Excel con **Importar**.',
        'Si alguien ya estaba cargado (mismo legajo, carrera y año), el sistema te avisa y no lo duplica.',
      ] },
      { tipo: 'parrafo', texto: 'En el listado ves en qué paso está cada graduado: si ya fue invitado, si aceptó, si cargó a sus invitados y quién le entrega el título.' },
      { tipo: 'imagenes', items: [
        { src: img('gestion_graduados'), titulo: 'Listado de graduados', descripcion: 'Búsqueda, filtros por estado e importación desde Excel.' },
      ] },
    ],
  },
  {
    id: 'invitaciones',
    titulo: 'Invitaciones',
    icono: Mail,
    resumen: 'El correo que recibe cada graduado y qué hacer si no le llega.',
    bloques: [
      { tipo: 'parrafo', texto: 'Cuando mandás las invitaciones, cada graduado recibe un correo con su nombre y un botón **Confirmar asistencia**. Ese botón es personal: lo lleva directo a su página.' },
      { tipo: 'parrafo', texto: 'Si el graduado entra por su cuenta, escribe su correo o DNI y recibe un **código de 6 números** en su correo para ingresar. No necesita contraseña.' },
      { tipo: 'imagenes', items: [
        { src: [`/manual/email_invitacion.png${v}`], titulo: 'Correo de invitación', descripcion: 'Lo que recibe el graduado en su casilla.' },
        { src: [`/manual/portal_otp.png${v}`], titulo: 'Ingreso con código', descripcion: 'El graduado escribe su correo o DNI y recibe un código.' },
        { src: [`/manual/portal_inasistencia.png${v}`], titulo: 'Si no va a ir', descripcion: 'Queda anotado que no asiste y no ocupa butacas.' },
      ] },
      { tipo: 'aviso', tono: 'alerta', titulo: '¿No le llegó el correo?', texto: 'Pedile que revise la carpeta de spam. Si no está, buscalo en **Invitaciones**, tocá **Más › Copiar su enlace** y mandáselo por WhatsApp. Con ese enlace entra sin código.' },
    ],
  },
  {
    id: 'portal',
    titulo: 'Lo que hace el graduado',
    icono: UserCheck,
    resumen: 'Los pasos que completa el graduado en su página.',
    bloques: [
      { tipo: 'pasos', items: [
        '**Confirma** que va a participar.',
        'Carga a sus **acompañantes**, hasta el cupo que le dio la institución.',
        'Elige **quién le entrega el título** en el escenario.',
        'Recibe su **credencial con QR**, que vale para él y todo su grupo el día del acto.',
      ] },
      { tipo: 'imagenes', items: [
        { src: [`/manual/pantalla_aceptacion.png${v}`], titulo: 'Confirmar asistencia', descripcion: 'El graduado revisa fecha y lugar y confirma.' },
        { src: [`/manual/panel_graduado_acompanantes.png${v}`], titulo: 'Acompañantes', descripcion: 'Carga a sus familiares respetando el cupo.' },
        { src: [`/manual/panel_graduado_entregadores.png${v}`], titulo: 'Quién entrega el título', descripcion: 'Elige hasta tres personas.' },
        { src: [`/manual/credencial_digital.png${v}`], titulo: 'Credencial', descripcion: 'Pase con QR para todo el grupo.' },
      ] },
    ],
  },
  {
    id: 'butacas',
    titulo: 'Salón y butacas',
    icono: LayoutGrid,
    resumen: 'Qué significa cada color del plano y cómo reservar lugares.',
    bloques: [
      { tipo: 'imagenes', items: [
        { src: img('diseno_anfiteatro'), titulo: 'Plano del salón', descripcion: 'Cada butaca con su color según quién la ocupa.' },
      ] },
      { tipo: 'colores', items: [
        { nombre: 'Azul', clase: 'bg-blue-500', texto: 'Graduados que reciben el título.' },
        { nombre: 'Verde', clase: 'bg-emerald-500', texto: 'Familiares e invitados.' },
        { nombre: 'Rojo', clase: 'bg-rose-500', texto: 'Ya reservada por otro graduado.' },
        { nombre: 'Gris claro', clase: 'bg-slate-300', texto: 'Libre.' },
        { nombre: 'Gris oscuro', clase: 'bg-slate-700', texto: 'Reservada para autoridades y docentes.' },
        { nombre: 'Violeta', clase: 'bg-purple-500', texto: 'Para personas con movilidad reducida.' },
        { nombre: 'Dorado', clase: 'bg-amber-500', texto: 'Para quienes entregan los títulos (padrinos).' },
      ] },
      { tipo: 'pasos', titulo: 'Para reservar lugares para autoridades', items: [
        'Entrá al **Editor de Anfiteatro**.',
        'Elegí la herramienta **Pasillo / Bloq.**',
        'Tocá las butacas de las primeras filas. Los graduados ya no las pueden elegir.',
      ] },
      { tipo: 'aviso', tono: 'info', titulo: 'Movilidad reducida', texto: 'Las butacas violetas tienen el ícono de silla de ruedas. Ubicalas cerca de rampas y pasillos para poder ayudar a esas familias al entrar.' },
    ],
  },
  {
    id: 'celulares',
    titulo: 'Preparar los celulares de la puerta',
    icono: Smartphone,
    resumen: 'Cómo dejar listo un celular para controlar el ingreso.',
    bloques: [
      { tipo: 'parrafo', texto: 'El personal de la puerta usa la **app SiGIC** en un celular Android. No hace falta escribir usuarios ni contraseñas en el celular.' },
      { tipo: 'pasos', items: [
        'En el panel entrá a **Ingreso**.',
        'Si el celular no tiene la app, escaneá el primer código para descargarla e instalarla.',
        'Abrí la app y escaneá el código **Vincular celular a la ceremonia**. Listo: el celular queda conectado.',
      ] },
      { tipo: 'aviso', tono: 'info', titulo: 'Si se corta internet', texto: 'La app guarda el listado de la ceremonia en el celular, así que sigue funcionando aunque se caiga el Wi-Fi.' },
      { tipo: 'imagenes', items: [
        { src: ['/manual/app_movil_configuracion.png'], titulo: 'Vincular el celular', descripcion: 'Pantalla de la app para escanear el código.', movil: true },
      ] },
    ],
  },
  {
    id: 'dia-del-acto',
    titulo: 'El día del acto',
    icono: ScanLine,
    resumen: 'Cómo se usa la app en la puerta.',
    bloques: [
      { tipo: 'checklist', titulo: 'Lista de la puerta, 30 minutos antes', items: [
        'Los celulares están cargados y conectados al Wi-Fi.',
        'Cada celular está vinculado a la ceremonia activa.',
        'Probaste escanear una credencial de prueba.',
        'Hay al menos dos listados impresos en la entrada.',
      ] },
      { tipo: 'lista', titulo: 'La app tiene tres pestañas', items: [
        { titulo: 'Escáner', texto: 'Apuntás la cámara a la credencial. Suena y vibra cuando la lee.' },
        { titulo: 'Asistencia', texto: 'Quién llegó y quién falta. Podés buscar por DNI o apellido.' },
        { titulo: 'Ajustes', texto: 'Estado de la conexión y tema claro u oscuro.' },
      ] },
      { tipo: 'parrafo', texto: 'La credencial vale para **todo el grupo**. Al escanearla ves al graduado, su butaca y a cada acompañante. Podés dar ingreso a todos juntos con **Ingresar a todo el grupo**, o de a uno si llegan en momentos distintos.' },
      { tipo: 'imagenes', items: [
        { src: ['/manual/app_movil_inicio.png'], titulo: 'Inicio de la app', descripcion: 'Escáner y datos de la ceremonia.', movil: true },
        { src: ['/manual/app_movil_acreditacion.png'], titulo: 'Ficha del grupo', descripcion: 'Graduado, acompañantes y butacas.', movil: true },
      ] },
    ],
  },
  {
    id: 'colores-puerta',
    titulo: 'Qué significa cada color en la puerta',
    icono: TrafficCone,
    resumen: 'Verde, naranja o rojo: qué hacer en cada caso.',
    bloques: [
      { tipo: 'parrafo', texto: 'No hace falta leer: la pantalla entera se pinta de un color.' },
      { tipo: 'colores', items: [
        { nombre: 'Verde: puede pasar', clase: 'bg-emerald-500', texto: 'La credencial es válida. La pantalla muestra la fila y la butaca para orientar a la persona.' },
        { nombre: 'Naranja: ya entró', clase: 'bg-amber-500', texto: 'La credencial es válida pero ya se usó. Muestra a qué hora. Pedí el DNI para confirmar que es el titular.' },
        { nombre: 'Rojo: no puede pasar', clase: 'bg-rose-500', texto: 'Es de otra ceremonia, está dañada o el graduado avisó que no venía. Buscalo por DNI en Asistencia.' },
      ] },
    ],
  },
  {
    id: 'problemas',
    titulo: 'Si algo falla',
    icono: AlertTriangle,
    resumen: 'Qué hacer si no se puede leer un QR o se corta todo.',
    bloques: [
      { tipo: 'lista', items: [
        { titulo: 'No se puede leer el QR', texto: 'En la pestaña Asistencia escribí el DNI o el código de 8 letras y números que figura en el correo del graduado (por ejemplo DA11600E). Funciona igual que el QR.' },
        { titulo: 'Se cortó la luz o internet', texto: 'Usá el listado impreso: comprobá el DNI y marcá a mano quién llegó.' },
      ] },
      { tipo: 'aviso', tono: 'alerta', titulo: 'Tené siempre papel', texto: 'Imprimí al menos dos listados desde **Reportes** y dejalos en la entrada principal.' },
      { tipo: 'aviso', tono: 'info', titulo: 'Página de graduados en pausa', texto: 'Si el equipo técnico necesita hacer arreglos, puede pausar la página de los graduados desde **Ajustes › Soporte técnico**. Mientras tanto, el panel sigue funcionando para el personal.' },
    ],
  },
  {
    id: 'reportes',
    titulo: 'Al terminar: reportes',
    icono: BarChart3,
    resumen: 'Cuántos vinieron y cómo descargar el listado.',
    bloques: [
      { tipo: 'parrafo', texto: 'Cuando termina el acto, en **Reportes** tenés todo lo que necesita Secretaría Académica.' },
      { tipo: 'lista', items: [
        { titulo: 'Resumen', texto: 'Cuánta gente vino, cuántos faltaron y cuánto se llenó el salón.' },
        { titulo: 'Descargar planilla', texto: 'Un archivo para Excel con cada persona, la hora en que entró y su butaca.' },
      ] },
      { tipo: 'imagenes', items: [
        { src: ['/manual/panel_reportes.png'], titulo: 'Reportes', descripcion: 'Resumen de asistencia y descarga para Excel.' },
      ] },
    ],
  },
  {
    id: 'palabras',
    titulo: 'Palabras que vas a ver',
    icono: BookOpen,
    resumen: 'Qué quiere decir cada término del sistema.',
    bloques: [
      { tipo: 'lista', items: [
        { titulo: 'Ceremonia activa', texto: 'La única ceremonia sobre la que funcionan hoy las butacas, las invitaciones y el control en la puerta.' },
        { titulo: 'Padrón', texto: 'El listado oficial de graduados, cargado desde Excel.' },
        { titulo: 'Enlace personal', texto: 'El enlace que recibe cada graduado en su correo. Lo deja entrar a su página sin código.' },
        { titulo: 'Código de ingreso', texto: 'Los 6 números que llegan al correo del graduado para entrar. Vencen a los 10 minutos.' },
        { titulo: 'Estado del graduado', texto: 'En qué paso está: pendiente, invitado, aceptó o confirmado. Si dice que no va, libera su lugar.' },
        { titulo: 'Cupo', texto: 'La cantidad máxima de personas (graduados y acompañantes) que entran en el salón.' },
        { titulo: 'Credencial', texto: 'El QR que vale para el graduado y todos sus acompañantes.' },
        { titulo: 'Código de 8 caracteres', texto: 'Está en el comprobante. Sirve para dar ingreso cuando no se puede leer el QR.' },
        { titulo: 'Butaca de protocolo', texto: 'Reservada para autoridades, directivos o docentes.' },
        { titulo: 'Entregador', texto: 'La persona que le entrega el título al graduado en el escenario.' },
        { titulo: 'Dar ingreso', texto: 'Anotar que una persona entró al salón, con el QR o a mano.' },
      ] },
    ],
  },
  {
    id: 'preguntas',
    titulo: 'Preguntas frecuentes',
    icono: HelpCircle,
    resumen: 'Respuestas rápidas a lo que más se consulta.',
    bloques: [
      { tipo: 'preguntas', items: [
        { pregunta: 'Un graduado no recibió la invitación', respuesta: 'Que revise el spam. Si no está, buscalo en Invitaciones, copiá su enlace personal y mandáselo por mensaje.' },
        { pregunta: 'Un graduado marcó «No voy a participar» por error', respuesta: 'Su lugar quedó libre. Desde Invitaciones podés volver a habilitarlo.' },
        { pregunta: 'No veo graduados en el listado', respuesta: 'Fijate que la ceremonia correcta esté activa y que los graduados se hayan cargado en esa ceremonia.' },
        { pregunta: 'En la puerta sale naranja', respuesta: 'Esa credencial ya se usó. Pedí el DNI para confirmar que es el titular.' },
        { pregunta: 'En la puerta sale rojo', respuesta: 'Puede ser de otra ceremonia o de alguien que avisó que no venía. Buscalo por DNI en Asistencia.' },
        { pregunta: 'El celular de la puerta no se conecta', respuesta: 'Conectalo al Wi-Fi del lugar y volvé a escanear el código de Vincular celular desde Ingreso.' },
        { pregunta: 'Se cortó internet el día del acto', respuesta: 'La app tiene el listado guardado. Si falla todo, usá el listado impreso.' },
        { pregunta: '¿Cómo descargo la asistencia?', respuesta: 'En Reportes, con el botón de descarga. El archivo abre en Excel.' },
      ] },
      { tipo: 'aviso', tono: 'info', titulo: 'Ayuda', texto: 'Escribí a **soporte@ibeltran.com.ar**, de lunes a viernes de 9 a 21 h. El día del acto hay una mesa de ayuda en el hall principal.' },
    ],
  },
  {
    id: 'equipo',
    titulo: 'Quiénes hicimos SiGIC',
    icono: Heart,
    resumen: 'El equipo del proyecto.',
    bloques: [
      { tipo: 'parrafo', texto: 'SiGIC (Sistema de Gestión Institucional de Colaciones) es la Práctica Profesionalizante 2026 de la Tecnicatura Superior en Analista de Sistemas del Instituto Tecnológico Beltrán.' },
      { tipo: 'equipo', integrantes: ['Cancelo Julian', 'Alfonso Alan Alexis', 'Contreras Villalba Sol Heilin', 'Frassia Matias', 'Santillan Luis Gabriel'], pie: 'Avellaneda, Buenos Aires · Ciclo 2026' },
    ],
  },
]

/** Texto plano de un tema, para el buscador. */
export function textoDeSeccion(seccion) {
  const partes = [seccion.titulo, seccion.resumen]
  for (const b of seccion.bloques) {
    if (b.titulo) partes.push(b.titulo)
    if (b.texto) partes.push(b.texto)
    for (const it of b.items || []) {
      partes.push(typeof it === 'string' ? it : Object.values(it).filter((x) => typeof x === 'string').join(' '))
    }
    if (b.integrantes) partes.push(b.integrantes.join(' '))
  }
  return partes.join(' ').replace(/\*\*/g, '')
}

/** Normaliza para buscar sin importar acentos ni mayúsculas. */
export function normalizar(texto) {
  return String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}
