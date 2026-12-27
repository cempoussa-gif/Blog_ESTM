import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AdminAccountWriteError,
  createAdminAccount,
} from "./admin-account-repository";

const command = {
  email: "student@example.test",
  display_name: "Compte synthétique",
  role: "student" as const,
  password_mode: "manual" as const,
  password: "synthetic-password",
};

const accountRead = {
  id: 42,
  email: "student@example.test",
  display_name: "Compte synthétique",
  role: "student",
  is_active: true,
  created_at: "2026-12-26T14:00:00Z",
};

describe("createAdminAccount", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("valide et mappe la réponse AdminAccountRead du contrat", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(accountRead), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(createAdminAccount(command, "synthetic-bearer")).resolves.toEqual({
      created: true,
      account: {
        id: 42,
        email: "student@example.test",
        display_name: "Compte synthétique",
        role: "student",
        created_at: "2026-12-26T14:00:00Z",
      },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuse HTTP distant avant tout fetch", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "http://api.example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(createAdminAccount(command, "synthetic-bearer")).rejects.toMatchObject({
      status: 503,
      kind: "network",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["localhost", "127.0.0.1", "[::1]"])(
    "permet HTTP sur %s hors production",
    async (host) => {
      vi.stubEnv("NODE_ENV", "test");
      vi.stubEnv("ESTM_BLOG_API_URL", `http://${host}:8000`);
      const fetchMock = vi.fn(async () => new Response(JSON.stringify(accountRead), { status: 201 }));
      vi.stubGlobal("fetch", fetchMock);

      await expect(createAdminAccount(command, "synthetic-bearer")).resolves.toMatchObject({
        created: true,
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it("refuse HTTP local en production avant tout fetch", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ESTM_BLOG_API_URL", "http://localhost:8000");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(createAdminAccount(command, "synthetic-bearer")).rejects.toBeInstanceOf(
      AdminAccountWriteError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ne confirme pas une réponse 201 malformée", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ id: 42 }), { status: 201 })));

    await expect(createAdminAccount(command, "synthetic-bearer")).rejects.toMatchObject({
      status: 502,
      kind: "invalid-response",
    });
  });

  it("refuse une confirmation 201 dont le rôle ne peut pas être attribué par le blog", async () => {
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({ ...accountRead, role: "super_admin" }),
      { status: 201 },
    )));

    await expect(createAdminAccount(command, "synthetic-bearer")).rejects.toMatchObject({
      status: 502,
      kind: "invalid-response",
    });
  });

  it("interrompt après cinq secondes un fetch suspendu sans nouvel appel", async () => {
    vi.useFakeTimers();
    vi.stubEnv("ESTM_BLOG_API_URL", "https://api.example.test");
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => {
      void _input;
      void _init;
      return new Promise<Response>(() => {});
    });
    vi.stubGlobal("fetch", fetchMock);

    const pending = createAdminAccount(command, "synthetic-bearer");
    const rejection = expect(pending).rejects.toMatchObject({
      status: 504,
      kind: "timeout",
    });

    await vi.advanceTimersByTimeAsync(4_999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await rejection;

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  });
});
