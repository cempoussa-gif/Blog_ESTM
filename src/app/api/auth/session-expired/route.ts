import { NextResponse, type NextRequest } from "next/server";
import {
  isSecureRequest,
  MEMBER_SESSION_COOKIE,
  safeReturnPath,
} from "@/features/auth/member-session";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestedPath = safeReturnPath(request.nextUrl.searchParams.get("next"));
  let nextPath = requestedPath;
  try {
    if (new URL(requestedPath, request.nextUrl).pathname === "/login") nextPath = "/";
  } catch {
    nextPath = "/";
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", nextPath);
  const response = NextResponse.redirect(loginUrl);
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(MEMBER_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
