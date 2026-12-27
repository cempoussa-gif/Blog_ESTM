import { NextResponse, type NextRequest } from "next/server";
import { hasSameOrigin } from "@/features/auth/csrf";
import {
  isSecureRequest,
  loginMember,
  MemberApiError,
  setMemberSessionCookie,
} from "@/features/auth/member-session";

function responseError(status: number): NextResponse {
  const message = status === 401
    ? "Adresse e-mail ou mot de passe incorrect."
    : status === 403
      ? "La connexion n’est pas autorisée pour ce compte."
      : status === 422
        ? "Vérifiez les informations saisies."
        : status === 429
          ? "Trop de tentatives. Veuillez patienter avant de réessayer."
          : "Le service de connexion est momentanément indisponible.";
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!hasSameOrigin(request)) {
    return responseError(403);
  }

  let body: unknown;
  try {
    body = await request.json() as unknown;
  } catch {
    return responseError(422);
  }
  if (!isRecord(body)) return responseError(422);
  const { email, password } = body;
  if (
    typeof email !== "string"
    || typeof password !== "string"
    || !email.trim()
    || !password
  ) return responseError(422);

  try {
    const { token, member } = await loginMember(email.trim(), password);
    await setMemberSessionCookie(token, isSecureRequest(request));
    return NextResponse.json(
      { member },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return responseError(error instanceof MemberApiError ? error.status : 503);
  }
}
