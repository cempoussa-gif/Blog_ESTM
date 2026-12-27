import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteNavigation } from "@/components/organisms/site-navigation/site-navigation";
import { getCurrentMember, MemberApiError, sessionExpiredPath } from "@/features/auth/member-session";
import styles from "../member-pages.module.css";

export const instant = false;

export default async function AccountPage() {
  let member;
  try {
    member = await getCurrentMember();
  } catch (error) {
    if (error instanceof MemberApiError && error.status === 401) {
      redirect(sessionExpiredPath("/account"));
    }
    return (
      <main className={styles.page}>
        <SiteNavigation member={null} />
        <h1>Mon compte</h1>
        <p role="alert">Le compte est momentanément indisponible. Veuillez réessayer.</p>
      </main>
    );
  }
  if (!member) redirect("/login?next=%2Faccount");

  return (
    <main className={styles.page}>
      <SiteNavigation member={member} />
      <h1>Mon compte</h1>
      <dl>
        <dt>Nom affiché</dt>
        <dd>{member.displayName}</dd>
        <dt>Adresse e-mail</dt>
        <dd>{member.email}</dd>
        <dt>Type de compte</dt>
        <dd>{member.role}</dd>
      </dl>
      <p><Link href="/topics/new">Créer un sujet</Link></p>
    </main>
  );
}
