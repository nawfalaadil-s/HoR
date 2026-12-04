export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("hor_access_token");
}

export function getCsrfToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)hor_csrftoken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function buildApiHeaders(headers: HeadersInit = {}): HeadersInit {
  const accessToken = getStoredAccessToken();
  const csrfToken = getCsrfToken();
  const baseHeaders: Record<string, string> = {
    "Content-Type": "application/json",
  };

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
  return {
    ...options,
    headers: buildApiHeaders(options.headers ?? {}),
  };
}
