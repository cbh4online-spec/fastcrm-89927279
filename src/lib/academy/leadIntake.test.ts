/* eslint-disable @typescript-eslint/no-explicit-any */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  ACADEMY_SOURCE,
  ACADEMY_WORKSPACE_ID,
  handleIntakeRequest,
  mergeAcademyTags,
  signAcademyBody,
} from "./leadIntake.server";

// Base de dados em memória: os testes nunca tocam no myMYA Hub.
type Row = Record<string, any>;
const digits9 = (v: unknown) => String(v ?? "").replace(/\D/g, "").slice(-9);

class FakeDb {
  tables: Record<string, Row[]> = {};
  touched = new Set<string>();
  rpcs: string[] = [];
  private seq = 0;

  rows(table: string): Row[] {
    return (this.tables[table] ??= []);
  }
  seed(table: string, row: Row): Row {
    const full = { id: this.id(), created_at: "2026-12-01T10:00:00.000Z", updated_at: "2026-12-01T10:00:00.000Z", ...row };
    this.rows(table).push(full);
    return full;
  }
  id(): string {
    this.seq += 1;
    return `00000000-0000-4000-8000-${String(this.seq).padStart(12, "0")}`;
  }
  from(table: string) {
    this.touched.add(table);
    return new FakeQuery(this, table);
  }
  rpc(name: string, args: Row) {
    this.rpcs.push(name);
    if (name !== "lead_find_existing") return Promise.resolve({ data: null, error: { message: "unknown rpc" } });
    const lead = this.rows("leads").find(
      (l) =>
        l["workspace_id"] === args["p_workspace"] &&
        !l["archived_at"] &&
        ((args["p_email"] && String(l["email"] ?? "").toLowerCase() === String(args["p_email"]).toLowerCase()) ||
          (args["p_phone"] && l["phone"] && digits9(l["phone"]) === digits9(args["p_phone"]))),
    );
    return Promise.resolve({ data: lead ? [{ id: lead["id"], name: lead["name"], matched_by: "phone" }] : [], error: null });
  }
  uniqueViolation(table: string, row: Row): Row | null {
    const same = (keys: string[]) => this.rows(table).some((r) => keys.every((k) => r[k] === row[k]));
    if (table === "academy_intake_events" && same(["workspace_id", "external_id", "event"])) return { code: "23505" };
    if (table === "outreach_validations" && same(["workspace_id", "entity_type", "entity_id"])) return { code: "23505" };
    if (table === "leads" && row["phone"]) {
      // Regra do myMYA Hub: telefone normalizado já usado por uma lead ativa.
      const dup = this.rows("leads").find((l) => !l["archived_at"] && l["phone"] && digits9(l["phone"]) === digits9(row["phone"]));
      if (dup) return { code: "23505", details: `existing_lead_id=${dup["id"]}` };
    }
    return null;
  }
}

class FakeQuery {
  private filters: Array<(r: Row) => boolean> = [];
  private orders: Array<{ col: string; asc: boolean }> = [];
  private max: number | null = null;
  private op: "select" | "insert" | "update" = "select";
  private payload: Row | null = null;
  private single = false;
  constructor(private db: FakeDb, private table: string) {}

  select() { return this; }
  insert(row: Row) { this.op = "insert"; this.payload = row; return this; }
  update(patch: Row) { this.op = "update"; this.payload = patch; return this; }
  eq(col: string, value: unknown) { this.filters.push((r) => r[col] === value); return this; }
  is(col: string, value: unknown) { this.filters.push((r) => (r[col] ?? null) === value); return this; }
  or(expr: string) {
    const tests = expr.split(",").map((part) => {
      const [col = "", op = "", ...rest] = part.split(".");
      const value = rest.join(".");
      return (r: Row) => (op === "ilike" ? String(r[col] ?? "").toLowerCase() === value.toLowerCase() : r[col] === value);
    });
    this.filters.push((r) => tests.some((t) => t(r)));
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) { this.orders.push({ col, asc: opts?.ascending !== false }); return this; }
  limit(n: number) { this.max = n; return this; }
  maybeSingle() { this.single = true; return this; }

  private run(): { data: any; error: Row | null } {
    const rows = this.db.rows(this.table);
    if (this.op === "insert" && this.payload) {
      const violation = this.db.uniqueViolation(this.table, this.payload);
      if (violation) return { data: null, error: violation };
      const row = this.db.seed(this.table, { updated_at: new Date(Date.now()).toISOString(), ...this.payload });
      return { data: this.single ? row : [row], error: null };
    }
    let matched = rows.filter((r) => this.filters.every((f) => f(r)));
    if (this.op === "update" && this.payload) {
      for (const r of matched) Object.assign(r, this.payload);
      return { data: this.single ? (matched[0] ?? null) : matched, error: null };
    }
    for (const o of [...this.orders].reverse()) {
      matched = [...matched].sort((a, b) => {
        const av = a[o.col] ?? "", bv = b[o.col] ?? "";
        return (av < bv ? -1 : av > bv ? 1 : 0) * (o.asc ? 1 : -1);
      });
    }
    if (this.max !== null) matched = matched.slice(0, this.max);
    return { data: this.single ? (matched[0] ?? null) : matched, error: null };
  }
  then<T>(resolve: (v: { data: any; error: Row | null }) => T) { return Promise.resolve(this.run()).then(resolve); }
}

const SECRET = "segredo-de-teste";
const NOW = new Date("2026-12-22T15:00:00.000Z");

async function send(db: FakeDb, body: Row, opts: { secret?: string | null; signWith?: string; tsOffsetSec?: number; logs?: Row[] } = {}) {
  const raw = JSON.stringify(body);
  const ts = String(Math.floor(NOW.getTime() / 1000) + (opts.tsOffsetSec ?? 0));
  const sig = await signAcademyBody(opts.signWith ?? SECRET, ts, raw);
  let adminCalls = 0;
  const res = await handleIntakeRequest(
    new Request("https://x.test/api/public/academy-lead-intake", {
      method: "POST",
      headers: { "content-type": "application/json", "x-academy-timestamp": ts, "x-academy-signature": `sha256=${sig}` },
      body: raw,
    }),
    {
      secret: opts.secret === undefined ? SECRET : opts.secret,
      getAdmin: () => { adminCalls += 1; return db; },
      now: () => NOW,
      log: (e) => opts.logs?.push(e),
    },
  );
  return { status: res.status, body: (await res.json()) as Row, adminCalls };
}

const base = {
  external_id: "acad-123",
  event: "info",
  name: "Maria Teste",
  email: "Maria.Teste@exemplo.pt",
  phone: "912 345 678",
  course: "Tricologia Avançada",
  campaign: "Janeiro 2027",
  utm_source: "instagram",
  utm_medium: "social",
  profession: "Cabeleireira",
  company: "Salão Exemplo",
  locality: "Porto",
  notes: "Quer saber datas.",
};

describe("academy-lead-intake: autenticação", () => {
  it("sem segredo configurado responde 503 e não toca na base de dados", async () => {
    const db = new FakeDb();
    const r = await send(db, base, { secret: null });
    expect(r.status).toBe(503);
    expect(r.adminCalls).toBe(0);
    expect(db.touched.size).toBe(0);
  });

  it("assinatura feita com outro segredo é recusada sem gravar nada", async () => {
    const db = new FakeDb();
    const r = await send(db, base, { signWith: "outro-segredo" });
    expect(r.status).toBe(401);
    expect(r.body["reason"]).toBe("bad_signature");
    expect(r.adminCalls).toBe(0);
    expect(db.rows("leads")).toHaveLength(0);
  });

  it("timestamp fora da janela de 5 minutos é recusado, dentro é aceite", async () => {
    const db = new FakeDb();
    expect((await send(db, base, { tsOffsetSec: -301 })).body["reason"]).toBe("timestamp_out_of_window");
    expect((await send(db, base, { tsOffsetSec: 301 })).status).toBe(401);
    expect(db.rows("leads")).toHaveLength(0);
    expect((await send(db, base, { tsOffsetSec: -299 })).status).toBe(200);
  });

  it("o pedido não pode escolher o workspace nem enviar campos desconhecidos", async () => {
    const db = new FakeDb();
    const r = await send(db, { ...base, workspace_id: "11111111-1111-4111-8111-111111111111" });
    expect(r.status).toBe(400);
    expect(r.body["fields"]).toEqual(["unknown_fields"]);
    expect(db.rows("leads")).toHaveLength(0);
  });

  it("exige email ou telefone e um evento conhecido", async () => {
    const db = new FakeDb();
    expect((await send(db, { external_id: "a", event: "info", name: "X" })).status).toBe(400);
    expect((await send(db, { ...base, event: "refund" })).status).toBe(400);
  });
});

describe("academy-lead-intake: lead nova", () => {
  it("cria a lead no myMYA Hub com origem, formação, campanha, etiquetas e nota", async () => {
    const db = new FakeDb();
    const r = await send(db, base);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ ok: true, duplicate: false, result: "created" });
    const [lead] = db.rows("leads");
    expect(lead).toMatchObject({
      workspace_id: ACADEMY_WORKSPACE_ID,
      source: ACADEMY_SOURCE,
      status: "new",
      name: "Maria Teste",
      email: "maria.teste@exemplo.pt",
      phone: "+351912345678",
      origin_course: "Tricologia Avançada",
      origin_campaign: "Janeiro 2027",
      tags: ["Academy", "academy-info"],
    });
    expect(lead?.["assigned_to"]).toBeUndefined();
    for (const piece of ["instagram / social", "Profissão: Cabeleireira", "Localidade: Porto", "Quer saber datas.", "ref academy:acad-123:info"]) {
      expect(lead?.["notes"]).toContain(piece);
    }
    expect(r.body["lead_id"]).toBe(lead?.["id"]);
  });

  it.each([
    ["info", "academy-info"],
    ["masterclass", "academy-masterclass"],
    ["checkout_started", "academy-checkout-abandonado"],
    ["purchase", "academy-aluno"],
    ["waitlist", "academy-lista-espera"],
  ])("evento %s recebe a etiqueta %s", async (event, tag) => {
    const db = new FakeDb();
    await send(db, { ...base, event });
    expect(db.rows("leads")[0]?.["tags"]).toEqual(["Academy", tag]);
  });
});

describe("academy-lead-intake: consentimento", () => {
  it("sem marketing_consent não regista base para contacto comercial", async () => {
    const db = new FakeDb();
    await send(db, base);
    await send(db, { ...base, external_id: "acad-124", email: "outra@exemplo.pt", phone: "913 000 111", marketing_consent: false });
    expect(db.rows("leads")).toHaveLength(2);
    expect(db.rows("outreach_validations")).toHaveLength(0);
    expect(db.rows("leads")[0]?.["notes"]).toContain("Consentimento de marketing: não dado");
  });

  it("com marketing_consent regista um consentimento por confirmar, com a data dada", async () => {
    const db = new FakeDb();
    const r = await send(db, { ...base, marketing_consent: true, marketing_consent_at: "2026-12-20T09:30:00Z" });
    expect(db.rows("outreach_validations")).toHaveLength(1);
    expect(db.rows("outreach_validations")[0]).toMatchObject({
      entity_type: "lead",
      entity_id: r.body["lead_id"],
      legal_basis: "consent",
      is_validated: false,
      consent_recorded_at: "2026-12-20T09:30:00Z",
      allowed_channels: ["email", "whatsapp"],
    });
  });

  it("a origem da Academy não entra na regra que regista consentimento automático", () => {
    const dir = join(process.cwd(), "drizzle/migrations");
    const latest = readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .map((f) => readFileSync(join(dir, f), "utf8"))
      .filter((sql) => sql.includes("FUNCTION public.lead_is_inbound_request"))
      .pop();
    const body = /FUNCTION public\.lead_is_inbound_request[\s\S]*?\$\$([\s\S]*?)\$\$/.exec(latest ?? "")?.[1] ?? "";
    expect(body).toContain("meta_lead_ads");
    expect(body.toLowerCase()).not.toContain(ACADEMY_SOURCE.toLowerCase());
    expect(body.toLowerCase()).not.toContain("academy");
  });
});

describe("academy-lead-intake: lead existente", () => {
  it("junta etiquetas e nota, preenche só vazios e nunca muda origem, estado nem responsável", async () => {
    const db = new FakeDb();
    const existing = db.seed("leads", {
      workspace_id: ACADEMY_WORKSPACE_ID, name: "Maria T.", email: null, phone: "912345678", source: "meta_lead_ads",
      status: "in_progress", assigned_to: "user-1", tags: ["VIP", "pharliss"], notes: "Nota antiga.",
      company_name: "Salão Antigo", city: null, origin_course: null, origin_campaign: "Campanha Meta", archived_at: null,
    });
    const r = await send(db, base);
    expect(r.body).toMatchObject({ result: "updated", lead_id: existing["id"], duplicate: false });
    expect(db.rows("leads")).toHaveLength(1);
    expect(existing).toMatchObject({
      name: "Maria T.", source: "meta_lead_ads", status: "in_progress", assigned_to: "user-1",
      tags: ["VIP", "pharliss", "Academy", "academy-info"],
      email: "maria.teste@exemplo.pt", phone: "912345678",
      company_name: "Salão Antigo", city: "Porto",
      origin_course: "Tricologia Avançada", origin_campaign: "Campanha Meta",
    });
    expect(existing["notes"].startsWith("Nota antiga.\n\n[myMIA Academy")).toBe(true);
  });

  it("telefone recusado pela regra de duplicados liga à lead existente em vez de falhar", async () => {
    const db = new FakeDb();
    // A procura não encontra a lead (telefone gravado noutro formato); a base de dados recusa a criação.
    const active = db.seed("leads", { workspace_id: ACADEMY_WORKSPACE_ID, name: "Fora", phone: "+351 912 345 678", tags: [], notes: null, archived_at: null });
    db.rpc = () => Promise.resolve({ data: [], error: null }) as any;
    const r = await send(db, { ...base, email: null });
    expect(r.body).toMatchObject({ result: "updated", lead_id: active["id"] });
    expect(db.rows("leads")).toHaveLength(1);
  });

  it("contacto ativo sem lead: responde already_contact e marca o contacto", async () => {
    const db = new FakeDb();
    const contact = db.seed("contacts", { workspace_id: ACADEMY_WORKSPACE_ID, email: "maria.teste@exemplo.pt", phone: null, tags: ["cliente"], notes: null, archived_at: null });
    const r = await send(db, { ...base, event: "masterclass" });
    expect(r.body).toMatchObject({ result: "already_contact", contact_id: contact["id"] });
    expect(db.rows("leads")).toHaveLength(0);
    expect(contact["tags"]).toEqual(["cliente", "Academy", "academy-masterclass"]);
    expect(contact["notes"]).toContain("Inscrição na masterclass");
  });

  it("lead arquivada não é reaberta nem alterada", async () => {
    const db = new FakeDb();
    const archived = db.seed("leads", { workspace_id: ACADEMY_WORKSPACE_ID, name: "Antiga", email: "maria.teste@exemplo.pt", phone: null, tags: ["x"], notes: null, archived_at: "2026-11-01T00:00:00Z" });
    const r = await send(db, { ...base, phone: null });
    expect(r.body).toMatchObject({ result: "skipped", reason: "lead_archived" });
    expect(db.rows("leads")).toHaveLength(1);
    expect(archived["tags"]).toEqual(["x"]);
  });
});

describe("academy-lead-intake: repetição e compra", () => {
  it("repetir o mesmo pedido não duplica lead, nota, etiquetas nem consentimento", async () => {
    const db = new FakeDb();
    const body = { ...base, marketing_consent: true };
    const first = await send(db, body);
    const notes = db.rows("leads")[0]?.["notes"];
    const second = await send(db, body);
    expect(second.status).toBe(200);
    expect(second.body).toMatchObject({ duplicate: true, result: "created", lead_id: first.body["lead_id"] });
    expect(db.rows("leads")).toHaveLength(1);
    expect(db.rows("leads")[0]?.["notes"]).toBe(notes);
    expect(db.rows("leads")[0]?.["tags"]).toEqual(["Academy", "academy-info"]);
    expect(db.rows("outreach_validations")).toHaveLength(1);
    expect(db.rows("academy_intake_events")).toHaveLength(1);
  });

  it("pedido que falhou a meio é retomado sem repetir a nota", async () => {
    const db = new FakeDb();
    await send(db, base);
    const event = db.rows("academy_intake_events")[0]!;
    event["status"] = "failed";
    const again = await send(db, base);
    expect(again.body).toMatchObject({ duplicate: false, result: "updated" });
    expect(db.rows("leads")).toHaveLength(1);
    expect(db.rows("leads")[0]?.["notes"].match(/ref academy:acad-123:info/g)).toHaveLength(1);
  });

  it("pedido igual ainda em curso responde 409 sem gravar outra vez", async () => {
    const db = new FakeDb();
    db.seed("academy_intake_events", { workspace_id: ACADEMY_WORKSPACE_ID, external_id: "acad-123", event: "info", status: "processing", updated_at: new Date(NOW.getTime() - 30_000).toISOString() });
    const r = await send(db, base);
    expect(r.status).toBe(409);
    expect(db.rows("leads")).toHaveLength(0);
  });

  it("compra depois do checkout retira só a etiqueta de checkout abandonado", async () => {
    const db = new FakeDb();
    await send(db, { ...base, event: "checkout_started" });
    const lead = db.rows("leads")[0]!;
    lead["tags"] = [...lead["tags"], "VIP"];
    lead["status"] = "in_progress";
    const r = await send(db, { ...base, event: "purchase" });
    expect(r.body).toMatchObject({ result: "updated", lead_id: lead["id"] });
    expect(lead["tags"]).toEqual(["Academy", "VIP", "academy-aluno"]);
    expect(lead["status"]).toBe("in_progress");
    expect(lead["source"]).toBe(ACADEMY_SOURCE);
    expect(db.rows("leads")).toHaveLength(1);
  });

  it("um checkout que chega depois da compra não repõe a etiqueta de abandonado", () => {
    expect(mergeAcademyTags(["Academy", "academy-aluno"], "checkout_started").tags).toEqual(["Academy", "academy-aluno"]);
    expect(mergeAcademyTags(["academy-checkout-abandonado", "outra"], "info").tags).toEqual(["academy-checkout-abandonado", "outra", "Academy", "academy-info"]);
  });
});

describe("academy-lead-intake: sem envios e sem dados pessoais nos registos", () => {
  it("só toca em leads, contactos, consentimento e no registo de pedidos", async () => {
    const db = new FakeDb();
    await send(db, { ...base, marketing_consent: true });
    await send(db, { ...base, event: "purchase" });
    expect([...db.touched].sort()).toEqual(["academy_intake_events", "contacts", "leads", "outreach_validations"]);
    expect(db.rpcs.every((n) => n === "lead_find_existing")).toBe(true);
  });

  it("os registos não levam nome, email, telefone nem notas", async () => {
    const db = new FakeDb();
    const logs: Row[] = [];
    await send(db, base, { logs });
    await send(db, { ...base, event: "nope" }, { logs });
    await send(db, base, { logs, signWith: "x" });
    const text = JSON.stringify(logs).toLowerCase();
    expect(logs).toHaveLength(3);
    for (const secret of ["maria", "exemplo.pt", "912", "cabeleireira", "quer saber", SECRET]) expect(text).not.toContain(secret);
  });
});
