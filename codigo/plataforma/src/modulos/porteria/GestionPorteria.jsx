'use client'

import { useState } from 'react'
import { Smartphone, Users } from 'lucide-react'
import { Pestanas } from '@/compartido/diseno/componentes/Pestanas'
import { useAvisos } from './ganchos/useAvisos'
import { usePreferencia } from './ganchos/usePreferencia'
import { usePersonalPorteria } from './ganchos/usePersonalPorteria'
import { useDispositivosPorteria } from './ganchos/useDispositivosPorteria'
import { estaActivo } from './datos/personal'
import { Avisos } from './componentes/Avisos'
import { EncabezadoPorteria } from './componentes/EncabezadoPorteria'
import { MetricasPorteria } from './componentes/MetricasPorteria'
import { PestanaPersonal } from './componentes/PestanaPersonal'
import { PestanaDispositivos } from './componentes/PestanaDispositivos'
import { ModalNuevoPersonal } from './componentes/ModalNuevoPersonal'
import { ModalPaseQr } from './componentes/ModalPaseQr'
import { ModalDiagnosticoDispositivo } from './componentes/ModalDiagnosticoDispositivo'

const FILTROS_CON_TARJETA = ['todos', 'activos', 'sin-acceso']

/**
 * Seguridad y Portería: personal del equipo, sus permisos por ceremonia y los
 * celulares con la app de portería. Esta pantalla sólo compone las piezas.
 */
export function GestionPorteria({ usuario, onVolver }) {
  const avisos = useAvisos()
  const personal = usePersonalPorteria(avisos)
  const dispositivos = useDispositivosPorteria(avisos)
  const [mostrarMetricas, alternarMetricas] = usePreferencia('sigic_porteria_stats', true)
  const [comprimido, alternarComprimido] = usePreferencia('sigic_porteria_comprimido', false)

  const [pestana, setPestana] = useState('personal')
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [expandidoId, setExpandidoId] = useState(null)
  const [nuevoAbierto, setNuevoAbierto] = useState(false)
  const [personaPase, setPersonaPase] = useState(null)

  const sinPermiso = personal.usuarios.filter((u) => u.rol === 'PORTERIA' && !personal.autorizados[String(u.id)]).length
  const totales = {
    personal: personal.usuarios.length,
    activos: personal.usuarios.filter(estaActivo).length,
    sinPermiso,
    dispositivosEnLinea: dispositivos.enLinea,
    dispositivos: dispositivos.dispositivos.length,
  }

  function cambiarPestana(id) {
    setPestana(id)
    setBusqueda('')
  }

  function elegirMetrica(clave) {
    if (clave === 'dispositivos') return cambiarPestana('dispositivos')
    cambiarPestana('personal')
    setFiltro(clave)
  }

  function actualizar() {
    personal.refrescar()
    dispositivos.cargar(true)
  }

  const metricaActiva = pestana === 'dispositivos' ? 'dispositivos' : FILTROS_CON_TARJETA.includes(filtro) ? filtro : null

  return (
    <div className="space-y-6 rounded-2xl border border-borde bg-superficie p-3.5 sm:p-6">
      <EncabezadoPorteria
        onVolver={onVolver}
        mostrarMetricas={mostrarMetricas}
        alAlternarMetricas={alternarMetricas}
        cargando={personal.cargando}
        alActualizar={actualizar}
        alNuevo={() => setNuevoAbierto(true)}
      />

      <MetricasPorteria visible={mostrarMetricas} activa={metricaActiva} totales={totales} alElegir={elegirMetrica} />

      <Avisos avisos={avisos} />

      <Pestanas
        activa={pestana}
        alCambiar={cambiarPestana}
        pestanas={[
          { id: 'personal', texto: 'Personal y Permisos', icono: Users, contador: totales.personal },
          { id: 'dispositivos', texto: 'Dispositivos Móviles', icono: Smartphone, contador: totales.dispositivos },
        ]}
      />

      {pestana === 'personal' ? (
        <PestanaPersonal
          personal={personal}
          usuario={usuario}
          busqueda={busqueda}
          alBuscar={setBusqueda}
          filtro={filtro}
          alFiltrar={setFiltro}
          sinPermiso={sinPermiso}
          comprimido={comprimido}
          alAlternarComprimido={alternarComprimido}
          expandidoId={expandidoId}
          alExpandir={setExpandidoId}
          alPaseQr={setPersonaPase}
          alNuevo={() => setNuevoAbierto(true)}
        />
      ) : (
        <PestanaDispositivos dispositivos={dispositivos} busqueda={busqueda} alBuscar={setBusqueda} />
      )}

      <ModalDiagnosticoDispositivo
        dispositivo={dispositivos.seleccionado}
        alCerrar={() => dispositivos.setSeleccionado(null)}
        alCerrarSesion={dispositivos.cerrarSesionRemota}
        cerrandoSesion={dispositivos.desvinculandoId === dispositivos.seleccionado?.dispositivoId}
      />
      <ModalNuevoPersonal abierto={nuevoAbierto} alCerrar={() => setNuevoAbierto(false)} alCrear={personal.crear} />
      {personaPase && <ModalPaseQr key={personaPase.id} persona={personaPase} alCerrar={() => setPersonaPase(null)} alFallar={avisos.mostrarError} />}
    </div>
  )
}
