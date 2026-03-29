import Link from "next/link";
import { UpdatePasswordForm } from "@/components/UpdatePasswordForm";

export default function UpdatePasswordPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Set a new password</h1>
      <p className="max-w-md text-sm text-zinc-300">
        Use this form after you open the link from your reset email. If you are not signed in from that link,{" "}
        <Link href="/login" className="text-carolina underline">
          request a new reset
        </Link>
        .
      </p>
      <UpdatePasswordForm />
    </div>
  );
}
