import { Fragment, useMemo, useState } from "react";
import {
  ChevronDown,
  ExternalLink,
  Loader2,
  MessageCircle,
  Phone,
  PhoneCall,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/lib/router-compat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScheduleAppointmentDialog } from "@/components/whatsapp-pro/ScheduleAppointmentDialog";
import {
  useCallQueue,
  useRegisterCallResult,
  type CallQueueRow,
} from "@/hooks/useCallQueue";
import { cn } from "@/lib/utils";
import {
  dueLabel,
  toDateTimeLocalValue,
  whenOptions,
} from "@/lib/leads/nextStep";
import {
  CALL_PRIORITY_LABEL,
  CALL_RESULT_LABEL,
  CALL_RESULTS,
  callResultEffects,
  callResultWarning,
  formatPhone,
  matchesCallFilter,
  telHref,
  whatsappHref,
  type CallFilter,
  type CallPriority,
  type CallResult,
} from "@/lib/tasks/callQueue";

const PRIORITY_STYLE: Record<CallPriority, string> = {
  A: "bg-destructive/10 text-destructive border-destructive/30",
  B: "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-400",
  C: "bg-muted text-muted-foreground border-border",
};

const FILTERS: { id: CallFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "overdue", label: "Em atraso" },
  { id: "today", label: "Hoje" },
];

const fmtDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "2-digit",
      })
    : "—";

interface Pending {
  row: CallQueueRow;
  result: CallResult;
}

/** Tarefas → Chamadas: lista de chamadas do dia com registo do resultado num clique. */
export function CallQueueView() {
  const { data: rows = [], isLoading, isError, refetch } = useCallQueue();
  const registerCall = useRegisterCallResult();
  const [filter, setFilter] = useState<CallFilter>("all");
  const [priority, setPriority] = useState<CallPriority | "all">("all");
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [note, setNote] = useState("");
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [answered, setAnswered] = useState(0);
  const [booking, setBooking] = useState<CallQueueRow | null>(null);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    return rows.filter(
      (r) =>
        !doneIds.includes(r.task.id) &&
        matchesCallFilter(r.task, filter) &&
        (priority === "all" || r.priority === priority) &&
        (!q ||
          r.lead.name.toLowerCase().includes(q) ||
          (qDigits.length >= 3 &&
            (r.lead.phone ?? "").replace(/\D/g, "").includes(qDigits))),
    );
  }, [rows, doneIds, filter, priority, search]);

  const counts = useMemo(() => {
    const open = rows.filter((r) => !doneIds.includes(r.task.id));
    return {
      total: open.length,
      A: open.filter((r) => r.priority === "A").length,
      B: open.filter((r) => r.priority === "B").length,
      C: open.filter((r) => r.priority === "C").length,
    };
  }, [rows, doneIds]);

  const choose = (row: CallQueueRow, result: CallResult) => {
    setPending({ row, result });
    setNote("");
    setWhen(toDateTimeLocalValue(whenOptions(new Date())[0]!.at));
  };

  const needsWhen = pending
    ? callResultEffects(pending.result, pending.row.inSequence).reschedule
    : false;
  const warning = pending
    ? callResultWarning(pending.result, pending.row.inSequence)
    : null;

  const confirm = async (at?: Date) => {
    if (!pending) return;
    setBusy(true);
    try {
      const out = await registerCall({
        row: pending.row,
        result: pending.result,
        note,
        rescheduleAt: needsWhen ? (at ?? new Date(when)) : undefined,
      });
      setDoneIds((ids) => [...ids, pending.row.task.id]);
      if (
        pending.result === "interested" ||
        pending.result === "book_demo" ||
        pending.result === "not_interested"
      )
        setAnswered((n) => n + 1);
      toast.success(out.message);
      if (out.openBooking) setBooking(pending.row);
      setPending(null);
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Não foi possível registar a chamada",
      );
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 space-y-3">
        <p className="text-sm">
          Não foi possível carregar a lista de chamadas.
        </p>
        <Button size="sm" variant="outline" onClick={() => refetch()}>
          Tentar de novo
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Contadores */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          { label: "Por fazer", value: counts.total },
          { label: "Prioridade A", value: counts.A },
          { label: "Prioridade B", value: counts.B },
          { label: "Prioridade C", value: counts.C },
          {
            label: "Feitas agora",
            value: `${doneIds.length}${doneIds.length ? ` · ${answered} atendidas` : ""}`,
          },
        ].map((c) => (
          <div key={c.label} className="rounded-lg border bg-card p-3">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="text-lg font-semibold tabular-nums">{c.value}</p>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border p-0.5">
          {FILTERS.map((f) => (
            <Button
              key={f.id}
              size="sm"
              variant={filter === f.id ? "secondary" : "ghost"}
              className="h-8"
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </Button>
          ))}
        </div>
        <div className="flex rounded-lg border p-0.5">
          {(["all", "A", "B", "C"] as const).map((p) => (
            <Button
              key={p}
              size="sm"
              variant={priority === p ? "secondary" : "ghost"}
              className="h-8"
              onClick={() => setPriority(p)}
            >
              {p === "all" ? "A/B/C" : p}
            </Button>
          ))}
        </div>
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Procurar nome ou telefone"
            className="h-9 pl-8"
            aria-label="Procurar nome ou telefone"
          />
        </div>
      </div>

      {/* Lista */}
      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center space-y-1">
          <PhoneCall className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium">
            {rows.length === 0
              ? "Não há chamadas para hoje."
              : "Nenhuma chamada corresponde aos filtros."}
          </p>
          <p className="text-xs text-muted-foreground">
            Aqui aparecem as tarefas de chamada de hoje e as que estão em
            atraso.
          </p>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {visible.map((row) => {
            const tel = telHref(row.lead.phone);
            const wa = whatsappHref(row.lead.phone);
            const due = dueLabel(row.task.due_at, new Date());
            return (
              <li
                key={row.task.id}
                className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Badge
                    variant="outline"
                    className={cn(
                      "mt-0.5 shrink-0 font-semibold",
                      PRIORITY_STYLE[row.priority],
                    )}
                    title={CALL_PRIORITY_LABEL[row.priority]}
                  >
                    {row.priority}
                  </Badge>
                  <div className="min-w-0 space-y-0.5">
                    <Link
                      to={`/dashboard/leads/${row.lead.id}`}
                      className="flex items-center gap-1 truncate text-sm font-semibold hover:underline"
                    >
                      {row.lead.name}
                      <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {row.sequenceName
                        ? `${row.sequenceName}${row.stepNumber ? ` · Passo ${row.stepNumber} de ${row.stepTotal}` : ""}`
                        : row.task.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      1.º contacto {fmtDate(row.lead.first_contacted_at)} ·
                      último {fmtDate(row.lead.last_contact_at)}
                      {due && (
                        <span className={cn(due.overdue && "text-destructive")}>
                          {" "}
                          ·{" "}
                          {due.overdue
                            ? due.text.replace(/^.* · /, "")
                            : due.text}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  {tel ? (
                    <Button asChild size="sm" className="h-10 gap-1.5 sm:h-9">
                      <a href={tel}>
                        <Phone className="h-4 w-4" />
                        {formatPhone(row.lead.phone)}
                      </a>
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Sem telefone
                    </span>
                  )}
                  {wa && (
                    <Button
                      asChild
                      size="sm"
                      variant="ghost"
                      className="h-10 w-10 p-0 sm:h-9 sm:w-9"
                      title="Abrir no WhatsApp"
                    >
                      <a
                        href={wa}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Abrir no WhatsApp"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-10 gap-1 sm:h-9"
                      >
                        Resultado
                        <ChevronDown className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {CALL_RESULTS.map((r, i) => (
                        <Fragment key={r}>
                          {i === 3 && <DropdownMenuSeparator />}
                          <DropdownMenuItem onClick={() => choose(row, r)}>
                            {CALL_RESULT_LABEL[r]}
                          </DropdownMenuItem>
                        </Fragment>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Confirmação do resultado */}
      <Dialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open && !busy) setPending(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pending ? CALL_RESULT_LABEL[pending.result] : ""}
            </DialogTitle>
            <DialogDescription>{pending?.row.lead.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {warning && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs">
                {warning}
              </p>
            )}
            {needsWhen && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  Quando volta a ligar?
                </p>
                <div className="flex flex-wrap gap-2">
                  {whenOptions(new Date()).map((o) => (
                    <Button
                      key={o.id}
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => confirm(o.at)}
                    >
                      {o.label}
                    </Button>
                  ))}
                </div>
                <Input
                  type="datetime-local"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                  className="h-9 w-auto"
                  aria-label="Dia e hora da próxima chamada"
                />
              </div>
            )}
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Nota (opcional)"
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => setPending(null)}
            >
              Cancelar
            </Button>
            <Button
              disabled={busy || (needsWhen && !when)}
              onClick={() => confirm()}
            >
              {busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Registar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {booking && (
        <ScheduleAppointmentDialog
          open={!!booking}
          onOpenChange={(open) => {
            if (!open) setBooking(null);
          }}
          leadId={booking.lead.id}
          contactName={booking.lead.name}
          contactPhone={booking.lead.phone}
          prefill={{
            type: "demo",
            title: `Demonstração — ${booking.lead.name}`,
          }}
          onCreated={() => setBooking(null)}
        />
      )}
    </div>
  );
}
