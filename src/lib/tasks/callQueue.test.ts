import { describe, expect, it } from "vitest";
import {
  callPriority,
  callResultEffects,
  formatPhone,
  isCallTask,
  isCallableLead,
  isDueTodayOrOverdue,
  nextBusinessDayAt,
  sortCallRows,
  telHref,
  whatsappHref,
} from "./callQueue";

const channels: Record<string, string> = { s1: "whatsapp", s3: "call" };
const stepChannel = (id: string) => channels[id];

describe("isCallTask", () => {
  it("usa o canal do passo nas tarefas de sequência", () => {
    expect(
      isCallTask(
        { title: "Chamada telefónica", sequence_step_id: "s3" },
        stepChannel,
      ),
    ).toBe(true);
    expect(
      isCallTask({ title: "Ligar a Ana", sequence_step_id: "s1" }, stepChannel),
    ).toBe(false);
  });
  it("reconhece tarefas manuais de chamada pelo título", () => {
    expect(
      isCallTask({ title: "Ligar a Ana", sequence_step_id: null }, stepChannel),
    ).toBe(true);
    expect(
      isCallTask(
        { title: "Voltar a tentar contacto: Ana", sequence_step_id: null },
        stepChannel,
      ),
    ).toBe(true);
    expect(
      isCallTask(
        { title: "Enviar proposta a Ana", sequence_step_id: null },
        stepChannel,
      ),
    ).toBe(false);
  });
  it("passo desconhecido cai na regra do título", () => {
    expect(
      isCallTask(
        { title: "Chamada telefónica", sequence_step_id: "x" },
        stepChannel,
      ),
    ).toBe(true);
  });
});

describe("isDueTodayOrOverdue", () => {
  const now = new Date("2026-12-21T15:00:00Z");
  const base = {
    id: "t",
    title: "Ligar",
    related_type: "lead",
    related_id: "l",
    status: "pending",
  };
  it("inclui atrasadas e de hoje, exclui amanhã e concluídas", () => {
    expect(
      isDueTodayOrOverdue({ ...base, due_at: "2026-12-18T10:00:00Z" }, now),
    ).toBe(true);
    expect(
      isDueTodayOrOverdue({ ...base, due_at: "2026-12-21T18:00:00Z" }, now),
    ).toBe(true);
    expect(
      isDueTodayOrOverdue({ ...base, due_at: "2026-12-22T10:00:00Z" }, now),
    ).toBe(false);
    expect(
      isDueTodayOrOverdue(
        { ...base, due_at: "2026-12-18T10:00:00Z", status: "done" },
        now,
      ),
    ).toBe(false);
  });
});

describe("isCallableLead", () => {
  const lead = {
    id: "l",
    name: "Ana",
    phone: "913428951",
    tags: [],
    status: "in_progress",
  };
  it("exclui não contactar, pausa e arquivadas", () => {
    expect(isCallableLead(lead)).toBe(true);
    expect(isCallableLead({ ...lead, tags: ["não contactar"] })).toBe(false);
    expect(isCallableLead({ ...lead, tags: ["numero-errado"] })).toBe(false);
    expect(isCallableLead({ ...lead, contact_paused: true })).toBe(false);
    expect(isCallableLead({ ...lead, archived_at: "2026-12-01" })).toBe(false);
    expect(isCallableLead({ ...lead, status: "completed" })).toBe(false);
  });
});

describe("callPriority", () => {
  it("A para clientes e tarefas altas, B para interesse, C para o resto", () => {
    expect(callPriority({ tags: ["cliente"] }, { priority: "medium" })).toBe(
      "A",
    );
    expect(callPriority({ tags: [] }, { priority: "high" })).toBe("A");
    expect(
      callPriority({ tags: ["abriu-newsletter"] }, { priority: "medium" }),
    ).toBe("B");
    expect(callPriority({ tags: ["prioridade-B"] }, { priority: null })).toBe(
      "B",
    );
    expect(callPriority({ tags: null }, { priority: "low" })).toBe("C");
  });
});

describe("sortCallRows", () => {
  it("ordena por prioridade, atraso e nome", () => {
    const rows = [
      {
        priority: "C" as const,
        task: { due_at: "2026-12-10" },
        lead: { name: "Zé" },
      },
      {
        priority: "A" as const,
        task: { due_at: "2026-12-20" },
        lead: { name: "Tatiana" },
      },
      {
        priority: "C" as const,
        task: { due_at: "2026-12-08" },
        lead: { name: "Ana" },
      },
    ];
    expect(sortCallRows(rows).map((r) => r.lead.name)).toEqual([
      "Tatiana",
      "Ana",
      "Zé",
    ]);
  });
});

describe("callResultEffects", () => {
  it("sem interesse pára a sequência antes de concluir e põe pausa", () => {
    const fx = callResultEffects("not_interested", true);
    expect(fx).toMatchObject({
      stopSequence: true,
      completeTask: true,
      contactPause: true,
      leadStatus: "completed",
    });
  });
  it("interessada e demo param a sequência (não sai a última mensagem)", () => {
    expect(callResultEffects("interested", true)).toMatchObject({
      stopSequence: true,
      completeTask: true,
      followUp: true,
    });
    expect(callResultEffects("book_demo", true)).toMatchObject({
      stopSequence: true,
      openBooking: true,
    });
  });
  it("não atendeu deixa a sequência seguir; fora de sequência reagenda", () => {
    expect(callResultEffects("no_answer", true)).toMatchObject({
      stopSequence: false,
      completeTask: true,
      reschedule: false,
    });
    expect(callResultEffects("no_answer", false)).toMatchObject({
      completeTask: false,
      reschedule: true,
    });
  });
  it("ligar de novo só muda a data", () => {
    expect(callResultEffects("call_again", true)).toMatchObject({
      stopSequence: false,
      completeTask: false,
      reschedule: true,
    });
  });
  it("número errado pára e etiqueta", () => {
    expect(callResultEffects("wrong_number", true)).toMatchObject({
      stopSequence: true,
      addTag: "numero-errado",
      leadStatus: null,
    });
  });
});

describe("nextBusinessDayAt", () => {
  it("salta o fim de semana", () => {
    const friday = new Date(2026, 11, 18, 15, 0); // sexta
    const d = nextBusinessDayAt(friday, 10);
    expect(d.getDay()).toBe(1);
    expect(d.getHours()).toBe(10);
  });
});

describe("telefones", () => {
  it("acrescenta 351 a números portugueses de 9 dígitos", () => {
    expect(telHref("913 428 951")).toBe("tel:+351913428951");
    expect(whatsappHref("+351 913 428 951")).toBe("https://wa.me/351913428951");
    expect(formatPhone("+910627132")).toBe("+351 910 627 132");
    expect(formatPhone("+543794765769")).toBe("+543794765769");
    expect(telHref("123")).toBeNull();
  });
});
