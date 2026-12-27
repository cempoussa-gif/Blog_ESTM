import { afterEach, describe, expect, it, vi } from "vitest";

const cookieStore = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => cookieStore,
}));

import { GET } from "./route";

describe("GET /api/auth/me", () => {
  afterEach(() => {
    cookieStore.get.mockReset();
    cookieStore.set.mockReset();
    cookieStore.delete.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("renvoie le profil sans cache et efface la session expirée", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "expired-member-token" });
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Response(null, { status: 401 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET();
    const result = await response.json() as { error: string };

    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(result.error).toBe("session_expired");
    expect(cookieStore.delete).toHaveBeenCalledWith("estm_member_session");
    expect([...new Headers(fetchMock.mock.calls[0][1]?.headers).entries()]).toContainEqual([
      "authorization",
      "Bearer expired-member-token",
    ]);
  });

  it("répond 401 sans appeler l’API sans cookie", async () => {
    cookieStore.get.mockReturnValue(undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
