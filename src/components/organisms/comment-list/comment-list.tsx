"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Comment } from "@/domain/blog";
import type { Member } from "@/domain/auth";
import styles from "./comment-list.module.css";

type CommentListProps = {
  comments: Comment[];
  apiUnavailable?: boolean;
  topicId: string;
  topicSlug: string;
  member: Member | null;
};

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "error"; message: string }
  | { status: "success"; message: string };

function commentDraftKey(topicId: string): string {
  return `estm:comment-draft:${topicId}`;
}

function saveCommentDraft(topicId: string, text: string): void {
  try {
    window.sessionStorage.setItem(commentDraftKey(topicId), text);
  } catch {
    // Storage may be unavailable; the 401 redirect must still proceed.
  }
}

function clearCommentDraft(topicId: string): void {
  try {
    window.sessionStorage.removeItem(commentDraftKey(topicId));
  } catch {
    // Storage may be unavailable; it must not block submission or navigation.
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isComment(value: unknown): value is Comment {
  if (!isRecord(value)) return false;
  if (
    typeof value.id !== "string"
    || typeof value.body !== "string"
    || typeof value.publishedAt !== "string"
  ) return false;
  if (value.author === undefined || value.author === null) return true;
  if (!isRecord(value.author)) return false;
  return typeof value.author.id === "string"
    && typeof value.author.displayName === "string";
}

export function CommentList({
  comments: initialComments,
  apiUnavailable = false,
  topicId,
  topicSlug,
  member,
}: CommentListProps) {
  const [comments, setComments] = useState(initialComments);
  const [state, setState] = useState<FormState>({ status: "idle" });
  const submitting = useRef(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const initializedTopicId = useRef<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (initializedTopicId.current === topicId) return;
    initializedTopicId.current = topicId;
    const textarea = bodyRef.current;
    if (!textarea) return;
    textarea.value = "";
    try {
      const savedText = window.sessionStorage.getItem(commentDraftKey(topicId));
      if (savedText === null) return;
      window.sessionStorage.removeItem(commentDraftKey(topicId));
      if (savedText.length <= 5_000) textarea.value = savedText;
    } catch {
      // Storage may be unavailable; keep the form usable without restoration.
    }
  }, [topicId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const body = bodyRef.current?.value ?? "";
    if (body.length < 1 || body.length > 5_000) {
      setState({
        status: "error",
        message: "Le commentaire doit contenir de 1 à 5000 caractères.",
      });
      return;
    }

    submitting.current = true;
    setState({ status: "submitting" });
    try {
      const response = await fetch(`/api/topics/${encodeURIComponent(topicId)}/comments`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });

      if (response.status === 401) {
        saveCommentDraft(topicId, body);
        router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
        router.refresh();
        return;
      }
      if (response.status !== 201) {
        const result: unknown = await response.json().catch(() => null);
        const message = (
          isRecord(result)
          && typeof result.error === "string"
        ) ? result.error : "Le commentaire n’a pas pu être envoyé. Votre texte reste disponible.";
        setState({ status: "error", message });
        return;
      }

      const result: unknown = await response.json().catch(() => null);
      if (!isComment(result)) {
        setState({
          status: "error",
          message: "La réponse du commentaire est invalide. Aucun commentaire n’a été ajouté.",
        });
        return;
      }
      setComments((current) => [...current, result]);
      clearCommentDraft(topicId);
      if (bodyRef.current) bodyRef.current.value = "";
      setState({ status: "success", message: "Commentaire publié." });
    } catch {
      setState({
        status: "error",
        message: "Impossible de joindre le service de commentaires. Votre texte reste disponible.",
      });
    } finally {
      submitting.current = false;
      setState((current) => current.status === "submitting" ? { status: "idle" } : current);
    }
  }

  const pending = state.status === "submitting";
  const nextPath = `/topics/${encodeURIComponent(topicSlug)}`;

  return (
    <section aria-labelledby="comments-heading" className={styles.comments}>
      <h2 id="comments-heading">Commentaires</h2>
      {apiUnavailable ? (
        <p role="alert">Les commentaires sont momentanément indisponibles. Veuillez réessayer plus tard.</p>
      ) : comments.length === 0 ? (
        <p>Aucun commentaire pour le moment.</p>
      ) : (
        <ol className={styles.commentList}>
          {comments.map((comment) => (
            <li key={comment.id}>
              {comment.author?.displayName && <p>Par {comment.author.displayName}</p>}
              <p>{comment.body}</p>
              <time dateTime={comment.publishedAt}>{comment.publishedAt}</time>
            </li>
          ))}
        </ol>
      )}

      {member ? (
        <form className={styles.form} onSubmit={submit}>
          <label htmlFor="comment-body">Votre commentaire</label>
          <textarea
            id="comment-body"
            name="body"
            ref={bodyRef}
            required
            minLength={1}
            maxLength={5000}
            rows={5}
            disabled={pending}
            aria-describedby="comment-body-hint comment-error"
          />
          <p id="comment-body-hint">De 1 à 5000 caractères.</p>
          {state.status === "error" && (
            <p id="comment-error" role="alert">{state.message}</p>
          )}
          {state.status === "success" && (
            <p id="comment-error" role="status">{state.message}</p>
          )}
          {pending && <p role="status">Ajout du commentaire…</p>}
          <button type="submit" disabled={pending}>
            {pending ? "Ajout en cours…" : "Ajouter le commentaire"}
          </button>
        </form>
      ) : (
        <p>
          <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>
            Connectez-vous pour commenter
          </Link>
        </p>
      )}
    </section>
  );
}
