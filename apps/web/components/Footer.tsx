import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-black/10 bg-neutral-50 dark:bg-neutral-900 dark:border-white/10">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-neutral-600 dark:text-neutral-400">
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <p className="font-bold text-neutral-900 dark:text-neutral-100">Llita.3D</p>
            <p className="mt-2">Impresión 3D personalizada: medallas, trofeos, llaveros y más.</p>
          </div>
          <div>
            <p className="font-semibold text-neutral-900 dark:text-neutral-100">Navegación</p>
            <ul className="mt-2 space-y-1">
              <li><Link href="/catalogo" className="hover:text-sky-600">Catálogo</Link></li>
              <li><Link href="/portafolio" className="hover:text-sky-600">Portafolio</Link></li>
              <li><Link href="/cotizar" className="hover:text-sky-600">Cotizar</Link></li>
              <li><Link href="/contacto" className="hover:text-sky-600">Contacto</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-neutral-900 dark:text-neutral-100">Contacto</p>
            <ul className="mt-2 space-y-1">
              <li>Instagram: @llita.3d (dato de ejemplo)</li>
              <li>WhatsApp: +56 9 0000 0000 (dato de ejemplo)</li>
              <li>hola@llita3d.cl (dato de ejemplo)</li>
            </ul>
          </div>
        </div>
        <p className="mt-8 text-xs text-neutral-400">
          © Llita.3D. Datos de contacto de ejemplo, pendientes de confirmar.
        </p>
      </div>
    </footer>
  );
}
