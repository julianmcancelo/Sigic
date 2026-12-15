import { Maximize2, Minimize2, RefreshCw, Search } from 'lucide-react'
import { filtrarPersonal, opcionesFiltro } from '../datos/personal'
import { BarraCeremonia } from './BarraCeremonia'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { FilaPersonal } from './FilaPersonal'

/** Pestaña «Personal y Permisos»: ceremonia en foco, búsqueda, filtro y lista del equipo. */
export function PestanaPersonal({
  personal, usuario, busqueda, alBuscar, filtro, alFiltrar, sinPermiso,
  comprimido, alAlternarComprimido, expandidoId, alExpandir, alPaseQr, alNuevo,
}) {
  const visibles = filtrarPersonal(personal.usuarios, busqueda, filtro, personal.autorizados)
  const hayPersonal = personal.usuarios.length > 0

  return (
    <div className="overflow-hidden rounded-3xl border border-borde bg-superficie">
      <BarraCeremonia personal={personal} />

      <div className="flex flex-col items-center justify-between gap-3 border-b border-borde p-4 sm:flex-row sm:p-5">
        <Buscador valor={busqueda} alCambiar={alBuscar} etiqueta="Buscar personal" placeholder="Buscar por nombre, correo electrónico o rol…" className="sm:max-w-md" />
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button type="button" onClick={alAlternarComprimido} aria-pressed={comprimido} title={comprimido ? 'Cambiar a filas amplias' : 'Cambiar a filas comprimidas'}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 cursor-pointer ${
              comprimido ? 'border-acento bg-suave text-acento' : 'border-borde bg-superficie text-texto-secundario hover:bg-entrada'
            }`}>
            {comprimido ? <Minimize2 size={13} /> : <Maximize2 size={13} className="text-apagado" />}
            <span className="hidden sm:inline">{comprimido ? 'Comprimido' : 'Normal'}</span>
          </button>
          <select aria-label="Filtrar personal" value={filtro} onChange={(e) => alFiltrar(e.target.value)}
            className="w-full rounded-xl border border-borde bg-entrada px-3 py-2 text-xs font-bold text-texto outline-none focus:border-acento cursor-pointer sm:w-auto">
            {opcionesFiltro(personal.usuarios, sinPermiso).map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
          </select>
        </div>
      </div>

      {personal.cargando ? (
        <div className="flex flex-col items-center justify-center py-20">
          <RefreshCw className="mb-3 animate-spin text-acento" size={32} />
          <p className="text-xs font-bold text-texto-secundario">Cargando plantel de seguridad...</p>
        </div>
      ) : !visibles.length ? (
        <div className="mx-auto max-w-sm px-4 py-16 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-borde bg-entrada text-tenue"><Search size={24} /></div>
          <h3 className="text-sm font-black text-texto">{hayPersonal ? 'Sin coincidencias para los filtros aplicados' : 'No hay personal registrado aún'}</h3>
          <p className="mb-4 mt-1 text-xs text-apagado">
            {hayPersonal ? 'Probá con otro término de búsqueda o restablecé los filtros.' : 'Comenzá agregando operadores para acreditar el ingreso a las ceremonias.'}
          </p>
          <button type="button" onClick={() => (hayPersonal ? (alBuscar(''), alFiltrar('todos')) : alNuevo())}
            className="rounded-xl bg-primario px-4 py-2 text-xs font-bold text-sobre-primario transition hover:brightness-110 cursor-pointer">
            {hayPersonal ? 'Limpiar Filtros' : 'Registrar Primer Operador'}
          </button>
        </div>
      ) : (
        <div className="divide-y divide-borde">
          <div className="hidden grid-cols-12 gap-4 bg-fondo px-6 py-3 text-[10px] font-black uppercase tracking-wider text-apagado sm:grid">
            <span className="col-span-5">Personal / Cuenta</span>
            <span className="col-span-2">Rol</span>
            <span className="col-span-3">Acceso en Ceremonia</span>
            <span className="col-span-2 text-right">Opciones</span>
          </div>
          {visibles.map((u) => {
            const expandido = String(expandidoId) === String(u.id)
            return (
              <FilaPersonal
                key={u.id}
                persona={u}
                esUsuarioActual={String(u.id) === String(usuario?.id)}
                comprimido={comprimido}
                expandido={expandido}
                alExpandir={() => alExpandir(expandido ? null : u.id)}
                alPaseQr={alPaseQr}
                personal={personal}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
