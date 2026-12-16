import React, { useState, useEffect } from 'react';
import { PlanoSala } from '@/compartido/componentes/PlanoSala'
import { BASE_API } from '@/cliente/api/base'
import { obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'
import '@/compartido/componentes/mapa-asientos.css'

const LEYENDA = [
  { rol: 'egresado', color: 'bg-blue-600', label: 'Azul (Egresados)' },
  { rol: 'acompanante', color: 'bg-emerald-600', label: 'Verde (Acompañantes)' },
  { rol: 'ocupado', color: 'bg-red-600', label: 'Rojo (Ocupado)' },
  { rol: 'disponible', color: 'bg-suave border border-borde', label: 'Gris Claro (Libre)' },
  { rol: 'bloqueado', color: 'bg-primario', label: 'Gris Oscuro (Reservado/Bloqueado)' },
  { rol: 'discapacitado', color: 'bg-purple-600', label: 'Violeta (Asiento preferencial)' },
];

export function SeleccionAsientos({
  ceremoniaId,
  nivel: nivelProp,
  setNivel: setNivelProp,
  zoom: zoomProp,
  estructura: estructuraProp,
  mapaRoles: mapaRolesProp,
  seleccionados: seleccionadosProp,
  setSeleccionados: setSeleccionadosProp,
  onSeleccionChange,
  maxSeleccion = 1,
  onConfirmar,
  estaCargando = false,
  onAsientoClick,
  compacto = false,
  datosPorAsiento = {},
  ajustarAlAncho = true
}) {
  const [nivelLocal, setNivelLocal] = useState('baja');
  const [zoomLocal] = useState(1);
  const [estructuraLocal, setEstructuraLocal] = useState({
    baja: { filas: 8, asientos: 16 },
    alta: { filas: 6, asientos: 20 }
  });
  const [mapaRolesLocal, setMapaRolesLocal] = useState({});
  const [seleccionadosLocal, setSeleccionadosLocal] = useState([]);
  const [cargando, setCargando] = useState(false);

  // Determinar qué valores usar (Prop o Local)
  const nivel = nivelProp || nivelLocal;
  const setNivel = setNivelProp || setNivelLocal;
  const zoom = zoomProp || zoomLocal;
  const estructura = estructuraProp || estructuraLocal;
  const mapaRoles = mapaRolesProp || mapaRolesLocal;
  const seleccionados = seleccionadosProp || seleccionadosLocal;
  const setSeleccionados = setSeleccionadosProp || setSeleccionadosLocal;

  // Modo autónomo: sin estructura por props, carga la configuración real del
  // anfiteatro. Si tampoco recibe ceremoniaId, usa la ceremonia activa (antes
  // este caso quedaba con la grilla por defecto y sin roles).
  useEffect(() => {
    if (estructuraProp && mapaRolesProp) return;

    let cancelado = false;

    async function cargarMapa() {
      setCargando(true);
      try {
        let id = ceremoniaId;
        if (!id) {
          const activa = await obtenerCeremoniaActiva();
          id = activa?.id;
        }
        if (!id || cancelado) return;

        const res = await fetch(`${BASE_API}/configuracion/anfiteatro/estructura/${id}`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelado) return;
        if (data.estructura) setEstructuraLocal(data.estructura);
        if (data.mapaRoles) setMapaRolesLocal(data.mapaRoles);
      } catch (err) {
        console.error('Error cargando mapa:', err);
      } finally {
        if (!cancelado) setCargando(false);
      }
    }

    cargarMapa();
    return () => { cancelado = true; };
  }, [estructuraProp, mapaRolesProp, ceremoniaId]);

  useEffect(() => {
    if (onSeleccionChange) onSeleccionChange(seleccionados);
  }, [seleccionados]);

  const manejarClickAsiento = (id) => {
    if (onAsientoClick) {
      onAsientoClick(id);
      return;
    }

    const rol = mapaRoles[id] || 'disponible';
    if (rol !== 'disponible') return;

    if (seleccionados.includes(id)) {
      setSeleccionados(seleccionados.filter(s => s !== id));
    } else if (seleccionados.length < maxSeleccion) {
      setSeleccionados([...seleccionados, id]);
    }
  };

  if (cargando || !estructura) return <div className="p-20 text-center text-tenue font-bold animate-pulse">Cargando Mapa...</div>;

  // El plano dibuja la forma real de la sala (filas de distinto largo,
  // pasillos y curva). Si la pantalla no maneja la planta, el plano muestra
  // sus propias pestañas «Platea baja / Pullman».
  return (
    <div className={`flex flex-col items-center w-full max-w-full ${compacto ? 'gap-2' : 'gap-4'}`}>
      <PlanoSala
        estructura={estructura}
        mapaRoles={mapaRoles}
        seleccionados={seleccionados}
        alTocar={manejarClickAsiento}
        zoom={zoom}
        nivel={nivel}
        alCambiarNivel={setNivel}
        mostrarNiveles={!nivelProp}
        limite={!onAsientoClick && maxSeleccion > 0 ? maxSeleccion : undefined}
        datosPorAsiento={datosPorAsiento}
        ajustarAlAncho={ajustarAlAncho}
      />

      {/* Leyenda */}
      {!compacto && (
        <div className="mt-8 flex flex-wrap justify-center gap-8 border-t border-borde pt-8 w-full max-w-3xl">
          {LEYENDA.map(item => (
            <div key={item.rol} className="flex items-center gap-3 group/item">
              <div className={`w-4 h-4 rounded-lg ${item.color} shadow-sm group-hover/item:scale-110 transition-transform`}></div>
              <span className="text-[10px] font-black uppercase text-tenue tracking-widest">{item.label}</span>
            </div>
          ))}
        </div>
      )}

      {onConfirmar && !estaCargando && (
        <button
          onClick={() => onConfirmar(seleccionados)}
          disabled={seleccionados.length < maxSeleccion}
          className="mt-8 bg-sky-500 text-white px-12 py-5 rounded-[24px] font-black text-xs uppercase tracking-widest shadow-2xl shadow-sky-500/40 hover:bg-sky-600 transition-all active:scale-95 disabled:opacity-30"
        >
          Confirmar Reserva de {seleccionados.length} Ubicaciones
        </button>
      )}
    </div>
  );
}
