import { describe, expect, it } from "vitest";
import { compareTasksByDayAndPriority, normalizeTaskPriority, sortTasksByDayAndPriority } from "./taskPriority";

const t = (id: string, due_at: string | null, priority: string | null = null) => ({ id, due_at, priority, status: "pending" });

describe("normalizeTaskPriority", () => {
  it("vazio conta como Média e «urgent» como Alta", () => {
    expect(normalizeTaskPriority(null)).toBe("medium");
    expect(normalizeTaskPriority("urgent")).toBe("high");
    expect(normalizeTaskPriority("low")).toBe("low");
  });
});

describe("sortTasksByDayAndPriority", () => {
  it("ordena por dia, depois importância, depois hora; sem data no fim", () => {
    const sorted = sortTasksByDayAndPriority([
      t("sem-data", null, "high"),
      t("dia5-baixa", "2026-12-05T09:00:00.000Z", "low"),
      t("dia4-media-10h", "2026-12-04T10:00:00.000Z"),
      t("dia4-alta-16h", "2026-12-04T16:00:00.000Z", "high"),
      t("dia4-media-9h", "2026-12-04T09:00:00.000Z", "medium"),
      t("dia4-media-diainteiro", "2026-12-04T00:00:00.000Z"),
    ]);
    expect(sorted.map((x) => x.id)).toEqual([
      "dia4-alta-16h",
      "dia4-media-diainteiro",
      "dia4-media-9h",
      "dia4-media-10h",
      "dia5-baixa",
      "sem-data",
    ]);
  });
  it("comparação estável entre iguais", () => {
    expect(compareTasksByDayAndPriority(t("a", "2026-12-04T10:00:00.000Z"), t("b", "2026-12-04T10:00:00.000Z"))).toBe(0);
  });
});
