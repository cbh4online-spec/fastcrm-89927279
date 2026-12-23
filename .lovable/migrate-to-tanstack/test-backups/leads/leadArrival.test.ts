import { describe, expect, it } from "vitest";
import { hasLeadOrigin, leadOriginRows } from "@/lib/leads/arrival";
import { arrivalNotification, parseOriginNames } from "../../../supabase/functions/_shared/metaLeadAds/origin";

describe("origem da lead", () => {
  it("mostra formação, campanha e anúncio sem repetir valores iguais", () => {
    const rows = leadOriginRows({
      origin_course: "Iniciação Jan 2027",
      origin_campaign: "ENSI | Iniciação Jan 2027 | Leads | Portugal | 300 EUR",
      origin_adset: null,
      origin_ad: "Vídeo Relatório",
      origin_form: "Vídeo Relatório",
      origin_platform: "Instagram",
    });
    expect(rows.map((row) => row.label)).toEqual(["Formação", "Campanha", "Anúncio", "Plataforma"]);
    expect(hasLeadOrigin({})).toBe(false);
  });

  it("lê os nomes da Graph com limites e ignora tipos errados", () => {
    expect(parseOriginNames({ campaign_name: "  A  ", ad_name: 5, platform: "ig" })).toEqual({
      campaignName: "A", adsetName: null, adName: null, platform: "ig",
    });
    expect(parseOriginNames(null).campaignName).toBeNull();
  });

  it("aviso com formação e anúncio; sem origem usa o formulário", () => {
    const withOrigin = arrivalNotification("Ana", { course: "Alisamento Mar 2027", campaign: null, ad: "Carrossel", form: "ENSI | Alisamento", platform: "Facebook" }, null);
    expect(withOrigin.title).toBe("Nova lead · Alisamento Mar 2027");
    expect(withOrigin.message).toBe("Ana pediu informações no formulário «ENSI | Alisamento» (anúncio «Carrossel», Facebook).");
    const plain = arrivalNotification(null, null, "myMIA | Free PT");
    expect(plain).toEqual({ title: "Nova lead dos anúncios Meta", message: "Um novo contacto pediu informações no formulário «myMIA | Free PT»." });
  });
});
