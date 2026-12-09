"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[El Amine Shop] Unhandled route error:", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-bronze">
        Incident temporaire
      </p>
      <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">
        Une erreur est <em>survenue.</em>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-body">
        Nous n&apos;avons pas pu charger cette page pour le moment. Vous pouvez réessayer
        ou revenir à l&apos;accueil de la boutique.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="btn-gold-primary inline-flex min-h-[46px] items-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.12em]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Réessayer
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[46px] items-center border border-ink/25 bg-surface px-6 text-xs font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:border-ink hover:bg-cream"
        >
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
