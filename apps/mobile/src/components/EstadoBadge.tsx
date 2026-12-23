import { StyleSheet, Text, View } from "react-native";
import { ETIQUETA_ESTADO, type EstadoPedido } from "../types";

const COLOR_POR_GRUPO: Record<string, string> = {
  SOLICITADO: "#64748B",
  EN_COTIZACION: "#64748B",
  COTIZADO: "#2563EB",
  RECHAZADO: "#DC2626",
  PENDIENTE_PAGO: "#D97706",
  PAGADO: "#059669",
  PAGADO_PARCIALMENTE: "#D97706",
  PAGADO_COMPLETO: "#059669",
  EN_PRODUCCION: "#7C3AED",
  LISTO: "#0EA5E9",
  ENTREGADO: "#16A34A",
  CANCELADO: "#DC2626",
};

export function EstadoBadge({ estado }: { estado: EstadoPedido }) {
  const color = COLOR_POR_GRUPO[estado] ?? "#64748B";
  return (
    <View style={[styles.badge, { backgroundColor: `${color}1A`, borderColor: color }]}>
      <Text style={[styles.texto, { color }]}>{ETIQUETA_ESTADO[estado]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  texto: {
    fontSize: 12,
    fontWeight: "600",
  },
});
