import { redirect } from "@remix-run/node";

import { normalizeFields, type ApiFieldErrors } from "./normalize";
import type { Bootstrap, Me } from "./types";

/**
 * SSR talks to the API over loopback. The browser never uses this origin: Vite
 * proxies /api and friends from localhost:5173, so cookies stay first-party.
 */
const API_ORIGIN = process.env.API_ORIGIN ?? "http://127.0.0.1:8000";
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN ?? "http://localhost:5173";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields: ApiFieldErrors = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    fields?: Record<string, string[] | string>;
  };
  message?: string;
}

/** A server-side request that carries the visitor's cookies and SPA origin. */
export async function apiFetch(
  request: Request,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("Origin", FRONTEND_ORIGIN);
  headers.set("X-Requested-With", "XMLHttpRequest");

  const cookie = request.headers.get("Cookie");
  if (cookie) headers.set("Cookie", cookie);

  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${API_ORIGIN}${path}`, {
    ...init,
    headers,
    redirect: "manual",
  });
}

export async function apiJson<T>(
  request: Request,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await apiFetch(request, path, init);
  const text = await response.text();
  const data = text ? (JSON.parse(text) as T & ErrorEnvelope) : null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.error?.code ?? "request_failed",
      data?.error?.message ?? data?.message ?? "Yêu cầu không thành công.",
      normalizeFields(data?.error?.fields),
    );
  }

  return data as T;
}

export async function fetchPublicBootstrap(request: Request): Promise<Bootstrap | null> {
  try {
    const response = await apiFetch(request, "/api/v1/bootstrap");
    if (!response.ok) return null;
    return (await response.json()) as Bootstrap;
  } catch {
    return null;
  }
}

/** Bootstrap for authenticated pages. Redirects to /login when the session is gone. */
export async function requireBootstrap(
  request: Request,
): Promise<Bootstrap & { user: Me }> {
  const bootstrap = await fetchPublicBootstrap(request);

  if (!bootstrap?.user) {
    const url = new URL(request.url);
    const target = `${url.pathname}${url.search}`;
    throw redirect(`/login?redirectTo=${encodeURIComponent(target)}`);
  }

  if (bootstrap.features.require_email_verification && !bootstrap.user.email_verified) {
    const url = new URL(request.url);
    throw redirect("/verify-email?redirectTo=" + encodeURIComponent(url.pathname + url.search));
  }

  return bootstrap as Bootstrap & { user: Me };
}

export async function requireModerator(request: Request): Promise<Me> {
  const { user } = await requireBootstrap(request);

  if (!user.is_moderator) {
    throw redirect("/app");
  }

  return user;
}

export { safeRedirect } from "./redirect";
