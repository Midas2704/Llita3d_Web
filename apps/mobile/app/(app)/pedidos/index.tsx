import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "expo-router";
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { listarPedidos } from "../../../src/api/pedidos";
import { puedeGestionarPedidos } from "../../../src/api/auth";
import { EstadoBadge } from "../../../src/components/EstadoBadge";
import { RetryView } from "../../../src/components/RetryView";
import { SkeletonLista } from "../../../src/components/Skeleton";
import { useAuth } from "../../../src/context/AuthContext";
import { useDebounce } from "../../../src/hooks/useDebounce";
import { tiempoRelativo, formatoCLP } from "../../../src/lib/tiempo";
import type { EstadoPedido, Pedido } from "../../../src/types";
import { font, radius, spacing, type Colors } from "../../../src/theme/tokens";
import { useThemeColors } from "../../../src/theme/ThemeContext";

type Grupo = "TODOS" | "NUEVOS" | "EN_PROCESO" | "LISTOS" | "ENTREGADOS";

const ESTADOS_POR_GRUPO: Record<Exclude<Grupo, "TODOS">, EstadoPedido[]> = {
  NUEVOS: ["SOLICITADO", "EN_COTIZACION"],
  EN_PROCESO: [
    "COTIZADO",
    "PENDIENTE_PAGO",
    "PAGADO",
    "PAGADO_PARCIALMENTE",
    "PAGADO_COMPLETO",
    "EN_PRODUCCION",
  ],
  LISTOS: ["LISTO"],
  ENTREGADOS: ["ENTREGADO"],
};

const TABS: { clave: Grupo; etiqueta: string }[] = [
  { clave: "TODOS", etiqueta: "Todos" },
  { clave: "NUEVOS", etiqueta: "Nuevos" },
  { clave: "EN_PROCESO", etiqueta: "En proceso" },
  { clave: "LISTOS", etiqueta: "Listos" },
  { clave: "ENTREGADOS", etiqueta: "Entregados" },
];

export default function ListaPedidosScreen() {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const { usuario, cerrarSesion } = useAuth();
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [grupo, setGrupo] = useState<Grupo>("TODOS");
  const [busqueda, setBusqueda] = useState("");
  const busquedaDebounced = useDebounce(busqueda, 250);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const autorizado = usuario ? puedeGestionarPedidos(usuario.roles) : false;

  const cargar = useCallback(async () => {
    setError(null);
    try {
      const data = await listarPedidos();
      setPedidos(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los pedidos.");
    }
  }, []);

  useEffect(() => {
    if (!autorizado) return;
    cargar();
  }, [autorizado, cargar]);

  const onRefresh = async () => {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  };

  const pedidosFiltrados = useMemo(() => {
    if (!pedidos) return [];
    let lista = pedidos;
    if (grupo !== "TODOS") {
      const estados = ESTADOS_POR_GRUPO[grupo];
      lista = lista.filter((p) => estados.includes(p.estado));
    }
    const termino = busquedaDebounced.trim().toLowerCase();
    if (termino) {
      lista = lista.filter(
        (p) => p.referencia.toLowerCase().includes(termino) || p.clienteEmail.toLowerCase().includes(termino),
      );
    }
    return lista;
  }, [pedidos, grupo, busquedaDebounced]);

  if (!autorizado) {
    return (
      <View style={styles.centro}>
        <Ionicons name="lock-closed-outline" size={36} color={color.textMuted} />
        <Text style={styles.avisoTitulo}>Sin acceso a pedidos</Text>
        <Text style={styles.avisoTexto}>
          Tu cuenta ({usuario?.email}) no tiene un rol habilitado para gestionar pedidos desde la app
          (se necesita SUPERADMIN, COMERCIAL, ATENCION_CLIENTE o FINANZAS).
        </Text>
        <TouchableOpacity style={styles.botonSecundario} onPress={cerrarSesion}>
          <Text style={styles.botonSecundarioTexto}>Cerrar sesión</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (error && !pedidos) {
    return <RetryView mensaje={error} onReintentar={cargar} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.buscador}>
        <Ionicons name="search" size={16} color={color.textMuted} />
        <TextInput
          style={styles.inputBusqueda}
          placeholder="Buscar por número o cliente"
          placeholderTextColor={color.textFaint}
          value={busqueda}
          onChangeText={setBusqueda}
          autoCapitalize="none"
        />
        {busqueda ? (
          <TouchableOpacity onPress={() => setBusqueda("")}>
            <Ionicons name="close-circle" size={16} color={color.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtros}
        contentContainerStyle={{ gap: 8, paddingHorizontal: spacing.md }}
      >
        {TABS.map((tab) => (
          <FiltroChip
            key={tab.clave}
            activo={grupo === tab.clave}
            onPress={() => setGrupo(tab.clave)}
            etiqueta={tab.etiqueta}
          />
        ))}
      </ScrollView>

      {!pedidos ? (
        <SkeletonLista />
      ) : (
        <FlatList
          data={pedidosFiltrados}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: spacing.md, gap: 10, paddingBottom: 90 }}
          refreshControl={
            <RefreshControl refreshing={refrescando} onRefresh={onRefresh} tintColor={color.primary} />
          }
          ListEmptyComponent={
            <Text style={styles.vacio}>No hay pedidos{grupo !== "TODOS" ? " en este grupo" : ""}.</Text>
          }
          renderItem={({ item, index }) => (
            <Link href={`/(app)/pedidos/${item.id}`} asChild>
              <TouchableOpacity
                style={[
                  styles.tarjeta,
                  { backgroundColor: color.pastelRotation[index % color.pastelRotation.length] },
                ]}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.referencia}>{item.referencia}</Text>
                  <Text style={styles.producto} numberOfLines={1}>
                    {item.productoNombre} · x{item.cantidad}
                  </Text>
                  <Text style={styles.cliente}>{item.clienteEmail}</Text>
                  <View style={styles.filaMeta}>
                    <Text style={styles.monto}>{formatoCLP(item.total)}</Text>
                    <Text style={styles.tiempo}>{tiempoRelativo(item.creadoEn)}</Text>
                  </View>
                </View>
                <EstadoBadge estado={item.estado} />
              </TouchableOpacity>
            </Link>
          )}
        />
      )}

      <Link href="/(app)/pedidos/nuevo" asChild>
        <TouchableOpacity style={styles.fab} activeOpacity={0.85}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.fabTexto}>Nuevo pedido</Text>
        </TouchableOpacity>
      </Link>
    </View>
  );
}

function FiltroChip({
  activo,
  onPress,
  etiqueta,
}: {
  activo: boolean;
  onPress: () => void;
  etiqueta: string;
}) {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, activo && styles.chipActivo]}>
      <Text style={[styles.chipTexto, activo && styles.chipTextoActivo]}>{etiqueta}</Text>
    </TouchableOpacity>
  );
}

function crearEstilos(color: Colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: color.bg },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.sm },
  buscador: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: color.bgCard,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.border,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    paddingHorizontal: 12,
  },
  inputBusqueda: { flex: 1, paddingVertical: 10, color: color.text, fontFamily: font.regular, fontSize: 14 },
  filtros: { maxHeight: 48, marginTop: spacing.md },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: color.bgCard,
    borderWidth: 1,
    borderColor: color.border,
  },
  chipActivo: { backgroundColor: color.primary, borderColor: color.primary },
  chipTexto: { color: color.textMuted, fontFamily: font.semibold, fontSize: 13 },
  chipTextoActivo: { color: "#fff" },
  tarjeta: {
    backgroundColor: color.bgCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    padding: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  referencia: { fontFamily: font.bold, fontSize: 15, color: color.text },
  producto: { color: color.textMuted, fontFamily: font.regular, fontSize: 13 },
  cliente: { color: color.textFaint, fontSize: 12, fontFamily: font.regular },
  filaMeta: { flexDirection: "row", gap: 10, marginTop: 4 },
  monto: { color: color.primary, fontSize: 12, fontFamily: font.semibold },
  tiempo: { color: color.textFaint, fontSize: 12, fontFamily: font.regular },
  vacio: { textAlign: "center", color: color.textMuted, marginTop: 40, fontFamily: font.regular },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 20,
    backgroundColor: color.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  fabTexto: { color: "#fff", fontFamily: font.semibold },
  avisoTitulo: { fontSize: 18, fontFamily: font.semibold, color: color.text },
  avisoTexto: { textAlign: "center", color: color.textMuted, fontFamily: font.regular },
  botonSecundario: { marginTop: 12, paddingHorizontal: 16, paddingVertical: 10 },
  botonSecundarioTexto: { color: color.primary, fontFamily: font.semibold },
  });
}
