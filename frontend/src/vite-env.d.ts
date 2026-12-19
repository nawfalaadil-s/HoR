/// <reference types="vite/client" />
// Developer: Nawfal Aadil S (Co-Founder)

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_SUPABASE_PROJECT_ID?: string;
  readonly VITE_API_BASE?: string;
  readonly VITE_API_URL?: string;
  readonly VITE_CASSIE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
