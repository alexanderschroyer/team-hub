import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Log in</h1>
      <LoginForm />
      <ForgotPasswordForm />
    </div>
  );
}
