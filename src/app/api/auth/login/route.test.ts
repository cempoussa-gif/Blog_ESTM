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

describe("POST /api/auth/login", () => {
  afterEach(() => {
    cookieStore.get.mockReset();
    cookieStore.set.mockReset();
    cookieStore.delete.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("pose une session HttpOnly avec expiration et ne renvoie jamais le jeton", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubEnv("ESTM_BLOG_API_KEY", "never-send-this");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        ["access_token"]: "session-fixture-7",
        expires_in: 600,
        token_type: "Bearer",
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: 17,
        email: "membre@example.test",
        display_name: "Membre ESTM",
        role: "member",
      }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const request = new NextRequest("https://blog.example.test/api/auth/login", {
      method: "POST",
      headers: {
        Origin: "https://blog.example.test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(Object.fromEntries([
        ["email", "membre@example.test"],
        ["password", "synthetic-password"],
      ])),
    });

    const response = await POST(request);
    const responseBody = await response.json() as { member: { displayName: string } };

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(responseBody).toEqual({ member: {
      id: "17",
      email: "membre@example.test",
      displayName: "Membre ESTM",
      role: "member",
    } });
    expect(JSON.stringify(responseBody)).not.toContain("session-fixture-7");
    expect(cookieStore.set).toHaveBeenCalledWith(
      "estm_member_session",
      "session-fixture-7",
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: 600,
      }),
    );
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("never-send-this");
  });

  it("refuse les requêtes cross-origin avant d’appeler le service central", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const request = new NextRequest("https://blog.example.test/api/auth/login", {
      method: "POST",
      headers: {
        Origin: "https://other.example.test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(Object.fromEntries([
        ["email", "membre@example.test"],
        ["password", "synthetic-password"],
      ])),
    });

    const response = await POST(request);

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(cookieStore.set).not.toHaveBeenCalled();
  });
});
