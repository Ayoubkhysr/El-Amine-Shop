import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="font-serif text-6xl font-semibold text-gold-deep">404</p>
      <h1 className="mt-3 font-serif text-3xl font-semibold text-ink">
        Page introuvable
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        La page demandée n&apos;existe pas ou a été déplacée.
      </p>
      <Button asChild variant="primary" className="mt-6">
        <Link href="/">Retour à l&apos;accueil</Link>
      </Button>
    </div>
  );
}
