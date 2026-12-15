import { createContext, useContext, useState, useMemo, type ReactNode } from "react";

interface MobileChromeContextValue {
  hideBottomNav: boolean;
  setHideBottomNav: (hide: boolean) => void;
  isKeyboardOpen: boolean;
  setIsKeyboardOpen: (open: boolean) => void;
}

const MobileChromeContext = createContext<MobileChromeContextValue>({
  hideBottomNav: false,
  setHideBottomNav: () => {},
  isKeyboardOpen: false,
  setIsKeyboardOpen: () => {},
});

export function MobileChromeProvider({ children }: { children: ReactNode }) {
  const [hideBottomNav, setHideBottomNav] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  const value = useMemo(
    () => ({
      hideBottomNav,
      setHideBottomNav,
      isKeyboardOpen,
      setIsKeyboardOpen,
    }),
    [hideBottomNav, isKeyboardOpen]
  );

  return <MobileChromeContext.Provider value={value}>{children}</MobileChromeContext.Provider>;
}

export function useMobileChrome() {
  return useContext(MobileChromeContext);
}
