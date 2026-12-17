import { describe, expect, it } from "vitest";
import { storeEmailSender } from "../../../supabase/functions/_shared/storeEmailSender";

describe("remetente dos emails da loja", () => {
  it("usa o nome da loja", () => {
    expect(storeEmailSender("Vigia Total")).toBe("Vigia Total <noreply@updates.fastcrm.pt>");
  });
  it("sem nome usa «Loja» e limpa caracteres que partem o cabeçalho", () => {
    expect(storeEmailSender("")).toBe("Loja <noreply@updates.fastcrm.pt>");
    expect(storeEmailSender('A "B" <c>\r\nBcc: x')).toBe("A B cBcc: x <noreply@updates.fastcrm.pt>");
  });
});
