import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown, Download } from "lucide-react";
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

const SECTIONS: { key: keyof SyncSummary["details"]; label: string }[] = [
  { key: "price_raises", label: "Preço subido" },
  { key: "cost_changes", label: "Custo alterado" },
  { key: "out_of_stock", label: "Esgotou" },
  { key: "back_in_stock", label: "Voltou a ter stock" },
  { key: "left_feed", label: "Saiu do feed" },
  { key: "new_products", label: "Produto novo" },
];

const NOTE_PT: Record<string, string> = {
  margem_minima: "abaixo da margem mínima de 15%",
  abaixo_do_custo: "abaixo do custo",
  sem_preco: "sem preço",
};

const csvCell = (v: unknown) => {
  const text = v == null ? "" : typeof v === "number" ? String(v).replace(".", ",") : String(STOCK_PT[String(v)] ?? v);
  return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Lista completa de uma corrida em CSV (separador «;», para abrir no Excel em português). */
function summaryCsv(summary: SyncSummary): string {
  const rows = [["Alteração", "SKU", "Nome", "Publicado na loja", "Antes", "Depois", "Nota"]];
  for (const { key, label } of SECTIONS) {
    for (const l of summary.details[key] ?? []) {
      rows.push([label, l.sku, l.name ?? "", l.published ? "sim" : "não", l.from, l.to, NOTE_PT[l.note ?? ""] ?? l.note ?? ""].map(csvCell) as string[]);
    }
  }
  return "\uFEFF" + rows.map((r) => r.join(";")).join("\r\n");
}

function downloadCsv(summary: SyncSummary, startedAt?: string) {
  const blob = new Blob([summaryCsv(summary)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `sincronizacao-${(startedAt ?? new Date().toISOString()).slice(0, 16).replace(/[:T]/g, "-")}${summary.dry_run ? "-simulacao" : ""}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Resumo de uma corrida da sincronização diária, no histórico do feed. */
export function SupplierFeedLogSummary({ summary, startedAt }: { summary: SyncSummary; startedAt?: string | undefined }) {
  const [open, setOpen] = useState(false);
  const d = summary.details;
  return (
    <div className="mt-2 space-y-0.5">
      {summary.dry_run && <p className="font-medium text-amber-600">Simulação: nada foi gravado.</p>}
      {summaryHeadline(summary).map((line) => (
        <p key={line}>{line}</p>
      ))}
      <div className="flex gap-3">
        <Button variant="ghost" size="sm" className="p-0 h-auto text-xs" onClick={() => setOpen((v) => !v)}>
          <ChevronDown className={`h-3 w-3 mr-1 transition-transform ${open ? "rotate-180" : ""}`} />
          {open ? "Esconder detalhe" : "Ver detalhe"}
        </Button>
        <Button variant="ghost" size="sm" className="p-0 h-auto text-xs" onClick={() => downloadCsv(summary, startedAt)}>
          <Download className="h-3 w-3 mr-1" />
          Descarregar lista completa (CSV)
        </Button>
      </div>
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
