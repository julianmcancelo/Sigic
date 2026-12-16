import { GraduationCap, QrCode, ScrollText, Users } from 'lucide-react'

/** Pestañas del portal. Los id tab-graduado-* se conservan (los usan pruebas y enlaces). */
export function PestanasGraduado({ activa, alCambiar, cantidadInvitados, cantidadPadrinos }) {
  const pestanas = [
    { id: 'juramento', dom: 'tab-graduado-juramento', texto: 'Juramento', icono: ScrollText },
    { id: 'invitados', dom: 'tab-graduado-acompanantes', texto: 'Acompañantes', icono: Users, contador: cantidadInvitados },
    { id: 'entregadores', dom: 'tab-graduado-padrinos', texto: 'Padrinos', icono: GraduationCap, contador: `${cantidadPadrinos}/3` },
    { id: 'credencial', dom: 'tab-graduado-credencial', texto: 'Credencial', icono: QrCode },
  ]
  return (
    <nav className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Secciones de tu inscripción">
      {pestanas.map(({ id, dom, texto, icono: Icono, contador }) => {
        const esActiva = activa === id
        return (
          <button
            key={id}
            id={dom}
            type="button"
            role="tab"
            aria-selected={esActiva}
            onClick={() => alCambiar(id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
              esActiva ? 'bg-primario text-sobre-primario shadow-sm' : 'border border-borde bg-superficie text-texto-secundario hover:bg-entrada hover:text-texto'
            }`}
          >
            <Icono size={16} aria-hidden="true" />
            <span>{texto}</span>
            {contador !== undefined && (
              <span className={`rounded-md px-1.5 text-xs ${esActiva ? 'bg-white/20' : 'bg-entrada'}`}>{contador}</span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
