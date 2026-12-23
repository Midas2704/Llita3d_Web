import { Redirect, Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "../../src/context/AuthContext";

export default function AppLayout() {
  const { usuario, cargando } = useAuth();

  if (cargando) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!usuario) {
    return <Redirect href="/login" />;
  }

  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: "#0B2A4A" }, headerTintColor: "#fff" }}>
      <Stack.Screen name="pedidos/index" options={{ title: "Pedidos" }} />
      <Stack.Screen name="pedidos/nuevo" options={{ title: "Nuevo pedido" }} />
      <Stack.Screen name="pedidos/[id]" options={{ title: "Detalle del pedido" }} />
    </Stack>
  );
}
