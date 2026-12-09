import type { ApiErrorResponse, ApiSuccess } from "@alamine/shared";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[]>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function resolveApiUrl(path: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (typeof window === "undefined") {
    const internalBase = process.env.INTERNAL_API_URL || "http://127.0.0.1:4000";
    return `${internalBase}/api${cleanPath}`;
  }
  const publicBase = process.env.NEXT_PUBLIC_API_URL || "/api";
  return `${publicBase}${cleanPath}`;
}

export interface ApiFetchOptions extends RequestInit {
  revalidate?: number | false;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { revalidate, headers, ...init } = options;
  const url = resolveApiUrl(path);

  const fetchOptions: RequestInit & { next?: { revalidate?: number | false } } = {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body && !(init.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...headers,
    },
  };

  if (typeof window === "undefined") {
    if (revalidate !== undefined) {
      fetchOptions.next = { revalidate };
    } else if (!init.cache) {
      fetchOptions.cache = "no-store";
    }
  }

  const response = await fetch(url, fetchOptions);
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    if (!response.ok) {
      throw new ApiClientError(
        response.status,
        "HTTP_ERROR",
        `Erreur serveur (${response.status}).`
      );
    }
    return undefined as T;
  }

  const payload = (await response.json()) as ApiSuccess<T> | ApiErrorResponse;

  if (!response.ok || !payload.success) {
    const err = !payload.success
      ? payload.error
      : { code: "HTTP_ERROR", message: `Erreur serveur (${response.status}).` };
    throw new ApiClientError(response.status, err.code, err.message, err.details);
  }

  return payload.data;
}
