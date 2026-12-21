// Importamos el formulario con la logica del login.
import { FormularioInicioSesion } from '@/modulos/acceso/FormularioInicioSesion'
// Importamos el layout que centra la pantalla.
import { DisenoAutenticacion } from '@/modulos/acceso/DisenoAutenticacion'

export function PaginaInicioSesion({ onInicioSesionExitoso, onVolver, onIrAEgresado, onIrAManual }) {
  return (
    <DisenoAutenticacion onVolver={onVolver} variante="personal">
      <FormularioInicioSesion
        onInicioSesionExitoso={onInicioSesionExitoso}
        onIrAEgresado={onIrAEgresado}
        onIrAManual={onIrAManual}
      />
    </DisenoAutenticacion>
  )
}

