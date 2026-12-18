import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LogoWatermark from "@/components/LogoWatermark";
import WhatsAppButton from "@/components/WhatsAppButton";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Llita.3D — Impresión 3D personalizada",
  description:
    "Medallas, trofeos, llaveros, pins y merchandising personalizado con impresión 3D. Cotiza tu proyecto con Llita.3D.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL" className={`h-full antialiased ${inter.variable}`}>
      <body className="site-background flex min-h-full flex-col font-sans text-foreground">
        <LogoWatermark />
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <WhatsAppButton />
      </body>
    </html>
  );
}
