import Image from "next/image";

// Marca de agua decorativa de fondo: el logo real de Llita.3D, grande y
// fijo en pantalla (no se mueve al hacer scroll), siempre detrás del
// contenido. mix-blend-mode "screen" hace que el fondo azul oscuro del
// archivo se funda con el fondo del sitio y solo quede visible el brillo
// del isotipo y el texto.
export default function LogoWatermark() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 flex items-center justify-center overflow-hidden"
    >
      <Image
        src="/logo.jpg"
        alt=""
        width={1254}
        height={1254}
        className="h-[40rem] w-[40rem] opacity-30 mix-blend-screen sm:h-[52rem] sm:w-[52rem]"
      />
    </div>
  );
}
