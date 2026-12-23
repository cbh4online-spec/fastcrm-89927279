import { describe, expect, it } from "vitest";
import { customDomainCandidates, isCustomDomainPathAllowed, isPlatformHost, normalizeStoreHost } from "@/lib/store/storeHost";

describe("storeHost", () => {
  it("normaliza domínios", () => {
    expect(normalizeStoreHost("https://WWW.VigiaTotal.com/")).toBe("vigiatotal.com");
    expect(normalizeStoreHost("vigiatotal.com:443")).toBe("vigiatotal.com");
    expect(normalizeStoreHost(null)).toBe("");
  });

  it("reconhece os anfitriões da plataforma", () => {
    expect(isPlatformHost("fastcrm.metodopare.ai")).toBe(true);
    expect(isPlatformHost("id-preview--abc.lovable.app")).toBe(true);
    expect(isPlatformHost("localhost")).toBe(true);
    expect(isPlatformHost("vigiatotal.com")).toBe(false);
    expect(isPlatformHost("www.vigiatotal.com")).toBe(false);
  });

  it("gera as variantes com e sem www", () => {
    expect(customDomainCandidates("www.vigiatotal.com")).toEqual(["vigiatotal.com", "www.vigiatotal.com"]);
  });

  it("no domínio próprio só deixa abrir a loja desse workspace", () => {
    const ws = "1d208cbe-3285-45d0-8d9e-7d2bd6e9b2d6";
    expect(isCustomDomainPathAllowed("/", "ajax", ws)).toBe(true);
    expect(isCustomDomainPathAllowed("/store/ajax", "ajax", ws)).toBe(true);
    expect(isCustomDomainPathAllowed("/store/ajax/product/hub-2", "ajax", ws)).toBe(true);
    expect(isCustomDomainPathAllowed(`/store/${ws}/success`, "ajax", ws)).toBe(true);
    expect(isCustomDomainPathAllowed("/privacy", "ajax", ws)).toBe(true);
    expect(isCustomDomainPathAllowed("/dashboard", "ajax", ws)).toBe(false);
    expect(isCustomDomainPathAllowed("/auth", "ajax", ws)).toBe(false);
    expect(isCustomDomainPathAllowed("/store/outra-loja", "ajax", ws)).toBe(false);
    expect(isCustomDomainPathAllowed("/store/ajaxx", "ajax", ws)).toBe(false);
    expect(isCustomDomainPathAllowed("/marketplace/ajax", "ajax", ws)).toBe(false);
  });
});
