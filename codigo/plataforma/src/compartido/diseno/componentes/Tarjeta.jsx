import { unirClases } from '@/compartido/diseno/tokens'

/**
 * Contenedor con borde, fondo de superficie y sombra suave.
 * titulo y descripcion son opcionales; acciones va a la derecha del título.
 */
export function Tarjeta({ titulo, descripcion, acciones, relleno = true, className = '', children, ...resto }) {
  return (
    <section
      className={unirClases('rounded-tarjeta border border-borde bg-superficie text-texto shadow-tarjeta', relleno && 'p-5 sm:p-6', className)}
      {...resto}
    >
      {(titulo || acciones) && (
        <header className={unirClases('flex flex-wrap items-start justify-between gap-3', children && 'mb-4')}>
          <div className="min-w-0">
            {titulo && <h3 className="text-base font-black tracking-tight">{titulo}</h3>}
            {descripcion && <p className="mt-0.5 text-sm text-apagado">{descripcion}</p>}
          </div>
          {acciones && <div className="flex shrink-0 items-center gap-2">{acciones}</div>}
        </header>
      )}
      {children}
    </section>
  )
}
