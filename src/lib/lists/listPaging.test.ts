import { describe, expect, it } from "vitest";
import { clampPage, sanitizePage, sanitizePageSize } from "./listPaging";

describe("sanitizePageSize", () => {
  it("aceita só os tamanhos da lista", () => {
    expect(sanitizePageSize(100)).toBe(100);
    expect(sanitizePageSize("50")).toBe(50);
    expect(sanitizePageSize(33)).toBe(10);
    expect(sanitizePageSize(null)).toBe(10);
  });
});

describe("sanitizePage", () => {
  it("inteiro não negativo", () => {
    expect(sanitizePage(3)).toBe(3);
    expect(sanitizePage(-1)).toBe(0);
    expect(sanitizePage("x")).toBe(0);
    expect(sanitizePage(1.5)).toBe(0);
  });
});

describe("clampPage", () => {
  it("mantém a página enquanto o total não é conhecido", () => {
    expect(clampPage(3, 100, null)).toBe(3);
  });
  it("mantém uma página que existe", () => {
    expect(clampPage(3, 100, 450)).toBe(3);
  });
  it("vai para a última página se a lista encolheu", () => {
    expect(clampPage(5, 100, 250)).toBe(2);
    expect(clampPage(2, 10, 0)).toBe(0);
  });
});
