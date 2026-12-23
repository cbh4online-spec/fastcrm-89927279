import { describe, expect, it } from "vitest";
import { shouldShowCategoryCards } from "./storefrontSections";

describe("shouldShowCategoryCards", () => {
  it("esconde enquanto as definições carregam", () => {
    expect(shouldShowCategoryCards(undefined)).toBe(false);
  });
  it("mostra por omissão (loja sem definições ou coluna nula)", () => {
    expect(shouldShowCategoryCards(null)).toBe(true);
    expect(shouldShowCategoryCards({})).toBe(true);
    expect(shouldShowCategoryCards({ show_categories: null })).toBe(true);
    expect(shouldShowCategoryCards({ show_categories: true })).toBe(true);
  });
  it("esconde quando a loja desativa os cards", () => {
    expect(shouldShowCategoryCards({ show_categories: false })).toBe(false);
  });
});
