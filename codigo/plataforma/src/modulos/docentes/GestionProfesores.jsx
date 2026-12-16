import { useMemo, useState } from 'react'
import { AlertCircle, BookOpen } from 'lucide-react'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { useConfirmacion } from '@/compartido/componentes/ModalConfirmacion'
import { useDocentes } from './ganchos/useDocentes'
import { carrerasConCantidad, descargarCsv, filtrarDocentes, tieneMaterias } from './datos/docentes'
import { EncabezadoDocentes } from './componentes/EncabezadoDocentes'
import { FiltrosDocentes } from './componentes/FiltrosDocentes'
import { TarjetaDocente } from './componentes/TarjetaDocente'
import { ModalDocente } from './componentes/ModalDocente'
import { ModalImportarProfesores } from './componentes/ModalImportarProfesores'

/** Pantalla «Docentes»: profesores y las materias que dictan. */
export function GestionProfesores() {
  const { confirmar, dialogoConfirmacion } = useConfirmacion()
  const datos = useDocentes()
  const { docentes } = datos
  const [filtros, setFiltros] = useState({ busqueda: '', carrera: 'TODAS', orden: 'nombre_asc' })
  const [editando, setEditando] = useState(null) // null cerrado, {} nuevo, docente para editar
  const [importando, setImportando] = useState(false)

  const lista = useMemo(() => filtrarDocentes(docentes, filtros), [docentes, filtros])
  const carreras = useMemo(() => carrerasConCantidad(datos.carreras, docentes), [datos.carreras, docentes])
  const sinMaterias = docentes.filter((d) => !tieneMaterias(d)).length
  const hayFiltros = filtros.busqueda || filtros.carrera !== 'TODAS'

  async function quitar(docente) {
    const ok = await confirmar({
      titulo: 'Quitar docente',
      descripcion: `${docente.nombre} deja de figurar en la lista y no se lo podrá elegir para entregar diplomas.`,
      textoConfirmar: 'Quitar',
      tipo: 'peligro',
    })
    if (ok) datos.quitar(docente)
  }

  return (
    <div className="space-y-5 rounded-2xl border border-borde bg-superficie p-3.5 sm:p-6">
      <EncabezadoDocentes hayDocentes={lista.length > 0} alDescargar={() => descargarCsv(lista)} alImportar={() => setImportando(true)} alAgregar={() => setEditando({})} />

      <Aviso mensaje={datos.mensaje} alCerrar={datos.cerrarMensaje} />

      {!datos.cargando && sinMaterias > 0 && filtros.carrera !== 'SIN_MATERIAS' && (
        <div className="flex flex-col justify-between gap-2 rounded-2xl bg-alerta-suave p-3.5 text-sm font-semibold text-alerta sm:flex-row sm:items-center">
          <span className="flex items-center gap-2"><AlertCircle size={16} className="shrink-0" />
            {sinMaterias === 1 ? '1 docente todavía no tiene materias asignadas.' : `${sinMaterias} docentes todavía no tienen materias asignadas.`}
          </span>
          <Boton tamano="chico" onClick={() => setFiltros({ ...filtros, carrera: 'SIN_MATERIAS' })}>Ver cuáles</Boton>
        </div>
      )}

      <FiltrosDocentes filtros={filtros} alCambiar={setFiltros} carreras={carreras} total={docentes.length} sinMaterias={sinMaterias} />

      {datos.cargando ? (
        <Cargando texto="Cargando docentes…" className="py-16" />
      ) : !lista.length ? (
        <EstadoVacio icono={BookOpen}
          titulo={hayFiltros ? 'Ningún docente coincide' : 'Todavía no hay docentes'}
          descripcion={hayFiltros ? 'Probá con otra búsqueda o carrera.' : 'Agregalos de a uno o importá una planilla de Excel.'}
          accion={hayFiltros && <Boton tamano="chico" onClick={() => setFiltros({ ...filtros, busqueda: '', carrera: 'TODAS' })}>Ver todos</Boton>} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {lista.map((d) => <TarjetaDocente key={d.id} docente={d} alEditar={() => setEditando(d)} alQuitar={() => quitar(d)} />)}
          </div>
          <p className="text-center text-xs text-apagado">{lista.length} de {docentes.length} docentes</p>
        </>
      )}

      {editando && (
        <ModalDocente docente={editando.id ? editando : null} carreras={datos.carreras} catalogo={datos.materias}
          alCerrar={() => setEditando(null)} alGuardar={(f) => datos.guardar(f, editando.id)} />
      )}
      {importando && (
        <ModalImportarProfesores profesoresExistentes={docentes} onCerrar={() => setImportando(false)}
          onCompletado={() => { setImportando(false); datos.recargar() }} />
      )}
      {dialogoConfirmacion}
    </div>
  )
}
