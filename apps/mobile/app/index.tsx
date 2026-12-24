import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "../src/context/AuthContext";
import { useThemeColors } from "../src/theme/ThemeContext";

export default function Index() {
  const { usuario, cargando } = useAuth();
  const color = useThemeColors();

  if (cargando) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: color.bg }}>
        <ActivityIndicator color={color.primary} />
      </View>
    );
  }

  return <Redirect href={usuario ? "/(app)" : "/login"} />;
}
