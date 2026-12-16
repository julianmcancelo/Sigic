'use client';

import dynamic from 'next/dynamic';

// Ruta de acceso administrativo directo
const AppClasico = dynamic(() => import('../../aplicacion/Aplicacion'), { ssr: false });

export default function PaginaAdminDirecto() {
  return <AppClasico />;
}
