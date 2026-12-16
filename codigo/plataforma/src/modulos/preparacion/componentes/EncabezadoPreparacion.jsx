import { Armchair, CheckCircle2, Download, MoreHorizontal, Save, Sparkles, UserPlus } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

const OPCION_MENU = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-texto-secundario hover:bg-entrada cursor-pointer'

/**
 * Título de la pantalla con la ceremonia en curso. La acción principal es repartir las butacas;
 * guardar y avanzar al envío de credenciales están a la vista, y alta e importación en «Más».
 */
export function EncabezadoPreparacion({ ceremonia, hayGraduados, autoAsignando, guardando, alNuevo, alImportar, alAutoAsignar, alGuardar, alFinalizar }) {
  return (
    <header className="space-y-4">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-suave text-acento">
            <Armchair size={24} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="m-0 text-xl font-black tracking-tight text-texto sm:text-2xl">Butacas de la ceremonia</h1>
            <p className="m-0 mt-0.5 text-sm text-apagado">
              {ceremonia ? <><strong className="font-bold text-texto-secundario">{ceremonia.nombre}</strong> · </> : null}
              Ubicá a cada graduado y a sus acompañantes en el anfiteatro.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Boton id="btn-auto-asignar-butacas" variante="primario" icono={Sparkles} cargando={autoAsignando} disabled={!hayGraduados} onClick={alAutoAsignar}>
            {autoAsignando ? 'Repartiendo…' : 'Repartir butacas'}
          </Boton>
          <Boton icono={Save} cargando={guardando} onClick={alGuardar} title="Guarda el plano de la sala tal como está">
            {guardando ? 'Guardando…' : 'Guardar plano'}
          </Boton>
          <details className="relative">
            <summary aria-label="Más acciones" className="grid h-10 w-10 cursor-pointer list-none place-items-center rounded-control border border-borde bg-superficie text-apagado transition hover:bg-entrada hover:text-texto">
              <MoreHorizontal size={18} aria-hidden="true" />
            </summary>
            <div className="absolute right-0 z-30 mt-1 w-56 rounded-2xl border border-borde bg-superficie p-1.5 shadow-xl">
              <button type="button" onClick={alNuevo} className={OPCION_MENU}><UserPlus size={15} className="text-apagado" aria-hidden="true" /> Nuevo graduado</button>
              <button type="button" onClick={alImportar} className={OPCION_MENU}><Download size={15} className="text-apagado" aria-hidden="true" /> Importar desde Excel</button>
            </div>
          </details>
        </div>
      </div>

      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-borde bg-entrada p-3.5 sm:flex-row sm:items-center">
        <p className="m-0 text-sm text-texto-secundario">
          <strong className="text-texto">Cuando todos tengan su butaca</strong>, seguí con el envío de los códigos QR a los confirmados.
        </p>
        <button
          type="button"
          id="btn-finalizar-preparacion"
          onClick={alFinalizar}
          title="Pasar al envío de credenciales QR a los confirmados"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-control bg-marca px-4 text-sm font-bold text-sobre-marca transition hover:opacity-90 active:scale-[.98] cursor-pointer"
        >
          <CheckCircle2 size={16} aria-hidden="true" /> Terminar y enviar credenciales
        </button>
      </div>
    </header>
  )
}
