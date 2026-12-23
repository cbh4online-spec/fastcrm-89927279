import { describe, expect, it, vi } from "vitest";
import {
  STARTER_PACKS,
  STARTER_PACK_TRIGGERS,
  getStarterPack,
} from "@/config/businessModelStarterPacks";
import { applyStarterPack } from "@/lib/onboarding/applyStarterPack";

const FIELD_TYPES = ["text", "number", "select", "date", "boolean"];
const FORM_FIELD_TYPES = ["text", "email", "phone", "select", "textarea"];

describe("STARTER_PACKS", () => {
  it("has unique ids and labels", () => {
    expect(new Set(STARTER_PACKS.map((p) => p.id)).size).toBe(STARTER_PACKS.length);
    expect(new Set(STARTER_PACKS.map((p) => p.label)).size).toBe(STARTER_PACKS.length);
  });

  it("never targets salons, clinics or aesthetics (served by myMIA)", () => {
    const text = JSON.stringify(STARTER_PACKS).toLowerCase();
    for (const word of ["salão", "salões", "clínica", "estética", "cabeleireiro"]) {
      expect(text).not.toContain(word);
    }
  });

  for (const pack of STARTER_PACKS) {
    describe(pack.id, () => {
      it("has a pipeline with sequential positions and a won stage", () => {
        const { stages } = pack.config.pipeline;
        expect(stages.length).toBeGreaterThanOrEqual(4);
        stages.forEach((s, i) => expect(s.position).toBe(i + 1));
        expect(stages.every((s) => /^#[0-9a-f]{6}$/i.test(s.color))).toBe(true);
      });

      it("uses only field and trigger types the database accepts", () => {
        const fields = Object.values(pack.config.customFields).flat();
        for (const f of fields) {
          expect(FIELD_TYPES).toContain(f.field_type);
          if (f.field_type === "select") expect(f.options?.length).toBeGreaterThan(0);
        }
        for (const form of pack.config.forms) {
          for (const f of form.fields) expect(FORM_FIELD_TYPES).toContain(f.type);
        }
        for (const a of pack.config.automations) {
          expect(STARTER_PACK_TRIGGERS as readonly string[]).toContain(a.trigger);
        }
      });

      it("has no duplicate custom field names per entity", () => {
        for (const list of Object.values(pack.config.customFields)) {
          expect(new Set(list.map((f) => f.name)).size).toBe(list.length);
        }
      });
    });
  }
});

describe("getStarterPack", () => {
  it("finds a pack by id or by its label, case-insensitively", () => {
    expect(getStarterPack("distribuicao")?.id).toBe("distribuicao");
    expect(getStarterPack("Formação e eventos")?.id).toBe("formacao");
    expect(getStarterPack("  subscrições e avenças ")?.id).toBe("avencas");
  });

  it("returns undefined for other sectors or empty values", () => {
    expect(getStarterPack("Indústria")).toBeUndefined();
    expect(getStarterPack("")).toBeUndefined();
    expect(getStarterPack(null)).toBeUndefined();
  });
});

type Call = { table: string; op: string; payload?: unknown };

function fakeDb(opts: { hasDefault?: boolean | undefined; failTable?: string | undefined } = {}) {
  const calls: Call[] = [];
  const result = (table: string) =>
    opts.failTable === table ? { data: null, error: { message: `${table} failed` } } : { data: null, error: null };
  const from = vi.fn((table: string) => ({
    select: () => ({
      eq: () => ({
        eq: () => ({
          limit: async () => ({ data: opts.hasDefault ? [{ id: "p0" }] : [], error: null }),
        }),
      }),
    }),
    insert: (payload: unknown) => {
      calls.push({ table, op: "insert", payload });
      const r = result(table);
      return {
        select: () => ({
          single: async () => (r.error ? r : { data: { id: "pipe-1" }, error: null }),
        }),
        then: (resolve: (v: unknown) => void) => resolve(r),
      };
    },
    upsert: async (payload: unknown) => {
      calls.push({ table, op: "upsert", payload });
      return result(table);
    },
  }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { db: { from } as any, calls };
}

describe("applyStarterPack", () => {
  const pack = getStarterPack("distribuicao")!;

  it("creates pipeline, stages, fields, form and pending suggestions", async () => {
    const { db, calls } = fakeDb();
    const res = await applyStarterPack(db, "ws-1", "user-1", pack);

    expect(res.errors).toEqual([]);
    expect(res.pipeline).toBe(true);
    expect(res.stages).toBe(pack.config.pipeline.stages.length);
    expect(res.forms).toBe(1);
    expect(res.automationSuggestions).toBe(pack.config.automations.length);

    const pipeline = calls.find((c) => c.table === "pipelines")!.payload as { is_default: boolean };
    expect(pipeline.is_default).toBe(true);

    const stages = calls.find((c) => c.table === "pipeline_stages")!.payload as { pipeline_id: string }[];
    expect(stages.every((s) => s.pipeline_id === "pipe-1")).toBe(true);

    const suggestions = calls.find((c) => c.table === "automation_suggestions")!.payload as { status: string }[];
    expect(suggestions.every((s) => s.status === "pending")).toBe(true);
  });

  it("does not take over an existing default pipeline", async () => {
    const { db, calls } = fakeDb({ hasDefault: true });
    await applyStarterPack(db, "ws-1", "user-1", pack);
    const pipeline = calls.find((c) => c.table === "pipelines")!.payload as { is_default: boolean };
    expect(pipeline.is_default).toBe(false);
  });

  it("keeps going and reports errors instead of throwing", async () => {
    const { db } = fakeDb({ failTable: "custom_fields" });
    const res = await applyStarterPack(db, "ws-1", "user-1", pack);
    expect(res.errors).toEqual(["custom_fields: custom_fields failed"]);
    expect(res.forms).toBe(1);
    expect(res.automationSuggestions).toBeGreaterThan(0);
  });
});
