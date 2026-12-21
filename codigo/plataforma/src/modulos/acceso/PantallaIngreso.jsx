import { useState } from 'react'
import { DisenoAutenticacion } from '@/modulos/acceso/DisenoAutenticacion'
import { SelectorAcceso } from '@/modulos/acceso/componentes/SelectorAcceso'
import { FormularioInicioSesion } from '@/modulos/acceso/FormularioInicioSesion'
import { FormularioGraduado } from '@/modulos/acceso/FormularioGraduado'

/**
 * Pantalla única de ingreso: el personal y los graduados entran desde acá.
 * El selector de arriba cambia el formulario, el titular y la guía animada sin cambiar de pantalla.
 * `modoInicial`: 'personal' o 'graduado'.
 */
export function PantallaIngreso({ modoInicial = 'personal', onVolver, onLoginAdminExitoso, onLoginGraduadoExitoso, onIrAManual }) {
  const [modo, setModo] = useState(modoInicial)

  return (
    <DisenoAutenticacion variante={modo} onVolver={onVolver}>
      <div className="space-y-6">
        <SelectorAcceso modo={modo} onCambiar={setModo} />
        {/* Los dos formularios quedan montados: al ir y volver no se pierde lo escrito. */}
        <div role="tabpanel" hidden={modo !== 'personal'} className={modo === 'personal' ? 'acceso-cambio' : undefined}>
          <FormularioInicioSesion onInicioSesionExitoso={onLoginAdminExitoso} onIrAManual={onIrAManual} />
        </div>
        <div role="tabpanel" hidden={modo !== 'graduado'} className={modo === 'graduado' ? 'acceso-cambio' : undefined}>
          <FormularioGraduado onLoginExitoso={onLoginGraduadoExitoso} />
        </div>
      </div>
    </DisenoAutenticacion>
  )
}
