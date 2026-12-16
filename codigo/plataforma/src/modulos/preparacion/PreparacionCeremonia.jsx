import { useMemo, useState } from 'react'
import { Armchair, Spline, Users } from 'lucide-react'
import { Pestanas } from '@/compartido/diseno/componentes/Pestanas'
import { ModalAsignarAsientos } from '@/compartido/componentes/ModalAsignarAsientos'
import { ModalImportar } from '@/compartido/componentes/ModalImportar'
import { ModalGestionPresencialGraduado } from '@/compartido/componentes/ModalGestionPresencialGraduado'
import { usePreparacion } from './ganchos/usePreparacion'
import { acompanantesDe, fichaAsiento, filtrarPadron, planoVisual, resumen } from './datos/padron'
import { EncabezadoPreparacion } from './componentes/EncabezadoPreparacion'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { IndicadoresButacas } from './componentes/IndicadoresButacas'
import { ControlesMapa } from './componentes/ControlesMapa'
import { PestanaMapa } from './componentes/PestanaMapa'
import { PestanaPadron } from './componentes/PestanaPadron'
import { PestanaForma } from './componentes/forma/PestanaForma'
import { ModalAsignacionAutomatica } from './componentes/ModalAsignacionAutomatica'
import { ModalNuevoGraduado } from './componentes/ModalNuevoGraduado'

const FILTROS_INICIALES = { asistencia: 'TODOS', asignacion: 'TODOS', juramento: 'TODOS', busqueda: '' }

/** Pantalla «Preparación»: plano del anfiteatro, padrón con butacas y forma de la sala. */
export function PreparacionCeremonia({ onNavegar, ceremoniaActiva }) {
  const [pestana, setPestana] = useState('mapa')
  const [filtros, setFiltros] = useState(FILTROS_INICIALES)
  const [ficha, setFicha] = useState(null)
  // Modales: graduado a ubicar, graduado cuyos familiares se gestionan, alta (con butaca destino o null).
  const [graduadoParaAsignar, setGraduadoParaAsignar] = useState(null)
  const [graduadoFamiliares, setGraduadoFamiliares] = useState(null)
  const [nuevo, setNuevo] = useState(null)
  const [importando, setImportando] = useState(false)
  const [autoAsignar, setAutoAsignar] = useState(false)
  // Plano: planta, tamaño, edición de sectores y capas.
  const [nivel, setNivel] = useState('baja')
  const [zoom, setZoom] = useState(0.9)
  // Hasta que se toque el tamaño, el plano se achica solo para entrar entero.
  const [zoomManual, setZoomManual] = useState(false)
  const [pincel, setPincel] = useState('egresado')
  const [editando, setEditando] = useState(false)
  const [panelVisible, setPanelVisible] = useState(true)
  const [verJuramento, setVerJuramento] = useState(false)

  const datos = usePreparacion(ceremoniaActiva, () => {
    setGraduadoParaAsignar(null)
    setAutoAsignar(false)
    setFicha(null)
  })
  const { ceremonia, graduados, invitados, estructura, mapaRoles } = datos

  const totales = useMemo(() => resumen(graduados, invitados, estructura), [graduados, invitados, estructura])
  const plano = useMemo(() => ({ estructura, ...planoVisual(graduados, invitados, mapaRoles, verJuramento) }), [graduados, invitados, mapaRoles, estructura, verJuramento])
  const padron = useMemo(() => filtrarPadron(graduados, filtros), [graduados, filtros])

  function tocarAsiento(asientoId) {
    const datosFicha = fichaAsiento(asientoId, graduados, invitados, mapaRoles)
    setFicha(datosFicha)
    if (datosFicha.tipo === 'Vacio' && editando) datos.pintarAsiento(asientoId, pincel)
  }

  function alternarEdicion() {
    if (!editando) setPanelVisible(true)
    setEditando(!editando)
  }

  const cambiarZoom = (cambio) => { setZoomManual(true); setZoom(cambio) }
  const mapa = { nivel, setNivel, zoom, setZoom: cambiarZoom, zoomManual, pincel, setPincel, editando, setEditando, panelVisible, verJuramento }

  return (
    <div className="space-y-4 rounded-2xl border border-borde bg-superficie p-3.5 sm:p-6">
      <EncabezadoPreparacion
        ceremonia={ceremonia}
        hayGraduados={graduados.length > 0}
        autoAsignando={datos.autoAsignando}
        guardando={datos.guardando}
        alNuevo={() => setNuevo({ asientoId: null })}
        alImportar={() => setImportando(true)}
        alAutoAsignar={() => setAutoAsignar(true)}
        alGuardar={datos.guardarPlano}
        alFinalizar={() => onNavegar('despacho-credenciales')}
      />

      <Aviso mensaje={datos.mensaje} alCerrar={datos.cerrarMensaje} />
      <IndicadoresButacas totales={totales} />

      <div className="flex flex-col justify-between gap-2 border-b border-borde pb-2 lg:flex-row lg:items-center">
        <Pestanas activa={pestana} alCambiar={setPestana} pestanas={[
          { id: 'mapa', texto: 'Plano de la sala', icono: Armchair },
          { id: 'graduados', texto: 'Padrón y butacas', icono: Users, contador: graduados.length },
          { id: 'estructura', texto: 'Forma de la sala', icono: Spline },
        ]} />
        {pestana === 'mapa' && (
          <ControlesMapa
            editando={editando}
            alAlternarEdicion={alternarEdicion}
            panelVisible={panelVisible}
            alAlternarPanel={() => setPanelVisible(!panelVisible)}
            verJuramento={verJuramento}
            alAlternarJuramento={() => setVerJuramento(!verJuramento)}
            totalJuramentos={totales.porDios + totales.porPatria}
            nivel={nivel}
            alCambiarNivel={setNivel}
          />
        )}
      </div>

      {pestana === 'mapa' && (
        <PestanaMapa
          ceremoniaId={ceremonia?.id}
          plano={plano}
          mapa={mapa}
          totales={totales}
          ficha={ficha}
          alTocarAsiento={tocarAsiento}
          alReasignar={() => {
            const graduado = graduados.find((g) => g.id === ficha.objeto?.id || g.asiento_id === ficha.asientoId)
            if (graduado) setGraduadoParaAsignar(graduado)
          }}
          alCargarAqui={() => setNuevo({ asientoId: ficha.asientoId })}
          alCerrarFicha={() => setFicha(null)}
        />
      )}

      {pestana === 'graduados' && (
        <PestanaPadron
          graduados={padron}
          invitados={invitados}
          totales={totales}
          filtros={filtros}
          alFiltrar={setFiltros}
          alAutoAsignar={() => setAutoAsignar(true)}
          alFamiliares={setGraduadoFamiliares}
          alSubsanar={datos.subsanarRechazo}
          alAsignar={setGraduadoParaAsignar}
        />
      )}

      {pestana === 'estructura' && (
        <PestanaForma
          estructura={estructura}
          mapaRoles={mapaRoles}
          capacidad={totales.capacidad}
          guardando={datos.guardando}
          alAplicarPlantilla={datos.aplicarPlantilla}
          alCambiarPlanta={datos.cambiarPlanta}
          alGuardar={datos.guardarPlano}
        />
      )}

      {graduadoParaAsignar && (
        <ModalAsignarAsientos
          graduado={graduadoParaAsignar}
          invitados={acompanantesDe(invitados, graduadoParaAsignar.id)}
          ceremoniaId={ceremonia?.id}
          todosLosGraduados={graduados}
          todosLosInvitados={invitados}
          modo="confirmacion"
          onCerrar={() => setGraduadoParaAsignar(null)}
          onAsignado={async (resultado) => {
            setGraduadoParaAsignar(null)
            await datos.butacasAsignadas(resultado)
          }}
        />
      )}

      <ModalAsignacionAutomatica
        abierto={autoAsignar}
        onCerrar={() => setAutoAsignar(false)}
        onConfirmar={async (opciones) => { if (await datos.autoAsignar(opciones)) setAutoAsignar(false) }}
        cargando={datos.autoAsignando}
        totalGraduados={graduados.length}
        graduadosAceptados={totales.aceptados}
        totalInvitados={invitados.length}
      />

      {nuevo && (
        <ModalNuevoGraduado
          asientoId={nuevo.asientoId}
          alCerrar={() => setNuevo(null)}
          alCreado={async (graduado) => {
            setNuevo(null)
            await datos.graduadoCreado(graduado, nuevo.asientoId)
          }}
        />
      )}

      {importando && (
        <ModalImportar
          graduadosExistentes={graduados}
          onCerrar={() => setImportando(false)}
          onCompletado={async () => {
            setImportando(false)
            await datos.recargar()
            datos.avisar('exito', 'Padrón importado correctamente desde Excel.')
          }}
          onActualizarPadron={datos.recargar}
        />
      )}

      {graduadoFamiliares && (
        <ModalGestionPresencialGraduado
          egresado={graduadoFamiliares}
          onCerrar={() => setGraduadoFamiliares(null)}
          onActualizado={datos.recargar}
        />
      )}
    </div>
  )
}
