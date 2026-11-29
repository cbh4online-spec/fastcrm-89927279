import { describe, expect, it } from "vitest";
import { compareForBoard, evidenceHref, entityHref, trendLabel, subTone, STATE_TONE, stateLabel, ENTITY_TITLE } from "@/lib/r360/model";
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
});
