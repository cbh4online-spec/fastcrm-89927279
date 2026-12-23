import { afterAll, describe, expect, it } from "vitest";
import i18n from "./index";
import enNav from "./locales/en/nav.json";
import ptNav from "./locales/pt/nav.json";

const key = Object.keys(ptNav).find(
  (k) =>
    typeof (ptNav as Record<string, unknown>)[k] === "string" &&
    (ptNav as Record<string, unknown>)[k] !==
      (enNav as Record<string, unknown>)[k],
)!;

describe("línguas a pedido", () => {
  afterAll(() => i18n.changeLanguage("pt"));

  it("o português está sempre disponível e o inglês chega ao mudar de língua", async () => {
    await i18n.changeLanguage("pt");
    expect(i18n.t(key, { ns: "nav" })).toBe(
      (ptNav as Record<string, unknown>)[key],
    );
    await i18n.changeLanguage("en");
    expect(i18n.t(key, { ns: "nav" })).toBe(
      (enNav as Record<string, unknown>)[key],
    );
  });
});
