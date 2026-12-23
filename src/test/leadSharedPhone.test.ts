import { describe, expect, it } from "vitest";
import { LeadPhoneConflictError, parseLeadPhoneConflict, sharedPhoneReasonError } from "@/lib/leads/sharedPhone";

const id = "8bf6e30f-e9fe-4c61-b782-6e4363b6e3d6";

describe("telefone repetido na criação manual", () => {
  it("reconhece a recusa e devolve a lead existente", () => {
    expect(
      parseLeadPhoneConflict({ code: "23505", message: "Já existe uma lead ativa com este telefone: Salão Capri", details: `existing_lead_id=${id}` }),
    ).toEqual({ existingLeadId: id, existingName: "Salão Capri" });
  });

  it("não confunde com email repetido nem com outros erros", () => {
    expect(parseLeadPhoneConflict({ code: "23505", message: 'duplicate key value violates unique constraint "idx_leads_email_unique"' })).toBeNull();
    expect(parseLeadPhoneConflict({ code: "42501", message: "Já existe uma lead ativa com este telefone: X" })).toBeNull();
    expect(parseLeadPhoneConflict(null)).toBeNull();
  });

  it("«Criar mesmo assim» exige um motivo escrito", () => {
    expect(sharedPhoneReasonError("   ")).not.toBeNull();
    expect(sharedPhoneReasonError("ok")).not.toBeNull();
    expect(sharedPhoneReasonError("x".repeat(501))).not.toBeNull();
    expect(sharedPhoneReasonError("Colega do mesmo salão")).toBeNull();
  });

  it("o erro mantém o prefixo usado pelos restantes ecrãs", () => {
    const e = new LeadPhoneConflictError({ existingLeadId: id, existingName: "Ana" }, "Já existe uma lead ativa com este telefone: Ana");
    expect(e.message.startsWith("DUPLICATE_PHONE:")).toBe(true);
    expect(e.conflict.existingLeadId).toBe(id);
  });
});
