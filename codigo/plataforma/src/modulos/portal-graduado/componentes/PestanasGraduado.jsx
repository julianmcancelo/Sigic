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
    <nav className="portal-entra portal-entra-4 flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full bg-pista p-1" role="tablist" aria-label="Secciones de tu inscripción">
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
            className={`portal-pestana inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] cursor-pointer ${
              esActiva ? 'bg-superficie font-bold text-texto shadow-sm' : 'font-semibold text-apagado hover:text-texto'
            }`}
          >
            <Icono size={15} aria-hidden="true" />
            <span>{texto}</span>
            {contador !== undefined && (
              <span className={`rounded-full px-1.5 text-[11px] font-bold ${esActiva ? 'bg-suave text-acento' : 'bg-superficie text-apagado'}`}>{contador}</span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
