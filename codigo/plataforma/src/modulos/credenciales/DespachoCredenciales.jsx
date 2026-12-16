import { useMemo, useState } from 'react'
import { QrCode } from 'lucide-react'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { useConfirmacion } from '@/compartido/componentes/ModalConfirmacion'
import { ModalCredencial } from '@/compartido/componentes/ModalCredencial'
import { useCredenciales } from './ganchos/useCredenciales'
import { carreras, confirmados, contar, filtrar, listoParaEnviar, paraCredencial, pasesDe } from './datos/credenciales'
import { EncabezadoCredenciales } from './componentes/EncabezadoCredenciales'
import { QueFalta } from './componentes/QueFalta'
import { ProgresoEnvio } from './componentes/ProgresoEnvio'
import { FiltrosCredenciales } from './componentes/FiltrosCredenciales'
import { FilaCredencial } from './componentes/FilaCredencial'

function imprimir(ceremonia) {
  const anterior = document.title
  document.title = `Padron_Credenciales_${ceremonia?.nombre || 'Ceremonia'}`
  window.print()
  setTimeout(() => { document.title = anterior }, 1000)
}

/** Pantalla «Credenciales»: enviar a cada graduado su credencial con QR. */
export function DespachoCredenciales({ onNavegar, ceremoniaActiva }) {
  const datos = useCredenciales(ceremoniaActiva)
  const { confirmar, dialogoConfirmacion } = useConfirmacion()
  const [filtros, setFiltros] = useState({ busqueda: '', estado: 'todos', carrera: 'todas' })
  const [viendo, setViendo] = useState(null)

  const lista = useMemo(() => confirmados(datos.graduados), [datos.graduados])
  const cantidades = useMemo(() => contar(lista), [lista])
  const visibles = useMemo(() => filtrar(lista, filtros), [lista, filtros])

  async function enviarListos() {
    const listos = lista.filter(listoParaEnviar)
    const ok = await confirmar({
      titulo: 'Enviar credenciales',
      descripcion: `Le vamos a mandar por correo su credencial con QR a ${listos.length === 1 ? '1 graduado' : `${listos.length} graduados`} que tienen butaca y todavía no la recibieron.`,
      textoConfirmar: `Enviar ${listos.length}`,
      tipo: 'info',
    })
    if (ok) datos.enviarVarios(listos)
  }

  return (
    <div className="space-y-5 rounded-2xl border border-borde bg-superficie p-3.5 sm:p-6">
      <EncabezadoCredenciales ceremonia={datos.ceremonia} alImprimir={() => imprimir(datos.ceremonia)} alSiguiente={onNavegar && (() => onNavegar('control-ingreso'))} />
      <Aviso mensaje={datos.mensaje} alCerrar={datos.cerrarMensaje} />

      {!datos.cargando && lista.length > 0 && (
        <QueFalta cantidades={cantidades} enviando={Boolean(datos.progreso)} alEnviarListos={enviarListos}
          alVerSinButaca={() => setFiltros({ ...filtros, estado: 'sin_asiento' })}
          alVerSinCorreo={() => setFiltros({ ...filtros, estado: 'sin_correo' })}
          alIrAButacas={onNavegar && (() => onNavegar('preparacion-ceremonia'))} />
      )}
      <ProgresoEnvio progreso={datos.progreso} />

      <FiltrosCredenciales filtros={filtros} alCambiar={setFiltros} cantidades={cantidades} carreras={carreras(lista)} />

      <div className="overflow-hidden rounded-2xl border border-borde">
        {datos.cargando ? (
          <Cargando texto="Cargando graduados…" className="py-16" />
        ) : !visibles.length ? (
          <EstadoVacio icono={QrCode} className="m-4"
            titulo={lista.length ? 'Ningún graduado coincide' : 'Todavía no hay graduados confirmados'}
            descripcion={lista.length ? 'Probá con otro estado o búsqueda.' : 'Cuando los graduados confirmen su asistencia, van a aparecer acá.'} />
        ) : (
          <ul className="divide-y divide-borde">
            {visibles.map((g) => (
              <FilaCredencial key={g.id} graduado={g} pases={pasesDe(g, datos.invitados).length} enviando={datos.enviandoId === g.id}
                alVer={() => setViendo(paraCredencial(g, datos.ceremonia, datos.invitados))} alEnviar={() => datos.enviar(g)} />
            ))}
          </ul>
        )}
      </div>
      {!datos.cargando && lista.length > 0 && <p className="text-center text-xs text-apagado">{visibles.length} de {lista.length} graduados confirmados</p>}

      {viendo && <ModalCredencial egresado={viendo} onCerrar={() => setViendo(null)} />}
      {dialogoConfirmacion}
    </div>
  )
}
