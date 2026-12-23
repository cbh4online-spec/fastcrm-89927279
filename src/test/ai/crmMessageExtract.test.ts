import { describe, expect, it } from "vitest";
import {
  runLLMTask,
  LLMValidationError,
  type LLMDeps,
} from "../../../supabase/functions/_shared/llm-gateway";
import {
  CRM_EXTRACT_SPEC,
  CRM_EXTRACT_VERSION,
  validateExtractOutput,
  type ModelOutput,
} from "@/lib/inbox/crmExtract/prompt";
import {
  buildExtractInput,
  buildSuggestions,
  checkAllowed,
  describeSenders,
  findMatch,
  normalizeName,
  normalizeSettings,
  planApply,
  selectWindow,
  type BuildContext,
  type ConversationInfo,
  type ExistingRecord,
  type MessageRow,
  type StoredSuggestion,
} from "@/lib/inbox/crmExtract/logic";
import {
  blockedReason,
  confidenceLabel,
  sourceLabel,
} from "@/lib/inbox/crmExtraction";

// Extração CRM a partir de mensagens de WhatsApp: porta única, contexto mínimo, confiança,
// duplicados, origem, decisão e isolamento. Sem rede nem base.

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const USER = "11111111-1111-4111-8111-111111111111";

const group: ConversationInfo = {
  id: "c0000000-0000-4000-8000-000000000001",
  workspace_id: WS,
  channel: "whatsapp",
  external_thread_id: "120363000000000001-group",
  channel_metadata: {
    is_group: true,
    group_id: "120363000000000001-group",
    group_name: "Salões de Sucesso",
  },
};

const msg = (
  i: number,
  text: string,
  who: { name?: string; phone?: string; id?: string } = {},
  hoursAgo = 0,
): MessageRow => ({
  id: `m0000000-0000-4000-8000-00000000000${i}`,
  sent_at: new Date(
    Date.UTC(2026, 11, 14, 10, 0) - hoursAgo * 3600_000,
  ).toISOString(),
  direction: "inbound",
  content: text,
  metadata: {
    is_group: true,
    participant_name: who.name ?? null,
    participant_phone: who.phone ?? null,
    participant_id_raw: who.id ?? who.phone ?? null,
  },
});

const ANA = { name: "Ana Ribeiro", phone: "351912345678", id: "p-ana" };
const RUI = { name: "Rui", phone: "351934567890", id: "p-rui" };

const rows: MessageRow[] = [
  msg(1, "Bom dia a todos!", RUI, 100), // fora da janela de 72 h
  msg(2, "Alguém conhece um bom software de marcações?", RUI, 3),
  msg(
    3,
    "Sou a Ana, gerente da Beautyli Headspa em Braga. Precisamos de um CRM para gerir as clientes do spa capilar, liguem-me para o 912 345 678",
    ANA,
    1,
  ),
  msg(4, "A Beautyli Headspa está a crescer muito", RUI, 0),
];

const settings = normalizeSettings({ enabled: true });

function ctx(over: Partial<BuildContext> = {}): BuildContext {
  const window = selectWindow(rows, rows[2]!.id);
  let n = 0;
  return {
    workspaceId: WS,
    conversation: group,
    window,
    senders: describeSenders(window, true, null, null),
    settings,
    existing: [],
    pendingKeys: new Set(),
    model: "google/gemini-3-flash-preview",
    promptVersion: CRM_EXTRACT_VERSION,
    userId: USER,
    newId: () => `s0000000-0000-4000-8000-00000000000${++n}`,
    ...over,
  };
}

const goodOutput = {
  candidates: [
    {
      ref: "c1",
      kind: "company",
      fields: {
        name: { value: "Beautyli Headspa", basis: "stated" },
        city: { value: "Braga", basis: "stated" },
        industry: { value: "Spa capilar", basis: "inferred" },
      },
      confidence: 0.9,
      reason: "A empresa é apresentada por quem lá trabalha.",
      evidence: [1],
      mention_only: false,
    },
    {
      ref: "p1",
      kind: "contact",
      fields: {
        name: { value: "Ana", basis: "stated" },
        job_title: { value: "Gerente", basis: "stated" },
      },
      confidence: 0.85,
      reason: "Quem escreve apresenta-se.",
      evidence: [1],
      mention_only: false,
      is_sender: true,
      links: { company_ref: "c1" },
    },
    {
      ref: "o1",
      kind: "opportunity",
      fields: {
        title: { value: "CRM para spa capilar", basis: "inferred" },
        need: { value: "Gerir clientes do spa", basis: "stated" },
      },
      confidence: 0.75,
      reason: "Necessidade explícita.",
      evidence: [1],
      mention_only: false,
      links: { company_ref: "c1", contact_ref: "p1" },
    },
    {
      ref: "t1",
      kind: "task",
      fields: {
        title: { value: "Ligar à Ana (Beautyli Headspa)", basis: "stated" },
        due_in_days: { value: 1, basis: "inferred" },
      },
      confidence: 0.8,
      reason: "Pediu contacto telefónico.",
      evidence: [1],
      mention_only: false,
      links: { opportunity_ref: "o1" },
    },
  ],
};

function fakeDb() {
  const rpc: string[] = [];
  const logs: Record<string, unknown>[] = [];
  return {
    rpc,
    logs,
    db: {
      rpc(fn: string) {
        rpc.push(fn);
        if (fn === "ai_quota_reserve")
          return Promise.resolve({
            data: { allowed: true, reservation_id: "r1", is_overage: false },
            error: null,
          });
        return Promise.resolve({ data: { ok: true }, error: null });
      },
      from() {
        return {
          insert(r: Record<string, unknown>) {
            logs.push(r);
            return Promise.resolve({ error: null });
          },
        };
      },
    },
  };
}

function fakeFetch(args: unknown) {
  const bodies: { messages: { role: string; content: string }[] }[] = [];
  const fn = async (_url: string, init: { body: string }) => {
    bodies.push(JSON.parse(init.body));
    const body = {
      choices: [
        {
          message: {
            tool_calls: [
              {
                function: {
                  name: "propose_crm_records",
                  arguments: JSON.stringify(args),
                },
              },
            ],
          },
        },
      ],
      usage: { prompt_tokens: 900, completion_tokens: 300 },
    };
    return {
      ok: true,
      status: 200,
      json: async () => body,
      text: async () => JSON.stringify(body),
    };
  };
  return { fn, bodies };
}

describe("contexto enviado ao modelo", () => {
  it("janela: a mensagem em foco e as anteriores das últimas 72 h, nunca as seguintes", () => {
    const w = selectWindow(rows, rows[2]!.id);
    expect(w.map((m) => m.id)).toEqual([rows[1]!.id, rows[2]!.id]);
  });

  it("remetentes por primeiro nome ou «Participante N», sem telefones; a porta tira o telefone do texto", async () => {
    const c = ctx();
    const input = buildExtractInput({
      businessName: "Método PARE",
      conversation: group,
      window: c.window,
      senders: c.senders,
      kinds: settings.entity_types,
      focusId: rows[2]!.id,
    });
    expect(input.isGroup).toBe(true);
    expect(input.groupName).toBe("Salões de Sucesso");
    expect(input.messages.map((m) => m.sender)).toEqual([
      "Rui (participante 1)",
      "Ana (participante 2)",
    ]);
    expect(input.messages[1]!.focus).toBe(true);

    const f = fakeFetch(goodOutput);
    const d = fakeDb();
    await runLLMTask(
      CRM_EXTRACT_SPEC,
      input,
      (raw) => validateExtractOutput(raw, c.window.length),
      { workspaceId: WS, userId: USER },
      {
        db: d.db as unknown as LLMDeps["db"],
        fetch: f.fn as unknown as LLMDeps["fetch"],
        env: (k) => (k === "LOVABLE_API_KEY" ? "k" : undefined),
      },
    );
    const sent = JSON.stringify(f.bodies[0]);
    expect(sent).not.toMatch(/912 ?345 ?678|351912345678|351934567890/);
    expect(sent).toContain("[telefone]");
    expect(d.rpc).toContain("ai_quota_reserve"); // passou pela quota atómica da porta única
    expect(d.logs[0]).toMatchObject({
      feature: "crm-message-extract",
      prompt_version: CRM_EXTRACT_VERSION,
    });
  });
});

describe("validação da resposta do modelo", () => {
  it("descarta candidatos sem evidência, com índices inventados, sem campo obrigatório ou com dados ocultados", () => {
    const out = validateExtractOutput(
      {
        candidates: [
          {
            ref: "a",
            kind: "company",
            fields: { name: { value: "X", basis: "stated" } },
            confidence: 0.9,
            reason: "r",
            evidence: [],
            mention_only: false,
          },
          {
            ref: "b",
            kind: "company",
            fields: { name: { value: "Y", basis: "stated" } },
            confidence: 0.9,
            reason: "r",
            evidence: [7],
            mention_only: false,
          },
          {
            ref: "c",
            kind: "task",
            fields: { description: { value: "sem título", basis: "stated" } },
            confidence: 0.9,
            reason: "r",
            evidence: [0],
            mention_only: false,
          },
          {
            ref: "d",
            kind: "contact",
            fields: { name: { value: "[telefone]", basis: "stated" } },
            confidence: 0.9,
            reason: "r",
            evidence: [0],
            mention_only: false,
          },
          {
            ref: "e",
            kind: "lead",
            fields: { name: { value: "Z", basis: "stated" } },
            confidence: 0.9,
            reason: "r",
            evidence: [0],
            mention_only: false,
          },
          {
            ref: "f",
            kind: "company",
            fields: {
              name: { value: "Válida", basis: "stated" },
              email: { value: "a@b.pt", basis: "stated" },
            },
            confidence: 3,
            reason: "r",
            evidence: [0],
            mention_only: false,
          },
        ],
      },
      2,
    )!;
    expect(out.candidates.map((c) => c.ref)).toEqual(["f"]);
    expect(out.candidates[0]!.fields).not.toHaveProperty("email");
    expect(out.candidates[0]!.confidence).toBe(1);
  });

  it("forma geral errada é resposta inválida: a porta termina o fluxo sem gravar nada", async () => {
    expect(validateExtractOutput({ nope: true }, 2)).toBeNull();
    const c = ctx();
    const input = buildExtractInput({
      businessName: "X",
      conversation: group,
      window: c.window,
      senders: c.senders,
      kinds: settings.entity_types,
      focusId: rows[2]!.id,
    });
    await expect(
      runLLMTask(
        CRM_EXTRACT_SPEC,
        input,
        (raw) => validateExtractOutput(raw, 2),
        { workspaceId: WS, userId: USER },
        {
          db: fakeDb().db as unknown as LLMDeps["db"],
          fetch: fakeFetch({ nope: 1 }).fn as unknown as LLMDeps["fetch"],
          env: (k) => (k === "LOVABLE_API_KEY" ? "k" : undefined),
        },
      ),
    ).rejects.toBeInstanceOf(LLMValidationError);
  });
});

describe("extração correta e origem", () => {
  it("propõe empresa, contacto, oportunidade e tarefa ligados, com origem da mensagem", () => {
    const out = validateExtractOutput(goodOutput, 2) as ModelOutput;
    const { rows: s, discarded } = buildSuggestions(out, ctx());
    expect(discarded).toEqual([]);
    expect(s.map((r) => [r.kind, r.action])).toEqual([
      ["company", "create"],
      ["contact", "create"],
      ["opportunity", "create"],
      ["task", "create"],
    ]);
    const [company, contact, opp, task] = s;
    expect(company!.source).toMatchObject({
      is_group: true,
      group_name: "Salões de Sucesso",
      message_id: rows[2]!.id,
      sent_at: rows[2]!.sent_at,
      sender_label: "Ana (participante 2)",
    });
    expect(company!.source.excerpt).toContain("Beautyli Headspa");
    expect(company!.source.excerpt).not.toMatch(/912/); // excerto guardado sem telefone
    expect(company!.proposed["industry"]!.basis).toBe("inferred");
    // Telefone do contacto vem do remetente (metadados), não do modelo.
    expect(contact!.proposed["phone"]).toEqual({
      value: "351912345678",
      basis: "metadata",
    });
    expect(contact!.link_refs.company).toBe(company!.id);
    expect(opp!.link_refs).toEqual({
      company: company!.id,
      contact: contact!.id,
    });
    expect(task!.link_refs.opportunity).toBe(opp!.id);
    expect(
      s.every(
        (r) =>
          r.status === "pending" &&
          r.workspace_id === WS &&
          r.created_by === USER,
      ),
    ).toBe(true);
    expect(sourceLabel(company!.source as never)).toMatch(
      /^Grupo «Salões de Sucesso» · Ana \(participante 2\) · /,
    );
  });
});

describe("baixa confiança e menções isoladas", () => {
  const mentionOnly = {
    candidates: [
      {
        ref: "c1",
        kind: "company",
        fields: { name: { value: "Beautyli Headspa", basis: "stated" } },
        confidence: 0.9,
        reason: "Só é nomeada.",
        evidence: [1],
        mention_only: true,
      },
    ],
  };

  it("uma menção isolada nunca passa de 0,4 e fica assinalada como baixa confiança", () => {
    const { rows: s } = buildSuggestions(
      validateExtractOutput(mentionOnly, 2)!,
      ctx(),
    );
    expect(s[0]!.confidence).toBe(0.4);
    expect(s[0]!.mention_only).toBe(true);
    expect(s[0]!.low_confidence).toBe(true);
    expect(confidenceLabel(s[0]!.confidence).tone).toBe("low");
  });

  it("abaixo do mínimo do workspace é descartada", () => {
    const strict = ctx({
      settings: normalizeSettings({ enabled: true, min_confidence: 0.5 }),
    });
    const { rows: s, discarded } = buildSuggestions(
      validateExtractOutput(mentionOnly, 2)!,
      strict,
    );
    expect(s).toEqual([]);
    expect(discarded[0]!.reason).toBe("below_min_confidence");
  });

  it("só os tipos escolhidos pelo workspace são propostos", () => {
    const onlyCompanies = ctx({
      settings: normalizeSettings({ enabled: true, entity_types: ["company"] }),
    });
    const { rows: s, discarded } = buildSuggestions(
      validateExtractOutput(goodOutput, 2)!,
      onlyCompanies,
    );
    expect(s.map((r) => r.kind)).toEqual(["company"]);
    expect(
      discarded.filter((d) => d.reason === "type_not_enabled"),
    ).toHaveLength(3);
  });
});

describe("duplicados", () => {
  it("normaliza acentos, pontuação e sufixos jurídicos", () => {
    expect(normalizeName("Beautyli Headspa, Lda.")).toBe("beautyli headspa");
    expect(normalizeName("Salão Ána")).toBe("salao ana");
  });

  it("empresa existente: atualiza só campos vazios; tudo preenchido passa a associar", () => {
    const existing: ExistingRecord[] = [
      {
        kind: "company",
        id: "co-1",
        name: "Beautyli Headspa Lda",
        values: { city: "Braga", industry: null },
      },
    ];
    const { rows: s } = buildSuggestions(
      validateExtractOutput(goodOutput, 2)!,
      ctx({ existing }),
    );
    const company = s.find((r) => r.kind === "company")!;
    expect(company).toMatchObject({
      action: "update",
      target_id: "co-1",
      matched_by: "name",
    });
    expect(Object.keys(company.proposed)).toEqual(["industry"]); // nome identifica, cidade já preenchida

    const full: ExistingRecord[] = [
      {
        kind: "company",
        id: "co-1",
        name: "Beautyli Headspa",
        values: { city: "Braga", industry: "Spa" },
      },
    ];
    const linked = buildSuggestions(
      validateExtractOutput(goodOutput, 2)!,
      ctx({ existing: full }),
    ).rows.find((r) => r.kind === "company")!;
    expect(linked.action).toBe("link");
    expect(linked.target_id).toBe("co-1");
  });

  it("contacto existente pelo telefone do remetente ganha ao nome", () => {
    const existing: ExistingRecord[] = [
      {
        kind: "contact",
        id: "ct-other",
        name: "Ana",
        values: {},
        phones: ["+351 999 999 999"],
      },
      {
        kind: "contact",
        id: "ct-ana",
        name: "Ana R.",
        values: { job_title: null },
        phones: ["912345678"],
      },
    ];
    const contact = buildSuggestions(
      validateExtractOutput(goodOutput, 2)!,
      ctx({ existing }),
    ).rows.find((r) => r.kind === "contact")!;
    expect(contact).toMatchObject({
      action: "update",
      target_id: "ct-ana",
      matched_by: "phone",
    });
  });

  it("nomes ambíguos ou parecidos não são juntos ao acaso", () => {
    const pool: ExistingRecord[] = [
      { kind: "company", id: "1", name: "Beautyli Headspa Porto", values: {} },
      { kind: "company", id: "2", name: "Beautyli Headspa Lisboa", values: {} },
    ];
    expect(findMatch("company", "Beautyli Headspa", [], pool)).toBeNull();
    expect(findMatch("company", "Beautyli Headspa", [], [pool[1]!])?.id).toBe(
      "2",
    );
    expect(
      findMatch(
        "company",
        "Spa",
        [],
        [{ kind: "company", id: "3", name: "Spa Zen", values: {} }],
      ),
    ).toBeNull();
  });

  it("repetir a análise não volta a propor o que já está pendente", () => {
    const first = buildSuggestions(
      validateExtractOutput(goodOutput, 2)!,
      ctx(),
    );
    const again = buildSuggestions(
      validateExtractOutput(goodOutput, 2)!,
      ctx({ pendingKeys: new Set(first.rows.map((r) => r.dedupe_key)) }),
    );
    expect(again.rows).toEqual([]);
    expect(again.discarded.every((d) => d.reason === "already_pending")).toBe(
      true,
    );
  });
});

describe("decisão do utilizador", () => {
  const built = buildSuggestions(validateExtractOutput(goodOutput, 2)!, ctx())
    .rows as unknown as StoredSuggestion[];
  const [company, contact, opp, task] = built;
  const now = new Date("2026-12-14T10:00:00Z");

  it("aceitar empresa: insere no workspace da sugestão, com a origem nas notas", () => {
    const p = planApply(company!, { userId: USER, now, linked: {} });
    expect(p).toMatchObject({ ok: true, table: "companies", op: "insert" });
    if (p.ok && p.op === "insert") {
      expect(p.values).toMatchObject({
        workspace_id: WS,
        created_by: USER,
        name: "Beautyli Headspa",
        city: "Braga",
        source: "whatsapp",
      });
      expect(String(p.values["notes"])).toMatch(
        /Origem: grupo «Salões de Sucesso», mensagem de Ana \(participante 2\)/,
      );
    }
  });

  it("editar antes de aceitar: o valor editado substitui o proposto e conta como edição", () => {
    const p = planApply(contact!, {
      userId: USER,
      now,
      linked: { company: "co-new" },
      edits: { name: "Ana Ribeiro", job_title: "" },
    });
    expect(p.ok && p.op === "insert" && p.values).toMatchObject({
      name: "Ana Ribeiro",
      first_name: "Ana",
      last_name: "Ribeiro",
      job_title: null,
      company_id: "co-new",
      phone: "351912345678",
    });
    expect(p.ok && p.edited).toBe(true);
  });

  it("edições a campos fora da lista são ignoradas", () => {
    const p = planApply(company!, {
      userId: USER,
      now,
      linked: {},
      edits: { workspace_id: WS2, owner_id: "x" } as never,
    });
    expect(p.ok && p.op === "insert" && p.values["workspace_id"]).toBe(WS);
  });

  it("rejeitada ou já decidida não pode ser aplicada", () => {
    expect(
      planApply(
        { ...company!, status: "rejected" },
        { userId: USER, now, linked: {} },
      ),
    ).toMatchObject({ ok: false, code: "already_decided" });
    expect(
      planApply(
        { ...company!, status: "accepted" },
        { userId: USER, now, linked: {} },
      ),
    ).toMatchObject({ ok: false, code: "already_decided" });
  });

  it("atualizar nunca sobrescreve um campo que entretanto foi preenchido", () => {
    const upd: StoredSuggestion = {
      ...company!,
      action: "update",
      target_id: "co-1",
      proposed: {
        industry: { value: "Spa", basis: "inferred" },
        city: { value: "Braga", basis: "stated" },
      },
    };
    const p = planApply(upd, {
      userId: USER,
      now,
      linked: {},
      currentTarget: { industry: "Cabeleireiro", city: "" },
    });
    expect(p).toMatchObject({
      ok: true,
      op: "update",
      id: "co-1",
      values: { city: "Braga" },
      skipped: ["industry"],
    });
  });

  it("oportunidade: etapa do pipeline por omissão, dono = quem aceita, conversa de origem", () => {
    expect(planApply(opp!, { userId: USER, now, linked: {} })).toMatchObject({
      ok: false,
      code: "no_pipeline",
    });
    const p = planApply(opp!, {
      userId: USER,
      now,
      linked: { company: "co-1", contact: "ct-1" },
      defaultStageId: "st-1",
    });
    expect(p.ok && p.op === "insert" && p.values).toMatchObject({
      owner_id: USER,
      stage_id: "st-1",
      status: "open",
      company_id: "co-1",
      contact_id: "ct-1",
      source_conversation_id: group.id,
      value: 0,
    });
  });

  it("tarefa precisa de um registo aceite antes; liga-se à oportunidade primeiro", () => {
    expect(planApply(task!, { userId: USER, now, linked: {} })).toMatchObject({
      ok: false,
      code: "related_required",
    });
    const p = planApply(task!, {
      userId: USER,
      now,
      linked: { opportunity: "op-1", company: "co-1" },
    });
    expect(p.ok && p.op === "insert" && p.values).toMatchObject({
      related_type: "opportunity",
      related_id: "op-1",
      status: "pending",
      assigned_to: USER,
      due_at: "2026-12-15T10:00:00.000Z",
    });
    const all = built as never[];
    expect(blockedReason(task as never, all)).toMatch(/Aceite primeiro/);
    expect(
      blockedReason(
        task as never,
        all.map((s: { id: string }) =>
          s.id === opp!.id ? { ...s, status: "accepted" } : s,
        ) as never,
      ),
    ).toBeNull();
  });
});

describe("regras do workspace e isolamento", () => {
  it("desligada por omissão: nada é analisado sem um gestor a ligar", () => {
    expect(checkAllowed(normalizeSettings(null), group)?.code).toBe("disabled");
  });

  it("grupos podem ser desligados ou limitados a uma lista", () => {
    expect(
      checkAllowed(
        normalizeSettings({ enabled: true, include_groups: false }),
        group,
      )?.code,
    ).toBe("groups_not_allowed");
    expect(
      checkAllowed(
        normalizeSettings({ enabled: true, allowed_group_ids: ["999@g.us"] }),
        group,
      )?.code,
    ).toBe("group_not_allowed");
    expect(
      checkAllowed(
        normalizeSettings({
          enabled: true,
          allowed_group_ids: ["120363000000000001@g.us"],
        }),
        group,
      ),
    ).toBeNull();
    expect(
      checkAllowed(
        normalizeSettings({ enabled: true, channels: ["email"] }),
        group,
      )?.code,
    ).toBe("channel_not_allowed");
  });

  it("as sugestões ficam sempre no workspace da conversa e a escrita usa esse workspace", () => {
    const other = {
      ...group,
      id: "c0000000-0000-4000-8000-000000000002",
      workspace_id: WS2,
    };
    const { rows: s } = buildSuggestions(
      validateExtractOutput(goodOutput, 2)!,
      ctx({ workspaceId: WS2, conversation: other }),
    );
    expect(
      s.every((r) => r.workspace_id === WS2 && r.conversation_id === other.id),
    ).toBe(true);
    const p = planApply(s[0] as unknown as StoredSuggestion, {
      userId: USER,
      now: new Date(),
      linked: {},
    });
    expect(p.ok && p.op === "insert" && p.values["workspace_id"]).toBe(WS2);
  });

  it("existentes de outro tipo nunca contam como duplicado", () => {
    expect(
      findMatch(
        "company",
        "Ana",
        [],
        [{ kind: "contact", id: "x", name: "Ana", values: {} }],
      ),
    ).toBeNull();
  });
});
