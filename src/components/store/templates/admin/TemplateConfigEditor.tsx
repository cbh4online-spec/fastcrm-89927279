import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, EyeOff } from "lucide-react";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  BENEFIT_ICONS,
  LIMITS,
  sectionLabel,
  getTemplate,
  isSectionVisible,
  isTopSection,
  moveSection,
  setSectionVisible,
  type BenefitIcon,
  type StoreTemplateConfig,
} from "@/lib/store/templates/storeTemplates";
import { SlidesEditor } from "./SlidesEditor";
import type { NavNode } from "@/lib/store/templates/storeNavigation";

const ICON_LABEL: Record<BenefitIcon, string> = {
  truck: "Entrega",
  shield: "Garantia",
  refresh: "Devoluções",
  card: "Pagamento",
  store: "Loja",
  phone: "Contacto",
  clock: "Prazo",
  sparkles: "Destaque",
};

export interface CategoryOption {
  id: string;
  path: string;
  isRoot: boolean;
}

/** Caminhos «Divisão › Subcategoria» da árvore visível. */
export function categoryOptions(tree: NavNode[]): CategoryOption[] {
  const out: CategoryOption[] = [];
  const walk = (list: NavNode[], prefix: string, root: boolean) => {
    for (const n of list) {
      const path = prefix ? `${prefix} › ${n.name}` : n.name;
      out.push({ id: n.id, path, isRoot: root });
      walk(n.children, path, false);
    }
  };
  walk(tree, "", true);
  return out;
}

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function CategoryChecklist({
  idPrefix,
  options,
  selected,
  max,
  hidden,
  onChange,
}: {
  idPrefix: string;
  options: CategoryOption[];
  selected: string[];
  max: number;
  hidden: Set<string>;
  onChange: (ids: string[]) => void;
}) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => (q ? options.filter((o) => norm(o.path).includes(norm(q))) : options), [options, q]);
  const full = selected.length >= max;
  const hiddenSelected = selected.filter((id) => hidden.has(id));
  return (
    <div className="space-y-2">
      {options.length > 8 && (
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Pesquisar categoria"
          aria-label="Pesquisar categoria"
          className="h-8"
        />
      )}
      {hiddenSelected.length > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          {hiddenSelected.length} escolhida(s) estão ocultas ou inativas e não aparecem na loja.
          <button type="button" className="underline" onClick={() => onChange(selected.filter((id) => !hidden.has(id)))}>
            Remover
          </button>
        </p>
      )}
      <ul className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-2">
        {filtered.length === 0 && <li className="text-xs text-muted-foreground">Sem categorias visíveis na loja.</li>}
        {filtered.map((o) => {
          const checked = selected.includes(o.id);
          const id = `${idPrefix}-${o.id}`;
          return (
            <li key={o.id} className="flex items-center gap-2">
              <Checkbox
                id={id}
                checked={checked}
                disabled={!checked && full}
                onCheckedChange={(v) => onChange(v ? [...selected, o.id] : selected.filter((x) => x !== o.id))}
              />
              <Label htmlFor={id} className="cursor-pointer text-sm font-normal">
                {o.path}
              </Label>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        {selected.length}/{max} escolhidas.
      </p>
    </div>
  );
}

export function TemplateConfigEditor({
  config,
  onChange,
  tree,
  hidden,
  onUploadSlideImage,
}: {
  config: StoreTemplateConfig;
  onChange: Dispatch<SetStateAction<StoreTemplateConfig>>;
  /** Árvore visível na loja (sem filtro de produtos). */
  tree: NavNode[];
  /** Ids escolhidos que hoje não aparecem na loja. */
  hidden: Set<string>;
  /** Guarda a imagem de um slide e devolve o endereço público. */
  onUploadSlideImage: (file: File) => Promise<string>;
}) {
  const template = getTemplate(config.template);
  const options = useMemo(() => categoryOptions(tree), [tree]);
  const rootOptions = useMemo(() => options.filter((o) => o.isRoot), [options]);
  const pathById = useMemo(() => new Map(options.map((o) => [o.id, o.path])), [options]);
  const rooms = template.wording === "rooms";

  if (template.sections.length === 0) {
    return (
      <IXCard title="Secções" description={`O template «${template.name}» mantém o aspeto atual da loja.`}>
        <p className="text-sm text-muted-foreground">
          Este template não tem secções configuráveis aqui. As opções atuais continuam em Definições da Loja (por exemplo,
          «Mostrar Categorias»).
        </p>
      </IXCard>
    );
  }

  const home = config.sections.filter((s) => !isTopSection(s.id));
  const top = config.sections.filter((s) => isTopSection(s.id));

  return (
    <div className="space-y-4">
      <IXCard
        title="Secções da página inicial"
        description="Escolha a ordem e o que aparece. O catálogo com filtros fica sempre no fim."
      >
        <div className="space-y-4">
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Topo da loja
            </h3>
            <ul className="space-y-2">
              {top.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-md border px-3 py-2"
                >
                  <div className="min-w-0">
                    <Label
                      htmlFor={`sec-${s.id}`}
                      className="text-sm font-medium"
                    >
                      {sectionLabel(config.template, s.id).label}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {sectionLabel(config.template, s.id).hint}
                    </p>
                  </div>
                  <Switch
                    id={`sec-${s.id}`}
                    checked={s.visible}
                    onCheckedChange={(v) =>
                      onChange(setSectionVisible(config, s.id, v))
                    }
                  />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Página inicial
            </h3>
            <ol
              className="space-y-2"
              aria-label="Ordem das secções da página inicial"
            >
              {home.map((s, i) => (
                <li
                  key={s.id}
                  className="flex items-center gap-2 rounded-md border px-3 py-2"
                >
                  <span
                    className="w-5 text-xs text-muted-foreground"
                    aria-hidden="true"
                  >
                    {i + 1}.
                  </span>
                  <div className="min-w-0 flex-1">
                    <Label
                      htmlFor={`sec-${s.id}`}
                      className="text-sm font-medium"
                    >
                      {sectionLabel(config.template, s.id).label}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {sectionLabel(config.template, s.id).hint}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={i === 0}
                    aria-label={`Subir ${sectionLabel(config.template, s.id).label}`}
                    onClick={() => onChange(moveSection(config, s.id, -1))}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={i === home.length - 1}
                    aria-label={`Descer ${sectionLabel(config.template, s.id).label}`}
                    onClick={() => onChange(moveSection(config, s.id, 1))}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Switch
                    id={`sec-${s.id}`}
                    checked={s.visible}
                    onCheckedChange={(v) =>
                      onChange(setSectionVisible(config, s.id, v))
                    }
                  />
                </li>
              ))}
            </ol>
          </div>
        </div>
      </IXCard>

      {template.sections.includes("hero") && (
        <SlidesEditor
          slides={config.slides}
          onChange={(update) =>
            onChange((c) => ({ ...c, slides: update(c.slides) }))
          }
          categories={options}
          heroVisible={isSectionVisible(config, "hero")}
          onUploadImage={onUploadSlideImage}
        />
      )}

      {template.sections.includes("benefits") && (
        <IXCard
          title="Faixa de benefícios"
          description="Escreva só condições que a loja cumpre e o checkout aplica (por exemplo, prazos ou formas de pagamento reais)."
        >
          <ul className="space-y-2">
            {config.benefits.map((b, i) => (
              <li
                key={i}
                className="flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <label className="sr-only" htmlFor={`benefit-icon-${i}`}>
                  Ícone do benefício {i + 1}
                </label>
                <select
                  id={`benefit-icon-${i}`}
                  value={b.icon}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      benefits: config.benefits.map((x, j) =>
                        j === i
                          ? { ...x, icon: e.target.value as BenefitIcon }
                          : x,
                      ),
                    })
                  }
                  className="h-9 rounded-md border bg-background px-2 text-sm sm:w-36"
                >
                  {BENEFIT_ICONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ICON_LABEL[ic]}
                    </option>
                  ))}
                </select>
                <Input
                  aria-label={`Texto do benefício ${i + 1}`}
                  value={b.text}
                  maxLength={LIMITS.benefitText}
                  placeholder="Ex.: Montagem disponível em Lisboa"
                  onChange={(e) =>
                    onChange({
                      ...config,
                      benefits: config.benefits.map((x, j) =>
                        j === i ? { ...x, text: e.target.value } : x,
                      ),
                    })
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remover benefício ${i + 1}`}
                  onClick={() =>
                    onChange({
                      ...config,
                      benefits: config.benefits.filter((_, j) => j !== i),
                    })
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
          {config.benefits.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Sem benefícios: a faixa não aparece na loja.
            </p>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            disabled={config.benefits.length >= LIMITS.benefits}
            onClick={() =>
              onChange({
                ...config,
                benefits: [...config.benefits, { icon: "truck", text: "" }],
              })
            }
          >
            <Plus className="mr-1.5 h-4 w-4" /> Adicionar benefício
          </Button>
        </IXCard>
      )}

      {template.sections.includes("rooms_nav") && (
        <IXCard
          title={rooms ? "Divisões na navegação" : "Categorias no menu"}
          description={`Categorias de topo a mostrar ${rooms ? "como divisões" : "no menu"}. Sem escolha, aparecem todas as visíveis com produtos.`}
        >
          <CategoryChecklist
            idPrefix="room"
            options={rootOptions}
            selected={config.rooms}
            max={LIMITS.rooms}
            hidden={hidden}
            onChange={(rooms) => onChange({ ...config, rooms })}
          />
        </IXCard>
      )}
      {template.sections.includes("popular_categories") && (
        <IXCard
          title="Categorias populares"
          description="Atalhos na página inicial. Sem escolha, aparecem as subcategorias com mais produtos publicados."
        >
          <CategoryChecklist
            idPrefix="popular"
            options={options}
            selected={config.popular}
            max={LIMITS.popular}
            hidden={hidden}
            onChange={(popular) => onChange({ ...config, popular })}
          />
        </IXCard>
      )}
      {template.sections.includes("category_products") && (
        <IXCard
          title={rooms ? "Produtos por divisão" : "Produtos por categoria"}
          description={`Uma faixa de produtos por categoria (inclui as subcategorias). Sem escolha, aparecem as 3 primeiras ${rooms ? "divisões" : "categorias de topo"}.`}
        >
          <CategoryChecklist
            idPrefix="section"
            options={options}
            selected={config.productSections.map((s) => s.categoryId)}
            max={LIMITS.productSections}
            hidden={hidden}
            onChange={(ids) =>
              onChange({
                ...config,
                productSections: ids.map(
                  (categoryId) =>
                    config.productSections.find(
                      (s) => s.categoryId === categoryId,
                    ) ?? { categoryId },
                ),
              })
            }
          />
          {config.productSections.length > 0 && (
            <ul className="mt-3 space-y-2">
              {config.productSections.map((s, i) => (
                <li
                  key={s.categoryId}
                  className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3"
                >
                  <Label
                    htmlFor={`section-title-${s.categoryId}`}
                    className="text-xs text-muted-foreground sm:w-56 sm:shrink-0"
                  >
                    Título para{" "}
                    {pathById.get(s.categoryId) ?? "categoria oculta"}
                  </Label>
                  <Input
                    id={`section-title-${s.categoryId}`}
                    value={s.title ?? ""}
                    maxLength={LIMITS.sectionTitle}
                    placeholder="Opcional: usa o nome da categoria"
                    onChange={(e) =>
                      onChange({
                        ...config,
                        productSections: config.productSections.map((x, j) =>
                          j === i ? { ...x, title: e.target.value } : x,
                        ),
                      })
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </IXCard>
      )}
    </div>
  );
}

