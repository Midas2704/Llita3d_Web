// Ilustración del Hero: el isotipo de Llita.3D (hexágono con sus dos capas
// tipo chevron) imprimiéndose bajo la boquilla, capa por capa. CSS puro
// (transform/opacity + stroke-dashoffset, @keyframes en globals.css) en vez
// de JS: es una animación predeterminada, corre en el compositor y no
// compite por el hilo principal con el resto del Hero cargando. Respeta
// prefers-reduced-motion (el isotipo queda estático, ya armado). Solo se
// muestra en pantallas grandes (el Hero ya es sólido sin ella).
export default function PrintIllustration() {
  return (
    <div className="relative mx-auto hidden aspect-square w-full max-w-md items-center justify-center rounded-3xl border border-border bg-surface/40 p-8 backdrop-blur-xl lg:flex">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-8 rounded-full bg-primary/15 blur-3xl"
      />

      <svg
        viewBox="0 0 220 220"
        className="print-illustration relative h-full w-full"
        aria-hidden
      >
        {/* boquilla: desciende, imprime, vuelve a subir */}
        <g className="print-nozzle" style={{ transformOrigin: "110px 46px" }}>
          <rect x="97" y="16" width="26" height="30" rx="7" fill="hsl(var(--foreground))" />
          <path d="M100 46 L120 46 L110 62 Z" fill="hsl(var(--foreground))" />
          <circle cx="110" cy="68" r="2.4" fill="hsl(var(--primary))" />
        </g>

        {/* isotipo: contorno + capas, se desvanece junto antes de repetir el ciclo */}
        <g className="print-piece">
          <path
            className="print-hex"
            d="M110 20 L180 55 L180 165 L110 200 L40 165 L40 55 Z"
            fill="none"
            stroke="hsl(var(--border-strong))"
            strokeWidth="6"
            strokeLinejoin="round"
          />

          <path
            className="print-chevron-bottom"
            d="M48 152 L110 180 L172 152"
            fill="none"
            stroke="hsl(var(--border-strong))"
            strokeWidth="24"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transformOrigin: "110px 166px" }}
          />

          <path
            className="print-chevron-top"
            d="M54 112 L110 140 L166 112"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="24"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transformOrigin: "110px 126px" }}
          />
        </g>

        {/* base de impresión */}
        <rect x="20" y="196" width="180" height="6" rx="3" fill="hsl(var(--border-strong))" />
      </svg>
    </div>
  );
}
