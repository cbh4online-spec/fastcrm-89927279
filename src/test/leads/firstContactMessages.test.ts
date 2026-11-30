import { describe, expect, it } from "bun:test";
import { applyLeadVars, firstContactSuggestions, leadMessageVars } from "@/lib/leads/firstContactMessages";

const notes = [
  "Respostas do formulário Meta: myMIA | Free PT",
  "",
  "Qual é o seu interesse?",
  "Formação em estética",
  "",
  "Página: myMIA World",
].join("\n");

describe("leadMessageVars", () => {
  it("usa a primeira resposta, com minúscula inicial", () => {
    expect(leadMessageVars(notes)).toEqual({ pedido: "formação em estética", formulario: "myMIA | Free PT" });
  });
  it("sem formulário fica vazio", () => {
    expect(leadMessageVars("Ligou a pedir preço")).toEqual({ pedido: "", formulario: "" });
  });
  it("mantém siglas", () => {
    expect(leadMessageVars(notes.replace("Formação em estética", "PRO anual")).pedido).toBe("PRO anual");
  });
});

describe("firstContactSuggestions", () => {
  it("com pedido e formulário", () => {
    const [first] = firstContactSuggestions("Anilta Gomes Sanches", leadMessageVars(notes));
    expect(first.text).toBe(
      "Olá Anilta, obrigado pelo seu contacto através do formulário «myMIA | Free PT». Recebi o seu pedido sobre formação em estética. Posso ligar-lhe hoje para explicar melhor?",
    );
  });
  it("sem dados do formulário continua a fazer sentido", () => {
    const [, second] = firstContactSuggestions("", { pedido: "", formulario: "" });
    expect(second.text).toBe("Olá! Vi o seu pedido. Qual é a melhor hora para falarmos, hoje ou amanhã?");
  });
});

describe("applyLeadVars", () => {
  it("substitui {{pedido}} e {{formulario}}", () => {
    expect(applyLeadVars("Sobre {{pedido}} ({{ formulário }})", { pedido: "x", formulario: "y" })).toBe("Sobre x (y)");
  });
});
