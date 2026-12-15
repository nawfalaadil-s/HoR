import { Capacitor } from "@capacitor/core";
import { createClient } from "@supabase/supabase-js";
import { authStorageAdapter, purgePlaintextAuthTokensOnNative } from "@/services/secureStorage";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string;

const isPlaceholderUrl = supabaseUrl?.includes("YOUR_PROJECT_ID");
const isPlaceholderKey = supabaseAnonKey?.includes("your_anon_key_here") || supabaseAnonKey?.length < 20;

export const isSupabaseConfigured = !!supabaseUrl && !!supabaseAnonKey && !isPlaceholderUrl && !isPlaceholderKey;

const isNative = (() => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
})();

if (isNative) {
  purgePlaintextAuthTokensOnNative();
}

const errorMessage =
  "Invalid Supabase environment variables. Set VITE_SUPABASE_URL and either VITE_SUPABASE_PUBLISHABLE_KEY or VITE_SUPABASE_ANON_KEY in frontend/.env and restart the dev server.";

const createInvalidSupabaseProxy = () => {
  const handler: ProxyHandler<any> = {
    get: () => createInvalidSupabaseProxy(),
    apply: () => {
      throw new Error(errorMessage);
    },
  };

  return new Proxy(() => {
    throw new Error(errorMessage);
  }, handler);
};

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: !isNative,
        flowType: isNative ? "pkce" : "implicit",
        storage: authStorageAdapter,
      },
      realtime: {
        params: { eventsPerSecond: 10 },
      },
    })
  : createInvalidSupabaseProxy();

export type { User, Session } from "@supabase/supabase-js";
