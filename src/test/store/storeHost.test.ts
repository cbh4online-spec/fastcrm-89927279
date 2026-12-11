import { describe, expect, it } from "vitest";
import { customDomainCandidates, isPlatformHost, normalizeStoreHost } from "@/lib/store/storeHost";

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
});
