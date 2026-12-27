import type { Topic } from "@/domain/blog";
import { TopicCard } from "@/components/molecules/topic-card/topic-card";
import styles from "./topic-list.module.css";

type TopicListProps = {
  topics: Topic[];
  apiUnavailable?: boolean;
  id?: string;
  tabIndex?: number;
};

export function TopicList({ topics, apiUnavailable = false, id, tabIndex }: TopicListProps) {
  return (
    <section
      aria-labelledby="topics-heading"
      className={styles.contentTarget}
      id={id}
      tabIndex={tabIndex}
    >
      <div className={styles.headingRow}>
        <h2 id="topics-heading">Sujets récents</h2>
        {!apiUnavailable && <p>{topics.length} sujets</p>}
      </div>
      {apiUnavailable ? (
        <p className={styles.empty} role="alert">
          Les sujets sont momentanément indisponibles. Aucune donnée de démonstration n’est affichée.
          Veuillez réessayer plus tard.
        </p>
      ) : topics.length === 0 ? (
        <p className={styles.empty}>Aucun sujet n’est disponible pour le moment.</p>
      ) : (
        <div className={styles.list}>
          {topics.map((topic) => <TopicCard key={topic.id} topic={topic} />)}
        </div>
      )}
    </section>
  );
}
