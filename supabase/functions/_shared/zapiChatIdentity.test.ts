import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { bareLid, parseZapiChatIdentity, zapiContactName } from "./zapiChatIdentity.ts";

Deno.test("número real com chatLid guarda os dois", () => {
  assertEquals(
    parseZapiChatIdentity({ phone: "351932380092", chatLid: "4642943565855@lid" }),
    { phone: "351932380092", lid: "4642943565855" },
  );
});

Deno.test("phone com @lid não é tratado como número", () => {
  assertEquals(
    parseZapiChatIdentity({ phone: "4642943565855@lid", chatLid: "4642943565855@lid" }),
    { phone: null, lid: "4642943565855" },
  );
  assertEquals(parseZapiChatIdentity({ phone: "4642943565855@lid" }), { phone: null, lid: "4642943565855" });
});

Deno.test("sem LID mantém o comportamento antigo", () => {
  assertEquals(parseZapiChatIdentity({ phone: "351912345678@c.us" }), { phone: "351912345678", lid: null });
  assertEquals(parseZapiChatIdentity({ from: "351912345678" }), { phone: "351912345678", lid: null });
  assertEquals(parseZapiChatIdentity({}), { phone: null, lid: null });
});

Deno.test("bareLid só aceita valores @lid", () => {
  assertEquals(bareLid("123@lid"), "123");
  assertEquals(bareLid("123@LID"), "123");
  assertEquals(bareLid("351912345678"), null);
  assertEquals(bareLid(undefined), null);
});

Deno.test("fromMe nunca usa o nome do dono da instância", () => {
  const p = { senderName: "Jorge Cardoso", chatName: "Daniel Silva" };
  assertEquals(zapiContactName(p, true), "Daniel Silva");
  assertEquals(zapiContactName({ senderName: "Jorge Cardoso" }, true), "");
  assertEquals(zapiContactName(p, false), "Jorge Cardoso");
});
