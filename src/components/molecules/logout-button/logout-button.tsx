"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type LogoutState = "idle" | "pending" | "remote-failure" | "request-failure";

export function LogoutButton() {
  const [state, setState] = useState<LogoutState>("idle");
  const router = useRouter();

  async function logout() {
    if (state === "pending") return;
    if (state === "remote-failure") {
      router.replace("/");
      router.refresh();
      return;
    }

    setState("pending");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        if (
          typeof body === "object"
          && body !== null
          && "localSessionCleared" in body
          && body.localSessionCleared === true
        ) {
          setState("remote-failure");
          return;
        }
        setState("request-failure");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setState("request-failure");
    }
  }

  return (
    <span>
      <button type="button" onClick={logout} disabled={state === "pending"}>
        {state === "pending"
          ? "Déconnexion en cours…"
          : state === "remote-failure"
            ? "Terminer la déconnexion"
            : "Déconnexion"}
      </button>
      {state === "remote-failure" && (
        <span role="alert">
          La session locale a été effacée, mais le service central n’a pas confirmé la déconnexion.
        </span>
      )}
      {state === "request-failure" && (
        <span role="alert">La déconnexion n’a pas abouti. Veuillez réessayer.</span>
      )}
    </span>
  );
}
