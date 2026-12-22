import { Link } from "@/lib/router-compat";
import { Helmet } from "react-helmet-async";
import { ChevronRight } from "lucide-react";
import { useStoreCategoryHref } from "@/hooks/store/useStoreCategoryHref";
import { visibleStoreUrl } from "@/lib/store/storeShortPath";
import { getPublicBaseUrl } from "@/utils/getPublicDomain";

interface StoreCatalogBreadcrumbsProps {
  wsSlug: string;
  storeName?: string | undefined;
  categoryName?: string | null | undefined;
  /** Caminho desde a categoria principal (ex.: Videovigilância › Câmaras dome). */
  categoryPath?: { id: string; name: string }[] | undefined;
  search?: string | undefined;
}

export function StoreCatalogBreadcrumbs({
  wsSlug,
  storeName = "Loja",
  categoryName,
  categoryPath,
  search,
}: StoreCatalogBreadcrumbsProps) {
  const base = visibleStoreUrl(`${getPublicBaseUrl()}/store/${wsSlug}`);
  const current = search ? `Pesquisa: ${search}` : categoryName || null;
  // Categorias acima da atual (só sem pesquisa), com link para cada uma.
  const ancestors =
    !search && categoryPath && categoryPath.length > 1
      ? categoryPath.slice(0, -1)
      : [];
  const categoryHref = useStoreCategoryHref();
  const currentId =
    !search && categoryPath?.length
      ? categoryPath[categoryPath.length - 1]!.id
      : null;
  // Nos dados estruturados vai só o endereço da categoria, sem a pesquisa nem outros parâmetros.
  const categoryUrl = (id: string) => {
    const href = categoryHref(id);
    return visibleStoreUrl(
      `${getPublicBaseUrl()}${href.includes("/categoria/") ? href.split("?")[0] : `/store/${wsSlug}?category=${encodeURIComponent(id)}`}`,
    );
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: storeName, item: base },
      ...ancestors.map((c, i) => ({
        "@type": "ListItem",
        position: i + 2,
        name: c.name,
        item: categoryUrl(c.id),
      })),
      ...(current
        ? [
            {
              "@type": "ListItem",
              position: ancestors.length + 2,
              name: current,
              item: currentId ? categoryUrl(currentId) : base,
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>
      <nav
        aria-label="Navegação estrutural"
        className="flex items-center gap-1 text-xs text-muted-foreground mb-3"
      >
        <Link
          to={`/store/${wsSlug}`}
          className="hover:text-foreground transition-colors"
        >
          {storeName}
        </Link>
        <ChevronRight className="h-3 w-3" />
        {ancestors.map((c) => (
          <span key={c.id} className="flex items-center gap-1">
            <Link
              to={categoryHref(c.id)}
              className="hover:text-foreground transition-colors"
            >
              {c.name}
            </Link>
            <ChevronRight className="h-3 w-3" />
          </span>
        ))}
        <span className="text-foreground font-medium">
          {current || "Catálogo"}
        </span>
      </nav>
    </>
  );
}
