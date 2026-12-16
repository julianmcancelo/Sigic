import { useState } from 'react'
import { Settings } from 'lucide-react'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { Pestanas } from '@/compartido/diseno/componentes/Pestanas'
import { EditorAnfiteatro } from '@/modulos/anfiteatro/EditorAnfiteatro'
import { PESTANAS } from './datos/ajustes'
import { useAjustes } from './ganchos/useAjustes'
import { useCarreras } from './ganchos/useCarreras'
import { useApariencia } from './ganchos/useApariencia'
import { SeccionInstitucion } from './componentes/SeccionInstitucion'
import { SeccionCarreras } from './componentes/SeccionCarreras'
import { SeccionApariencia } from './componentes/SeccionApariencia'
import { SeccionSoporte } from './componentes/SeccionSoporte'

/** Pantalla «Ajustes»: datos de la institución, carreras, auditorio, apariencia y opciones técnicas. */
export function PanelAjustes({ usuario, ceremoniaActiva }) {
  const [pestana, setPestana] = useState('institucion')
  const datos = useAjustes()
  const carreras = useCarreras(pestana === 'carreras', datos.avisar)
  const apariencia = useApariencia(datos.avisar)

  return (
    <div className="space-y-5 rounded-2xl border border-borde bg-superficie p-3.5 sm:p-6">
      <header className="flex items-center gap-3.5 border-b border-borde pb-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md"><Settings size={22} /></div>
        <div>
          <h1 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Ajustes</h1>
          <p className="mt-0.5 text-sm text-apagado">Datos de la institución, carreras, auditorio y cómo se ve el sistema.</p>
        </div>
      </header>

      <Pestanas pestanas={PESTANAS} activa={pestana} alCambiar={(id) => { setPestana(id); datos.cerrarMensaje() }} />
      <Aviso mensaje={datos.mensaje} alCerrar={datos.cerrarMensaje} />

      {datos.cargando ? (
        <Cargando texto="Cargando ajustes…" className="py-12" />
      ) : (
        <div role="tabpanel">
          {pestana === 'institucion' && <SeccionInstitucion datos={datos} />}
          {pestana === 'carreras' && <SeccionCarreras carreras={carreras} />}
          {pestana === 'auditorio' && <EditorAnfiteatro ceremoniaId={ceremoniaActiva?.id} sinEncabezado onVolver={() => setPestana('institucion')} />}
          {pestana === 'apariencia' && <SeccionApariencia apariencia={apariencia} />}
          {pestana === 'soporte' && <SeccionSoporte datos={datos} correoInicial={usuario?.email} />}
        </div>
      )}
    </div>
  )
}
