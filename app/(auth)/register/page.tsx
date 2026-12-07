import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/register-form";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/lib/preferences";

export async function generateMetadata() {
  const { m } = await getI18n();
  return { title: `${m.auth.registerTitle} · ${m.meta.title}` };
}

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const { m } = await getI18n();

  return (
    <>
      <header className="auth-head">
        <p className="eyebrow">{m.auth.registerEyebrow}</p>
        <h2>{m.auth.registerTitle}</h2>
        <p>{m.auth.registerSubtitle}</p>
      </header>
      <RegisterForm />
    </>
  );
}
