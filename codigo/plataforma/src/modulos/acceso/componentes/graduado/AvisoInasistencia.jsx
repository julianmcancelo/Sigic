import { AlertCircle } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** El graduado ya avisó que no va a la ceremonia: se le explica y se le da un contacto. */
export function AvisoInasistencia({ mensaje, alReintentar }) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-alerta/30 bg-alerta-suave p-5 text-center">
        <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-superficie text-alerta"><AlertCircle size={22} /></span>
        <h2 className="mb-1.5 text-base font-bold text-texto">Avisaste que no vas a asistir</h2>
        <p className="text-sm leading-relaxed text-texto-secundario">{mensaje}</p>
        <p className="mt-4 border-t border-borde pt-3 text-sm text-apagado">
          Si fue un error, escribinos a{' '}
          <a href="mailto:soporte@ibeltran.com.ar" className="font-bold text-acento hover:underline">soporte@ibeltran.com.ar</a>
        </p>
      </div>
      <Boton variante="secundario" anchoCompleto onClick={alReintentar}>Probar con otro correo o DNI</Boton>
    </div>
  )
}
