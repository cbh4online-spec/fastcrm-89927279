import { describe, expect, it } from "vitest";
import {
  resolveStoreEmailSender,
  storeEmailSender,
} from "../../../supabase/functions/_shared/storeEmailSender";

const db = (result: () => unknown) => ({
  from: () => ({
    select: () => ({
      eq: () => ({ maybeSingle: async () => result() }),
    }),
  }),
});

describe("remetente dos emails da loja", () => {
  it("usa o domínio da loja quando está definido", async () => {
    const supabase = db(() => ({ data: { sender_domain: "Loja.example" } }));
    expect(await resolveStoreEmailSender(supabase, "ws", "Vigia, Total")).toBe(
      "Vigia Total <encomendas@loja.example>",
    );
  });

  it("volta ao endereço da plataforma sem domínio, com domínio inválido ou se a leitura falhar", async () => {
    const platform = "Loja <noreply@updates.fastcrm.pt>";
    expect(storeEmailSender(null)).toBe(platform);
    expect(storeEmailSender(null, "x> <a@b.pt")).toBe(platform);
    const broken = db(() => {
      throw new Error("sem ligação");
    });
    expect(await resolveStoreEmailSender(broken, "ws", null)).toBe(platform);
  });
});
