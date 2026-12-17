// Marca de agua decorativa de fondo: el isotipo de Llita.3D muy grande y
// semitransparente, con el mismo efecto de luz/glow azul que el resto del
// sitio. Fijo en pantalla (no se mueve al hacer scroll) y siempre detrás
// del contenido.
export default function LogoWatermark() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <svg
        viewBox="0 0 32 32"
        className="absolute -right-24 -top-24 h-[34rem] w-[34rem] opacity-[0.07] blur-[1px] sm:h-[42rem] sm:w-[42rem]"
        style={{ filter: "drop-shadow(0 0 60px hsl(var(--primary) / 0.5))" }}
      >
        <path
          d="M16 1 L30 8.5 V23.5 L16 31 L2 23.5 V8.5 Z"
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path
          d="M16 1 V16 M16 16 L30 8.5 M16 16 L2 8.5 M16 16 V31"
          stroke="hsl(var(--primary))"
          strokeWidth="0.6"
          strokeLinecap="round"
        />
      </svg>

      <span
        aria-hidden
        className="absolute -bottom-10 -left-10 select-none whitespace-nowrap text-[13rem] font-extrabold leading-none tracking-tight opacity-[0.05] sm:text-[18rem]"
        style={{
          color: "hsl(var(--primary))",
          filter: "drop-shadow(0 0 40px hsl(var(--primary) / 0.45))",
        }}
      >
        Llita.3D
      </span>
    </div>
  );
}
