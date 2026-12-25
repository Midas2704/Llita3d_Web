import { Stack } from "expo-router";
import { useThemeColors } from "../../../src/theme/ThemeContext";

export default function PedidosLayout() {
  const color = useThemeColors();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: color.bgElevated },
        headerTintColor: color.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: color.bg },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Pedidos" }} />
      <Stack.Screen name="nuevo" options={{ title: "Nuevo pedido" }} />
      <Stack.Screen name="[id]" options={{ title: "Detalle del pedido" }} />
    </Stack>
  );
}
