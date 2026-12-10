import { describe, expect, it } from "vitest";
import {
  DEFAULT_BUSINESS_PAGE,
  buildBusinessQuoteNotes,
  parseBusinessPage,
  validateBusinessQuote,
} from "../../../supabase/functions/_shared/businessQuote";

const config = parseBusinessPage({
  enabled: true,
  space_types: ["Loja", "Escritório"],
  needs: ["Alarme", "Câmaras"],
});

const valid = {
  name: "Ana Silva",
  company: "Padaria Central",
  phone: "912 345 678",
  email: "Ana@Exemplo.pt",
  space_type: "Loja",
  area_m2: "120",
  needs: ["Alarme", "Inventado"],
  consent: true,
  website: "",
};

describe("parseBusinessPage", () => {
  it("devolve os valores por omissão e desativada para dados inválidos", () => {
    expect(parseBusinessPage(null)).toEqual(DEFAULT_BUSINESS_PAGE);
    expect(parseBusinessPage([1, 2]).enabled).toBe(false);
  });

  it("limpa listas, ignora blocos sem título e só ativa com true", () => {
    const p = parseBusinessPage({
      enabled: "true",
      reasons: ["  A ", "", 3],
      audiences: [{ title: "Lojas", text: "x" }, { text: "sem título" }],
    });
    expect(p.enabled).toBe(false);
    expect(p.reasons).toEqual(["A"]);
    expect(p.audiences).toEqual([{ title: "Lojas", text: "x" }]);
  });
});

describe("validateBusinessQuote", () => {
  it("aceita um pedido válido, normaliza e filtra necessidades desconhecidas", () => {
    const r = validateBusinessQuote(valid, config);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.spam).toBe(false);
    expect(r.data.email).toBe("ana@exemplo.pt");
    expect(r.data.area_m2).toBe(120);
    expect(r.data.needs).toEqual(["Alarme"]);
  });

  it("exige consentimento, contactos válidos e tipo de espaço configurado", () => {
    const r = validateBusinessQuote(
      { ...valid, consent: "yes", phone: "123", email: "x@y", space_type: "Castelo", tax_id: "PT 12-3" },
      config,
    );
    expect(r.ok).toBe(false);
    if (r.ok !== false) return;
    expect(Object.keys(r.errors).sort()).toEqual(["consent", "email", "phone", "space_type", "tax_id"]);
  });

  it("marca como spam quando o campo-isco vem preenchido", () => {
    const r = validateBusinessQuote({ ...valid, website: "http://spam" }, config);
    expect(r.ok && r.spam).toBe(true);
  });
});

describe("buildBusinessQuoteNotes", () => {
  it("inclui espaço, área e necessidades", () => {
    const r = validateBusinessQuote(valid, config);
    if (!r.ok) throw new Error("devia ser válido");
    const notes = buildBusinessQuoteNotes(r.data);
    expect(notes).toContain("Tipo de espaço: Loja");
    expect(notes).toContain("Área aproximada: 120 m²");
    expect(notes).toContain("Precisa de: Alarme");
  });
});
