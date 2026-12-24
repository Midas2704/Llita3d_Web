import { useCallback, useEffect, useMemo, useState } from "react";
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
import * as Notifications from "expo-notifications";
import { listarPedidos } from "../../src/api/pedidos";
import { actualizarTiempoEstimadoOrden, listarOrdenesTaller } from "../../src/api/taller";
import { agregarEventoCalendario } from "../../src/lib/calendario";
import { obtenerMaquinas, type Maquina } from "../../src/lib/maquinas";
import {
  calcularLotes,
  cancelarTemporizador,
  formatoCuentaRegresiva,
  guardarMargenDefault,
  iniciarTemporizador,
  obtenerMargenDefault,
  obtenerTemporizadorActivo,
  type Temporizador,
} from "../../src/lib/temporizador";
import type { Pedido } from "../../src/types";
import { font, radius, spacing, type Colors } from "../../src/theme/tokens";
import { useThemeColors } from "../../src/theme/ThemeContext";

export default function TemporizadorScreen() {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const [activo, setActivo] = useState<Temporizador | null | undefined>(undefined);
  const [ahora, setAhora] = useState(Date.now());

  const [maquinas, setMaquinas] = useState<Maquina[]>([]);
  const [maquinaId, setMaquinaId] = useState<string | null>(null);
  const [nombreTrabajo, setNombreTrabajo] = useState("");
  const [unidadesTexto, setUnidadesTexto] = useState("");
  const [horasTexto, setHorasTexto] = useState("");
  const [margenTexto, setMargenTexto] = useState("20");
  const [iniciando, setIniciando] = useState(false);

  const [modalPedidoVisible, setModalPedidoVisible] = useState(false);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [pedidoVinculado, setPedidoVinculado] = useState<Pedido | null>(null);

  useEffect(() => {
    obtenerTemporizadorActivo().then(setActivo);
    obtenerMaquinas().then((lista) => {
      setMaquinas(lista);
      setMaquinaId((id) => id ?? lista[0]?.id ?? null);
    });
    obtenerMargenDefault().then((min) => setMargenTexto(String(min)));
  }, []);

  useEffect(() => {
    if (!activo) return;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [activo]);

  const maquinaElegida = useMemo(() => maquinas.find((m) => m.id === maquinaId) ?? null, [maquinas, maquinaId]);

  const unidades = Number(unidadesTexto) || 0;
  const horasPorLote = Number(horasTexto) || 0;
  const margenMinutos = Number(margenTexto) || 20;
  const lotesPreview = maquinaElegida ? calcularLotes(unidades, maquinaElegida.capacidadPorLote) : 1;
  const tiempoTotalPreview = lotesPreview * horasPorLote;

  const pedirPermisoNotificacion = async (): Promise<boolean> => {
    const permisos = await Notifications.getPermissionsAsync();
    if (permisos.status === "granted") return true;
    const solicitado = await Notifications.requestPermissionsAsync();
    return solicitado.status === "granted";
  };

  const iniciar = async () => {
    if (!maquinaElegida) {
      Alert.alert("Elige una impresora", "Configura al menos una impresora en Perfil → Configurar impresoras.");
      return;
    }
    if (!nombreTrabajo.trim() || unidades <= 0 || horasPorLote <= 0) {
      Alert.alert("Faltan datos", "Indica el nombre del trabajo, las unidades y las horas por lote.");
      return;
    }
    setIniciando(true);
    try {
      const tienePermiso = await pedirPermisoNotificacion();
      if (!tienePermiso) {
        Alert.alert(
          "Sin permiso de notificaciones",
          "El temporizador va a correr igual, pero sin permiso no podrá avisarte cuándo cambiar la placa.",
        );
      }
      await guardarMargenDefault(margenMinutos);
      const nuevo = await iniciarTemporizador({
        nombreTrabajo: nombreTrabajo.trim(),
        unidades,
        horasPorLote,
        margenMinutos,
        maquinaNombre: maquinaElegida.nombre,
        capacidadPorLote: maquinaElegida.capacidadPorLote,
        pedidoId: pedidoVinculado?.id ?? null,
        pedidoReferencia: pedidoVinculado?.referencia ?? null,
      });
      setActivo(nuevo);
      setAhora(Date.now());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      if (pedidoVinculado) {
        try {
          const ordenes = await listarOrdenesTaller();
          const orden = ordenes.find((o) => o.pedidoId === pedidoVinculado.id);
          if (orden) {
            await actualizarTiempoEstimadoOrden(orden.id, nuevo.tiempoTotalHoras);
          } else {
            Alert.alert(
              "Pedido sin orden de taller",
              "El tiempo no se guardó en la orden porque este pedido todavía no tiene una (pasa a \"En producción\" primero).",
            );
          }
        } catch {
          // No bloquea el temporizador: solo es un extra de registro.
        }
      }
    } catch (err) {
      Alert.alert("No se pudo iniciar", err instanceof Error ? err.message : "Intenta de nuevo.");
    } finally {
      setIniciando(false);
    }
  };

  const cancelar = () => {
    if (!activo) return;
    Alert.alert("Cancelar temporizador", "Se cancelan también los avisos pendientes.", [
      { text: "Volver", style: "cancel" },
      {
        text: "Cancelar temporizador",
        style: "destructive",
        onPress: async () => {
          await cancelarTemporizador(activo);
          setActivo(null);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        },
      },
    ]);
  };

  const agregarAlCalendario = async (temporizador: Temporizador) => {
    const ok = await agregarEventoCalendario({
      titulo: `Cambiar placa — ${temporizador.nombreTrabajo}`,
      notas: `${temporizador.lotes} lote(s) en ${temporizador.maquinaNombre}.${
        temporizador.pedidoReferencia ? ` Pedido ${temporizador.pedidoReferencia}.` : ""
      }`,
      inicio: new Date(temporizador.finEstimadoIso),
      fin: new Date(new Date(temporizador.finEstimadoIso).getTime() + 15 * 60 * 1000),
      recordatorioMinutosAntes: temporizador.margenMinutos,
      recordatorios24h: true,
    });
    if (ok) {
      Alert.alert("Agregado", "El evento quedó en tu calendario.");
    } else {
      Alert.alert("Sin permiso", "Dale acceso al calendario desde los ajustes de Android para usar esto.");
    }
  };

  const abrirSelectorPedido = useCallback(async () => {
    setModalPedidoVisible(true);
    try {
      const todos = await listarPedidos();
      setPedidos(todos.filter((p) => p.estado === "EN_PRODUCCION"));
    } catch {
      setPedidos([]);
    }
  }, []);

  if (activo === undefined) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator color={color.primary} />
      </View>
    );
  }

  if (activo) {
    const msRestantes = new Date(activo.finEstimadoIso).getTime() - ahora;
    return (
      <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={styles.tarjetaCountdown}>
          <Text style={styles.trabajoNombre}>{activo.nombreTrabajo}</Text>
          <Text style={styles.countdown}>{formatoCuentaRegresiva(msRestantes)}</Text>
          <Text style={styles.countdownEtiqueta}>
            {msRestantes <= 0 ? "Ya debería estar listo" : "tiempo restante"}
          </Text>
          <Text style={styles.detalle}>
            Termina ~{new Date(activo.finEstimadoIso).toLocaleTimeString("es-CL", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
          <Text style={styles.detalle}>
            {activo.unidades} unidades · {activo.maquinaNombre} (cap. {activo.capacidadPorLote}/lote) ·{" "}
            {activo.lotes} lote{activo.lotes > 1 ? "s" : ""}
          </Text>
          {activo.pedidoReferencia ? (
            <Text style={styles.detalle}>Vinculado a {activo.pedidoReferencia}</Text>
          ) : null}
          <Text style={styles.detalle}>Aviso {activo.margenMinutos} min antes de cada cambio de placa.</Text>
        </View>

        <TouchableOpacity style={styles.boton} onPress={() => agregarAlCalendario(activo)} activeOpacity={0.85}>
          <Ionicons name="calendar-outline" size={18} color="#fff" />
          <Text style={styles.botonTexto}>Agregar al calendario</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.boton, styles.botonDanger]} onPress={cancelar} activeOpacity={0.85}>
          <Ionicons name="close-circle-outline" size={18} color="#fff" />
          <Text style={styles.botonTexto}>Cancelar temporizador</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
      <Text style={styles.titulo}>Nuevo temporizador de impresión</Text>

      <Text style={styles.etiqueta}>Nombre del trabajo</Text>
      <TextInput
        style={styles.input}
        value={nombreTrabajo}
        onChangeText={setNombreTrabajo}
        placeholder="Ej: Medallas Club Deportivo"
        placeholderTextColor={color.textFaint}
      />

      <Text style={styles.etiqueta}>Impresora</Text>
      <View style={styles.filaChips}>
        {maquinas.map((m) => (
          <TouchableOpacity
            key={m.id}
            style={[styles.chip, maquinaId === m.id && styles.chipActivo]}
            onPress={() => setMaquinaId(m.id)}
          >
            <Text style={[styles.chipTexto, maquinaId === m.id && styles.chipTextoActivo]}>{m.nombre}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {maquinas.length === 0 ? (
        <Text style={styles.ayuda}>No hay impresoras configuradas. Ve a Perfil → Configurar impresoras.</Text>
      ) : null}

      <Text style={styles.etiqueta}>Unidades a imprimir (total)</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={unidadesTexto}
        onChangeText={setUnidadesTexto}
        placeholder="12"
        placeholderTextColor={color.textFaint}
      />

      <Text style={styles.etiqueta}>Horas que toma UNA placa/lote de esta impresora</Text>
      <TextInput
        style={styles.input}
        keyboardType="decimal-pad"
        value={horasTexto}
        onChangeText={setHorasTexto}
        placeholder="3.5"
        placeholderTextColor={color.textFaint}
      />

      <Text style={styles.etiqueta}>Margen de aviso antes del cambio de placa (minutos)</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={margenTexto}
        onChangeText={setMargenTexto}
        placeholder="20"
        placeholderTextColor={color.textFaint}
      />

      {maquinaElegida && unidades > 0 && horasPorLote > 0 ? (
        <View style={styles.tarjetaPreview}>
          {lotesPreview > 1 ? (
            <Text style={styles.previewTexto}>
              Con {maquinaElegida.nombre} entran máx. {maquinaElegida.capacidadPorLote} piezas por lote.
              Necesitas {lotesPreview} lotes. Tiempo total estimado: {tiempoTotalPreview.toFixed(1)} h.
            </Text>
          ) : (
            <Text style={styles.previewTexto}>
              Entra en 1 lote. Tiempo total estimado: {tiempoTotalPreview.toFixed(1)} h.
            </Text>
          )}
        </View>
      ) : null}

      <TouchableOpacity style={styles.botonSecundario} onPress={abrirSelectorPedido} activeOpacity={0.85}>
        <Ionicons name="link-outline" size={16} color={color.text} />
        <Text style={styles.botonSecundarioTexto}>
          {pedidoVinculado ? `Vinculado a ${pedidoVinculado.referencia}` : "Vincular a un pedido (opcional)"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.boton} onPress={iniciar} disabled={iniciando} activeOpacity={0.85}>
        {iniciando ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Ionicons name="play" size={18} color="#fff" />
            <Text style={styles.botonTexto}>Iniciar temporizador</Text>
          </>
        )}
      </TouchableOpacity>

      <Modal
        visible={modalPedidoVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalPedidoVisible(false)}
      >
        <View style={styles.modalFondo}>
          <View style={styles.modalContenido}>
            <Text style={styles.titulo}>Elegir pedido en producción</Text>
            <ScrollView style={{ maxHeight: 320 }}>
              {pedidos.length === 0 ? (
                <Text style={styles.ayuda}>No hay pedidos en producción ahora mismo.</Text>
              ) : (
                pedidos.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.opcionPedido}
                    onPress={() => {
                      setPedidoVinculado(p);
                      setModalPedidoVisible(false);
                    }}
                  >
                    <Text style={styles.texto}>{p.referencia}</Text>
                    <Text style={styles.ayuda}>{p.productoNombre}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            <TouchableOpacity
              style={[styles.botonSecundario, { marginTop: spacing.md }]}
              onPress={() => setModalPedidoVisible(false)}
            >
              <Text style={styles.botonSecundarioTexto}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function crearEstilos(color: Colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: color.bg },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: color.bg },
  titulo: { color: color.text, fontFamily: font.bold, fontSize: 18, marginBottom: spacing.sm },
  etiqueta: { color: color.textMuted, fontFamily: font.semibold, fontSize: 13, marginTop: 4 },
  ayuda: { color: color.textFaint, fontFamily: font.regular, fontSize: 12 },
  input: {
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.bgCard,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    color: color.text,
    fontFamily: font.regular,
  },
  filaChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: color.bgCard,
    borderWidth: 1,
    borderColor: color.border,
  },
  chipActivo: { backgroundColor: color.primary, borderColor: color.primary },
  chipTexto: { color: color.textMuted, fontFamily: font.semibold, fontSize: 13 },
  chipTextoActivo: { color: "#fff" },
  tarjetaPreview: {
    backgroundColor: color.primarySoft,
    borderRadius: radius.md,
    padding: 12,
  },
  previewTexto: { color: color.text, fontFamily: font.medium, fontSize: 13 },
  boton: {
    backgroundColor: color.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  botonDanger: { backgroundColor: color.danger },
  botonTexto: { color: "#fff", fontFamily: font.semibold },
  botonSecundario: {
    backgroundColor: color.bgElevated,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  botonSecundarioTexto: { color: color.text, fontFamily: font.semibold },
  tarjetaCountdown: {
    backgroundColor: color.bgCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    padding: spacing.xl,
    alignItems: "center",
    gap: 4,
  },
  trabajoNombre: { color: color.text, fontFamily: font.semibold, fontSize: 16 },
  countdown: { color: color.primary, fontFamily: font.bold, fontSize: 40, marginTop: 8 },
  countdownEtiqueta: { color: color.textMuted, fontFamily: font.regular, fontSize: 12, marginBottom: 8 },
  detalle: { color: color.textMuted, fontFamily: font.regular, fontSize: 13 },
  texto: { color: color.text, fontFamily: font.medium, fontSize: 14 },
  modalFondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  modalContenido: {
    backgroundColor: color.bgElevated,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 20,
  },
  opcionPedido: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: color.border },
  });
}
