import { useState } from 'react'
import { CalendarPlus, Plus, Search } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { useConfirmacion } from '@/compartido/componentes/ModalConfirmacion'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { useCeremonias } from './ganchos/useCeremonias'
import { CEREMONIA_VACIA, FILTROS, filtrarCeremonias, paraFormulario } from './datos/ceremonias'
import { TarjetaCeremonia } from './componentes/TarjetaCeremonia'
import { ModalCeremonia } from './componentes/ModalCeremonia'
import { ModalEtapas } from './componentes/ModalEtapas'

/** Pantalla «Ceremonias»: cada acto de colación, en qué etapa está y qué falta. */
export function GestionCeremonias({ onCambioCeremonia, onNavegar, sinEncabezado }) {
  const { confirmar, dialogoConfirmacion } = useConfirmacion()
  const datos = useCeremonias(onCambioCeremonia)
  const [filtro, setFiltro] = useState('todas')
  const [busqueda, setBusqueda] = useState('')
  const [formulario, setFormulario] = useState(null)
  const [etapasId, setEtapasId] = useState(null)

  const visibles = filtrarCeremonias(datos.ceremonias, filtro, busqueda)
  const ceremoniaEtapas = datos.ceremonias.find((c) => c.id === etapasId)
  const navegar = (destino) => { setEtapasId(null); onNavegar?.(destino) }

  async function guardar(valores) {
    if (valores.id) {
      await datos.editar(valores)
      setFormulario(null)
    } else {
      await datos.crear(valores)
      setFormulario(null)
      onNavegar?.('gestion-graduados')
    }
  }

  async function eliminar(c) {
    const ok = await confirmar({
      titulo: 'Eliminar ceremonia',
      descripcion: `Se borra «${c.nombre}» con todos sus graduados. No se puede deshacer.`,
      textoConfirmar: 'Eliminar',
      tipo: 'peligro',
    })
    if (ok) datos.eliminar(c)
  }

  async function terminar(c) {
    const ok = await confirmar({
      titulo: 'Terminar ceremonia',
      descripcion: `«${c.nombre}» pasa al archivo. Los datos y números se guardan, pero ya no se trabaja con ella.`,
      textoConfirmar: 'Sí, terminar',
      tipo: 'peligro',
    })
    if (ok) datos.terminar(c)
  }

  return (
    <div className="space-y-5 rounded-2xl border border-borde bg-superficie p-3.5 sm:p-6">
      <header className="flex flex-col justify-between gap-3 border-b border-borde pb-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md"><CalendarPlus size={24} /></div>
          <div>
            {!sinEncabezado && <h1 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Ceremonias</h1>}
            <p className="mt-0.5 text-sm text-apagado">Cada acto de colación, en qué etapa está y qué falta hacer.</p>
          </div>
        </div>
        <Boton id="btn-nueva-ceremonia" variante="primario" icono={Plus} onClick={() => setFormulario(CEREMONIA_VACIA)}>Nueva ceremonia</Boton>
      </header>

      <Aviso mensaje={datos.mensaje} alCerrar={datos.cerrarMensaje} />

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div role="group" aria-label="Mostrar" className="inline-flex flex-wrap gap-1 rounded-control border border-borde bg-entrada p-1">
          {FILTROS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}
              className={`h-8 rounded-[9px] px-3 text-sm font-bold transition cursor-pointer ${filtro === f.id ? 'bg-superficie text-texto shadow-tarjeta' : 'text-apagado hover:text-texto'}`}>
              {f.texto} <span className="tabular-nums opacity-70">({datos.ceremonias.filter(f.cumple).length})</span>
            </button>
          ))}
        </div>
        <Buscador valor={busqueda} alCambiar={setBusqueda} etiqueta="Buscar ceremonias" placeholder="Buscar por nombre o lugar…" className="sm:max-w-xs" />
      </div>

      {datos.cargando ? (
        <Cargando texto="Cargando ceremonias…" className="py-16" />
      ) : !visibles.length ? (
        <EstadoVacio icono={busqueda ? Search : CalendarPlus}
          titulo={busqueda ? 'Ninguna ceremonia coincide' : 'No hay ceremonias acá'}
          descripcion={busqueda ? 'Probá con otro nombre o lugar.' : 'Creá una nueva para empezar a cargar graduados.'}
          accion={busqueda ? <Boton onClick={() => setBusqueda('')}>Borrar búsqueda</Boton> : <Boton variante="primario" icono={Plus} onClick={() => setFormulario(CEREMONIA_VACIA)}>Nueva ceremonia</Boton>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibles.map((c) => (
            <TarjetaCeremonia key={c.id} ceremonia={c} ocupada={datos.ocupadoId === c.id}
              alNavegar={navegar}
              alEditar={() => setFormulario(paraFormulario(c))}
              alEliminar={() => eliminar(c)}
              alActivar={() => datos.activar(c)}
              alEtapas={() => setEtapasId(c.id)}
              alTerminar={() => terminar(c)} />
          ))}
        </div>
      )}

      {formulario && <ModalCeremonia key={formulario.id || 'nueva'} inicial={formulario} alCerrar={() => setFormulario(null)} alGuardar={guardar} />}
      {ceremoniaEtapas && (
        <ModalEtapas ceremonia={ceremoniaEtapas} avanzando={datos.ocupadoId === ceremoniaEtapas.id}
          alCerrar={() => setEtapasId(null)} alNavegar={navegar} alAvanzar={() => datos.avanzar(ceremoniaEtapas)} />
      )}
      {dialogoConfirmacion}
    </div>
  )
}
