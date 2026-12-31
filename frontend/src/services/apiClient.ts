/**
 * Centralized REST API configuration and request helpers for FastAPI backend communication.
 * @developer Nawfal Aadil S (Co-Founder)
 */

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

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const inflightGets = new Map<string, Promise<unknown>>();

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  if (options.signal) {
    return fetch(url, buildApiRequestInit(options));
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000);
  try {
    return await fetch(url, buildApiRequestInit({ ...options, signal: controller.signal }));
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  fallbackMessage?: string
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  if (method === "GET" && !options.signal) {
    const existing = inflightGets.get(url);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const exec = (async (): Promise<T> => {
    const res = await apiFetch(path, options);
    const contentType = res.headers.get("content-type") || "";
    const isHtml = contentType.includes("text/html");
    const data = isHtml ? null : await res.json().catch(() => null);

    if (!res.ok) {
      if (isHtml && res.status === 404) {
        throw new ApiError(
          404,
          fallbackMessage ||
            "Backend API service is not configured on this host (set VITE_API_BASE to your FastAPI backend URL)."
        );
      }
      const message =
        data?.error ||
        data?.detail ||
        data?.message ||
        fallbackMessage ||
        `Request failed (HTTP ${res.status})`;
      throw new ApiError(res.status, typeof message === "string" ? message : JSON.stringify(message));
    }

    if (isHtml) {
      throw new ApiError(
        502,
        fallbackMessage ||
          "Received HTML instead of JSON from the API endpoint. Verify VITE_API_BASE configuration."
      );
    }

    return data as T;
  })();

  if (method === "GET" && !options.signal) {
    inflightGets.set(url, exec);
    const cleanup = () => {
      if (inflightGets.get(url) === exec) {
        inflightGets.delete(url);
      }
    };
    void exec.then(cleanup, cleanup);
  }

  return exec;
}

export { buildApiRequestInit, getCsrfToken, getStoredAccessToken };
