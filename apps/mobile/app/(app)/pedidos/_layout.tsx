import { Stack } from "expo-router";
import { color } from "../../../src/theme/tokens";

export default function PedidosLayout() {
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
