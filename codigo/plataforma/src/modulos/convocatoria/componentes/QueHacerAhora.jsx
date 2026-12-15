import { BadgeCheck, Clock3, MailWarning, Send } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Las acciones en lote que tienen sentido ahora, según los números de cada grupo. */
/** «1 graduado» / «3 graduados». */
const unoOVarios = (n, uno, varios) => (n === 1 ? uno : varios)

export function QueHacerAhora({ cantidades, alInvitar, alRecordar, alCredenciales, alVerSinCorreo }) {
  const tareas = [
    cantidades.PENDIENTES > 0 && { icono: Send, texto: unoOVarios(cantidades.PENDIENTES, '1 graduado todavía no recibió la invitación.', `${cantidades.PENDIENTES} graduados todavía no recibieron la invitación.`), boton: <Boton id="btn-despachar-pendientes" tamano="chico" variante="primario" onClick={alInvitar}>{unoOVarios(cantidades.PENDIENTES, 'Invitarlo', `Invitar a los ${cantidades.PENDIENTES}`)}</Boton> },
    cantidades.RESPUESTAS > 0 && { icono: Clock3, texto: unoOVarios(cantidades.RESPUESTAS, '1 recibió la invitación y no respondió.', `${cantidades.RESPUESTAS} recibieron la invitación y no respondieron.`), boton: <Boton tamano="chico" onClick={alRecordar}>{unoOVarios(cantidades.RESPUESTAS, 'Mandarle un recordatorio', 'Mandarles un recordatorio')}</Boton> },
    cantidades.CREDENCIALES > 0 && { icono: BadgeCheck, texto: unoOVarios(cantidades.CREDENCIALES, '1 ya tiene butaca y le falta la credencial.', `${cantidades.CREDENCIALES} ya tienen butaca y les falta la credencial.`), boton: <Boton tamano="chico" onClick={alCredenciales}>Enviar credenciales</Boton> },
    cantidades.SIN_CORREO > 0 && { icono: MailWarning, texto: unoOVarios(cantidades.SIN_CORREO, '1 no tiene correo cargado.', `${cantidades.SIN_CORREO} no tienen correo cargado.`), boton: <Boton tamano="chico" variante="fantasma" onClick={alVerSinCorreo}>Ver quiénes son</Boton> },
  ].filter(Boolean)

  if (!tareas.length) return null
  return (
    <section aria-label="Qué hacer ahora" className="rounded-2xl border border-borde bg-fondo p-4">
      <h2 className="mb-2 text-sm font-black text-texto">Qué hacer ahora</h2>
      <ul className="divide-y divide-borde">
        {tareas.map(({ icono: Icono, texto, boton }) => (
          <li key={texto} className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center">
            <span className="flex items-center gap-2 text-sm text-texto-secundario"><Icono size={16} className="shrink-0 text-acento" /> {texto}</span>
            <span className="shrink-0">{boton}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
