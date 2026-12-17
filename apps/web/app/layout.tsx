import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Llita 3D",
  description: "Impresión 3D — Azul Tech",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
