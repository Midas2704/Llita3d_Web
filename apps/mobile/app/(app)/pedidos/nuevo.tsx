import { useEffect, useMemo, useState } from "react";
import * as Clipboard from "expo-clipboard";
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
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { listarClientes, type Cliente } from "../../../src/api/clientes";
import { crearPedido } from "../../../src/api/pedidos";
import { useDebounce } from "../../../src/hooks/useDebounce";
import { SkeletonLista } from "../../../src/components/Skeleton";
import { font, radius, spacing, type Colors } from "../../../src/theme/tokens";
import { useThemeColors } from "../../../src/theme/ThemeContext";

export default function NuevoPedidoScreen() {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const [clientes, setClientes] = useState<Cliente[] | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const busquedaDebounced = useDebounce(busqueda, 250);
  const [clienteSeleccionado, setClienteSeleccionado] = useState<Cliente | null>(null);
  const [productoNombre, setProductoNombre] = useState("");
  const [productoSlug, setProductoSlug] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listarClientes()
      .then(setClientes)
      .catch((err) => setError(err instanceof Error ? err.message : "No se pudieron cargar los clientes."));
  }, []);

  const clientesFiltrados = useMemo(() => {
    const termino = busquedaDebounced.trim().toLowerCase();
    if (!clientes) return [];
    if (!termino) return clientes;
    return clientes.filter(
      (c) => c.nombre.toLowerCase().includes(termino) || c.email.toLowerCase().includes(termino),
    );
  }, [clientes, busquedaDebounced]);

  const slugDesdeNombre = (nombre: string) =>
    nombre
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  const copiarLink = async () => {
    await Clipboard.setStringAsync("https://llita3d.cl/mi-cuenta");
    Alert.alert("Copiado", "El link de registro se copió al portapapeles.");
  };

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
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace(`/(app)/pedidos/${pedido.id}`);
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err instanceof Error ? err.message : "No se pudo crear el pedido.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={{ padding: spacing.lg, gap: 10 }}>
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
          <View style={styles.inputConIcono}>
            <Ionicons name="search" size={16} color={color.textMuted} />
            <TextInput
              style={styles.inputBusqueda}
              placeholder="Busca por nombre o correo"
              placeholderTextColor={color.textFaint}
              value={busqueda}
              onChangeText={setBusqueda}
              autoCapitalize="none"
            />
          </View>
        )}
      </View>

      {!clienteSeleccionado ? (
        !clientes ? (
          <SkeletonLista filas={4} />
        ) : (
          <FlatList
            style={{ flex: 1 }}
            data={clientesFiltrados}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 8 }}
            ListEmptyComponent={
              <View style={styles.avisoSinCliente}>
                <Text style={styles.textoSecundario}>
                  Ningún cliente coincide. Debe registrarse primero en llita3d.cl/mi-cuenta (la app todavía
                  no puede crear clientes nuevos).
                </Text>
                <TouchableOpacity style={styles.botonCopiar} onPress={copiarLink}>
                  <Ionicons name="copy-outline" size={14} color={color.primary} />
                  <Text style={styles.botonCopiarTexto}>Copiar link de registro</Text>
                </TouchableOpacity>
              </View>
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
        <View style={{ padding: spacing.lg, gap: 4, flex: 1 }}>
          <Text style={styles.etiqueta}>Producto / descripción del encargo</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: Llavero personalizado PLA"
            placeholderTextColor={color.textFaint}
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

function crearEstilos(color: Colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: color.bg },
  etiqueta: { fontSize: 13, fontFamily: font.semibold, color: color.textMuted },
  inputConIcono: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    backgroundColor: color.bgCard,
  },
  inputBusqueda: { flex: 1, paddingVertical: 10, color: color.text, fontFamily: font.regular, fontSize: 15 },
  input: {
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: color.bgCard,
    color: color.text,
    fontFamily: font.regular,
  },
  texto: { color: color.text, fontSize: 15, fontFamily: font.semibold },
  textoSecundario: { color: color.textMuted, fontSize: 13, fontFamily: font.regular },
  error: { color: color.danger, marginTop: 8, fontFamily: font.medium },
  filaCliente: {
    backgroundColor: color.bgCard,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.border,
    padding: 12,
  },
  clienteSeleccionado: {
    backgroundColor: color.bgCard,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.border,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  cambiar: { color: color.primary, fontFamily: font.semibold },
  avisoSinCliente: { padding: spacing.md, gap: spacing.sm },
  botonCopiar: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" },
  botonCopiarTexto: { color: color.primary, fontFamily: font.semibold, fontSize: 13 },
  boton: {
    backgroundColor: color.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: spacing.lg,
  },
  botonTexto: { color: "#fff", fontFamily: font.semibold },
  });
}
