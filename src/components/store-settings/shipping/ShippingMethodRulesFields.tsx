import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  SHIPPING_AVAILABILITY_MODES,
  SHIPPING_SERVICE_TYPES,
  parseAppliesTo,
  type ShippingAppliesTo,
  type ShippingServiceType,
} from "@/lib/store/storeShipping";

const MODE_LABELS: Record<string, string> = {
  in_stock: "Em stock",
  quick_delivery: "Entrega rápida/imediata",
  made_to_order: "Por encomenda",
};

const SERVICE_HINTS: Record<ShippingServiceType, string> = {
  transport: "Entrega na morada: usa zonas, escalões de peso ou preço base.",
  pickup: "O cliente recolhe: sem destino nem peso. Indique o local na descrição.",
  assembly: "Serviço opcional: o cliente escolhe-o no checkout, produto a produto. Preço por produto (ficha) ou por categoria (abaixo); sem preço aparece «Montagem sob orçamento».",
};

interface Props {
  serviceType: ShippingServiceType;
  appliesTo: ShippingAppliesTo | null | undefined;
  categories: Array<{ id: string; name: string }>;
  productTypes: string[];
  onChange: (next: { service_type: ShippingServiceType; applies_to: ShippingAppliesTo }) => void;
}

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** Tipo de serviço e a que produtos o método se aplica (vazio = todos). Não define preços. */
export function ShippingMethodRulesFields({ serviceType, appliesTo, categories, productTypes, onChange }: Props) {
  const rules = parseAppliesTo(appliesTo);
  const emit = (patch: Partial<{ service_type: ShippingServiceType; modes: string[]; types: string[]; cats: string[] }>) =>
    onChange({
      service_type: patch.service_type ?? serviceType,
      applies_to: {
        availability_modes: (patch.modes ?? rules.availabilityModes) as ShippingAppliesTo["availability_modes"],
        product_types: patch.types ?? rules.productTypes,
        category_ids: patch.cats ?? rules.categoryIds,
      },
    });

  return (
    <div className="space-y-4" data-testid="shipping-method-rules">
      <div className="space-y-2">
        <Label>Tipo de serviço</Label>
        <Select value={serviceType} onValueChange={(v) => emit({ service_type: v as ShippingServiceType })}>
          <SelectTrigger aria-label="Tipo de serviço">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SHIPPING_SERVICE_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">{SERVICE_HINTS[serviceType]}</p>
      </div>

      <div className="space-y-2">
        <Label>Aplica-se a produtos com disponibilidade</Label>
        <div className="flex flex-wrap gap-3">
          {SHIPPING_AVAILABILITY_MODES.map((m) => (
            <label key={m} className="flex items-center gap-1.5 text-sm">
              <Checkbox
                checked={rules.availabilityModes.includes(m)}
                onCheckedChange={() => emit({ modes: toggle(rules.availabilityModes, m) })}
                aria-label={MODE_LABELS[m]}
              />
              {MODE_LABELS[m]}
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Nenhuma marcada = todas.</p>
      </div>

      {productTypes.length > 1 && (
        <div className="space-y-2">
          <Label>Tipos de produto</Label>
          <div className="flex flex-wrap gap-3">
            {productTypes.map((t) => (
              <label key={t} className="flex items-center gap-1.5 text-sm">
                <Checkbox checked={rules.productTypes.includes(t)} onCheckedChange={() => emit({ types: toggle(rules.productTypes, t) })} />
                {t}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Nenhum marcado = todos.</p>
        </div>
      )}

      {categories.length > 0 && (
        <div className="space-y-2">
          <Label>Categorias</Label>
          <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto rounded-md border p-2">
            {categories.map((c) => (
              <label key={c.id} className="flex items-center gap-1.5 text-sm">
                <Checkbox checked={rules.categoryIds.includes(c.id)} onCheckedChange={() => emit({ cats: toggle(rules.categoryIds, c.id) })} />
                {c.name}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Nenhuma marcada = todas. O método só aparece se servir todos os produtos do carrinho.</p>
        </div>
      )}
    </div>
  );
}

/** Resumo curto para o cartão do método. */
export function appliesToSummary(appliesTo: ShippingAppliesTo | null | undefined, categories: Array<{ id: string; name: string }>): string | null {
  const r = parseAppliesTo(appliesTo);
  const parts: string[] = [];
  if (r.availabilityModes.length > 0) parts.push(r.availabilityModes.map((m) => MODE_LABELS[m] ?? m).join(" / "));
  if (r.productTypes.length > 0) parts.push(`tipos: ${r.productTypes.join(", ")}`);
  if (r.categoryIds.length > 0) {
    parts.push(`categorias: ${r.categoryIds.map((id) => categories.find((c) => c.id === id)?.name ?? "removida").join(", ")}`);
  }
  return parts.length > 0 ? `Só para ${parts.join(" · ")}` : null;
}
