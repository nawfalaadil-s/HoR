import { Capacitor } from "@capacitor/core";
import { SecureStoragePlugin } from "capacitor-secure-storage-plugin";

export interface SupabaseStorageAdapter {
  getItem: (key: string) => Promise<string | null> | string | null;
  setItem: (key: string, value: string) => Promise<void> | void;
  removeItem: (key: string) => Promise<void> | void;
}

function isNativeAndroidOrIos(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Remove any legacy Supabase / House of Ravana auth tokens from plain localStorage
 * when running inside a native Capacitor container.
 */
export function purgePlaintextAuthTokensOnNative(): void {
  if (!isNativeAndroidOrIos() || typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k) continue;
      if (k === "hor_access_token" || (k.startsWith("sb-") && k.endsWith("-auth-token"))) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // non-fatal
  }
}

/**
 * Supabase auth storage adapter:
 * - On native Android/iOS: delegates exclusively to Android Keystore / iOS Keychain via SecureStoragePlugin.
 * - On web browsers: uses standard localStorage.
 */
export const authStorageAdapter: SupabaseStorageAdapter = {
  async getItem(key: string): Promise<string | null> {
    if (isNativeAndroidOrIos()) {
      try {
        const res = await SecureStoragePlugin.get({ key });
        return res?.value ?? null;
      } catch {
        return null;
      }
    }
    try {
      return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (isNativeAndroidOrIos()) {
      await SecureStoragePlugin.set({ key, value });
      purgePlaintextAuthTokensOnNative();
      return;
    }
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // ignore storage quota errors
    }
  },

  async removeItem(key: string): Promise<void> {
    if (isNativeAndroidOrIos()) {
      try {
        await SecureStoragePlugin.remove({ key });
      } catch {
        // key may already be absent
      }
      purgePlaintextAuthTokensOnNative();
      return;
    }
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(key);
      }
    } catch {
      // ignore
    }
  },
};

/**
 * Clear all auth-scoped keys from native secure storage on explicit sign-out or account deletion
 * to prevent any session leakage between accounts.
 */
export async function clearSecureAuthStorage(): Promise<void> {
  purgePlaintextAuthTokensOnNative();
  if (!isNativeAndroidOrIos()) return;
  try {
    const { value: keys } = await SecureStoragePlugin.keys();
    for (const key of keys ?? []) {
      if (key.startsWith("sb-") || key.includes("auth-token") || key.includes("code-verifier")) {
        await SecureStoragePlugin.remove({ key }).catch(() => {});
      }
    }
  } catch {
    // non-fatal
  }
}
