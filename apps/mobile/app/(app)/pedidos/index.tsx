import { useCallback, useEffect, useState } from "react";
import { Link, useNavigation } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { listarPedidos } from "../../../src/api/pedidos";
import { puedeGestionarPedidos } from "../../../src/api/auth";
import { EstadoBadge } from "../../../src/components/EstadoBadge";
import { useAuth } from "../../../src/context/AuthContext";
import { ESTADOS_PEDIDO, ETIQUETA_ESTADO, type EstadoPedido, type Pedido } from "../../../src/types";

export default function ListaPedidosScreen() {
  const { usuario, cerrarSesion } = useAuth();
  const navigation = useNavigation();
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [filtro, setFiltro] = useState<EstadoPedido | "TODOS">("TODOS");
  const [cargando, setCargando] = useState(true);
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
    if (!autorizado) {
      setCargando(false);
      return;
    }
    cargar().finally(() => setCargando(false));
  }, [autorizado, cargar]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={cerrarSesion} style={{ paddingHorizontal: 12 }}>
          <Text style={{ color: "#fff", fontWeight: "600" }}>Salir</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, cerrarSesion]);

  const onRefresh = async () => {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  };

  if (!autorizado) {
    return (
      <View style={styles.centro}>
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

  if (cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  const pedidosFiltrados =
    filtro === "TODOS" ? pedidos : pedidos.filter((pedido) => pedido.estado === filtro);

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtros} contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}>
        <FiltroChip activo={filtro === "TODOS"} onPress={() => setFiltro("TODOS")} etiqueta="Todos" />
        {ESTADOS_PEDIDO.map((estado) => (
          <FiltroChip
            key={estado}
            activo={filtro === estado}
            onPress={() => setFiltro(estado)}
            etiqueta={ETIQUETA_ESTADO[estado]}
          />
        ))}
      </ScrollView>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={pedidosFiltrados}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 12, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <Text style={styles.vacio}>No hay pedidos{filtro !== "TODOS" ? " en este estado" : ""}.</Text>
        }
        renderItem={({ item }) => (
          <Link href={`/(app)/pedidos/${item.id}`} asChild>
            <TouchableOpacity style={styles.tarjeta}>
              <View style={{ flex: 1 }}>
                <Text style={styles.referencia}>{item.referencia}</Text>
                <Text style={styles.producto} numberOfLines={1}>
                  {item.productoNombre} · x{item.cantidad}
                </Text>
                <Text style={styles.cliente}>{item.clienteEmail}</Text>
              </View>
              <EstadoBadge estado={item.estado} />
            </TouchableOpacity>
          </Link>
        )}
      />

      <Link href="/(app)/pedidos/nuevo" asChild>
        <TouchableOpacity style={styles.fab}>
          <Text style={styles.fabTexto}>+ Nuevo pedido</Text>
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
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, activo && styles.chipActivo]}
    >
      <Text style={[styles.chipTexto, activo && styles.chipTextoActivo]}>{etiqueta}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F1F5F9" },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  filtros: { maxHeight: 48, marginTop: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#E2E8F0",
  },
  chipActivo: { backgroundColor: "#2563EB" },
  chipTexto: { color: "#334155", fontWeight: "600", fontSize: 13 },
  chipTextoActivo: { color: "#fff" },
  tarjeta: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  referencia: { fontWeight: "700", fontSize: 15, color: "#0F172A" },
  producto: { color: "#475569", marginTop: 2 },
  cliente: { color: "#94A3B8", fontSize: 12, marginTop: 2 },
  vacio: { textAlign: "center", color: "#64748B", marginTop: 40 },
  error: { color: "#DC2626", textAlign: "center", marginTop: 8 },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 20,
    backgroundColor: "#2563EB",
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 14,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  fabTexto: { color: "#fff", fontWeight: "700" },
  avisoTitulo: { fontSize: 18, fontWeight: "700", color: "#0F172A" },
  avisoTexto: { textAlign: "center", color: "#475569" },
  botonSecundario: { marginTop: 12, paddingHorizontal: 16, paddingVertical: 10 },
  botonSecundarioTexto: { color: "#2563EB", fontWeight: "700" },
});
