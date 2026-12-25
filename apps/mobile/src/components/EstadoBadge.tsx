import { StyleSheet, Text, View } from "react-native";
import { ETIQUETA_ESTADO, type EstadoPedido } from "../types";
import { font, radius, type Colors } from "../theme/tokens";
import { useThemeColors } from "../theme/ThemeContext";

function colorPorEstado(color: Colors, estado: EstadoPedido): string {
  const mapa: Record<EstadoPedido, string> = {
    SOLICITADO: color.textMuted,
    EN_COTIZACION: color.info,
    COTIZADO: color.primary,
    RECHAZADO: color.danger,
    PENDIENTE_PAGO: color.warning,
    PAGADO: color.success,
    PAGADO_PARCIALMENTE: color.warning,
    PAGADO_COMPLETO: color.success,
    EN_PRODUCCION: color.violet,
    LISTO: color.info,
    ENTREGADO: color.success,
    CANCELADO: color.danger,
  };
  return mapa[estado] ?? color.textMuted;
}

export function EstadoBadge({ estado, compacto }: { estado: EstadoPedido; compacto?: boolean }) {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const tono = colorPorEstado(color, estado);
  return (
    <View
      style={[
        styles.badge,
        compacto && styles.badgeCompacto,
        { backgroundColor: `${tono}22`, borderColor: tono },
      ]}
    >
      <Text style={[styles.texto, { color: tono }]}>{ETIQUETA_ESTADO[estado]}</Text>
    </View>
  );
}

function crearEstilos(color: Colors) {
  return StyleSheet.create({
    badge: {
      alignSelf: "flex-start",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radius.pill,
      borderWidth: 1,
    },
    badgeCompacto: { paddingHorizontal: 8, paddingVertical: 2 },
    texto: { fontSize: 12, fontFamily: font.semibold },
  });
}
