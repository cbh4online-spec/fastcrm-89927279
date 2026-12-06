import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { isMissingRpc, leadHistoryMigrations, TABLES_CONTACT_ONLY, TABLES_WITH_BOTH_IDS } from "@/lib/leads/conversionHistory";

describe("leadHistoryMigrations", () => {
  const toContact = leadHistoryMigrations("L1", "C1", "contact");
  const find = (table: string, match: Record<string, string>) =>
    toContact.find((o) => o.table === table && JSON.stringify(o.match) === JSON.stringify(match));

  it("leva as notas (resultados de chamada) para o contacto", () => {
    expect(find("entity_notes", { entity_type: "lead", entity_id: "L1" })?.update).toEqual({ entity_type: "contact", entity_id: "C1" });
  });
  it("leva as tarefas da lead", () => {
    expect(find("tasks", { related_type: "lead", related_id: "L1" })?.update).toEqual({ related_type: "contact", related_id: "C1" });
  });
  it("leva as chamadas CloudTalk e de voz", () => {
    expect(find("cloudtalk_calls", { lead_id: "L1" })?.update).toEqual({ contact_id: "C1" });
    expect(find("voice_call_logs", { lead_id: "L1" })?.update).toEqual({ contact_id: "C1" });
  });
  it("as atividades passam a aparecer na cronologia do contacto", () => {
    expect(find("entity_activities", { entity_type: "lead", entity_id: "L1" })?.update).toEqual({ entity_type: "contact", entity_id: "C1" });
    const crm = toContact.filter((o) => o.table === "crm_activities").map((o) => o.update);
    expect(crm).toContainEqual({ contact_id: "C1" });
    expect(crm).toContainEqual({ entity_type: "contact", entity_id: "C1" });
  });
  it("para empresa usa company_id e não toca em tabelas só de contacto", () => {
    const toCompany = leadHistoryMigrations("L1", "E1", "company");
    expect(toCompany.find((o) => o.table === "cloudtalk_calls")?.update).toEqual({ company_id: "E1" });
    expect(toCompany.find((o) => o.table === "voice_call_logs")).toBeUndefined();
    expect(toCompany.find((o) => o.table === "tasks")?.update).toEqual({ related_type: "company", related_id: "E1" });
  });
});

describe("convert_lead_move_history (servidor)", () => {
  const sql = readFileSync("supabase/migrations/20261206160000_convert_lead_move_history.sql", "utf8");
  const arrayOf = (name: string) => {
    const m = sql.match(new RegExp(`${name} text\\[\\] := ARRAY\\[([^\\]]*)\\]`));
    return (m?.[1].match(/'([a-z_]+)'/g) ?? []).map((x) => x.replace(/'/g, ""));
  };
  it("usa as mesmas tabelas que o navegador", () => {
    expect(arrayOf("v_both")).toEqual([...TABLES_WITH_BOTH_IDS]);
    expect(arrayOf("v_contact_only")).toEqual([...TABLES_CONTACT_ONLY]);
  });
  it("trata notas, atividades e tarefas", () => {
    expect(sql).toContain("UPDATE public.entity_notes");
    expect(sql).toContain("UPDATE public.entity_activities");
    expect(sql).toContain("UPDATE public.tasks");
  });
});

describe("isMissingRpc", () => {
  it("reconhece função por aplicar", () => {
    expect(isMissingRpc({ code: "PGRST202", message: "x" })).toBe(true);
    expect(isMissingRpc({ code: "42883", message: "x" })).toBe(true);
    expect(isMissingRpc({ code: "42501", message: "forbidden" })).toBe(false);
    expect(isMissingRpc(null)).toBe(false);
  });
});
