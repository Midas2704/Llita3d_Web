import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { registrarPushToken } from "../api/push";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Pide permiso, obtiene el Expo push token y lo registra en el backend
 * (POST /push/registrar) cada vez que hay un usuario logueado. También
 * navega al detalle del pedido si el usuario toca una notificación que
 * trae pedidoId (ver apps/api/app/services/push.py).
 */
export function usePushNotifications(activo: boolean): void {
  const registrado = useRef(false);

  useEffect(() => {
    if (!activo || registrado.current) return;

    (async () => {
      try {
        if (!Device.isDevice) return;
        const permisos = await Notifications.getPermissionsAsync();
        let estado = permisos.status;
        if (estado !== "granted") {
          const solicitado = await Notifications.requestPermissionsAsync();
          estado = solicitado.status;
        }
        if (estado !== "granted") return;

        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("default", {
            name: "default",
            importance: Notifications.AndroidImportance.MAX,
          });
        }

        const { data: token } = await Notifications.getExpoPushTokenAsync();
        await registrarPushToken(token, Platform.OS);
        registrado.current = true;
      } catch {
        // Sin red, sin permisos concedidos más tarde, o Expo push no
        // disponible en este entorno: la app sigue funcionando igual, solo
        // sin notificaciones push.
      }
    })();
  }, [activo]);

  useEffect(() => {
    const suscripcion = Notifications.addNotificationResponseReceivedListener((respuesta) => {
      const pedidoId = respuesta.notification.request.content.data?.pedidoId;
      if (typeof pedidoId === "string" && pedidoId) {
        router.push(`/(app)/pedidos/${pedidoId}`);
      }
    });
    return () => suscripcion.remove();
  }, []);
}
