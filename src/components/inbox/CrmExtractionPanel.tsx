import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Building2,
  Check,
  ChevronDown,
  Loader2,
  Pencil,
  Settings2,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  useAnalyzeForCrm,
  useCrmExtractionSettings,
  useCrmExtractionSuggestions,
  useDecideCrmSuggestion,
  useSaveCrmExtractionSettings,
} from "@/hooks/useCrmExtraction";
import {
  FIELD_LABEL,
  KIND_LABEL,
  actionLabel,
  basisLabel,
  blockedReason,
  confidenceLabel,
  sourceLabel,
  type ExtractionKind,
  type ExtractionSuggestion,
} from "@/lib/inbox/crmExtraction";

export interface PanelMessage {
  id: string;
  direction: string;
  content: string | null;
  sent_at: string;
  metadata?: unknown;
}

interface Props {
  conversationId: string;
  workspaceId: string | undefined;
  isGroup: boolean;
  messages: PanelMessage[] | undefined;
}

const KINDS: ExtractionKind[] = ["company", "contact", "opportunity", "task"];

function senderOf(m: PanelMessage): string {
  const meta = (m.metadata ?? {}) as Record<string, unknown>;
  const n =
    typeof meta["participant_name"] === "string"
      ? meta["participant_name"]
      : "";
  return n && !/\d{5,}/.test(n) ? (n.split(/\s+/)[0] ?? n) : "Mensagem";
}

/**
 * «Sugestões para o CRM»: a pessoa escolhe uma mensagem, o servidor propõe registos e cada
 * proposta é aceite, editada ou rejeitada aqui. Nada é gravado no CRM sem um clique em Aceitar.
 */
export function CrmExtractionPanel({
  conversationId,
  workspaceId,
  isGroup,
  messages,
}: Props) {
  const candidates = useMemo(
    () =>
      (messages ?? [])
        .filter(
          (m) =>
            m.direction === "inbound" && (m.content ?? "").trim().length >= 3,
        )
        .slice(-10)
        .reverse(),
    [messages],
  );
  const [picked, setPicked] = useState<string | null>(null);
  const messageId = picked ?? candidates[0]?.id ?? null;

  const { data: suggestions = [], isLoading } =
    useCrmExtractionSuggestions(conversationId);
  const analyze = useAnalyzeForCrm(conversationId);
  const pending = suggestions.filter((s) => s.status === "pending");
  const decided = suggestions
    .filter((s) => s.status !== "pending")
    .slice(0, 10);

  const run = () => {
    if (!messageId) return;
    analyze.mutate(messageId, {
      onSuccess: (d) =>
        toast.success(
          d?.suggestions?.length
            ? `${d.suggestions.length} sugestão(ões) para rever.`
            : "Nada de útil para o CRM nesta mensagem.",
        ),
      onError: (e) =>
        toast.error(
          e instanceof Error ? e.message : "Não foi possível analisar.",
        ),
    });
  };

  return (
    <div className="relative mb-4 rounded-lg border p-3 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium flex items-center gap-1.5">
            <Building2 className="w-4 h-4" /> Sugestões para o CRM
          </p>
          <p className="text-xs text-muted-foreground">
            A IA propõe; nada é gravado sem a sua confirmação e nenhuma mensagem
            é enviada.
          </p>
        </div>
        <ExtractionSettings workspaceId={workspaceId} />
      </div>

      {candidates.length > 0 ? (
        <div className="flex gap-2">
          <Select value={messageId ?? undefined} onValueChange={setPicked}>
            <SelectTrigger className="h-8 text-xs flex-1 min-w-0">
              <SelectValue placeholder="Escolha a mensagem" />
            </SelectTrigger>
            <SelectContent>
              {candidates.map((m) => (
                <SelectItem key={m.id} value={m.id} className="text-xs">
                  {isGroup ? `${senderOf(m)}: ` : ""}
                  {(m.content ?? "").slice(0, 60)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="h-8 gap-1"
            onClick={run}
            disabled={!messageId || analyze.isPending}
          >
            {analyze.isPending ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Sparkles className="w-3 h-3" />
            )}
            Analisar
          </Button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Sem mensagens recebidas com texto para analisar.
        </p>
      )}

      {isLoading ? null : pending.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Sem sugestões por rever.
        </p>
      ) : (
        <div className="space-y-2">
          {pending.map((s) => (
            <SuggestionCard
              key={s.id}
              s={s}
              all={suggestions}
              conversationId={conversationId}
            />
          ))}
        </div>
      )}

      {decided.length > 0 && (
        <Collapsible>
          <CollapsibleTrigger className="text-xs text-muted-foreground flex items-center gap-1">
            <ChevronDown className="w-3 h-3" /> Decididas ({decided.length})
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 space-y-1">
            {decided.map((s) => (
              <p key={s.id} className="text-xs text-muted-foreground">
                {s.status === "accepted" ? "Aceite" : "Rejeitada"}
                {s.edited ? " com edições" : ""} · {KIND_LABEL[s.kind]} ·{" "}
                {s.target_name ??
                  String(Object.values(s.proposed)[0]?.value ?? "")}
              </p>
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}

function SuggestionCard({
  s,
  all,
  conversationId,
}: {
  s: ExtractionSuggestion;
  all: ExtractionSuggestion[];
  conversationId: string;
}) {
  const decide = useDecideCrmSuggestion(conversationId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(s.proposed).map(([k, v]) => [k, String(v.value)]),
    ),
  );
  const conf = confidenceLabel(s.confidence);
  const blocked = blockedReason(s, all);
  const canEdit = s.action !== "link";

  const submit = (decision: "accept" | "reject") => {
    const edits =
      decision === "accept" && editing
        ? Object.fromEntries(
            Object.entries(draft).filter(
              ([k, v]) => String(s.proposed[k]?.value ?? "") !== v,
            ),
          )
        : undefined;
    decide.mutate(
      { suggestionId: s.id, decision, edits },
      {
        onSuccess: (d) => {
          if (decision === "reject")
            toast.success("Sugestão rejeitada. Nada foi gravado.");
          else
            toast.success(
              d?.skipped?.length
                ? `Gravado. Campos já preenchidos não foram alterados: ${d.skipped.map((f: string) => FIELD_LABEL[f] ?? f).join(", ")}.`
                : "Gravado no CRM.",
            );
        },
        onError: (e) =>
          toast.error(
            e instanceof Error ? e.message : "Não foi possível gravar.",
          ),
      },
    );
  };

  return (
    <div
      className={cn(
        "rounded-md border p-2.5 space-y-2",
        s.low_confidence && "border-amber-500/50",
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="secondary" className="text-[10px]">
          {KIND_LABEL[s.kind]}
        </Badge>
        <span className="text-xs font-medium">{actionLabel(s)}</span>
        <Badge
          variant="outline"
          className={cn(
            "text-[10px]",
            conf.tone === "low" && "border-amber-500 text-amber-600",
          )}
        >
          {conf.text}
        </Badge>
        {s.mention_only && (
          <Badge
            variant="outline"
            className="text-[10px] border-amber-500 text-amber-600"
          >
            Menção isolada
          </Badge>
        )}
      </div>

      {s.target_id && (
        <p className="text-[11px] text-muted-foreground">
          Já existe no CRM (
          {s.matched_by === "phone" ? "pelo telefone" : "pelo nome"}):{" "}
          {s.target_name}.{" "}
          {s.action === "update"
            ? "Só são propostos campos vazios."
            : "A mensagem fica associada a este registo."}
        </p>
      )}

      <dl className="space-y-1">
        {Object.entries(s.proposed).map(([k, v]) => (
          <div key={k} className="flex items-center gap-2 text-xs">
            <dt className="w-24 shrink-0 text-muted-foreground">
              {FIELD_LABEL[k] ?? k}
            </dt>
            <dd className="flex-1 min-w-0 flex items-center gap-1.5">
              {editing && canEdit ? (
                <Input
                  className="h-7 text-xs"
                  value={draft[k] ?? ""}
                  onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
                />
              ) : (
                <span className="truncate">{String(v.value)}</span>
              )}
              {basisLabel(v.basis) && (
                <Badge variant="outline" className="text-[10px] shrink-0">
                  {basisLabel(v.basis)}
                </Badge>
              )}
            </dd>
          </div>
        ))}
      </dl>

      <p className="text-[11px]">
        <span className="text-muted-foreground">Motivo: </span>
        {s.reason}
      </p>
      <div className="text-[11px] text-muted-foreground border-l-2 pl-2">
        <p>{sourceLabel(s.source)}</p>
        {s.source.excerpt && <p className="italic">«{s.source.excerpt}»</p>}
      </div>

      {blocked && <p className="text-[11px] text-amber-600">{blocked}</p>}

      <div className="flex gap-1.5">
        <Button
          size="sm"
          className="h-7 gap-1 text-xs"
          disabled={decide.isPending || !!blocked}
          onClick={() => submit("accept")}
        >
          {decide.isPending ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Check className="w-3 h-3" />
          )}
          {editing ? "Gravar edição" : "Aceitar"}
        </Button>
        {canEdit && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 text-xs"
            disabled={decide.isPending}
            onClick={() => setEditing(!editing)}
          >
            <Pencil className="w-3 h-3" />{" "}
            {editing ? "Cancelar edição" : "Editar"}
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          className="h-7 gap-1 text-xs"
          disabled={decide.isPending}
          onClick={() => submit("reject")}
        >
          <X className="w-3 h-3" /> Rejeitar
        </Button>
      </div>
    </div>
  );
}

function ExtractionSettings({
  workspaceId,
}: {
  workspaceId: string | undefined;
}) {
  const { data } = useCrmExtractionSettings(workspaceId);
  const save = useSaveCrmExtractionSettings(workspaceId);
  const types = data?.entity_types ?? KINDS;
  const persist = (patch: Record<string, unknown>) =>
    save.mutate(patch, {
      onError: (e) =>
        toast.error(
          e instanceof Error ? e.message : "Não foi possível gravar.",
        ),
    });

  return (
    <Collapsible>
      <CollapsibleTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7"
          title="Definições do workspace"
        >
          <Settings2 className="w-4 h-4" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="absolute right-3 z-10 mt-1 w-64 rounded-md border bg-popover p-3 shadow-md space-y-2">
        <p className="text-xs font-medium">Definições do workspace</p>
        <label className="flex items-center justify-between text-xs">
          Extração ligada
          <Switch
            checked={!!data?.enabled}
            onCheckedChange={(v) => persist({ enabled: v })}
          />
        </label>
        <label className="flex items-center justify-between text-xs">
          Analisar grupos
          <Switch
            checked={data?.include_groups ?? true}
            onCheckedChange={(v) => persist({ include_groups: v })}
          />
        </label>
        <p className="text-[11px] text-muted-foreground">Identificar:</p>
        {KINDS.map((k) => (
          <label key={k} className="flex items-center gap-2 text-xs">
            <Checkbox
              checked={types.includes(k)}
              onCheckedChange={(v) =>
                persist({
                  entity_types: v
                    ? [...new Set([...types, k])]
                    : types.filter((t) => t !== k),
                })
              }
            />
            {KIND_LABEL[k]}
          </label>
        ))}
        <p className="text-[11px] text-muted-foreground">
          Só gestores e administradores podem alterar. Canal: WhatsApp.
        </p>
      </CollapsibleContent>
    </Collapsible>
  );
}
