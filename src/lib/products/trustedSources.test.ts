import { describe, expect, it } from "vitest";
import { normalizeTrustedDomain } from "./trustedSources";

describe("normalizeTrustedDomain", () => {
  it("extrai o domínio de um endereço completo", () => {
    expect(normalizeTrustedDomain("https://www.VisiotechSecurity.com/pt/produtos?x=1")).toBe("visiotechsecurity.com");
    expect(normalizeTrustedDomain("ajax.systems")).toBe("ajax.systems");
    expect(normalizeTrustedDomain("  loja.exemplo.pt:8443/a ")).toBe("loja.exemplo.pt");
  });

  it("ignora credenciais antes do domínio", () => {
    expect(normalizeTrustedDomain("https://ajax.systems@outro.com/x")).toBe("outro.com");
  });

  it("recusa valores que não são domínios", () => {
    expect(normalizeTrustedDomain("")).toBeNull();
    expect(normalizeTrustedDomain("visiotech")).toBeNull();
    expect(normalizeTrustedDomain("http://localhost:3000")).toBeNull();
    expect(normalizeTrustedDomain("dominio com espaços.pt")).toBeNull();
  });
});
