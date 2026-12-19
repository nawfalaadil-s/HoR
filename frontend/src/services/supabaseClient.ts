// Developer: Nawfal Aadil S (Co-Founder)
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string;

const isPlaceholderUrl = supabaseUrl?.includes("YOUR_PROJECT_ID");
const isPlaceholderKey = supabaseAnonKey?.includes("your_anon_key_here") || supabaseAnonKey?.length < 20;

export const isSupabaseConfigured = !!supabaseUrl && !!supabaseAnonKey && !isPlaceholderUrl && !isPlaceholderKey;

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
        detectSessionInUrl: true,
      },
      realtime: {
        params: { eventsPerSecond: 10 },
      },
    })
  : createInvalidSupabaseProxy();

export type { User, Session } from "@supabase/supabase-js";


