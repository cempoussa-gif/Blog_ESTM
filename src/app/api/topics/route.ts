import { NextResponse, type NextRequest } from "next/server";
import { hasSameOrigin } from "@/features/auth/csrf";
import {
  clearMemberSessionCookie,
  getSessionToken,
} from "@/features/auth/member-session";
import { createTopic, TopicWriteError } from "@/features/topics/topic-repository";

function errorResponse(status: number): NextResponse {
  const message = status === 401
    ? "Votre session a expiré. Reconnectez-vous pour publier."
    : status === 403
      ? "Vous n’avez pas la permission de publier ce sujet."
      : status === 422
        ? "Vérifiez le titre, le contenu et la catégorie."
        : status === 429
          ? "Trop de publications. Veuillez patienter avant de réessayer."
          : "La publication est momentanément indisponible. Vos champs restent disponibles.";
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function publicationFailureResponse(status: number, code: string, message: string): NextResponse {
  return NextResponse.json(
    { code, error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!hasSameOrigin(request)) return errorResponse(403);

  const token = await getSessionToken();
  if (!token) return errorResponse(401);

  let body: unknown;
  try {
    body = await request.json() as unknown;
  } catch {
    return errorResponse(422);
  }
  if (!isRecord(body)) return errorResponse(422);

  const { title, body: content, category_id: categoryId } = body;
  if (
    typeof title !== "string"
    || title.length < 4
    || title.length > 180
    || typeof content !== "string"
    || content.length < 10
    || content.length > 20_000
    || typeof categoryId !== "number"
    || !Number.isSafeInteger(categoryId)
    || categoryId <= 0
  ) return errorResponse(422);

  try {
    const topic = await createTopic(
      { title, body: content, category_id: categoryId },
      token,
    );
    return NextResponse.json(topic, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof TopicWriteError && error.kind === "network") {
      return publicationFailureResponse(
        503,
        "NETWORK_ERROR",
        "Impossible de joindre le service de publication. Réessayez ; vos champs restent disponibles.",
      );
    }
    if (
      error instanceof TopicWriteError
      && error.kind === "http"
      && error.status >= 500
      && error.status <= 599
    ) {
      return publicationFailureResponse(
        error.status,
        "UPSTREAM_ERROR",
        "Le service de publication a répondu avec une erreur. Réessayez plus tard ; vos champs restent disponibles.",
      );
    }
    const status = error instanceof TopicWriteError ? error.status : 503;
    if (status === 401) await clearMemberSessionCookie();
    return errorResponse(status >= 400 && status <= 599 ? status : 503);
  }
}
