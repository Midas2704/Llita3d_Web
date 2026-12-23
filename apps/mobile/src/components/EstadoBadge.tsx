import { StyleSheet, Text, View } from "react-native";
import { ETIQUETA_ESTADO, type EstadoPedido } from "../types";
import { color, font, radius } from "../theme/tokens";

const COLOR_POR_ESTADO: Record<EstadoPedido, string> = {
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

export function EstadoBadge({ estado, compacto }: { estado: EstadoPedido; compacto?: boolean }) {
  const tono = COLOR_POR_ESTADO[estado] ?? color.textMuted;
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

const styles = StyleSheet.create({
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
