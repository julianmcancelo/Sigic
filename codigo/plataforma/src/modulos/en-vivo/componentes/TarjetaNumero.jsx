/** Un número grande con su explicación. tono: clases del círculo del ícono. */
export function TarjetaNumero({ icono: Icono, titulo, valor, detalle, tono }) {
  return (
    <article className="rounded-tarjeta border border-borde bg-superficie p-4 shadow-tarjeta">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 text-sm font-bold text-apagado">{titulo}</p>
          <p className="m-0 mt-1 text-3xl font-black tabular-nums text-texto">{valor}</p>
        </div>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-control ${tono}`}><Icono size={20} aria-hidden="true" /></span>
      </div>
      <p className="m-0 mt-2 text-sm text-texto-secundario">{detalle}</p>
    </article>
  )
}
