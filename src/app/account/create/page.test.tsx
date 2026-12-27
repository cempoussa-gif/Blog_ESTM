import { afterEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  getCurrentMember: vi.fn(),
}));
const navigation = vi.hoisted(() => ({
  forbidden: vi.fn(() => {
    throw new Error("NEXT_FORBIDDEN");
  }),
  redirect: vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("@/features/auth/member-session", () => ({
  ...auth,
  MemberApiError: class extends Error {
    constructor(readonly status: number) {
      super("session");
    }
  },
  sessionExpiredPath: (path: string) => `/api/auth/session-expired?next=${encodeURIComponent(path)}`,
}));
vi.mock("next/navigation", () => navigation);

import CreateAccountPage from "./page";

describe("CreateAccountPage", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("redirige une session absente", async () => {
    auth.getCurrentMember.mockResolvedValue(null);

    await expect(CreateAccountPage()).rejects.toThrow(
      "NEXT_REDIRECT:/login?next=%2Faccount%2Fcreate",
    );
  });

  it("retourne une interdiction serveur à un membre ordinaire", async () => {
    auth.getCurrentMember.mockResolvedValue({
      id: "1",
      email: "member@example.test",
      displayName: "Membre synthétique",
      role: "member",
    });

    await expect(CreateAccountPage()).rejects.toThrow("NEXT_FORBIDDEN");
    expect(navigation.forbidden).toHaveBeenCalled();
  });

  it("rend le formulaire pour super_admin", async () => {
    auth.getCurrentMember.mockResolvedValue({
      id: "9",
      email: "admin@example.test",
      displayName: "Admin synthétique",
      role: "super_admin",
    });

    const page = await CreateAccountPage();
    expect(page.props.children).toBeDefined();
  });
});
