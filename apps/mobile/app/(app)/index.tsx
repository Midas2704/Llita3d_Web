import { useCallback, useEffect, useMemo, useState } from "react";
import { router } from "expo-router";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { listarPedidos } from "../../src/api/pedidos";
import { puedeGestionarPedidos } from "../../src/api/auth";
import { useAuth } from "../../src/context/AuthContext";
import { RetryView } from "../../src/components/RetryView";
import { SkeletonTarjeta } from "../../src/components/Skeleton";
import { esHoy } from "../../src/lib/tiempo";
import type { Pedido } from "../../src/types";
import { font, radius, spacing, type Colors } from "../../src/theme/tokens";
import { useThemeColors } from "../../src/theme/ThemeContext";

export default function DashboardScreen() {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const { usuario } = useAuth();
  const autorizado = usuario ? puedeGestionarPedidos(usuario.roles) : false;
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const cargar = useCallback(async () => {
    if (!autorizado) return;
    setError(null);
    try {
      const data = await listarPedidos();
      setPedidos(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los pedidos.");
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

  const resumen = useMemo(() => {
    if (!pedidos) return null;
    return {
      nuevosHoy: pedidos.filter((p) => esHoy(p.creadoEn)).length,
      pendientesCotizar: pedidos.filter((p) => p.estado === "SOLICITADO" || p.estado === "EN_COTIZACION")
        .length,
      pagosPorConfirmar: pedidos.filter((p) => p.estado === "PENDIENTE_PAGO").length,
      enProduccion: pedidos.filter((p) => p.estado === "EN_PRODUCCION").length,
    };
  }, [pedidos]);

  if (!autorizado) {
    return (
      <View style={styles.centro}>
        <Ionicons name="lock-closed-outline" size={36} color={color.textMuted} />
        <Text style={styles.avisoTitulo}>Hola, {usuario?.fullName?.split(" ")[0] ?? usuario?.email}</Text>
        <Text style={styles.avisoTexto}>
          Tu cuenta no tiene acceso a la gestión de pedidos. Usa las pestañas de Taller o Inventario si tu
          rol las habilita.
        </Text>
      </View>
    );
  }

  if (error && !pedidos) {
    return <RetryView mensaje={error} onReintentar={cargar} />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={onRefresh} tintColor={color.primary} />}
    >
      <View>
        <Text style={styles.saludo}>Hola, {usuario?.fullName?.split(" ")[0] ?? usuario?.email}</Text>
        <Text style={styles.subtitulo}>Así está el día en Llita.3D</Text>
      </View>

      {!resumen ? (
        <View style={styles.grid}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonTarjeta key={i} alto={92} />
          ))}
        </View>
      ) : (
        <View style={styles.grid}>
          <TarjetaResumen
            indice={0}
            icono="sparkles"
            tono={color.primary}
            valor={resumen.nuevosHoy}
            etiqueta="Pedidos nuevos hoy"
            onPress={() => router.push("/(app)/pedidos")}
          />
          <TarjetaResumen
            indice={1}
            icono="document-text"
            tono={color.info}
            valor={resumen.pendientesCotizar}
            etiqueta="Por cotizar"
            onPress={() => router.push("/(app)/pedidos")}
          />
          <TarjetaResumen
            indice={2}
            icono="card"
            tono={color.warning}
            valor={resumen.pagosPorConfirmar}
            etiqueta="Pagos por confirmar"
            urgente={resumen.pagosPorConfirmar > 0}
            onPress={() => router.push("/(app)/pedidos")}
          />
          <TarjetaResumen
            indice={3}
            icono="construct"
            tono={color.violet}
            valor={resumen.enProduccion}
            etiqueta="En producción"
            onPress={() => router.push("/(app)/taller")}
          />
        </View>
      )}

      <TouchableOpacity style={styles.fab} onPress={() => router.push("/(app)/pedidos/nuevo")} activeOpacity={0.85}>
        <Ionicons name="add-circle" size={20} color="#fff" />
        <Text style={styles.fabTexto}>Crear pedido manual</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function TarjetaResumen({
  icono,
  tono,
  valor,
  etiqueta,
  urgente,
  onPress,
  indice,
}: {
  icono: keyof typeof Ionicons.glyphMap;
  tono: string;
  valor: number;
  etiqueta: string;
  urgente?: boolean;
  onPress: () => void;
  indice: number;
}) {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const fondoTarjeta = color.pastelRotation[indice % color.pastelRotation.length];
  return (
    <TouchableOpacity
      style={[styles.tarjeta, { backgroundColor: fondoTarjeta }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.iconoFondo, { backgroundColor: `${tono}22` }]}>
        <Ionicons name={icono} size={20} color={tono} />
      </View>
      <Text style={styles.valor}>{valor}</Text>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      {urgente ? <View style={styles.puntoUrgente} /> : null}
    </TouchableOpacity>
  );
}

function crearEstilos(color: Colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: color.bg },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.sm },
  saludo: { color: color.text, fontSize: 22, fontFamily: font.bold },
  subtitulo: { color: color.textMuted, fontSize: 14, fontFamily: font.regular, marginTop: 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  tarjeta: {
    width: "47%",
    backgroundColor: color.bgCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    padding: spacing.md,
    gap: 4,
  },
  iconoFondo: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  valor: { color: color.text, fontSize: 26, fontFamily: font.bold },
  etiqueta: { color: color.textMuted, fontSize: 12, fontFamily: font.medium },
  puntoUrgente: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: color.danger,
  },
  fab: {
    backgroundColor: color.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  fabTexto: { color: "#fff", fontFamily: font.semibold, fontSize: 15 },
  avisoTitulo: { color: color.text, fontSize: 18, fontFamily: font.semibold, textAlign: "center" },
  avisoTexto: { color: color.textMuted, textAlign: "center", fontFamily: font.regular },
  });
}
