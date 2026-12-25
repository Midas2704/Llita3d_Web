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
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import {
  actualizarEstadoPedido,
  confirmarPagoPedido,
  obtenerPedido,
  type ArchivoComprobante,
} from "../../../src/api/pedidos";
import { buscarClientePorEmail } from "../../../src/api/clientes";
import { EstadoBadge } from "../../../src/components/EstadoBadge";
import { RetryView } from "../../../src/components/RetryView";
import { SkeletonTarjeta } from "../../../src/components/Skeleton";
import { abrirWhatsApp } from "../../../src/lib/whatsapp";
import { agregarEventoCalendario } from "../../../src/lib/calendario";
import { formatoCLP, formatoFecha } from "../../../src/lib/tiempo";
import { ESTADOS_PEDIDO, ETIQUETA_ESTADO, type EstadoPedido, type Pedido } from "../../../src/types";
import { font, radius, spacing, type Colors } from "../../../src/theme/tokens";
import { useThemeColors } from "../../../src/theme/ThemeContext";

export default function DetallePedidoScreen() {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [telefonoCliente, setTelefonoCliente] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalEstadoVisible, setModalEstadoVisible] = useState(false);
  const [modalPagoVisible, setModalPagoVisible] = useState(false);
  const [modalCalendarioVisible, setModalCalendarioVisible] = useState(false);
  const [horasEntregaTexto, setHorasEntregaTexto] = useState("24");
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
      buscarClientePorEmail(data.clienteEmail)
        .then((cliente) => setTelefonoCliente(cliente?.telefono ?? null))
        .catch(() => undefined);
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
    setModalEstadoVisible(true);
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
      setModalEstadoVisible(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("No se pudo actualizar", err instanceof Error ? err.message : "Intenta de nuevo.");
    } finally {
      setGuardando(false);
    }
  };

  const decidirRapido = (estado: EstadoPedido) => {
    Alert.alert(
      estado === "RECHAZADO" ? "Rechazar cotización" : "Confirmar acción",
      estado === "RECHAZADO"
        ? "¿Seguro que quieres rechazar este pedido?"
        : `Vas a mover este pedido a "${ETIQUETA_ESTADO[estado]}".`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Confirmar",
          style: estado === "RECHAZADO" ? "destructive" : "default",
          onPress: async () => {
            if (!pedido) return;
            try {
              const actualizado = await actualizarEstadoPedido(pedido.id, { estado });
              setPedido(actualizado);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (err) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert("No se pudo actualizar", err instanceof Error ? err.message : "Intenta de nuevo.");
            }
          },
        },
      ],
    );
  };

  const elegirComprobante = async (): Promise<ArchivoComprobante | null> => {
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (resultado.canceled || !resultado.assets[0]) return null;
    const asset = resultado.assets[0];
    return {
      uri: asset.uri,
      nombre: asset.fileName ?? `comprobante-${Date.now()}.jpg`,
      tipoMime: asset.mimeType ?? "image/jpeg",
    };
  };

  const confirmarPagoConComprobante = async () => {
    if (!pedido) return;
    const comprobante = await elegirComprobante();
    if (!comprobante) return;
    setGuardando(true);
    try {
      const actualizado = await confirmarPagoPedido(pedido.id, comprobante, nota.trim() || undefined);
      setPedido(actualizado);
      setModalPagoVisible(false);
      setNota("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("No se pudo confirmar el pago", err instanceof Error ? err.message : "Intenta de nuevo.");
    } finally {
      setGuardando(false);
    }
  };

  const confirmarAgregarCalendario = async () => {
    if (!pedido) return;
    const horas = Number(horasEntregaTexto) || 24;
    const inicio = new Date(Date.now() + horas * 60 * 60 * 1000);
    const fin = new Date(inicio.getTime() + 30 * 60 * 1000);
    const ok = await agregarEventoCalendario({
      titulo: `Entregar ${pedido.referencia} — ${pedido.clienteEmail}`,
      notas: `${pedido.productoNombre} x${pedido.cantidad}`,
      inicio,
      fin,
      recordatorios24h: true,
    });
    setModalCalendarioVisible(false);
    if (ok) {
      Alert.alert("Agregado", "El evento quedó en tu calendario. Puedes ajustar la hora exacta ahí.");
    } else {
      Alert.alert("Sin permiso", "Dale acceso al calendario desde los ajustes de Android para usar esto.");
    }
  };

  if (cargando) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <SkeletonTarjeta alto={70} />
        <SkeletonTarjeta alto={100} />
        <SkeletonTarjeta alto={100} />
      </ScrollView>
    );
  }

  if (error || !pedido) {
    return <RetryView mensaje={error ?? "Pedido no encontrado."} onReintentar={cargar} />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <View style={styles.encabezado}>
        <View style={{ flex: 1 }}>
          <Text style={styles.referencia}>{pedido.referencia}</Text>
          <Text style={styles.cliente}>{pedido.clienteEmail}</Text>
        </View>
        <EstadoBadge estado={pedido.estado} />
      </View>

      {telefonoCliente ? (
        <TouchableOpacity
          style={styles.botonWhatsApp}
          onPress={() =>
            abrirWhatsApp(telefonoCliente, `Hola, te escribo por tu pedido ${pedido.referencia} en Llita.3D.`)
          }
          activeOpacity={0.85}
        >
          <Ionicons name="logo-whatsapp" size={18} color="#fff" />
          <Text style={styles.botonWhatsAppTexto}>Escribir por WhatsApp</Text>
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity
        style={[styles.boton, styles.botonSecundario]}
        onPress={() => setModalCalendarioVisible(true)}
        activeOpacity={0.85}
      >
        <Ionicons name="calendar-outline" size={18} color={color.text} />
        <Text style={styles.botonSecundarioTexto}>Agregar a mi calendario</Text>
      </TouchableOpacity>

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

      {pedido.estado === "EN_COTIZACION" || pedido.estado === "SOLICITADO" ? (
        <View style={styles.filaAcciones}>
          <TouchableOpacity style={[styles.boton, styles.botonSecundario, { flex: 1 }]} onPress={abrirCambioEstado}>
            <Text style={styles.botonSecundarioTexto}>Cotizar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.boton, styles.botonDanger, { flex: 1 }]}
            onPress={() => decidirRapido("RECHAZADO")}
          >
            <Text style={styles.botonTexto}>Rechazar</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {pedido.estado === "PENDIENTE_PAGO" ? (
        <TouchableOpacity
          style={[styles.boton, styles.botonSuccess]}
          onPress={() => setModalPagoVisible(true)}
        >
          <Ionicons name="checkmark-done" size={18} color="#fff" />
          <Text style={styles.botonTexto}>Confirmar pago recibido</Text>
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity style={styles.boton} onPress={abrirCambioEstado}>
        <Text style={styles.botonTexto}>Cambiar estado</Text>
      </TouchableOpacity>

      <Modal
        visible={modalEstadoVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalEstadoVisible(false)}
      >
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
              placeholderTextColor={color.textFaint}
            />

            <Text style={styles.etiqueta}>Nota (opcional)</Text>
            <TextInput
              style={styles.input}
              value={nota}
              onChangeText={setNota}
              placeholder="Comentario interno"
              placeholderTextColor={color.textFaint}
            />

            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={[styles.boton, styles.botonSecundario, { flex: 1 }]}
                onPress={() => setModalEstadoVisible(false)}
              >
                <Text style={styles.botonSecundarioTexto}>Cancelar</Text>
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

      <Modal
        visible={modalPagoVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalPagoVisible(false)}
      >
        <View style={styles.modalFondo}>
          <View style={styles.modalContenido}>
            <Text style={styles.seccionTitulo}>Confirmar pago</Text>
            <Text style={styles.textoSecundario}>
              Adjunta el comprobante (captura de la transferencia) para constatar el pago.
            </Text>
            <Text style={styles.etiqueta}>Nota (opcional)</Text>
            <TextInput
              style={styles.input}
              value={nota}
              onChangeText={setNota}
              placeholder="Comentario interno"
              placeholderTextColor={color.textFaint}
            />
            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={[styles.boton, styles.botonSecundario, { flex: 1 }]}
                onPress={() => setModalPagoVisible(false)}
              >
                <Text style={styles.botonSecundarioTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.boton, styles.botonSuccess, { flex: 1 }]}
                onPress={confirmarPagoConComprobante}
                disabled={guardando}
              >
                {guardando ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="image" size={16} color="#fff" />
                    <Text style={styles.botonTexto}>Elegir foto y confirmar</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={modalCalendarioVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalCalendarioVisible(false)}
      >
        <View style={styles.modalFondo}>
          <View style={styles.modalContenido}>
            <Text style={styles.seccionTitulo}>Agregar a mi calendario</Text>
            <Text style={styles.textoSecundario}>
              El pedido no tiene una fecha de entrega exacta registrada: indica en cuántas horas esperas
              entregarlo y luego puedes ajustar la hora en tu calendario.
            </Text>
            <Text style={styles.etiqueta}>Entrega estimada en (horas desde ahora)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={horasEntregaTexto}
              onChangeText={setHorasEntregaTexto}
              placeholder="24"
              placeholderTextColor={color.textFaint}
            />
            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={[styles.boton, styles.botonSecundario, { flex: 1 }]}
                onPress={() => setModalCalendarioVisible(false)}
              >
                <Text style={styles.botonSecundarioTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.boton, { flex: 1 }]} onPress={confirmarAgregarCalendario}>
                <Text style={styles.botonTexto}>Agregar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function crearEstilos(color: Colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: color.bg },
  encabezado: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  referencia: { fontSize: 20, fontFamily: font.bold, color: color.text },
  cliente: { color: color.textMuted, marginTop: 2, fontFamily: font.regular },
  botonWhatsApp: {
    backgroundColor: "#25D366",
    borderRadius: radius.md,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  botonWhatsAppTexto: { color: "#fff", fontFamily: font.semibold },
  tarjeta: {
    backgroundColor: color.bgCard,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.border,
    padding: 14,
    gap: 4,
  },
  seccionTitulo: { fontFamily: font.semibold, color: color.text, marginBottom: 6 },
  texto: { color: color.text, fontSize: 15, fontFamily: font.regular },
  textoSecundario: { color: color.textMuted, fontSize: 13, fontFamily: font.regular },
  eventoHistorial: { marginTop: 8, borderTopWidth: 1, borderTopColor: color.border, paddingTop: 8 },
  filaAcciones: { flexDirection: "row", gap: 10 },
  boton: {
    backgroundColor: color.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  botonSuccess: { backgroundColor: color.success },
  botonDanger: { backgroundColor: color.danger },
  botonSecundario: { backgroundColor: color.bgElevated, borderWidth: 1, borderColor: color.border },
  botonTexto: { color: "#fff", fontFamily: font.semibold },
  botonSecundarioTexto: { color: color.text, fontFamily: font.semibold },
  modalFondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  modalContenido: {
    backgroundColor: color.bgElevated,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 20,
    gap: 4,
  },
  chipEstado: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: color.bgCard,
    borderWidth: 1,
    borderColor: color.border,
  },
  chipEstadoActivo: { backgroundColor: color.primary, borderColor: color.primary },
  chipEstadoTexto: { color: color.textMuted, fontFamily: font.semibold, fontSize: 13 },
  chipEstadoTextoActivo: { color: "#fff" },
  etiqueta: { fontSize: 13, fontFamily: font.semibold, color: color.textMuted, marginTop: 14 },
  input: {
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.bgCard,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    marginTop: 4,
    color: color.text,
    fontFamily: font.regular,
  },
  });
}
