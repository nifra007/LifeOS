"use client";
import { toast } from "sonner";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (res.status === 401 && typeof window !== "undefined") {
    // Session abgelaufen → harter Redirect zur Anmeldung (außerhalb von React)
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/login";
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? `Fehler ${res.status}`);
  return data as T;
}

export const fetcher = <T,>(url: string) => request<T>(url);

/** Mutationen: zeigt Fehler als Toast und wirft weiter. */
export const api = {
  async post<T = unknown>(url: string, body?: unknown) {
    return wrap(() => request<T>(url, { method: "POST", body: JSON.stringify(body ?? {}) }));
  },
  async put<T = unknown>(url: string, body: unknown) {
    return wrap(() => request<T>(url, { method: "PUT", body: JSON.stringify(body) }));
  },
  async patch<T = unknown>(url: string, body: unknown) {
    return wrap(() => request<T>(url, { method: "PATCH", body: JSON.stringify(body) }));
  },
  async del<T = unknown>(url: string) {
    return wrap(() => request<T>(url, { method: "DELETE" }));
  },
};

async function wrap<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Unbekannter Fehler");
    throw err;
  }
}
