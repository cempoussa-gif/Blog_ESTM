import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { proxy } from "./proxy";

describe("topic route Proxy", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns an HTTP 404 when the public API confirms the numeric topic is missing", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));

    const response = await proxy(new NextRequest("https://blog.example/topics/999"));

    expect(response?.status).toBe(404);
    expect(response?.headers.get("content-type")).toContain("text/html");
    expect(await response?.text()).toContain("Sujet introuvable");
  });

  it("leaves App Router RSC navigation to the page not-found boundary", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    const fetchMock = vi.fn(async () => new Response(null, { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);
    const request = new NextRequest("https://blog.example/topics/999", {
      headers: { RSC: "1" },
    });

    const response = await proxy(request);

    expect(response).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not turn an upstream failure into a 404", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 503 })));

    const response = await proxy(new NextRequest("https://blog.example/topics/999"));

    expect(response).toBeUndefined();
  });

  it("lets a timed-out API check reach the unavailable page instead of returning 404", async () => {
    vi.useFakeTimers();
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    let requestSignal: AbortSignal | undefined;
    vi.stubGlobal("fetch", vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      requestSignal = init?.signal ?? undefined;
      return new Promise<Response>(() => {});
    }));

    let settled = false;
    const request = proxy(new NextRequest("https://blog.example/topics/999"));
    void request.then(() => { settled = true; });
    await vi.advanceTimersByTimeAsync(4_999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    await expect(request).resolves.toBeUndefined();
    expect(requestSignal?.aborted).toBe(true);
  });

  it("returns a 404 for a missing numeric slug when using the demo repository", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "");

    const response = await proxy(new NextRequest("https://blog.example/topics/999"));

    expect(response?.status).toBe(404);
  });

  it("lets named demo slugs continue to the App Router page", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "");

    const response = await proxy(new NextRequest("https://blog.example/topics/forum-estm-mode-emploi"));

    expect(response).toBeUndefined();
  });

  it("does not claim a missing topic when the configured API URL is invalid", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "not a URL");

    const response = await proxy(new NextRequest("https://blog.example/topics/999"));

    expect(response).toBeUndefined();
  });

  it("does not manufacture an HTTP 404 for a non-canonical API identifier", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await proxy(new NextRequest("https://blog.example/topics/000"));

    expect(response).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
