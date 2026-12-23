import { describe, expect, it } from "vitest";
import { briefing, summarize } from "./direction";
import { findSensitiveKeys } from "./safeRead";

describe("direção PARE", () => {
  it("limita cada consulta às áreas necessárias", () => {
    expect(briefing("operacoes").areas).toEqual(["tarefas"]);
    expect(briefing("marketing").areas).toEqual(["leads"]);
    expect(briefing("financeiro").areas).toEqual(["documentos"]);
    expect(briefing("comercial").areas).toEqual(["leads", "negocios"]);
    expect(briefing("reuniao").areas).toEqual(briefing("geral").areas);
    expect(briefing("reuniao").perfis).toHaveLength(5);
    expect(briefing("geral").perfis).toHaveLength(1);
  });

  it("não publica contactos e distingue falta de registo de falta de dados", () => {
    const report = summarize(
      "leads",
      [
        { source: "__proto__", first_contacted_at: null, phone: "123" },
        {
          source: "__proto__",
          first_contacted_at: "2026-03-01",
          email: "private",
        },
      ],
      620,
    );
    expect(report.parcial).toBe(true);
    expect(report.grupos).toEqual([
      {
        origem: "__proto__",
        quantidade: 2,
        sem_primeiro_contacto_registado: 1,
      },
    ]);
    expect(findSensitiveKeys(report)).toEqual([]);
    expect(summarize("tarefas", [], null).parcial).toBe(true);
    expect(summarize("tarefas", [], 0).parcial).toBe(false);
  });

  it("separa moeda, estado e tipo sem converter montantes ausentes em zero", () => {
    const row = {
      currency: "EUR",
      status: "issued",
      document_type: "FT",
      total: "0.10",
    };
    const result = summarize(
      "documentos",
      [
        row,
        { ...row, total: "0.20" },
        { ...row, currency: "USD" },
        { ...row, status: "cancelled" },
        { ...row, document_type: "NC" },
        { ...row, status: "draft", total: null },
      ],
      6,
    );
    expect(result.parcial).toBe(false);
    expect(result.grupos).toHaveLength(5);
    expect(result.grupos[0]).toMatchObject({
      quantidade: 2,
      soma_dos_valores_conhecidos: 0.3,
    });
    expect(result.grupos[4]).toMatchObject({
      sem_valor: 1,
      soma_dos_valores_conhecidos: null,
    });
    expect(
      summarize("negocios", [{ value: 10, currency: null }], 1).grupos[0],
    ).toMatchObject({ soma_dos_valores_conhecidos: null });
  });
});
