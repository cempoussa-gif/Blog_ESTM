import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));

import { AdminAccountForm } from "./admin-account-form";

function fillForm(password = "synthetic-password") {
  fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
    target: { value: "tierce@example.test" },
  });
  fireEvent.change(screen.getByLabelText("Nom affiché"), {
    target: { value: "Compte synthétique" },
  });
  fireEvent.change(screen.getByLabelText("Rôle"), {
    target: { value: "student" },
  });
  fireEvent.change(screen.getByLabelText("Mot de passe"), {
    target: { value: password },
  });
}

describe("AdminAccountForm", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("conserve les données après 422 et conserve le mot de passe", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({ code: "VALIDATION", error: "Vérifiez les informations." }),
      { status: 422, headers: { "Content-Type": "application/json" } },
    )));
    render(<AdminAccountForm />);
    fillForm();

    fireEvent.submit(screen.getByRole("button", { name: "Créer le compte" }).closest("form")!);

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByLabelText("Adresse e-mail")).toHaveValue("tierce@example.test");
    expect(screen.getByLabelText("Nom affiché")).toHaveValue("Compte synthétique");
    expect(screen.getByLabelText("Rôle")).toHaveValue("student");
    expect(screen.getByLabelText("Mot de passe")).toHaveValue("synthetic-password");
  });

  it("efface uniquement le mot de passe après 201", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({ created: true }),
      { status: 201, headers: { "Content-Type": "application/json" } },
    )));
    render(<AdminAccountForm />);
    fillForm();

    fireEvent.click(screen.getByRole("button", { name: "Créer le compte" }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Le compte tiers a été créé."));
    expect(screen.getByLabelText("Mot de passe")).toHaveValue("");
    expect(screen.getByLabelText("Adresse e-mail")).toHaveValue("tierce@example.test");
  });

  it("verrouille l’envoi pendant la requête", async () => {
    let resolveFetch!: (response: Response) => void;
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    })));
    render(<AdminAccountForm />);
    fillForm();

    const button = screen.getByRole("button", { name: "Créer le compte" });
    fireEvent.click(button);
    fireEvent.click(button);

    await waitFor(() => expect(screen.getByRole("button", { name: "Création en cours…" })).toBeDisabled());
    expect(fetch).toHaveBeenCalledTimes(1);
    resolveFetch(new Response(JSON.stringify({ created: true }), { status: 201 }));
  });

  it("conserve les données et avertit après une erreur réseau", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("private"); }));
    render(<AdminAccountForm />);
    fillForm();

    fireEvent.click(screen.getByRole("button", { name: "Créer le compte" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/compte peut déjà avoir été créé/i));
    expect(screen.getByRole("alert")).toHaveTextContent(/aucun nouvel envoi automatique/i);
    expect(screen.getByRole("alert")).not.toHaveTextContent("private");
    expect(screen.getByLabelText("Adresse e-mail")).toHaveValue("tierce@example.test");
    expect(screen.getByLabelText("Mot de passe")).toHaveValue("synthetic-password");
  });

  it("distingue le timeout et avertit du résultat incertain sans perdre les champs", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({
        code: "TIMEOUT",
        error: "Le délai a expiré. Le compte peut déjà avoir été créé.",
      }),
      { status: 504, headers: { "Content-Type": "application/json" } },
    )));
    render(<AdminAccountForm />);
    fillForm();

    fireEvent.click(screen.getByRole("button", { name: "Créer le compte" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/délai d’attente de 5 secondes/i));
    expect(screen.getByRole("alert")).toHaveTextContent(/compte peut déjà exister/i);
    expect(screen.getByRole("alert")).toHaveTextContent(/aucun nouvel envoi automatique/i);
    expect(screen.getByLabelText("Adresse e-mail")).toHaveValue("tierce@example.test");
    expect(screen.getByLabelText("Mot de passe")).toHaveValue("synthetic-password");
  });
});
