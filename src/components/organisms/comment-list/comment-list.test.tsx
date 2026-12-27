import { StrictMode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Comment } from "@/domain/blog";
import type { Member } from "@/domain/auth";
import { CommentList } from "./comment-list";

const router = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

describe("CommentList", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.sessionStorage.clear();
    router.replace.mockReset();
    router.refresh.mockReset();
  });

  it("affiche la connexion avec un retour sûr pour un visiteur", () => {
    render(<CommentList comments={[]} topicId="42" topicSlug="42" member={null} />);

    expect(screen.queryByRole("textbox", { name: /commentaire/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /connectez-vous/i })).toHaveAttribute(
      "href",
      "/login?next=%2Ftopics%2F42",
    );
  });

  it("affiche les champs reçus et ne fabrique pas d'auteur absent", () => {
    const comments: Comment[] = [
      {
        id: "1",
        body: "Réponse publique",
        publishedAt: "2026-12-01T10:00:00Z",
        author: { id: "5", displayName: "Awa" },
      },
      {
        id: "2",
        body: "Réponse sans nom public",
        publishedAt: "2026-12-02T10:00:00Z",
      },
    ];
    render(<CommentList comments={comments} topicId="42" topicSlug="42" member={null} />);

    expect(screen.getByText("Par Awa")).toBeInTheDocument();
    expect(screen.getByText("Réponse sans nom public")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getAllByText("2026-12-02T10:00:00Z")).toHaveLength(1);
  });

  it("distingue une discussion vide d'une panne API", () => {
    const { rerender } = render(<CommentList comments={[]} topicId="42" topicSlug="42" member={null} />);
    expect(screen.getByText(/aucun commentaire/i)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(<CommentList comments={[]} apiUnavailable topicId="42" topicSlug="42" member={null} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/indisponibles/i);
    expect(screen.queryByText(/aucun commentaire/i)).not.toBeInTheDocument();
  });

  it("ajoute seulement un 201 valide, avec payload exact et verrouillage concurrent", async () => {
    const member: Member = {
      id: "17",
      email: "member@example.test",
      displayName: "Membre ESTM",
      role: "member",
    };
    let resolveResponse: ((response: Response) => void) | undefined;
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => { resolveResponse = resolve; }));
    vi.stubGlobal("fetch", fetchMock);
    render(<CommentList comments={[]} topicId="42" topicSlug="42" member={member} />);

    fireEvent.change(screen.getByLabelText(/votre commentaire/i), {
      target: { value: "Commentaire synthétique." },
    });
    const form = screen.getByRole("button", { name: /ajouter le commentaire/i }).closest("form");
    if (!form) throw new Error("Formulaire absent.");
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/topics/42/comments",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
        body: JSON.stringify({ body: "Commentaire synthétique." }),
      }),
    );
    expect(screen.getByRole("button", { name: /ajout en cours/i })).toBeDisabled();

    resolveResponse?.(new Response(JSON.stringify({
      id: "91",
      body: "Commentaire synthétique.",
      author: { id: "17", displayName: "Membre ESTM" },
      publishedAt: "2026-12-23T09:00:00Z",
    }), { status: 201 }));

    await waitFor(() => expect(screen.getByText("Commentaire synthétique.")).toBeInTheDocument());
    expect(screen.getByText("Par Membre ESTM")).toBeInTheDocument();
    expect(screen.getByText("2026-12-23T09:00:00Z")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/commentaire publié/i);
  });

  it.each([403, 404, 422, 429, 503])("conserve la saisie après une réponse %i", async (status) => {
    const member: Member = {
      id: "17",
      email: "member@example.test",
      displayName: "Membre ESTM",
      role: "member",
    };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({ error: `Erreur simulée ${status}.` }),
      { status },
    )));
    render(<CommentList comments={[]} topicId="42" topicSlug="42" member={member} />);

    fireEvent.change(screen.getByLabelText(/votre commentaire/i), {
      target: { value: "Texte conservé pour correction." },
    });
    fireEvent.click(screen.getByRole("button", { name: /ajouter le commentaire/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(`Erreur simulée ${status}.`);
    expect(screen.getByLabelText(/votre commentaire/i)).toHaveValue("Texte conservé pour correction.");
    expect(window.sessionStorage.length).toBe(0);
  });

  it("distingue réseau et réponse 201 invalide en conservant la saisie", async () => {
    const member: Member = {
      id: "17",
      email: "member@example.test",
      displayName: "Membre ESTM",
      role: "member",
    };
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("private"); }));
    const { rerender } = render(
      <CommentList comments={[]} topicId="42" topicSlug="42" member={member} />,
    );
    fireEvent.change(screen.getByLabelText(/votre commentaire/i), {
      target: { value: "Texte après panne." },
    });
    fireEvent.click(screen.getByRole("button", { name: /ajouter le commentaire/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/impossible de joindre/i);
    expect(screen.getByLabelText(/votre commentaire/i)).toHaveValue("Texte après panne.");

    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      id: "91",
      body: "Sans date",
    }), { status: 201 })));
    rerender(<CommentList comments={[]} topicId="42" topicSlug="42" member={member} />);
    fireEvent.change(screen.getByLabelText(/votre commentaire/i), {
      target: { value: "Réponse invalide." },
    });
    fireEvent.click(screen.getByRole("button", { name: /ajouter le commentaire/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/réponse.*invalide/i);
    expect(screen.getByLabelText(/votre commentaire/i)).toHaveValue("Réponse invalide.");
  });

  it("sauvegarde seulement le texte avant la redirection login sur 401", async () => {
    const member: Member = {
      id: "17",
      email: "member@example.test",
      displayName: "Membre ESTM",
      role: "member",
    };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({ error: "Session expirée." }),
      { status: 401 },
    )));
    render(<CommentList comments={[]} topicId="42" topicSlug="42" member={member} />);

    fireEvent.change(screen.getByLabelText(/votre commentaire/i), {
      target: { value: "Brouillon après expiration." },
    });
    fireEvent.click(screen.getByRole("button", { name: /ajouter le commentaire/i }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(
      "/login?next=%2Ftopics%2F42",
    ));
    expect(window.sessionStorage.getItem("estm:comment-draft:42")).toBe(
      "Brouillon après expiration.",
    );
    expect(window.sessionStorage.length).toBe(1);
    const storedValues = Array.from({ length: window.sessionStorage.length }, (_, index) =>
      window.sessionStorage.getItem(window.sessionStorage.key(index) ?? ""),
    );
    expect(storedValues).toEqual(["Brouillon après expiration."]);
  });

  it("restaure le brouillon uniquement sur le même sujet puis le supprime", async () => {
    window.sessionStorage.setItem("estm:comment-draft:42", "Brouillon conservé.");
    const member: Member = {
      id: "17",
      email: "member@example.test",
      displayName: "Membre ESTM",
      role: "member",
    };

    const firstRender = render(
      <StrictMode>
        <CommentList comments={[]} topicId="42" topicSlug="42" member={member} />
      </StrictMode>,
    );
    const textarea = screen.getByLabelText(/votre commentaire/i);
    await waitFor(() => expect(textarea).toHaveValue("Brouillon conservé."));
    expect(window.sessionStorage.getItem("estm:comment-draft:42")).toBeNull();

    firstRender.rerender(
      <StrictMode>
        <CommentList comments={[]} topicId="43" topicSlug="43" member={member} />
      </StrictMode>,
    );
    expect(textarea).toHaveValue("");
    expect(window.sessionStorage.length).toBe(0);
  });

  it("efface une éventuelle clé de brouillon après un succès", async () => {
    const member: Member = {
      id: "17",
      email: "member@example.test",
      displayName: "Membre ESTM",
      role: "member",
    };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      id: "91",
      body: "Commentaire soumis.",
      publishedAt: "2026-12-23T09:00:00Z",
    }), { status: 201 })));
    render(<CommentList comments={[]} topicId="42" topicSlug="42" member={member} />);
    fireEvent.change(screen.getByLabelText(/votre commentaire/i), {
      target: { value: "Commentaire soumis." },
    });
    window.sessionStorage.setItem("estm:comment-draft:42", "Brouillon périmé.");

    fireEvent.click(screen.getByRole("button", { name: /ajouter le commentaire/i }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/commentaire publié/i));
    expect(window.sessionStorage.getItem("estm:comment-draft:42")).toBeNull();
  });
});
