import { CredencialColgante3D } from '@/compartido/componentes/CredencialColgante3D'
import { usePaseGraduado } from '@/modulos/portal-graduado/ganchos/usePaseGraduado'
import { EncabezadoPase } from '@/modulos/portal-graduado/componentes/EncabezadoPase'
import { ConfirmacionPase } from '@/modulos/portal-graduado/componentes/ConfirmacionPase'
import { GrupoYButacas } from '@/modulos/portal-graduado/componentes/GrupoYButacas'
import { CompartirPase } from '@/modulos/portal-graduado/componentes/CompartirPase'
import { PanelCelebracion } from '@/modulos/portal-graduado/componentes/PanelCelebracion'
import { HojaImprimiblePase } from '@/modulos/portal-graduado/componentes/HojaImprimiblePase'
import '@/modulos/portal-graduado/portal-graduado.css'
import '@/modulos/portal-graduado/pantalla-credencial.css'

/** Pase del graduado con la inscripción terminada: credencial, datos del acto, grupo y compartir. */
export function PantallaCredencialConfirmada({
  graduado: graduadoBase,
  invitados: invitadosBase = [],
  entregadores = [],
  onCerrarSesion,
  onEditarDatos,
}) {
  const pase = usePaseGraduado({ graduadoBase, invitadosBase })

  return (
    <div className="sigic-pase-page portal-fondo min-h-screen font-sans text-texto antialiased">
      <EncabezadoPase graduado={pase.graduado} onEditarDatos={onEditarDatos} onCerrarSesion={onCerrarSesion} />

      <main className="sigic-pase-main">
        <div className="sigic-pase-layout">
          <div className="sigic-pase-credencial" style={{ flexDirection: 'column', alignItems: 'center' }}>
            {pase.errorImpresion && <p role="alert" className="text-xs text-peligro">{pase.errorImpresion}</p>}
            <CredencialColgante3D
              egresado={{ ...pase.graduado, asientos: pase.asientos, invitados: pase.invitados }}
              onImprimir={pase.imprimirPase}
            />
          </div>

          <div className="sigic-pase-informacion space-y-5">
            <ConfirmacionPase pase={pase} />
            <GrupoYButacas pase={pase} entregadores={entregadores} onEditarDatos={onEditarDatos} />
            <CompartirPase pase={pase} />
          </div>
        </div>
        <PanelCelebracion nombreCeremonia={pase.nombreCeremonia} />
      </main>

      <HojaImprimiblePase pase={pase} entregadores={entregadores} />
    </div>
  )
}
