import { describe, it, expect } from "vitest";
import {
  buildLimitsPatch,
  isUniqueViolation,
  messageVariables,
  optoutPhoneDigits,
  validateStepPatch,
  type StepForUpdate,
} from "@/lib/mcp/sequenceAutomation";

const whatsappStep: StepForUpdate = { channel: "whatsapp", send_mode: "manual", message_body: null, whatsapp_template_name: null };

describe("validateStepPatch", () => {
  it("ativa o envio automático com texto e variáveis conhecidas", () => {
    const r = validateStepPatch(whatsappStep, { send_mode: "automatic", message_body: "  Olá {{primeiro_nome}}. Marque aqui.  " });
    expect(r).toEqual({ ok: true, values: { send_mode: "automatic", message_body: "Olá {{primeiro_nome}}. Marque aqui." } });
  });

  it("recusa passo automático sem texto", () => {
    const r = validateStepPatch(whatsappStep, { send_mode: "automatic" });
    expect(r.ok).toBe(false);
  });

  it("recusa {{horario_proposto}}, que o envio automático nunca preenche", () => {
    const r = validateStepPatch(whatsappStep, { send_mode: "automatic", message_body: "Olá {{nome}}, fica {{horario_proposto}}?" });
    expect(r).toMatchObject({ ok: false });
    if (r.ok === false) expect(r.reason).toContain("{{horario_proposto}}");
  });

  it("recusa envio automático noutros canais", () => {
    const r = validateStepPatch({ ...whatsappStep, channel: "call" }, { send_mode: "automatic", message_body: "Ligar" });
    expect(r.ok).toBe(false);
  });

  it("recusa passos com modelo Meta", () => {
    const r = validateStepPatch({ ...whatsappStep, whatsapp_template_name: "boas_vindas" }, { send_mode: "automatic", message_body: "Olá" });
    expect(r.ok).toBe(false);
  });

  it("mantém o texto atual quando só muda o modo", () => {
    const r = validateStepPatch({ ...whatsappStep, message_body: "Olá {{nome}}" }, { send_mode: "automatic" });
    expect(r).toEqual({ ok: true, values: { send_mode: "automatic", message_body: "Olá {{nome}}" } });
  });

  it("volta a manual sem exigir texto", () => {
    const r = validateStepPatch({ ...whatsappStep, send_mode: "automatic", message_body: "Olá" }, { send_mode: "manual", message_body: "" });
    expect(r).toEqual({ ok: true, values: { send_mode: "manual", message_body: null } });
  });

  it("exige pelo menos uma alteração", () => {
    expect(validateStepPatch(whatsappStep, {}).ok).toBe(false);
  });

  it("recusa textos demasiado longos", () => {
    expect(validateStepPatch(whatsappStep, { send_mode: "automatic", message_body: "a".repeat(1001) }).ok).toBe(false);
  });
});

describe("messageVariables", () => {
  it("lista variáveis sem repetições", () => {
    expect(messageVariables("{{nome}} e {{ nome }} e {{empresa}}")).toEqual(["nome", "empresa"]);
  });
});

describe("buildLimitsPatch", () => {
  it("só inclui os campos pedidos", () => {
    expect(buildLimitsPatch({ auto_daily_limit: 40 })).toEqual({ ok: true, values: { auto_daily_limit: 40 } });
  });
  it("sem campos devolve erro (só leitura)", () => {
    expect(buildLimitsPatch({}).ok).toBe(false);
  });
});

describe("optoutPhoneDigits", () => {
  it("guarda só algarismos, como o detetor automático", () => {
    expect(optoutPhoneDigits("+351932576778")).toBe("351932576778");
  });
});

describe("isUniqueViolation", () => {
  it("reconhece a chave única e ignora outros erros", () => {
    expect(isUniqueViolation({ code: "23505", message: "x" })).toBe(true);
    expect(isUniqueViolation({ message: "duplicate key value violates unique constraint" })).toBe(true);
    expect(isUniqueViolation({ code: "42501", message: "permission denied" })).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});
