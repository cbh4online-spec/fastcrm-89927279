import { describe, expect, it, vi } from "vitest";
import { configureConnectionWebhooks } from "../../supabase/functions/_shared/zapiConnectionWebhooks";

describe("connection receipt callbacks", () => {
  it("registers message-status with the same authenticated URL", async () => {
    const call = vi.fn(async () => new Response(null, { status: 200 }));
    expect(await configureConnectionWebhooks(call, "https://example.test/callback?secret=test")).toBe(true);
    expect(call).toHaveBeenCalledWith("/update-webhook-message-status", {
      method: "PUT", body: JSON.stringify({ value: "https://example.test/callback?secret=test" }),
    });
    expect(call).toHaveBeenCalledTimes(4);
  });
  it("never reports configured after a refused callback or network failure", async () => {
    const call = vi.fn(async (path: string) => {
      if (path.endsWith("received")) throw new Error("offline");
      return new Response(null, { status: path.endsWith("message-status") ? 400 : 200 });
    });
    expect(await configureConnectionWebhooks(call, "https://example.test/callback")).toBe(false);
    expect(call).toHaveBeenCalledTimes(4);
  });
});