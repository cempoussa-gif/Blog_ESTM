import Link from "next/link";
import type { Member } from "@/domain/auth";
import { LogoutButton } from "@/components/molecules/logout-button/logout-button";
import styles from "./site-navigation.module.css";

type SiteNavigationProps = {
  member: Member | null;
};

export function SiteNavigation({ member }: SiteNavigationProps) {
  return (
    <nav aria-label="Navigation principale" className={styles.navigation}>
      <Link href="/">Accueil</Link>
      {member ? (
        <>
          <Link href="/topics/new">Créer un sujet</Link>
          {member.role === "super_admin" && (
            <Link href="/account/create">Créer un compte tiers</Link>
          )}
          <Link href="/account">Mon compte ({member.displayName})</Link>
          <LogoutButton />
        </>
      ) : (
        <Link href="/login">Connexion</Link>
      )}
    </nav>
  );
}
