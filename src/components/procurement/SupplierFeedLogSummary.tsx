import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import { summaryHeadline, type SummaryLine, type SyncSummary } from "@/lib/procurement/supplierFeedDailySync";

const STOCK_PT: Record<string, string> = {
  available: "disponível",
  limited: "limitado",
  out_of_stock: "esgotado",
  backorder: "por encomenda",
};

const eur = (v: SummaryLine["from"]) =>
  typeof v === "number" ? v.toLocaleString("pt-PT", { style: "currency", currency: "EUR" }) : v == null ? "—" : String(v);

type Kind = "stock" | "eur" | "plain";

/** Linhas mostradas por secção no ecrã (o resumo guarda a lista completa). */
const UI_LIMIT = 500;

function Section({ title, lines, total, kind }: { title: string; lines: SummaryLine[]; total: number; kind: Kind }) {
  if (!total) return null;
  return (
    <div className="mt-2">
      <p className="font-medium">
        {title} ({total})
      </p>
      <ul className="mt-1 space-y-0.5 max-h-48 overflow-auto">
        {lines.slice(0, UI_LIMIT).map((l, i) => (
          <li key={`${l.sku}-${i}`} className="flex gap-2">
            <span className="font-mono shrink-0">{l.sku}</span>
            <span className="truncate text-muted-foreground">
              {l.name}
              {l.published === false ? " (não publicado)" : ""}
            </span>
            <span className="ml-auto shrink-0">
              {kind === "plain"
                ? l.note
                : kind === "stock"
                  ? `${STOCK_PT[String(l.from)] ?? l.from ?? "—"} → ${STOCK_PT[String(l.to)] ?? l.to}`
                  : `${eur(l.from)} → ${eur(l.to)}`}
            </span>
          </li>
        ))}
      </ul>
      {total > Math.min(lines.length, UI_LIMIT) && (
        <p className="text-muted-foreground">… e mais {total - Math.min(lines.length, UI_LIMIT)}.</p>
      )}
    </div>
  );
}

/** Resumo de uma corrida da sincronização diária, no histórico do feed. */
export function SupplierFeedLogSummary({ summary }: { summary: SyncSummary }) {
  const [open, setOpen] = useState(false);
  const d = summary.details;
  return (
    <div className="mt-2 space-y-0.5">
      {summary.dry_run && <p className="font-medium text-amber-600">Simulação: nada foi gravado.</p>}
      {summaryHeadline(summary).map((line) => (
        <p key={line}>{line}</p>
      ))}
      <Button variant="ghost" size="sm" className="p-0 h-auto text-xs" onClick={() => setOpen((v) => !v)}>
        <ChevronDown className={`h-3 w-3 mr-1 transition-transform ${open ? "rotate-180" : ""}`} />
        {open ? "Esconder detalhe" : "Ver detalhe"}
      </Button>
      {open && (
        <div>
          <Section title="Esgotaram" lines={d.out_of_stock} total={summary.now_out_of_stock} kind="stock" />
          <Section title="Voltaram a ter stock" lines={d.back_in_stock} total={summary.back_in_stock} kind="stock" />
          <Section title="Preços subidos para a margem mínima" lines={d.price_raises} total={summary.price_raises} kind="eur" />
          <Section title="Custos alterados" lines={d.cost_changes} total={summary.cost_changes} kind="eur" />
          <Section title="Saíram do feed" lines={d.left_feed} total={summary.left_feed} kind="plain" />
          <Section title="Produtos novos (rascunho)" lines={d.new_products} total={summary.new_products} kind="plain" />
        </div>
      )}
    </div>
  );
}
