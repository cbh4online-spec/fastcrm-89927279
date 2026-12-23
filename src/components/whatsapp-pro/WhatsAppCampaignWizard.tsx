import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useWhatsAppCampaigns, type CampaignRecipientInput } from "@/hooks/useWhatsAppCampaigns";
import { useWhatsAppTemplates } from "@/hooks/useWhatsAppTemplates";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";
import { Loader2, Users, FileText, ShieldCheck } from "lucide-react";
import { toE164 } from "@/utils/phone";
import { consentPhoneKey } from "@/lib/whatsapp/consent";
import { fetchConsentSets } from "@/hooks/useWhatsAppConsents";
import { supportsTagFilter, normalizedTagFilter, originKey } from "./campaignAudience";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

interface AudienceStats {
  totalWithPhone: number;
  withConsent: number;
  withoutConsent: number;
  optouts: number;
  invalid: number;
  duplicates: number;
  eligible: number;
}

type AudienceMode = "manual" | "contacts" | "leads" | "companies";

export function WhatsAppCampaignWizard({ open, onOpenChange }: Props) {
  const { create } = useWhatsAppCampaigns();
  const { data: templates } = useWhatsAppTemplates();
  const approvedTemplates = (templates || []).filter((t: any) => (t.status || "draft") === "approved" && t.is_active !== false);
  const [templateId, setTemplateId] = useState<string>("");
  const { currentWorkspace } = useWorkspace();
  const [step, setStep] = useState(1);

  const [name, setName] = useState("");
  const [messageText, setMessageText] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [throttle, setThrottle] = useState(20);
  const [windowStart, setWindowStart] = useState("09:00");
  const [windowEnd, setWindowEnd] = useState("20:00");
  const [scheduledAt, setScheduledAt] = useState("");
  const [optoutFooter, setOptoutFooter] = useState(true);

  const [audienceMode, setAudienceMode] = useState<AudienceMode>("manual");
  const [phonesText, setPhonesText] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [recipientPreview, setRecipientPreview] = useState<CampaignRecipientInput[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [stats, setStats] = useState<AudienceStats | null>(null);

  const reset = () => {
    setStep(1);
    setName(""); setMessageText(""); setCtaUrl(""); setCtaLabel("");
    setThrottle(20); setWindowStart("09:00"); setWindowEnd("20:00");
    setScheduledAt(""); setOptoutFooter(true);
    setAudienceMode("manual"); setPhonesText(""); setTagFilter("");
    setRecipientPreview([]); setStats(null);
  };

  const parseManualPhones = (): CampaignRecipientInput[] => {
    return phonesText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((line) => {
        const [phone, ...rest] = line.split(/[|\t]/);
        const e164 = toE164(phone!.trim());
        return { phone: e164?.replace(/\D/g, "") ?? "", contact_name: rest.join(" ").trim() || null };
      })
      .filter((r) => r.phone.length > 0);
  };

  /** Aplica consentimento + opt-outs à lista candidata e devolve elegíveis + contadores. */
  const applyConsentFilter = (
    candidates: Array<CampaignRecipientInput & { phone: string }>,
    sets: { granted: Set<string>; revoked: Set<string>; optouts: Set<string> },
    totalWithPhone: number,
    invalid: number,
    duplicates: number,
  ): { eligible: CampaignRecipientInput[]; stats: AudienceStats } => {
    let optouts = 0;
    let withoutConsent = 0;
    const eligible = candidates.filter((r) => {
      const key = consentPhoneKey(r.phone);
      if (sets.optouts.has(key)) { optouts += 1; return false; }
      if (!sets.granted.has(key)) { withoutConsent += 1; return false; }
      return true;
    });
    return {
      eligible,
      stats: {
        totalWithPhone,
        withConsent: eligible.length,
        withoutConsent,
        optouts,
        invalid,
        duplicates,
        eligible: eligible.length,
      },
    };
  };

  const loadFromWorkspaceRecords = async (source: "contacts" | "leads" | "companies") => {
    if (!currentWorkspace) return;
    setLoadingPreview(true);
    try {
      const table = source;
      const records: Array<{ id: string; name: string | null; phone: string | null; tags?: string[] | null | undefined }> = [];
      const pageSize = 1000;
      let from = 0;

      while (true) {
        let query = supabase
          .from(table)
          .select(supportsTagFilter(source) ? "id, name, phone, tags" : "id, name, phone")
          .eq("workspace_id", currentWorkspace.id)
          .is("archived_at", null)
          .not("phone", "is", null)
          .order("created_at", { ascending: true })
          .range(from, from + pageSize - 1);
        // "leads" não tem soft delete; contactos e empresas têm.
        if (source !== "leads") query = query.is("deleted_at", null);
        query = query.or("is_blocked.is.null,is_blocked.eq.false");
        const tag = normalizedTagFilter(source, tagFilter);
        if (tag) {
          query = query.contains("tags", [tag]);
        }
        const { data, error } = await query;
        if (error) throw error;
        const page = (data ?? []) as unknown as Array<{ id: string; name: string | null; phone: string | null; tags?: string[] | null | undefined }>;
        records.push(...page);
        if (page.length < pageSize) break;
        from += pageSize;
      }

      const seen = new Set<string>();
      let invalidCount = 0;
      let duplicateCount = 0;
      const candidates = records.flatMap((record) => {
        const e164 = toE164(record.phone ?? "");
        const phone = e164?.replace(/\D/g, "") ?? "";
        if (!phone) { invalidCount += 1; return []; }
        if (seen.has(phone)) { duplicateCount += 1; return []; }
        seen.add(phone);
        return [{
          phone,
          contact_name: record.name ?? null,
          [originKey(source)]: record.id,
        }];
      });

      const sets = await fetchConsentSets(currentWorkspace.id);
      const { eligible, stats: nextStats } = applyConsentFilter(
        candidates, sets, records.length, invalidCount, duplicateCount,
      );

      setRecipientPreview(eligible);
      setStats(nextStats);
      const labels = { contacts: "contactos", leads: "leads", companies: "empresas" };
      toast.success(
        `${eligible.length} ${labels[source]} com consentimento · ${nextStats.withoutConsent} sem consentimento · ${nextStats.optouts} opt-outs excluídos`,
      );
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Falha a carregar audiência");
    } finally {
      setLoadingPreview(false);
    }
  };

  const validateManualList = async () => {
    if (!currentWorkspace) return;
    setLoadingPreview(true);
    try {
      const parsed = parseManualPhones();
      const seen = new Set<string>();
      let duplicates = 0;
      const candidates = parsed.filter((r) => {
        const key = consentPhoneKey(r.phone);
        if (seen.has(key)) { duplicates += 1; return false; }
        seen.add(key);
        return true;
      }) as Array<CampaignRecipientInput & { phone: string }>;

      const sets = await fetchConsentSets(currentWorkspace.id);
      const { eligible, stats: nextStats } = applyConsentFilter(
        candidates, sets, parsed.length, 0, duplicates,
      );
      setRecipientPreview(eligible);
      setStats(nextStats);
      toast.success(`${eligible.length} números com consentimento · ${nextStats.withoutConsent} sem consentimento`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Falha a validar consentimento");
    } finally {
      setLoadingPreview(false);
    }
  };

  const recipients = recipientPreview;

  const handleAudienceModeChange = (value: string) => {
    if (value !== "manual" && value !== "contacts" && value !== "leads" && value !== "companies") return;
    setAudienceMode(value);
    setRecipientPreview([]);
    setStats(null);
  };

  /** Alterar a tag invalida a audiência carregada (evita usar resultados de outro filtro). */
  const handleTagFilterChange = (value: string) => {
    setTagFilter(value);
    setRecipientPreview([]);
    setStats(null);
  };

  const canCreate =
    name.trim().length > 0 &&
    messageText.trim().length > 0 &&
    stats !== null &&
    recipients.length > 0;

  const submit = async () => {
    await create.mutateAsync({
      name: name.trim(),
      message_text: messageText.trim(),
      cta_url: ctaUrl.trim() || null,
      cta_label: ctaLabel.trim() || null,
      throttle_per_minute: throttle,
      send_window_start: windowStart,
      send_window_end: windowEnd,
      scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      append_optout_footer: optoutFooter,
      recipients,
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nova campanha WhatsApp</DialogTitle>
          <DialogDescription>
            Mensagem, audiência e cadência. Opt-outs são respeitados automaticamente.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={`s${step}`} onValueChange={(v) => setStep(parseInt(v.slice(1)))}>
          <TabsList className="grid grid-cols-3">
            <TabsTrigger value="s1">1. Mensagem</TabsTrigger>
            <TabsTrigger value="s2">2. Audiência</TabsTrigger>
            <TabsTrigger value="s3">3. Cadência</TabsTrigger>
          </TabsList>

          <TabsContent value="s1" className="space-y-3 mt-4">
            <div>
              <Label>Nome interno</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Black Friday – clientes ativos" />
            </div>
            {approvedTemplates.length > 0 && (
              <div>
                <Label className="flex items-center gap-1"><FileText className="h-3 w-3" /> Usar template aprovado (opcional)</Label>
                <Select
                  value={templateId}
                  onValueChange={(v) => {
                    setTemplateId(v);
                    const t = approvedTemplates.find((x: any) => x.id === v);
                    if (t) setMessageText(t.body);
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Selecionar template…" /></SelectTrigger>
                  <SelectContent>
                    {approvedTemplates.map((t: any) => (
                      <SelectItem key={t.id} value={t.id}>{t.name} ({t.language})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label>Mensagem</Label>
              <Textarea
                rows={6}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Olá {{name}}, temos uma novidade para ti..."
              />
              <p className="text-xs text-muted-foreground mt-1">Variáveis: {"{{name}}"}, {"{{phone}}"} ou as definidas no template.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Botão CTA – Texto (opcional)</Label>
                <Input value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} placeholder="Ver oferta" />
              </div>
              <div>
                <Label>Botão CTA – URL</Label>
                <Input value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="https://..." />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <p className="text-sm font-medium">Adicionar rodapé de opt-out</p>
                <p className="text-xs text-muted-foreground">"Para deixar de receber, responde STOP."</p>
              </div>
              <Switch checked={optoutFooter} onCheckedChange={setOptoutFooter} />
            </div>
          </TabsContent>

          <TabsContent value="s2" className="space-y-3 mt-4">
            <Tabs value={audienceMode} onValueChange={handleAudienceModeChange}>
              <TabsList className="grid h-auto w-full grid-cols-2 sm:grid-cols-4">
                <TabsTrigger value="manual">Lista manual</TabsTrigger>
                <TabsTrigger value="contacts">Contactos</TabsTrigger>
                <TabsTrigger value="leads">Leads</TabsTrigger>
                <TabsTrigger value="companies">Empresas</TabsTrigger>
              </TabsList>
              <TabsContent value="manual" className="space-y-2 mt-3">
                <Label>Telefones (um por linha; opcionalmente "telefone | nome")</Label>
                <Textarea
                  rows={8}
                  value={phonesText}
                  onChange={(e) => { setPhonesText(e.target.value); setRecipientPreview([]); setStats(null); }}
                  placeholder={"351912345678 | João\n351933333333"}
                />
                <Button type="button" onClick={validateManualList} disabled={loadingPreview || parseManualPhones().length === 0}>
                  {loadingPreview ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
                  Validar consentimento
                </Button>
                <p className="text-xs text-muted-foreground">{parseManualPhones().length} números válidos introduzidos</p>
              </TabsContent>
              <TabsContent value="contacts" className="space-y-2 mt-3">
                <div className="flex gap-2">
                  <Input
                    data-testid="tag-filter-contacts"
                    aria-label="Filtrar contactos por tag"
                    value={tagFilter}
                    onChange={(e) => handleTagFilterChange(e.target.value)}
                    placeholder="Tag (ex: cliente-vip). Vazio = todos"
                  />
                  <Button type="button" onClick={() => loadFromWorkspaceRecords("contacts")} disabled={loadingPreview}>
                    {loadingPreview ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4 mr-2" />}
                    Carregar
                  </Button>
                </div>
              </TabsContent>
              <TabsContent value="leads" className="space-y-2 mt-3">
                <p className="text-sm text-muted-foreground">Carrega os Leads ativos com telefone válido e consentimento WhatsApp confirmado. Filtra por tag exata (ex.: ghl) ou deixa vazio para todos.</p>
                <div className="flex gap-2">
                  <Input
                    data-testid="tag-filter-leads"
                    aria-label="Filtrar leads por tag"
                    value={tagFilter}
                    onChange={(e) => handleTagFilterChange(e.target.value)}
                    placeholder="Tag (ex: ghl). Vazio = todos"
                  />
                  <Button type="button" onClick={() => loadFromWorkspaceRecords("leads")} disabled={loadingPreview}>
                    {loadingPreview ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4 mr-2" />}
                    Carregar Leads elegíveis
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="companies" className="space-y-2 mt-3">
                <p className="text-sm text-muted-foreground">Carrega todas as Empresas ativas com telefone válido e consentimento WhatsApp confirmado.</p>
                <Button type="button" onClick={() => loadFromWorkspaceRecords("companies")} disabled={loadingPreview}>
                  {loadingPreview ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Users className="h-4 w-4 mr-2" />}
                  Carregar Empresas elegíveis
                </Button>
              </TabsContent>
            </Tabs>

            {stats && (
              <div className="rounded-md border p-3 space-y-2" data-testid="consent-stats">
                <p className="text-sm font-medium flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" /> Verificação de consentimento
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <Stat label="Com telefone" value={stats.totalWithPhone} />
                  <Stat label="Com consentimento" value={stats.withConsent} />
                  <Stat label="Sem consentimento" value={stats.withoutConsent} />
                  <Stat label="Opt-outs" value={stats.optouts} />
                  <Stat label="Inválidos" value={stats.invalid} />
                  <Stat label="Duplicados" value={stats.duplicates} />
                  <Stat label="Total elegível" value={stats.eligible} strong />
                </div>
                {stats.withoutConsent > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {stats.withoutConsent} destinatários foram excluídos por não terem consentimento explícito e não serão contactados.{" "}
                    <a href="/dashboard/whatsapp-pro/consent" className="underline" data-testid="consent-screen-link">
                      Gerir consentimentos
                    </a>
                  </p>
                )}
                {stats.eligible === 0 && (
                  <p className="text-xs text-destructive">
                    Não existem destinatários com consentimento. A campanha não pode ser criada.
                  </p>
                )}
              </div>
            )}
            {!stats && (
              <p className="text-xs text-muted-foreground">
                Carregue a audiência para verificar consentimentos. Só destinatários com consentimento explícito podem ser incluídos.
              </p>
            )}
          </TabsContent>

          <TabsContent value="s3" className="space-y-3 mt-4">
            <div>
              <Label>Mensagens por minuto (anti-ban): {throttle}</Label>
              <Input type="range" min={5} max={60} step={5} value={throttle} onChange={(e) => setThrottle(Number(e.target.value))} />
              <p className="text-xs text-muted-foreground">Recomendado: 15–25/min para Z-API.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Janela – Início</Label>
                <Input type="time" value={windowStart} onChange={(e) => setWindowStart(e.target.value)} />
              </div>
              <div>
                <Label>Janela – Fim</Label>
                <Input type="time" value={windowEnd} onChange={(e) => setWindowEnd(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Agendar (opcional)</Label>
              <Input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
              <p className="text-xs text-muted-foreground mt-1">Vazio = inicia manualmente após criar.</p>
            </div>
            <div className="rounded-md border p-3 bg-muted/30 text-sm space-y-1">
              <div><span className="text-muted-foreground">Destinatários com consentimento:</span> <strong>{recipients.length}</strong></div>
              <div><span className="text-muted-foreground">Tempo estimado:</span> <strong>{recipients.length > 0 ? Math.ceil(recipients.length / throttle) : 0} min</strong></div>
              {!stats && (
                <p className="text-xs text-destructive">
                  Volte ao passo 2 e valide o consentimento da audiência antes de criar a campanha.
                </p>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="gap-2 sm:gap-2">
          {step > 1 && <Button variant="ghost" onClick={() => setStep(step - 1)}>Anterior</Button>}
          {step < 3 && <Button onClick={() => setStep(step + 1)}>Seguinte</Button>}
          {step === 3 && (
            <Button onClick={submit} disabled={!canCreate || create.isPending}>
              {create.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Criar campanha
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value, strong }: { label: string; value: number; strong?: boolean | undefined }) {
  return (
    <div className="rounded-xs border bg-muted/30 px-2 py-1.5">
      <p className="text-muted-foreground">{label}</p>
      <p className={strong ? "text-sm font-semibold text-foreground" : "text-sm text-foreground"}>{value}</p>
    </div>
  );
}
