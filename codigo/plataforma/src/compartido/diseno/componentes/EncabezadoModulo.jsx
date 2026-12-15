import { unirClases } from '@/compartido/diseno/tokens'

/**
 * Título de cada módulo, siempre igual: ícono, título, descripción y acciones.
 * Reemplaza a los banners propios de cada pantalla.
 */
export function EncabezadoModulo({ titulo, descripcion, icono: Icono = null, acciones, className = '' }) {
  return (
    <header className={unirClases('flex flex-wrap items-start justify-between gap-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {Icono && (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-control bg-suave text-acento">
            <Icono size={20} aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-2xl font-black tracking-tight text-texto">{titulo}</h2>
          {descripcion && <p className="mt-1 text-sm text-apagado">{descripcion}</p>}
        </div>
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
    </header>
  )
}
