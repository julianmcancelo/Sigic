import { Activity, CheckCircle2, Database, KeyRound, Lock, RefreshCw, Shield, Smartphone, SmartphoneNfc } from 'lucide-react'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Pestanas } from '@/compartido/diseno/componentes/Pestanas'
import { PanelAuditoriaMovimientos } from './PanelAuditoriaMovimientos'
import { useCentroControl } from './ganchos/useCentroControl'
import { PestanaAcceso } from './componentes/PestanaAcceso'
import { PestanaGafetes } from './componentes/PestanaGafetes'
import { PestanaLicencia } from './componentes/PestanaLicencia'
import { PestanaBaseDatos } from './componentes/PestanaBaseDatos'
import { ModalReinicio } from './componentes/ModalReinicio'

const PESTANAS = [
  { id: 'auditoria', texto: 'Movimientos', icono: Activity },
  { id: 'acceso', texto: 'PIN y bloqueo', icono: Smartphone },
  { id: 'gafetes-nfc', texto: 'Llaves NFC', icono: SmartphoneNfc },
  { id: 'certificado', texto: 'Licencia', icono: KeyRound },
  { id: 'infraestructura', texto: 'Base de datos', icono: Database },
]

/** Pantalla «Centro de control»: herramientas del equipo técnico. */
export function CentroControl() {
  const c = useCentroControl()
  const licenciaActiva = c.estadoLicencia?.valida && !c.estadoLicencia?.bloqueado
  const mensaje = c.mensajeSeguridad && { tipo: c.mensajeSeguridad.tipo === 'ok' ? 'exito' : 'error', texto: c.mensajeSeguridad.texto }

  return (
    <div className="space-y-5 rounded-2xl border border-borde bg-superficie p-3.5 sm:p-6">
      <header className="flex flex-col justify-between gap-4 border-b border-borde pb-5 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md"><Shield size={22} /></div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Centro de control</h1>
            <p className="mt-0.5 text-sm text-apagado">Herramientas del equipo técnico: seguridad, licencia y base de datos.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {licenciaActiva ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-exito-suave px-3 py-1.5 text-xs font-bold text-exito"><CheckCircle2 size={14} /> Licencia activa ({c.estadoLicencia?.diasRestantes ?? 180} días)</span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-peligro-suave px-3 py-1.5 text-xs font-bold text-peligro"><Lock size={14} /> Bloqueado</span>
          )}
          <Boton icono={RefreshCw} cargando={c.ejecutandoAccion === 'probar'} disabled={c.ejecutandoAccion !== null} onClick={c.handleProbarConexion}>Verificar</Boton>
        </div>
      </header>

      <Pestanas pestanas={PESTANAS} activa={c.pestanaActiva} alCambiar={c.setPestanaActiva} />
      <Aviso mensaje={mensaje} alCerrar={() => c.setMensajeSeguridad(null)} />

      <div role="tabpanel">
        {c.pestanaActiva === 'auditoria' && <PanelAuditoriaMovimientos acento={c.acento} />}
        {c.pestanaActiva === 'acceso' && <PestanaAcceso c={c} />}
        {c.pestanaActiva === 'gafetes-nfc' && <PestanaGafetes c={c} />}
        {c.pestanaActiva === 'certificado' && <PestanaLicencia c={c} />}
        {c.pestanaActiva === 'infraestructura' && <PestanaBaseDatos c={c} />}
      </div>

      {c.confirmandoReinicio && <ModalReinicio alCerrar={() => c.setConfirmandoReinicio(false)} alConfirmar={c.reiniciarSistemaConfirmado} />}
    </div>
  )
}
