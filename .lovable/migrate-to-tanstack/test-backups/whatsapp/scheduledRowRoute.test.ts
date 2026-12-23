import { describe, it, expect } from "vitest";
import { scheduledRowRoute } from "@/lib/whatsapp/scheduledSend";

describe("scheduledRowRoute", () => {
  it("aceita uma mensagem da conversa sem ficha (ex.: grupo)", () => {
    expect(scheduledRowRoute({ source: "inbox", dispatch: "browser", is_group: true }, "c1")).toBe("inbox");
  });
  it("recusa uma mensagem da conversa sem conversa", () => {
    expect(scheduledRowRoute({ source: "inbox" }, null)).toBe("invalid");
  });
  it("mantém o envio por ficha", () => {
    expect(scheduledRowRoute({ entity_type: "lead", entity_id: "l1" }, null)).toBe("entity");
  });
  it("recusa sem ficha nem conversa da inbox", () => {
    expect(scheduledRowRoute({ dispatch: "browser" }, "c1")).toBe("invalid");
  });
});
