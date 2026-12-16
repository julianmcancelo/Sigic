'use client';

import dynamic from 'next/dynamic';

// «Enviar un correo»: apartado propio del organizador para mandar un mensaje a muchos.
const EnviarCorreo = dynamic(() => import('@/modulos/enviar/EnviarCorreo').then((m) => m.EnviarCorreo), { ssr: false });

export default function PaginaEnviar() {
  return <EnviarCorreo independiente />;
}
