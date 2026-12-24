import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { listarInventario, type ItemInventario } from "../../src/api/inventario";
import { puedeVerInventario } from "../../src/api/auth";
import { useAuth } from "../../src/context/AuthContext";
import { RetryView } from "../../src/components/RetryView";
import { SkeletonLista } from "../../src/components/Skeleton";
import { font, radius, spacing, type Colors } from "../../src/theme/tokens";
import { useThemeColors } from "../../src/theme/ThemeContext";

export default function InventarioScreen() {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const { usuario } = useAuth();
  const autorizado = usuario ? puedeVerInventario(usuario.roles) : false;
  const [items, setItems] = useState<ItemInventario[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const cargar = useCallback(async () => {
    if (!autorizado) return;
    setError(null);
    try {
      setItems(await listarInventario());
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar el inventario.");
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
        <Text style={styles.avisoTitulo}>Sin acceso a inventario</Text>
        <Text style={styles.avisoTexto}>
          Se necesita el rol SUPERADMIN, PRODUCCION o INVENTARIO para ver el stock de filamentos.
        </Text>
      </View>
    );
  }

  if (error && !items) {
    return <RetryView mensaje={error} onReintentar={cargar} />;
  }

  if (!items) {
    return <SkeletonLista filas={5} />;
  }

  return (
    <FlatList
      style={styles.container}
      data={items}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: spacing.md, gap: 10 }}
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={onRefresh} tintColor={color.primary} />}
      ListEmptyComponent={<Text style={styles.vacio}>No hay filamentos registrados.</Text>}
      renderItem={({ item }) => {
        const bajoStock = item.cantidadGramos <= item.stockMinimoGramos;
        return (
          <View style={[styles.tarjeta, bajoStock && styles.tarjetaAlerta]}>
            <View style={[styles.swatch, { backgroundColor: item.colorHex || color.border }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.nombre}>
                {item.nombre} · {item.color}
              </Text>
              <Text style={styles.detalle}>
                {item.marca} · {item.material}
              </Text>
              <Text style={[styles.gramos, bajoStock && styles.gramosAlerta]}>
                {Math.round(item.cantidadGramos)} g disponibles (mínimo {Math.round(item.stockMinimoGramos)} g)
              </Text>
            </View>
            {bajoStock ? <Ionicons name="warning" size={20} color={color.danger} /> : null}
          </View>
        );
      }}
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
    gap: 12,
  },
  tarjetaAlerta: { borderColor: color.danger },
  swatch: { width: 28, height: 28, borderRadius: radius.sm, borderWidth: 1, borderColor: color.border },
  nombre: { color: color.text, fontFamily: font.semibold, fontSize: 14 },
  detalle: { color: color.textMuted, fontFamily: font.regular, fontSize: 12 },
  gramos: { color: color.textMuted, fontFamily: font.medium, fontSize: 12, marginTop: 4 },
  gramosAlerta: { color: color.danger, fontFamily: font.semibold },
  });
}
