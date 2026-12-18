import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  HUMAN_TAKEOVER_HOURS,
  humanTakeoverActive,
  visitorDisplayName,
  widgetThreadId,
} from "../../../supabase/functions/_shared/websiteWidgetInbox";

const now = new Date("2026-12-18T19:00:00Z");

describe("website widget → inbox", () => {
  it("silences the AI only for a while after a person replies", () => {
    expect(HUMAN_TAKEOVER_HOURS).toBe(2);
    expect(humanTakeoverActive(null, now)).toBe(false);
    expect(humanTakeoverActive("2026-12-18T18:30:00Z", now)).toBe(true);
    expect(humanTakeoverActive("2026-12-18T17:00:00Z", now)).toBe(false);
    expect(humanTakeoverActive("não é data", now)).toBe(false);
  });

  it("names the visitor by name, then email, then a generic label", () => {
    expect(visitorDisplayName({ visitor_name: " Ana ", visitor_email: "a@x.pt" })).toBe("Ana");
    expect(visitorDisplayName({ visitor_name: "", visitor_email: "a@x.pt" })).toBe("a@x.pt");
    expect(visitorDisplayName({})).toBe("Visitante do site");
  });

  it("uses one inbox thread per widget conversation", () => {
    expect(widgetThreadId("abc")).toBe("widget_abc");
  });

  it("uses a channel the conversations check constraint accepts", () => {
    const src = readFileSync("supabase/functions/_shared/websiteWidgetInbox.ts", "utf8");
    expect(src).toMatch(/WEB_WIDGET_CHANNEL = "web_widget"/);
    const constraint = readFileSync("supabase/migrations/20260129211217_054138f6-713d-4a57-a9a0-068eecb82b4a.sql", "utf8");
    expect(constraint).toMatch(/'web_widget'/);
  });

  it("returns only human replies to the visitor, never automatic ones", () => {
    const sql = readFileSync("supabase/migrations/20261218190000_website_widget_inbox.sql", "utf8");
    expect(sql).toMatch(/NEW\.sender_id IS NULL/);
    expect(sql).toMatch(/source', ''\) <> 'website_widget'/);
    expect(sql).toMatch(/wc\.workspace_id = v_conv\.workspace_id/);
    const mirror = readFileSync("supabase/functions/_shared/websiteWidgetInbox.ts", "utf8");
    expect(mirror).toMatch(/sender_id: null/);
  });

  it("chat-widget polls only the visitor's own conversation", () => {
    const fn = readFileSync("supabase/functions/chat-widget/index.ts", "utf8");
    const poll = fn.slice(fn.indexOf('case "poll"'));
    expect(poll).toMatch(/\.eq\("visitor_id", visitorId\)/);
    expect(poll).toMatch(/\.eq\("widget_id", widgetId\)/);
  });
});
