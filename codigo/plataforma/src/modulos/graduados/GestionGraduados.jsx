import { useState } from 'react'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import { origenPortalGraduados } from '@/servidor/origen/origen-graduados'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { ModalCredencial } from '@/compartido/componentes/ModalCredencial'
import { FormularioGraduado } from '@/compartido/componentes/FormularioGraduado'
import { ModalImportar } from '@/compartido/componentes/ModalImportar'
import { ModalAsignarAsientos } from '@/compartido/componentes/ModalAsignarAsientos'
import { useConfirmacion } from '@/compartido/componentes/ModalConfirmacion'

import { ModalEnlaceRegistro } from './ModalEnlaceRegistro'
import { descargarPlantillaExcel } from './datos/plantilla'
import { useGraduados } from './ganchos/useGraduados'
import { useFiltrosPadron } from './ganchos/useFiltrosPadron'
import { useModoVista } from './ganchos/useModoVista'
import { BarraHerramientasPadron } from './componentes/BarraHerramientasPadron'
import { PestanasPadron } from './componentes/PestanasPadron'
import { AvisoConvocatoria } from './componentes/AvisoConvocatoria'
import { FiltrosPadron } from './componentes/FiltrosPadron'
import { HistorialInstitucional } from './componentes/HistorialInstitucional'
import { PadronVacio, SinCoincidencias } from './componentes/PadronVacio'
import { TarjetasGraduados } from './componentes/TarjetasGraduados'
import { TablaGraduados } from './componentes/TablaGraduados'
import { PadronGeneral } from './componentes/PadronGeneral'
import { ModalEditarGraduado } from './componentes/ModalEditarGraduado'

/**
 * Pantalla «Padrón de Graduados». Sólo arma la pantalla: los datos vienen de
 * useGraduados, la búsqueda y los filtros de useFiltrosPadron, y cada parte
 * visual vive en ./componentes.
 */
export function GestionGraduados({ ceremoniaActiva, sinEncabezado, onNavegar, formato = 'dashboard' }) {
  const { confirmar, dialogoConfirmacion } = useConfirmacion()
  const datos = useGraduados(ceremoniaActiva, confirmar)
  const filtros = useFiltrosPadron(datos.graduados, datos.padronGeneral)
  const [modoVista, cambiarModoVista] = useModoVista()

  const [pestana, setPestana] = useState('ceremonia')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [mostrarImportar, setMostrarImportar] = useState(false)
  const [enlace, setEnlace] = useState(null)
  const [graduadoCredencial, setGraduadoCredencial] = useState(null)
  const [graduadoAsignar, setGraduadoAsignar] = useState(null)
  const [graduadoEditar, setGraduadoEditar] = useState(null)
  const [mensajeExito, setMensajeExito] = useState('')

  const { graduados, invitados, ceremoniaMostrada } = datos
  const esEscritorio = formato === 'escritorio'
  const hayBusqueda = filtros.busqueda.trim().length > 0

  function avisar(texto, milisegundos) {
    setMensajeExito(texto)
    setTimeout(() => setMensajeExito(''), milisegundos)
  }

  async function guardarEdicion(cambios) {
    const actualizado = await datos.actualizar(graduadoEditar.id, cambios)
    setGraduadoEditar(null)
    avisar(`Datos de ${actualizado.nombre} actualizados correctamente.`, 4000)
  }

  const acciones = {
    editar: setGraduadoEditar,
    asignar: setGraduadoAsignar,
    verificar: datos.corroborar,
    credencial: setGraduadoCredencial,
    eliminar: datos.eliminar,
    enlace: (graduado) => setEnlace({ egresado: graduado, link: `${origenPortalGraduados()}/?token=${graduado.token}` }),
  }

  function contenidoCeremonia() {
    if (datos.cargando) return <Cargando texto="Cargando padrón..." className="py-16" />
    if (filtros.graduadosFiltrados.length === 0) {
      return graduados.length === 0 && !hayBusqueda
        ? <PadronVacio alImportar={() => setMostrarImportar(true)} alDescargarPlantilla={descargarPlantillaExcel} alCargarManual={() => setMostrarFormulario(true)} />
        : <SinCoincidencias />
    }
    const props = { graduados: filtros.graduadosFiltrados, invitadosDe: datos.invitadosDe, acciones, verificando: datos.corroborandoId }
    return modoVista === 'tarjetas'
      ? <TarjetasGraduados {...props} columnasAnchas={!esEscritorio} />
      : <TablaGraduados {...props} />
  }

  return (
    <div className={`space-y-4 rounded-2xl border border-borde bg-superficie p-3.5 font-sans text-texto shadow-xs sm:p-6 ${esEscritorio ? 'sigic-formato-escritorio text-sm' : ''}`}>
      <BarraHerramientasPadron
        sinEncabezado={sinEncabezado}
        ceremonia={ceremoniaMostrada}
        totalGraduados={graduados.length}
        totalInvitados={invitados.length}
        modoVista={modoVista}
        alCambiarVista={cambiarModoVista}
        formularioAbierto={mostrarFormulario}
        alImportar={() => setMostrarImportar(true)}
        alAlternarFormulario={() => setMostrarFormulario(!mostrarFormulario)}
        alDescargarPlantilla={descargarPlantillaExcel}
        alVaciar={datos.vaciar}
      />

      <PestanasPadron
        activa={pestana}
        alCambiar={setPestana}
        totalCeremonia={graduados.length}
        totalGeneral={datos.padronGeneral.length}
        nombreCeremonia={ceremoniaMostrada?.nombre}
      />

      {graduados.length > 0 && onNavegar && (
        <AvisoConvocatoria totalGraduados={graduados.length} alContinuar={() => onNavegar('convocatoria')} />
      )}

      {(graduados.length > 0 || hayBusqueda) && (
        <FiltrosPadron
          busqueda={filtros.busqueda}
          alBuscar={filtros.setBusqueda}
          filtroEstado={filtros.filtroEstado}
          alFiltrar={filtros.setFiltroEstado}
          contadores={filtros.contadores}
          verificados={filtros.verificados}
          sinCorreo={filtros.sinCorreo}
        />
      )}

      {filtros.busqueda.trim().length >= 2 && (
        <HistorialInstitucional personas={filtros.historialAgrupado} buscando={filtros.buscandoHistorial} />
      )}

      {mostrarFormulario && (
        <FormularioGraduado
          enModal
          onCreado={(nuevo) => {
            setMostrarFormulario(false)
            avisar(`${nuevo.nombre} fue registrado correctamente en la ceremonia activa.`, 6000)
            datos.cargarDatos()
          }}
          onCancelar={() => setMostrarFormulario(false)}
        />
      )}

      {mensajeExito && (
        <div role="status" aria-live="polite" className="flex items-center gap-2.5 rounded-2xl bg-exito-suave px-4 py-3 text-exito shadow-xs">
          <CheckCircle2 size={18} className="shrink-0" />
          <p className="text-xs font-bold">{mensajeExito}</p>
        </div>
      )}

      {datos.error && (
        <div role="alert" className="flex items-center gap-2.5 rounded-2xl bg-peligro-suave px-4 py-3 text-xs font-bold text-peligro">
          <AlertCircle size={18} className="shrink-0" />
          <span>{datos.error}</span>
        </div>
      )}

      {pestana === 'ceremonia' ? contenidoCeremonia() : (
        <PadronGeneral
          registros={filtros.padronGeneralFiltrado}
          total={datos.padronGeneral.length}
          totalCeremonia={graduados.length}
          graduadosCeremonia={graduados}
          ceremoniaId={ceremoniaMostrada?.id}
          cargando={datos.cargandoPadronGeneral}
          busqueda={filtros.busqueda}
          alBuscar={filtros.setBusqueda}
        />
      )}

      {!datos.cargando && (
        <p className="mt-4 text-center text-xs font-bold uppercase tracking-wider text-tenue">
          {pestana === 'ceremonia'
            ? `Mostrando ${filtros.graduadosFiltrados.length} de ${graduados.length} estudiantes en la ceremonia activa`
            : `Mostrando ${filtros.padronGeneralFiltrado.length} de ${datos.padronGeneral.length} estudiantes del historial general`}
        </p>
      )}

      {graduadoCredencial && <ModalCredencial egresado={graduadoCredencial} onCerrar={() => setGraduadoCredencial(null)} />}
      {enlace && <ModalEnlaceRegistro egresado={enlace.egresado} link={enlace.link} onCerrar={() => setEnlace(null)} />}
      {mostrarImportar && (
        <ModalImportar
          onCerrar={() => setMostrarImportar(false)}
          graduadosExistentes={graduados}
          onActualizarPadron={datos.recargarTrasImportar}
          onCompletado={() => {
            setMostrarImportar(false)
            datos.recargarTrasImportar()
          }}
        />
      )}
      {graduadoAsignar && (
        <ModalAsignarAsientos
          graduado={graduadoAsignar}
          invitados={datos.invitadosDe(graduadoAsignar.id)}
          ceremoniaId={graduadoAsignar.ceremonia_id}
          todosLosGraduados={graduados}
          todosLosInvitados={invitados}
          onCerrar={() => setGraduadoAsignar(null)}
          onAsignado={async () => {
            setGraduadoAsignar(null)
            await datos.cargarDatos()
          }}
        />
      )}
      {graduadoEditar && <ModalEditarGraduado graduado={graduadoEditar} alCerrar={() => setGraduadoEditar(null)} alGuardar={guardarEdicion} />}
      {dialogoConfirmacion}
    </div>
  )
}
