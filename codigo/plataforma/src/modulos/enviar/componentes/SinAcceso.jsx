import { Lock } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

const TEXTOS = {
  'sin-sesion': ['Primero entrá a SiGIC', 'Iniciá sesión con tu cuenta y volvé a esta página.'],
  'sin-permiso': ['Este apartado no está habilitado para tu cuenta', 'Sólo quien organiza los envíos puede mandar correos a todos.'],
  error: ['No pudimos abrir esta página', 'Revisá la conexión y probá de nuevo.'],
}

export function SinAcceso({ estado }) {
  const [titulo, detalle] = TEXTOS[estado] || TEXTOS.error
  return (
    <div className="mx-auto max-w-md rounded-tarjeta border border-borde bg-superficie p-8 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-suave text-acento"><Lock size={22} /></span>
      <h1 className="mt-4 text-lg font-black text-texto">{titulo}</h1>
      <p className="mt-1 text-sm text-apagado">{detalle}</p>
      <Boton variante="primario" className="mt-6" onClick={() => { window.location.href = '/' }}>Ir a SiGIC</Boton>
    </div>
  )
}
