import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTopicRepository, PublicApiError } from "@/features/topics/topic-repository";
import { CategoryLabel } from "@/components/molecules/category-label/category-label";
import { CommentList } from "@/components/organisms/comment-list/comment-list";
import { SiteNavigation } from "@/components/organisms/site-navigation/site-navigation";
import type { Comment, Topic } from "@/domain/blog";
import {
  getCurrentMember,
  MemberApiError,
  sessionExpiredPath,
} from "@/features/auth/member-session";
import styles from "./topic.module.css";

// Avoid instant-navigation validation for the uncached detail lookup. The Proxy
// separately checks numeric IDs before streaming so an unknown ID gets HTTP 404.
export const instant = false;

type TopicPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function TopicPage({ params }: TopicPageProps) {
  const { slug } = await params;
  let member = null;
  try {
    member = await getCurrentMember();
  } catch (error) {
    if (error instanceof MemberApiError && error.status === 401) {
      redirect(sessionExpiredPath(`/topics/${encodeURIComponent(slug)}`));
    }
  }
  const repository = getTopicRepository();
  let topic: Topic | undefined;
  try {
    topic = await repository.findBySlug(slug);
  } catch (error) {
    if (!(error instanceof PublicApiError)) throw error;
    return (
      <main className={styles.page}>
        <SiteNavigation member={member} />
        <Link href="/">← Retour aux sujets</Link>
        <p role="alert">Les sujets sont momentanément indisponibles. Veuillez réessayer plus tard.</p>
      </main>
    );
  }
  if (!topic) notFound();

  let comments: Comment[] = [];
  let commentsUnavailable = false;
  try {
    comments = await repository.listComments(topic.id);
  } catch (error) {
    if (!(error instanceof PublicApiError)) throw error;
    commentsUnavailable = true;
  }

  return (
    <main className={styles.page}>
      <SiteNavigation member={member} />
      <Link href="/">← Retour aux sujets</Link>
      <article>
        <CategoryLabel color={topic.category.color} name={topic.category.name} />
        <h1>{topic.title}</h1>
        <p className={styles.meta}>Publié par {topic.author.displayName}</p>
        <p>{topic.body}</p>
      </article>
      <CommentList
        comments={comments}
        apiUnavailable={commentsUnavailable}
        topicId={topic.id}
        topicSlug={topic.slug}
        member={member}
      />
    </main>
  );
}
