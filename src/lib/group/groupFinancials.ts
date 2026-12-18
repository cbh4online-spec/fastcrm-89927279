/**
 * Visão de grupo: soma a faturação de vários workspaces sem copiar dados.
 * Regras iguais às dos restantes relatórios: só documentos emitidos (enviado, pago, parcialmente pago,
 * em atraso), sem proformas nem orçamentos, e as notas de crédito abatem ao total.
 * "Faturado" é o valor sem IVA; "recebido" e "por receber" são valores com IVA, por serem o que entra em caixa.
 * A mesma fatura importada em mais de um workspace (ex.: o mesmo SAF-T em dois workspaces da mesma empresa)
 * conta uma só vez: identifica-se pelo ATCUD, depois pelo hash SAF-T, depois por NIF do emitente + número + data + valor.
 */
import { isCountableInvoice } from "@/lib/finance/rentalAttribution";

export interface GroupInvoice {
  id: string;
  workspace_id: string;
  status: string | null;
  document_type: string | null;
  client_name: string | null;
  client_tax_id: string | null;
  client_email: string | null;
  subtotal: number | string | null;
  total: number | string | null;
  amount_paid: number | string | null;
  issue_date: string;
  currency: string | null;
  invoice_number?: string | null | undefined;
  atcud?: string | null | undefined;
  saft_atcud?: string | null | undefined;
  saft_hash?: string | null | undefined;
}

export interface GroupWorkspaceRow {
  workspaceId: string;
  name: string;
  net: number;
  received: number;
  outstanding: number;
  invoices: number;
  clients: number;
  share: number;
}

export interface GroupClientRow {
  key: string;
  name: string;
  taxId: string | null;
  email: string | null;
  net: number;
  received: number;
  outstanding: number;
  invoices: number;
  lastInvoiceDate: string | null;
  workspaces: { workspaceId: string; name: string; net: number }[];
}

export interface GroupMonthRow {
  month: string; // "YYYY-MM"
  net: number;
  byWorkspace: Record<string, number>;
}

export interface GroupFinancials {
  totals: { net: number; received: number; outstanding: number; invoices: number; clients: number };
  byWorkspace: GroupWorkspaceRow[];
  byMonth: GroupMonthRow[];
  clients: GroupClientRow[];
  /** Faturação entre empresas do próprio grupo (cliente com o NIF de um dos workspaces incluídos). */
  internal: { net: number; invoices: number; excluded: boolean };
  /** Faturas noutra moeda que não EUR: ficam fora das somas. */
  otherCurrencyInvoices: number;
  /** Cópias da mesma fatura noutros workspaces, contadas uma só vez. */
  duplicates: { copies: number; net: number; pairs: string[] };
}

/** NIF genérico de "consumidor final" em Portugal: não identifica ninguém. */
const GENERIC_TAX_IDS = new Set(["999999990", "000000000"]);

export function normalizeTaxId(value: string | null | undefined): string | null {
  const raw = (value || "").replace(/[\s.\-/]/g, "").toUpperCase();
  if (!raw) return null;
  const digits = raw.replace(/^PT(?=\d{9}$)/, "");
  if (GENERIC_TAX_IDS.has(digits)) return null;
  return digits.length >= 5 ? digits : null;
}

const normText = (value: string | null | undefined) =>
  (value || "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Chave de unificação do cliente: NIF; sem NIF, o email; sem ambos, o nome dentro do próprio workspace
 * (dois clientes com o mesmo nome em workspaces diferentes não são juntados sem NIF nem email).
 */
export function groupClientKey(inv: Pick<GroupInvoice, "client_tax_id" | "client_email" | "client_name" | "workspace_id">): string {
  const taxId = normalizeTaxId(inv.client_tax_id);
  if (taxId) return `nif:${taxId}`;
  const email = normText(inv.client_email);
  if (email) return `email:${email}`;
  return `nome:${inv.workspace_id}:${normText(inv.client_name) || "sem-nome"}`;
}

const num = (value: number | string | null | undefined) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
};

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

const normCode = (value: string | null | undefined) => (value || "").toString().trim().toUpperCase().replace(/\s+/g, "");

/**
 * Identificador fiscal da fatura, igual em todas as cópias: ATCUD; sem ATCUD, o hash SAF-T;
 * sem ambos, NIF do emitente (o do workspace) + número + data + valor. Sem NIF do workspace,
 * a chave fica presa ao próprio workspace e nunca junta faturas de workspaces diferentes.
 */
export function invoiceFiscalKey(
  inv: Pick<GroupInvoice, "atcud" | "saft_atcud" | "saft_hash" | "invoice_number" | "issue_date" | "subtotal" | "workspace_id" | "id">,
  issuerTaxIds: Record<string, string | null | undefined> = {},
): string {
  const atcud = normCode(inv.atcud || inv.saft_atcud);
  if (atcud) return `atcud:${atcud}`;
  const hash = normCode(inv.saft_hash);
  if (hash) return `hash:${hash}`;
  const number = normCode(inv.invoice_number);
  if (!number) return `id:${inv.id}`;
  const issuer = normalizeTaxId(issuerTaxIds[inv.workspace_id]) ?? `ws:${inv.workspace_id}`;
  return `num:${issuer}|${number}|${inv.issue_date}|${num(inv.subtotal).toFixed(2)}`;
}

/**
 * Remove cópias da mesma fatura em workspaces diferentes. Fica a cópia de um workspace que não seja
 * `deprioritizeWorkspaceId` (o workspace que consolida), escolhida por ordem do nome do workspace.
 */
export function dedupeGroupInvoices(
  invoices: GroupInvoice[],
  options: { workspaceNames: Record<string, string>; issuerTaxIds?: Record<string, string | null | undefined> | undefined; deprioritizeWorkspaceId?: string | null | undefined },
): { invoices: GroupInvoice[]; copies: number; net: number; pairs: string[] } {
  const byKey = new Map<string, GroupInvoice[]>();
  for (const inv of invoices) {
    const key = invoiceFiscalKey(inv, options.issuerTaxIds);
    const list = byKey.get(key);
    if (list) list.push(inv);
    else byKey.set(key, [inv]);
  }
  const rank = (inv: GroupInvoice) =>
    `${inv.workspace_id === options.deprioritizeWorkspaceId ? 1 : 0}|${options.workspaceNames[inv.workspace_id] ?? inv.workspace_id}|${inv.id}`;
  const kept: GroupInvoice[] = [];
  let copies = 0;
  let net = 0;
  const pairs = new Set<string>();
  for (const list of byKey.values()) {
    if (list.length === 1) { kept.push(list[0]!); continue; }
    const sorted = [...list].sort((a, b) => (rank(a) < rank(b) ? -1 : 1));
    kept.push(sorted[0]!);
    for (const extra of sorted.slice(1)) {
      copies += 1;
      if (isCountableInvoice({ id: extra.id, status: extra.status, document_type: extra.document_type, client_name: extra.client_name, total: extra.total })) {
        net += (extra.document_type === "credit_note" ? -1 : 1) * num(extra.subtotal);
      }
    }
    const names = Array.from(new Set(list.map((i) => options.workspaceNames[i.workspace_id] ?? "Workspace"))).sort();
    if (names.length > 1) pairs.add(names.join(" e "));
  }
  return { invoices: kept, copies, net: round2(net), pairs: Array.from(pairs) };
}

export interface GroupFinancialsOptions {
  workspaceNames: Record<string, string>;
  /** NIF dos workspaces incluídos, para reconhecer faturação entre empresas do grupo. */
  groupTaxIds?: (string | null | undefined)[] | undefined;
  /** Quando verdadeiro, a faturação entre empresas do grupo não entra nas somas. */
  excludeInternal?: boolean | undefined;
  /** NIF de cada workspace (emitente), para reconhecer a mesma fatura em workspaces da mesma empresa. */
  issuerTaxIds?: Record<string, string | null | undefined> | undefined;
  /** Workspace que consolida: numa fatura repetida, fica a cópia do outro workspace. */
  deprioritizeWorkspaceId?: string | null | undefined;
}

export function computeGroupFinancials(allInvoices: GroupInvoice[], options: GroupFinancialsOptions): GroupFinancials {
  const { workspaceNames, excludeInternal = false } = options;
  const deduped = dedupeGroupInvoices(allInvoices, {
    workspaceNames, issuerTaxIds: options.issuerTaxIds, deprioritizeWorkspaceId: options.deprioritizeWorkspaceId,
  });
  const invoices = deduped.invoices;
  const groupTaxIds = new Set((options.groupTaxIds ?? []).map(normalizeTaxId).filter((v): v is string => !!v));

  const wsMap = new Map<string, { net: number; received: number; outstanding: number; invoices: number; clients: Set<string> }>();
  const clientMap = new Map<string, GroupClientRow & { wsNet: Map<string, number> }>();
  const monthMap = new Map<string, GroupMonthRow>();
  const internal = { net: 0, invoices: 0, excluded: excludeInternal };
  let otherCurrencyInvoices = 0;

  for (const inv of invoices) {
    if (!isCountableInvoice({ id: inv.id, status: inv.status, document_type: inv.document_type, client_name: inv.client_name, total: inv.total })) continue;
    if (inv.currency && inv.currency.toUpperCase() !== "EUR") { otherCurrencyInvoices++; continue; }

    const sign = inv.document_type === "credit_note" ? -1 : 1;
    const net = sign * num(inv.subtotal);
    const gross = sign * num(inv.total);
    const received = sign * num(inv.amount_paid);
    const outstanding = gross - received;

    const taxId = normalizeTaxId(inv.client_tax_id);
    if (taxId && groupTaxIds.has(taxId)) {
      internal.net += net;
      internal.invoices += 1;
      if (excludeInternal) continue;
    }

    const key = groupClientKey(inv);

    const ws = wsMap.get(inv.workspace_id) ?? { net: 0, received: 0, outstanding: 0, invoices: 0, clients: new Set<string>() };
    ws.net += net; ws.received += received; ws.outstanding += outstanding; ws.invoices += 1; ws.clients.add(key);
    wsMap.set(inv.workspace_id, ws);

    const client = clientMap.get(key) ?? {
      key, name: (inv.client_name || "").trim() || "Sem nome", taxId, email: (inv.client_email || "").trim().toLowerCase() || null,
      net: 0, received: 0, outstanding: 0, invoices: 0, lastInvoiceDate: null, workspaces: [], wsNet: new Map<string, number>(),
    };
    client.net += net; client.received += received; client.outstanding += outstanding; client.invoices += 1;
    if (!client.lastInvoiceDate || inv.issue_date > client.lastInvoiceDate) {
      client.lastInvoiceDate = inv.issue_date;
      // O nome mostrado é o da fatura mais recente
      if ((inv.client_name || "").trim()) client.name = (inv.client_name as string).trim();
    }
    if (!client.email && inv.client_email) client.email = inv.client_email.trim().toLowerCase();
    client.wsNet.set(inv.workspace_id, (client.wsNet.get(inv.workspace_id) ?? 0) + net);
    clientMap.set(key, client);

    const month = (inv.issue_date || "").slice(0, 7);
    if (month.length === 7) {
      const row = monthMap.get(month) ?? { month, net: 0, byWorkspace: {} };
      row.net += net;
      row.byWorkspace[inv.workspace_id] = (row.byWorkspace[inv.workspace_id] ?? 0) + net;
      monthMap.set(month, row);
    }
  }

  const totalNet = Array.from(wsMap.values()).reduce((s, w) => s + w.net, 0);
  const byWorkspace: GroupWorkspaceRow[] = Object.keys(workspaceNames)
    .map((workspaceId) => {
      const w = wsMap.get(workspaceId);
      return {
        workspaceId,
        name: workspaceNames[workspaceId],
        net: round2(w?.net ?? 0),
        received: round2(w?.received ?? 0),
        outstanding: round2(w?.outstanding ?? 0),
        invoices: w?.invoices ?? 0,
        clients: w?.clients.size ?? 0,
        share: totalNet > 0 ? (w?.net ?? 0) / totalNet : 0,
      };
    })
    .sort((a, b) => b.net - a.net || a.name!.localeCompare(b.name!)) as never;

  const clients: GroupClientRow[] = Array.from(clientMap.values())
    .map(({ wsNet, ...c }) => ({
      ...c,
      net: round2(c.net), received: round2(c.received), outstanding: round2(c.outstanding),
      workspaces: Array.from(wsNet.entries())
        .map(([workspaceId, net]) => ({ workspaceId, name: workspaceNames[workspaceId] ?? "Workspace", net: round2(net) }))
        .sort((a, b) => b.net - a.net),
    }))
    .sort((a, b) => b.net - a.net || a.name.localeCompare(b.name));

  const byMonth = Array.from(monthMap.values())
    .map((m) => ({
      month: m.month,
      net: round2(m.net),
      byWorkspace: Object.fromEntries(Object.entries(m.byWorkspace).map(([id, v]) => [id, round2(v)])),
    }))
    .sort((a, b) => (a.month < b.month ? 1 : -1));

  return {
    totals: {
      net: round2(totalNet),
      received: round2(byWorkspace.reduce((s, w) => s + w.received, 0)),
      outstanding: round2(byWorkspace.reduce((s, w) => s + w.outstanding, 0)),
      invoices: byWorkspace.reduce((s, w) => s + w.invoices, 0),
      clients: clients.length,
    },
    byWorkspace,
    byMonth,
    clients,
    internal: { ...internal, net: round2(internal.net) },
    otherCurrencyInvoices,
    duplicates: { copies: deduped.copies, net: deduped.net, pairs: deduped.pairs },
  };
}

export type GroupPeriod = "this_year" | "last_year" | "last_12_months" | "this_month" | "all";

export const GROUP_PERIODS: { id: GroupPeriod; label: string }[] = [
  { id: "this_year", label: "Este ano" },
  { id: "last_year", label: "Ano passado" },
  { id: "last_12_months", label: "Últimos 12 meses" },
  { id: "this_month", label: "Este mês" },
  { id: "all", label: "Todo o histórico" },
];

/** Intervalo de datas de emissão ("YYYY-MM-DD") para o período; `todayYmd` é o dia de hoje em Lisboa. */
export function groupPeriodRange(period: GroupPeriod, todayYmd: string): { from: string | null; to: string | null } {
  const year = Number(todayYmd.slice(0, 4));
  const month = todayYmd.slice(5, 7);
  if (period === "this_year") return { from: `${year}-01-01`, to: `${year}-12-31` };
  if (period === "last_year") return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` };
  if (period === "this_month") return { from: `${year}-${month}-01`, to: todayYmd };
  if (period === "last_12_months") {
    const start = new Date(Date.UTC(year, Number(month) - 1 - 11, 1));
    return { from: start.toISOString().slice(0, 10), to: todayYmd };
  }
  return { from: null, to: null };
}

/** Exportação da lista de clientes em CSV (separador ponto e vírgula, pronto para Excel em português). */
export function groupClientsCsv(clients: GroupClientRow[]): string {
  const cell = (value: string | number | null) => {
    const text = typeof value === "number" ? value.toFixed(2).replace(".", ",") : value ?? "";
    return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const header = ["Cliente", "NIF", "Email", "Faturado sem IVA", "Recebido", "Por receber", "Faturas", "Última fatura", "Workspaces"];
  const rows = clients.map((c) => [
    c.name, c.taxId, c.email, c.net, c.received, c.outstanding, String(c.invoices), c.lastInvoiceDate,
    c.workspaces.map((w) => w.name).join(", "),
  ].map(cell).join(";"));
  return [header.join(";"), ...rows].join("\n");
}
