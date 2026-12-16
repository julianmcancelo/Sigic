import { Save } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'
import { CAMPOS_CEREMONIA, CAMPOS_INSTITUCION } from '../datos/ajustes'

const CLAVES = [...CAMPOS_INSTITUCION, ...CAMPOS_CEREMONIA].map((c) => c.clave)

function Campos({ campos, ajustes, cambiar }) {
  return campos.map(({ clave, etiqueta, ayuda, tipo }) => (
    <CampoTexto key={clave} id={`ajuste-${clave}`} etiqueta={etiqueta} ayuda={ayuda} type={tipo || 'text'} min={tipo === 'number' ? 0 : undefined}
      value={ajustes[clave] || ''} onChange={(e) => cambiar(clave, e.target.value)} />
  ))
}

/** Datos de la institución y reglas de la ceremonia, con un solo botón para guardar. */
export function SeccionInstitucion({ datos }) {
  const pendientes = datos.cambiados(CLAVES).length
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); datos.guardar(CLAVES, 'institucion') }}>
      <section className="space-y-3">
        <h2 className="text-sm font-black text-texto">Datos de la institución</h2>
        <div className="grid gap-4 sm:grid-cols-2"><Campos campos={CAMPOS_INSTITUCION} ajustes={datos.ajustes} cambiar={datos.cambiar} /></div>
      </section>
      <section className="space-y-3 border-t border-borde pt-5">
        <h2 className="text-sm font-black text-texto">Reglas de la ceremonia</h2>
        <div className="grid gap-4 sm:grid-cols-2"><Campos campos={CAMPOS_CEREMONIA} ajustes={datos.ajustes} cambiar={datos.cambiar} /></div>
      </section>
      <div className="flex items-center justify-end gap-3 border-t border-borde pt-4">
        {pendientes > 0 && <span className="text-xs font-semibold text-alerta">Tenés cambios sin guardar</span>}
        <Boton type="submit" variante="primario" icono={Save} disabled={!pendientes} cargando={datos.ocupado === 'institucion'}>Guardar cambios</Boton>
      </div>
    </form>
  )
}
