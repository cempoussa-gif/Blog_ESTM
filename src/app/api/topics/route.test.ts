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

describe("POST /api/topics", () => {
  afterEach(() => {
    cookieStore.get.mockReset();
    cookieStore.set.mockReset();
    cookieStore.delete.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("utilise le Bearer de session, conserve le contrat exact et retourne le TopicRead en 201", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubEnv("ESTM_BLOG_API_KEY", "never-send-this");
    cookieStore.get.mockReturnValue({ value: "synthetic-member-token" });
    const topic = {
      id: 42,
      title: "Sujet publié",
      body: "Contenu assez long.",
      category: {
        id: 8,
        code: "ressources-conseils",
        name: "Ressources & conseils",
        color_hex: "#4D7C0F",
      },
      author: { id: 17, display_name: "Membre ESTM" },
      created_at: "2026-12-23T08:00:00Z",
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Response(JSON.stringify(topic), { status: 201 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const request = new NextRequest("https://blog.example.test/api/topics", {
      method: "POST",
      headers: {
        Origin: "https://blog.example.test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: topic.title,
        body: topic.body,
        category_id: 8,
        author_id: 999,
      }),
    });

    const response = await POST(request);
    const result = await response.json() as { id: string; author: { displayName: string } };

    expect(response.status).toBe(201);
    expect(result).toMatchObject({ id: "42", author: { displayName: "Membre ESTM" } });
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.example.test/api/v1/topics");
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      title: "Sujet publié",
      body: "Contenu assez long.",
      category_id: 8,
    });
    expect([...new Headers(fetchMock.mock.calls[0][1]?.headers).entries()]).toEqual([
      ["accept", "application/json"],
      ["authorization", "Bearer synthetic-member-token"],
      ["content-type", "application/json"],
    ]);
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("never-send-this");
  });

  it("refuse le cross-origin et les valeurs hors limites sans écrire à l’API", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "synthetic-member-token" });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const request = new NextRequest("https://blog.example.test/api/topics", {
      method: "POST",
      headers: {
        Origin: "https://other.example.test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title: "bad", body: "too short", category_id: 8 }),
    });

    const response = await POST(request);

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("efface le cookie si l’API refuse la session par 401", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "expired-member-token" });
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Response(null, { status: 401 });
    }));
    const request = new NextRequest("https://blog.example.test/api/topics", {
      method: "POST",
      headers: {
        Origin: "https://blog.example.test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title: "Sujet valide", body: "Contenu qui dépasse dix.", category_id: 8 }),
    });

    const response = await POST(request);

    expect(response.status).toBe(401);
    expect(cookieStore.delete).toHaveBeenCalledWith("estm_member_session");
  });

  it.each([
    {
      label: "la requête échoue sur le réseau",
      fetch: async () => { throw new Error("private network diagnostic"); },
      expectedCode: "NETWORK_ERROR",
      expectedMessage: /Impossible de joindre le service de publication/i,
    },
    {
      label: "l’API répond 503",
      fetch: async () => new Response("private upstream diagnostic", { status: 503 }),
      expectedCode: "UPSTREAM_ERROR",
      expectedMessage: /Le service de publication a répondu avec une erreur/i,
    },
  ])("répond de façon sûre et distincte lorsque $label", async ({ fetch, expectedCode, expectedMessage }) => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "synthetic-member-token" });
    vi.stubGlobal("fetch", vi.fn(fetch));
    const request = new NextRequest("https://blog.example.test/api/topics", {
      method: "POST",
      headers: {
        Origin: "https://blog.example.test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title: "Sujet valide", body: "Contenu qui dépasse dix.", category_id: 8 }),
    });

    const response = await POST(request);
    const result = await response.json() as { code?: string; error?: string };
    const serialized = JSON.stringify(result);

    expect(response.status).toBe(503);
    expect(result.code).toBe(expectedCode);
    expect(result.error).toMatch(expectedMessage);
    expect(serialized).not.toContain("private");
    expect(serialized).not.toContain("synthetic-member-token");
  });
});
