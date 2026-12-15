import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Network } from "@capacitor/network";
import { onlineManager } from "@tanstack/react-query";
import { WifiOff } from "lucide-react";

export function useNetworkStatus(): { isConnected: boolean; connectionType: string } {
  const [isConnected, setIsConnected] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [connectionType, setConnectionType] = useState<string>("unknown");

  useEffect(() => {
    let active = true;
    let removeListener: (() => void) | undefined;

    const syncState = (connected: boolean, type = "unknown") => {
      if (!active) return;
      setIsConnected(connected);
      setConnectionType(type);
      onlineManager.setOnline(connected);
    };

    const onBrowserOnline = () => syncState(true, "browser");
    const onBrowserOffline = () => syncState(false, "none");

    window.addEventListener("online", onBrowserOnline);
    window.addEventListener("offline", onBrowserOffline);

    if (Capacitor.isNativePlatform()) {
      Network.getStatus()
        .then((status) => syncState(status.connected, status.connectionType))
        .catch(() => {});

      Network.addListener("networkStatusChange", (status) => {
        syncState(status.connected, status.connectionType);
      })
        .then((handle) => {
          removeListener = () => {
            void handle.remove();
          };
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      window.removeEventListener("online", onBrowserOnline);
      window.removeEventListener("offline", onBrowserOffline);
      removeListener?.();
    };
  }, []);

  return { isConnected, connectionType };
}

export function OfflineBanner() {
  const { isConnected } = useNetworkStatus();

  if (isConnected) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 w-full bg-cosmic-terracotta text-cosmic-space px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 safe-area-pt"
    >
      <WifiOff size={14} aria-hidden="true" />
      <span>You are offline. Changes and live updates will resume when reconnected.</span>
    </div>
  );
}
