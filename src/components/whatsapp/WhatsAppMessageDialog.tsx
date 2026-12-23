import { contactPauseState, isContactPaused } from "@/lib/leads/contactPauseDisplay";
import { ContactPauseBanner } from "@/components/leads/ContactPauseBanner";
import { useLeadContactPause } from "@/hooks/useLeadContactPause";
import { useContactPauseConfirm } from "@/hooks/useContactPauseConfirm";
/**
 * Diálogo "Enviar WhatsApp" — usado nas fichas de Contacto, Lead e Empresa.
 */
import { useEffect, useMemo, useState } from "react";
import { applyLeadVars, type LeadMessageVars, type MessageSuggestion } from "@/lib/leads/firstContactMessages";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, CalendarClock, ExternalLink, Loader2, Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useCancelScheduledMessage, useScheduleWhatsAppMessage, useScheduledWhatsAppMessages } from "@/hooks/useWhatsAppScheduled";
import { BROWSER_DISPATCH, defaultScheduleSlot, describeScheduleSlot, lisbonDateTimeToIso, validateScheduleSlot } from "@/lib/whatsapp/scheduledSend";
import { Link } from "@/lib/router-compat";
import { toast } from "sonner";
import { OBJECTION_REPLIES, fillObjectionReply } from "@/lib/prospecting/objectionReplies";
import { composeMessageWithLink } from "@/lib/prospecting/outreachMedia";
import {
  buildWhatsAppLinks,
  isMobileDevice,
  normalizeWhatsAppNumber,
  type WhatsAppCallEntityType,
} from "@/hooks/useWhatsAppCall";
import {
  applyTemplateVariables,
  useEntityWhatsAppConversation,
  useSendWhatsAppMessage,
  WHATSAPP_MESSAGE_MAX_LENGTH,
  type WhatsAppSendChannel,
} from "@/hooks/useWhatsAppMessage";
import { useWhatsAppProviderInstance, useWhatsAppProTemplates } from "@/hooks/useWhatsAppPro";
import { WhatsAppSendPauseBanner } from "@/components/whatsapp/WhatsAppSendPauseBanner";
import { useWhatsAppSendPreview } from "@/hooks/useWhatsAppSendControl";
import { nextFreeSlot, previewLine } from "@/lib/whatsapp/sendControl";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phone?: string | null | undefined;
  entityType: WhatsAppCallEntityType;
  entityId: string;
  entityName?: string | null | undefined;
  companyName?: string | null | undefined;
  /** Texto pré-preenchido ao abrir (ex.: follow-up de prospeção). */
  initialMessage?: string | null | undefined;
  /**
   * Chamado só depois de envio confirmado: resposta de sucesso do fornecedor ou
   * clique explícito em «Já enviei» no envio assistido. É aguardado.
   */
  onSent?: ((info: { message: string; channel: WhatsAppSendChannel; linkIncluded: boolean }) => void | Promise<void>) | undefined;
  /**
   * Ligação congelada (ex.: vídeo partilhado) que tem de constar no texto final.
   * É recomposta exatamente uma vez antes de abrir/enviar e antes de confirmar,
   * mesmo que um template ou resposta rápida tenha substituído o texto.
   */
  requiredLink?: string | null | undefined;
  /**
   * Só envio assistido («Abrir no WhatsApp» + «Já enviei»). Usado na prospeção:
   * os canais diretos não validam consentimento/oposição de marketing no servidor.
   */
  assistedOnly?: boolean | undefined;
  /** Aviso sobre conteúdo partilhado (ex.: vídeo enviado só como ligação). */
  mediaNotice?: string | null | undefined;
  /** Mensagens sugeridas (ex.: primeiro contacto a uma lead), aplicadas com um clique e editáveis. */
  suggestions?: MessageSuggestion[] | undefined;
  /** Variáveis extra para os templates do workspace: {{pedido}}, {{formulario}}. */
  templateVars?: Partial<LeadMessageVars> | undefined;
}

type DeliveryPhase = "compose" | "opened" | "provider_sent";

export function WhatsAppMessageDialog({
  open,
  onOpenChange,
  phone,
  entityType,
  entityId,
  entityName,
  companyName,
  initialMessage,
  onSent,
  mediaNotice,
  requiredLink,
  assistedOnly = false,
  suggestions = [],
  templateVars,
}: Props) {
  const [phase, setPhase] = useState<DeliveryPhase>("compose");
  const [sentText, setSentText] = useState<string>("");
  const [recording, setRecording] = useState(false);
  const normalized = normalizeWhatsAppNumber(phone);
  const [message, setMessage] = useState("");
  const [templateId, setTemplateId] = useState<string>("none");
  const [channel, setChannel] = useState<WhatsAppSendChannel>("link");

  const { data: instance, isLoading: loadingInstance } = useWhatsAppProviderInstance();
  const { data: conversation } = useEntityWhatsAppConversation(entityType, entityId, phone);
  const { data: contactPause } = useLeadContactPause(entityType === "lead" ? entityId : null);
  const pauseConfirm = useContactPauseConfirm(contactPause);
  const { data: templates = [] } = useWhatsAppProTemplates();
  const send = useSendWhatsAppMessage();
  // Envio agendado: só no canal FastCRM e fora dos fluxos com confirmação própria (prospeção).
  const [when, setWhen] = useState<"now" | "later">("now");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("09:00");
  const schedule = useScheduleWhatsAppMessage();
  const cancelScheduled = useCancelScheduledMessage();
  const { data: pendingScheduled = [] } = useScheduledWhatsAppMessages("pending", open);

  const proAvailable = !assistedOnly && !!instance?.active;

  useEffect(() => {
    if (!open || phase !== "compose") return;
    setChannel(proAvailable ? "pro" : "link");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, proAvailable]);

  useEffect(() => {
    if (!open) {
      setMessage("");
      setTemplateId("none");
      setPhase("compose");
      setSentText("");
      setWhen("now");
    } else if (initialMessage) {
      setMessage(initialMessage);
    }
  }, [open, initialMessage]);

  const activeTemplates = useMemo(() => templates.filter((t) => t.active), [templates]);
  const selectedTemplate = activeTemplates.find((t) => t.id === templateId) ?? null;

  /** Qualquer alteração depois de abrir o WhatsApp invalida o estado «aberto». */
  const updateMessage = (value: string) => {
    if (phase === "provider_sent") return;
    setMessage(value);
    if (phase === "opened") {
      setPhase("compose");
      setSentText("");
    }
  };

  const applyTemplate = (id: string) => {
    if (phase === "provider_sent") return;
    setTemplateId(id);
    const tpl = activeTemplates.find((t) => t.id === id);
    if (tpl) {
      updateMessage(applyLeadVars(applyTemplateVariables(tpl.content ?? "", { name: entityName, company: companyName }), templateVars));
    } else if (phase === "opened") {
      setPhase("compose");
      setSentText("");
    }
  };

  const finalText = composeMessageWithLink(message, requiredLink ?? null);
  const linkIncludedIn = (text: string) => !!requiredLink && text.includes(requiredLink);

  const tooLong = finalText.length > WHATSAPP_MESSAGE_MAX_LENGTH;
  const canSend = !!normalized && finalText.trim().length > 0 && !tooLong && !send.isPending && phase === "compose" && !recording;

  const canSchedule = !assistedOnly && !requiredLink && channel === "pro" && proAvailable;
  const scheduling = canSchedule && when === "later";
  const scheduleProblem = scheduling ? validateScheduleSlot(scheduleDate, scheduleTime) : null;
  /** Mensagens já agendadas para este número, para não agendar a mesma duas vezes sem dar por isso. */
  const scheduledForThisNumber = useMemo(
    () => (normalized ? pendingScheduled.filter((m) => normalizeWhatsAppNumber(m.to_phone) === normalized) : []),
    [pendingScheduled, normalized],
  );

  // Estado deste envio no controlo do número (só leitura; só para o canal do workspace).
  const preview = useWhatsAppSendPreview(normalized, open && channel === "pro" && proAvailable && phase === "compose");
  const sendNotice = preview.data ? previewLine(preview.data) : null;
  const freeSlot = canSchedule && preview.data && ["daily_limit", "wait", "recent_contact", "paused"].includes(preview.data.state)
    ? nextFreeSlot(preview.data.retry_at) : null;
  const scheduleAtFreeSlot = () => {
    if (!freeSlot) return;
    setWhen("later");
    setScheduleDate(freeSlot.date);
    setScheduleTime(freeSlot.time);
  };

  const chooseWhen = (value: "now" | "later") => {
    setWhen(value);
    if (value === "later" && !scheduleDate) {
      const slot = defaultScheduleSlot();
      setScheduleDate(slot.date);
      setScheduleTime(slot.time);
    }
  };

  /** Guarda a mensagem para sair mais tarde. Nada é enviado nem registado como envio agora. */
  const handleSchedule = async () => {
    if (!normalized || !canSend || scheduleProblem) return;
    const scheduledAt = lisbonDateTimeToIso(scheduleDate, scheduleTime);
    if (!scheduledAt) return;
    const pauseState = contactPauseState(contactPause);
    if (pauseState === "hard") {
      toast.error("Esta lead está marcada como «Não contactar». Não é possível agendar mensagens.");
      return;
    }
    if (pauseState === "soft" && !(await pauseConfirm.confirm())) return;
    try {
      await schedule.mutateAsync({
        to_phone: `+${normalized}`,
        body: finalText.trim(),
        scheduled_at: scheduledAt,
        conversation_id: conversation?.id ?? null,
        contact_id: entityType === "contact" ? entityId ?? null : null,
        lead_id: entityType === "lead" ? entityId ?? null : null,
        metadata: {
          dispatch: BROWSER_DISPATCH,
          ...(pauseState === "soft" ? { contact_pause_confirmed: true } : {}),
          entity_type: entityType,
          entity_id: entityId ?? null,
          entity_name: entityName ?? null,
          template_name: selectedTemplate?.name ?? null,
        },
      });
    } catch {
      return; /* erro já mostrado pelo hook; nada foi agendado */
    }
    onOpenChange(false);
  };

  /** Regista o envio local (queue, etc.). Nunca repete o envio real. */
  const recordSent = async (text: string, via: WhatsAppSendChannel) => {
    setRecording(true);
    try {
      await onSent?.({ message: text, channel: via, linkIncluded: linkIncludedIn(text) });
      onOpenChange(false);
    } catch (e) {
      toast.error("Envio feito, mas não foi possível registá-lo", {
        description: e instanceof Error ? e.message : "Tente registar novamente",
      });
    } finally {
      setRecording(false);
    }
  };

  const handleSend = async () => {
    if (!normalized || !canSend) return;
    if (assistedOnly && channel !== "link") return;
    if (isContactPaused(contactPause) && !(await pauseConfirm.confirm())) return;
    const text = finalText.trim();
    if (channel === "link") {
      // Abrir o WhatsApp não é envio: nada é registado até «Já enviei».
      const links = buildWhatsAppLinks(normalized);
      const base = isMobileDevice() ? links.universal : links.web;
      window.open(`${base}${base.includes("?") ? "&" : "?"}text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
      setSentText(text);
      setPhase("opened");
      return;
    }
    try {
      await send.mutateAsync({
        channel,
        message: text,
        phone: normalized,
        entityType,
        entityId,
        entityName,
        conversationId: conversation?.id ?? null,
        templateName: selectedTemplate?.name ?? null,
      });
    } catch {
      return; /* erro já reportado no hook; nada foi enviado */
    }
    setSentText(text);
    setPhase("provider_sent");
    await recordSent(text, channel);
  };

  /**
   * Envio assistido: primeiro o registo da fila (onSent), depois a atividade
   * `message_sent`. Se só a atividade falhar, nada é repetido nem duplicado.
   */
  const handleConfirmAssisted = async () => {
    if (phase !== "opened" || channel !== "link" || !normalized || recording) return;
    const text = composeMessageWithLink(sentText, requiredLink ?? null);
    setRecording(true);
    try {
      await onSent?.({ message: text, channel: "link", linkIncluded: linkIncludedIn(text) });
    } catch (e) {
      setRecording(false);
      toast.error("Não foi possível registar o envio", {
        description: e instanceof Error ? e.message : "Tente novamente",
      });
      return;
    }
    try {
      await send.mutateAsync({
        channel: "link",
        message: text,
        phone: normalized,
        entityType,
        entityId,
        entityName,
        conversationId: conversation?.id ?? null,
        templateName: selectedTemplate?.name ?? null,
      });
    } catch {
      toast.warning("Envio registado; a nota na cronologia não foi gravada.");
    } finally {
      setRecording(false);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {pauseConfirm.dialog}
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-4 w-4 text-emerald-600" />
            Enviar WhatsApp
          </DialogTitle>
          <DialogDescription>
            {entityName ? `${entityName} · ` : ""}
            {normalized ? `+${normalized}` : "Sem número válido"}
          </DialogDescription>
        </DialogHeader>
        <ContactPauseBanner pause={contactPause} />
        {channel === "pro" && <WhatsAppSendPauseBanner />}

        {!normalized ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>Este registo não tem um número de telefone válido.</AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4">
            {suggestions.length > 0 && (
              <div className="space-y-1.5">
                <Label>Sugestões</Label>
                <div className="flex flex-wrap gap-1" role="group" aria-label="Mensagens sugeridas">
                  {suggestions.map((sg) => (
                    <Button
                      key={sg.label}
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-7 text-xs"
                      disabled={phase === "provider_sent"}
                      onClick={() => updateMessage(sg.text)}
                    >
                      {sg.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {activeTemplates.length > 0 && (
              <div className="space-y-1.5">
                <Label>Template</Label>
                <Select value={templateId} onValueChange={applyTemplate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sem template" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem template</SelectItem>
                    {activeTemplates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="wa-message">Mensagem</Label>
              <div className="flex flex-wrap gap-1" role="group" aria-label="Respostas rápidas a objeções">
                {OBJECTION_REPLIES.map((o) => (
                  <Button
                    key={o.key}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    disabled={phase === "provider_sent"}
                    onClick={() => updateMessage(fillObjectionReply(o.template, entityName))}
                  >
                    {o.label}
                  </Button>
                ))}
              </div>
              <Textarea
                id="wa-message"
                value={message}
                onChange={(e) => updateMessage(e.target.value)}
                readOnly={phase === "provider_sent"}
                rows={6}
                maxLength={WHATSAPP_MESSAGE_MAX_LENGTH + 200}
                placeholder="Escreva a mensagem…"
              />
              <div className={`text-xs ${tooLong ? "text-destructive" : "text-muted-foreground"}`}>
                {finalText.length}/{WHATSAPP_MESSAGE_MAX_LENGTH} caracteres
              </div>
              {requiredLink && (
                <p className="text-xs text-muted-foreground break-all">
                  A ligação partilhada é incluída automaticamente uma vez no texto final: {requiredLink}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Canal de envio</Label>
              <RadioGroup
                value={channel}
                onValueChange={(v) => {
                  // Depois de abrir (ou enviar), o canal fica fixo até confirmar/cancelar.
                  if (phase !== "compose") return;
                  setChannel(v as WhatsAppSendChannel);
                }}
                disabled={phase !== "compose"}
                className="space-y-2"
              >
                {!assistedOnly && (
                <ChannelOption
                  value="pro"
                  disabled={!proAvailable || loadingInstance}
                  title="FastCRM WhatsApp"
                  hint={
                    proAvailable
                      ? "Envio direto pelo canal do workspace; fica na conversa do Inbox."
                      : "Sem canal WhatsApp ativo neste workspace."
                  }
                />
                )}
                <ChannelOption
                  value="link"
                  title="Abrir no WhatsApp"
                  hint="Abre o WhatsApp com o texto pré-preenchido. Sem confirmação de entrega."
                />
              </RadioGroup>
              {assistedOnly && (
                <p className="text-xs text-muted-foreground">
                  Na prospeção só está disponível o envio assistido: abre o WhatsApp e confirme com «Já enviei». O envio direto fica bloqueado até existir verificação de consentimento no servidor.
                </p>
              )}
              {channel === "pro" && proAvailable && preview.isError && (
                <p className="text-xs text-muted-foreground" role="status">Não foi possível ler os limites de envio deste número.</p>
              )}
              {channel === "pro" && sendNotice && (
                <div role="status" className={`rounded-lg border p-3 text-sm ${sendNotice.tone === "info" ? "text-muted-foreground" : sendNotice.tone === "blocked" ? "border-destructive/50 text-destructive" : "border-amber-500/60 bg-amber-50 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100"}`}>
                  <p className="break-words">{sendNotice.text}</p>
                  {freeSlot && !scheduling && (
                    <Button type="button" variant="outline" size="sm" className="mt-2 gap-1.5" onClick={scheduleAtFreeSlot}>
                      <CalendarClock className="h-4 w-4" /> Agendar para {describeScheduleSlot(lisbonDateTimeToIso(freeSlot.date, freeSlot.time) ?? "")}
                    </Button>
                  )}
                </div>
              )}
              {canSchedule && (
                <div className="space-y-2 rounded-lg border p-3">
                  <Label>Quando enviar</Label>
                  <RadioGroup value={when} onValueChange={(v) => chooseWhen(v as "now" | "later")} className="flex flex-wrap gap-4">
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <RadioGroupItem id="wa-when-now" value="now" /> Agora
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <RadioGroupItem id="wa-when-later" value="later" /> Agendar
                    </label>
                  </RadioGroup>
                  {scheduling && (
                    <>
                      <div className="flex flex-wrap items-end gap-2">
                        <div className="space-y-1">
                          <Label htmlFor="wa-schedule-date" className="text-xs">Dia</Label>
                          <Input id="wa-schedule-date" type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} className="w-40" />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="wa-schedule-time" className="text-xs">Hora (Lisboa)</Label>
                          <Input id="wa-schedule-time" type="time" min="08:00" max="22:00" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} className="w-28" />
                        </div>
                      </div>
                      {scheduleProblem ? (
                        <p className="text-xs text-destructive" role="alert">{scheduleProblem}</p>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          A mensagem sai à hora marcada desde que tenha o FastCRM aberto. Se o abrir mais tarde, sai nesse momento (entre as 8h00 e as 22h00, até um dia depois).
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
              {scheduledForThisNumber.length > 0 && (
                <div className="space-y-1 rounded-lg border border-dashed p-3">
                  <p className="text-xs font-medium">Já agendado para este número</p>
                  {scheduledForThisNumber.slice(0, 3).map((m) => (
                    <div key={m.id} className="flex items-start justify-between gap-2 text-xs text-muted-foreground">
                      <span className="min-w-0">
                        <span className="font-medium text-foreground">{describeScheduleSlot(m.scheduled_at)}</span>
                        {" · "}
                        <span className="break-words">{m.body.length > 90 ? `${m.body.slice(0, 90)}…` : m.body}</span>
                      </span>
                      <Button type="button" variant="ghost" size="sm" className="h-6 shrink-0 px-2 text-xs"
                        disabled={cancelScheduled.isPending} onClick={() => cancelScheduled.mutate(m.id)}>
                        Cancelar
                      </Button>
                    </div>
                  ))}
                  {scheduledForThisNumber.length > 3 && (
                    <Link to="/dashboard/whatsapp-pro/scheduled" className="text-xs underline">Ver todas as agendadas</Link>
                  )}
                </div>
              )}
              {!assistedOnly && !proAvailable && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="flex flex-wrap items-center gap-1">
                    Nenhum canal ligado neste workspace.
                    <Link to="/dashboard/settings?tab=integrations" className="inline-flex items-center gap-1 underline">
                      Configurar integrações <ExternalLink className="h-3 w-3" />
                    </Link>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </div>
        )}

        {mediaNotice && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">{mediaNotice}</AlertDescription>
          </Alert>
        )}
        {phase === "opened" && (
          <Alert role="status">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              WhatsApp aberto com a mensagem preparada. Ainda não foi registado nenhum envio: envie no WhatsApp e confirme com «Já enviei».
            </AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          {phase === "compose" && scheduling && (
            <Button onClick={handleSchedule} disabled={!canSend || !!scheduleProblem || schedule.isPending} className="gap-2">
              {schedule.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarClock className="h-4 w-4" />}
              Agendar
            </Button>
          )}
          {phase === "compose" && !scheduling && (
            <Button onClick={handleSend} disabled={!canSend} className="gap-2">
              {send.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {channel === "link" ? "Abrir no WhatsApp" : "Enviar"}
            </Button>
          )}
          {phase === "opened" && channel === "link" && (
            <Button onClick={handleConfirmAssisted} disabled={recording} className="gap-2">
              {recording && <Loader2 className="h-4 w-4 animate-spin" />}
              Já enviei
            </Button>
          )}
          {phase === "provider_sent" && (
            <Button onClick={() => recordSent(sentText, channel)} disabled={recording} className="gap-2">
              {recording && <Loader2 className="h-4 w-4 animate-spin" />}
              Registar novamente (sem reenviar)
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChannelOption({
  value,
  title,
  hint,
  disabled,
}: {
  value: WhatsAppSendChannel;
  title: string;
  hint: string;
  disabled?: boolean | undefined;
}) {
  return (
    <label
      htmlFor={`wa-channel-${value}`}
      className={`flex items-start gap-3 rounded-md border p-3 ${disabled ? "opacity-60" : "cursor-pointer hover:bg-muted/40"}`}
    >
      <RadioGroupItem id={`wa-channel-${value}`} value={value} disabled={disabled} className="mt-1" />
      <div className="space-y-0.5">
        <div className="flex items-center gap-2 text-sm font-medium">
          {title}
          {disabled && <Badge variant="outline">Indisponível</Badge>}
        </div>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </label>
  );
}
