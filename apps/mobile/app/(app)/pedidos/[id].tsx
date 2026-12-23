import { useCallback, useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { actualizarEstadoPedido, obtenerPedido } from "../../../src/api/pedidos";
import { EstadoBadge } from "../../../src/components/EstadoBadge";
import { ESTADOS_PEDIDO, ETIQUETA_ESTADO, type EstadoPedido, type Pedido } from "../../../src/types";

function formatoCLP(valor: number | null): string {
  if (valor === null) return "Sin definir";
  return `$${Math.round(valor).toLocaleString("es-CL")}`;
}

function formatoFecha(iso: string): string {
  return new Date(iso).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" });
}

export default function DetallePedidoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [estadoNuevo, setEstadoNuevo] = useState<EstadoPedido>("SOLICITADO");
  const [totalTexto, setTotalTexto] = useState("");
  const [nota, setNota] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const data = await obtenerPedido(id);
      setPedido(data);
      setEstadoNuevo(data.estado);
      setTotalTexto(data.total !== null ? String(data.total) : "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar el pedido.");
    }
  }, [id]);

  useEffect(() => {
    cargar().finally(() => setCargando(false));
  }, [cargar]);

  const abrirCambioEstado = () => {
    if (!pedido) return;
    setEstadoNuevo(pedido.estado);
    setTotalTexto(pedido.total !== null ? String(pedido.total) : "");
    setNota("");
    setModalVisible(true);
  };

  const confirmarCambioEstado = async () => {
    if (!pedido) return;
    const requiereTotal = estadoNuevo === "COTIZADO" && pedido.total === null;
    const totalNumero = totalTexto.trim() ? Number(totalTexto) : undefined;
    if (requiereTotal && (totalNumero === undefined || Number.isNaN(totalNumero))) {
      Alert.alert("Falta el total", "Para cotizar un pedido primero debes indicar el total en pesos.");
      return;
    }
    setGuardando(true);
    try {
      const actualizado = await actualizarEstadoPedido(pedido.id, {
        estado: estadoNuevo,
        total: totalNumero !== undefined && !Number.isNaN(totalNumero) ? totalNumero : undefined,
        nota: nota.trim() || undefined,
      });
      setPedido(actualizado);
      setModalVisible(false);
    } catch (err) {
      Alert.alert("No se pudo actualizar", err instanceof Error ? err.message : "Intenta de nuevo.");
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  if (error || !pedido) {
    return (
      <View style={styles.centro}>
        <Text style={styles.error}>{error ?? "Pedido no encontrado."}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={styles.encabezado}>
        <View style={{ flex: 1 }}>
          <Text style={styles.referencia}>{pedido.referencia}</Text>
          <Text style={styles.cliente}>{pedido.clienteEmail}</Text>
        </View>
        <EstadoBadge estado={pedido.estado} />
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.seccionTitulo}>Producto</Text>
        <Text style={styles.texto}>{pedido.productoNombre}</Text>
        <Text style={styles.textoSecundario}>Cantidad: {pedido.cantidad}</Text>
        {pedido.items.length > 1 ? (
          <View style={{ marginTop: 8, gap: 4 }}>
            {pedido.items.map((item, i) => (
              <Text key={i} style={styles.textoSecundario}>
                · {item.productoNombre} x{item.cantidad} ({formatoCLP(item.subtotal)})
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.seccionTitulo}>Pago</Text>
        <Text style={styles.texto}>Total: {formatoCLP(pedido.total)}</Text>
        <Text style={styles.textoSecundario}>Pagado: {formatoCLP(pedido.totalPagado)}</Text>
        {pedido.saldoPendiente !== null ? (
          <Text style={styles.textoSecundario}>Saldo pendiente: {formatoCLP(pedido.saldoPendiente)}</Text>
        ) : null}
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.seccionTitulo}>Historial</Text>
        {pedido.historial.length === 0 ? (
          <Text style={styles.textoSecundario}>Sin eventos todavía.</Text>
        ) : (
          [...pedido.historial].reverse().map((evento, i) => (
            <View key={i} style={styles.eventoHistorial}>
              <Text style={styles.textoSecundario}>{formatoFecha(evento.fecha)}</Text>
              <Text style={styles.texto}>{ETIQUETA_ESTADO[evento.estado]}</Text>
              {evento.nota ? <Text style={styles.textoSecundario}>{evento.nota}</Text> : null}
            </View>
          ))
        )}
      </View>

      <TouchableOpacity style={styles.boton} onPress={abrirCambioEstado}>
        <Text style={styles.botonTexto}>Cambiar estado</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalFondo}>
          <View style={styles.modalContenido}>
            <Text style={styles.seccionTitulo}>Nuevo estado</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {ESTADOS_PEDIDO.map((estado) => (
                <TouchableOpacity
                  key={estado}
                  style={[styles.chipEstado, estadoNuevo === estado && styles.chipEstadoActivo]}
                  onPress={() => setEstadoNuevo(estado)}
                >
                  <Text
                    style={[styles.chipEstadoTexto, estadoNuevo === estado && styles.chipEstadoTextoActivo]}
                  >
                    {ETIQUETA_ESTADO[estado]}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.etiqueta}>Total (CLP, opcional salvo al cotizar)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={totalTexto}
              onChangeText={setTotalTexto}
              placeholder="15000"
            />

            <Text style={styles.etiqueta}>Nota (opcional)</Text>
            <TextInput
              style={styles.input}
              value={nota}
              onChangeText={setNota}
              placeholder="Comentario interno"
            />

            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={[styles.boton, { flex: 1, backgroundColor: "#94A3B8" }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.botonTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.boton, { flex: 1 }]}
                onPress={confirmarCambioEstado}
                disabled={guardando}
              >
                {guardando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTexto}>Guardar</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F1F5F9" },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  error: { color: "#DC2626", textAlign: "center" },
  encabezado: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  referencia: { fontSize: 20, fontWeight: "700", color: "#0F172A" },
  cliente: { color: "#64748B", marginTop: 2 },
  tarjeta: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    gap: 4,
  },
  seccionTitulo: { fontWeight: "700", color: "#0F172A", marginBottom: 6 },
  texto: { color: "#0F172A", fontSize: 15 },
  textoSecundario: { color: "#64748B", fontSize: 13 },
  eventoHistorial: { marginTop: 8, borderTopWidth: 1, borderTopColor: "#E2E8F0", paddingTop: 8 },
  boton: {
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  botonTexto: { color: "#fff", fontWeight: "700" },
  modalFondo: { flex: 1, backgroundColor: "rgba(15,23,42,0.5)", justifyContent: "flex-end" },
  modalContenido: { backgroundColor: "#fff", borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20, gap: 4 },
  chipEstado: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "#E2E8F0" },
  chipEstadoActivo: { backgroundColor: "#2563EB" },
  chipEstadoTexto: { color: "#334155", fontWeight: "600", fontSize: 13 },
  chipEstadoTextoActivo: { color: "#fff" },
  etiqueta: { fontSize: 13, fontWeight: "600", color: "#334155", marginTop: 14 },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    marginTop: 4,
  },
});
