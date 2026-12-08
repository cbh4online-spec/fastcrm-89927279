import { describe, expect, it } from "vitest";
import { listEmptyVariables, renderDynamicTemplate } from "@/lib/dynamicTemplateEngine";

describe("variáveis dos modelos de comunicação", () => {
  it("{{name}} é o nome completo, como no diálogo «Enviar WhatsApp»", () => {
    const vars = { nome_cliente: "Dâmares Silva", primeiro_nome: "Dâmares" };
    expect(renderDynamicTemplate("Olá {{name}}. Sou o Jorge.", vars)).toBe("Olá Dâmares Silva. Sou o Jorge.");
    expect(listEmptyVariables("Olá {{name}}.", vars)).toEqual([]);
  });

  it("lista as variáveis que ficariam em branco", () => {
    expect(listEmptyVariables("Olá {{name}}, da {{company_name}}. {{name}}!", {})).toEqual(["name", "company_name"]);
    expect(listEmptyVariables("Olá {{primeiro_nome}}", { first_name: "Ana" })).toEqual([]);
  });

  it("não acusa variáveis de um ramo condicional que não é usado", () => {
    const body = "{{#if lead_score > 50}}Valor {{potential_value}}{{else}}Olá {{primeiro_nome}}{{/if}}";
    expect(listEmptyVariables(body, { lead_score: 10, primeiro_nome: "Ana" })).toEqual([]);
    expect(listEmptyVariables(body, { lead_score: 80, primeiro_nome: "Ana" })).toEqual(["potential_value"]);
  });
});
