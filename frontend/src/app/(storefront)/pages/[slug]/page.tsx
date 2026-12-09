import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStaticPage } from "@/lib/services/storefront.service";
import { InnerHero } from "@/components/layout/InnerHero";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

interface StaticCmsPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: StaticCmsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getStaticPage(slug).catch(() => null);
  if (!page) return { title: "Page introuvable" };
  return {
    title: page.title,
    description: page.seoDescription ?? undefined,
  };
}

function renderSimpleMarkdown(content: string) {
  const blocks = content.split(/\n\n+/);
  return blocks.map((block, idx) => {
    const trimmed = block.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith("## ")) {
      return (
        <h2
          key={idx}
          className="mt-10 first:mt-0 font-serif text-3xl font-medium text-ink"
        >
          {trimmed.replace(/^##\s+/, "")}
        </h2>
      );
    }

    const lines = trimmed.split("\n");
    const isList = lines.every((l) => l.trim().startsWith("- "));
    if (isList) {
      return (
        <ul
          key={idx}
          className="mt-4 list-disc space-y-2 ps-5 text-sm leading-[1.8] text-ink-body sm:text-[15px]"
        >
          {lines.map((line, lIdx) => (
            <li key={lIdx}>{line.trim().replace(/^-\s+/, "")}</li>
          ))}
        </ul>
      );
    }

    return (
      <p key={idx} className="mt-4 text-sm leading-[1.85] text-ink-body sm:text-[15px]">
        {lines.map((line, lIdx) => {
          const parts = line.split(/(\*\*[^*]+\*\*)/g);
          return (
            <span key={lIdx}>
              {parts.map((part, pIdx) =>
                part.startsWith("**") && part.endsWith("**") ? (
                  <strong key={pIdx} className="font-semibold text-ink">
                    {part.slice(2, -2)}
                  </strong>
                ) : (
                  part
                )
              )}
              {lIdx < lines.length - 1 ? <br /> : null}
            </span>
          );
        })}
      </p>
    );
  });
}

export default async function StaticCmsPage({ params }: StaticCmsPageProps) {
  const { slug } = await params;
  const page = await getStaticPage(slug).catch(() => null);

  if (!page) {
    notFound();
  }

  return (
    <div>
      <InnerHero
        breadcrumbs={[{ label: page.title }]}
        eyebrow="Informations"
        title={page.title}
        description={
          page.seoDescription ??
          `Dernière mise à jour le ${formatDate(page.updatedAt)}.`
        }
      />

      <article className="boutique-container py-16 sm:py-20">
        <div className="max-w-3xl">{renderSimpleMarkdown(page.content)}</div>
      </article>
    </div>
  );
}
