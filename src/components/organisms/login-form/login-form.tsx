"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./login-form.module.css";

type LoginFormProps = {
  returnTo: string;
};

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "error"; message: string };

export function LoginForm({ returnTo }: LoginFormProps) {
  const [state, setState] = useState<FormState>({ status: "idle" });
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.status === "submitting") return;
    setState({ status: "submitting" });
    const formData = new FormData(event.currentTarget);
    const credentials = Object.fromEntries([
      ["email", formData.get("email")],
      ["password", formData.get("password")],
    ]);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      if (!response.ok) {
        const result: unknown = await response.json().catch(() => null);
        const message = (
          typeof result === "object"
          && result !== null
          && "error" in result
          && typeof result.error === "string"
        ) ? result.error : "La connexion est momentanément indisponible.";
        setState({ status: "error", message });
        return;
      }
      router.replace(returnTo);
      router.refresh();
    } catch {
      setState({ status: "error", message: "La connexion est momentanément indisponible." });
    }
  }

  const pending = state.status === "submitting";
  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor="login-email">Adresse e-mail</label>
      <input
        autoComplete="username"
        id="login-email"
        name="email"
        type="email"
        required
        disabled={pending}
      />
      <label htmlFor="login-password">Mot de passe</label>
      <input
        autoComplete="current-password"
        id="login-password"
        name="password"
        type="password"
        required
        disabled={pending}
      />
      {state.status === "error" && <p role="alert">{state.message}</p>}
      {pending && <p role="status">Connexion en cours…</p>}
      <button type="submit" disabled={pending}>
        {pending ? "Connexion en cours…" : "Se connecter"}
      </button>
    </form>
  );
}
