'use client';

import dynamic from 'next/dynamic';

// Sólo en el navegador: el catálogo lee el tema (clase `dark`) al iniciar.
const CatalogoDiseno = dynamic(() => import('./CatalogoDiseno').then((m) => m.CatalogoDiseno), { ssr: false });

export default function PaginaDiseno() {
  return <CatalogoDiseno />;
}
