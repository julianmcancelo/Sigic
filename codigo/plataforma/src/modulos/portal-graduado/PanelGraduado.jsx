/**
 * Panel que ve el graduado al iniciar sesión: juramento, acompañantes,
 * padrinos y credencial. El graduado propone las butacas del grupo y
 * administración confirma la asignación final.
 */
import { ArrowLeft } from 'lucide-react'
import { useConfirmacion } from '@/compartido/componentes/ModalConfirmacion'
import { SeccionJuramento } from '@/compartido/componentes/SeccionJuramento'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { PantallaCredencialConfirmada } from '@/modulos/portal-graduado/PantallaCredencialConfirmada'
import { usePanelGraduado } from './ganchos/usePanelGraduado'
import { EncabezadoPortal } from './componentes/EncabezadoPortal'
import { BienvenidaGraduado } from './componentes/BienvenidaGraduado'
import { ResumenCeremonia } from './componentes/ResumenCeremonia'
import { PestanasGraduado } from './componentes/PestanasGraduado'
import { FormularioAcompanante } from './componentes/FormularioAcompanante'
import { ListaAcompanantes } from './componentes/ListaAcompanantes'
import { SeccionPadrinos } from './componentes/SeccionPadrinos'
import { ModalConfirmacionFinalGraduado } from './componentes/ModalConfirmacionFinalGraduado'
import './portal-graduado.css'

export function PanelGraduado({ graduadoSesion, onCerrarSesion, pestanaForzada }) {
  const { confirmar, dialogoConfirmacion } = useConfirmacion()
  const p = usePanelGraduado({ graduadoSesion, pestanaForzada, confirmar })

  if (p.cargando) {
    return <div className="portal-fondo flex min-h-screen items-center justify-center"><Cargando texto="Cargando tu panel…" /></div>
  }

  if (p.pestana === 'credencial') {
    return (
      <PantallaCredencialConfirmada
        graduado={{ ...p.graduado, asientos: p.todosLosAsientos }}
        invitados={p.invitados}
        entregadores={p.entregadores}
        profesores={p.profesores}
        onCerrarSesion={onCerrarSesion}
        onEditarDatos={p.editarDatos}
      />
    )
  }

  return (
    <div className="portal-fondo min-h-screen pb-16 text-texto">
      <EncabezadoPortal nombreCeremonia={p.nombreCeremonia} alCerrarSesion={onCerrarSesion} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 pt-6 sm:px-6">
        <BienvenidaGraduado
          graduado={p.graduado}
          nombreCeremonia={p.nombreCeremonia}
          fechaCeremonia={p.fechaCeremonia}
          pasos={p.pasos}
          proximo={p.proximo}
          alIr={p.ir}
        />

        {p.mensaje.texto && <Aviso mensaje={p.mensaje} alCerrar={() => p.setMensaje({ tipo: '', texto: '' })} />}

        <ResumenCeremonia
          fechaCeremonia={p.fechaCeremonia}
          lugarCeremonia={p.lugarCeremonia}
          formulaJuramento={p.graduado?.formula_juramento}
          cantidadPadrinos={p.entregadores.length}
        />

        <PestanasGraduado activa={p.pestana} alCambiar={p.ir} cantidadInvitados={p.invitados.length} cantidadPadrinos={p.entregadores.length} />

        <section key={p.pestana} className="portal-entra">
          {p.pestana === 'juramento' && (
            <SeccionJuramento graduado={p.graduado} onActualizar={(nuevos) => p.setGraduado((prev) => ({ ...prev, ...nuevos }))} />
          )}

          {p.pestana === 'invitados' && (p.mostrarForm ? (
            <div className="space-y-4">
              <button type="button" onClick={p.limpiarForm} className="inline-flex items-center gap-2 text-sm font-bold text-apagado hover:text-texto">
                <ArrowLeft size={16} aria-hidden="true" /> Volver a acompañantes
              </button>
              <FormularioAcompanante
                datosForm={p.datosForm}
                setDatosForm={p.setDatosForm}
                editandoId={p.editandoId}
                procesando={p.procesando}
                onSubmit={p.guardarInvitado}
                onCancelar={p.limpiarForm}
              />
            </div>
          ) : (
            <ListaAcompanantes
              invitados={p.invitados}
              maxInvitados={p.maxInvitados}
              cuposRestantes={p.cuposRestantes}
              perfilCompleto={p.perfilCompleto}
              graduadoEstado={p.graduado.estado}
              finalizandoInscripcion={p.finalizandoInscripcion}
              onAgregar={p.nuevoAcompanante}
              onEditar={p.iniciarEdicion}
              onEliminar={p.eliminarAcompanante}
              onFinalizar={() => p.ir('revision')}
            />
          ))}

          {p.pestana === 'entregadores' && (
            <SeccionPadrinos
              entregadores={p.entregadores}
              profesores={p.profesores}
              invitados={p.invitados}
              procesando={p.procesando}
              mostrarSelector={p.mostrarSelectorEntregador}
              setMostrarSelector={p.setMostrarSelectorEntregador}
              onAgregar={p.agregarPadrino}
              onEliminar={p.quitarPadrino}
              onRevisarFinal={() => p.ir('revision')}
            />
          )}
        </section>
      </main>

      <ModalConfirmacionFinalGraduado
        abierto={p.mostrarModalRevision}
        onCerrar={() => p.setMostrarModalRevision(false)}
        onConfirmar={p.confirmarInscripcion}
        cargando={p.finalizandoInscripcion}
        graduado={p.graduado}
        invitados={p.invitados}
        entregadores={p.entregadores}
        fechaCeremonia={p.fechaCeremonia}
        lugarCeremonia={p.lugarCeremonia}
        onIrASeccion={p.ir}
      />

      {dialogoConfirmacion}
    </div>
  )
}
