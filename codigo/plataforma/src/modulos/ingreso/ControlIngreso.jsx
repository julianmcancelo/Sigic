'use client'

import { useState } from 'react'
import { useEntornoIngreso } from './ganchos/useEntornoIngreso'
import { useConexionIngreso } from './ganchos/useConexionIngreso'
import { useDispositivosMoviles } from './ganchos/useDispositivosMoviles'
import { useUrlServidor } from './ganchos/useUrlServidor'
import { useCopiar } from '@/compartido/ganchos/useCopiar'
import { useUltimaVersionApp } from '@/compartido/ganchos/useUltimaVersionApp'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { EncabezadoIngreso } from './componentes/EncabezadoIngreso'
import { ResumenIngreso } from './componentes/ResumenIngreso'
import { ConectarConApp } from './componentes/ConectarConApp'
import { CelularesConectados } from './componentes/CelularesConectados'
import { SinInstalar } from './componentes/SinInstalar'
import { OpcionesAvanzadas } from './componentes/OpcionesAvanzadas'

/**
 * Pantalla «Ingreso» (paso 5) para la compu de la puerta. Una sola vista:
 * cuánta gente entró, cómo conectar los celulares (la app primero; sin instalar
 * como plan B) y, cerrado, lo técnico. La acreditación ocurre en el celular.
 */
export function ControlIngreso({ onVolver, onCerrarSesion }) {
  const [sonidoHabilitado, setSonidoHabilitado] = useState(true)
  const [aviso, setAviso] = useState(null)
  const [copiado, copiar] = useCopiar()

  const avisar = (tipo, texto) => setAviso({ tipo, texto })
  const entorno = useEntornoIngreso(avisar)
  const conexion = useConexionIngreso({ avisar, alSincronizar: entorno.cargarEntorno, sonidoHabilitado })
  const terminales = useDispositivosMoviles(avisar)
  const servidor = useUrlServidor()
  const app = useUltimaVersionApp()

  return (
    <div className="mx-auto max-w-5xl space-y-5 font-sans text-texto">
      <EncabezadoIngreso
        entorno={entorno}
        sonidoHabilitado={sonidoHabilitado}
        alAlternarSonido={() => setSonidoHabilitado(!sonidoHabilitado)}
        onVolver={onVolver}
        onCerrarSesion={onCerrarSesion}
      />
      <Aviso mensaje={aviso} alCerrar={() => setAviso(null)} />
      <ResumenIngreso stats={entorno.stats} conexion={conexion} />
      <ConectarConApp app={app} urlServidor={servidor.urlServidor} copiado={copiado} alCopiar={copiar} />
      <CelularesConectados terminales={terminales} />
      <SinInstalar urlServidor={servidor.urlServidor} copiado={copiado} alCopiar={copiar} />
      <OpcionesAvanzadas app={app} servidor={servidor} dispositivos={terminales.dispositivos} copiado={copiado} alCopiar={copiar} />
    </div>
  )
}
