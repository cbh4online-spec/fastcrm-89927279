import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ChevronDown, PackageCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { humanizeSpecKey } from "@/utils/specLabels";
import { StoreProductDescription } from "@/components/store/StoreProductDescription";
import {
  StoreProductAIContext,
  StoreProductAIFaq,
} from "@/components/store/sections/StoreProductAIContent";
import {
  StoreProductDocumentsList,
  type StoreProductDocument,
} from "@/components/store/sections/StoreProductDocuments";
import type { ResolvedStoreProductContent } from "@/lib/store/productContent";
import {
  productTabHash,
  productTabLabel,
  readProductTabHash,
  resolveActiveProductTab,
  visibleProductTabs,
  type ProductTabId,
} from "@/lib/store/productTabs";

interface StoreProductTabsProps {
  content: ResolvedStoreProductContent;
  specs: Record<string, string>;
  additionalSpecs: Record<string, string>;
  packageContents: string[];
  documents: StoreProductDocument[];
}

function SpecsTable({
  specs,
  caption,
}: {
  specs: Record<string, string>;
  caption: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border">
      <table className="w-full table-fixed text-sm">
        <caption className="sr-only">{caption}</caption>
        <tbody>
          {Object.entries(specs).map(([key, value], i) => (
            <tr
              key={key}
              className={cn(i % 2 === 0 ? "bg-muted/40" : "bg-card")}
            >
              <th
                scope="row"
                className="w-[40%] px-4 py-2.5 text-left align-top font-medium text-muted-foreground break-words"
              >
                {humanizeSpecKey(key)}
              </th>
              <td className="px-4 py-2.5 align-top text-foreground break-words">
                {value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Informação da ficha em separadores (modo «Técnico (separadores)»).
 *  - Um separador sem dados não aparece; com um só, não há barra.
 *  - O separador ativo fica no endereço (#tab=…) e abre a partir dele.
 *  - Abaixo de 768 px é um acordeão (o primeiro aberto).
 *  - Todos os painéis estão sempre na página (os inativos só escondidos por CSS),
 *    para o texto ser lido por motores de busca e pelo feed.
 */
export function StoreProductTabs({
  content,
  specs,
  additionalSpecs,
  packageContents,
  documents,
}: StoreProductTabsProps) {
  const hasMainSpecs = Object.keys(specs).length > 0;
  const hasAdditionalSpecs = Object.keys(additionalSpecs).length > 0;
  const tabs = visibleProductTabs({
    hasDescription:
      !!content.longDescription ||
      content.hasAIContext ||
      content.faq.length > 0,
    hasSpecs: hasMainSpecs || hasAdditionalSpecs,
    hasPackageContents: packageContents.length > 0,
    hasDocuments: documents.length > 0,
  });

  const [requested, setRequested] = useState<ProductTabId | null>(() =>
    typeof window === "undefined"
      ? null
      : readProductTabHash(window.location.hash),
  );
  // Acordeão (telemóvel): null = ainda ninguém mexeu → fica aberto o separador ativo.
  const [mobileOpen, setMobileOpen] = useState<Set<ProductTabId> | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const cameFromHash = useRef(requested !== null);

  useEffect(() => {
    const onHashChange = () => {
      const next = readProductTabHash(window.location.hash);
      if (!next) return;
      setRequested(next);
      setMobileOpen((prev) => new Set([...(prev ?? []), next]));
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const active = resolveActiveProductTab(requested, tabs);
  const requestedAvailable = !!requested && tabs.includes(requested);

  // Link direto para um separador: quando ele existir (ex.: documentos já carregados), mostra-o.
  useEffect(() => {
    if (!cameFromHash.current || !requestedAvailable) return;
    cameFromHash.current = false;
    rootRef.current?.scrollIntoView({ block: "start" });
  }, [requestedAvailable]);

  if (!active) return null;
  const multiple = tabs.length > 1;
  const isOpenOnMobile = (id: ProductTabId) =>
    mobileOpen ? mobileOpen.has(id) : id === active;

  const writeHash = (id: ProductTabId) => {
    const { pathname, search } = window.location;
    window.history.replaceState(
      window.history.state,
      "",
      `${pathname}${search}${productTabHash(id)}`,
    );
  };

  const selectTab = (id: ProductTabId) => {
    setRequested(id);
    setMobileOpen((prev) => new Set([...(prev ?? [active]), id]));
    writeHash(id);
  };

  const toggleMobile = (id: ProductTabId) => {
    const next = new Set(mobileOpen ?? [active]);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
      setRequested(id);
      writeHash(id);
    }
    setMobileOpen(next);
  };

  const onTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const delta =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = tabs[(index + delta + tabs.length) % tabs.length]!;
    selectTab(next);
    document.getElementById(`store-tab-${next}`)?.focus();
  };

  const panels: Record<ProductTabId, ReactNode> = {
    descricao: (
      <div className="space-y-6">
        {content.longDescription && (
          <StoreProductDescription
            description={content.longDescription}
            collapsible={false}
          />
        )}
        <StoreProductAIContext content={content} />
        <StoreProductAIFaq content={content} />
      </div>
    ),
    especificacoes: (
      <div className="space-y-6">
        {hasMainSpecs && <SpecsTable specs={specs} caption="Especificações" />}
        {hasAdditionalSpecs && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Especificações adicionais</h3>
            <SpecsTable
              specs={additionalSpecs}
              caption="Especificações adicionais"
            />
          </div>
        )}
      </div>
    ),
    conteudo: (
      <ul className="space-y-2">
        {packageContents.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-sm">
            <PackageCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="min-w-0 break-words text-muted-foreground">
              {item}
            </span>
          </li>
        ))}
      </ul>
    ),
    documentos: <StoreProductDocumentsList documents={documents} />,
  };

  return (
    <section
      ref={rootRef}
      aria-label="Informação do produto"
      data-testid="store-product-tabs"
      className="min-w-0 scroll-mt-24"
    >
      {multiple && (
        <div
          role="tablist"
          aria-label="Informação do produto"
          className="hidden gap-1 border-b md:flex"
        >
          {tabs.map((id, index) => {
            const selected = id === active;
            return (
              <button
                key={id}
                id={`store-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`store-tabpanel-${id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(id)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className={cn(
                  "-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {productTabLabel(id)}
              </button>
            );
          })}
        </div>
      )}

      <div
        className={cn(
          multiple &&
            "divide-y rounded-xl border md:divide-y-0 md:rounded-none md:border-0",
        )}
      >
        {tabs.map((id) => {
          const openOnMobile = isOpenOnMobile(id);
          return (
            <div key={id} className="min-w-0">
              {multiple ? (
                <h2 className="md:hidden">
                  <button
                    type="button"
                    aria-expanded={openOnMobile}
                    aria-controls={`store-tabpanel-${id}`}
                    onClick={() => toggleMobile(id)}
                    data-testid={`store-accordion-${id}`}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-base font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="min-w-0">{productTabLabel(id)}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                        openOnMobile && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </h2>
              ) : (
                <h2 className="mb-4 text-lg font-semibold">
                  {productTabLabel(id)}
                </h2>
              )}
              <div
                id={`store-tabpanel-${id}`}
                role={multiple ? "tabpanel" : undefined}
                aria-labelledby={multiple ? `store-tab-${id}` : undefined}
                data-tab={id}
                data-active={id === active}
                className={cn(
                  multiple && "px-4 pb-5 md:px-0 md:pb-0 md:pt-6",
                  multiple && (openOnMobile ? "block" : "hidden"),
                  multiple && (id === active ? "md:block" : "md:hidden"),
                )}
              >
                {panels[id]}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
