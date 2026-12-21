/**
 * Ingreso del graduado sin contraseña: escribe su correo o DNI, recibe un código
 * de 6 números por correo y con eso entra a su panel.
 */
import { useState } from 'react'
import { ArrowLeft, Code2 } from 'lucide-react'
import { DisenoAutenticacion } from '@/modulos/acceso/DisenoAutenticacion'
import { useIngresoGraduado } from '@/modulos/acceso/ganchos/useIngresoGraduado'
import { PasoIdentificacion } from '@/modulos/acceso/componentes/graduado/PasoIdentificacion'
import { PasoCodigo } from '@/modulos/acceso/componentes/graduado/PasoCodigo'
import { AvisoInasistencia } from '@/modulos/acceso/componentes/graduado/AvisoInasistencia'
import { ModalEquipo } from '@/modulos/acceso/componentes/graduado/ModalEquipo'

function textos(paso, emailInicial) {
  if (paso === 2) return { titulo: 'Revisá tu correo', bajada: 'Escribí los 6 números que te mandamos.' }
  if (emailInicial) return { titulo: 'Hola de nuevo', bajada: `Te mandamos un código a ${emailInicial} para entrar a tu panel.` }
  return { titulo: 'Hola, graduado', bajada: 'Escribí tu correo o tu DNI y te mandamos un código para entrar. No necesitás contraseña.' }
}

export function InicioSesionGraduado({ onLoginExitoso, onVolver, emailInicial = '' }) {
  const s = useIngresoGraduado({ emailInicial, onLoginExitoso })
  const [verEquipo, setVerEquipo] = useState(false)
  const { titulo, bajada } = textos(s.paso, emailInicial)

  let contenido = <PasoCodigo s={s} />
  if (s.esInasistencia) contenido = <AvisoInasistencia mensaje={s.error} alReintentar={s.reintentarTrasInasistencia} />
  else if (s.paso === 1) contenido = <PasoIdentificacion s={s} />

  return (
    <DisenoAutenticacion variante="graduado">
      <div className="min-w-0 text-left">
        <div className="mb-5 flex items-center justify-between">
          <button type="button" onClick={onVolver} className="inline-flex items-center gap-1.5 text-xs font-bold text-apagado hover:text-acento cursor-pointer">
            <ArrowLeft size={14} /> Volver
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-suave px-2.5 py-0.5 text-xs font-bold text-acento">
            <span className="h-1.5 w-1.5 rounded-full bg-acento" /> Graduados
          </span>
        </div>

        <header className="mb-6 space-y-1.5">
          <h1 className="text-2xl font-extrabold tracking-tight text-texto sm:text-[28px]">{titulo}</h1>
          <p className="text-sm leading-relaxed text-apagado">{bajada}</p>
        </header>

        {contenido}

        <footer className="mt-8 flex items-center justify-end border-t border-borde pt-3 text-xs text-tenue">
          <button type="button" onClick={() => setVerEquipo(true)} title="Equipo de desarrollo" aria-label="Equipo de desarrollo" className="rounded-full p-2 hover:bg-suave hover:text-acento cursor-pointer">
            <Code2 size={14} />
          </button>
        </footer>
      </div>
      <ModalEquipo abierto={verEquipo} alCerrar={() => setVerEquipo(false)} />
    </DisenoAutenticacion>
  )
}
