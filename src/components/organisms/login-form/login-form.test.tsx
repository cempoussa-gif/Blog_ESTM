import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "./login-form";

const router = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

describe("LoginForm", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    router.replace.mockReset();
    router.refresh.mockReset();
  });

  it("affiche un refus 401 sans perdre les identifiants saisis", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({ error: "Adresse e-mail ou mot de passe incorrect." }),
      { status: 401 },
    )));
    render(<LoginForm returnTo="/account" />);
    fireEvent.change(screen.getByLabelText(/adresse e-mail/i), {
      target: { value: "membre@example.test" },
    });
    fireEvent.change(screen.getByLabelText(/mot de passe/i), {
      target: { value: "synthetic-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /se connecter/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/adresse e-mail ou mot de passe incorrect/i);
    expect(screen.getByLabelText(/adresse e-mail/i)).toHaveValue("membre@example.test");
    expect(screen.getByLabelText(/mot de passe/i)).toHaveValue("synthetic-password");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("transmet uniquement l’email et le mot de passe au proxy same-origin", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Response(JSON.stringify({
        member: { id: "17", displayName: "Membre ESTM" },
      }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<LoginForm returnTo="/account" />);
    fireEvent.change(screen.getByLabelText(/adresse e-mail/i), {
      target: { value: "membre@example.test" },
    });
    fireEvent.change(screen.getByLabelText(/mot de passe/i), {
      target: { value: "synthetic-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /se connecter/i }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/account"));
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/login", expect.objectContaining({
      method: "POST",
      credentials: "same-origin",
      body: JSON.stringify(Object.fromEntries([
        ["email", "membre@example.test"],
        ["password", "synthetic-password"],
      ])),
    }));
    expect(document.body.textContent).not.toContain("synthetic-token");
  });
});
