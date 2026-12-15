import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { Keyboard } from "@capacitor/keyboard";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useMobileChrome } from "@/context/MobileChromeContext";
import { handleIncomingAppUrl } from "@/services/nativeAuth";
import { initializePushNotifications, unregisterPushNotifications } from "@/services/pushNotifications";
import { supabase } from "@/services/supabaseClient";

const ROOT_EXIT_PATHS = new Set([
  "/",
  "/home",
  "/explore",
  "/kingdom/quest-grounds",
  "/cassie-guide",
  "/profile",
  "/login",
]);

export function NativeBridgeManager() {
  const { user, profile, loading } = useAuth();
  const { setIsKeyboardOpen } = useMobileChrome();
  const navigate = useNavigate();
  const location = useLocation();
  const lastBackPressRef = useRef<number>(0);
  const locationPathRef = useRef(location.pathname);
  locationPathRef.current = location.pathname;

  // 1. Hide native SplashScreen once auth bootstrap completes (with hard fallback)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const hide = () => {
      void SplashScreen.hide({ fadeOutDuration: 220 }).catch(() => {});
    };
    if (!loading) {
      hide();
    }
    const fallback = window.setTimeout(hide, 2500);
    return () => window.clearTimeout(fallback);
  }, [loading]);

  // 2. Sync Android StatusBar theme with active House of Ravana theme
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const theme = profile?.theme || localStorage.getItem("theme") || "cosmic";
    const isLight = theme === "light";
    void StatusBar.setStyle({ style: isLight ? Style.Light : Style.Dark }).catch(() => {});
    void StatusBar.setBackgroundColor({ color: isLight ? "#FAF8F4" : "#0B0C10" }).catch(() => {});
    void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
  }, [profile?.theme]);

  // 3. Keyboard visibility listeners for mobile composers
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let removeShow: (() => void) | undefined;
    let removeHide: (() => void) | undefined;

    Keyboard.addListener("keyboardWillShow", () => setIsKeyboardOpen(true))
      .then((h) => {
        removeShow = () => void h.remove();
      })
      .catch(() => {});

    Keyboard.addListener("keyboardDidHide", () => setIsKeyboardOpen(false))
      .then((h) => {
        removeHide = () => void h.remove();
      })
      .catch(() => {});

    return () => {
      removeShow?.();
      removeHide?.();
      setIsKeyboardOpen(false);
    };
  }, [setIsKeyboardOpen]);

  // 4. Deep-link handler (OAuth PKCE callback, magic link, password reset, app links)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let removeUrlListener: (() => void) | undefined;

    const processUrl = async (url: string | undefined) => {
      if (!url) return;
      const result = await handleIncomingAppUrl(url);
      if (!result.handled) return;
      if (result.error) {
        toast.error(result.error);
      }
      if (result.navigateTo) {
        navigate(result.navigateTo, { replace: true });
      }
    };

    CapApp.getLaunchUrl()
      .then((launch) => processUrl(launch?.url))
      .catch(() => {});

    CapApp.addListener("appUrlOpen", (event) => {
      void processUrl(event.url);
    })
      .then((h) => {
        removeUrlListener = () => void h.remove();
      })
      .catch(() => {});

    return () => {
      removeUrlListener?.();
    };
  }, [navigate]);

  // 5. Android hardware back button handling
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let removeBack: (() => void) | undefined;

    CapApp.addListener("backButton", ({ canGoBack }) => {
      // Let active drawers, dialogs, or full-screen games intercept back first
      const backEvent = new CustomEvent("hor:android-back", { cancelable: true });
      const notCanceled = window.dispatchEvent(backEvent);
      if (!notCanceled) return;

      const currentPath = locationPathRef.current;
      if (!ROOT_EXIT_PATHS.has(currentPath) && canGoBack) {
        navigate(-1);
        return;
      }

      if (!ROOT_EXIT_PATHS.has(currentPath)) {
        navigate("/home", { replace: true });
        return;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        void CapApp.exitApp();
      } else {
        lastBackPressRef.current = now;
        toast("Press back again to exit House of Ravana", { duration: 1800 });
      }
    })
      .then((h) => {
        removeBack = () => void h.remove();
      })
      .catch(() => {});

    return () => {
      removeBack?.();
    };
  }, [navigate]);

  // 6. Lifecycle resume: refresh Supabase auth auto-refresh timer when app resumes
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let removeState: (() => void) | undefined;

    CapApp.addListener("appStateChange", ({ isActive }) => {
      if (isActive) {
        void supabase.auth.startAutoRefresh?.();
      } else {
        void supabase.auth.stopAutoRefresh?.();
      }
    })
      .then((h) => {
        removeState = () => void h.remove();
      })
      .catch(() => {});

    return () => {
      removeState?.();
    };
  }, []);

  // 7. Push Notifications registration tied to authenticated session
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    if (user?.id) {
      void initializePushNotifications((path) => navigate(path));
    } else {
      void unregisterPushNotifications();
    }
  }, [user?.id, navigate]);

  return null;
}
