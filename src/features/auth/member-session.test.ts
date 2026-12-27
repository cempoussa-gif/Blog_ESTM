import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearMemberSessionCookie,
  fetchMember,
  getCurrentMember,
  loginMember,
  MemberApiError,
  parseMemberRead,
  parseTokenRead,
  safeReturnPath,
  setMemberSessionCookie,
} from "./member-session";

const cookieStore = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => cookieStore,
}));

const memberResponse = {
  id: 17,
  email: "membre@example.test",
  display_name: "Membre ESTM",
  role: "member",
};

function syntheticTokenRead(value: string) {
  return {
    ["access_token"]: value,
    expires_in: 900,
    token_type: "Bearer",
  };
}

describe("contrats de session membre", () => {
  afterEach(() => {
    cookieStore.get.mockReset();
    cookieStore.set.mockReset();
    cookieStore.delete.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("valide TokenRead sans rendre le jeton dans le profil", () => {
    expect(parseTokenRead({
      ["access_token"]: "session-fixture-7",
      expires_in: 900,
      token_type: "Bearer",
    })).toEqual({
      credential: "session-fixture-7",
      expiresIn: 900,
      tokenType: "Bearer",
    });
    expect(parseTokenRead({
      ["access_token"]: "",
      expires_in: 0,
      token_type: "Basic",
    })).toBeNull();
    expect(parseMemberRead(memberResponse)).toEqual({
      id: "17",
      email: "membre@example.test",
      displayName: "Membre ESTM",
      role: "member",
    });
    expect(JSON.stringify(parseMemberRead(memberResponse))).not.toContain("synthetic-token");
  });

  it("envoie les identifiants puis lit /me avec uniquement le Bearer membre", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubEnv("ESTM_BLOG_API_KEY", "never-send-this");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(syntheticTokenRead("session-fixture-7")), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(memberResponse), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(loginMember("membre@example.test", "synthetic-password")).resolves.toMatchObject({
      token: {
        credential: "session-fixture-7",
        expiresIn: 900,
      },
      member: { id: "17", displayName: "Membre ESTM" },
    });

    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.example.test/api/v1/auth/login");
    expect(fetchMock.mock.calls[0][1]).toEqual(expect.objectContaining({
      method: "POST",
      body: JSON.stringify(Object.fromEntries([
        ["email", "membre@example.test"],
        ["password", "synthetic-password"],
      ])),
      cache: "no-store",
    }));
    expect([...new Headers(fetchMock.mock.calls[0][1]?.headers).entries()]).toEqual([
      ["accept", "application/json"],
      ["content-type", "application/json"],
    ]);
    expect([...new Headers(fetchMock.mock.calls[1][1]?.headers).entries()]).toEqual([
      ["accept", "application/json"],
      ["authorization", "Bearer session-fixture-7"],
    ]);
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("never-send-this");
  });

  it("GET /me est sans cache et utilise uniquement le Bearer", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Response(JSON.stringify(memberResponse), { status: 200 });
    });

    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchMember("session-fixture-7")).resolves.toEqual({
      id: "17",
      email: "membre@example.test",
      displayName: "Membre ESTM",
      role: "member",
    });
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.example.test/api/v1/auth/me");
    expect(fetchMock.mock.calls[0][1]).toEqual(expect.objectContaining({ cache: "no-store" }));
    expect([...new Headers(fetchMock.mock.calls[0][1]?.headers).entries()]).toEqual([
      ["accept", "application/json"],
      ["authorization", "Bearer session-fixture-7"],
    ]);
  });

  it("fait remonter une session expirée afin que la page serveur purge le cookie via une route", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "synthetic-expired-session" });
    const fetchMock = vi.fn(async () => new Response(null, { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCurrentMember()).rejects.toMatchObject({
      name: "MemberApiError",
      status: 401,
    } satisfies Partial<MemberApiError>);
    expect(fetchMock).toHaveBeenCalledWith(
      new URL("api/v1/auth/me", "https://api.example.test/"),
      expect.objectContaining({
        headers: { Accept: "application/json", Authorization: "Bearer synthetic-expired-session" },
      }),
    );
    expect(cookieStore.delete).not.toHaveBeenCalled();
  });

  it("utilise un cookie HttpOnly/Lax avec expiration issue de expires_in", async () => {
    const before = Date.now();
    await setMemberSessionCookie({
      credential: "session-fixture-7",
      expiresIn: 600,
      tokenType: "Bearer",
    }, true);
    const [name, value, options] = cookieStore.set.mock.calls[0];

    expect(name).toBe("estm_member_session");
    expect(value).toBe("session-fixture-7");
    expect(options).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });
    expect(options.expires.getTime()).toBeGreaterThanOrEqual(before + 599_000);
    expect(options.expires.getTime()).toBeLessThanOrEqual(Date.now() + 600_000);
    await clearMemberSessionCookie();
    expect(cookieStore.delete).toHaveBeenCalledWith("estm_member_session");
  });

  it("n’accepte que des chemins de retour same-origin", () => {
    expect(safeReturnPath("/topics/new?draft=1")).toBe("/topics/new?draft=1");
    expect(safeReturnPath("https://outside.example/")).toBe("/");
    expect(safeReturnPath("//outside.example/")).toBe("/");
    expect(safeReturnPath("/\\outside.example/")).toBe("/");
    expect(safeReturnPath("/%2f%2foutside.example/")).toBe("/");
  });
});
