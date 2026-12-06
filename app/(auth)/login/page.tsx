import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata = {
  title: "Sign in · Budget Tracker",
};

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <>
      <header className="auth-head">
        <p className="eyebrow">Welcome back</p>
        <h2>Sign in to your budget</h2>
        <p>Use the name and password you set up.</p>
      </header>
      <LoginForm />
    </>
  );
}
