import { Redirect, Tabs } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/context/AuthContext";
import { usePushNotifications } from "../../src/notifications/usePushNotifications";
import { font } from "../../src/theme/tokens";
import { useThemeColors } from "../../src/theme/ThemeContext";

export default function AppLayout() {
  const { usuario, cargando } = useAuth();
  const color = useThemeColors();
  usePushNotifications(!!usuario);

  if (cargando) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: color.bg }}>
        <ActivityIndicator color={color.primary} />
      </View>
    );
  }

  if (!usuario) {
    return <Redirect href="/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: color.bgElevated },
        headerTintColor: color.text,
        headerTitleStyle: { fontFamily: font.semibold },
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: color.bgElevated, borderTopColor: color.border },
        tabBarActiveTintColor: color.primary,
        tabBarInactiveTintColor: color.textMuted,
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          tabBarLabel: "Inicio",
          tabBarIcon: ({ color: c, size }) => <Ionicons name="home" size={size} color={c} />,
        }}
      />
      <Tabs.Screen
        name="pedidos"
        options={{
          title: "Pedidos",
          headerShown: false,
          tabBarIcon: ({ color: c, size }) => <Ionicons name="receipt" size={size} color={c} />,
        }}
      />
      <Tabs.Screen
        name="taller"
        options={{
          title: "Taller",
          tabBarIcon: ({ color: c, size }) => <Ionicons name="construct" size={size} color={c} />,
        }}
      />
      <Tabs.Screen
        name="temporizador"
        options={{
          title: "Temporizador",
          tabBarLabel: "Temporizador",
          tabBarIcon: ({ color: c, size }) => <Ionicons name="timer" size={size} color={c} />,
        }}
      />
      <Tabs.Screen
        name="inventario"
        options={{
          title: "Inventario",
          tabBarIcon: ({ color: c, size }) => <Ionicons name="cube" size={size} color={c} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: "Perfil",
          tabBarIcon: ({ color: c, size }) => <Ionicons name="person-circle" size={size} color={c} />,
        }}
      />
      <Tabs.Screen
        name="maquinas"
        options={{
          href: null,
          title: "Impresoras",
        }}
      />
    </Tabs>
  );
}
