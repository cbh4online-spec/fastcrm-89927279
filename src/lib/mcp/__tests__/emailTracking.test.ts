import { describe, it, expect } from "vitest";
import {
  buildTracking,
  matchesFilter,
  summarize,
  sortByActivity,
  phoneTail,
  lisbonDayStartIso,
  lisbonDayEndExclusiveIso,
  type RecipientRow,
  type EventRow,
} from "../emailTracking";

function first<T>(items: T[]): T {
  const item = items[0];
  if (item === undefined) throw new Error("lista vazia");
  return item;
}

const rec = (id: string, over: Partial<RecipientRow> = {}): RecipientRow => ({
  id,
  lead_id: null,
  contact_id: null,
  email: `${id}@ex.pt`,
  name: null,
  status: "delivered",
  sent_at: "2026-12-03T10:00:00Z",
  delivered_at: "2026-12-03T10:00:05Z",
  opened_at: null,
  clicked_at: null,
  bounced_at: null,
  bounce_type: null,
  ...over,
});
const ev = (
  recipient_id: string,
  event_type: string,
  occurred_at: string,
  link_url: string | null = null,
): EventRow => ({ recipient_id, event_type, occurred_at, link_url });

describe("tracking de campanhas de email", () => {
  it("conta aberturas e cliques e guarda primeira/última abertura e URLs", () => {
    const t = first(
      buildTracking(
        [
          rec("a", {
            status: "clicked",
            opened_at: "2026-12-04T09:00:00Z",
            clicked_at: "2026-12-04T09:01:00Z",
          }),
        ],
        [
          ev("a", "opened", "2026-12-03T12:00:00Z"),
          ev("a", "opened", "2026-12-04T09:00:00Z"),
          ev("a", "clicked", "2026-12-04T09:01:00Z", "https://mymia.world/a"),
          ev("a", "clicked", "2026-12-04T09:02:00Z", "https://mymia.world/a"),
        ],
      ),
    );
    expect(t.open_count).toBe(2);
    expect(t.first_opened_at).toBe("2026-12-03T12:00:00Z");
    expect(t.last_opened_at).toBe("2026-12-04T09:00:00Z");
    expect(t.click_count).toBe(2);
    expect(t.clicked_urls).toEqual(["https://mymia.world/a"]);
  });
  it("usa o estado do destinatário quando o histórico não tem eventos", () => {
    const t = first(
      buildTracking(
        [rec("b", { status: "opened", opened_at: "2026-12-05T08:00:00Z" })],
        [],
      ),
    );
    expect(t.open_count).toBe(1);
    expect(matchesFilter(t, "abriu")).toBe(true);
  });
  it("um clique conta como abertura", () => {
    const t = first(
      buildTracking(
        [rec("c", { status: "clicked", clicked_at: "2026-12-05T08:00:00Z" })],
        [],
      ),
    );
    expect(matchesFilter(t, "abriu")).toBe(true);
  });
  it("filtros abriu_sem_resposta, nao_abriu e bounce", () => {
    const rows = buildTracking(
      [
        rec("a", { opened_at: "2026-12-04T09:00:00Z" }),
        rec("b", { opened_at: "2026-12-04T09:00:00Z" }),
        rec("c"),
        rec("d", {
          status: "bounced",
          bounced_at: "2026-12-03T10:00:01Z",
          delivered_at: null,
        }),
      ],
      [],
    );
    rows[1]!.replied_at = "2026-12-04T10:00:00Z";
    expect(
      rows
        .filter((r) => matchesFilter(r, "abriu_sem_resposta"))
        .map((r) => r.recipient_id),
    ).toEqual(["a"]);
    expect(
      rows
        .filter((r) => matchesFilter(r, "nao_abriu"))
        .map((r) => r.recipient_id),
    ).toEqual(["c"]);
    expect(summarize(rows)).toMatchObject({
      destinatarios: 4,
      abriram: 2,
      responderam: 1,
      abriram_sem_resposta: 1,
      bounces: 1,
      entregues: 3,
    });
  });
  it("ordena pela atividade mais recente, sem atividade no fim", () => {
    const rows = buildTracking(
      [
        rec("a"),
        rec("b", { opened_at: "2026-12-04T09:00:00Z" }),
        rec("c", { opened_at: "2026-12-05T09:00:00Z" }),
      ],
      [],
    );
    expect(sortByActivity(rows).map((r) => r.recipient_id)).toEqual([
      "c",
      "b",
      "a",
    ]);
  });
  it("telefone: últimos 9 dígitos", () => {
    expect(phoneTail("+351 912 345 678")).toBe("912345678");
    expect(phoneTail("123")).toBeNull();
  });
  it("limites do dia em Lisboa (inverno e verão)", () => {
    expect(lisbonDayStartIso("2026-12-03")).toBe("2026-12-03T00:00:00.000Z");
    expect(lisbonDayEndExclusiveIso("2026-12-03")).toBe(
      "2026-12-04T00:00:00.000Z",
    );
    expect(lisbonDayStartIso("2026-07-10")).toBe("2026-07-09T23:00:00.000Z");
  });
});
