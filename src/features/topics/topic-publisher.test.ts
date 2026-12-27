import { afterEach, describe, expect, it, vi } from "vitest";
import { createTopic } from "./topic-repository";

const topicResponse = {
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

describe("createTopic", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("envoie exactement les champs autorisés avec le Bearer membre, jamais une clé", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubEnv("ESTM_BLOG_API_KEY", "never-send-this");
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Response(JSON.stringify(topicResponse), { status: 201 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const topic = await createTopic(
      { title: "Sujet publié", body: "Contenu assez long.", category_id: 8 },
      "synthetic-member-token",
    );

    expect(topic).toMatchObject({
      id: "42",
      slug: "42",
      title: "Sujet publié",
      author: { displayName: "Membre ESTM" },
      category: { id: "8", name: "Ressources & conseils" },
    });
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.example.test/api/v1/topics");
    expect(fetchMock.mock.calls[0][1]).toEqual(expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ title: "Sujet publié", body: "Contenu assez long.", category_id: 8 }),
        cache: "no-store",
      }));
    expect([...new Headers(fetchMock.mock.calls[0][1]?.headers).entries()]).toEqual([
      ["accept", "application/json"],
      ["authorization", "Bearer synthetic-member-token"],
      ["content-type", "application/json"],
    ]);
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("never-send-this");
  });

  it("préserve les statuts de refus API pour le gestionnaire local", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 422 })));

    await expect(createTopic(
      { title: "Sujet publié", body: "Contenu assez long.", category_id: 8 },
      "synthetic-member-token",
    )).rejects.toMatchObject({ status: 422 });
  });

  it.each([
    {
      label: "panne réseau",
      fetch: async () => { throw new Error("private network diagnostic"); },
      expected: { status: 503, kind: "network" },
    },
    {
      label: "réponse HTTP 503",
      fetch: async () => new Response("private upstream diagnostic", { status: 503 }),
      expected: { status: 503, kind: "http" },
    },
  ])("distingue $label sans perdre le statut", async ({ fetch, expected }) => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubGlobal("fetch", vi.fn(fetch));

    await expect(createTopic(
      { title: "Sujet publié", body: "Contenu assez long.", category_id: 8 },
      "synthetic-member-token",
    )).rejects.toMatchObject(expected);
  });
});
