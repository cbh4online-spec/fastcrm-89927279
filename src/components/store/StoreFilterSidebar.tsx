import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SlidersHorizontal, X, ChevronDown, ChevronRight, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StoreCategory } from "@/hooks/useStoreProducts";
import { findMenuCategory } from "@/lib/store/categoryTree";
import { withAttributeValues, type AttributeFacet, type AttributeFilters } from "@/lib/store/attributeFacets";
import { AttributeValueOptions } from "@/components/store/storefront/AttributeValueOptions";
import { AttributeRangeOptions } from "@/components/store/storefront/AttributeRangeOptions";

export interface StoreFilters {
  categoryId?: string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  inStock?: boolean | undefined;
  condition?: string | undefined;
  /** Marcas derivadas das especificações do produto. */
  brands?: string[] | undefined;
  /** Apenas produtos com promoção ativa. */
  onlyPromo?: boolean | undefined;
  /** Avaliação mínima (1–5). */
  minRating?: number | undefined;
  /** Características (id → valores escolhidos), da categoria escolhida. */
  attributes?: AttributeFilters | undefined;
  sortBy?: "price_asc" | "price_desc" | "name" | "newest" | "best_sellers" | "rating" | "discount" | undefined;
}

interface StoreFilterSidebarProps {
  categories: StoreCategory[];
  filters: StoreFilters;
  onFiltersChange: (filters: StoreFilters) => void;
  /** `null` enquanto a lista carrega: não se mostra uma contagem que ainda não existe. */
  totalProducts: number | null;
  maxProductPrice?: number | undefined;
  /** Marcas disponíveis (na categoria escolhida, ou em todo o catálogo). */
  brandFacets?: { value: string; count: number }[] | undefined;
  /** Filtros por característica da categoria escolhida. */
  attributeFacets?: AttributeFacet[] | undefined;
  /** Aviso quando a categoria é grande demais para ler as características. */
  attributeHint?: string | null | undefined;
  /** A ler as características da categoria: mostra um esqueleto no lugar dos filtros. */
  attributeFacetsLoading?: boolean | undefined;
}


function FilterSection({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean | undefined }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full py-2 text-sm font-semibold text-foreground hover:text-primary transition-colors"
      >
        {title}
        <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="pb-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const CONDITION_OPTIONS = [
  { value: "new_with_tags", label: "Novo com etiqueta" },
  { value: "new_without_tags", label: "Novo sem etiqueta" },
  { value: "very_good", label: "Muito bom" },
  { value: "good", label: "Bom" },
  { value: "satisfactory", label: "Satisfatório" },
];

const QUICK_PRICE_RANGES = [
  { label: "Até €50", min: undefined, max: 50 },
  { label: "€50 – €150", min: 50, max: 150 },
  { label: "€150 – €500", min: 150, max: 500 },
  { label: "Mais de €500", min: 500, max: undefined },
];

export function countActiveFilters(filters: StoreFilters) {
  return [
    filters.categoryId,
    filters.minPrice,
    filters.maxPrice,
    filters.inStock,
    filters.condition,
    filters.onlyPromo,
    filters.minRating,
    ...(filters.brands || []),
    ...Object.values(filters.attributes || {}).flat(),
  ].filter(Boolean).length;
}

const CATEGORY_ROW =
  "flex w-full items-center justify-between gap-2 text-left text-sm py-1.5 px-2 rounded-md transition-colors";

/**
 * Lista de categorias em árvore. Sem categoria escolhida mostra todas as principais;
 * com uma escolhida mostra só «Todas as categorias» (voltar), a principal escolhida e
 * as suas subcategorias, para os filtros por características ficarem à vista.
 */
function CategoryTreeList({
  categories,
  selectedId,
  onSelect,
}: {
  categories: StoreCategory[];
  selectedId: string | undefined;
  onSelect: (id: string | undefined) => void;
}) {
  const path = findMenuCategory(categories, selectedId)?.path.map((c) => c.id) || [];
  const root = categories.find((c) => c.id === path[0]);
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const isOpen = (id: string) => path.includes(id) || opened.has(id);
  const toggle = (id: string) =>
    setOpened((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const renderLevel = (list: StoreCategory[], depth: number) =>
    list.map((cat) => {
      const hasChildren = !!cat.children?.length;
      const open = hasChildren && isOpen(cat.id);
      const selected = selectedId === cat.id;
      return (
        <div key={cat.id}>
          <div className="flex items-center" style={{ paddingLeft: depth * 12 }}>
            <button
              type="button"
              className={cn(
                CATEGORY_ROW,
                // Categoria escolhida: linhas mais juntas no computador, para os filtros caberem no ecrã.
                root && "lg:py-1",
                selected
                  ? "bg-primary/10 text-primary font-medium"
                  : path.includes(cat.id)
                    ? "text-foreground font-medium hover:bg-muted"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted",
              )}
              aria-current={selected ? "true" : undefined}
              onClick={() => onSelect(cat.id)}
            >
              <span className="min-w-0 truncate">{cat.name}</span>
              {typeof cat.product_count === "number" && (
                <span className="shrink-0 text-[11px] text-muted-foreground/70">{cat.product_count}</span>
              )}
            </button>
            {hasChildren && (
              <button
                type="button"
                aria-label={open ? `Fechar subcategorias de ${cat.name}` : `Ver subcategorias de ${cat.name}`}
                aria-expanded={open}
                className="ml-0.5 shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                onClick={() => toggle(cat.id)}
              >
                <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-90")} />
              </button>
            )}
          </div>
          {open && (
            <div className="mt-0.5 space-y-0.5">
              {renderLevel(cat.children!, depth + 1)}
            </div>
          )}
        </div>
      );
    });

  return (
    <div className="space-y-0.5">
      <button
        type="button"
        className={cn(
          CATEGORY_ROW,
          !selectedId ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-muted",
        )}
        onClick={() => onSelect(undefined)}
      >
        {root ? (
          <span className="flex min-w-0 items-center gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Todas as categorias
          </span>
        ) : (
          "Todas as categorias"
        )}
      </button>
      {renderLevel(root ? [root] : categories, 0)}
    </div>
  );
}

/** Valores à vista por característica; com mais do que isto aparece «Ver mais». */
const ATTRIBUTE_VISIBLE_VALUES = 6;
/** Características abertas à partida (as restantes abrem com um clique ou quando têm escolhas). */
const ATTRIBUTE_OPEN_SECTIONS = 3;

function AttributeFacetSection({
  facet,
  selected,
  onChange,
  defaultOpen,
}: {
  facet: AttributeFacet;
  selected: string[];
  onChange: (values: string[]) => void;
  defaultOpen: boolean;
}) {
  const [showAll, setShowAll] = useState(false);
  if (facet.kind === "range") {
    return (
      <FilterSection
        title={facet.label}
        defaultOpen={defaultOpen || selected.length > 0}
      >
        <AttributeRangeOptions
          facet={facet}
          selected={selected}
          onChange={onChange}
        />
      </FilterSection>
    );
  }
  const hidden = facet.values.length - ATTRIBUTE_VISIBLE_VALUES;
  // Os escolhidos ficam sempre visíveis, mesmo quando a lista está encolhida.
  const values = showAll || hidden <= 0
    ? facet.values
    : facet.values.filter((v, i) => i < ATTRIBUTE_VISIBLE_VALUES || selected.includes(v.key));
  return (
    <FilterSection title={facet.label} defaultOpen={defaultOpen || selected.length > 0}>
      <AttributeValueOptions
        values={values}
        selected={selected}
        onChange={onChange}
        className="max-h-72 overflow-y-auto pr-1"
      />
      {hidden > 0 && (
        <button
          type="button"
          className="mt-1 text-xs font-medium text-primary hover:underline"
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll ? "Ver menos" : `Ver mais (${hidden})`}
        </button>
      )}
    </FilterSection>
  );
}

export function FilterContent({
  categories,
  filters,
  onFiltersChange,
  maxProductPrice = 500,
  brandFacets = [],
  attributeFacets = [],
  attributeHint,
  attributeFacetsLoading = false,
}: Omit<StoreFilterSidebarProps, "totalProducts">) {
  const priceRange = [filters.minPrice ?? 0, filters.maxPrice ?? maxProductPrice];
  const activeCount = countActiveFilters(filters);


  return (
    <div className="space-y-1">
      {activeCount > 0 && (
        <div className="flex items-center justify-between pb-2">
          <span className="text-xs text-muted-foreground">{activeCount} filtro{activeCount !== 1 ? "s" : ""} ativo{activeCount !== 1 ? "s" : ""}</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-muted-foreground hover:text-destructive"
            onClick={() => onFiltersChange({})}
          >
            <X className="h-3 w-3 mr-1" />
            Limpar
          </Button>
        </div>
      )}

      <FilterSection title="Categorias">
        <CategoryTreeList
          categories={categories}
          selectedId={filters.categoryId}
          onSelect={(id) => onFiltersChange({ ...filters, categoryId: id })}
        />
      </FilterSection>

      {attributeFacets.map((facet, index) => (
        <div key={`${filters.categoryId}:${facet.id}`}>
          <Separator />
          <AttributeFacetSection
            facet={facet}
            selected={filters.attributes?.[facet.id] || []}
            defaultOpen={index < ATTRIBUTE_OPEN_SECTIONS}
            onChange={(values) =>
              onFiltersChange({ ...filters, attributes: withAttributeValues(filters.attributes, facet.id, values) })
            }
          />
        </div>
      ))}

      {attributeFacetsLoading && attributeFacets.length === 0 && (
        <div role="status" aria-label="A carregar filtros">
          {[0, 1].map((i) => (
            <div key={i}>
              <Separator />
              <div className="space-y-2.5 py-3" aria-hidden="true">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3.5 w-32" />
              </div>
            </div>
          ))}
        </div>
      )}

      {attributeHint && (
        <>
          <Separator />
          <p className="py-3 text-xs text-muted-foreground">{attributeHint}</p>
        </>
      )}

      <Separator />

      <FilterSection title="Preço">
        <div className="px-1 pt-2 space-y-4">
          <Slider
            value={priceRange}
            onValueChange={([min, max]) => onFiltersChange({ ...filters, minPrice: min || undefined, maxPrice: max! >= maxProductPrice ? undefined : max })}
            max={maxProductPrice}
            min={0}
            step={1}
            className="w-full"
          />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>€{priceRange[0]}</span>
            <span>€{priceRange[1]! >= maxProductPrice ? `${maxProductPrice}+` : priceRange[1]}</span>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {QUICK_PRICE_RANGES.map((r) => {
              const active = filters.minPrice === r.min && filters.maxPrice === r.max;
              return (
                <button
                  key={r.label}
                  type="button"
                  onClick={() =>
                    onFiltersChange(
                      active
                        ? { ...filters, minPrice: undefined, maxPrice: undefined }
                        : { ...filters, minPrice: r.min, maxPrice: r.max },
                    )
                  }
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    active
                      ? "border-primary text-primary bg-primary/5"
                      : "text-muted-foreground hover:text-foreground hover:border-foreground/30",
                  )}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>
      </FilterSection>

      <Separator />

      <FilterSection title="Disponibilidade">
        <label className="flex items-center gap-2 cursor-pointer py-1">
          <Checkbox
            checked={!!filters.inStock}
            onCheckedChange={(checked) => onFiltersChange({ ...filters, inStock: checked === true ? true : undefined })}
          />
          <span className="text-sm text-muted-foreground">Apenas em stock</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer py-1">
          <Checkbox
            checked={!!filters.onlyPromo}
            onCheckedChange={(checked) => onFiltersChange({ ...filters, onlyPromo: checked === true ? true : undefined })}
          />
          <span className="text-sm text-muted-foreground">Apenas em promoção</span>
        </label>
      </FilterSection>

      <Separator />

      <FilterSection title="Avaliação" defaultOpen={false}>
        <div className="flex flex-wrap gap-1.5">
          {[4, 3, 2].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onFiltersChange({ ...filters, minRating: filters.minRating === r ? undefined : r })}
              className={cn(
                "rounded-full border px-3 py-1 text-xs transition-colors",
                filters.minRating === r
                  ? "border-primary text-primary bg-primary/5"
                  : "text-muted-foreground hover:text-foreground hover:border-foreground/30",
              )}
            >
              {r}★ ou mais
            </button>
          ))}
        </div>
      </FilterSection>

      {brandFacets.length > 0 && (
        <>
          <Separator />
          <FilterSection title="Marca">
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {brandFacets.map((b) => {
                const checked = (filters.brands || []).includes(b.value);
                const disabled = b.count === 0 && !checked;
                return (
                  <label
                    key={b.value}
                    className={cn(
                      "flex items-center justify-between gap-2 py-0.5",
                      disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Checkbox
                        checked={checked}
                        disabled={disabled}
                        onCheckedChange={(v) => {
                          const current = filters.brands || [];
                          const next = v === true ? [...current, b.value] : current.filter((x) => x !== b.value);
                          onFiltersChange({ ...filters, brands: next.length ? next : undefined });
                        }}
                      />
                      <span className="text-sm text-muted-foreground">{b.value}</span>
                    </span>
                    <span className="text-[11px] text-muted-foreground/70">{b.count}</span>
                  </label>
                );
              })}
            </div>
          </FilterSection>
        </>
      )}


      <Separator />

      <FilterSection title="Condição" defaultOpen={false}>
        <div className="space-y-2">
          <button
            className={cn(
              "block w-full text-left text-sm py-1.5 px-2 rounded-md transition-colors",
              !filters.condition ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
            onClick={() => onFiltersChange({ ...filters, condition: undefined })}
          >
            Todas
          </button>
          {CONDITION_OPTIONS.map((c) => (
            <button
              key={c.value}
              className={cn(
                "block w-full text-left text-sm py-1.5 px-2 rounded-md transition-colors",
                filters.condition === c.value ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
              onClick={() => onFiltersChange({ ...filters, condition: c.value })}
            >
              {c.label}
            </button>
          ))}
        </div>
      </FilterSection>

    </div>
  );
}

export function StoreFilterSidebar(props: StoreFilterSidebarProps) {


  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-36 max-h-[calc(100vh-10rem)] space-y-4 overflow-y-auto pr-1">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              Filtros
            </h3>
            <span className="text-xs text-muted-foreground">
              {props.totalProducts === null
                ? "A carregar…"
                : `${props.totalProducts} produto${props.totalProducts !== 1 ? "s" : ""}`}
            </span>
          </div>
          <FilterContent {...props} />
        </div>
      </aside>

      {/* Mobile filter sheet - rendered inline in StoreCatalogSection */}
    </>
  );
}
