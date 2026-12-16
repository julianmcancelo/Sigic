import { MoreHorizontal, BadgeCheck, Phone, Link2, CreditCard, Trash2 } from 'lucide-react'
import { MenuDesplegable } from '@/compartido/diseno/componentes/MenuDesplegable'
import { origenPortalGraduados } from '@/servidor/origen/origen-graduados'
import { esRechazado } from '@/modulos/graduados/datos/estados'

function enlaceWhatsapp(graduado) {
  const texto = `Hola ${graduado.nombre}, te enviamos el enlace institucional oficial para gestionar tu asistencia y acompanantes al Acto de Colacion SiGIC:\n${origenPortalGraduados()}/login-graduado?token=${graduado.token_acceso || ''}`
  return `https://wa.me/?text=${encodeURIComponent(texto)}`
}

const CLASE_OPCION = 'flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold cursor-pointer disabled:opacity-40'

/**
 * Menú «…» con las acciones secundarias de un graduado.
 * El menú se abre solo hacia donde haya lugar (abajo o arriba), por encima de tablas y tarjetas.
 * acciones: { verificar, enlace, credencial, eliminar } y verificando (id en curso).
 */
export function MenuAccionesGraduado({ graduado, acciones, verificando }) {
  const rechazado = esRechazado(graduado)
  return (
    <MenuDesplegable
      ancho={192}
      etiqueta="Más acciones"
      boton={({ alternar, ref, ariaProps }) => (
        <button type="button" ref={ref} onClick={alternar} {...ariaProps} className="grid h-8 w-8 cursor-pointer place-items-center rounded-xl text-tenue transition hover:bg-entrada hover:text-texto">
          <MoreHorizontal size={16} />
        </button>
      )}
    >
      {!rechazado && !graduado.identidad_corrobada_en && (
        <button type="button" onClick={() => acciones.verificar(graduado)} disabled={verificando === graduado.id} className={`${CLASE_OPCION} text-exito hover:bg-exito-suave`}>
          <BadgeCheck size={14} /> Verificar datos
        </button>
      )}
      {!rechazado && (
        <a href={enlaceWhatsapp(graduado)} target="_blank" rel="noopener noreferrer" className={`${CLASE_OPCION} text-exito hover:bg-exito-suave`}>
          <Phone size={14} /> WhatsApp directo
        </a>
      )}
      {!rechazado && (
        <button type="button" onClick={() => acciones.enlace(graduado)} className={`${CLASE_OPCION} text-texto-secundario hover:bg-entrada`}>
          <Link2 size={14} /> Enlace de acceso
        </button>
      )}
      {!rechazado && (
        <button type="button" onClick={() => acciones.credencial(graduado)} className={`${CLASE_OPCION} text-texto-secundario hover:bg-entrada`}>
          <CreditCard size={14} /> Ver credencial
        </button>
      )}
      <button type="button" onClick={() => acciones.eliminar(graduado.id)} className={`${CLASE_OPCION} text-peligro hover:bg-peligro-suave`}>
        <Trash2 size={14} /> Eliminar
      </button>
    </MenuDesplegable>
  )
}
