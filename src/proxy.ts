import type { NextRequest } from "next/server";
import { demoTopics } from "@/data/demo-content";

const numericTopicPath = /^\/topics\/(\d+)$/;
const PUBLIC_API_TIMEOUT_MS = 5_000;

function topicNotFoundResponse(): Response {
  return new Response(
    "<!doctype html><html lang=\"fr\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>Sujet introuvable</title></head><body><main><h1>Sujet introuvable</h1><p>Ce sujet n’existe pas ou n’est plus disponible.</p><p><a href=\"/\">Revenir aux sujets</a></p></main></body></html>",
    {
      status: 404,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    },
  );
}

function publicApiBaseUrl(): URL | null | undefined {
  const configuredUrl = process.env.ESTM_BLOG_API_URL;
  if (!configuredUrl) return null;

  try {
    const url = new URL(configuredUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    if (!url.pathname.endsWith("/")) url.pathname += "/";
    return url;
  } catch {
    return undefined;
  }
}

async function fetchPublicApi(url: URL): Promise<Response> {
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new Error("Public API request timed out."));
    }, PUBLIC_API_TIMEOUT_MS);
  });

  try {
    return await Promise.race([
      fetch(url, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal,
      }),
      deadline,
    ]);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

export async function proxy(request: NextRequest): Promise<Response | undefined> {
  const match = numericTopicPath.exec(request.nextUrl.pathname);
  if (!match) return undefined;
  if (request.headers.get("rsc") === "1") return undefined;

  const [, slug] = match;
  const isCanonicalId = /^[1-9]\d*$/.test(slug) && Number.isSafeInteger(Number(slug));
  const apiBaseUrl = publicApiBaseUrl();
  if (apiBaseUrl === null) {
    // The local demo uses named slugs; resolve them from the same source as the page.
    if (!isCanonicalId) return topicNotFoundResponse();
    return demoTopics.some((topic) => topic.slug === slug) ? undefined : topicNotFoundResponse();
  }
  if (!apiBaseUrl) return undefined;
  if (!isCanonicalId) return undefined;

  try {
    const response = await fetchPublicApi(new URL(`api/v1/topics/${slug}`, apiBaseUrl));
    return response.status === 404 ? topicNotFoundResponse() : undefined;
  } catch {
    // An upstream failure is not proof that the topic is absent. Let the page
    // render its explicit unavailable state instead of manufacturing a 404.
    return undefined;
  }
}

export const config = {
  matcher: "/topics/:slug",
};
