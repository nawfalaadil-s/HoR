// Developer: Nawfal Aadil S (Co-Founder)
import { createContext, useContext, type ReactNode } from "react";
import { useWebRTCCall } from "@/hooks/useWebRTCCall";

type CallContextValue = ReturnType<typeof useWebRTCCall>;

const CallContext = createContext<CallContextValue | null>(null);

export function CallProvider({ children }: { children: ReactNode }) {
  const value = useWebRTCCall();
  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
}

export function useCall(): CallContextValue {
  const ctx = useContext(CallContext);
  if (!ctx) {
    throw new Error("useCall must be used inside <CallProvider>");
  }
  return ctx;
}
