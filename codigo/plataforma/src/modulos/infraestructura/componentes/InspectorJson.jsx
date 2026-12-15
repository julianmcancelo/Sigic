
export function InspectorJson({ datos }) {
  if (!datos || (typeof datos === 'object' && Object.keys(datos).length === 0)) {
    return (
      <div className="text-[11px] font-mono text-apagado italic p-3 bg-slate-900/90 rounded-xl border border-slate-800">
        Sin metadatos o parámetros adicionales en este evento
      </div>
    )
  }

  let contenido = ''
  try {
    contenido = typeof datos === 'string' ? JSON.stringify(JSON.parse(datos), null, 2) : JSON.stringify(datos, null, 2)
  } catch {
    contenido = String(datos)
  }

  // Resaltado de sintaxis con regex seguro para JSON
  const renderTokens = (jsonStr) => {
    return jsonStr.split('\n').map((linea, idx) => {
      // Reemplazo de claves, cadenas, números y booleanos
      const formateada = linea
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(
          /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?/g,
          (match) => {
            let cls = 'text-sky-300' // número
            if (/^"/.test(match)) {
              if (/:$/.test(match)) {
                cls = 'text-tenue font-semibold' // clave
              } else {
                cls = 'text-emerald-300' // cadena
              }
            } else if (/true|false/.test(match)) {
              cls = 'text-purple-300 font-bold' // booleano
            } else if (/null/.test(match)) {
              cls = 'text-rose-400 italic' // null
            }
            return `<span class="${cls}">${match}</span>`
          }
        )

      return (
        <div key={idx} className="table-row leading-relaxed">
          <span className="table-cell pr-3 text-right select-none text-texto-secundario text-[10px] font-mono w-6">
            {idx + 1}
          </span>
          <span
            className="table-cell whitespace-pre font-mono text-[11px]"
            dangerouslySetInnerHTML={{ __html: formateada }}
          />
        </div>
      )
    })
  }

  return (
    <div className="bg-slate-950 text-slate-100 rounded-xl p-3 border border-slate-800/80 font-mono text-xs overflow-x-auto shadow-inner max-h-60 overflow-y-auto">
      <div className="table w-full">{renderTokens(contenido)}</div>
    </div>
  )
}

/**
 * Botón con feedback al copiar al portapapeles
 */
