import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { madeToOrderDetail, MAX_LEAD_TIME_LENGTH } from "@/lib/store/storeAvailability";
import {
  EXIT_POPUP_LIMITS,
  type ExitPopupConfig,
  type StoreAvailabilityDefaultConfig,
} from "@/lib/store/productPageConfig";

type DefaultChoice = "none" | StoreAvailabilityDefaultConfig["mode"];

/** Predefinição de disponibilidade desta loja; cada produto pode substituí-la na sua ficha. */
export function StoreAvailabilityDefaultCard({
  value,
  onChange,
}: {
  value: StoreAvailabilityDefaultConfig | null;
  onChange: (v: StoreAvailabilityDefaultConfig | null) => void;
}) {
  const choice: DefaultChoice = value?.mode ?? "none";
  const lead = value?.lead_time ?? "";

  const setChoice = (c: DefaultChoice) => {
    if (c === "none") return onChange(null);
    if (c === "made_to_order") return onChange(lead ? { mode: c, lead_time: lead } : { mode: c });
    onChange({ mode: c });
  };

  return (
    <IXCard
      title="Disponibilidade predefinida"
      description="Aplica-se só aos produtos desta loja que não têm disponibilidade própria. Cada produto pode substituí-la na ficha (Variantes → Disponibilidade na loja online). Não altera o stock."
    >
      <div className="space-y-1.5 py-3">
        <Label htmlFor="availability-default">Predefinição</Label>
        <Select value={choice} onValueChange={(v) => setChoice(v as DefaultChoice)}>
          <SelectTrigger id="availability-default">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sem predefinição (segue o stock)</SelectItem>
            <SelectItem value="in_stock">Em stock</SelectItem>
            <SelectItem value="made_to_order">Por encomenda</SelectItem>
            <SelectItem value="unavailable">Indisponível</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {choice === "made_to_order" && (
        <div className="space-y-1.5 py-3">
          <Label htmlFor="availability-default-lead">Prazo de produção e entrega (opcional)</Label>
          <Input
            id="availability-default-lead"
            value={lead}
            maxLength={MAX_LEAD_TIME_LENGTH}
            placeholder="ex.: 6 semanas"
            onChange={(e) =>
              onChange(e.target.value ? { mode: "made_to_order", lead_time: e.target.value } : { mode: "made_to_order" })
            }
          />
          <p className="text-xs text-muted-foreground">Na loja aparece: «{madeToOrderDetail(lead)}»</p>
        </div>
      )}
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
