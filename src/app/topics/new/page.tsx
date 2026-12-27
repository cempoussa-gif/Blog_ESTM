import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteNavigation } from "@/components/organisms/site-navigation/site-navigation";
import { TopicComposer } from "@/components/organisms/topic-composer/topic-composer";
import type { Category } from "@/domain/blog";
import { getCurrentMember, MemberApiError, sessionExpiredPath } from "@/features/auth/member-session";
import { getTopicRepository, isTopicApiConfigured, PublicApiError } from "@/features/topics/topic-repository";
import styles from "../../member-pages.module.css";

export const instant = false;

export default async function NewTopicPage() {
  let member;
  try {
    member = await getCurrentMember();
  } catch (error) {
    if (error instanceof MemberApiError && error.status === 401) {
      redirect(sessionExpiredPath("/topics/new"));
    }
    return (
      <main className={styles.page}>
        <SiteNavigation member={null} />
        <h1>Créer un sujet</h1>
        <p role="alert">La session est momentanément indisponible. Veuillez réessayer.</p>
      </main>
    );
  }
  if (!member) redirect("/login?next=%2Ftopics%2Fnew");

  let categories: Category[] | undefined;
  let categoriesUnavailable = !isTopicApiConfigured();
  if (!categoriesUnavailable) {
    try {
      categories = await getTopicRepository().listCategories();
    } catch (error) {
      if (!(error instanceof PublicApiError)) throw error;
      categoriesUnavailable = true;
    }
  }

  return (
    <main className={styles.page}>
      <SiteNavigation member={member} />
      <h1>Créer un sujet</h1>
      <p><Link href="/">Retour à la liste</Link></p>
      {categoriesUnavailable || !categories ? (
        <p role="alert">Les catégories sont momentanément indisponibles. Aucun sujet ne peut être publié pour le moment.</p>
      ) : categories.length === 0 ? (
        <p role="alert">Aucune catégorie n’est disponible. Aucun sujet ne peut être publié pour le moment.</p>
      ) : (
        <TopicComposer categories={categories} />
      )}
    </main>
  );
}
