'use client'

import { useState } from 'react'
import { Smartphone, Users } from 'lucide-react'
import { Pestanas } from '@/compartido/diseno/componentes/Pestanas'
import { useAvisos } from './ganchos/useAvisos'
import { usePersonalPorteria } from './ganchos/usePersonalPorteria'
import { useDispositivosPorteria } from './ganchos/useDispositivosPorteria'
import { estaActivo } from './datos/personal'
import { Avisos } from './componentes/Avisos'
import { EncabezadoPorteria } from './componentes/EncabezadoPorteria'
import { BarraCeremonia } from './componentes/BarraCeremonia'
import { PestanaPersonal } from './componentes/PestanaPersonal'
import { PestanaDispositivos } from './componentes/PestanaDispositivos'
import { ModalNuevoPersonal } from './componentes/ModalNuevoPersonal'
import { ModalConectarCelular } from './componentes/ModalConectarCelular'
import { ModalCelular } from './componentes/ModalCelular'

/**
 * Portería: quién del equipo puede controlar el ingreso en cada ceremonia y
 * desde qué celular. Pensada para el uso diario del personal administrativo.
 */
export function GestionPorteria({ usuario }) {
  const avisos = useAvisos()
  const personal = usePersonalPorteria(avisos)
  const dispositivos = useDispositivosPorteria(avisos)

  const [pestana, setPestana] = useState('personal')
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [expandidoId, setExpandidoId] = useState(null)
  const [nuevoAbierto, setNuevoAbierto] = useState(false)
  const [personaCelular, setPersonaCelular] = useState(null)

  const porteria = personal.usuarios.filter((u) => u.rol === 'PORTERIA')
  const habilitados = porteria.filter((u) => estaActivo(u) && personal.autorizados[String(u.id)]).length
  const sinPermiso = porteria.filter((u) => !personal.autorizados[String(u.id)]).length
  const ceremonia = personal.ceremonias.find((c) => String(c.id) === String(personal.ceremoniaId))

  function cambiarPestana(id) {
    setPestana(id)
    setBusqueda('')
  }

  return (
    <div className="space-y-5 rounded-2xl border border-borde bg-superficie p-3.5 sm:p-6">
      <EncabezadoPorteria alNuevo={() => setNuevoAbierto(true)} />
      <Avisos avisos={avisos} />

      <Pestanas
        activa={pestana}
        alCambiar={cambiarPestana}
        pestanas={[
          { id: 'personal', texto: 'Equipo', icono: Users, contador: personal.usuarios.length },
          { id: 'dispositivos', texto: 'Celulares', icono: Smartphone, contador: dispositivos.dispositivos.length },
        ]}
      />

      {pestana === 'personal' ? (
        <>
          <BarraCeremonia personal={personal} habilitados={habilitados} totalPorteria={porteria.length} />
          <PestanaPersonal
            personal={personal}
            usuario={usuario}
            sinPermiso={sinPermiso}
            busqueda={busqueda}
            alBuscar={setBusqueda}
            filtro={filtro}
            alFiltrar={setFiltro}
            expandidoId={expandidoId}
            alExpandir={setExpandidoId}
            alConectar={setPersonaCelular}
            alNuevo={() => setNuevoAbierto(true)}
          />
        </>
      ) : (
        <PestanaDispositivos dispositivos={dispositivos} busqueda={busqueda} alBuscar={setBusqueda} />
      )}

      <ModalCelular
        dispositivo={dispositivos.seleccionado}
        alCerrar={() => dispositivos.setSeleccionado(null)}
        alDesconectar={dispositivos.cerrarSesionRemota}
        desconectando={dispositivos.desvinculandoId === dispositivos.seleccionado?.dispositivoId}
      />
      <ModalNuevoPersonal abierto={nuevoAbierto} alCerrar={() => setNuevoAbierto(false)} alCrear={personal.crear} nombreCeremonia={ceremonia?.nombre} />
      {personaCelular && <ModalConectarCelular key={personaCelular.id} persona={personaCelular} alCerrar={() => setPersonaCelular(null)} alFallar={avisos.mostrarError} />}
    </div>
  )
}
