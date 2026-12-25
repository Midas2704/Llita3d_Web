import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "../../src/context/AuthContext";
import { font, radius, spacing, type Colors } from "../../src/theme/tokens";
import { TEMAS_DISPONIBLES, useTema, useThemeColors } from "../../src/theme/ThemeContext";

const ETIQUETA_ROL: Record<string, string> = {
  SUPERADMIN: "Superadministrador",
  COMERCIAL: "Comercial",
  ATENCION_CLIENTE: "Atención al cliente",
  CRM: "CRM",
  PRODUCCION: "Producción",
  INVENTARIO: "Inventario",
  FINANZAS: "Finanzas",
  LOGISTICA: "Logística",
  MARKETING: "Marketing",
};

export default function PerfilScreen() {
  const { usuario, cerrarSesion } = useAuth();
  const color = useThemeColors();
  const { tema, setTema } = useTema();
  const styles = crearEstilos(color);

  const confirmarSalida = () => {
    Alert.alert("Cerrar sesión", "¿Seguro que quieres salir de tu cuenta?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Salir",
        style: "destructive",
        onPress: async () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          await cerrarSesion();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <Ionicons name="person" size={32} color={color.primary} />
      </View>
      <Text style={styles.nombre}>{usuario?.fullName || usuario?.email}</Text>
      <Text style={styles.email}>{usuario?.email}</Text>

      <View style={styles.tarjetaRoles}>
        <Text style={styles.seccionTitulo}>Roles</Text>
        <View style={styles.listaRoles}>
          {usuario?.roles.map((rol) => (
            <View key={rol} style={styles.chipRol}>
              <Text style={styles.chipRolTexto}>{ETIQUETA_ROL[rol] ?? rol}</Text>
            </View>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={styles.botonMaquinas}
        onPress={() => router.push("/maquinas")}
        activeOpacity={0.85}
      >
        <Ionicons name="print-outline" size={18} color={color.text} />
        <Text style={styles.botonMaquinasTexto}>Configurar impresoras</Text>
        <Ionicons name="chevron-forward" size={18} color={color.textMuted} />
      </TouchableOpacity>

      <View style={styles.tarjetaTema}>
        <Text style={styles.seccionTitulo}>Tema</Text>
        <View style={styles.listaTemas}>
          {TEMAS_DISPONIBLES.map((opcion) => (
            <TouchableOpacity
              key={opcion.id}
              style={[styles.opcionTema, tema === opcion.id && styles.opcionTemaActiva]}
              activeOpacity={0.85}
              onPress={() => {
                Haptics.selectionAsync();
                setTema(opcion.id);
              }}
            >
              <View style={styles.previewTema}>
                {(opcion.id === "pastel" ? ["#FBD9E8", "#CFE8F7", "#D3F3E0", "#E3D6F7"] : ["#1B1B26"]).map(
                  (muestra, i) => (
                    <View key={i} style={[styles.muestraColor, { backgroundColor: muestra }]} />
                  ),
                )}
              </View>
              <Text
                style={[styles.opcionTemaTexto, tema === opcion.id && { color: color.primary, fontFamily: font.bold }]}
              >
                {opcion.etiqueta}
              </Text>
              {tema === opcion.id && <Ionicons name="checkmark-circle" size={18} color={color.primary} />}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity style={styles.botonSalir} onPress={confirmarSalida} activeOpacity={0.85}>
        <Ionicons name="log-out-outline" size={18} color={color.danger} />
        <Text style={styles.botonSalirTexto}>Cerrar sesión</Text>
      </TouchableOpacity>
    </View>
  );
}

function crearEstilos(color: Colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: color.bg, alignItems: "center", padding: spacing.xl, gap: spacing.sm },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: color.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.lg,
  },
  nombre: { color: color.text, fontFamily: font.bold, fontSize: 20, marginTop: spacing.sm },
  email: { color: color.textMuted, fontFamily: font.regular, fontSize: 14 },
  tarjetaRoles: {
    width: "100%",
    backgroundColor: color.bgCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    padding: spacing.lg,
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  seccionTitulo: { color: color.textMuted, fontFamily: font.semibold, fontSize: 13 },
  listaRoles: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chipRol: {
    backgroundColor: color.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipRolTexto: { color: color.primary, fontFamily: font.semibold, fontSize: 12 },
  botonMaquinas: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: color.bgCard,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    width: "100%",
    marginTop: spacing.xl,
  },
  botonMaquinasTexto: { color: color.text, fontFamily: font.semibold, flex: 1 },
  botonSalir: {
    marginTop: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: color.danger,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    width: "100%",
    justifyContent: "center",
  },
  botonSalirTexto: { color: color.danger, fontFamily: font.semibold },
  tarjetaTema: {
    width: "100%",
    backgroundColor: color.bgCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    padding: spacing.lg,
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  listaTemas: { gap: 8, marginTop: 4 },
  opcionTema: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  opcionTemaActiva: { borderColor: color.primary },
  previewTema: { flexDirection: "row" },
  muestraColor: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: -5,
    borderWidth: 1,
    borderColor: color.bgCard,
  },
  opcionTemaTexto: { flex: 1, color: color.text, fontFamily: font.medium, fontSize: 14 },
  });
}
