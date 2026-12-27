import type { Category, Topic } from "@/domain/blog";
import { CategoryNavigation } from "@/components/organisms/category-navigation/category-navigation";
import { TopicList } from "@/components/organisms/topic-list/topic-list";
import { SiteNavigation } from "@/components/organisms/site-navigation/site-navigation";
import type { Member } from "@/domain/auth";
import styles from "./blog-index-template.module.css";

type BlogIndexTemplateProps = {
  categories: Category[];
  topics: Topic[];
  apiUnavailable?: boolean;
  member?: Member | null;
};

export function BlogIndexTemplate({ categories, topics, apiUnavailable = false, member = null }: BlogIndexTemplateProps) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <a href="#contenu" className={styles.skipLink}>Aller au contenu</a>
      <SiteNavigation member={member} />
        <p className={styles.school}>École supérieure de technologie et de management</p>
        <h1>Blog officiel de l’ESTM</h1>
        <p>Retrouvez les actualités du campus, les projets et les discussions de la communauté ESTM.</p>
      </header>
      <main className={styles.main}>
        {!apiUnavailable && <CategoryNavigation categories={categories} />}
        <TopicList id="contenu" tabIndex={-1} topics={topics} apiUnavailable={apiUnavailable} />
      </main>
    </div>
  );
}
