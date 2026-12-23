import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "../src/context/AuthContext";

export default function Index() {
  const { usuario, cargando } = useAuth();

  if (cargando) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0B2A4A" }}>
        <ActivityIndicator color="#fff" />
      </View>
    );
  }

  return <Redirect href={usuario ? "/(app)/pedidos" : "/login"} />;
}
