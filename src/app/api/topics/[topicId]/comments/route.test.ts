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

function request(body: unknown, origin = "https://blog.example.test") {
  return new NextRequest("https://blog.example.test/api/topics/42/comments", {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

function context() {
  return { params: Promise.resolve({ topicId: "42" }) };
}

describe("POST /api/topics/[topicId]/comments", () => {
  afterEach(() => {
    cookieStore.get.mockReset();
    cookieStore.set.mockReset();
    cookieStore.delete.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("utilise le Bearer membre et transmet exactement {body}, puis retourne un CommentRead 201", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubEnv("ESTM_BLOG_API_KEY", "never-send-this");
    cookieStore.get.mockReturnValue({ value: "synthetic-member-token" });
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Response(JSON.stringify({
      id: 91,
      topic_id: 42,
      body: "Commentaire synthétique.",
      author: { id: 17, display_name: "Membre ESTM" },
      created_at: "2026-12-23T09:00:00Z",
      }), { status: 201 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request({
      body: "Commentaire synthétique.",
      author: "forged",
      parent_id: 7,
    }), context());
    const result = await response.json() as { id: string; author: { displayName: string } };

    expect(response.status).toBe(201);
    expect(result).toMatchObject({
      id: "91",
      body: "Commentaire synthétique.",
      author: { displayName: "Membre ESTM" },
    });
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "https://api.example.test/api/v1/topics/42/comments",
    );
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      body: "Commentaire synthétique.",
    });
    expect([...new Headers(fetchMock.mock.calls[0][1]?.headers).entries()]).toEqual([
      ["accept", "application/json"],
      ["authorization", "Bearer synthetic-member-token"],
      ["content-type", "application/json"],
    ]);
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("never-send-this");
  });

  it("refuse origin étrangère, token absent et longueurs hors limites sans appel", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const crossOrigin = await POST(request({ body: "valide" }, "https://other.example.test"), context());
    expect(crossOrigin.status).toBe(403);

    cookieStore.get.mockReturnValue(undefined);
    const noSession = await POST(request({ body: "valide" }), context());
    expect(noSession.status).toBe(401);

    cookieStore.get.mockReturnValue({ value: "synthetic-member-token" });
    const tooLong = await POST(request({ body: "x".repeat(5001) }), context());
    expect(tooLong.status).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("efface le cookie sur 401 et distingue réseau, 5xx et réponse invalide", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "expired-member-token" });

    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));
    const unauthorized = await POST(request({ body: "valide" }), context());
    expect(unauthorized.status).toBe(401);
    expect(cookieStore.delete).toHaveBeenCalledWith("estm_member_session");

    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("private diagnostic"); }));
    const network = await POST(request({ body: "valide" }), context());
    expect(network.status).toBe(503);
    expect(await network.json()).toMatchObject({ code: "NETWORK_ERROR" });

    vi.stubGlobal("fetch", vi.fn(async () => new Response("private", { status: 503 })));
    const upstream = await POST(request({ body: "valide" }), context());
    expect(upstream.status).toBe(503);
    expect(await upstream.json()).toMatchObject({ code: "UPSTREAM_ERROR" });

    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      id: 91,
      body: "Réponse sans auteur ni date",
    }), { status: 201 })));
    const invalid = await POST(request({ body: "valide" }), context());
    expect(invalid.status).toBe(502);
    expect(await invalid.json()).toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it.each([403, 404, 422, 429])("conserve le statut de refus %i sans fuite", async (status) => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "synthetic-member-token" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("private upstream", { status })));

    const response = await POST(request({ body: "Commentaire conservé." }), context());
    const serialized = JSON.stringify(await response.json());

    expect(response.status).toBe(status);
    expect(serialized).not.toContain("private");
    expect(serialized).not.toContain("synthetic-member-token");
  });
});
