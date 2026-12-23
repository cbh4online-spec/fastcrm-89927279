import { Link } from "@/lib/router-compat";
import { Search } from "lucide-react";
import { useStoreProductTags } from "@/hooks/store/useStoreProductTags";

interface StoreProductTagsProps {
  productId?: string | undefined;
  /** Slug da loja, para construir a ligação de pesquisa. */
  storeSlug?: string | undefined;
}

/** Etiquetas do produto na ficha da loja; cada uma abre a pesquisa da loja por essa etiqueta. */
export function StoreProductTags({ productId, storeSlug }: StoreProductTagsProps) {
  const { data: tags = [] } = useStoreProductTags(productId);
  if (!storeSlug || tags.length === 0) return null;

  return (
    <section aria-label="Pesquisas relacionadas" className="space-y-3">
      <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        <Search className="h-4 w-4" aria-hidden />
        Pesquisas relacionadas
      </h2>
      <ul className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <li key={tag}>
            <Link
              to={`/store/${storeSlug}?q=${encodeURIComponent(tag)}`}
              className="inline-flex items-center rounded-full border border-border bg-muted/40 px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tag}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
