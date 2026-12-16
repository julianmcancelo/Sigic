import { useMemo, useState } from 'react'
import { AlertCircle, Mail } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { useConfirmacion } from '@/compartido/componentes/ModalConfirmacion'
import { ModalGestionPresencialGraduado } from '@/compartido/componentes/ModalGestionPresencialGraduado'
import { useConvocatoria } from './ganchos/useConvocatoria'
import { carreras, contarGrupos, delGrupo, descargarCsv, enlacePortal, filtrar, mensajeWhatsApp, noAsiste } from './datos/convocatoria'
import { EncabezadoConvocatoria } from './componentes/EncabezadoConvocatoria'
import { QueHacerAhora } from './componentes/QueHacerAhora'
import { FiltrosConvocatoria } from './componentes/FiltrosConvocatoria'
import { BarraSeleccion } from './componentes/BarraSeleccion'
import { FilaGraduado } from './componentes/FilaGraduado'
import { ModalCorreo } from './componentes/ModalCorreo'
import { ModalDespachoMasivo } from './componentes/ModalDespachoMasivo'
import { ModalVistaPreviaCorreo } from './componentes/ModalVistaPreviaCorreo'

const TEXTOS_ENVIO = {
  invitacion: { titulo: 'Mandar invitaciones', accion: 'Mandar', frase: 'la invitación' },
  recordatorio: { titulo: 'Mandar recordatorios', accion: 'Mandar', frase: 'un recordatorio' },
  credencial: { titulo: 'Enviar credenciales', accion: 'Enviar', frase: 'su credencial con QR' },
}

/** Pantalla «Invitaciones»: mandar la invitación a cada graduado y seguir quién confirmó. */
export function GestionConvocatoria({ onNavegar, usuario, ceremoniaActiva }) {
  const { confirmar, dialogoConfirmacion } = useConfirmacion()
  const datos = useConvocatoria(ceremoniaActiva)
  const { ceremonia, graduados } = datos
  const [filtros, setFiltros] = useState({ grupo: 'PENDIENTES', carrera: 'TODAS', busqueda: '' })
  const [marcados, setMarcados] = useState([])
  const [copiadoId, setCopiadoId] = useState(null)
  const [verCorreo, setVerCorreo] = useState(false)
  const [envio, setEnvio] = useState(null)
  const [graduadoCorreo, setGraduadoCorreo] = useState(null)
  const [graduadoFamiliares, setGraduadoFamiliares] = useState(null)

  const cantidades = useMemo(() => contarGrupos(graduados), [graduados])
  const lista = useMemo(() => filtrar(graduados, filtros), [graduados, filtros])
  const todosMarcados = lista.length > 0 && lista.every((g) => marcados.includes(g.id))

  function cambiarFiltros(nuevos) {
    if (nuevos.grupo !== filtros.grupo) setMarcados([])
    setFiltros(nuevos)
  }

  /** Arma la lista (los marcados o el grupo que corresponde) y pide confirmación antes de mandar. */
  async function mandarEnLote(tipo) {
    const grupo = { invitacion: 'PENDIENTES', recordatorio: 'RESPUESTAS', credencial: 'CREDENCIALES' }[tipo]
    const destinatarios = marcados.length ? graduados.filter((g) => marcados.includes(g.id) && g.correo) : delGrupo(graduados, grupo)
    if (!destinatarios.length) return datos.avisar('error', 'Ninguno de los elegidos tiene correo cargado.')
    const t = TEXTOS_ENVIO[tipo]
    const ok = await confirmar({
      titulo: t.titulo,
      descripcion: `Le vamos a mandar ${t.frase} por correo a ${destinatarios.length} ${destinatarios.length === 1 ? 'graduado' : 'graduados'}.`,
      textoConfirmar: `${t.accion} ${destinatarios.length}`,
      tipo: 'info',
    })
    if (ok) setEnvio({ graduados: destinatarios, tipo })
  }

  async function confirmarAsistencia(g) {
    const rechazado = noAsiste(g)
    const ok = await confirmar({
      titulo: rechazado ? 'Volver a incluir' : 'Confirmar asistencia',
      descripcion: rechazado
        ? `${g.nombre} figura como que no asiste. Si fue un error, vuelve a la lista y puede cargar acompañantes y elegir butaca.`
        : `Para cuando ${g.nombre} confirmó por teléfono o en persona.`,
      textoConfirmar: rechazado ? 'Volver a incluir' : 'Confirmar',
      tipo: 'info',
    })
    if (ok) datos.confirmar(g)
  }

  function copiarEnlace(g) {
    navigator.clipboard.writeText(enlacePortal(g))
    setCopiadoId(g.id)
    datos.avisar('exito', `Enlace de ${g.nombre} copiado. Pegalo donde quieras mandárselo.`)
    setTimeout(() => setCopiadoId(null), 3000)
  }

  async function verPortal(g) {
    const host = window.location.origin
    const ruta = `?token=${g.token}&vista=preview`
    try {
      if (window.__TAURI_INTERNALS__) {
        const { invoke } = await import('@tauri-apps/api/core')
        await invoke('abrir_modulo', { ruta, titulo: `Portal de ${g.nombre} · SiGIC`, baseUrl: host })
        return
      }
    } catch (e) {
      console.warn('No se pudo abrir la ventana de escritorio:', e)
    }
    window.open(`${host}/${ruta}`, `portal_${g.id}`, 'width=1100,height=800')
  }

  const alternarMarca = (id) => setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))

  return (
    <div className="space-y-5 rounded-2xl border border-borde bg-superficie p-3.5 sm:p-6">
      <EncabezadoConvocatoria ceremonia={ceremonia} alVerCorreo={() => setVerCorreo(true)}
        alSiguiente={onNavegar && graduados.length > 0 ? () => onNavegar('preparacion-ceremonia') : null} />

      {!ceremonia && !datos.cargando && (
        <div role="alert" className="flex flex-col justify-between gap-3 rounded-2xl bg-alerta-suave p-4 text-sm font-bold text-alerta sm:flex-row sm:items-center">
          <span className="flex items-center gap-2"><AlertCircle size={16} className="shrink-0" /> No hay una ceremonia en curso. Elegí una para ver a sus graduados.</span>
          {onNavegar && <Boton tamano="chico" onClick={() => onNavegar('gestion-ceremonias')}>Ir a ceremonias</Boton>}
        </div>
      )}

      <Aviso mensaje={datos.mensaje} alCerrar={datos.cerrarMensaje} />

      <QueHacerAhora cantidades={cantidades}
        alInvitar={() => mandarEnLote('invitacion')}
        alRecordar={() => mandarEnLote('recordatorio')}
        alCredenciales={() => mandarEnLote('credencial')}
        alVerSinCorreo={() => cambiarFiltros({ ...filtros, grupo: 'SIN_CORREO' })} />

      <FiltrosConvocatoria filtros={filtros} alCambiar={cambiarFiltros} cantidades={cantidades} carreras={carreras(graduados)}
        hayResultados={lista.length > 0} alDescargar={() => descargarCsv(lista, filtros.grupo)} />

      <BarraSeleccion cantidad={marcados.length} alInvitar={() => mandarEnLote('invitacion')} alRecordar={() => mandarEnLote('recordatorio')} alLimpiar={() => setMarcados([])} />

      <div className="overflow-hidden rounded-2xl border border-borde">
        <div className="flex items-center gap-3 border-b border-borde bg-fondo px-4 py-2.5 text-xs font-bold text-apagado">
          <input type="checkbox" checked={todosMarcados} onChange={() => setMarcados(todosMarcados ? [] : lista.map((g) => g.id))} aria-label="Marcar a todos los de la lista" className="h-4 w-4 cursor-pointer accent-[var(--sg-acento)]" />
          <span>{lista.length} {lista.length === 1 ? 'graduado' : 'graduados'}</span>
        </div>
        {datos.cargando ? (
          <Cargando texto="Cargando graduados…" className="py-16" />
        ) : !lista.length ? (
          <EstadoVacio icono={Mail} className="m-4" titulo="No hay graduados en este grupo" descripcion="Probá con otro grupo o borrá la búsqueda." />
        ) : (
          <ul className="max-h-[620px] divide-y divide-borde overflow-y-auto">
            {lista.map((g) => (
              <FilaGraduado key={g.id} graduado={g} marcado={marcados.includes(g.id)} ocupado={datos.ocupadoId === g.id} copiado={copiadoId === g.id}
                alMarcar={() => alternarMarca(g.id)}
                alInvitar={() => datos.invitar(g)}
                alConfirmar={() => confirmarAsistencia(g)}
                alCorreo={() => setGraduadoCorreo(g)}
                alWhatsApp={() => window.open(`https://wa.me/?text=${encodeURIComponent(mensajeWhatsApp(g, ceremonia))}`, '_blank')}
                alCopiar={() => copiarEnlace(g)}
                alVerPortal={() => verPortal(g)}
                alFamiliares={() => setGraduadoFamiliares(g)} />
            ))}
          </ul>
        )}
      </div>

      {graduadoCorreo && <ModalCorreo graduado={graduadoCorreo} alCerrar={() => setGraduadoCorreo(null)} alGuardar={(correo) => datos.guardarCorreo(graduadoCorreo, correo)} />}
      {verCorreo && <ModalVistaPreviaCorreo graduadoEjemplo={graduados[0]} ceremonia={ceremonia} usuarioActual={usuario} onCerrar={() => setVerCorreo(false)} />}
      {envio && (
        <ModalDespachoMasivo graduados={envio.graduados} tipo={envio.tipo} onCerrar={() => setEnvio(null)}
          onCompletado={() => { setEnvio(null); setMarcados([]); datos.recargar() }} />
      )}
      {graduadoFamiliares && <ModalGestionPresencialGraduado egresado={graduadoFamiliares} onCerrar={() => setGraduadoFamiliares(null)} onActualizado={datos.recargar} />}
      {dialogoConfirmacion}
    </div>
  )
}
