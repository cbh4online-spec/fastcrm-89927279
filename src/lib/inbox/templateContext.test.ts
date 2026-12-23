import { describe, expect, it } from "vitest";
import { listEmptyVariables, renderDynamicTemplate } from "@/lib/dynamicTemplateEngine";
import {
  buildInboxTemplateContext,
  resolveClientCompany,
  templateVariablesFromContext,
  type InboxTemplateConversation,
} from "./templateContext";

const user = { id: "u1", email: "jorge@example.com", user_metadata: { full_name: "Jorge Cardoso" } };
const workspace = { name: "Testes Meta" };
const body = "Olá {{primeiro_nome}}, da {{company_name}}. Cumprimentos, {{empresa_nome}} / {{workspace_name}}.";

const varsFor = (conversation: InboxTemplateConversation) =>
  templateVariablesFromContext(buildInboxTemplateContext(conversation, user, workspace));

describe("empresa do cliente nos modelos da Caixa de Entrada", () => {
  it("{{company_name}} recebe a empresa associada ao contacto", () => {
    const vars = varsFor({
      contact: { id: "c1", name: "Ana Costa", company: null, linked_company: { id: "e1", name: "Clínica Aurora" } },
    });
    expect(renderDynamicTemplate(body, vars)).toBe(
      "Olá Ana, da Clínica Aurora. Cumprimentos, Testes Meta / Testes Meta.",
    );
    expect(listEmptyVariables(body, vars)).toEqual([]);
  });

  it("sem empresa do cliente, {{company_name}} fica em falta e o workspace nunca a substitui", () => {
    const vars = varsFor({ contact: { id: "c1", name: "Ana Costa", company: "  ", linked_company: null } });
    expect(vars["company_name"]).toBeUndefined();
    expect(renderDynamicTemplate(body, vars)).toBe("Olá Ana, da . Cumprimentos, Testes Meta / Testes Meta.");
    expect(listEmptyVariables(body, vars)).toEqual(["company_name"]);
  });

  it("uma conversa só com lead e sem empresa também fica com a variável em falta", () => {
    const vars = varsFor({ lead: { id: "l1", name: "Rui Lopes" } });
    expect(listEmptyVariables(body, vars)).toEqual(["company_name"]);
  });

  it("segue a ordem: empresa ligada ao contacto, ficha do contacto, conversa, ficha do lead", () => {
    const all: InboxTemplateConversation = {
      contact: { id: "c1", name: "Ana", company: "Escrita na ficha", linked_company: { id: "e1", name: "Ligada" } },
      company: { id: "e2", name: "Da conversa" },
      lead: { id: "l1", name: "Ana", company_name: "Do lead" },
    };
    expect(resolveClientCompany(all)).toEqual({ id: "e1", name: "Ligada" });
    expect(resolveClientCompany({ ...all, contact: { ...all.contact!, linked_company: null } })?.name).toBe(
      "Escrita na ficha",
    );
    expect(resolveClientCompany({ company: all.company, lead: all.lead })).toEqual({ id: "e2", name: "Da conversa" });
    expect(resolveClientCompany({ lead: all.lead })?.name).toBe("Do lead");
    expect(resolveClientCompany({})).toBeUndefined();
    expect(resolveClientCompany(null)).toBeUndefined();
  });

  it("o contexto dinâmico do lead, quando existe, tem prioridade", () => {
    const context = buildInboxTemplateContext(
      { contact: { id: "c1", name: "Ana", company: "Clínica Aurora" } },
      user,
      workspace,
    );
    expect(templateVariablesFromContext(context, { company_name: "TechCorp" })["company_name"]).toBe("TechCorp");
  });
});
