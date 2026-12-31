// Developer: Nawfal Aadil S (Co-Founder)
let inMemoryAccessToken: string | null = null;

export function setInMemoryAccessToken(token: string | null): void {
  inMemoryAccessToken = token || null;
  if (typeof window !== "undefined") {
    try {
      // Remove any legacy duplicate localStorage token copy
      window.localStorage.removeItem("hor_access_token");
    } catch {
      // ignore storage errors
    }
  }
}

export function getStoredAccessToken(): string | null {
  if (inMemoryAccessToken) return inMemoryAccessToken;
  if (typeof window === "undefined") return null;
  // Backward-compatible fallback for tests that mock localStorage directly
  return window.localStorage.getItem("hor_access_token");
}

export function getCsrfToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)hor_csrftoken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function buildApiHeaders(headers: HeadersInit = {}, includeJsonContentType = true): HeadersInit {
  const accessToken = getStoredAccessToken();
  const csrfToken = getCsrfToken();
  const baseHeaders: Record<string, string> = {};
  if (includeJsonContentType) {
    baseHeaders["Content-Type"] = "application/json";
  }

  if (accessToken) {
    baseHeaders.Authorization = `Bearer ${accessToken}`;
  }

  if (csrfToken) {
    baseHeaders["X-CSRFToken"] = csrfToken;
  }

  return {
    ...baseHeaders,
    ...(headers as Record<string, string>),
  };
}

export function buildApiRequestInit(options: RequestInit = {}): RequestInit {
  const isMultipart = typeof FormData !== "undefined" && options.body instanceof FormData;
  return {
    ...options,
    headers: buildApiHeaders(options.headers ?? {}, !isMultipart),
  };
}
