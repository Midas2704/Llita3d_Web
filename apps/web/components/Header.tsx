import Link from "next/link";

const links = [
  { href: "/catalogo", label: "Catálogo" },
  { href: "/portafolio", label: "Portafolio" },
  { href: "/cotizar", label: "Cotizar" },
  { href: "/contacto", label: "Contacto" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-black/10 bg-white/90 backdrop-blur dark:bg-neutral-950/90 dark:border-white/10">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Llita<span className="text-sky-600">.3D</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm font-medium">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-sky-600">
              {link.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/cotizar"
          className="hidden rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 sm:inline-block"
        >
          Pide tu cotización
        </Link>
      </div>
    </header>
  );
}
