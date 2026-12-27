import { afterEach, describe, expect, it, vi } from "vitest";

const cookieStore = vi.hoisted(() => ({ get: vi.fn() }));
const redirect = vi.hoisted(() => vi.fn((path: string): never => {
  throw new Error(`NEXT_REDIRECT:${path}`);
}));

vi.mock("next/headers", () => ({
  cookies: async () => cookieStore,
}));

vi.mock("next/navigation", () => ({ redirect }));

import AccountPage from "./page";

describe("AccountPage", () => {
  afterEach(() => {
    cookieStore.get.mockReset();
    redirect.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("redirige une session /me 401 vers la route qui purge le cookie", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    cookieStore.get.mockReturnValue({ value: "synthetic-expired-session" });
    const fetchMock = vi.fn(async () => new Response(null, { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(AccountPage()).rejects.toThrow(
      "NEXT_REDIRECT:/api/auth/session-expired?next=%2Faccount",
    );

    expect(fetchMock).toHaveBeenCalledWith(
      new URL("api/v1/auth/me", "https://api.example.test/"),
      expect.objectContaining({
        headers: { Accept: "application/json", Authorization: "Bearer synthetic-expired-session" },
      }),
    );
    expect(redirect).toHaveBeenCalledWith("/api/auth/session-expired?next=%2Faccount");
  });
});
