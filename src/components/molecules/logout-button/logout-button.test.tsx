import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

import { LogoutButton } from "./logout-button";

describe("LogoutButton", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    router.replace.mockReset();
    router.refresh.mockReset();
  });

  it("permet d’achever la déconnexion locale après un échec distant signalé", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      error: "remote_logout_failed",
      localSessionCleared: true,
    }), { status: 504 })));
    render(<LogoutButton />);

    fireEvent.click(screen.getByRole("button", { name: "Déconnexion" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /session locale a été effacée.*service central n’a pas confirmé/i,
    );
    const finishButton = screen.getByRole("button", { name: "Terminer la déconnexion" });
    expect(router.replace).not.toHaveBeenCalled();

    fireEvent.click(finishButton);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(router.refresh).toHaveBeenCalledOnce();
  });
});
