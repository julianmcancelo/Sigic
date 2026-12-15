'use client'

import { useState } from 'react'
import { CheckCircle2, AlertTriangle, X } from 'lucide-react'
import { useEntornoIngreso } from './ganchos/useEntornoIngreso'
import { useConexionIngreso } from './ganchos/useConexionIngreso'
import { useDispositivosMoviles } from './ganchos/useDispositivosMoviles'
import { useUrlServidor } from './ganchos/useUrlServidor'
import { useCopiar } from '@/compartido/ganchos/useCopiar'
import { EncabezadoAcreditacion } from './componentes/EncabezadoAcreditacion'
import { EstadoConexion } from './componentes/EstadoConexion'
import { PestanasModalidad } from './componentes/PestanasModalidad'
import { VistaLectorWeb } from './componentes/VistaLectorWeb'
import { VistaTerminales } from './componentes/VistaTerminales'
import { VistaMonitor } from './componentes/VistaMonitor'
import './control-ingreso.css'

/**
 * Pantalla «Control de Ingreso y Acreditación» para la PC del puesto: ofrece el
 * QR del lector web, la instalación y vinculación de la app de portería, y un
 * monitor de aforo. La acreditación en sí ocurre en /acreditacion (el celular).
 */
export function ControlIngreso({ onVolver, onCerrarSesion }) {
  const [modalidad, setModalidad] = useState('respaldo_web') // respaldo_web | flutter | monitor
  const [sonidoHabilitado, setSonidoHabilitado] = useState(true)
  const [aviso, setAviso] = useState(null)
  const [copiado, copiar] = useCopiar()

  const avisar = (tipo, texto) => setAviso({ tipo, texto })
  const entorno = useEntornoIngreso()
  const conexion = useConexionIngreso({ avisar, alSincronizar: entorno.cargarEntorno, sonidoHabilitado })
  const terminales = useDispositivosMoviles(avisar)
  const servidor = useUrlServidor()

  return (
    <div className="sigic-control-acreditacion-view space-y-3 rounded-2xl border border-borde bg-fondo p-3 font-sans text-texto shadow-xs sm:p-6">
      <EncabezadoAcreditacion
        entorno={entorno}
        sonidoHabilitado={sonidoHabilitado}
        alAlternarSonido={() => setSonidoHabilitado(!sonidoHabilitado)}
        onVolver={onVolver}
        onCerrarSesion={onCerrarSesion}
      />
      <EstadoConexion conexion={conexion} />
      {aviso && <Aviso aviso={aviso} alCerrar={() => setAviso(null)} />}
      <PestanasModalidad activa={modalidad} alCambiar={setModalidad} hayTerminales={terminales.dispositivos.length > 0} stats={entorno.stats} />

      {modalidad === 'respaldo_web' && (
        <VistaLectorWeb servidor={servidor} stats={entorno.stats} copiado={copiado} alCopiar={copiar} alVerMonitor={() => setModalidad('monitor')} />
      )}
      {modalidad === 'flutter' && (
        <VistaTerminales servidor={servidor} terminales={terminales} stats={entorno.stats} copiado={copiado} alCopiar={copiar} alAbrirLectorWeb={() => setModalidad('respaldo_web')} />
      )}
      {modalidad === 'monitor' && (
        <VistaMonitor stats={entorno.stats} totalTerminales={terminales.dispositivos.length} enLinea={conexion.enLinea} pendientes={conexion.pendientes} />
      )}
    </div>
  )
}

function Aviso({ aviso, alCerrar }) {
  const exito = aviso.tipo === 'exito'
  const Icono = exito ? CheckCircle2 : AlertTriangle
  return (
    <div role="status" aria-live="polite" className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-bold ${exito ? 'bg-exito-suave text-exito' : 'bg-alerta-suave text-alerta'}`}>
      <Icono size={16} className="shrink-0" />
      <span className="flex-1">{aviso.texto}</span>
      <button type="button" onClick={alCerrar} aria-label="Cerrar aviso" className="rounded p-1 hover:bg-black/5 cursor-pointer"><X size={14} /></button>
    </div>
  )
}
