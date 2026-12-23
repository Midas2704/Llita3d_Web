import { PenTool, Printer, Sparkles } from "lucide-react";

const PASOS = [
  {
    icono: PenTool,
    titulo: "Diseño",
    texto: "Preparamos o ajustamos el modelo 3D según tus medidas, colores y personalización.",
  },
  {
    icono: Printer,
    titulo: "Impresión",
    texto: "Imprimimos la pieza en nuestras Bambu Lab A1 con el filamento que elegiste.",
  },
  {
    icono: Sparkles,
    titulo: "Acabado",
    texto: "Revisamos, limpiamos soportes y damos el acabado final antes de entregarla.",
  },
];

// Timeline visual del proceso de fabricación, usado en la ficha de producto
// para transmitir confianza sobre cómo se hace cada pieza.
export default function ProcesoFabricacion() {
  return (
    <div className="mt-8 rounded-xl border border-border bg-surface p-5">
      <p className="font-semibold">Cómo se hace</p>
      <div className="relative mt-5 grid gap-6 sm:grid-cols-3">
        <div
          aria-hidden
          className="absolute left-0 right-0 top-5 hidden h-px bg-border sm:block"
          style={{ marginLeft: "12.5%", marginRight: "12.5%" }}
        />
        {PASOS.map(({ icono: Icono, titulo, texto }, i) => (
          <div key={titulo} className="relative flex flex-col items-center text-center sm:items-start sm:text-left">
            <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Icono size={18} aria-hidden />
            </span>
            <p className="mt-3 text-sm font-semibold">
              {i + 1}. {titulo}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{texto}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
