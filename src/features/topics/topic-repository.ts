import type { Category, Comment, PublicUser, Topic } from "@/domain/blog";
import { categories, demoTopics } from "@/data/demo-content";

export interface TopicRepository {
  listCategories(): Promise<Category[]>;
  list(): Promise<Topic[]>;
  findBySlug(slug: string): Promise<Topic | undefined>;
  listComments(topicId: string): Promise<Comment[]>;
}

export type CreateTopicCommand = {
  title: string;
  body: string;
  category_id: number;
};

export type TopicWriteFailure = "network" | "http" | "invalid-response";
export type CommentWriteFailure = "network" | "http" | "invalid-response";

export class TopicWriteError extends Error {
  constructor(readonly status: number, readonly kind: TopicWriteFailure) {
    super("La création du sujet a échoué.");
    this.name = "TopicWriteError";
  }
}

export class CommentWriteError extends Error {
  constructor(readonly status: number, readonly kind: CommentWriteFailure) {
    super("La création du commentaire a échoué.");
    this.name = "CommentWriteError";
  }
}

export const demoTopicRepository: TopicRepository = {
  async listCategories() { return categories; },
  async list() { return demoTopics; },
  async findBySlug(slug) { return demoTopics.find((topic) => topic.slug === slug); },
  async listComments() { return []; },
};

export class PublicApiError extends Error {
  constructor() {
    super("La récupération des données publiques a échoué.");
    this.name = "PublicApiError";
  }
}

const PUBLIC_API_TIMEOUT_MS = 5_000;

async function withPublicApiDeadline<T>(
  request: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new PublicApiError());
    }, PUBLIC_API_TIMEOUT_MS);
  });

  try {
    return await Promise.race([request(controller.signal), deadline]);
  } catch {
    throw new PublicApiError();
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown): string {
  if (typeof value !== "string") throw new PublicApiError();
  return value;
}

function requiredPositiveInteger(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    throw new PublicApiError();
  }
  return value;
}

function mapCategory(value: unknown): Category {
  if (!isRecord(value)) throw new PublicApiError();
  const color = requiredString(value.color_hex);
  if (!/^#[\da-f]{6}$/i.test(color)) throw new PublicApiError();

  const code = requiredString(value.code);
  return {
    id: String(requiredPositiveInteger(value.id)),
    slug: code,
    name: requiredString(value.name),
    color,
  };
}

function mapAuthor(value: unknown): PublicUser {
  if (!isRecord(value)) throw new PublicApiError();
  return {
    id: String(requiredPositiveInteger(value.id)),
    displayName: requiredString(value.display_name),
  };
}

export function mapTopicRead(value: unknown): Topic {
  if (!isRecord(value)) throw new PublicApiError();
  const id = String(requiredPositiveInteger(value.id));
  const category = mapCategory(value.category);
  const excerpt = typeof value.excerpt === "string" ? value.excerpt : undefined;
  const commentCount = typeof value.comment_count === "number" ? value.comment_count : undefined;

  return {
    id,
    slug: id,
    title: requiredString(value.title),
    ...(excerpt === undefined ? {} : { excerpt }),
    body: requiredString(value.body),
    author: mapAuthor(value.author),
    category,
    publishedAt: requiredString(value.created_at),
    ...(commentCount === undefined ? {} : { commentCount }),
  };
}

function mapComment(value: unknown): Comment {
  if (!isRecord(value)) throw new PublicApiError();

  const comment: Comment = {
    id: String(requiredPositiveInteger(value.id)),
    body: requiredString(value.body),
    publishedAt: requiredString(value.created_at),
  };
  if (value.topic_id !== undefined) {
    comment.topicId = String(requiredPositiveInteger(value.topic_id));
  }
  if (value.parent_id === null) {
    comment.parentId = null;
  } else if (value.parent_id !== undefined) {
    comment.parentId = String(requiredPositiveInteger(value.parent_id));
  }
  if (value.author === null) {
    comment.author = null;
  } else if (value.author !== undefined) {
    comment.author = mapAuthor(value.author);
  }
  return comment;
}

function apiBaseUrl(): string {
  const configuredUrl = process.env.ESTM_BLOG_API_URL;
  if (!configuredUrl) throw new PublicApiError();
  try {
    const url = new URL(configuredUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
    return url.toString().endsWith("/") ? url.toString() : `${url.toString()}/`;
  } catch {
    throw new PublicApiError();
  }
}

export function isTopicApiConfigured(): boolean {
  return Boolean(process.env.ESTM_BLOG_API_URL);
}

export async function createTopic(command: CreateTopicCommand, accessToken: string): Promise<Topic> {
  let response: Response;
  try {
    response = await fetch(new URL("api/v1/topics", apiBaseUrl()), {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
    });
  } catch {
    throw new TopicWriteError(503, "network");
  }
  if (response.status !== 201) throw new TopicWriteError(response.status, "http");
  try {
    return mapTopicRead(await response.json() as unknown);
  } catch {
    throw new TopicWriteError(502, "invalid-response");
  }
}

export async function createComment(
  topicId: string,
  body: string,
  accessToken: string,
): Promise<Comment> {
  if (!/^[1-9]\d*$/.test(topicId) || !Number.isSafeInteger(Number(topicId))) {
    throw new CommentWriteError(404, "http");
  }
  let response: Response;
  try {
    response = await fetch(new URL(`api/v1/topics/${topicId}/comments`, apiBaseUrl()), {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ body }),
      cache: "no-store",
    });
  } catch {
    throw new CommentWriteError(503, "network");
  }
  if (response.status !== 201) {
    throw new CommentWriteError(response.status, "http");
  }
  try {
    return mapComment(await response.json() as unknown);
  } catch {
    throw new CommentWriteError(502, "invalid-response");
  }
}

async function getPublicJson(path: string): Promise<unknown> {
  return withPublicApiDeadline(async (signal) => {
    const response = await fetch(new URL(path, apiBaseUrl()), {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal,
    });

    if (!response.ok) throw new PublicApiError();
    return await response.json() as unknown;
  });
}

const publicApiTopicRepository: TopicRepository = {
  async listCategories() {
    const response = await getPublicJson("api/v1/categories");
    if (!Array.isArray(response)) throw new PublicApiError();
    return response
      .map((item) => {
        if (!isRecord(item) || typeof item.sort_order !== "number" || !Number.isSafeInteger(item.sort_order)) {
          throw new PublicApiError();
        }
        return { category: mapCategory(item), sortOrder: item.sort_order };
      })
      .sort((left, right) => left.sortOrder - right.sortOrder)
      .map(({ category }) => category);
  },

  async list() {
    const response = await getPublicJson("api/v1/topics?offset=0&limit=20");
    if (!isRecord(response) || !Array.isArray(response.items)) throw new PublicApiError();
    return response.items.map(mapTopicRead);
  },

  async findBySlug(slug) {
    if (!/^[1-9]\d*$/.test(slug) || !Number.isSafeInteger(Number(slug))) return undefined;
    return withPublicApiDeadline(async (signal) => {
      const response = await fetch(new URL(`api/v1/topics/${slug}`, apiBaseUrl()), {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal,
      });
      if (response.status === 404) return undefined;
      if (!response.ok) throw new PublicApiError();
      return mapTopicRead(await response.json() as unknown);
    });
  },

  async listComments(topicId) {
    if (!/^[1-9]\d*$/.test(topicId) || !Number.isSafeInteger(Number(topicId))) {
      throw new PublicApiError();
    }
    const response = await getPublicJson(`api/v1/topics/${topicId}/comments`);
    const items = Array.isArray(response)
      ? response
      : isRecord(response) && Array.isArray(response.items)
        ? response.items
        : undefined;
    if (!items) throw new PublicApiError();
    return items.map(mapComment);
  },
};

export function getTopicRepository(): TopicRepository {
  return process.env.ESTM_BLOG_API_URL ? publicApiTopicRepository : demoTopicRepository;
}
