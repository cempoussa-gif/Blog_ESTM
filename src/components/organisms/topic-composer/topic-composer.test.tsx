import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Category } from "@/domain/blog";
import { TopicComposer } from "./topic-composer";

const router = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

const categories: Category[] = [{
  id: "8",
  slug: "ressources-conseils",
  name: "Ressources & conseils",
  color: "#4D7C0F",
}];

const publishedTopic = {
  id: "42",
  slug: "42",
  title: "Sujet publié",
  body: "Contenu de publication assez long.",
  author: { id: "17", displayName: "Membre ESTM" },
  category: categories[0],
  publishedAt: "2026-12-23T08:00:00Z",
};

describe("TopicComposer", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    router.replace.mockReset();
    router.refresh.mockReset();
  });

  it.each([403, 422, 429, 503])("garde les champs saisis après une réponse %i", async (status) => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input;
      void init;
      return new Response(
        JSON.stringify({ error: `Erreur simulée ${status}.` }),
        { status },
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<TopicComposer categories={categories} />);

    fireEvent.change(screen.getByLabelText(/titre/i), { target: { value: "Titre saisi" } });
    fireEvent.change(screen.getByLabelText(/contenu/i), { target: { value: "Contenu conservé pour correction." } });
    fireEvent.change(screen.getByLabelText(/catégorie/i), { target: { value: "8" } });
    fireEvent.click(screen.getByRole("button", { name: /publier le sujet/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(`Erreur simulée ${status}.`);
    expect(screen.getByLabelText(/titre/i)).toHaveValue("Titre saisi");
    expect(screen.getByLabelText(/contenu/i)).toHaveValue("Contenu conservé pour correction.");
    expect(screen.queryByText(/sujet publié/i)).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/topics", expect.objectContaining({
      method: "POST",
      credentials: "same-origin",
      body: JSON.stringify({ title: "Titre saisi", body: "Contenu conservé pour correction.", category_id: 8 }),
    }));
  });

  it.each([
    {
      label: "une panne réseau",
      fetch: async () => { throw new Error("private network diagnostic"); },
      message: /Impossible de joindre le service de publication/i,
    },
    {
      label: "une réponse HTTP 503",
      fetch: async () => new Response(JSON.stringify({
        code: "UPSTREAM_ERROR",
        error: "Le service de publication a répondu avec une erreur. Vos champs restent disponibles.",
      }), { status: 503 }),
      message: /Le service de publication a répondu avec une erreur/i,
    },
  ])("distingue $label et conserve tous les champs", async ({ fetch, message }) => {
    vi.stubGlobal("fetch", vi.fn(fetch));
    render(<TopicComposer categories={categories} />);
    fireEvent.change(screen.getByLabelText(/titre/i), { target: { value: "Titre saisi" } });
    fireEvent.change(screen.getByLabelText(/contenu/i), { target: { value: "Contenu conservé après erreur." } });
    fireEvent.change(screen.getByLabelText(/catégorie/i), { target: { value: "8" } });
    fireEvent.click(screen.getByRole("button", { name: /publier le sujet/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByLabelText(/titre/i)).toHaveValue("Titre saisi");
    expect(screen.getByLabelText(/contenu/i)).toHaveValue("Contenu conservé après erreur.");
    expect(screen.getByLabelText(/catégorie/i)).toHaveValue("8");
    expect(screen.queryByText(/sujet publié/i)).not.toBeInTheDocument();
  });

  it("redirige vers la connexion quand la session est refusée par 401", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })));
    render(<TopicComposer categories={categories} />);
    fireEvent.change(screen.getByLabelText(/titre/i), { target: { value: "Titre saisi" } });
    fireEvent.change(screen.getByLabelText(/contenu/i), { target: { value: "Contenu conservé pour correction." } });
    fireEvent.change(screen.getByLabelText(/catégorie/i), { target: { value: "8" } });
    fireEvent.click(screen.getByRole("button", { name: /publier le sujet/i }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login?next=%2Ftopics%2Fnew"));
    expect(router.refresh).toHaveBeenCalled();
  });

  it("verrouille les envois concurrents puis présente le sujet confirmé en 201", async () => {
    let resolveResponse: ((response: Response) => void) | undefined;
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => { resolveResponse = resolve; }));
    vi.stubGlobal("fetch", fetchMock);
    render(<TopicComposer categories={categories} />);

    fireEvent.change(screen.getByLabelText(/titre/i), { target: { value: publishedTopic.title } });
    fireEvent.change(screen.getByLabelText(/contenu/i), { target: { value: publishedTopic.body } });
    fireEvent.change(screen.getByLabelText(/catégorie/i), { target: { value: "8" } });
    const form = screen.getByRole("button", { name: /publier le sujet/i }).closest("form");
    if (!form) throw new Error("Formulaire de publication absent.");
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /publication en cours/i })).toBeDisabled();
    resolveResponse?.(new Response(JSON.stringify(publishedTopic), { status: 201 }));

    await waitFor(() => expect(screen.getByRole("heading", { level: 2, name: /sujet publié/i })).toBeInTheDocument());
    expect(screen.getByRole("link", { name: publishedTopic.title })).toHaveAttribute("href", "/topics/42");
    expect(screen.getByText(/par membre estm/i)).toBeInTheDocument();
  });
});
