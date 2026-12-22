import { useEffect, useRef } from "react";
import { Link } from "@/lib/router-compat";
import { useStoreCategoryHref } from "@/hooks/store/useStoreCategoryHref";
import { cn } from "@/lib/utils";
import type { MenuCategory } from "@/lib/store/categoryTree";

interface StoreSubcategoryChipsProps {
  /** Categoria escolhida. */
  category: MenuCategory;
  /** Categoria acima (quando a escolhida é uma subcategoria). */
  parent?: MenuCategory | undefined;
  onSelect: (categoryId: string) => void;
}

/**
 * Subcategorias da categoria escolhida, por cima dos produtos (visível também no
 * telemóvel, onde a barra lateral de filtros está escondida). Numa subcategoria
 * sem filhas mostra as irmãs, para mudar sem voltar atrás.
 */
export function StoreSubcategoryChips({
  category,
  parent,
  onSelect,
}: StoreSubcategoryChipsProps) {
  const own = category.children || [];
  const group = own.length ? category : parent;
  const items = own.length ? own : parent?.children || [];
  const categoryHref = useStoreCategoryHref();
  const rowRef = useRef<HTMLDivElement>(null);

  // No telemóvel a linha desliza na horizontal: centra a subcategoria escolhida
  // (só mexe no scroll da própria linha, nunca no da página).
  useEffect(() => {
    const row = rowRef.current;
    const active = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!row || !active || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft =
      active.offsetLeft -
      row.offsetLeft -
      (row.clientWidth - active.offsetWidth) / 2;
  }, [category.id]);

  if (!group || items.length < 2) return null;

  return (
    <nav
      aria-label={`Subcategorias de ${group.name}`}
      className="mb-4 -mx-4 px-4 sm:mx-0 sm:px-0"
    >
      <div
        ref={rowRef}
        className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
      >
        <Chip
          active={category.id === group.id}
          href={categoryHref(group.id)}
          onClick={() => onSelect(group.id)}
        >
          Tudo em {group.name}
          {typeof group.product_count === "number" && (
            <Count n={group.product_count} />
          )}
        </Chip>
        {items.map((sub) => (
          <Chip
            key={sub.id}
            active={sub.id === category.id}
            href={categoryHref(sub.id)}
            onClick={() => onSelect(sub.id)}
          >
            {sub.name}
            {typeof sub.product_count === "number" && (
              <Count n={sub.product_count} />
            )}
          </Chip>
        ))}
      </div>
    </nav>
  );
}

function Chip({
  active,
  href,
  onClick,
  children,
}: {
  active: boolean;
  href: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={href}
      // Clique normal: muda de categoria sem perder os filtros. Abrir noutro separador usa o endereço.
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
          return;
        e.preventDefault();
        onClick();
      }}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs transition-colors",
        active
          ? "border-primary bg-primary/10 font-medium text-primary"
          : "text-muted-foreground hover:border-foreground/30 hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

function Count({ n }: { n: number }) {
  return <span className="text-[10px] opacity-70">{n}</span>;
}
