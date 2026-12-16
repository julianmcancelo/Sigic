import { BookOpen } from 'lucide-react'

const ESTADOS = {
  PENDIENTE: { texto: 'Por responder', clase: 'bg-alerta-suave text-alerta' },
  RECHAZADO: { texto: 'No asiste', clase: 'bg-peligro-suave text-peligro' },
  FINALIZADA: { texto: 'Finalizada', clase: 'bg-pista text-apagado' },
}
const estadoDe = (inscripcion) => {
  const clave = !inscripcion.activa && inscripcion.estado === 'ACEPTADO' ? 'FINALIZADA' : inscripcion.estado
  return ESTADOS[clave] || { texto: 'Confirmada', clase: 'bg-exito-suave text-exito' }
}

/** Cuando el correo o DNI tiene varias inscripciones, el graduado elige con cuál entra. */
export function ListaInscripciones({ inscripciones, seleccionada, alElegir }) {
  return (
    <div className="space-y-2.5 rounded-2xl border border-borde bg-suave p-3.5">
      <div className="px-1">
        <p className="text-sm font-bold text-texto">¿Con cuál ceremonia querés entrar?</p>
        <p className="mt-0.5 text-xs text-apagado">Encontramos más de una inscripción a tu nombre.</p>
      </div>
      <div className="space-y-2" role="radiogroup" aria-label="Inscripciones">
        {inscripciones.map((inscripcion) => {
          const elegida = String(seleccionada) === String(inscripcion.id)
          const estado = estadoDe(inscripcion)
          return (
            <button
              type="button"
              role="radio"
              aria-checked={elegida}
              key={inscripcion.id}
              onClick={() => alElegir(inscripcion.id)}
              className={`flex w-full items-center gap-3 rounded-xl border bg-superficie p-3 text-left transition cursor-pointer ${elegida ? 'border-acento ring-2 ring-acento/25' : 'border-borde hover:border-acento/40'}`}
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${elegida ? 'bg-primario text-sobre-primario' : 'bg-pista text-apagado'}`}>
                <BookOpen size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-texto">{inscripcion.carrera}</span>
                <span className="mt-0.5 block truncate text-xs text-apagado">{inscripcion.ceremonia || 'Ceremonia activa'}</span>
              </span>
              <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${estado.clase}`}>{estado.texto}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
