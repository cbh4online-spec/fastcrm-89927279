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

describe("variáveis de empresa", () => {
  const workspace = { empresa_nome: "Testes Meta", workspace_name: "Testes Meta" };

  it("{{company_name}} é só a empresa do cliente: sem ela fica em branco e é acusada", () => {
    expect(renderDynamicTemplate("Olá, da {{company_name}}.", workspace)).toBe("Olá, da .");
    expect(listEmptyVariables("Olá, da {{company_name}}.", workspace)).toEqual(["company_name"]);
  });

  it("{{company_name}} usa a empresa do cliente quando existe", () => {
    const vars = { ...workspace, company_name: "TechCorp" };
    expect(renderDynamicTemplate("Olá, da {{company_name}}.", vars)).toBe("Olá, da TechCorp.");
    expect(listEmptyVariables("Olá, da {{company_name}}.", vars)).toEqual([]);
  });

  it("{{empresa_nome}} e {{workspace_name}} são a empresa do workspace e equivalem entre si", () => {
    expect(renderDynamicTemplate("{{empresa_nome}} | {{workspace_name}}", { empresa_nome: "Testes Meta" })).toBe("Testes Meta | Testes Meta");
    expect(renderDynamicTemplate("{{empresa_nome}} | {{workspace_name}}", { workspace_name: "Testes Meta" })).toBe("Testes Meta | Testes Meta");
  });

  it("a empresa do cliente nunca preenche a empresa do workspace", () => {
    const onlyClient = { company_name: "TechCorp" };
    expect(renderDynamicTemplate("{{empresa_nome}}|{{workspace_name}}", onlyClient)).toBe("|");
    expect(listEmptyVariables("{{empresa_nome}} {{workspace_name}}", onlyClient)).toEqual(["empresa_nome", "workspace_name"]);
  });
});
