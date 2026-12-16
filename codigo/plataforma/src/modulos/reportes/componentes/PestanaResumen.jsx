import { Award, Download } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

function Detalle({ titulo, filas }) {
  return (
    <section className="rounded-2xl border border-borde bg-superficie p-4">
      <h3 className="mb-2 text-sm font-black text-texto">{titulo}</h3>
      <dl className="divide-y divide-borde">
        {filas.map(([texto, valor, tono]) => (
          <div key={texto} className="flex items-center justify-between py-2 text-sm">
            <dt className="text-texto-secundario">{texto}</dt>
            <dd className={`font-black tabular-nums ${tono || 'text-texto'}`}>{valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Detalle de graduados e invitados, mejor promedio y descargas. */
export function PestanaResumen({ r, alDescargarGraduados, alDescargarInvitados }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Detalle titulo="Graduados" filas={[
          ['En la lista', r.graduados],
          ['Confirmaron', r.confirmados, 'text-exito'],
          ['Esperando respuesta', r.pendientes, 'text-alerta'],
          ['Todavía sin invitar', r.sinInvitar],
          ['No asisten', r.rechazados, 'text-peligro'],
        ]} />
        <Detalle titulo="Invitados" filas={[
          ['Anotados', r.invitados],
          ['Llegaron', r.presentes, 'text-exito'],
          ['Todavía no llegaron', r.ausentes, 'text-alerta'],
          ['Con butaca', r.invitadosConButaca],
        ]} />
      </div>
      <div className="flex items-center gap-3 rounded-2xl border border-borde bg-superficie p-4">
        <Award size={22} className="shrink-0 text-acento" />
        <p className="text-sm text-texto-secundario">Mejor promedio de esta ceremonia: <strong className="text-texto">{r.mejorPromedio > 0 ? r.mejorPromedio.toFixed(2) : 'sin datos'}</strong></p>
      </div>
      <section className="rounded-2xl border border-borde bg-superficie p-4">
        <h3 className="mb-3 text-sm font-black text-texto">Descargar listas (Excel)</h3>
        <div className="flex flex-wrap gap-2">
          <Boton icono={Download} disabled={!r.graduados} onClick={alDescargarGraduados}>Lista de graduados</Boton>
          <Boton icono={Download} disabled={!r.invitados} onClick={alDescargarInvitados}>Lista de invitados</Boton>
        </div>
      </section>
    </div>
  )
}
