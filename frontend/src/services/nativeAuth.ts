import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { supabase } from "@/services/supabaseClient";

export const NATIVE_APP_SCHEME = "com.houseofravana.app";
export const NATIVE_AUTH_CALLBACK_URL = `${NATIVE_APP_SCHEME}://auth/callback`;
export const NATIVE_RESET_PASSWORD_URL = `${NATIVE_APP_SCHEME}://reset-password`;

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getPublicWebOrigin(): string {
  const configured = (import.meta as any).env?.VITE_PUBLIC_WEB_URL as string | undefined;
  if (isNativePlatform()) {
    return (configured || "https://houseofravana.app").replace(/\/+$/, "");
  }
  return typeof window !== "undefined" ? window.location.origin : (configured || "https://houseofravana.app");
}

export function getAuthRedirectUrl(path = ""): string {
  if (isNativePlatform()) {
    return path === "/reset-password" ? NATIVE_RESET_PASSWORD_URL : NATIVE_AUTH_CALLBACK_URL;
  }
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return path ? `${origin}${path}` : origin;
}

/**
 * Initiate Google OAuth via Supabase Auth.
 * On native Android, opens Chrome Custom Tabs via @capacitor/browser using PKCE and
 * redirects back to com.houseofravana.app://auth/callback.
 */
export async function signInWithGoogleOAuth(): Promise<{ error: { message?: string; code?: string; status?: number } | null }> {
  if (!isNativePlatform()) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    return { error };
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: NATIVE_AUTH_CALLBACK_URL,
      skipBrowserRedirect: true,
      queryParams: {
        access_type: "offline",
        prompt: "select_account",
      },
    },
  });

  if (error) return { error };
  if (!data?.url) {
    return { error: { message: "OAuth provider did not return an authorization URL." } };
  }

  const parsed = new URL(data.url);
  if (parsed.protocol !== "https:") {
    return { error: { message: "Blocked non-HTTPS OAuth redirect URL." } };
  }

  await Browser.open({
    url: data.url,
    presentationStyle: "popover",
  });

  return { error: null };
}

export interface DeepLinkResult {
  handled: boolean;
  navigateTo?: string;
  error?: string;
}

const ALLOWED_IN_APP_PREFIXES = [
  "/home",
  "/explore",
  "/cassie",
  "/cassie-guide",
  "/kingdom",
  "/guilds",
  "/profile",
  "/messages",
  "/notifications",
  "/post/",
  "/games",
  "/privacy",
  "/security",
  "/settings",
  "/reset-password",
  "/impact",
  "/time-well-spent",
  "/community-council",
  "/journey",
  "/creations",
];

function sanitizeTargetPath(candidate: string): string {
  if (!candidate.startsWith("/")) return "/home";
  if (ALLOWED_IN_APP_PREFIXES.some((prefix) => candidate === prefix || candidate.startsWith(prefix))) {
    return candidate;
  }
  return "/home";
}

/**
 * Process incoming custom-scheme (`com.houseofravana.app://...`) or HTTPS App Links
 * for OAuth PKCE callbacks, magic links, password resets, and in-app navigation.
 */
export async function handleIncomingAppUrl(rawUrl: string): Promise<DeepLinkResult> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { handled: false };
  }

  const isCustomScheme = parsed.protocol === `${NATIVE_APP_SCHEME}:`;
  const isVerifiedDomain =
    parsed.protocol === "https:" &&
    (parsed.hostname === "houseofravana.app" ||
      parsed.hostname === "www.houseofravana.app" ||
      parsed.hostname === "houseofravana.com" ||
      parsed.hostname === "www.houseofravana.com");

  if (!isCustomScheme && !isVerifiedDomain) {
    return { handled: false };
  }

  const queryParams = parsed.searchParams;
  const hashParams = new URLSearchParams(parsed.hash.startsWith("#") ? parsed.hash.slice(1) : parsed.hash);

  const authError =
    queryParams.get("error_description") ||
    queryParams.get("error") ||
    hashParams.get("error_description") ||
    hashParams.get("error");

  if (authError) {
    await Browser.close().catch(() => {});
    return {
      handled: true,
      navigateTo: "/login",
      error: authError,
    };
  }

  const code = queryParams.get("code");
  const accessToken = hashParams.get("access_token") || queryParams.get("access_token");
  const refreshToken = hashParams.get("refresh_token") || queryParams.get("refresh_token") || "";
  const linkType = hashParams.get("type") || queryParams.get("type");

  if (code && typeof supabase.auth.exchangeCodeForSession === "function") {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    await Browser.close().catch(() => {});
    if (error) {
      return { handled: true, navigateTo: "/login", error: error.message };
    }
    const isRecovery = parsed.host === "reset-password" || parsed.pathname === "/reset-password" || linkType === "recovery";
    return {
      handled: true,
      navigateTo: isRecovery ? "/reset-password" : "/home",
    };
  }

  if (accessToken && typeof supabase.auth.setSession === "function") {
    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    await Browser.close().catch(() => {});
    if (error) {
      return { handled: true, navigateTo: "/login", error: error.message };
    }
    const isRecovery = parsed.host === "reset-password" || parsed.pathname === "/reset-password" || linkType === "recovery";
    return {
      handled: true,
      navigateTo: isRecovery ? "/reset-password" : "/home",
    };
  }

  // Standard in-app route deep link (e.g. com.houseofravana.app://post/123 or https://houseofravana.app/guilds/x)
  const reconstructedPath = isCustomScheme
    ? `/${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}${parsed.search}`
    : `${parsed.pathname}${parsed.search}`;

  if (reconstructedPath === "/auth/callback" || reconstructedPath === "//auth/callback") {
    await Browser.close().catch(() => {});
    return { handled: true, navigateTo: "/home" };
  }

  return {
    handled: true,
    navigateTo: sanitizeTargetPath(reconstructedPath),
  };
}
