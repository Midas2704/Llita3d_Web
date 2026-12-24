import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { radius, type Colors } from "../theme/tokens";
import { useThemeColors } from "../theme/ThemeContext";

function SkeletonBlock({ style }: { style?: object }) {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const opacidad = useSharedValue(0.4);

  useEffect(() => {
    opacidad.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [opacidad]);

  const animado = useAnimatedStyle(() => ({ opacity: opacidad.value }));

  return <Animated.View style={[styles.bloque, style, animado]} />;
}

export function SkeletonTarjetaPedido() {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  return (
    <View style={styles.tarjeta}>
      <View style={{ flex: 1, gap: 8 }}>
        <SkeletonBlock style={{ width: "55%", height: 14 }} />
        <SkeletonBlock style={{ width: "80%", height: 12 }} />
        <SkeletonBlock style={{ width: "40%", height: 10 }} />
      </View>
      <SkeletonBlock style={{ width: 70, height: 22, borderRadius: radius.pill }} />
    </View>
  );
}

export function SkeletonLista({ filas = 6 }: { filas?: number }) {
  return (
    <View style={{ padding: 12, gap: 10 }}>
      {Array.from({ length: filas }).map((_, i) => (
        <SkeletonTarjetaPedido key={i} />
      ))}
    </View>
  );
}

export function SkeletonTarjeta({ alto = 90 }: { alto?: number }) {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  return (
    <View style={[styles.tarjetaSimple, { height: alto }]}>
      <SkeletonBlock style={{ width: "60%", height: 14 }} />
      <SkeletonBlock style={{ width: "40%", height: 12, marginTop: 8 }} />
    </View>
  );
}

function crearEstilos(color: Colors) {
  return StyleSheet.create({
    bloque: { backgroundColor: color.border, borderRadius: radius.sm },
    tarjeta: {
      backgroundColor: color.bgCard,
      borderRadius: radius.md,
      padding: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    tarjetaSimple: {
      backgroundColor: color.bgCard,
      borderRadius: radius.md,
      padding: 14,
      justifyContent: "center",
    },
  });
}
