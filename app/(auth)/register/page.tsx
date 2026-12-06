import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/register-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata = {
  title: "Create account · Budget Tracker",
};

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <>
      <header className="auth-head">
        <p className="eyebrow">Join</p>
        <h2>Create your account</h2>
        <p>
          All you need is a name and a password. The first account created
          becomes the administrator.
        </p>
      </header>
      <RegisterForm />
    </>
  );
}
