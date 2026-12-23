import { useEffect, useMemo, useState } from "react";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { listarClientes, type Cliente } from "../../../src/api/clientes";
import { crearPedido } from "../../../src/api/pedidos";

export default function NuevoPedidoScreen() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [cargandoClientes, setCargandoClientes] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [clienteSeleccionado, setClienteSeleccionado] = useState<Cliente | null>(null);
  const [productoNombre, setProductoNombre] = useState("");
  const [productoSlug, setProductoSlug] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listarClientes()
      .then(setClientes)
      .catch((err) => setError(err instanceof Error ? err.message : "No se pudieron cargar los clientes."))
      .finally(() => setCargandoClientes(false));
  }, []);

  const clientesFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) return clientes;
    return clientes.filter(
      (c) => c.nombre.toLowerCase().includes(termino) || c.email.toLowerCase().includes(termino),
    );
  }, [clientes, busqueda]);

  const slugDesdeNombre = (nombre: string) =>
    nombre
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  const onSubmit = async () => {
    if (!clienteSeleccionado) {
      Alert.alert("Falta el cliente", "Busca y selecciona el cliente que hizo el pedido.");
      return;
    }
    if (!productoNombre.trim()) {
      Alert.alert("Falta el producto", "Describe qué pidió el cliente.");
      return;
    }
    const cantidadNumero = Number(cantidad);
    if (!Number.isInteger(cantidadNumero) || cantidadNumero < 1) {
      Alert.alert("Cantidad inválida", "La cantidad debe ser un número entero mayor a 0.");
      return;
    }

    setEnviando(true);
    setError(null);
    try {
      const pedido = await crearPedido({
        clienteEmail: clienteSeleccionado.email,
        productoNombre: productoNombre.trim(),
        productoSlug: productoSlug.trim() || slugDesdeNombre(productoNombre),
        cantidad: cantidadNumero,
      });
      router.replace(`/(app)/pedidos/${pedido.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear el pedido.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={{ padding: 16, gap: 10 }}>
        <Text style={styles.etiqueta}>Cliente</Text>
        {clienteSeleccionado ? (
          <View style={styles.clienteSeleccionado}>
            <View style={{ flex: 1 }}>
              <Text style={styles.texto}>{clienteSeleccionado.nombre}</Text>
              <Text style={styles.textoSecundario}>{clienteSeleccionado.email}</Text>
            </View>
            <TouchableOpacity onPress={() => setClienteSeleccionado(null)}>
              <Text style={styles.cambiar}>Cambiar</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TextInput
            style={styles.input}
            placeholder="Busca por nombre o correo"
            value={busqueda}
            onChangeText={setBusqueda}
            autoCapitalize="none"
          />
        )}
      </View>

      {!clienteSeleccionado ? (
        cargandoClientes ? (
          <ActivityIndicator style={{ marginTop: 20 }} color="#2563EB" />
        ) : (
          <FlatList
            style={{ flex: 1 }}
            data={clientesFiltrados}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
            ListEmptyComponent={
              <Text style={styles.textoSecundario}>
                Ningún cliente coincide. El cliente debe registrarse primero en llita3d.cl/mi-cuenta
                (la app todavía no puede crear clientes nuevos).
              </Text>
            }
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.filaCliente} onPress={() => setClienteSeleccionado(item)}>
                <Text style={styles.texto}>{item.nombre}</Text>
                <Text style={styles.textoSecundario}>{item.email}</Text>
              </TouchableOpacity>
            )}
          />
        )
      ) : (
        <View style={{ padding: 16, gap: 4, flex: 1 }}>
          <Text style={styles.etiqueta}>Producto / descripción del encargo</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: Llavero personalizado PLA"
            value={productoNombre}
            onChangeText={setProductoNombre}
          />

          <Text style={styles.etiqueta}>Cantidad</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={cantidad}
            onChangeText={setCantidad}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity style={styles.boton} onPress={onSubmit} disabled={enviando}>
            {enviando ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.botonTexto}>Crear pedido</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F1F5F9" },
  etiqueta: { fontSize: 13, fontWeight: "600", color: "#334155" },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: "#fff",
  },
  texto: { color: "#0F172A", fontSize: 15, fontWeight: "600" },
  textoSecundario: { color: "#64748B", fontSize: 13 },
  error: { color: "#DC2626", marginTop: 8 },
  filaCliente: { backgroundColor: "#fff", borderRadius: 10, padding: 12 },
  clienteSeleccionado: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  cambiar: { color: "#2563EB", fontWeight: "600" },
  boton: {
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  botonTexto: { color: "#fff", fontWeight: "700" },
});
