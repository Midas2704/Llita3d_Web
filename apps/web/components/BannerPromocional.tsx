import type { MensajeBanner } from "@/lib/estadosMarketing";

// Cinta animada con los mensajes activos del banner promocional
// (/admin/banner), intercalados en bucle continuo. No se muestra nada si no
// hay ningún mensaje activo (Jefa controla esto desde el panel, sin tocar
// código). La lista se duplica para que la animación no salte al reiniciar.
export default function BannerPromocional({ mensajes }: { mensajes: MensajeBanner[] }) {
  if (mensajes.length === 0) return null;

  const textos = mensajes.map((m) => (m.icono ? `${m.icono} ${m.texto}` : m.texto));
  const secuencia = [...textos, ...textos];

  return (
    <div
      className="relative z-50 overflow-hidden bg-primary py-2 text-white"
      role="marquee"
      aria-label="Promociones vigentes"
    >
      <div className="animate-banner-scroll flex w-max items-center whitespace-nowrap text-sm font-semibold">
        {secuencia.map((texto, i) => (
          <span key={i} className="flex items-center gap-3 pr-10" aria-hidden={i >= textos.length}>
            <span>{texto}</span>
            <span className="text-white/50">•</span>
          </span>
        ))}
      </div>
    </div>
  );
}
