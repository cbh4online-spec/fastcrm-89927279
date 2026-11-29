import { describe, expect, it } from "bun:test";
import { parseLeadNotes } from "@/lib/leads/metaFormNotes";

const one = [
  "Respostas do formulário Meta: myMIA | Free PT",
  "",
  "Nome completo",
  "Anilta Gomes Sanches",
  "",
  "Qual é o seu interesse?",
  "Formação em estética",
  "",
  "Quando quer começar?",
  "Este mês",
  "",
  "Página: myMIA World",
  "ID Meta: 123",
  "Campanha: 999",
].join("\n");

describe("parseLeadNotes", () => {
  it("lê o formulário, as respostas e a página, sem repetir o nome", () => {
    const r = parseLeadNotes(one);
    expect(r.submissions).toHaveLength(1);
    const s = r.submissions[0];
    expect(s.formName).toBe("myMIA | Free PT");
    expect(s.answers).toEqual([
      { label: "Qual é o seu interesse?", value: "Formação em estética" },
      { label: "Quando quer começar?", value: "Este mês" },
    ]);
    expect(s.pageName).toBe("myMIA World");
    expect(s.campaignId).toBe("999");
    expect(r.otherText).toBe("");
  });

  it("vários envios: o mais recente primeiro, e mantém outras notas", () => {
    const notes = `${one}\n\n---\n${one.replace("Este mês", "Daqui a 3 meses")}\n\nJá existe como contacto: Anilta`;
    const r = parseLeadNotes(notes);
    expect(r.submissions).toHaveLength(2);
    expect(r.submissions[0].answers[1].value).toBe("Daqui a 3 meses");
    expect(r.submissions[1].answers[1].value).toBe("Este mês");
    expect(r.otherText).toBe("Já existe como contacto: Anilta");
  });

  it("notas sem formulário ficam como texto", () => {
    const r = parseLeadNotes("Ligou a pedir preços.");
    expect(r.submissions).toHaveLength(0);
    expect(r.otherText).toBe("Ligou a pedir preços.");
  });

  it("vazio", () => {
    expect(parseLeadNotes(null)).toEqual({ submissions: [], otherText: "" });
  });
});
