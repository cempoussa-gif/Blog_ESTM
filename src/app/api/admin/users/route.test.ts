import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  getSessionToken: vi.fn(),
  getCurrentMember: vi.fn(),
  clearMemberSessionCookie: vi.fn(),
}));

const accountRead = {
  id: 42,
  email: "tierce@example.test",
  display_name: "Compte synthétique",
  role: "student",
  is_active: true,
  created_at: "2026-12-26T14:00:00Z",
};

vi.mock("@/features/auth/member-session", () => ({
  ...auth,
  MemberApiError: class extends Error {
    constructor(readonly status: number) {
      super("session");
    }
  },
}));

import { POST } from "./route";

function request(body: unknown, origin = "https://blog.example.test") {
  return new NextRequest("https://blog.example.test/api/admin/users", {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/admin/users", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("refuse une origine étrangère", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(request({
      email: "tierce@example.test",
      display_name: "Compte synthétique",
      role: "member",
      password_mode: "manual",
      password: "synthetic-password",
    }, "https://other.example.test"));

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuse sans cookie", async () => {
    auth.getSessionToken.mockResolvedValue(null);
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request({
      email: "tierce@example.test",
      display_name: "Compte synthétique",
      role: "member",
      password_mode: "manual",
      password: "synthetic-password",
    }));

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuse un membre ordinaire", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    auth.getSessionToken.mockResolvedValue("synthetic-member-token");
    auth.getCurrentMember.mockResolvedValue({
      id: "1",
      email: "member@example.test",
      displayName: "Membre synthétique",
      role: "member",
    });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request({
      email: "tierce@example.test",
      display_name: "Compte synthétique",
      role: "member",
      password_mode: "manual",
      password: "synthetic-password",
    }));

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejette super_admin forgé avant tout appel upstream", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    auth.getSessionToken.mockResolvedValue("synthetic-super-admin-token");
    auth.getCurrentMember.mockResolvedValue({
      id: "9",
      email: "admin@example.test",
      displayName: "Admin synthétique",
      role: "super_admin",
    });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request({
      email: "tierce@example.test",
      display_name: "Compte synthétique",
      role: "super_admin",
      password_mode: "manual",
      password: "synthetic-password",
    }));

    expect(response.status).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("utilise le Bearer, le contrat exact et aucun ApiKey pour une création 201", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubEnv("ESTM_BLOG_API_KEY", "never-send-this");
    auth.getSessionToken.mockResolvedValue("synthetic-super-admin-token");
    auth.getCurrentMember.mockResolvedValue({
      id: "9",
      email: "admin@example.test",
      displayName: "Admin synthétique",
      role: "super_admin",
    });
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Response(JSON.stringify(accountRead), { status: 201 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request({
      email: "tierce@example.test",
      display_name: "Compte synthétique",
      role: "student",
      password_mode: "manual",
      password: "synthetic-password",
    }));
    const result = await response.json() as unknown;

    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(result).toEqual({
      created: true,
      account: {
        id: 42,
        email: "tierce@example.test",
        display_name: "Compte synthétique",
        role: "student",
        created_at: "2026-12-26T14:00:00Z",
      },
    });
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.example.test/api/v1/admin/users");
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      email: "tierce@example.test",
      display_name: "Compte synthétique",
      role: "student",
      password_mode: "manual",
      password: "synthetic-password",
    });
    expect([...new Headers(fetchMock.mock.calls[0][1]?.headers).entries()]).toEqual([
      ["accept", "application/json"],
      ["authorization", "Bearer synthetic-super-admin-token"],
      ["content-type", "application/json"],
    ]);
    expect(fetchMock.mock.calls[0][1]?.redirect).toBe("error");
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("never-send-this");
    expect(JSON.stringify(result)).not.toContain("synthetic-password");
    expect(JSON.stringify(result)).not.toContain("synthetic-super-admin-token");
  });

  it("refuse une confirmation 201 malformée sans divulguer la réponse amont", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    auth.getSessionToken.mockResolvedValue("synthetic-super-admin-token");
    auth.getCurrentMember.mockResolvedValue({
      id: "9",
      email: "admin@example.test",
      displayName: "Admin synthétique",
      role: "super_admin",
    });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({ id: 42, detail: "private upstream diagnostic", password: "private" }),
      { status: 201 },
    )));

    const response = await POST(request({
      email: "tierce@example.test",
      display_name: "Compte synthétique",
      role: "student",
      password_mode: "manual",
      password: "synthetic-password",
    }));
    const result = await response.text();

    expect(response.status).toBe(502);
    expect(result).toContain("UPSTREAM_ERROR");
    expect(result).not.toContain("private upstream diagnostic");
    expect(result).not.toContain("synthetic-password");
    expect(result).not.toContain("synthetic-super-admin-token");
  });

  it.each([
    { status: 409, code: "CONFLICT" },
    { status: 422, code: "VALIDATION" },
    { status: 502, code: "UPSTREAM_ERROR" },
    { status: 503, code: "SERVICE_UNAVAILABLE" },
  ])("mappe $status sans faux succès", async ({ status, code }) => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    auth.getSessionToken.mockResolvedValue("synthetic-super-admin-token");
    auth.getCurrentMember.mockResolvedValue({
      id: "9",
      email: "admin@example.test",
      displayName: "Admin synthétique",
      role: "super_admin",
    });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("private", { status })));

    const response = await POST(request({
      email: "tierce@example.test",
      display_name: "Compte synthétique",
      role: "member",
      password_mode: "manual",
      password: "synthetic-password",
    }));
    const result = await response.json() as { code: string };

    expect(response.status).toBe(status);
    expect(result.code).toBe(code);
  });

  it("gère une erreur réseau explicitement", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    auth.getSessionToken.mockResolvedValue("synthetic-super-admin-token");
    auth.getCurrentMember.mockResolvedValue({
      id: "9",
      email: "admin@example.test",
      displayName: "Admin synthétique",
      role: "super_admin",
    });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("private network"); }));

    const response = await POST(request({
      email: "tierce@example.test",
      display_name: "Compte synthétique",
      role: "member",
      password_mode: "manual",
      password: "synthetic-password",
    }));
    const result = await response.json() as { code: string; error: string };

    expect(response.status).toBe(503);
    expect(result.code).toBe("NETWORK_ERROR");
    expect(result.error).toMatch(/compte peut déjà avoir été créé/i);
    expect(result.error).toMatch(/aucun nouvel envoi automatique/i);
  });

  it("mappe le timeout en état incertain sans détails amont", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    auth.getSessionToken.mockResolvedValue("synthetic-super-admin-token");
    auth.getCurrentMember.mockResolvedValue({
      id: "9",
      email: "admin@example.test",
      displayName: "Admin synthétique",
      role: "super_admin",
    });
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})));
    vi.useFakeTimers();

    const responsePromise = POST(request({
      email: "tierce@example.test",
      display_name: "Compte synthétique",
      role: "member",
      password_mode: "manual",
      password: "synthetic-password",
    }));
    await vi.advanceTimersByTimeAsync(5_000);
    const response = await responsePromise;
    const result = await response.json() as { code: string; error: string };

    expect(response.status).toBe(504);
    expect(result.code).toBe("TIMEOUT");
    expect(result.error).toMatch(/compte peut déjà avoir été créé/i);
    expect(result.error).toMatch(/aucun nouvel envoi automatique/i);
  });
});
