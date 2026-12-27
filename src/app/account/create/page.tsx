import { forbidden, redirect } from "next/navigation";
import { AdminAccountForm } from "@/components/organisms/admin-account-form/admin-account-form";
import { SiteNavigation } from "@/components/organisms/site-navigation/site-navigation";
import {
  getCurrentMember,
  MemberApiError,
  sessionExpiredPath,
} from "@/features/auth/member-session";
import styles from "../../member-pages.module.css";

export const instant = false;

export default async function CreateAccountPage() {
  let member;
  try {
    member = await getCurrentMember();
  } catch (error) {
    if (error instanceof MemberApiError && error.status === 401) {
      redirect(sessionExpiredPath("/account/create"));
    }
    return (
      <main className={styles.page}>
        <SiteNavigation member={null} />
        <h1>Créer un compte tiers</h1>
        <p role="alert">La session est momentanément indisponible. Veuillez réessayer.</p>
      </main>
    );
  }
  if (!member) redirect("/login?next=%2Faccount%2Fcreate");
  if (member.role !== "super_admin") forbidden();

  return (
    <main className={styles.page}>
      <SiteNavigation member={member} />
      <h1>Créer un compte tiers</h1>
      <AdminAccountForm />
    </main>
  );
}
