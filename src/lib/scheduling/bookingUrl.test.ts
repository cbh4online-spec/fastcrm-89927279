import { describe, expect, it } from "vitest";
import { bookingInviteMessage, bookingPageUrl } from "./bookingUrl";

describe("bookingInviteMessage", () => {
  const url = bookingPageUrl("https://fastcrm.metodopare.ai/", "mymya-hub", "demonstracao-mymia");
  it("acompanha o link com o nome da página e a duração", () => {
    expect(bookingInviteMessage("Demonstração myMIA", 30, url)).toBe(
      "Pode escolher o dia e a hora que lhe forem mais convenientes para «Demonstração myMIA» (30 minutos) neste link:\nhttps://fastcrm.metodopare.ai/mymya-hub/book/demonstracao-mymia",
    );
  });
  it("não deixa partes vazias quando falta o nome ou a duração", () => {
    expect(bookingInviteMessage("  ", 0, url)).toBe(`Pode escolher o dia e a hora que lhe forem mais convenientes neste link:\n${url}`);
  });
});
