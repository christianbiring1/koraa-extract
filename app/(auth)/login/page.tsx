import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/lib/preferences";

export async function generateMetadata() {
  const { m } = await getI18n();
  return { title: `${m.auth.loginTitle} · ${m.meta.title}` };
}

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const { m } = await getI18n();

  return (
    <>
      <header className="auth-head">
        <p className="eyebrow">{m.auth.loginEyebrow}</p>
        <h2>{m.auth.loginTitle}</h2>
        <p>{m.auth.loginSubtitle}</p>
      </header>
      <LoginForm />
    </>
  );
}
