import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/organisms/login-form/login-form";
import { SiteNavigation } from "@/components/organisms/site-navigation/site-navigation";
import {
  getCurrentMember,
  MemberApiError,
  safeReturnPath,
  sessionExpiredPath,
} from "@/features/auth/member-session";
import styles from "../member-pages.module.css";

type LoginPageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export const instant = false;

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = Array.isArray(params.next) ? params.next[0] : params.next;
  const returnTo = safeReturnPath(nextPath);
  let member;
  try {
    member = await getCurrentMember();
  } catch (error) {
    if (error instanceof MemberApiError && error.status === 401) {
      redirect(sessionExpiredPath(returnTo));
    }
    member = null;
  }

  return (
    <main className={styles.page}>
      <SiteNavigation member={member} />
      <h1>Connexion</h1>
      <p>Connectez-vous avec le compte membre existant de l’ESTM.</p>
      <LoginForm returnTo={returnTo} />
      <p><Link href="/">Retour aux sujets</Link></p>
    </main>
  );
}
