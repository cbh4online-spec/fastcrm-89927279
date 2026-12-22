import { Link } from "@/lib/router-compat";
import { ChevronDown } from "lucide-react";
import type {
  CategoryContent,
  CategoryInline,
} from "@/lib/store/storeCategoryContent";

function Inline({ parts }: { parts: CategoryInline[] }) {
  return (
    <>
      {parts.map((p, i) => {
        if (!p.href) return <span key={i}>{p.text}</span>;
        const className =
          "font-medium text-foreground underline underline-offset-4 hover:no-underline";
        return p.href.startsWith("/") ? (
          <Link key={i} to={p.href} className={className}>
            {p.text}
          </Link>
        ) : (
          <a key={i} href={p.href} className={className}>
            {p.text}
          </a>
        );
      })}
    </>
  );
}

/** Texto e perguntas frequentes no fim da página de uma categoria. */
export function StoreCategoryContent({
  content,
  categoryName,
}: {
  content: CategoryContent;
  categoryName: string;
}) {
  return (
    <section
      aria-label={`Sobre ${categoryName}`}
      className="container mx-auto px-4 py-10"
    >
      <div className="max-w-3xl space-y-8 border-t pt-8 text-base leading-relaxed text-muted-foreground">
        {content.blocks.length > 0 && (
          <div className="space-y-4">
            {content.blocks.map((b, i) =>
              b.type === "heading" ? (
                <h2 key={i} className="text-xl font-semibold text-foreground">
                  <Inline parts={b.parts} />
                </h2>
              ) : (
                <p key={i}>
                  <Inline parts={b.parts} />
                </p>
              ),
            )}
          </div>
        )}
        {content.faq.length > 0 && (
          <div>
            <h2 className="mb-2 text-xl font-semibold text-foreground">
              Perguntas frequentes
            </h2>
            {/* <details> nativo: abre com o teclado e o texto está sempre no HTML. */}
            {content.faq.map((f) => (
              <details key={f.question} className="group border-b">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium text-foreground [&::-webkit-details-marker]:hidden">
                  {f.question}
                  <ChevronDown
                    aria-hidden
                    className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="pb-4">
                  <Inline parts={f.answer} />
                </p>
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
