import { useState } from "react";
import { Redirect } from "expo-router";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useAuth } from "../src/context/AuthContext";
import { font, radius, spacing, type Colors } from "../src/theme/tokens";
import { useThemeColors } from "../src/theme/ThemeContext";

export default function LoginScreen() {
  const color = useThemeColors();
  const styles = crearEstilos(color);
  const { usuario, iniciarSesion } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (usuario) {
    return <Redirect href="/(app)" />;
  }

  const onSubmit = async () => {
    if (!email || !password) {
      setError("Ingresa tu correo y contraseña.");
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      await iniciarSesion(email.trim().toLowerCase(), password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.marca}>
        <Image source={require("../assets/icon.png")} style={styles.logo} resizeMode="contain" />
        <Text style={styles.titulo}>Llita3D</Text>
        <Text style={styles.subtitulo}>Gestión de pedidos para el equipo</Text>
      </View>

      <View style={styles.formulario}>
        <Text style={styles.etiqueta}>Correo</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="correo@llita3d.cl"
          placeholderTextColor={color.textFaint}
          autoCapitalize="none"
          keyboardType="email-address"
          editable={!enviando}
        />

        <Text style={styles.etiqueta}>Contraseña</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          placeholderTextColor={color.textFaint}
          secureTextEntry
          editable={!enviando}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity style={styles.boton} onPress={onSubmit} disabled={enviando} activeOpacity={0.85}>
          {enviando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTexto}>Entrar</Text>}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function crearEstilos(color: Colors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.bg,
    justifyContent: "center",
    padding: spacing.xl,
  },
  marca: { alignItems: "center", marginBottom: spacing.xxl },
  logo: { width: 84, height: 84, marginBottom: spacing.md },
  titulo: {
    color: color.text,
    fontSize: 30,
    fontFamily: font.bold,
    textAlign: "center",
  },
  subtitulo: {
    color: color.textMuted,
    fontSize: 14,
    fontFamily: font.regular,
    textAlign: "center",
    marginTop: 4,
  },
  formulario: {
    backgroundColor: color.bgCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    padding: spacing.lg,
    gap: 4,
  },
  etiqueta: { fontSize: 13, fontFamily: font.semibold, color: color.textMuted, marginTop: spacing.md },
  input: {
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.bgElevated,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginTop: 4,
    color: color.text,
    fontFamily: font.regular,
  },
  error: { color: color.danger, marginTop: spacing.md, fontSize: 14, fontFamily: font.medium },
  boton: {
    backgroundColor: color.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: spacing.lg,
  },
  botonTexto: { color: "#fff", fontFamily: font.semibold, fontSize: 16 },
  });
}
