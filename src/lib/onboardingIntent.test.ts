import { beforeEach, describe, expect, it } from "vitest";
import { parseTrialPlanParam, readOnboardingIntent, saveOnboardingIntent } from "./onboardingIntent";

describe("parseTrialPlanParam", () => {
  it("maps the site plan names to billing_plans codes", () => {
    expect(parseTrialPlanParam("start")).toBe("starter");
    expect(parseTrialPlanParam("GROW")).toBe("growth");
    expect(parseTrialPlanParam("pro")).toBe("pro");
    expect(parseTrialPlanParam("enterprise")).toBeNull();
    expect(parseTrialPlanParam(null)).toBeNull();
  });
});

describe("saveOnboardingIntent", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the trial plan chosen on the site when signup saves name and email", () => {
    saveOnboardingIntent({ trialPlan: "growth" });
    saveOnboardingIntent({ name: "Ana", email: "ana@example.com" });
    const intent = readOnboardingIntent();
    expect(intent?.trialPlan).toBe("growth");
    expect(intent?.name).toBe("Ana");
  });
});
