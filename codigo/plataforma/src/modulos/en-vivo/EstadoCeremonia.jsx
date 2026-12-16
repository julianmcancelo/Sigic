import { useState } from 'react'
import { Activity, CalendarDays, FileText, GraduationCap, RefreshCw, UserRoundCheck, UserRoundX, UsersRound } from 'lucide-react'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { EncabezadoModulo } from '@/compartido/diseno/componentes/EncabezadoModulo'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { ModalActaCierre } from '@/compartido/componentes/ModalActaCierre'
import { useEstadoCeremonia } from './ganchos/useEstadoCeremonia'
import { BannerCeremonia } from './componentes/BannerCeremonia'
import { TarjetaNumero } from './componentes/TarjetaNumero'
import { GraficoEntradas } from './componentes/GraficoEntradas'
import { EntradasPorParentesco } from './componentes/EntradasPorParentesco'
import { UltimasEntradas } from './componentes/UltimasEntradas'
import { SiguienteCeremonia } from './componentes/SiguienteCeremonia'

/** «En vivo»: quién ya entró y cuánto falta, con la ceremonia activa. Se actualiza solo. */
export function EstadoCeremonia({ onNavegar }) {
  const { estado, graduados, cargando, actualizando, error, recargar } = useEstadoCeremonia()
  const [mostrarActa, setMostrarActa] = useState(false)
  const ceremonia = estado?.ceremonia
  const total = (estado?.totalEgresados || 0) + (estado?.totalInvitados || 0)

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 p-3 sm:p-5">
      <EncabezadoModulo
        icono={Activity}
        titulo="Ceremonia en vivo"
        descripcion="Quién ya entró y cuánto falta. Se actualiza solo cada 15 segundos."
        acciones={
          <>
            <Boton id="btn-abrir-acta-oficial" variante="suave" icono={FileText} onClick={() => setMostrarActa(true)} disabled={!ceremonia}>Acta oficial (PDF)</Boton>
            <Boton icono={RefreshCw} onClick={recargar} className={actualizando ? '[&_svg]:animate-spin' : ''}>Actualizar</Boton>
          </>
        }
      />

      <Aviso mensaje={error ? { tipo: 'error', texto: error } : null} />

      {cargando ? (
        <Cargando />
      ) : !ceremonia ? (
        <EstadoVacio
          icono={CalendarDays}
          titulo="No hay una ceremonia activa"
          descripcion="Activá una ceremonia para ver cómo va la entrada."
          accion={<Boton variante="primario" onClick={() => onNavegar('gestion-ceremonias')}>Ir a Ceremonias</Boton>}
        />
      ) : (
        <>
          <BannerCeremonia ceremonia={ceremonia} entraron={estado.presentes || 0} total={total} porcentaje={estado.porcentajeAsistencia} />

          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen">
            <TarjetaNumero icono={GraduationCap} titulo="Graduados" valor={estado.totalEgresados} detalle={`${estado.egresadosConfirmados} confirmaron · ${estado.egresadosPendientes} sin responder`} tono="bg-suave text-acento" />
            <TarjetaNumero icono={UsersRound} titulo="Acompañantes" valor={estado.totalInvitados} detalle="Cargados por los graduados" tono="bg-suave text-acento" />
            <TarjetaNumero icono={UserRoundCheck} titulo="Grupos que ya entraron" valor={estado.gruposConIngreso} detalle={`${estado.presentes} personas adentro`} tono="bg-exito-suave text-exito" />
            <TarjetaNumero icono={UserRoundX} titulo="Todavía no entraron" valor={estado.ausentes} detalle={`De ${total} personas en total`} tono="bg-alerta-suave text-alerta" />
          </section>

          <section className="grid gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3"><GraficoEntradas datos={estado.ingresosPorHora} /></div>
            <div className="lg:col-span-2"><EntradasPorParentesco items={estado.ingresosPorRelacion} total={estado.presentes} /></div>
          </section>

          <section className="grid gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3"><UltimasEntradas ingresos={estado.ultimosIngresos} alVerReportes={() => onNavegar('panel-reportes')} /></div>
            <div className="lg:col-span-2"><SiguienteCeremonia ceremonia={estado.proximaCeremonia} alPreparar={() => onNavegar('gestion-ceremonias')} /></div>
          </section>
        </>
      )}

      {mostrarActa && <ModalActaCierre ceremonia={ceremonia} graduados={graduados} onCerrar={() => setMostrarActa(false)} />}
    </div>
  )
}
