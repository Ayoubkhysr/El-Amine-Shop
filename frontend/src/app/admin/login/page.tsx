"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, ArrowLeft, Loader2, Lock } from "lucide-react";
import { adminLogin } from "@/lib/services/admin.service";
import { ApiClientError } from "@/lib/api-client";

const loginSchema = z.object({
  email: z.string().trim().email("Veuillez saisir une adresse email valide."),
  password: z.string().min(6, "Veuillez saisir votre mot de passe."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginFormValues) {
    setError(null);
    setSubmitting(true);
    try {
      await adminLogin(values);
      const safeTarget = nextPath.startsWith("/admin") ? nextPath : "/admin";
      router.push(safeTarget);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Connexion impossible. Vérifiez vos identifiants."
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md border border-hairline bg-surface p-8 sm:p-10 shadow-sm">
      <div className="flex flex-col items-center text-center">
        <Image
          src="/images/logo.png"
          alt="El Amine Shop"
          width={80}
          height={74}
          priority
          className="h-16 w-auto object-contain"
        />
        <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Espace administration
        </span>
        <h1 className="mt-2 font-serif text-4xl font-medium text-ink">
          Connexion
        </h1>
        <p className="mt-2 text-xs text-ink-muted">
          Accédez à la gestion de la boutique El Amine Shop.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 border border-danger/35 bg-danger-bg p-3.5 text-xs text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7 space-y-5">
        <div>
          <label
            htmlFor="admin-email"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-ink"
          >
            Adresse email
          </label>
          <input
            id="admin-email"
            type="email"
            autoComplete="email"
            placeholder="admin@elamineshop.tn"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "admin-email-error" : undefined}
            {...register("email")}
            className="h-12 w-full border border-hairline bg-surface px-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-bronze focus:outline-none"
          />
          {errors.email ? (
            <p id="admin-email-error" className="mt-1.5 text-xs text-danger">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-ink"
          >
            Mot de passe
          </label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••••••"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "admin-password-error" : undefined}
            {...register("password")}
            className="h-12 w-full border border-hairline bg-surface px-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-bronze focus:outline-none"
          />
          {errors.password ? (
            <p id="admin-password-error" className="mt-1.5 text-xs text-danger">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-gold-primary flex min-h-12 w-full items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-60 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Connexion en cours...</span>
            </>
          ) : (
            <span>Se connecter</span>
          )}
        </button>
      </form>

      <div className="mt-7 border-t border-hairline pt-5 text-center">
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-bronze hover:underline underline-offset-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retour à la boutique</span>
        </Link>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4 py-12">
      <Suspense fallback={<div className="h-96 w-full max-w-md bg-surface border border-hairline" />}>
        <AdminLoginForm />
      </Suspense>
    </div>
  );
}
