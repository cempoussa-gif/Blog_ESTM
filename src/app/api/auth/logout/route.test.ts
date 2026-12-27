import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const cookieStore = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => cookieStore,
}));

import { POST } from "./route";

describe("POST /api/auth/logout", () => {
  afterEach(() => {
    cookieStore.get.mockReset();
    cookieStore.set.mockReset();
    cookieStore.delete.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("invalide le Bearer côté API et efface le cookie local", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "synthetic-member-token" });
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Response(null, { status: 204 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const request = new NextRequest("https://blog.example.test/api/auth/logout", {
      method: "POST",
      headers: { Origin: "https://blog.example.test" },
    });

    const response = await POST(request);

    expect(response.status).toBe(204);
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.example.test/api/v1/auth/logout");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "POST",
      headers: { Authorization: "Bearer synthetic-member-token" },
      cache: "no-store",
    });
    expect(response.headers.get("set-cookie")).toContain("estm_member_session=");
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  });

  it("efface la session locale même si l’API est indisponible", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "synthetic-member-token" });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    const request = new NextRequest("https://blog.example.test/api/auth/logout", {
      method: "POST",
      headers: { Origin: "https://blog.example.test" },
    });

    const response = await POST(request);
    const body = await response.json() as { error: string; localSessionCleared: boolean };

    expect(response.status).toBe(503);
    expect(body).toEqual({ error: "remote_logout_failed", localSessionCleared: true });
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(JSON.stringify(body)).not.toContain("synthetic-member-token");
  });

  it("termine après cinq secondes si le logout distant reste suspendu", async () => {
    vi.useFakeTimers();
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "synthetic-member-token" });
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Promise<Response>(() => undefined);
    });
    vi.stubGlobal("fetch", fetchMock);
    const request = new NextRequest("https://blog.example.test/api/auth/logout", {
      method: "POST",
      headers: { Origin: "https://blog.example.test" },
    });

    const responsePromise = POST(request);
    await vi.advanceTimersByTimeAsync(5_000);
    const response = await responsePromise;
    const body = await response.json() as { error: string; localSessionCleared: boolean };

    expect(response.status).toBe(504);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(body).toEqual({ error: "remote_logout_failed", localSessionCleared: true });
    expect(JSON.stringify(body)).not.toContain("synthetic-member-token");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      signal: expect.any(AbortSignal),
    });
  });

  it("considère le 401 distant comme une session déjà invalidée et efface le cookie", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "synthetic-member-token" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));
    const request = new NextRequest("https://blog.example.test/api/auth/logout", {
      method: "POST",
      headers: { Origin: "https://blog.example.test" },
    });

    const response = await POST(request);

    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});
