import { NextResponse, type NextRequest } from "next/server";
import { hasSameOrigin } from "@/features/auth/csrf";
import {
  clearMemberSessionCookie,
  getCurrentMember,
  getSessionToken,
  MemberApiError,
} from "@/features/auth/member-session";
import {
  createAdminAccount,
  AdminAccountWriteError,
} from "@/features/auth/admin-account-repository";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorResponse(status: number, code: string, message: string): NextResponse {
  return NextResponse.json(
    { code, error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!hasSameOrigin(request)) {
    return errorResponse(403, "FORBIDDEN", "Cette origine ne peut pas effectuer cette action.");
  }

  const token = await getSessionToken();
  if (!token) {
    return errorResponse(401, "UNAUTHORIZED", "Reconnectez-vous pour créer un compte.");
  }

  let body: unknown;
  try {
    body = await request.json() as unknown;
  } catch {
    return errorResponse(422, "VALIDATION", "Vérifiez les informations du nouveau compte.");
  }
  if (!isRecord(body)) {
    return errorResponse(422, "VALIDATION", "Vérifiez les informations du nouveau compte.");
  }

  const { email, display_name: displayName, role, password_mode: passwordMode, password } = body;
  if (
    typeof email !== "string"
    || email.length === 0
    || typeof displayName !== "string"
    || displayName.length === 0
    || (role !== "member" && role !== "student")
    || passwordMode !== "manual"
    || typeof password !== "string"
    || password.length === 0
  ) {
    return errorResponse(422, "VALIDATION", "Vérifiez les informations du nouveau compte.");
  }

  try {
    const member = await getCurrentMember();
    if (!member || member.role !== "super_admin") {
      return errorResponse(403, "FORBIDDEN", "Seul un super administrateur peut créer un compte.");
    }

    const created = await createAdminAccount(
      {
        email,
        display_name: displayName,
        role,
        password_mode: "manual",
        password,
      },
      token,
    );
    return NextResponse.json(created, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof MemberApiError) {
      if (error.status === 401) await clearMemberSessionCookie();
      return errorResponse(
        error.status === 401 ? 401 : 503,
        error.status === 401 ? "UNAUTHORIZED" : "SERVICE_UNAVAILABLE",
        error.status === 401
          ? "Reconnectez-vous pour créer un compte."
          : "Le service de comptes est momentanément indisponible.",
      );
    }
    if (error instanceof AdminAccountWriteError) {
      if (error.status === 401) await clearMemberSessionCookie();
      if (error.kind === "timeout") {
        return errorResponse(
          504,
          "TIMEOUT",
          "Le délai de 5 secondes a expiré. Le compte peut déjà avoir été créé; aucun nouvel envoi automatique n’a été effectué.",
        );
      }
      if (error.kind === "network") {
        return errorResponse(
          503,
          "NETWORK_ERROR",
          "Impossible de joindre le service de comptes. Le compte peut déjà avoir été créé; aucun nouvel envoi automatique n’a été effectué.",
        );
      }
      if (error.status === 409) {
        return errorResponse(409, "CONFLICT", "Un compte existe déjà avec cette adresse.");
      }
      if (error.status === 422) {
        return errorResponse(422, "VALIDATION", "Vérifiez les informations du nouveau compte.");
      }
      if (error.status === 401) {
        return errorResponse(401, "UNAUTHORIZED", "Reconnectez-vous pour créer un compte.");
      }
      if (error.status === 403) {
        return errorResponse(403, "FORBIDDEN", "Seul un super administrateur peut créer un compte.");
      }
      if (error.status === 502) {
        return errorResponse(502, "UPSTREAM_ERROR", "Le service de comptes a répondu avec une erreur.");
      }
      if (error.status === 503) {
        return errorResponse(503, "SERVICE_UNAVAILABLE", "Le service de comptes est momentanément indisponible.");
      }
      return errorResponse(
        error.status >= 400 && error.status <= 599 ? error.status : 502,
        "UPSTREAM_ERROR",
        "Le service de comptes a répondu avec une erreur.",
      );
    }
    return errorResponse(503, "SERVICE_UNAVAILABLE", "Le service de comptes est momentanément indisponible.");
  }
}
