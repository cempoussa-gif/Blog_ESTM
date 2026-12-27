"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./admin-account-form.module.css";

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "error"; message: string }
  | { status: "success"; message: string };

export function AdminAccountForm() {
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<"member" | "student">("member");
  const [password, setPassword] = useState("");
  const [state, setState] = useState<FormState>({ status: "idle" });
  const submitting = useRef(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setState({ status: "submitting" });

    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          display_name: displayName,
          role,
          password_mode: "manual",
          password,
        }),
      });

      if (response.status === 401) {
        router.replace("/login?next=%2Faccount%2Fcreate");
        router.refresh();
        return;
      }

      if (response.status === 201) {
        setPassword("");
        setState({
          status: "success",
          message: "Le compte tiers a été créé.",
        });
        return;
      }

      const result: unknown = await response.json().catch(() => null);
      const apiMessage = (
        typeof result === "object"
        && result !== null
        && "error" in result
        && typeof result.error === "string"
      ) ? result.error : null;
      const apiCode = (
        typeof result === "object"
        && result !== null
        && "code" in result
        && typeof result.code === "string"
      ) ? result.code : null;

      const message = apiCode === "TIMEOUT"
        ? "Le délai d’attente de 5 secondes a expiré. Le compte peut déjà exister ; aucun nouvel envoi automatique n’a été effectué."
        : apiCode === "NETWORK_ERROR"
          ? "Impossible de joindre le service de comptes. Le compte peut déjà avoir été créé ; aucun nouvel envoi automatique n’a été effectué."
          : response.status === 409
        ? "Un compte existe déjà avec cette adresse."
        : response.status === 422
          ? "Vérifiez les informations du nouveau compte."
          : response.status === 403
            ? "Seul un super administrateur peut créer un compte."
            : response.status === 502
              ? "Le service de comptes a répondu avec une erreur."
              : response.status === 503
                ? "Le service de comptes est momentanément indisponible."
                : apiMessage ?? "La création du compte est momentanément indisponible.";
      setState({ status: "error", message });
    } catch {
      setState({
        status: "error",
        message: "La connexion au service de comptes a échoué. Le compte peut déjà avoir été créé ; aucun nouvel envoi automatique n’a été effectué.",
      });
    } finally {
      submitting.current = false;
      setState((current) => current.status === "submitting" ? { status: "idle" } : current);
    }
  }

  const pending = state.status === "submitting";

  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor="admin-account-email">Adresse e-mail</label>
      <input
        autoComplete="off"
        id="admin-account-email"
        name="email"
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.currentTarget.value)}
        disabled={pending}
      />

      <label htmlFor="admin-account-name">Nom affiché</label>
      <input
        autoComplete="off"
        id="admin-account-name"
        name="display_name"
        required
        value={displayName}
        onChange={(event) => setDisplayName(event.currentTarget.value)}
        disabled={pending}
      />

      <label htmlFor="admin-account-role">Rôle</label>
      <select
        id="admin-account-role"
        name="role"
        required
        value={role}
        onChange={(event) => setRole(event.currentTarget.value === "student" ? "student" : "member")}
        disabled={pending}
      >
        <option value="member">member</option>
        <option value="student">student</option>
      </select>

      <label htmlFor="admin-account-password">Mot de passe</label>
      <input
        autoComplete="new-password"
        id="admin-account-password"
        name="password"
        type="password"
        required
        value={password}
        onChange={(event) => setPassword(event.currentTarget.value)}
        disabled={pending}
      />

      {state.status === "error" && <p role="alert">{state.message}</p>}
      {state.status === "success" && <p role="status">{state.message}</p>}
      {pending && <p role="status">Création en cours…</p>}
      <button type="submit" disabled={pending}>
        {pending ? "Création en cours…" : "Créer le compte"}
      </button>
    </form>
  );
}
