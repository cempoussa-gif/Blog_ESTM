"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Category, Topic } from "@/domain/blog";
import { TopicCard } from "@/components/molecules/topic-card/topic-card";
import styles from "./topic-composer.module.css";

type TopicComposerProps = {
  categories: Category[];
};

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "error"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTopic(value: unknown): value is Topic {
  if (!isRecord(value) || !isRecord(value.author) || !isRecord(value.category)) return false;
  return typeof value.id === "string"
    && typeof value.slug === "string"
    && typeof value.title === "string"
    && typeof value.body === "string"
    && typeof value.publishedAt === "string"
    && typeof value.author.id === "string"
    && typeof value.author.displayName === "string"
    && typeof value.category.id === "string"
    && typeof value.category.name === "string"
    && typeof value.category.slug === "string"
    && typeof value.category.color === "string";
}

export function TopicComposer({ categories }: TopicComposerProps) {
  const [state, setState] = useState<FormState>({ status: "idle" });
  const [publishedTopic, setPublishedTopic] = useState<Topic | null>(null);
  const submitting = useRef(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setState({ status: "submitting" });
    const formData = new FormData(event.currentTarget);
    const categoryId = Number(formData.get("category_id"));
    try {
      const response = await fetch("/api/topics", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.get("title"),
          body: formData.get("body"),
          category_id: categoryId,
        }),
      });

      if (response.status === 401) {
        router.replace("/login?next=%2Ftopics%2Fnew");
        router.refresh();
        return;
      }
      if (response.status !== 201) {
        const result: unknown = await response.json().catch(() => null);
        const message = (
          typeof result === "object"
          && result !== null
          && "error" in result
          && typeof result.error === "string"
        ) ? result.error : "La publication est momentanément indisponible. Vos champs restent disponibles.";
        setState({ status: "error", message });
        return;
      }

      const result: unknown = await response.json().catch(() => null);
      if (!isTopic(result)) {
        setState({ status: "error", message: "La réponse de publication est invalide. Vérifiez la liste avant de réessayer." });
        return;
      }
      setPublishedTopic(result);
    } catch {
      setState({
        status: "error",
        message: "Impossible de joindre le service de publication. Réessayez ; vos champs restent disponibles.",
      });
    } finally {
      submitting.current = false;
      setState((current) => current.status === "submitting" ? { status: "idle" } : current);
    }
  }

  if (publishedTopic) {
    return (
      <section aria-live="polite" aria-labelledby="publication-success">
        <h2 id="publication-success">Sujet publié</h2>
        <p>Votre sujet est disponible immédiatement.</p>
        <TopicCard topic={publishedTopic} />
        <p><Link href={`/topics/${publishedTopic.slug}`}>Ouvrir le détail du sujet</Link></p>
        <p><Link href="/">Voir la liste des sujets</Link></p>
      </section>
    );
  }

  const pending = state.status === "submitting";
  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor="topic-title">Titre</label>
      <input
        autoComplete="off"
        id="topic-title"
        name="title"
        required
        minLength={4}
        maxLength={180}
        disabled={pending}
        aria-describedby="topic-title-hint"
      />
      <p id="topic-title-hint">De 4 à 180 caractères.</p>

      <label htmlFor="topic-body">Contenu</label>
      <textarea
        id="topic-body"
        name="body"
        required
        minLength={10}
        maxLength={20_000}
        rows={8}
        disabled={pending}
        aria-describedby="topic-body-hint"
      />
      <p id="topic-body-hint">De 10 à 20 000 caractères.</p>

      <label htmlFor="topic-category">Catégorie</label>
      <select
        id="topic-category"
        name="category_id"
        required
        defaultValue=""
        disabled={pending}
        aria-describedby="topic-category-hint"
      >
        <option value="" disabled>Choisir une catégorie</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>{category.name}</option>
        ))}
      </select>
      <p id="topic-category-hint">Choisissez une catégorie existante.</p>

      {state.status === "error" && <p role="alert">{state.message}</p>}
      {pending && <p role="status">Publication en cours…</p>}
      <button type="submit" disabled={pending}>
        {pending ? "Publication en cours…" : "Publier le sujet"}
      </button>
    </form>
  );
}
