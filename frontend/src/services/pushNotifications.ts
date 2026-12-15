import { Capacitor } from "@capacitor/core";
import { PushNotifications, type ActionPerformed, type PushNotificationSchema, type Token } from "@capacitor/push-notifications";
import { toast } from "sonner";

const PUSH_PREF_KEY = "hor_push_enabled";

let currentFcmToken: string | null = null;
let listenersRegistered = false;

export function isPushEnabledPreference(): boolean {
  try {
    return localStorage.getItem(PUSH_PREF_KEY) !== "false";
  } catch {
    return true;
  }
}

export function setPushEnabledPreference(enabled: boolean): void {
  try {
    localStorage.setItem(PUSH_PREF_KEY, enabled ? "true" : "false");
  } catch {
    // non-fatal
  }
}

export function getRegisteredPushToken(): string | null {
  return currentFcmToken;
}

/**
 * Initialize Firebase Cloud Messaging push notifications via @capacitor/push-notifications.
 * Note: Backend device-token registration endpoint is not yet implemented on FastAPI;
 * tokens are held in-session and cleaned up on logout/account change.
 */
export async function initializePushNotifications(
  onNavigate: (path: string) => void
): Promise<{ status: "unsupported" | "denied" | "registered"; token?: string }> {
  try {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
      return { status: "unsupported" };
    }
  } catch {
    return { status: "unsupported" };
  }

  if (!isPushEnabledPreference()) {
    return { status: "denied" };
  }

  try {
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === "prompt") {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== "granted") {
      return { status: "denied" };
    }

    if (!listenersRegistered) {
      listenersRegistered = true;

      await PushNotifications.addListener("registration", (token: Token) => {
        currentFcmToken = token.value;
      });

      await PushNotifications.addListener("registrationError", (err) => {
        console.warn("[PushNotifications] registration error:", err);
      });

      await PushNotifications.addListener("pushNotificationReceived", (notification: PushNotificationSchema) => {
        const title = notification.title || "House of Ravana";
        const body = notification.body || "";
        const targetRoute = typeof notification.data?.route === "string" ? notification.data.route : "/notifications";
        toast(title, {
          description: body || undefined,
          action: {
            label: "Open",
            onClick: () => onNavigate(targetRoute),
          },
        });
      });

      await PushNotifications.addListener("pushNotificationActionPerformed", (action: ActionPerformed) => {
        const rawRoute = action.notification?.data?.route;
        if (typeof rawRoute === "string" && rawRoute.startsWith("/")) {
          onNavigate(rawRoute);
        } else {
          onNavigate("/notifications");
        }
      });
    }

    await PushNotifications.register();
    return { status: "registered", token: currentFcmToken ?? undefined };
  } catch {
    // Gracefully handle missing google-services.json in local/unconfigured builds
    return { status: "unsupported" };
  }
}

export async function unregisterPushNotifications(): Promise<void> {
  currentFcmToken = null;
  try {
    if (Capacitor.isNativePlatform()) {
      await PushNotifications.unregister().catch(() => {});
    }
  } catch {
    // non-fatal
  }
}
