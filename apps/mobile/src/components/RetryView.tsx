import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { color, font, radius, spacing } from "../theme/tokens";

export function RetryView({
  mensaje = "No se pudo conectar con el servidor.",
  onReintentar,
}: {
  mensaje?: string;
  onReintentar: () => void;
}) {
  return (
    <View style={styles.container}>
      <Ionicons name="cloud-offline-outline" size={40} color={color.textMuted} />
      <Text style={styles.titulo}>Sin conexión</Text>
      <Text style={styles.mensaje}>{mensaje}</Text>
      <TouchableOpacity style={styles.boton} onPress={onReintentar}>
        <Ionicons name="refresh" size={16} color="#fff" />
        <Text style={styles.botonTexto}>Reintentar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm,
    backgroundColor: color.bg,
  },
  titulo: { color: color.text, fontFamily: font.semibold, fontSize: 17, marginTop: spacing.sm },
  mensaje: { color: color.textMuted, fontFamily: font.regular, fontSize: 14, textAlign: "center" },
  boton: {
    marginTop: spacing.md,
    backgroundColor: color.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  botonTexto: { color: "#fff", fontFamily: font.semibold, fontSize: 14 },
});
