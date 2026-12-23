/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from "vitest";

import {
  GAMES_CUSTOMER_TAG,
  GAMES_NO_CONSENT_NOTE,
  GAMES_REFUND_REASON,
  GAMES_REFUND_TAG,
  GAMES_SOURCE,
  GAMES_WORKSPACE_ID,
  gameTag,
  handleGamesIntakeRequest,
  signGamesBody,
} from "./gamesIntake.server";

// Base de dados em memória: os testes nunca tocam no workspace Business Game CEO.
type Row = Record<string, any>;
const OTHER_WS = "11111111-1111-4111-8111-111111111111";
const OWNER = "99999999-9999-4999-8999-999999999999";

class FakeDb {
  tables: Record<string, Row[]> = {};
  touched = new Set<string>();
  failOn: { table: string; op: "insert" | "update" } | null = null;
  private seq = 0;

  constructor() {
    this.seed("workspaces", { id: GAMES_WORKSPACE_ID, owner_id: OWNER });
    this.seed("pipeline_stages", { workspace_id: GAMES_WORKSPACE_ID, name: "Proposta", probability: 70, position: 3, pipeline_id: "p1" });
    this.seed("pipeline_stages", { id: "stage-fechado", workspace_id: GAMES_WORKSPACE_ID, name: "Fechado", probability: 100, position: 4, pipeline_id: "p1" });
    this.touched.clear();
  }
  rows(table: string): Row[] {
    return (this.tables[table] ??= []);
  }
  seed(table: string, row: Row): Row {
    this.seq += 1;
    const stamp = new Date(Date.UTC(2026, 10, 1, 10, 0, this.seq)).toISOString();
    const full = { id: `00000000-0000-4000-8000-${String(this.seq).padStart(12, "0")}`, created_at: stamp, updated_at: stamp, ...row };
    this.rows(table).push(full);
    return full;
  }
  from(table: string) {
    this.touched.add(table);
    return new FakeQuery(this, table);
  }
  uniqueViolation(table: string, row: Row): boolean {
    const same = (keys: string[]) => this.rows(table).some((r) => keys.every((k) => r[k] === row[k]));
    if (table === "games_intake_events") return same(["workspace_id", "external_id"]);
    if (table === "outreach_validations") return same(["workspace_id", "entity_type", "entity_id"]);
    return false;
  }
}

const likeToRegex = (pattern: string) =>
  new RegExp(`^${pattern.replace(/\\(.)|[%_]|[.*+?^${}()|[\]]/g, (m, esc) => (esc ? esc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : m === "%" ? ".*" : m === "_" ? "." : `\\${m}`))}$`, "is");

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
  ilike(col: string, pattern: string) { const re = likeToRegex(pattern); this.filters.push((r) => re.test(String(r[col] ?? ""))); return this; }
  contains(col: string, obj: Row) { this.filters.push((r) => Object.entries(obj).every(([k, v]) => r[col]?.[k] === v)); return this; }
  order(col: string, opts?: { ascending?: boolean }) { this.orders.push({ col, asc: opts?.ascending !== false }); return this; }
  limit(n: number) { this.max = n; return this; }
  maybeSingle() { this.single = true; return this; }

  private run(): { data: any; error: Row | null } {
    const rows = this.db.rows(this.table);
    if (this.db.failOn && this.db.failOn.table === this.table && this.db.failOn.op === this.op) {
      return { data: null, error: { code: "XX000" } };
    }
    if (this.op === "insert" && this.payload) {
      if (this.db.uniqueViolation(this.table, this.payload)) return { data: null, error: { code: "23505" } };
      const row = this.db.seed(this.table, this.payload);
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
const NOW = new Date("2026-12-22T20:00:00.000Z");

type SendOpts = { secret?: string | null; signWith?: string; tsOffsetSec?: number; logs?: Row[]; rawSignature?: string; omitHeaders?: boolean };

async function send(db: FakeDb, body: Row, opts: SendOpts = {}) {
  const raw = JSON.stringify(body);
  const ts = String(Math.floor(NOW.getTime() / 1000) + (opts.tsOffsetSec ?? 0));
  const sig = opts.rawSignature ?? `sha256=${await signGamesBody(opts.signWith ?? SECRET, ts, raw)}`;
  let adminCalls = 0;
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (!opts.omitHeaders) Object.assign(headers, { "x-games-timestamp": ts, "x-games-signature": sig });
  const res = await handleGamesIntakeRequest(new Request("https://x.test/api/public/games-intake", { method: "POST", headers, body: raw }), {
    secret: opts.secret === undefined ? SECRET : opts.secret,
    getAdmin: () => { adminCalls += 1; return db; },
    now: () => NOW,
    log: (e) => opts.logs?.push(e),
  });
  return { status: res.status, body: (await res.json()) as Row, adminCalls };
}

const base = {
  external_id: "evt-1",
  event: "lead_created",
  email: "Ana.Silva@Exemplo.pt",
  name: "Ana Silva",
  phone: "912 345 678",
  game: "Business Game CEO",
  level: 1,
  campaign: "Desafio Janeiro",
  utm_source: "instagram",
};
const EMAIL = "ana.silva@exemplo.pt";
const purchase = { ...base, external_id: "evt-buy", event: "purchase_paid", product: "Licença Anual", amount: 97, currency: "eur" };

const inWs = (db: FakeDb, table: string) => db.rows(table).filter((r) => r["workspace_id"] === GAMES_WORKSPACE_ID);
const consentOf = (db: FakeDb, id: string) => db.rows("outreach_validations").find((r) => r["entity_id"] === id);

describe("games-intake: autenticação", () => {
  it("sem segredo configurado responde 503 e não toca na base de dados", async () => {
    const db = new FakeDb();
    const r = await send(db, base, { secret: null });
    expect(r.status).toBe(503);
    expect(r.body["error"]).toBe("not_configured");
    expect(r.adminCalls).toBe(0);
    expect(db.touched.size).toBe(0);
  });

  it("assinatura errada é recusada sem gravar nada", async () => {
    const db = new FakeDb();
    for (const opts of [{ signWith: "outro-segredo" }, { rawSignature: "sha256=abc" }, { rawSignature: `sha256=${"0".repeat(64)}` }] as SendOpts[]) {
      const r = await send(db, base, opts);
      expect(r.status).toBe(401);
      expect(r.body["reason"]).toBe("bad_signature");
      expect(r.adminCalls).toBe(0);
    }
    expect((await send(db, base, { omitHeaders: true })).body["reason"]).toBe("missing_headers");
    expect(db.touched.size).toBe(0);
  });

  it("assinatura com mais de 5 minutos é recusada; dentro da janela é aceite", async () => {
    const db = new FakeDb();
    for (const offset of [-301, 301]) {
      const r = await send(db, base, { tsOffsetSec: offset });
      expect(r.status).toBe(401);
      expect(r.body["reason"]).toBe("timestamp_out_of_window");
    }
    expect(db.touched.size).toBe(0);
    expect((await send(db, base, { tsOffsetSec: -299 })).status).toBe(200);
  });

  it("um corpo alterado depois de assinado é recusado", async () => {
    const db = new FakeDb();
    const ts = String(Math.floor(NOW.getTime() / 1000));
    const sig = await signGamesBody(SECRET, ts, JSON.stringify(base));
    const res = await handleGamesIntakeRequest(
      new Request("https://x.test/api/public/games-intake", {
        method: "POST",
        headers: { "x-games-timestamp": ts, "x-games-signature": `sha256=${sig}` },
        body: JSON.stringify({ ...base, email: "outra@exemplo.pt" }),
      }),
      { secret: SECRET, getAdmin: () => db, now: () => NOW },
    );
    expect(res.status).toBe(401);
    expect(db.touched.size).toBe(0);
  });
});

describe("games-intake: validação", () => {
  it("evento desconhecido responde 422 e não grava", async () => {
    const db = new FakeDb();
    const r = await send(db, { ...base, event: "newsletter" });
    expect(r.status).toBe(422);
    expect(r.body["error"]).toBe("unknown_event");
    expect(db.touched.size).toBe(0);
  });

  it("sem email, sem external_id ou compra sem valor: 422", async () => {
    const db = new FakeDb();
    const { email: _e, ...noEmail } = base;
    const { external_id: _x, ...noId } = base;
    const { amount: _a, ...noAmount } = purchase;
    for (const [body, field] of [[noEmail, "email"], [noId, "external_id"], [noAmount, "amount"]] as Array<[Row, string]>) {
      const r = await send(db, body);
      expect(r.status).toBe(422);
      expect(r.body["fields"]).toContain(field);
    }
    expect(db.touched.size).toBe(0);
  });

  it("workspace enviado no corpo é ignorado: escreve só no workspace fixo", async () => {
    const db = new FakeDb();
    const r = await send(db, { ...base, workspace_id: OTHER_WS, workspace: OTHER_WS, workspaceId: OTHER_WS });
    expect(r.status).toBe(200);
    for (const table of ["leads", "games_intake_events", "entity_activities", "outreach_validations"]) {
      expect(db.rows(table).length).toBeGreaterThan(0);
      expect(db.rows(table).every((row) => row["workspace_id"] === GAMES_WORKSPACE_ID)).toBe(true);
    }
  });
});

describe("games-intake: leads", () => {
  it("cria a lead com origem PARE Games, etiqueta do jogo e o evento no histórico", async () => {
    const db = new FakeDb();
    const r = await send(db, base);
    expect(r.body).toMatchObject({ ok: true, duplicate: false, result: "created" });
    const [lead] = db.rows("leads");
    expect(lead).toMatchObject({ email: EMAIL, name: "Ana Silva", phone: "+351912345678", source: GAMES_SOURCE, status: "new", origin_campaign: "Desafio Janeiro" });
    expect(lead?.["tags"]).toEqual(["PARE Games", "jogo-business-game-ceo"]);
    const [activity] = db.rows("entity_activities");
    expect(activity).toMatchObject({ entity_type: "lead", entity_id: lead?.["id"], activity_type: "custom", title: "PARE Games · Desafio grátis" });
    expect(activity?.["metadata"]).toMatchObject({ pare_games_external_id: "evt-1", event: "lead_created", game: "Business Game CEO", level: "1" });
    expect(db.rows("contacts")).toHaveLength(0);
    expect(db.rows("opportunities")).toHaveLength(0);
  });

  it("repetir o mesmo external_id devolve 200 e não escreve outra vez", async () => {
    const db = new FakeDb();
    await send(db, base);
    const before = JSON.stringify(db.tables);
    const again = await send(db, { ...base, name: "Outro Nome", event: "game_started" });
    expect(again.status).toBe(200);
    expect(again.body).toMatchObject({ ok: true, duplicate: true, result: "created" });
    expect(JSON.stringify(db.tables)).toBe(before);
  });

  it("lead existente (email com outras maiúsculas) mantém o que foi escrito à mão e só preenche vazios", async () => {
    const db = new FakeDb();
    const lead = db.seed("leads", {
      workspace_id: GAMES_WORKSPACE_ID, name: "Ana S. (gestora)", email: "ANA.SILVA@exemplo.pt", phone: null, source: "Indicação",
      status: "in_progress", assigned_to: "user-1", notes: "Ligar à tarde.", tags: ["VIP"], origin_campaign: null,
    });
    const r = await send(db, { ...base, event: "game_started", level: 3 });
    expect(r.body).toMatchObject({ result: "updated", lead_id: lead["id"] });
    expect(db.rows("leads")).toHaveLength(1);
    expect(lead).toMatchObject({
      name: "Ana S. (gestora)", email: "ANA.SILVA@exemplo.pt", source: "Indicação", status: "in_progress", assigned_to: "user-1",
      notes: "Ligar à tarde.", phone: "+351912345678", origin_campaign: "Desafio Janeiro",
    });
    expect(lead["tags"]).toEqual(["VIP", "PARE Games", "jogo-business-game-ceo"]);
    expect(db.rows("entity_activities")).toHaveLength(1);
  });

  it("não confunde emails parecidos (o _ não é um curinga) nem leads de outro workspace", async () => {
    const db = new FakeDb();
    db.seed("leads", { workspace_id: GAMES_WORKSPACE_ID, name: "Outra pessoa", email: "anaXsilva@exemplo.pt", tags: [] });
    db.seed("leads", { workspace_id: OTHER_WS, name: "Homónima", email: "ana_silva@exemplo.pt", tags: [] });
    const r = await send(db, { ...base, email: "ana_silva@exemplo.pt" });
    expect(r.body["result"]).toBe("created");
    expect(inWs(db, "leads")).toHaveLength(2);
    expect(db.rows("leads").find((l) => l["name"] === "Outra pessoa")?.["tags"]).toEqual([]);
    expect(db.rows("leads").find((l) => l["workspace_id"] === OTHER_WS)?.["tags"]).toEqual([]);
  });

  it("cada evento fica no histórico da mesma lead; nome em falta é preenchido depois", async () => {
    const db = new FakeDb();
    const { name: _n, ...noName } = base;
    await send(db, noName);
    expect(db.rows("leads")[0]?.["name"]).toBe(EMAIL);
    await send(db, { ...base, external_id: "evt-2", event: "account_created" });
    await send(db, { ...base, external_id: "evt-3", event: "free_limit_reached", game: "Jogo da Decisão" });
    expect(db.rows("leads")).toHaveLength(1);
    expect(db.rows("leads")[0]?.["name"]).toBe("Ana Silva");
    expect(db.rows("leads")[0]?.["tags"]).toEqual(["PARE Games", "jogo-business-game-ceo", gameTag("Jogo da Decisão")]);
    expect(db.rows("entity_activities").map((a) => a["title"])).toEqual([
      "PARE Games · Desafio grátis", "PARE Games · Conta criada", "PARE Games · Limite grátis atingido",
    ]);
  });

  it("lead arquivada à mão não é reaberta nem alterada", async () => {
    const db = new FakeDb();
    const lead = db.seed("leads", { workspace_id: GAMES_WORKSPACE_ID, name: "Ana", email: EMAIL, tags: [], archived_at: "2026-12-01T00:00:00Z" });
    const r = await send(db, base);
    expect(r.body).toMatchObject({ result: "skipped", reason: "lead_archived" });
    expect(db.rows("leads")).toHaveLength(1);
    expect(lead["tags"]).toEqual([]);
    expect(db.rows("entity_activities")).toHaveLength(0);
  });
});

describe("games-intake: compra, reembolso e cupão", () => {
  it("compra paga passa a lead a contacto, leva o histórico e regista uma oportunidade ganha", async () => {
    const db = new FakeDb();
    await send(db, { ...base, marketing_consent: true });
    const lead = db.rows("leads")[0]!;
    db.seed("tasks", { workspace_id: GAMES_WORKSPACE_ID, related_type: "lead", related_id: lead["id"], title: "Ligar" });
    db.seed("entity_notes", { workspace_id: GAMES_WORKSPACE_ID, entity_type: "lead", entity_id: lead["id"], content: "Nota da equipa" });

    const r = await send(db, purchase);
    expect(r.body).toMatchObject({ ok: true, result: "converted", lead_id: lead["id"] });
    const [contact] = db.rows("contacts");
    expect(contact).toMatchObject({ workspace_id: GAMES_WORKSPACE_ID, created_by: OWNER, name: "Ana Silva", email: EMAIL, phone: "+351912345678", source: GAMES_SOURCE, client_since: "2026-12-22" });
    expect(contact?.["tags"]).toEqual(["PARE Games", "jogo-business-game-ceo", GAMES_CUSTOMER_TAG]);
    expect(r.body["contact_id"]).toBe(contact?.["id"]);

    // A lead não é apagada: fica arquivada, e o histórico passa para o contacto.
    expect(lead).toMatchObject({ status: "completed", archive_reason: "converted_to_contact" });
    expect(lead["archived_at"]).toBeTruthy();
    expect(db.rows("tasks")[0]).toMatchObject({ related_type: "contact", related_id: contact?.["id"] });
    expect(db.rows("entity_notes")[0]).toMatchObject({ entity_type: "contact", entity_id: contact?.["id"] });
    expect(db.rows("entity_activities").every((a) => a["entity_type"] === "contact" && a["entity_id"] === contact?.["id"])).toBe(true);
    expect(db.rows("entity_activities")).toHaveLength(2);
    expect(consentOf(db, contact?.["id"])).toMatchObject({ entity_type: "contact", legal_basis: "consent" });

    const [opp] = db.rows("opportunities");
    expect(opp).toMatchObject({
      workspace_id: GAMES_WORKSPACE_ID, title: "Licença Anual", value: 97, currency: "EUR", status: "won", stage_id: "stage-fechado",
      owner_id: OWNER, contact_id: contact?.["id"], source: GAMES_SOURCE,
    });
    expect(r.body["opportunity_id"]).toBe(opp?.["id"]);

    // Eventos seguintes vão para o contacto; não nasce outra lead.
    const next = await send(db, { ...base, external_id: "evt-9", event: "game_finished" });
    expect(next.body).toMatchObject({ result: "contact_updated", contact_id: contact?.["id"] });
    expect(db.rows("leads")).toHaveLength(1);
    expect(db.rows("contacts")).toHaveLength(1);
  });

  it("compra de quem ainda não tem ficha cria o contacto e a oportunidade, sem lead", async () => {
    const db = new FakeDb();
    const r = await send(db, purchase);
    expect(r.body).toMatchObject({ result: "created", lead_id: null });
    expect(db.rows("leads")).toHaveLength(0);
    expect(db.rows("contacts")).toHaveLength(1);
    expect(db.rows("opportunities")).toHaveLength(1);
  });

  it("repetir a compra não duplica contacto nem oportunidade, mesmo depois de uma falha a meio", async () => {
    const db = new FakeDb();
    await send(db, base);
    db.failOn = { table: "opportunities", op: "insert" };
    const failed = await send(db, purchase);
    expect(failed.status).toBe(503);
    expect(db.rows("opportunities")).toHaveLength(0);
    db.failOn = null;

    const retry = await send(db, purchase);
    expect(retry.body).toMatchObject({ ok: true, duplicate: false });
    const again = await send(db, purchase);
    expect(again.body).toMatchObject({ ok: true, duplicate: true });
    expect(db.rows("contacts")).toHaveLength(1);
    expect(db.rows("opportunities")).toHaveLength(1);
    expect(db.rows("entity_activities").filter((a) => a["metadata"]?.["event"] === "purchase_paid")).toHaveLength(1);
  });

  it("reembolso total marca a oportunidade como perdida por reembolso, sem apagar nada", async () => {
    const db = new FakeDb();
    await send(db, purchase);
    const r = await send(db, { ...purchase, external_id: "evt-refund", event: "purchase_refunded" });
    expect(r.body).toMatchObject({ ok: true, refund: "opportunity_marked" });
    const [opp] = db.rows("opportunities");
    expect(db.rows("opportunities")).toHaveLength(1);
    expect(opp).toMatchObject({ status: "lost", lost_reason: GAMES_REFUND_REASON, value: 97 });
    expect(opp?.["notes"]).toContain("Compra paga no PARE Games");
    expect(opp?.["notes"]).toContain("Reembolso total");
    expect(db.rows("contacts")).toHaveLength(1);
    expect(db.rows("contacts")[0]?.["tags"]).toContain(GAMES_REFUND_TAG);
    expect(db.rows("entity_activities").map((a) => a["title"])).toContain("PARE Games · Compra reembolsada");
  });

  it("reembolso parcial fica anotado e a venda continua ganha; sem compra correspondente fica só no histórico", async () => {
    const db = new FakeDb();
    await send(db, purchase);
    const partial = await send(db, { ...purchase, external_id: "evt-r1", event: "purchase_refunded", amount: 20 });
    expect(partial.body["refund"]).toBe("partial_noted");
    expect(db.rows("opportunities")[0]).toMatchObject({ status: "won" });
    expect(db.rows("opportunities")[0]?.["notes"]).toContain("Reembolso parcial de 20,00 EUR");

    const db2 = new FakeDb();
    const none = await send(db2, { ...base, external_id: "evt-r2", event: "purchase_refunded", amount: 97 });
    expect(none.body).toMatchObject({ ok: true, refund: "no_matching_purchase", opportunity_id: null });
    expect(db2.rows("opportunities")).toHaveLength(0);
    expect(db2.rows("entity_activities")).toHaveLength(1);
  });

  it("cupão e compra a 0 € não criam oportunidade nem cliente", async () => {
    const db = new FakeDb();
    const coupon = await send(db, { ...base, external_id: "evt-c", event: "coupon_redeemed", product: "Licença Anual", amount: 0 });
    expect(coupon.body).toMatchObject({ ok: true, result: "created", opportunity_id: null });
    const free = await send(db, { ...purchase, external_id: "evt-free", amount: 0 });
    expect(free.body).toMatchObject({ ok: true, result: "updated", opportunity_id: null });
    expect(db.rows("opportunities")).toHaveLength(0);
    expect(db.rows("contacts")).toHaveLength(0);
    expect(db.rows("leads")).toHaveLength(1);
    expect(db.rows("leads")[0]?.["tags"]).not.toContain(GAMES_CUSTOMER_TAG);
    expect(db.rows("entity_activities").map((a) => a["title"])).toEqual(["PARE Games · Cupão usado", "PARE Games · Compra paga"]);
  });
});

describe("games-intake: consentimento e mensagens", () => {
  it("sem marketing_consent verdadeiro a pessoa fica sem autorização para email e WhatsApp", async () => {
    for (const consent of [undefined, null, false]) {
      const db = new FakeDb();
      await send(db, consent === undefined ? base : { ...base, marketing_consent: consent });
      const row = consentOf(db, db.rows("leads")[0]?.["id"]);
      expect(row).toMatchObject({ entity_type: "lead", legal_basis: null, allowed_channels: [], is_validated: false, notes: GAMES_NO_CONSENT_NOTE });
    }
    const db = new FakeDb();
    await send(db, purchase);
    expect(db.rows("contacts")[0]?.["marketing_opt_in"]).toBe(false);
    expect(consentOf(db, db.rows("contacts")[0]?.["id"])).toMatchObject({ legal_basis: null, allowed_channels: [] });
  });

  it("com consentimento regista email e WhatsApp; um evento posterior sem o campo não o retira, um «false» retira", async () => {
    const db = new FakeDb();
    await send(db, { ...base, marketing_consent: true, marketing_consent_at: "2026-12-20T09:00:00Z" });
    const id = db.rows("leads")[0]?.["id"];
    expect(consentOf(db, id)).toMatchObject({ legal_basis: "consent", allowed_channels: ["email", "whatsapp"], consent_recorded_at: "2026-12-20T09:00:00Z", is_validated: false });
    await send(db, { ...base, external_id: "evt-2", event: "game_started" });
    expect(consentOf(db, id)?.["legal_basis"]).toBe("consent");
    await send(db, { ...base, external_id: "evt-3", event: "game_finished", marketing_consent: false });
    expect(consentOf(db, id)).toMatchObject({ legal_basis: null, allowed_channels: [] });
    expect(db.rows("outreach_validations")).toHaveLength(1);
  });

  it("quem começou sem autorização passa a tê-la quando a dá; um registo confirmado pela equipa nunca é alterado", async () => {
    const db = new FakeDb();
    await send(db, base);
    const id = db.rows("leads")[0]?.["id"];
    await send(db, { ...base, external_id: "evt-2", event: "account_created", marketing_consent: true });
    expect(consentOf(db, id)?.["legal_basis"]).toBe("consent");

    const row = consentOf(db, id)!;
    Object.assign(row, { validated_by: "user-1", is_validated: true, notes: "Confirmado por telefone." });
    await send(db, { ...base, external_id: "evt-3", event: "game_started", marketing_consent: false });
    expect(row).toMatchObject({ legal_basis: "consent", is_validated: true, notes: "Confirmado por telefone." });
  });

  it("nunca toca em filas de mensagens, sequências ou tarefas", async () => {
    const db = new FakeDb();
    await send(db, { ...base, marketing_consent: true });
    await send(db, { ...base, external_id: "evt-2", event: "free_limit_reached" });
    await send(db, { ...base, external_id: "evt-4", event: "coupon_redeemed" });
    expect([...db.touched].sort()).toEqual(["contacts", "entity_activities", "games_intake_events", "leads", "outreach_validations"]);
  });

  it("os registos técnicos não levam email, nome nem telefone", async () => {
    const db = new FakeDb();
    const logs: Row[] = [];
    await send(db, base, { logs });
    await send(db, purchase, { logs });
    await send(db, { ...base, event: "x" }, { logs });
    await send(db, base, { logs, signWith: "errado" });
    const text = JSON.stringify(logs) + JSON.stringify(db.rows("games_intake_events"));
    for (const secret of ["ana.silva", "Ana Silva", "912", "exemplo.pt"]) expect(text.toLowerCase()).not.toContain(secret.toLowerCase());
    expect(logs[0]).toMatchObject({ outcome: "ok", event: "lead_created", result: "created" });
  });
});
