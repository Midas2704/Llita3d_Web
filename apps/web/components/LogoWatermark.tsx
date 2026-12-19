import Image from "next/image";

// Marca de agua decorativa de fondo: el logo real de Llita.3D, grande y
// fijo en pantalla, siempre detrás del contenido. mix-blend-mode "screen"
// hace que el fondo azul oscuro del archivo se funda con el fondo del
// sitio y solo quede visible el brillo del isotipo y el texto.
//
// En mobile se usa "absolute" en vez de "fixed": la barra de direcciones
// del navegador cambia el alto del viewport al hacer scroll, y eso hace
// que un elemento "fixed inset-0" salte y se vea estirado/deformado en
// vertical. "absolute" lo ancla al <body> (que ya cubre min-h-full) y se
// desplaza junto con la página, sin ese salto.
//
// En desktop el header es "sticky" y queda siempre visible sobre el
// watermark. Si este se centrara en el viewport completo (inset-0), la
// mitad superior del isotipo queda muy arriba y el header la corta.
// md:top-20 desplaza el punto de centrado para que quede debajo del header.
export default function LogoWatermark() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden md:fixed md:inset-x-0 md:inset-y-auto md:top-20 md:bottom-0"
    >
      <Image
        src="/logo.jpg"
        alt=""
        width={1254}
        height={1254}
        className="h-[40rem] w-[40rem] opacity-[0.04] mix-blend-screen sm:h-[52rem] sm:w-[52rem]"
      />
    </div>
  );
}
