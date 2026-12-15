import { AlertTriangle, CheckCircle2, Send } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Qué falta antes de enviar y el botón para enviar a los que están listos. */
export function QueFalta({ cantidades, enviando, alEnviarListos, alVerSinButaca, alVerSinCorreo, alIrAButacas }) {
  const { sin_asiento: sinButaca, sin_correo: sinCorreo, listos } = cantidades
  const faltan = sinButaca > 0 || sinCorreo > 0
  return (
    <section aria-label="Qué falta" className="space-y-3 rounded-2xl border border-borde bg-fondo p-4">
      {faltan ? (
        <div className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-bold text-alerta"><AlertTriangle size={16} className="shrink-0" /> Antes de enviar, hay graduados con datos que faltan:</p>
          {sinButaca > 0 && (
            <div className="flex flex-col justify-between gap-2 pl-6 sm:flex-row sm:items-center">
              <span className="text-sm text-texto-secundario">{sinButaca === 1 ? '1 no tiene butaca.' : `${sinButaca} no tienen butaca.`}</span>
              <span className="flex gap-2">
                <Boton tamano="chico" variante="fantasma" onClick={alVerSinButaca}>Ver quiénes</Boton>
                {alIrAButacas && <Boton tamano="chico" onClick={alIrAButacas}>Asignar butacas</Boton>}
              </span>
            </div>
          )}
          {sinCorreo > 0 && (
            <div className="flex flex-col justify-between gap-2 pl-6 sm:flex-row sm:items-center">
              <span className="text-sm text-texto-secundario">{sinCorreo === 1 ? '1 no tiene correo.' : `${sinCorreo} no tienen correo.`}</span>
              <Boton tamano="chico" variante="fantasma" onClick={alVerSinCorreo}>Ver quiénes</Boton>
            </div>
          )}
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm font-bold text-exito"><CheckCircle2 size={16} className="shrink-0" /> Todos los confirmados tienen butaca y correo.</p>
      )}
      <div className="flex flex-col justify-between gap-2 border-t border-borde pt-3 sm:flex-row sm:items-center">
        <span className="text-sm text-texto-secundario">
          {listos ? (listos === 1 ? '1 graduado está listo para recibir su credencial.' : `${listos} graduados están listos para recibir su credencial.`) : 'No hay credenciales pendientes de envío.'}
        </span>
        <Boton id="btn-despachar-masivo-top" variante="primario" icono={Send} disabled={!listos || enviando} cargando={enviando} onClick={alEnviarListos}>
          {listos > 1 ? `Enviar a los ${listos}` : 'Enviar'}
        </Boton>
      </div>
    </section>
  )
}
