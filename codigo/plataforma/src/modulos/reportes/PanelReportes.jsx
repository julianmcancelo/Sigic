import { useMemo, useState } from 'react'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { Pestanas } from '@/compartido/diseno/componentes/Pestanas'
import { useConfirmacion } from '@/compartido/componentes/ModalConfirmacion'
import { ModalActaCierre } from '@/compartido/componentes/ModalActaCierre'
import { useReportes } from './ganchos/useReportes'
import { descargarGraduados, descargarInvitados, resumen } from './datos/reportes'
import { EncabezadoReportes } from './componentes/EncabezadoReportes'
import { Indicadores } from './componentes/Indicadores'
import { PestanaResumen } from './componentes/PestanaResumen'
import { TablaGraduados } from './componentes/TablaGraduados'
import { TablaInvitados } from './componentes/TablaInvitados'

/** Pantalla «Reportes»: cómo viene la ceremonia y las listas para descargar. */
export function PanelReportes() {
  const datos = useReportes()
  const { graduados, invitados } = datos
  const { confirmar, dialogoConfirmacion } = useConfirmacion()
  const [pestana, setPestana] = useState('resumen')
  const [verActa, setVerActa] = useState(false)
  const r = useMemo(() => resumen(graduados, invitados), [graduados, invitados])

  async function marcarLlegada(invitado) {
    const ok = await confirmar({
      titulo: 'Marcar que llegó',
      descripcion: `${invitado.nombre} va a figurar como presente, igual que si lo hubieran escaneado en la puerta.`,
      textoConfirmar: 'Marcar presente',
      tipo: 'info',
    })
    if (ok) datos.marcarLlegada(invitado)
  }

  return (
    <div className="space-y-5 rounded-2xl border border-borde bg-superficie p-3.5 sm:p-6">
      <EncabezadoReportes ceremonia={datos.ceremonia} cargando={datos.cargando} alVerActa={() => setVerActa(true)} alActualizar={datos.recargar} />
      <Aviso mensaje={datos.mensaje} alCerrar={datos.cerrarMensaje} />

      {datos.cargando && !graduados.length ? (
        <Cargando texto="Calculando…" className="py-16" />
      ) : (
        <>
          <Indicadores r={r} />
          <Pestanas activa={pestana} alCambiar={setPestana} pestanas={[
            { id: 'resumen', texto: 'Resumen' },
            { id: 'graduados', texto: 'Graduados', contador: r.graduados },
            { id: 'invitados', texto: 'Invitados', contador: r.invitados },
          ]} />
          <div role="tabpanel">
            {pestana === 'resumen' && <PestanaResumen r={r} alDescargarGraduados={() => descargarGraduados(graduados)} alDescargarInvitados={() => descargarInvitados(invitados, graduados)} />}
            {pestana === 'graduados' && <TablaGraduados graduados={graduados} />}
            {pestana === 'invitados' && <TablaInvitados invitados={invitados} graduados={graduados} ocupadoId={datos.ocupadoId} alMarcarLlegada={marcarLlegada} />}
          </div>
        </>
      )}

      {verActa && <ModalActaCierre ceremonia={datos.ceremonia} graduados={graduados} onCerrar={() => setVerActa(false)} />}
      {dialogoConfirmacion}
    </div>
  )
}
