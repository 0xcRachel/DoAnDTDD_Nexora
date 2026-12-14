import { normalizeFields } from "./normalize";

import { ApiError, type ApiFieldErrors } from "./api.error";
export { ApiError, fieldError, messageOf } from "./api.error";
export type { ApiFieldErrors } from "./api.error";

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  form?: FormData;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

let csrfRequest: Promise<void> | null = null;

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/** Sanctum needs the XSRF cookie before the first state-changing request. */
export function ensureCsrf(): Promise<void> {
  if (csrfRequest === null) {
    csrfRequest = fetch("/sanctum/csrf-cookie", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    }).then(() => undefined);
  }
  return csrfRequest;
}

function resetCsrf(): void {
  csrfRequest = null;
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const isJson = (response.headers.get("content-type") ?? "").includes("application/json");

  if (!response.ok) {
    let code = "request_failed";
    let message = `Yêu cầu thất bại (${response.status}).`;
    let fields: ApiFieldErrors = {};

    if (isJson && text) {
      const data = JSON.parse(text) as {
        error?: { code?: string; message?: string; fields?: Record<string, string[] | string> };
        message?: string;
        errors?: Record<string, string[]>;
      };
      code = data.error?.code ?? code;
      message = data.error?.message ?? data.message ?? message;
      fields = normalizeFields(data.error?.fields ?? data.errors);
    }

    throw new ApiError(response.status, code, message, fields);
  }

  if (!text) return undefined as T;
  return (isJson ? JSON.parse(text) : text) as T;
}

/** Browser-side API call, always same-origin through the Vite proxy. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? (options.body !== undefined || options.form ? "POST" : "GET");
  const mutating = method !== "GET";

  if (mutating) await ensureCsrf();

  const send = async (): Promise<Response> => {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...options.headers,
    };

    const token = readCookie("XSRF-TOKEN");
    if (token) headers["X-XSRF-TOKEN"] = token;

    let body: BodyInit | undefined;
    if (options.form) {
      body = options.form;
    } else if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(options.body);
    }

    try {
      return await fetch(path, {
        method,
        headers,
        body,
        credentials: "same-origin",
        signal: options.signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      throw new ApiError(0, "network_error", "Không kết nối được tới máy chủ.");
    }
  };

  let response = await send();

  // Expired CSRF token: refresh the cookie once and replay the request.
  if (response.status === 419 && mutating) {
    resetCsrf();
    await ensureCsrf();
    response = await send();
  }

  return parse<T>(response);
}

export function queryString(params: Record<string, string | number | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== "") search.set(key, String(value));
  }
  const result = search.toString();
  return result ? `?${result}` : "";
}

