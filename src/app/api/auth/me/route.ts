import { NextResponse } from "next/server";
import {
  clearMemberSessionCookie,
  fetchMember,
  getSessionToken,
  MemberApiError,
} from "@/features/auth/member-session";

export async function GET(): Promise<NextResponse> {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ error: "session_expired" }, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  try {
    const member = await fetchMember(token);
    return NextResponse.json({ member }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const status = error instanceof MemberApiError ? error.status : 503;
    if (status === 401) await clearMemberSessionCookie();
    return NextResponse.json(
      { error: status === 401 ? "session_expired" : "member_unavailable" },
      { status: status >= 400 && status <= 599 ? status : 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
