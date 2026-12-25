import { Linking } from "react-native";

export function abrirWhatsApp(telefono: string, mensaje?: string): void {
  const limpio = telefono.replace(/[^\d+]/g, "").replace(/^\+/, "");
  const url = `https://wa.me/${limpio}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ""}`;
  Linking.openURL(url).catch(() => {
    // Si no hay WhatsApp instalado o la URL falla, no hacemos nada más:
    // no hay una alternativa razonable para abrir un chat en el sandbox.
  });
}
