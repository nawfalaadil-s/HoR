/**
 * Centralized REST API configuration and request helpers for FastAPI backend communication.
 */

import { Capacitor } from "@capacitor/core";
import { buildApiRequestInit, getCsrfToken, getStoredAccessToken } from "@/utils/apiAuth";

/**
 * Normalize VITE_API_BASE into the `/api/cassie` prefix mounted on the FastAPI app
 * (FastAPI mounts identical versioned routers at `/api/v1` and `/api/cassie`).
 */
export function normalizeApiBase(base: string): string {
  const trimmed = (base || "/api/cassie").trim().replace(/\/+$/, "");
  if (!trimmed || trimmed === "/") return "/api/cassie";
  if (trimmed.endsWith("/api/cassie")) return trimmed;
  if (trimmed.endsWith("/api/v1")) return trimmed;
  if (trimmed.endsWith("/api")) return `${trimmed}/cassie`;
  return `${trimmed}/api/cassie`;
}

export const API_BASE = normalizeApiBase(
  (import.meta as any).env?.VITE_API_BASE ||
    (import.meta as any).env?.VITE_API_URL ||
    "/api/cassie"
);

if (
  (() => {
    try {
      return Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  })() &&
  API_BASE.startsWith("/")
) {
  console.warn(
    "[apiClient] Native Capacitor build has a relative VITE_API_BASE (%s). Set VITE_API_BASE to your HTTPS Render backend URL (e.g. https://your-service.onrender.com/api/cassie).",
    API_BASE
  );
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  return fetch(url, buildApiRequestInit(options));
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  fallbackMessage?: string
): Promise<T> {
  const res = await apiFetch(path, options);
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      data?.error ||
      data?.detail ||
      data?.message ||
      fallbackMessage ||
      `Request failed (HTTP ${res.status})`;
    throw new ApiError(res.status, typeof message === "string" ? message : JSON.stringify(message));
  }

  return data as T;
}

export { buildApiRequestInit, getCsrfToken, getStoredAccessToken };
