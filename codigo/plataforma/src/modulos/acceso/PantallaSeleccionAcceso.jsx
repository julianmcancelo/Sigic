import { useState } from 'react'
import '@/modulos/acceso/seleccion-acceso.css'
import { useSeguirMouse } from '@/modulos/acceso/ganchos/useSeguirMouse'
import { useRevelarAcceso } from '@/modulos/acceso/ganchos/useRevelarAcceso'
import { AvisoMantenimiento } from '@/modulos/acceso/componentes/seleccion/AvisoMantenimiento'
import { PortadaProximamente } from '@/modulos/acceso/componentes/seleccion/PortadaProximamente'
import { MenuAcceso } from '@/modulos/acceso/componentes/seleccion/MenuAcceso'
import { ModalProyecto } from '@/modulos/acceso/componentes/seleccion/ModalProyecto'

function FondoDecorativo({ posicion }) {
  const orbe = 'pointer-events-none absolute rounded-full transition-transform duration-700 ease-out will-change-transform'
  return (
    <>
      <div style={{ transform: `translate3d(${posicion.x * 24}px, ${posicion.y * 24}px, 0)` }} className={`${orbe} left-1/4 top-1/4 h-[420px] w-[420px] bg-acento/20 blur-[130px] animate-orbe-1`} />
      <div style={{ transform: `translate3d(${posicion.x * -28}px, ${posicion.y * -28}px, 0)` }} className={`${orbe} bottom-1/4 right-1/4 h-[450px] w-[450px] bg-primario/15 blur-[140px] animate-orbe-2`} />
      <div style={{ transform: `translate3d(calc(-50% + ${posicion.x * 16}px), ${posicion.y * 16}px, 0)` }} className={`${orbe} left-1/2 top-2/3 h-[300px] w-[300px] bg-acento/20 blur-[110px] animate-orbe-3`} />
    </>
  )
}

/** Primera pantalla pública: mantenimiento, portada «Próximamente» o menú para elegir cómo entrar. */
export function PantallaSeleccionAcceso({ onSeleccionarAdmin, onSeleccionarEgresado, onSeleccionarManual, enMantenimiento, accesoOculto }) {
  const { posicion, alMover } = useSeguirMouse()
  const { canvasRef, ...r } = useRevelarAcceso(accesoOculto)
  const [verProyecto, setVerProyecto] = useState(false)

  return (
    <main onMouseMove={alMover} className="relative flex min-h-screen select-none flex-col items-center justify-center overflow-hidden bg-fondo p-4 font-sans text-texto antialiased">
      <FondoDecorativo posicion={posicion} />
      {r.chasquido && <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-30" />}

      {enMantenimiento && !r.revelado && (
        <AvisoMantenimiento alTocarLogo={r.tocarLogo} onSeleccionarManual={onSeleccionarManual} onSeleccionarAdmin={onSeleccionarAdmin} />
      )}
      {!enMantenimiento && !r.revelado && (
        <PortadaProximamente r={r} posicion={posicion} onIngresar={onSeleccionarAdmin} onConsultarPase={onSeleccionarEgresado} onVerProyecto={() => setVerProyecto(true)} />
      )}
      {r.revelado && (
        <MenuAcceso onSeleccionarAdmin={onSeleccionarAdmin} onSeleccionarEgresado={onSeleccionarEgresado} onSeleccionarManual={onSeleccionarManual} alVolver={r.ocultar} />
      )}

      <ModalProyecto abierto={verProyecto} alCerrar={() => setVerProyecto(false)} />
    </main>
  )
}
