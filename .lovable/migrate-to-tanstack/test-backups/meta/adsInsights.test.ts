import { describe, expect, it } from "vitest";
import { adAccountDigits, leadsFromActions, lisbonRange, parseInsightRows } from "../../../supabase/functions/_shared/metaLeadAds/adsInsights";

describe("investimento automático da Meta", () => {
  it("converte insights por campanha e dia, sem contar o mesmo lead duas vezes", () => {
    const rows = parseInsightRows([
      { campaign_id: "120254989783420184", campaign_name: "ENSI | Iniciação Jan 2027 | Leads | Portugal | 300 EUR", date_start: "2026-11-29",
        spend: "12.345", impressions: "1500", inline_link_clicks: "40",
        actions: [{ action_type: "lead", value: "7" }, { action_type: "onsite_conversion.lead_grouped", value: "7" }, { action_type: "link_click", value: "40" }] },
      { campaign_id: "abc", date_start: "2026-11-29", spend: "1" },
      { campaign_id: "1", date_start: "29/11/2026", spend: "1" },
    ]);
    expect(rows).toEqual([{ day: "2026-11-29", campaignId: "120254989783420184", campaignName: "ENSI | Iniciação Jan 2027 | Leads | Portugal | 300 EUR",
      spend: 12.35, leads: 7, impressions: 1500, clicks: 40 }]);
    expect(leadsFromActions(undefined)).toBe(0);
    expect(parseInsightRows(null)).toEqual([]);
  });

  it("identifica contas de anúncios e o período em Lisboa", () => {
    expect(adAccountDigits("act_914216758342502")).toBe("914216758342502");
    expect(adAccountDigits("504390249309110")).toBe("504390249309110");
    expect(adAccountDigits("act_x")).toBeNull();
    expect(lisbonRange(7, new Date("2026-11-30T23:30:00Z"))).toEqual({ since: "2026-11-24", until: "2026-11-30" });
  });
});

import { openMetaTicket, sealMetaTicket } from "../../../supabase/functions/_shared/metaLeadAds/ticket";

describe("bilhete do login dos anúncios", () => {
  it("abre só para a mesma pessoa e organização", async () => {
    const config = { appSecret: "segredo" };
    const ticket = await sealMetaTicket(config, "token-de-utilizador-123456", "u1", "w1");
    expect(await openMetaTicket(config, ticket, "u1", "w1")).toBe("token-de-utilizador-123456");
    expect(await openMetaTicket(config, ticket, "u2", "w1")).toBeNull();
    expect(await openMetaTicket(config, ticket, "u1", "w2")).toBeNull();
    expect(await openMetaTicket({ appSecret: "outro" }, ticket, "u1", "w1")).toBeNull();
  });
});
