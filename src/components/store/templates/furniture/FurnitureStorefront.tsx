/**
 * Templates com secções da loja pública («Casa & Mobiliário», «Tecnologia & Segurança»,
 * «Promoções primeiro», «Essencial»): todos usam estas peças, cada um com as suas secções.
 *
 * Origem: template «Casa & Mobiliário».
 *
 * - Faixa de benefícios (texto escrito pelo workspace; nada por omissão).
 * - Navegação por divisões (categorias de topo) com subcategorias.
 * - Página inicial com secções ordenáveis: destaque, categorias populares,
 *   produtos por divisão e produtos em destaque.
 * Categorias ocultas (ou por baixo de uma oculta) nunca aparecem: a árvore vem de
 * `buildStoreNavTree`, que aplica a regra única de visibilidade.
 */
import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, useSearchParams } from "@/lib/router-compat";
import {
  ChevronDown,
  Clock,
  CreditCard,
  Phone,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  type LucideIcon,
} from "lucide-react";
import {
  useStoreCategoryTreeWithCounts,
  useStoreHomeProducts,
  useStoreProducts,
  type StoreHomeListKind,
  type StoreProduct,
} from "@/hooks/useStoreProducts";
import type { BrandFacet } from "@/lib/store/brandFacets";
import { useStoreCategoryHref as useCategoryHref } from "@/hooks/store/useStoreCategoryHref";
import {
  buildStoreNavTree,
  productCountsWithDescendants,
  resolveFurnitureLayout,
  type NavNode,
  type ResolvedFurnitureLayout,
} from "@/lib/store/templates/storeNavigation";
import {
  LIMITS,
  isSectionVisible,
  isTopSection,
  readableTextColor,
  type BenefitIcon,
  type HomeSectionId,
  type StoreTemplateConfig,
} from "@/lib/store/templates/storeTemplates";
import { HomeSlides } from "./HomeSlides";
import { FurnitureProductCard } from "./FurnitureProductCard";
import type { StoreTierPricing } from "@/hooks/useStoreTierPricing";

const BENEFIT_ICON: Record<BenefitIcon, LucideIcon> = {
  truck: Truck,
  shield: ShieldCheck,
  refresh: RefreshCcw,
  card: CreditCard,
  store: Store,
  phone: Phone,
  clock: Clock,
  sparkles: Sparkles,
};

/** Layout resolvido para o workspace (árvore visível + configuração). */
export function useFurnitureLayout(config: StoreTemplateConfig, workspaceId: string | undefined) {
  const { tree, productRows, isLoading } = useStoreCategoryTreeWithCounts(workspaceId);
  return useMemo(() => {
    if (!workspaceId || !tree || !productRows) return { layout: null as ResolvedFurnitureLayout | null, isLoading };
    const counts = productCountsWithDescendants(tree, productRows, workspaceId);
    const navTree = buildStoreNavTree(tree, workspaceId, counts);
    return { layout: resolveFurnitureLayout(config, navTree), isLoading };
  }, [config, workspaceId, tree, productRows, isLoading]);
}

export function FurnitureBenefitsBar({ config, primaryColor }: { config: StoreTemplateConfig; primaryColor?: string | null | undefined }) {
  if (!isSectionVisible(config, "benefits") || config.benefits.length === 0) return null;
  const bg = primaryColor || "#1f2937";
  const fg = readableTextColor(bg);
  return (
    <aside aria-label="Vantagens da loja" style={{ backgroundColor: bg, color: fg }} className="text-xs sm:text-sm">
      <ul className="container mx-auto flex gap-x-6 gap-y-1 overflow-x-auto px-4 py-2 sm:flex-wrap sm:justify-center [scrollbar-width:none]">
        {config.benefits.map((b, i) => {
          const Icon = BENEFIT_ICON[b.icon];
          return (
            <li key={i} className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{b.text}</span>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

export function FurnitureRoomNav({
  rooms,
  selectedCategoryId,
  label = "Divisões",
}: {
  rooms: NavNode[];
  selectedCategoryId?: string | undefined;
  /** Nome acessível da navegação («Divisões» no mobiliário, «Categorias» nos outros). */
  label?: string | undefined;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const href = useCategoryHref();
  const baseId = useId();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node))
        setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (rooms.length === 0) return null;
  const openRoom = rooms.find((r) => r.id === open);

  return (
    <nav ref={navRef} aria-label={label} className="border-b bg-background">
      {/* Telemóvel: uma linha que desliza. Computador: quebra de linha, para todas ficarem à vista. */}
      <ul className="container mx-auto flex gap-x-1 overflow-x-auto px-4 [scrollbar-width:none] md:flex-wrap md:overflow-x-visible">
        {rooms.map((room) => {
          const active =
            selectedCategoryId === room.id ||
            room.children.some(
              (c) =>
                c.id === selectedCategoryId ||
                c.children.some((leaf) => leaf.id === selectedCategoryId),
            );
          const panelId = `${baseId}-${room.id}`;
          return (
            <li key={room.id} className="shrink-0">
              {room.children.length > 0 ? (
                <button
                  type="button"
                  aria-expanded={open === room.id}
                  aria-controls={panelId}
                  onClick={() =>
                    setOpen((cur) => (cur === room.id ? null : room.id))
                  }
                  className={`flex items-center gap-1 border-b-2 px-3 py-3 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
                    active || open === room.id
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {room.name}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${open === room.id ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <Link
                  to={href(room.id)}
                  aria-current={active ? "page" : undefined}
                  className={`block border-b-2 px-3 py-3 text-sm font-medium focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {room.name}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {openRoom && (
        <div
          id={`${baseId}-${openRoom.id}`}
          className="border-t bg-background shadow-xs"
        >
          <div className="container mx-auto px-4 py-4">
            <Link
              to={href(openRoom.id)}
              onClick={() => setOpen(null)}
              className="mb-3 inline-block text-sm font-semibold underline-offset-4 hover:underline"
            >
              Ver tudo em {openRoom.name}
            </Link>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
              {openRoom.children.map((sub) => (
                <li key={sub.id}>
                  <Link
                    to={href(sub.id)}
                    onClick={() => setOpen(null)}
                    aria-current={
                      selectedCategoryId === sub.id ? "page" : undefined
                    }
                    className="text-sm font-medium hover:underline"
                  >
                    {sub.name}
                  </Link>
                  {sub.children.length > 0 && (
                    <ul className="mt-1.5 space-y-1">
                      {sub.children.map((leaf) => (
                        <li key={leaf.id}>
                          <Link
                            to={href(leaf.id)}
                            onClick={() => setOpen(null)}
                            className="text-sm text-muted-foreground hover:text-foreground hover:underline"
                          >
                            {leaf.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </nav>
  );
}

function FurnitureHero({
  storeName,
  description,
  bannerUrl,
  primaryColor,
}: {
  storeName: string;
  description?: string | null | undefined;
  bannerUrl?: string | null | undefined;
  primaryColor?: string | null | undefined;
}) {
  const bg = primaryColor || "#1f2937";
  const fg = bannerUrl ? "#ffffff" : readableTextColor(bg);
  return (
    <section aria-labelledby="furniture-hero-title" className="container mx-auto px-4 pt-6">
      <div
        className="relative overflow-hidden rounded-2xl"
        style={{ backgroundColor: bg, color: fg }}
      >
        {bannerUrl && (
          <>
            <img src={bannerUrl} alt="" className="absolute inset-0 h-full w-full object-cover" loading="eager" />
            <div className="absolute inset-0 bg-black/45" aria-hidden="true" />
          </>
        )}
        <div className="relative max-w-2xl px-6 py-12 sm:px-10 sm:py-16">
          <h1 id="furniture-hero-title" className="text-2xl font-semibold tracking-tight sm:text-4xl">
            {storeName}
          </h1>
          {description && <p className="mt-3 text-sm opacity-90 sm:text-base">{description}</p>}
          <a
            href="#catalogo"
            className="light mt-6 inline-flex items-center rounded-full bg-white px-5 py-2.5 text-sm font-medium text-gray-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2"
          >
            Ver produtos
          </a>
        </div>
      </div>
    </section>
  );
}

function FurniturePopularCategories({ nodes }: { nodes: NavNode[] }) {
  const href = useCategoryHref();
  if (nodes.length === 0) return null;
  return (
    <section aria-labelledby="furniture-popular-title" className="container mx-auto px-4 pt-10">
      <h2 id="furniture-popular-title" className="mb-4 text-lg font-semibold sm:text-xl">
        Categorias populares
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {nodes.map((n) => (
          <li key={n.id}>
            <Link
              to={href(n.id)}
              className="group flex flex-col items-center gap-2 rounded-xl p-2 text-center focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-muted">
                {n.imageUrl ? (
                  <img src={n.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                ) : (
                  <span className="text-2xl font-semibold text-muted-foreground" aria-hidden="true">
                    {n.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </span>
              <span className="text-sm font-medium leading-tight group-hover:underline">{n.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProductRow({
  id,
  title,
  products,
  isLoading,
  wsSlug,
  tierPricing,
  seeAllHref,
  showPromo,
}: {
  showPromo?: boolean | undefined;
  id: string;
  title: string;
  products: StoreProduct[];
  isLoading?: boolean | undefined;
  wsSlug: string;
  tierPricing?: StoreTierPricing | null | undefined;
  seeAllHref?: string | undefined;
}) {
  if (!isLoading && products.length === 0) return null;
  return (
    <section aria-labelledby={id} className="container mx-auto px-4 pt-10">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id={id} className="text-lg font-semibold sm:text-xl">
          {title}
        </h2>
        {seeAllHref && (
          <Link
            to={seeAllHref}
            className="shrink-0 text-sm font-medium underline-offset-4 hover:underline"
          >
            Ver tudo<span className="sr-only"> em {title}</span>
          </Link>
        )}
      </div>
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[4/5] animate-pulse rounded-xl bg-muted"
            />
          ))}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.slice(0, LIMITS.productsPerSection).map((p) => (
            <li key={p.id}>
              <FurnitureProductCard
                product={p}
                workspaceSlug={wsSlug}
                tierPricing={tierPricing}
                showPromo={showPromo}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CategoryProductsRow({
  workspaceId,
  node,
  title,
  wsSlug,
  tierPricing,
}: {
  workspaceId: string;
  node: NavNode;
  title: string;
  wsSlug: string;
  tierPricing?: StoreTierPricing | null | undefined;
}) {
  const href = useCategoryHref();
  const { data = [], isLoading } = useStoreProducts({ workspaceId, categoryId: node.id, limit: LIMITS.productsPerSection });
  return (
    <ProductRow
      id={`furniture-cat-${node.id}`}
      title={title}
      products={data}
      isLoading={isLoading}
      wsSlug={wsSlug}
      tierPricing={tierPricing}
      seeAllHref={href(node.id)}
    />
  );
}

function HomeListRow({
  workspaceId,
  kind,
  title,
  salesCounts,
  wsSlug,
  tierPricing,
}: {
  workspaceId: string;
  kind: StoreHomeListKind;
  title: string;
  salesCounts?: Map<string, number> | null | undefined;
  wsSlug: string;
  tierPricing?: StoreTierPricing | null | undefined;
}) {
  const { data = [], isLoading } = useStoreHomeProducts(
    workspaceId,
    kind,
    salesCounts,
  );
  return (
    <ProductRow
      id={`home-${kind}`}
      title={title}
      products={data}
      // Consulta desligada (ex.: sem vendas) não conta como a carregar: a secção esconde-se.
      isLoading={isLoading && data.length === 0}
      wsSlug={wsSlug}
      tierPricing={tierPricing}
      showPromo={kind === "on_sale"}
    />
  );
}

/** Quantas marcas aparecem na faixa «Marcas». */
export const HOME_BRANDS_MAX = 12;

export function HomeBrands({
  brands,
  onSelectBrand,
}: {
  brands: BrandFacet[];
  onSelectBrand?: ((brand: string) => void) | undefined;
}) {
  const top = [...brands]
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, "pt"))
    .slice(0, HOME_BRANDS_MAX);
  if (top.length < 2 || !onSelectBrand) return null;
  return (
    <section
      aria-labelledby="home-brands-title"
      className="container mx-auto px-4 pt-10"
    >
      <h2
        id="home-brands-title"
        className="mb-4 text-lg font-semibold sm:text-xl"
      >
        Marcas
      </h2>
      <ul className="flex flex-wrap gap-2">
        {top.map((b) => (
          <li key={b.value}>
            <button
              type="button"
              onClick={() => onSelectBrand(b.value)}
              className="rounded-full border bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              {b.value}
              <span className="ml-1.5 text-xs text-muted-foreground">
                ({b.count})
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export interface FurnitureHomeProps {
  config: StoreTemplateConfig;
  layout: ResolvedFurnitureLayout | null;
  workspaceId: string;
  wsSlug: string;
  storeName: string;
  storeDescription?: string | null | undefined;
  bannerUrl?: string | null | undefined;
  primaryColor?: string | null | undefined;
  featuredProducts: StoreProduct[];
  tierPricing?: StoreTierPricing | null | undefined;
  /** Unidades vendidas por produto (encomendas pagas), para «Mais vendidos». */
  salesCounts?: Map<string, number> | null | undefined;
  /** Marcas do catálogo publicado, para «Marcas». */
  brandFacets?: BrandFacet[] | undefined;
  /** Abre o catálogo filtrado por uma marca. */
  onSelectBrand?: ((brand: string) => void) | undefined;
  /** Bloco a seguir ao destaque principal (no topo, se a loja o escondeu). */
  afterHero?: ReactNode;
}

const HOME_LIST_TITLES: Record<StoreHomeListKind, string> = {
  best_sellers: "Mais vendidos",
  on_sale: "Promoções",
  new_arrivals: "Novidades",
};

/** Secções da página inicial, pela ordem e visibilidade configuradas. */
export function FurnitureHome(props: FurnitureHomeProps) {
  const { config, layout } = props;
  const order = config.sections.filter((s) => s.visible && !isTopSection(s.id)).map((s) => s.id as HomeSectionId);
  return (
    <div className="pb-4">
      {!order.includes("hero") && props.afterHero}
      {order.map((id) => {
        switch (id) {
          case "hero":
            return (
              <Fragment key={id}>
                {config.slides.length > 0 ? (
                  <HomeSlides
                    slides={layout?.slides ?? config.slides}
                    storeName={props.storeName}
                    primaryColor={props.primaryColor}
                  />
                ) : (
                  <FurnitureHero
                    storeName={props.storeName}
                    description={props.storeDescription}
                    bannerUrl={props.bannerUrl}
                    primaryColor={props.primaryColor}
                  />
                )}
                {props.afterHero}
              </Fragment>
            );
          case "popular_categories":
            return layout ? (
              <FurniturePopularCategories key={id} nodes={layout.popular} />
            ) : null;
          case "category_products":
            return layout ? (
              <div key={id}>
                {layout.productSections.map((s) => (
                  <CategoryProductsRow
                    key={s.node.id}
                    workspaceId={props.workspaceId}
                    node={s.node}
                    title={s.title}
                    wsSlug={props.wsSlug}
                    tierPricing={props.tierPricing}
                  />
                ))}
              </div>
            ) : null;
          case "featured_products":
            return (
              <ProductRow
                key={id}
                id="furniture-featured"
                title="Em destaque"
                products={props.featuredProducts}
                wsSlug={props.wsSlug}
                tierPricing={props.tierPricing}
              />
            );
          case "best_sellers":
          case "on_sale":
          case "new_arrivals":
            return (
              <HomeListRow
                key={id}
                workspaceId={props.workspaceId}
                kind={id}
                title={HOME_LIST_TITLES[id]}
                salesCounts={props.salesCounts}
                wsSlug={props.wsSlug}
                tierPricing={props.tierPricing}
              />
            );
          case "brands":
            return (
              <HomeBrands
                key={id}
                brands={props.brandFacets ?? []}
                onSelectBrand={props.onSelectBrand}
              />
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
