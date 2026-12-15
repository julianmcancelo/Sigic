import { Search, UserPlus } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { filtrarPersonal, opcionesFiltro } from '../datos/personal'
import { FilaPersonal } from './FilaPersonal'

/** Pestaña «Equipo»: búsqueda, filtro y lista de personas. */
export function PestanaPersonal({ personal, usuario, sinPermiso, busqueda, alBuscar, filtro, alFiltrar, expandidoId, alExpandir, alConectar, alNuevo }) {
  const visibles = filtrarPersonal(personal.usuarios, busqueda, filtro, personal.autorizados)
  const hayPersonal = personal.usuarios.length > 0

  return (
    <div className="overflow-hidden rounded-2xl border border-borde bg-superficie">
      <div className="flex flex-col gap-3 border-b border-borde p-4 lg:flex-row lg:items-center">
        <Buscador valor={busqueda} alCambiar={alBuscar} etiqueta="Buscar en el equipo" placeholder="Buscar por nombre o correo…" className="lg:max-w-sm" />
        <div role="group" aria-label="Mostrar" className="inline-flex flex-wrap gap-1 rounded-control border border-borde bg-entrada p-1">
          {opcionesFiltro(personal.usuarios, personal.autorizados, sinPermiso).map((o) => (
            <button key={o.valor} type="button" aria-pressed={filtro === o.valor} onClick={() => alFiltrar(o.valor)}
              className={`h-8 rounded-[9px] px-3 text-xs font-bold transition cursor-pointer ${filtro === o.valor ? 'bg-superficie text-texto shadow-tarjeta' : 'text-apagado hover:text-texto'}`}>
              {o.texto} <span className="tabular-nums opacity-70">({o.cantidad})</span>
            </button>
          ))}
        </div>
      </div>

      {personal.cargando ? (
        <Cargando texto="Cargando el equipo…" className="py-16" />
      ) : !visibles.length ? (
        <EstadoVacio
          icono={hayPersonal ? Search : UserPlus}
          titulo={hayPersonal ? 'Nadie coincide con la búsqueda' : 'Todavía no hay nadie en el equipo'}
          descripcion={hayPersonal ? 'Probá con otro nombre o mostrá a todos.' : 'Agregá a las personas que van a controlar el ingreso.'}
          accion={hayPersonal
            ? <Boton onClick={() => { alBuscar(''); alFiltrar('todos') }}>Mostrar a todos</Boton>
            : <Boton variante="primario" icono={UserPlus} onClick={alNuevo}>Agregar persona</Boton>}
          className="m-4"
        />
      ) : (
        <div className="divide-y divide-borde">
          <div className="hidden grid-cols-12 gap-3 bg-fondo px-5 py-2.5 text-[11px] font-bold uppercase tracking-wide text-apagado sm:grid">
            <span className="col-span-5">Persona</span>
            <span className="col-span-2">Tarea</span>
            <span className="col-span-3">En esta ceremonia</span>
            <span className="col-span-2" />
          </div>
          {visibles.map((u) => {
            const expandido = String(expandidoId) === String(u.id)
            return (
              <FilaPersonal key={u.id} persona={u} esUsuarioActual={String(u.id) === String(usuario?.id)} expandido={expandido}
                alExpandir={() => alExpandir(expandido ? null : u.id)} alConectar={alConectar} personal={personal} />
            )
          })}
        </div>
      )}
    </div>
  )
}
