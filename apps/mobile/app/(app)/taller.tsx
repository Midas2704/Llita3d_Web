import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { listarOrdenesTaller, type OrdenTaller } from "../../src/api/taller";
import { puedeVerTaller } from "../../src/api/auth";
import { useAuth } from "../../src/context/AuthContext";
import { RetryView } from "../../src/components/RetryView";
import { SkeletonLista } from "../../src/components/Skeleton";
import { formatoFecha } from "../../src/lib/tiempo";
import { font, radius, spacing, type Colors } from "../../src/theme/tokens";
import { useThemeColors } from "../../src/theme/ThemeContext";

const ESTADOS_ACTIVOS = ["EN_COLA", "IMPRIMIENDO"];

const ETIQUETA_ESTADO_TALLER: Record<string, string> = {
  EN_COLA: "En cola",
  IMPRIMIENDO: "Imprimiendo",
  TERMINADO: "Terminado",
  FALLIDO: "Fallido",
};

export default function TallerScreen() {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const { usuario } = useAuth();
  const autorizado = usuario ? puedeVerTaller(usuario.roles) : false;
  const [ordenes, setOrdenes] = useState<OrdenTaller[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const cargar = useCallback(async () => {
    if (!autorizado) return;
    setError(null);
    try {
      const todas = await listarOrdenesTaller();
      setOrdenes(todas.filter((o) => ESTADOS_ACTIVOS.includes(o.estado)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar el taller.");
    }
  }, [autorizado]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const onRefresh = async () => {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  };

  if (!autorizado) {
    return (
      <View style={styles.centro}>
        <Ionicons name="lock-closed-outline" size={36} color={color.textMuted} />
        <Text style={styles.avisoTitulo}>Sin acceso a taller</Text>
        <Text style={styles.avisoTexto}>Se necesita el rol SUPERADMIN o PRODUCCION para ver el taller.</Text>
      </View>
    );
  }

  if (error && !ordenes) {
    return <RetryView mensaje={error} onReintentar={cargar} />;
  }

  if (!ordenes) {
    return <SkeletonLista filas={5} />;
  }

  return (
    <FlatList
      style={styles.container}
      data={ordenes}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: spacing.md, gap: 10 }}
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={onRefresh} tintColor={color.primary} />}
      ListEmptyComponent={<Text style={styles.vacio}>No hay órdenes activas en el taller.</Text>}
      renderItem={({ item }) => (
        <View style={styles.tarjeta}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nombre}>{item.productoNombre}</Text>
            {item.pedidoReferencia ? <Text style={styles.detalle}>{item.pedidoReferencia}</Text> : null}
            <Text style={styles.detalle}>
              {item.impresora ?? "Sin impresora asignada"}
              {item.tiempoEstimadoHoras ? ` · ~${item.tiempoEstimadoHoras}h` : ""}
            </Text>
            {item.fechaEntregaEstimada ? (
              <Text style={styles.detalle}>Entrega: {formatoFecha(item.fechaEntregaEstimada)}</Text>
            ) : null}
          </View>
          <View
            style={[
              styles.badge,
              item.estado === "IMPRIMIENDO" ? styles.badgeImprimiendo : styles.badgeEnCola,
            ]}
          >
            <Text style={styles.badgeTexto}>{ETIQUETA_ESTADO_TALLER[item.estado] ?? item.estado}</Text>
          </View>
        </View>
      )}
    />
  );
}

function crearEstilos(color: Colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: color.bg },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.sm },
  avisoTitulo: { fontSize: 18, fontFamily: font.semibold, color: color.text },
  avisoTexto: { textAlign: "center", color: color.textMuted, fontFamily: font.regular },
  vacio: { textAlign: "center", color: color.textMuted, marginTop: 40, fontFamily: font.regular },
  tarjeta: {
    backgroundColor: color.bgCard,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.border,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  nombre: { color: color.text, fontFamily: font.semibold, fontSize: 14 },
  detalle: { color: color.textMuted, fontFamily: font.regular, fontSize: 12, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill },
  badgeEnCola: { backgroundColor: color.infoSoft },
  badgeImprimiendo: { backgroundColor: color.violetSoft },
  badgeTexto: { color: color.text, fontFamily: font.semibold, fontSize: 12 },
  });
}
