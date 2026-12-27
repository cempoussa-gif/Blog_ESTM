import type { AdminAccountCreate, AdminAccountCreated } from "@/domain/auth";

const ADMIN_ACCOUNT_TIMEOUT_MS = 5_000;

export class AdminAccountWriteError extends Error {
  constructor(
    readonly status: number,
    readonly kind: "http" | "network" | "timeout" | "invalid-response",
  ) {
    super("Le compte tiers n’a pas pu être créé.");
    this.name = "AdminAccountWriteError";
  }
}

function apiBaseUrl(): string {
  const configuredUrl = process.env.ESTM_BLOG_API_URL;
  if (!configuredUrl) throw new AdminAccountWriteError(503, "network");
  try {
    const url = new URL(configuredUrl);
    const localDevelopmentHost = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    const isHttps = url.protocol === "https:";
    const isLocalDevelopment = process.env.NODE_ENV === "development"
      || process.env.NODE_ENV === "test";
    const isAllowedLocalHttp = url.protocol === "http:"
      && isLocalDevelopment
      && localDevelopmentHost;
    if (
      (!isHttps && !isAllowedLocalHttp)
      || url.username.length > 0
      || url.password.length > 0
    ) {
      throw new Error();
    }
    return url.toString().endsWith("/") ? url.toString() : `${url.toString()}/`;
  } catch {
    throw new AdminAccountWriteError(503, "network");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mapAdminAccountCreated(value: unknown): AdminAccountCreated {
  if (!isRecord(value)) throw new AdminAccountWriteError(502, "invalid-response");
  const { id, email, display_name: displayName, role, is_active: isActive, created_at: createdAt } = value;
  if (
    typeof id !== "number"
    || !Number.isInteger(id)
    || (email !== null && typeof email !== "string")
    || typeof displayName !== "string"
    || (role !== "member" && role !== "student")
    || typeof isActive !== "boolean"
    || typeof createdAt !== "string"
    || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(createdAt)
    || !Number.isFinite(Date.parse(createdAt))
  ) {
    throw new AdminAccountWriteError(502, "invalid-response");
  }
  return {
    created: true,
    account: {
      id,
      email,
      display_name: displayName,
      role,
      created_at: createdAt,
    },
  };
}

export async function createAdminAccount(
  command: AdminAccountCreate,
  accessToken: string,
): Promise<AdminAccountCreated> {
  const endpoint = new URL("api/v1/admin/users", apiBaseUrl());
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const request = async (): Promise<AdminAccountCreated> => {
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(command),
        cache: "no-store",
        redirect: "error",
        signal: controller.signal,
      });
    } catch {
      throw new AdminAccountWriteError(503, "network");
    }

    if (response.status !== 201) {
      throw new AdminAccountWriteError(response.status, "http");
    }

    let responseBody: unknown;
    try {
      responseBody = await response.json() as unknown;
    } catch {
      throw new AdminAccountWriteError(502, "invalid-response");
    }
    return mapAdminAccountCreated(responseBody);
  };

  const timeout = new Promise<never>((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new AdminAccountWriteError(504, "timeout"));
    }, ADMIN_ACCOUNT_TIMEOUT_MS);
  });

  try {
    return await Promise.race([request(), timeout]);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}
