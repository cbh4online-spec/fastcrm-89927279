import { describe, it, expect } from "vitest";
import { detectOptoutIntent } from "../../../supabase/functions/_shared/whatsappOptoutIntent";

describe("detectOptoutIntent", () => {
  it.each([
    "STOP",
    "Parar",
    "sair",
    "Remover por favor",
    "cancelar.",
    "Agradeço que retirem o meu número da vossa base de dados e que não o utilizem para futuros contactos comerciais.",
    "Por favor apaguem os meus dados",
    "Não quero receber mais mensagens",
    "nao desejo receber publicidade",
    "Não me contactem mais, obrigada",
    "Não me voltem a contactar",
    "Deixem de me enviar mensagens",
    "Não quero ser contactada",
    "Não utilizem o meu número",
  ])("deteta oposição: %s", (text) => {
    expect(detectOptoutIntent(text)).toBe("optout");
  });

  it.each(["SUBSCREVER", "Voltar", "start"])("deteta regresso: %s", (text) => {
    expect(detectOptoutIntent(text)).toBe("optin");
  });

  it.each([
    "Sim",
    "Bom dia",
    "De onde conseguiu o meu numero",
    "Não quero receber já, prefiro sábado",
    "Pode-me enviar o resumo para perceber ao certo o que me está a propor",
    "Talvez no futuro. Para já tenho um sistema simples em Excel",
    "Já tenho alguém a tratar disso",
    "Não posso nesse horário, pode ser às 16h?",
    "",
  ])("não deteta nada: %s", (text) => {
    expect(detectOptoutIntent(text)).toBeNull();
  });
});
