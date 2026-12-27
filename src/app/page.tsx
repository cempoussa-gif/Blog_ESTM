import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { Category, Topic } from "@/domain/blog";
import { getTopicRepository, PublicApiError } from "@/features/topics/topic-repository";
import { BlogIndexTemplate } from "@/components/templates/blog-index-template/blog-index-template";
import {
  getCurrentMember,
  MemberApiError,
  sessionExpiredPath,
} from "@/features/auth/member-session";

export default function Home() {
  return (
    <Suspense fallback={<p role="status">Chargement des sujets…</p>}>
      <BlogIndexPage />
    </Suspense>
  );
}

async function BlogIndexPage() {
  await connection();
  const repository = getTopicRepository();
  let data: { categories: Category[]; topics: Topic[] } | null = null;
  let apiUnavailable = false;
  const memberPromise = getCurrentMember().catch((error) => {
    if (error instanceof MemberApiError && error.status === 401) {
      redirect(sessionExpiredPath("/"));
    }
    return null;
  });
  try {
    const [loadedCategories, topics, member] = await Promise.all([
      repository.listCategories(),
      repository.list(),
      memberPromise,
    ]);
    data = { categories: loadedCategories, topics };
    return (
      <BlogIndexTemplate
        categories={data.categories}
        topics={data.topics}
        apiUnavailable={apiUnavailable}
        member={member}
      />
    );
  } catch (error) {
    if (!(error instanceof PublicApiError)) throw error;
    apiUnavailable = true;
  }

  return (
    <BlogIndexTemplate
      categories={data?.categories ?? []}
      topics={data?.topics ?? []}
      apiUnavailable={apiUnavailable}
      member={await memberPromise}
    />
  );
}
