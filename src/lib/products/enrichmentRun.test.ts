import { describe, expect, it } from "vitest";
import { addResults, EMPTY_TOTALS } from "./enrichmentRun";

describe("addResults", () => {
  it("conta preenchidos, sem fonte e erros, e ignora adiamentos", () => {
    const totals = addResults(EMPTY_TOTALS, [
      { product_id: "1", outcome: "succeeded", applied: 7, for_review: 1 },
      { product_id: "2", outcome: "succeeded", applied: 0, for_review: 2 },
      { product_id: "3", outcome: "no_data" },
      { product_id: "4", outcome: "failed" },
      { product_id: "5", outcome: "deferred" },
    ]);
    expect(totals).toEqual({ processed: 4, filled: 1, appliedFields: 7, forReview: 3, noSource: 1, failed: 1 });
  });
});
