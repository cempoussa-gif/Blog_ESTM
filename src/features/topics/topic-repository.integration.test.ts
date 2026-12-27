import { afterEach, describe, expect, it, vi } from "vitest";
import { categories } from "@/data/demo-content";
import { demoTopicRepository, getTopicRepository, PublicApiError } from "./topic-repository";

describe("demoTopicRepository", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("relie la liste et le detail a la meme source", async () => {
    const topics = await demoTopicRepository.list();
    await expect(demoTopicRepository.findBySlug(topics[0].slug)).resolves.toEqual(topics[0]);
  });

  it("fournit les catégories et une discussion vide en mode démo", async () => {
    await expect(demoTopicRepository.listCategories()).resolves.toEqual(categories);
    await expect(demoTopicRepository.listComments("topic-1")).resolves.toEqual([]);
  });

  it("ne fabrique pas de sujet pour un slug inconnu", async () => {
    await expect(demoTopicRepository.findBySlug("sujet-inconnu")).resolves.toBeUndefined();
  });
});

describe("public API topic repository", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("utilise le dépôt de démonstration seulement quand l'URL est absente", () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "");
    expect(getTopicRepository()).toBe(demoTopicRepository);
  });

  it("charge les catégories et sujets, lie le sujet par son identifiant et n'envoie aucune clé", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubEnv("ESTM_BLOG_API_KEY", "never-send-this");
    const category = {
      id: 8,
      code: "ressources-conseils",
      name: "Ressources & conseils",
      color_hex: "#4D7C0F",
      sort_order: 8,
    };
    const remoteTopic = {
      id: 42,
      title: "Sujet distant",
      body: "Contenu public",
      category,
      author: { id: 7, username: "membre", display_name: "Membre" },
      created_at: "2026-12-01T10:00:00Z",
      updated_at: "2026-12-01T10:00:00Z",
    };
    const capturedRequests: Array<{ url: string; init?: RequestInit }> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      capturedRequests.push({ url, init });
      if (url.endsWith("/api/v1/categories")) {
        return new Response(JSON.stringify([category]), { status: 200 });
      }
      if (url.endsWith("/api/v1/topics?offset=0&limit=20")) {
        return new Response(JSON.stringify({ items: [remoteTopic], offset: 0, limit: 20 }), { status: 200 });
      }
      if (url.endsWith("/api/v1/topics/42")) {
        return new Response(JSON.stringify(remoteTopic), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const repository = getTopicRepository();
    const [remoteCategories, topics, topic] = await Promise.all([
      repository.listCategories(),
      repository.list(),
      repository.findBySlug("42"),
    ]);

    expect(remoteCategories).toEqual([{
      id: "8",
      slug: "ressources-conseils",
      name: "Ressources & conseils",
      color: "#4D7C0F",
    }]);
    expect(topics).toHaveLength(1);
    expect(topics[0]).toMatchObject({
      id: "42",
      slug: "42",
      title: "Sujet distant",
      author: { id: "7", displayName: "Membre" },
    });
    expect(topics[0].excerpt).toBeUndefined();
    expect(topics[0].commentCount).toBeUndefined();
    expect(topic).toEqual(topics[0]);
    expect(capturedRequests.map(({ url }) => url)).toEqual(expect.arrayContaining([
      "https://api.example.test/api/v1/categories",
      "https://api.example.test/api/v1/topics?offset=0&limit=20",
      "https://api.example.test/api/v1/topics/42",
    ]));
    for (const { init } of capturedRequests) {
      expect([...new Headers(init?.headers).entries()]).toEqual([["accept", "application/json"]]);
    }
  });

  it("ne synthétise ni auteur ni parent quand ces champs de commentaire sont absents", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    const request: { url?: string; init?: RequestInit } = {};
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      request.url = String(input);
      request.init = init;
      return new Response(JSON.stringify([{
        id: 9,
        topic_id: 42,
        body: "Une réponse",
        created_at: "2026-12-02T10:00:00Z",
      }]), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const comments = await getTopicRepository().listComments("42");

    expect(comments).toEqual([{
      id: "9",
      topicId: "42",
      body: "Une réponse",
      publishedAt: "2026-12-02T10:00:00Z",
    }]);
    expect(comments[0].author).toBeUndefined();
    expect(comments[0].parentId).toBeUndefined();
    expect(request.url).toBe("https://api.example.test/api/v1/topics/42/comments");
    expect([...new Headers(request.init?.headers).entries()]).toEqual([
      ["accept", "application/json"],
    ]);
  });

  it("traduit le 404 du détail en sujet absent", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Not found", { status: 404 })));

    await expect(getTopicRepository().findBySlug("999")).resolves.toBeUndefined();
  });

  it("signale une panne API sans basculer vers les données fictives", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Unavailable", { status: 503 })));

    await expect(getTopicRepository().list()).rejects.toBeInstanceOf(PublicApiError);
  });

  it("signale explicitement un timeout au bout de 5 secondes, distinct d'un sujet absent", async () => {
    vi.useFakeTimers();
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    let requestSignal: AbortSignal | undefined;
    vi.stubGlobal("fetch", vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      requestSignal = init?.signal ?? undefined;
      return new Promise<Response>(() => {});
    }));

    let settled = false;
    const repository = getTopicRepository();
    const request = repository.list();
    const timedOutTopic = repository.findBySlug("999");
    const timedOutTopicResult = expect(timedOutTopic).rejects.toBeInstanceOf(PublicApiError);
    void request.then(
      () => { settled = true; },
      () => { settled = true; },
    );

    await vi.advanceTimersByTimeAsync(4_999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    await expect(request).rejects.toBeInstanceOf(PublicApiError);
    await timedOutTopicResult;
    expect(requestSignal?.aborted).toBe(true);
  });
});
