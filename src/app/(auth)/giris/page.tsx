import Link from "next/link";
import { AuthCard } from "@/components/ui/AuthCard";
import { LoginForm } from "@/components/forms/LoginForm";
import { authErrorMessage } from "@/lib/auth-error";

export const metadata = { title: "Giriş Yap" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; code?: string }>;
}) {
  const { error, code } = await searchParams;
  const message = authErrorMessage(error);

  return (
    <AuthCard title="Giriş Yap" subtitle="Hesabınızla devam edin; kayıtlı değilseniz hemen üye olabilirsiniz.">
      {message ? (
        <p
          role="alert"
          className="mb-5 border-l-2 border-brand bg-surface px-4 py-3 text-sm font-medium text-ink"
        >
          {message}
          {code && code !== error ? (
            <span className="mt-1 block text-xs font-normal text-ink-soft">Kod: {code}</span>
          ) : null}
        </p>
      ) : null}
      <LoginForm />
      <p className="mt-8 border-t border-border pt-5 text-sm text-ink-soft">
        Hesabınız yok mu?{" "}
        <Link href="/kayit" className="font-extrabold text-brand hover:underline">
          Kayıt olun
        </Link>
      </p>
    </AuthCard>
  );
}
