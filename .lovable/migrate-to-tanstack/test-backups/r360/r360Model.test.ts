import { describe, expect, it } from "vitest";
import { compareForBoard, evidenceHref, entityHref, trendLabel, subTone, STATE_TONE, stateLabel, ENTITY_TITLE, buildBriefing, DEFAULT_WEIGHTS, DIMENSION_LABEL, type R360Score } from "@/lib/r360/model";
import { readFileSync } from "node:fs";

describe("Cliente 360º — apresentação", () => {
  it("ordena o painel com risco primeiro e nota mais baixa primeiro; sem dados no fim", () => {
    const rows = [
      { state: "saudavel" as const, score: 90 },
      { state: "sem_dados" as const, score: null },
      { state: "risco" as const, score: 40 },
      { state: "atencao" as const, score: 60 },
      { state: "risco" as const, score: 20 },
    ];
    expect(rows.sort(compareForBoard).map((r) => `${r.state}:${r.score}`)).toEqual([
      "risco:20", "risco:40", "atencao:60", "saudavel:90", "sem_dados:null",
    ]);
  });

  it("liga cada prova ao registo de origem", () => {
    expect(evidenceHref({ type: "invoice", id: "i1" })).toBe("/dashboard/invoices/i1");
    expect(evidenceHref({ type: "conversation", id: "c1" })).toBe("/dashboard/inbox?conversation=c1");
    expect(evidenceHref({ type: "ticket", id: "t1" })).toBe("/dashboard/helpdesk/tickets/t1");
    expect(evidenceHref(null)).toBeNull();
    expect(entityHref("company", "x")).toBe("/dashboard/companies/x");
  });

  it("empresas são clientes; leads leem-se como temperatura", () => {
    expect(ENTITY_TITLE.company).toBe("Cliente 360º");
    expect(ENTITY_TITLE.contact).toBe("Contacto 360º");
    expect(stateLabel("lead", "saudavel")).toBe("Quente");
    expect(stateLabel("lead", "risco")).toBe("Fria");
    expect(stateLabel("company", "risco")).toBe("Em risco");
    expect(entityHref("lead", "l1")).toBe("/dashboard/leads/l1");
    expect(stateLabel("seller", "risco")).toBe("Precisa de apoio");
    expect(stateLabel("manager", "saudavel")).toBe("Bom desempenho");
    expect(entityHref("manager", "m1")).toBe("/dashboard/360/pessoa/manager/m1");
    expect(evidenceHref({ type: "company", id: "c9" })).toBe("/dashboard/companies/c9");
  });

  it("escreve a tendência em palavras", () => {
    expect(trendLabel(null)).toBeNull();
    expect(trendLabel(0)).toBe("Igual há 30 dias");
    expect(trendLabel(7)).toBe("+7 em 30 dias");
    expect(trendLabel(-12)).toBe("−12 em 30 dias");
  });

  it("usa os mesmos limites 75/50 do servidor para as cores", () => {
    expect(subTone(80)).toBe(STATE_TONE.saudavel.bar);
    expect(subTone(60)).toBe(STATE_TONE.atencao.bar);
    expect(subTone(10)).toBe(STATE_TONE.risco.bar);
    expect(subTone(null)).toBe(STATE_TONE.sem_dados.bar);
  });

  it("a migração não cria funções edge nem chamadas por linha nas políticas", () => {
    const sql = readFileSync("drizzle/migrations/0174_r360_core.sql", "utf8");
    expect(sql).not.toMatch(/net\.http_post/);
    const policies = sql.split("CREATE POLICY").slice(1).filter((p) => /r360_(scores|snapshots|alerts)_/.test(p));
    for (const p of policies) expect(p).not.toMatch(/r360_can_see\(/);
    expect(sql).toMatch(/cron\.schedule\('r360-process'/);
    // support_tickets.status é um enum sem 'cancelled': comparar sempre como texto
    for (const f of ["drizzle/migrations/0174_r360_core.sql", "drizzle/migrations/0176_r360_fix_ticket_status.sql"]) {
      const body = readFileSync(f, "utf8");
      expect(body).not.toMatch(/FILTER \(WHERE status NOT IN \('closed','resolved','cancelled'\)\)/);
      expect(body).toMatch(/status::text NOT IN \('closed','resolved'\)/);
    }
  });

  it("o briefing só usa factos da ficha", () => {
    const score: R360Score = {
      entity_type: "company", entity_id: "c1", workspace_id: "w", score: 46, state: "risco", confidence: 0.7,
      confidence_level: "media", trend_30d: -8,
      dimensions: [{ key: "valor_conta", label: "Valor da conta", weight: 25, score: 70, coverage: 1, indicators: [] },
                   { key: "risco", label: "Risco", weight: 15, score: null, coverage: 0, indicators: [] }],
      factors: { up: [], down: [{ dim: "risco", key: "faturas_vencidas", sub: 0, text: "1 fatura vencida há 170 dias", evidence: null }] },
      verdict: "Cliente em risco: 1 fatura vencida há 170 dias.",
      next_action: { kind: "cobrar", label: "Lembrar a fatura vencida", task: "x" },
      computed_at: "2026-11-29T10:00:00Z",
    };
    const b = buildBriefing("company", "Acme", score);
    expect(b).toContain("Cliente 360º — Acme");
    expect(b).toContain("Em risco (46/100), −8 em 30 dias");
    expect(b).toContain("Dimensões: Valor da conta 70");
    expect(b).not.toContain("Risco null");
    expect(b).toContain("• 1 fatura vencida há 170 dias");
    expect(b).toContain("Próximo passo: Lembrar a fatura vencida");
  });

  it("fase 3: partilha exige base legal, NIF genérico não liga, ações registadas", () => {
    const sql = readFileSync("drizzle/migrations/0184_r360_fase3.sql", "utf8");
    expect(sql).toMatch(/CHECK \(level = 0 OR \(legal_confirmed_at IS NOT NULL/);
    expect(sql).toMatch(/999999990/);
    expect(sql).toMatch(/WHERE l\.n >= 50/);
    expect(sql).toMatch(/r360_ecosystem_optouts/);
  });

  it("os pesos de partida do ecrã são os mesmos do servidor", () => {
    const sql = readFileSync("drizzle/migrations/0180_r360_people.sql", "utf8");
    const fn = sql.slice(sql.indexOf("FUNCTION public.r360_default_weights"));
    const json = (re: RegExp) => JSON.parse((fn.match(re) ?? [])[1] ?? "{}");
    expect(json(/WHEN 'contact' THEN '([^']+)'/)).toEqual(DEFAULT_WEIGHTS.contact);
    expect(json(/WHEN 'lead' THEN '([^']+)'/)).toEqual(DEFAULT_WEIGHTS.lead);
    expect(json(/WHEN 'seller' THEN '([^']+)'/)).toEqual(DEFAULT_WEIGHTS.seller);
    expect(json(/WHEN 'manager' THEN '([^']+)'/)).toEqual(DEFAULT_WEIGHTS.manager);
    expect(json(/ELSE '([^']+)'/)).toEqual(DEFAULT_WEIGHTS.company);
    for (const w of Object.values(DEFAULT_WEIGHTS)) for (const k of Object.keys(w)) expect(DIMENSION_LABEL[k]).toBeTruthy();
  });
});
