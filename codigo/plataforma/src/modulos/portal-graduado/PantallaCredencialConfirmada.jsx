import { CredencialColgante3D } from '@/compartido/componentes/CredencialColgante3D'
import { usePaseGraduado } from '@/modulos/portal-graduado/ganchos/usePaseGraduado'
import { EncabezadoPase } from '@/modulos/portal-graduado/componentes/EncabezadoPase'
import { FestejoPase } from '@/modulos/portal-graduado/componentes/FestejoPase'
import { ConfirmacionPase } from '@/modulos/portal-graduado/componentes/ConfirmacionPase'
import { GrupoYButacas } from '@/modulos/portal-graduado/componentes/GrupoYButacas'
import { CompartirPase } from '@/modulos/portal-graduado/componentes/CompartirPase'
import { HojaImprimiblePase } from '@/modulos/portal-graduado/componentes/HojaImprimiblePase'
import '@/modulos/portal-graduado/portal-graduado.css'
import '@/modulos/portal-graduado/pantalla-credencial.css'

/**
 * Pase del graduado con la inscripción terminada: festejo, credencial 3D (QR, Wallet, descargar, imprimir),
 * el día del acto, su grupo con butacas y compartir.
 */
export function PantallaCredencialConfirmada({
  graduado: graduadoBase,
  invitados: invitadosBase = [],
  entregadores = [],
  onCerrarSesion,
  onEditarDatos,
}) {
  const pase = usePaseGraduado({ graduadoBase, invitadosBase })

  return (
    <div className="pase-pagina portal-fondo min-h-screen font-sans text-texto antialiased">
      <EncabezadoPase graduado={pase.graduado} onEditarDatos={onEditarDatos} onCerrarSesion={onCerrarSesion} />

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <FestejoPase nombre={pase.graduado?.nombre} nombreCeremonia={pase.nombreCeremonia} textoFecha={pase.textoFecha} lugar={pase.lugar} />

        <div className="pase-grilla">
          <div className="pase-credencial portal-entra portal-entra-3">
            {pase.errorImpresion && <p role="alert" className="m-0 mb-3 rounded-2xl bg-peligro-suave p-3 text-xs text-peligro">{pase.errorImpresion}</p>}
            <CredencialColgante3D
              egresado={{ ...pase.graduado, asientos: pase.asientos, invitados: pase.invitados }}
              onImprimir={pase.imprimirPase}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div className="portal-entra portal-entra-3"><ConfirmacionPase pase={pase} /></div>
            <div className="portal-entra portal-entra-4"><GrupoYButacas pase={pase} entregadores={entregadores} onEditarDatos={onEditarDatos} /></div>
            <div className="portal-entra portal-entra-4"><CompartirPase pase={pase} /></div>
          </div>
        </div>
      </main>

      <HojaImprimiblePase pase={pase} entregadores={entregadores} />
    </div>
  )
}
