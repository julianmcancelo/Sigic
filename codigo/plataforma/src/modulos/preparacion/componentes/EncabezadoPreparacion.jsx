import { Armchair, CheckCircle2, Download, Save, Sparkles, UserCheck } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Título de la pantalla con la ceremonia en curso y las acciones generales. */
export function EncabezadoPreparacion({ ceremonia, hayGraduados, autoAsignando, guardando, alNuevo, alImportar, alAutoAsignar, alGuardar, alFinalizar }) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-borde pb-5 lg:flex-row lg:items-center">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md">
          <Armchair size={24} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Butacas de la ceremonia</h1>
            {ceremonia && <span className="max-w-[220px] truncate rounded-md bg-suave px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-acento">{ceremonia.nombre}</span>}
          </div>
          <p className="mt-0.5 text-xs font-semibold text-apagado">Ubicá a cada graduado y sus acompañantes en el anfiteatro.</p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Boton tamano="chico" icono={UserCheck} onClick={alNuevo} title="Registrar un nuevo graduado en esta ceremonia">Nuevo graduado</Boton>
        <Boton tamano="chico" icono={Download} onClick={alImportar} title="Importar lista de egresados desde archivo Excel">Importar Excel</Boton>
        <Boton id="btn-auto-asignar-butacas" tamano="chico" variante="primario" icono={Sparkles} cargando={autoAsignando} disabled={!hayGraduados} onClick={alAutoAsignar}>
          {autoAsignando ? 'Repartiendo...' : 'Repartir butacas'}
        </Boton>
        <Boton tamano="chico" icono={Save} cargando={guardando} onClick={alGuardar}>{guardando ? 'Guardando...' : 'Guardar plano'}</Boton>
        <button
          type="button"
          id="btn-finalizar-preparacion"
          onClick={alFinalizar}
          title="Pasar al envío de credenciales QR a los confirmados"
          className="inline-flex h-8 items-center gap-1.5 rounded-control bg-marca px-3 text-xs font-bold text-sobre-marca transition hover:opacity-90 active:scale-[.98] cursor-pointer"
        >
          <CheckCircle2 size={15} /> Terminar y enviar credenciales
        </button>
      </div>
    </header>
  )
}
