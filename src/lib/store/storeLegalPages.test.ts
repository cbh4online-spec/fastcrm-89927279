import { beforeEach, describe, expect, it } from "vitest";
import { linkifyLegalText, parseLegalText } from "./legalText";
import {
  onOpenStoreCookiePreferences,
  onStoreConsentChange,
  openStoreCookiePreferences,
  readStoreConsent,
  storeAnalyticsAllowed,
  storeConsentKey,
  writeStoreConsent,
} from "./storeConsent";
import {
  EMPTY_STORE_POLICIES,
  parseStorePolicies,
  stampLegalPages,
  storeLegalLinks,
  storePoliciesPayload,
} from "./storePolicies";

const withPages = parseStorePolicies({
  privacy: { text: "Privacidade", updated_at: "2026-12-22" },
  cookies: { text: "Cookies", updated_at: "2026-12-22" },
});

describe("páginas legais da loja", () => {
  it("aponta para as páginas da loja só quando há texto", () => {
    expect(storeLegalLinks("ajax", EMPTY_STORE_POLICIES)).toEqual({
      privacy: "/privacy",
      cookies: "/cookies",
      gdpr: "/gdpr",
    });
    expect(storeLegalLinks("ajax", withPages)).toEqual({
      privacy: "/store/ajax/privacy",
      cookies: "/store/ajax/cookies",
      gdpr: null,
    });
    expect(storeLegalLinks(undefined, withPages).privacy).toBe("/privacy");
  });

  it("guarda e lê os textos sem perder as outras condições", () => {
    const raw = {
      contact: { email: "loja@exemplo.pt" },
      privacy: { text: " P ", updated_at: "2026-12-22" },
    };
    const payload = storePoliciesPayload(parseStorePolicies(raw));
    expect(payload).toEqual({
      contact: { email: "loja@exemplo.pt" },
      privacy: { text: "P", updated_at: "2026-12-22" },
    });
    expect(
      parseStorePolicies({ privacy: { text: "", updated_at: "2026-12-22" } })
        .privacy.updated_at,
    ).toBeNull();
  });

  it("só muda a data da página cujo texto mudou", () => {
    const next = stampLegalPages(
      withPages,
      { ...withPages, cookies: { ...withPages.cookies, text: "Novo" } },
      "2027-01-05",
    );
    expect(next.privacy.updated_at).toBe("2026-12-22");
    expect(next.cookies).toEqual({ text: "Novo", updated_at: "2027-01-05" });
    const cleared = stampLegalPages(
      withPages,
      { ...withPages, privacy: { text: " ", updated_at: "2026-12-22" } },
      "2027-01-05",
    );
    expect(cleared.privacy).toEqual({ text: null, updated_at: null });
  });

  it("lê títulos, listas e parágrafos", () => {
    expect(
      parseLegalText("Intro\nsegue\n\n## Título\n- um\n- dois\n\nFim"),
    ).toEqual([
      { type: "paragraph", text: "Intro\nsegue" },
      { type: "heading", text: "Título" },
      { type: "list", items: ["um", "dois"] },
      { type: "paragraph", text: "Fim" },
    ]);
  });

  it("só cria ligações https e de email, sem apanhar a pontuação", () => {
    expect(
      linkifyLegalText(
        "Escreva para loja@vigiatotal.com. Veja https://www.cnpd.pt/.",
      ),
    ).toEqual([
      { text: "Escreva para ", href: null },
      { text: "loja@vigiatotal.com", href: "mailto:loja@vigiatotal.com" },
      { text: ". Veja ", href: null },
      { text: "https://www.cnpd.pt/", href: "https://www.cnpd.pt/" },
      { text: ".", href: null },
    ]);
    expect(linkifyLegalText("javascript:alert(1)")).toEqual([
      { text: "javascript:alert(1)", href: null },
    ]);
  });
});

describe("consentimento de cookies da loja", () => {
  beforeEach(() => localStorage.clear());

  it("não mede sem resposta nem depois de recusar", () => {
    expect(storeAnalyticsAllowed()).toBe(false);
    writeStoreConsent({
      value: "rejected",
      analytics: false,
      marketing: false,
    });
    expect(storeAnalyticsAllowed()).toBe(false);
    writeStoreConsent({ value: "accepted", analytics: true, marketing: true });
    expect(storeAnalyticsAllowed()).toBe(true);
  });

  it("ao retirar o consentimento apaga os identificadores e mantém o carrinho", () => {
    writeStoreConsent({ value: "accepted", analytics: true, marketing: true });
    localStorage.setItem("store_view_session_id", "s1");
    localStorage.setItem("store-cart:ajax", "[]");
    document.cookie = "_fbp=x; path=/";
    document.cookie = "_ga_ABC=y; path=/";
    writeStoreConsent({ value: "custom", analytics: false, marketing: false });
    expect(localStorage.getItem("store_view_session_id")).toBeNull();
    expect(localStorage.getItem("store-cart:ajax")).toBe("[]");
    expect(document.cookie).not.toMatch(/_fbp|_ga/);
    expect(readStoreConsent()?.analytics).toBe(false);
  });

  it("retirar o consentimento noutro separador também para as estatísticas neste", () => {
    writeStoreConsent({ value: "accepted", analytics: true, marketing: true });
    const seen: boolean[] = [];
    const stop = onStoreConsentChange((c) => seen.push(c.analytics));
    const refused = { value: "rejected", analytics: false, marketing: false };
    localStorage.setItem(storeConsentKey(), JSON.stringify(refused));
    window.dispatchEvent(
      new StorageEvent("storage", { key: storeConsentKey() }),
    );
    window.dispatchEvent(new StorageEvent("storage", { key: "store-cart" }));
    stop();
    expect(seen).toEqual([false]);
    expect(storeAnalyticsAllowed()).toBe(false);
  });

  it("«Gerir cookies» reabre o aviso", () => {
    let opened = 0;
    const stop = onOpenStoreCookiePreferences(() => opened++);
    openStoreCookiePreferences();
    stop();
    openStoreCookiePreferences();
    expect(opened).toBe(1);
  });
});
