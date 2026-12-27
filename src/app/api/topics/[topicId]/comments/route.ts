import { NextResponse, type NextRequest } from "next/server";
import { hasSameOrigin } from "@/features/auth/csrf";
import {
  clearMemberSessionCookie,
  getSessionToken,
} from "@/features/auth/member-session";
import {
  createComment,
  CommentWriteError,
} from "@/features/topics/topic-repository";

function errorResponse(status: number, message?: string): NextResponse {
  const text = message ?? (
    status === 401
      ? "Votre session a expiré. Reconnectez-vous pour commenter."
      : status === 403
        ? "Vous n’avez pas la permission de commenter ce sujet."
        : status === 404
          ? "Le sujet ou le commentaire demandé est introuvable."
          : status === 422
            ? "Le commentaire doit contenir de 1 à 5000 caractères."
            : status === 429
              ? "Trop de commentaires. Veuillez patienter avant de réessayer."
              : "Le service de commentaires est momentanément indisponible."
  );
  return NextResponse.json(
    { error: text },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ topicId: string }> },
): Promise<NextResponse> {
  if (!hasSameOrigin(request)) return errorResponse(403);

  const token = await getSessionToken();
  if (!token) return errorResponse(401);

  const { topicId } = await context.params;
  if (!/^[1-9]\d*$/.test(topicId) || !Number.isSafeInteger(Number(topicId))) {
    return errorResponse(404);
  }

  let body: unknown;
  try {
    body = await request.json() as unknown;
  } catch {
    return errorResponse(422);
  }
  if (!isRecord(body)) return errorResponse(422);
  const content = body.body;
  if (
    typeof content !== "string"
    || content.length < 1
    || content.length > 5_000
  ) return errorResponse(422);

  try {
    const comment = await createComment(topicId, content, token);
    return NextResponse.json(comment, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof CommentWriteError && error.kind === "network") {
      return NextResponse.json(
        {
          code: "NETWORK_ERROR",
          error: "Impossible de joindre le service de commentaires. Votre texte reste disponible.",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (
      error instanceof CommentWriteError
      && error.kind === "http"
      && error.status >= 500
      && error.status <= 599
    ) {
      return NextResponse.json(
        {
          code: "UPSTREAM_ERROR",
          error: "Le service de commentaires a répondu avec une erreur. Votre texte reste disponible.",
        },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    const status = error instanceof CommentWriteError ? error.status : 503;
    if (status === 401) await clearMemberSessionCookie();
    if (error instanceof CommentWriteError && error.kind === "invalid-response") {
      return NextResponse.json(
        {
          code: "INVALID_RESPONSE",
          error: "La réponse du commentaire est invalide. Aucun commentaire n’a été ajouté.",
        },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }
    return errorResponse(status >= 400 && status <= 599 ? status : 503);
  }
}
