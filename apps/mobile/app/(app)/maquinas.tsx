import { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { guardarMaquinas, obtenerMaquinas, type Maquina } from "../../src/lib/maquinas";
import { font, radius, spacing, type Colors } from "../../src/theme/tokens";
import { useThemeColors } from "../../src/theme/ThemeContext";

// Config local (AsyncStorage, sin backend) de cuántas unidades caben en un
// lote/placa de cada impresora. La usa el Temporizador de impresión para
// calcular cuántos lotes hacen falta.
export default function MaquinasScreen() {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const [maquinas, setMaquinas] = useState<Maquina[] | null>(null);

  useEffect(() => {
    obtenerMaquinas().then(setMaquinas);
  }, []);

  const actualizarCapacidad = (id: string, texto: string) => {
    if (!maquinas) return;
    const capacidad = Number(texto);
    const nuevas = maquinas.map((m) =>
      m.id === id ? { ...m, capacidadPorLote: Number.isFinite(capacidad) ? capacidad : m.capacidadPorLote } : m,
    );
    setMaquinas(nuevas);
    guardarMaquinas(nuevas);
  };

  const agregarMaquina = () => {
    if (!maquinas) return;
    const nueva: Maquina = { id: `m-${Date.now()}`, nombre: "Nueva impresora", capacidadPorLote: 1 };
    const nuevas = [...maquinas, nueva];
    setMaquinas(nuevas);
    guardarMaquinas(nuevas);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const actualizarNombre = (id: string, nombre: string) => {
    if (!maquinas) return;
    const nuevas = maquinas.map((m) => (m.id === id ? { ...m, nombre } : m));
    setMaquinas(nuevas);
    guardarMaquinas(nuevas);
  };

  const eliminarMaquina = (id: string) => {
    if (!maquinas) return;
    const nuevas = maquinas.filter((m) => m.id !== id);
    setMaquinas(nuevas);
    guardarMaquinas(nuevas);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Impresoras" }} />
      <Text style={styles.ayuda}>
        Capacidad por lote: cuántas unidades caben en una placa de esta impresora. El Temporizador de
        impresión lo usa para avisarte cuántos lotes necesitas.
      </Text>
      <FlatList
        data={maquinas ?? []}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: spacing.md, gap: 10 }}
        renderItem={({ item }) => (
          <View style={styles.tarjeta}>
            <TextInput
              style={styles.inputNombre}
              value={item.nombre}
              onChangeText={(t) => actualizarNombre(item.id, t)}
              placeholderTextColor={color.textFaint}
            />
            <View style={styles.filaCapacidad}>
              <Text style={styles.etiqueta}>Capacidad por lote</Text>
              <TextInput
                style={styles.inputCapacidad}
                value={String(item.capacidadPorLote)}
                onChangeText={(t) => actualizarCapacidad(item.id, t)}
                keyboardType="numeric"
              />
            </View>
            <TouchableOpacity onPress={() => eliminarMaquina(item.id)} style={styles.botonEliminar}>
              <Ionicons name="trash-outline" size={16} color={color.danger} />
              <Text style={styles.botonEliminarTexto}>Quitar</Text>
            </TouchableOpacity>
          </View>
        )}
      />
      <TouchableOpacity style={styles.botonAgregar} onPress={agregarMaquina} activeOpacity={0.85}>
        <Ionicons name="add" size={18} color="#fff" />
        <Text style={styles.botonAgregarTexto}>Agregar impresora</Text>
      </TouchableOpacity>
    </View>
  );
}

function crearEstilos(color: Colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: color.bg },
  ayuda: { color: color.textMuted, fontFamily: font.regular, fontSize: 13, padding: spacing.md, paddingBottom: 0 },
  tarjeta: {
    backgroundColor: color.bgCard,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.border,
    padding: 14,
    gap: 10,
  },
  inputNombre: {
    color: color.text,
    fontFamily: font.semibold,
    fontSize: 15,
    borderBottomWidth: 1,
    borderBottomColor: color.border,
    paddingBottom: 6,
  },
  filaCapacidad: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  etiqueta: { color: color.textMuted, fontFamily: font.regular, fontSize: 13 },
  inputCapacidad: {
    color: color.text,
    fontFamily: font.semibold,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    minWidth: 56,
    textAlign: "center",
  },
  botonEliminar: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" },
  botonEliminarTexto: { color: color.danger, fontFamily: font.medium, fontSize: 12 },
  botonAgregar: {
    margin: spacing.md,
    backgroundColor: color.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  botonAgregarTexto: { color: "#fff", fontFamily: font.semibold },
  });
}
