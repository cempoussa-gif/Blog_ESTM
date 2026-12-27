import { NextResponse, type NextRequest } from "next/server";
import { hasSameOrigin } from "@/features/auth/csrf";
import {
  getSessionToken,
  isSecureRequest,
  logoutMember,
  MEMBER_SESSION_COOKIE,
} from "@/features/auth/member-session";

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!hasSameOrigin(request)) {
    return NextResponse.json(
      { error: "Requête refusée." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const token = await getSessionToken();
  let remoteLogoutFailed = false;
  let failureStatus = 503;
  try {
    if (token) await logoutMember(token);
  } catch (error) {
    remoteLogoutFailed = true;
    if (error instanceof Error && "status" in error && typeof error.status === "number") {
      failureStatus = error.status === 504 ? 504 : 503;
    }
  }
  const response = remoteLogoutFailed
    ? NextResponse.json(
      { error: "remote_logout_failed", localSessionCleared: true },
      { status: failureStatus, headers: { "Cache-Control": "no-store" } },
    )
    : new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  response.cookies.set(MEMBER_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
