import { useQuery } from "@tanstack/react-query";
import { fetchAllRows } from "@/lib/supabase/fetchAllRows";
import { supabase } from "@/integrations/supabase/client";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  availabilitySummary,
  leadTimeDetail,
  MAX_LEAD_TIME_LENGTH,
  parseStoreAvailabilityDefault,
  storeAvailabilityDisplay,
  type StoreLeadTimeMode,
} from "@/lib/store/storeAvailability";
import {
  EXIT_POPUP_LIMITS,
  type ExitPopupConfig,
  type StoreAvailabilityDefaultConfig,
  type StoreLeadTimesConfig,
} from "@/lib/store/productPageConfig";

type DefaultChoice = "none" | StoreAvailabilityDefaultConfig["mode"];

const LEAD_TIME_FIELDS: Array<{ mode: StoreLeadTimeMode; label: string; hint: string }> = [
  { mode: "in_stock", label: "Em stock", hint: "Vazio: usa o prazo de entrega dos dados do vendedor, se existir." },
  { mode: "quick_delivery", label: "Entrega rápida/imediata", hint: "Prazo próprio; não é o mesmo que «Por encomenda»." },
  { mode: "made_to_order", label: "Por encomenda", hint: "Produção e entrega." },
];

const MISSING_LIST_LIMIT = 8;

/** Produtos publicados desta loja que vendem sem prazo (produto e loja vazios). Só leitura. */
function useProductsWithoutLeadTime(
  workspaceId: string | undefined,
  value: StoreAvailabilityDefaultConfig | null,
  leadTimes: StoreLeadTimesConfig,
) {
  const query = useQuery({
    queryKey: ["store-products-lead-time-check", workspaceId],
    enabled: !!workspaceId,
    staleTime: 60_000,
    queryFn: async () => {
      const sb = supabase as any;
      const [{ rows: products }, { data: settings }] = await Promise.all([
        // Todas as linhas, em blocos (a API corta cada resposta em 1.000).
        fetchAllRows<Record<string, unknown> & { id: string; name: string }>((withCount: boolean) =>
          sb
            .from("products")
            .select("id, name, metadata, track_stock, stock_quantity, stock_reserved, stock_status", withCount ? { count: "exact" } : undefined)
            .eq("workspace_id", workspaceId)
            .eq("store_published", true)
            .eq("status", "active")
            .order("id", { ascending: true }),
        ),
        sb.from("store_settings").select("delivery_business_days").eq("workspace_id", workspaceId).maybeSingle(),
      ]);
      return { products: (products || []) as Array<Record<string, unknown> & { id: string; name: string }>, sellerDays: settings?.delivery_business_days ?? null };
    },
  });
  // Avaliado com as predefinições do formulário (ainda por guardar), para ver o efeito antes de gravar
  const storeDefault = parseStoreAvailabilityDefault({ availability_default: value, lead_times: leadTimes }, query.data?.sellerDays);
  const missing = (query.data?.products ?? []).filter((p) => storeAvailabilityDisplay(p as any, storeDefault).leadTimeMissing);
  return { missing, total: query.data?.products.length ?? 0, isLoading: query.isLoading };
}

/** Estado predefinido e prazos desta loja; cada produto pode substituí-los na sua ficha. */
export function StoreAvailabilityDefaultCard({
  workspaceId,
  value,
  leadTimes,
  onChange,
  onLeadTimesChange,
}: {
  workspaceId?: string | undefined;
  value: StoreAvailabilityDefaultConfig | null;
  leadTimes: StoreLeadTimesConfig;
  onChange: (v: StoreAvailabilityDefaultConfig | null) => void;
  onLeadTimesChange: (v: StoreLeadTimesConfig) => void;
}) {
  const choice: DefaultChoice = value?.mode ?? "none";
  const { missing, total, isLoading } = useProductsWithoutLeadTime(workspaceId, value, leadTimes);

  const setLead = (mode: StoreLeadTimeMode, text: string) => {
    const next = { ...leadTimes };
    if (text) next[mode] = text;
    else delete next[mode];
    onLeadTimesChange(next);
  };

  return (
    <IXCard
      title="Disponibilidade e prazos de entrega"
      description="Aplicam-se só aos produtos desta loja que não têm estado ou prazo próprio. Cada produto pode substituí-los na ficha (Variantes → Disponibilidade na loja online). Não alteram o stock nem os produtos."
    >
      <div className="space-y-1.5 py-3">
        <Label htmlFor="availability-default">Estado predefinido</Label>
        <Select value={choice} onValueChange={(v) => onChange(v === "none" ? null : { mode: v as StoreAvailabilityDefaultConfig["mode"] })}>
          <SelectTrigger id="availability-default">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sem predefinição (segue o stock)</SelectItem>
            <SelectItem value="in_stock">Em stock</SelectItem>
            <SelectItem value="quick_delivery">Entrega rápida/imediata</SelectItem>
            <SelectItem value="made_to_order">Por encomenda</SelectItem>
            <SelectItem value="unavailable">Indisponível</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-3 py-3 sm:grid-cols-3">
        {LEAD_TIME_FIELDS.map((f) => (
          <div key={f.mode} className="space-y-1.5">
            <Label htmlFor={`lead-time-${f.mode}`}>Prazo — {f.label}</Label>
            <Input
              id={`lead-time-${f.mode}`}
              value={leadTimes[f.mode] ?? ""}
              maxLength={MAX_LEAD_TIME_LENGTH}
              placeholder="por definir"
              onChange={(e) => setLead(f.mode, e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {f.hint} Na loja: «{leadTimeDetail(f.mode, leadTimes[f.mode])}».
            </p>
          </div>
        ))}
      </div>

      <div className="py-3" data-testid="store-lead-time-missing-summary">
        {isLoading ? null : missing.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {total > 0 ? `Todos os ${total} produtos publicados têm prazo.` : "Sem produtos publicados."}
          </p>
        ) : (
          <div role="status" className="space-y-1 text-xs">
            <p className="font-medium text-warning">
              {missing.length} de {total} produtos publicados aparecem com «prazo a confirmar».
            </p>
            <ul className="list-disc pl-4 text-muted-foreground">
              {missing.slice(0, MISSING_LIST_LIMIT).map((p) => (
                <li key={p.id}>
                  {p.name} — {availabilitySummary(storeAvailabilityDisplay(p as any, parseStoreAvailabilityDefault({ availability_default: value, lead_times: leadTimes })))}
                </li>
              ))}
              {missing.length > MISSING_LIST_LIMIT && <li>e mais {missing.length - MISSING_LIST_LIMIT}</li>}
            </ul>
          </div>
        )}
      </div>
    </IXCard>
  );
}

/** O código existe como cupão ativo desta loja (store_coupons do mesmo workspace)? */
function usePopupCouponStatus(workspaceId: string | undefined, code: string) {
  const clean = code.trim().toUpperCase();
  return useQuery({
    queryKey: ["store-popup-coupon", workspaceId, clean],
    enabled: !!workspaceId && clean.length > 0,
    staleTime: 30_000,
    queryFn: async (): Promise<"ok" | "missing" | "inactive"> => {
      const { data, error } = await (supabase as any)
        .from("store_coupons")
        .select("id, is_active, valid_until")
        .eq("workspace_id", workspaceId)
        .eq("code", clean)
        .maybeSingle();
      if (error) throw error;
      if (!data) return "missing";
      if (!data.is_active || (data.valid_until && new Date(data.valid_until) < new Date())) return "inactive";
      return "ok";
    },
  });
}

/** Pop-up promocional desta loja: se aparece e em que condições. */
export function StorePromoPopupCard({
  workspaceId,
  value,
  onChange,
}: {
  workspaceId: string | undefined;
  value: ExitPopupConfig;
  onChange: (v: ExitPopupConfig) => void;
}) {
  const set = <K extends keyof ExitPopupConfig>(k: K, v: ExitPopupConfig[K]) => onChange({ ...value, [k]: v });
  const coupon = usePopupCouponStatus(workspaceId, value.discount_code);
  const empty = value.enabled && !value.message.trim() && !value.discount_code.trim();
  const off = !value.enabled;

  return (
    <IXCard
      title="Pop-up promocional"
      description="Desligado por omissão. Só esta loja é afetada. Não pede email nem mostra contagens decrescentes."
    >
      <div className="flex items-start justify-between gap-4 border-b border-border py-3">
        <Label htmlFor="promo-popup-enabled" className="text-sm font-medium">
          Mostrar pop-up promocional
        </Label>
        <Switch id="promo-popup-enabled" checked={value.enabled} onCheckedChange={(v) => set("enabled", v)} />
      </div>

      <div className="grid gap-3 py-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="promo-popup-trigger">Quando aparece</Label>
          <Select value={value.trigger} disabled={off} onValueChange={(v) => set("trigger", v as ExitPopupConfig["trigger"])}>
            <SelectTrigger id="promo-popup-trigger">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="exit_intent">Ao tentar sair da página</SelectItem>
              <SelectItem value="delay">Depois de alguns segundos</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {value.trigger === "delay" && (
          <div className="space-y-1.5">
            <Label htmlFor="promo-popup-delay">Segundos</Label>
            <Input
              id="promo-popup-delay"
              type="number"
              min={EXIT_POPUP_LIMITS.delayMin}
              max={EXIT_POPUP_LIMITS.delayMax}
              disabled={off}
              value={value.delay_seconds}
              onChange={(e) => set("delay_seconds", Number(e.target.value))}
            />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="promo-popup-pages">Onde</Label>
          <Select value={value.pages} disabled={off} onValueChange={(v) => set("pages", v as ExitPopupConfig["pages"])}>
            <SelectTrigger id="promo-popup-pages">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="home">Só na página inicial da loja</SelectItem>
              <SelectItem value="home_and_products">Página inicial e fichas de produto</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="promo-popup-frequency">Voltar a mostrar ao mesmo visitante após (dias)</Label>
          <Input
            id="promo-popup-frequency"
            type="number"
            min={0}
            max={EXIT_POPUP_LIMITS.frequencyMax}
            disabled={off}
            value={value.frequency_days}
            onChange={(e) => set("frequency_days", Number(e.target.value))}
          />
          <p className="text-xs text-muted-foreground">0 = uma vez por sessão do browser.</p>
        </div>
      </div>

      <div className="space-y-3 py-3">
        <div className="space-y-1.5">
          <Label htmlFor="promo-popup-headline">Título</Label>
          <Input
            id="promo-popup-headline"
            maxLength={EXIT_POPUP_LIMITS.headlineMax}
            disabled={off}
            value={value.headline}
            onChange={(e) => set("headline", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="promo-popup-message">Mensagem</Label>
          <Textarea
            id="promo-popup-message"
            maxLength={EXIT_POPUP_LIMITS.messageMax}
            disabled={off}
            value={value.message}
            onChange={(e) => set("message", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="promo-popup-code">Código de desconto (opcional)</Label>
          <Input
            id="promo-popup-code"
            maxLength={EXIT_POPUP_LIMITS.codeMax}
            disabled={off}
            value={value.discount_code}
            onChange={(e) => set("discount_code", e.target.value.toUpperCase().replace(/\s/g, ""))}
          />
          {value.discount_code && coupon.data === "missing" && (
            <p role="status" className="text-xs font-medium text-warning">
              Este código não existe nos Cupões desta loja: o checkout vai recusá-lo.
            </p>
          )}
          {value.discount_code && coupon.data === "inactive" && (
            <p role="status" className="text-xs font-medium text-warning">
              Este cupão está desativado ou expirado.
            </p>
          )}
        </div>
        {empty && (
          <p role="status" className="text-xs font-medium text-warning">
            Sem mensagem nem código, o pop-up não aparece.
          </p>
        )}
      </div>
    </IXCard>
  );
}
