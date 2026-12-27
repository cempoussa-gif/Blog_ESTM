import { cookies } from "next/headers";
import type { Member, TokenRead } from "@/domain/auth";

export const MEMBER_SESSION_COOKIE = "estm_member_session";
const MEMBER_API_TIMEOUT_MS = 5_000;

export class MemberApiError extends Error {
  constructor(readonly status: number) {
    super("La session membre n’a pas pu être traitée.");
    this.name = "MemberApiError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseTokenRead(value: unknown): TokenRead | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.access_token !== "string"
    || value.access_token.length === 0
    || typeof value.expires_in !== "number"
    || !Number.isSafeInteger(value.expires_in)
    || value.expires_in <= 0
    || typeof value.token_type !== "string"
    || value.token_type.toLowerCase() !== "bearer"
  ) return null;

  return {
    credential: value.access_token,
    expiresIn: value.expires_in,
    tokenType: "Bearer",
  };
}

export function parseMemberRead(value: unknown): Member | null {
  if (!isRecord(value)) return null;
  const id = value.id;
  const email = value.email;
  const displayName = value.display_name;
  const role = value.role;
  if (
    (typeof id !== "number" && typeof id !== "string")
    || String(id).length === 0
    || typeof email !== "string"
    || typeof displayName !== "string"
    || typeof role !== "string"
  ) return null;

  return { id: String(id), email, displayName, role };
}

function apiBaseUrl(): string {
  const configuredUrl = process.env.ESTM_BLOG_API_URL;
  if (!configuredUrl) throw new MemberApiError(503);
  try {
    const url = new URL(configuredUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
    return url.toString().endsWith("/") ? url.toString() : `${url.toString()}/`;
  } catch {
    throw new MemberApiError(503);
  }
}

async function requestJson(path: string, init: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(new URL(path, apiBaseUrl()), { ...init, cache: "no-store" });
  } catch {
    throw new MemberApiError(503);
  }
  if (!response.ok) throw new MemberApiError(response.status);
  try {
    return await response.json() as unknown;
  } catch {
    throw new MemberApiError(502);
  }
}

export async function fetchMember(accessToken: string): Promise<Member> {
  const value = await requestJson("api/v1/auth/me", {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const member = parseMemberRead(value);
  if (!member) throw new MemberApiError(502);
  return member;
}

export async function loginMember(email: string, password: string): Promise<{ token: TokenRead; member: Member }> {
  const value = await requestJson("api/v1/auth/login", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });
  const session = parseTokenRead(value);
  if (!session) throw new MemberApiError(502);
  const member = await fetchMember(session.credential);
  return { token: session, member };
}

export async function logoutMember(accessToken: string): Promise<void> {
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const deadline = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        controller.abort();
        reject(new MemberApiError(504));
      }, MEMBER_API_TIMEOUT_MS);
    });
    const response = await Promise.race([
      fetch(new URL("api/v1/auth/logout", apiBaseUrl()), {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
        signal: controller.signal,
      }),
      deadline,
    ]);
    if (response.status === 401) return;
    if (!response.ok) throw new MemberApiError(response.status);
  } catch (error) {
    if (error instanceof MemberApiError) throw error;
    throw new MemberApiError(503);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

export async function getSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(MEMBER_SESSION_COOKIE)?.value ?? null;
}

export async function getCurrentMember(): Promise<Member | null> {
  const token = await getSessionToken();
  if (!token) return null;
  return fetchMember(token);
}

export async function setMemberSessionCookie(
  token: TokenRead,
  secure: boolean,
): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(MEMBER_SESSION_COOKIE, token.credential, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: token.expiresIn,
    expires: new Date(Date.now() + token.expiresIn * 1000),
  });
}

export async function clearMemberSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(MEMBER_SESSION_COOKIE);
}

export function isSecureRequest(request: Request): boolean {
  if (process.env.NODE_ENV === "production") return true;
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function safeReturnPath(value: string | null | undefined, fallback = "/"): string {
  if (
    !value
    || !value.startsWith("/")
    || value.startsWith("//")
    || value.includes("\\")
    || /%(?:2f|5c)/i.test(value)
    || /[\u0000-\u001f]/.test(value)
  ) return fallback;
  try {
    const parsed = new URL(value, "https://blog.example.test");
    return parsed.origin === "https://blog.example.test" ? `${parsed.pathname}${parsed.search}${parsed.hash}` : fallback;
  } catch {
    return fallback;
  }
}

export function sessionExpiredPath(returnTo: string): string {
  const safePath = safeReturnPath(returnTo);
  return `/api/auth/session-expired?next=${encodeURIComponent(safePath)}`;
}
