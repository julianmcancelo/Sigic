'use client';

import dynamic from 'next/dynamic';

const RestablecerContrasena = dynamic(() => import('@/modulos/acceso/RestablecerContrasena').then(modulo => modulo.RestablecerContrasena), { ssr: false });

export default function PaginaRestablecerContrasena() {
  return <RestablecerContrasena />;
}
