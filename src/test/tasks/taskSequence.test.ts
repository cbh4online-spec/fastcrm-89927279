import { describe, expect, it } from "vitest";
import { lisbonWallTimeToIso, projectedStepDates, sequenceCompletionNotice, taskSequenceBadge, chunk } from "@/lib/tasks/taskSequence";

const data = {
  sequences: [{ id: "s", name: "Pharliss — primeiro contacto" }],
  steps: [
    { id: "a", sequence_id: "s", position: 1, delay_days: 0, due_time: "18:00:00" },
    { id: "b", sequence_id: "s", position: 2, delay_days: 3, due_time: "18:00:00" },
    { id: "c", sequence_id: "s", position: 3, delay_days: 4, due_time: "18:00:00" },
    { id: "d", sequence_id: "s", position: 4, delay_days: 7, due_time: "18:00:00" },
  ],
};

describe("taskSequence", () => {
  it("etiqueta com passo e paragem", () => {
    expect(taskSequenceBadge({ id: "t", sequence_id: "s", sequence_step_id: "b" }, data)?.text).toBe("Pharliss — primeiro contacto · Passo 2 de 4");
    expect(taskSequenceBadge({ id: "t", sequence_id: "s", sequence_step_id: "b", sequence_stopped_at: "x" }, data)?.text).toBe("Pharliss — primeiro contacto · Passo 2 de 4 · Parada");
    expect(taskSequenceBadge({ id: "t", sequence_id: "s", sequence_step_id: null }, data)?.text).toBe("Pharliss — primeiro contacto");
    expect(taskSequenceBadge({ id: "t", sequence_id: null }, data)).toBeNull();
    expect(taskSequenceBadge({ id: "t", sequence_id: "s" }, undefined)).toBeNull();
  });
  it("mensagem com sucessora usa título e data lidos (Lisboa)", () => {
    const n = sequenceCompletionNotice({ task: { id: "t", sequence_id: "s", sequence_step_id: "a" }, data, successor: { id: "n", title: "Segundo toque por WhatsApp — Ana Martins", due_at: "2026-12-08T18:00:00Z" } });
    expect(n.text).toBe("Próxima tarefa criada: Segundo toque por WhatsApp — Ana Martins para 08/12/2026 às 18:00");
  });
  it("motivos sem sucessora", () => {
    const base = { data, successor: null };
    expect(sequenceCompletionNotice({ ...base, task: { id: "t", sequence_id: "s", sequence_step_id: "d" } }).kind).toBe("last_step");
    expect(sequenceCompletionNotice({ ...base, task: { id: "t", sequence_id: "s", sequence_step_id: "b", sequence_stopped_at: "x" } }).kind).toBe("stopped");
    expect(sequenceCompletionNotice({ ...base, task: { id: "t", sequence_id: "s", sequence_step_id: null } }).kind).toBe("step_removed");
    expect(sequenceCompletionNotice({ ...base, task: { id: "t", sequence_id: "s", sequence_step_id: "b" } }).kind).toBe("other");
    expect(sequenceCompletionNotice({ ...base, task: { id: "t", sequence_id: "s" }, readFailed: true }).text).toBe("Tarefa concluída. Não foi possível confirmar a próxima tarefa.");
  });
  it("instante de Lisboa no inverno e no verão", () => {
    expect(lisbonWallTimeToIso("2026-12-05", "18:00")).toBe("2026-12-05T18:00:00.000Z");
    expect(lisbonWallTimeToIso("2026-07-05", "18:00")).toBe("2026-07-05T17:00:00.000Z");
  });
  it("datas indicativas acumulam intervalos e lotes de 200", () => {
    expect(projectedStepDates(data.steps, "2026-12-05")).toEqual(["2026-12-05", "2026-12-08", "2026-12-12", "2026-12-19"]);
    expect(chunk(Array.from({ length: 450 }, (_, i) => i), 200).map((c) => c.length)).toEqual([200, 200, 50]);
  });
});
