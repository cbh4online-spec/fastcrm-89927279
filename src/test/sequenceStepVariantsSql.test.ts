import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { cleanSequenceVariants, firstMessageHasLink, pickSequenceText, textHasLink } from "@/lib/tasks/sequenceVariants";

// A função do servidor que escolhe o texto do envio automático, corrida numa base isolada.
const text = readFileSync("supabase/migrations/20261222131000_sequence_step_variants.sql", "utf8");
const fn = text.slice(text.indexOf("-- [texto:início]"), text.indexOf("-- [texto:fim]"));
let db: PGlite;
const pick = async (body: string | null, variants: string[] | null, person: string | null, position: number) =>
  (await db.query<{ r: string | null }>("SELECT public.sequence_step_text($1, $2::text[], $3::uuid, $4) AS r", [body, variants, person, position])).rows[0]!.r;
const people = Array.from({ length: 40 }, (_, i) => `00000000-0000-4000-8000-${(i * 7919 + 13).toString(16).padStart(12, "0")}`);

beforeAll(async () => { db = new PGlite(); await db.exec(fn); });
afterAll(async () => { await db.close(); });

describe("variações de texto de um passo", () => {
  it("sem variações, o passo envia a mensagem de sempre", async () => {
    for (const variants of [null, [], ["", "  "]]) expect(await pick("Olá {{primeiro_nome}}", variants, people[0]!, 0)).toBe("Olá {{primeiro_nome}}");
    expect(pickSequenceText("Olá", [], people[0], 0)).toBe("Olá");
  });

  it("a mesma pessoa recebe sempre o mesmo texto no mesmo passo", async () => {
    const variants = ["B", "C", "D", "E"];
    expect(await pick("A", variants, people[3]!, 0)).toBe(await pick("A", variants, people[3]!, 0));
  });

  it("pessoas diferentes recebem textos diferentes, e todos os 5 textos são usados", async () => {
    const variants = ["B", "C", "D", "E"];
    const used = new Set<string>();
    for (const person of people) used.add((await pick("A", variants, person, 0))!);
    expect([...used].sort()).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("o navegador escolhe o mesmo texto que o servidor", async () => {
    for (const variants of [["B"], ["B", "", "C"], ["B", "C", "D", "E"]]) {
      for (const person of people) for (const position of [0, 1, 4]) {
        expect(pickSequenceText("A", variants, person, position)).toBe(await pick("A", variants, person, position));
      }
    }
    expect(pickSequenceText("A", ["B"], null, 0)).toBe(await pick("A", ["B"], null, 0));
  });

  it("guarda no máximo 4 variações e ignora as vazias", () => {
    expect(cleanSequenceVariants(["B", " ", "C", "D", "E", "F"])).toEqual(["B", "C", "D", "E"]);
  });

  it("avisa quando a primeira mensagem de WhatsApp tem um link, na mensagem ou numa variação", () => {
    expect(textHasLink("Veja em https://exemplo.pt/x")).toBe(true);
    expect(textHasLink("Fale connosco: wa.me/351912345678")).toBe(true);
    expect(textHasLink("Olá, tudo bem? Custa 10.50 euros.")).toBe(false);
    expect(firstMessageHasLink({ channel: "whatsapp", message_body: "Olá", message_variants: ["Olá, veja www.exemplo.pt"] }, 0)).toBe(true);
    expect(firstMessageHasLink({ channel: "whatsapp", message_body: "Veja https://exemplo.pt" }, 1)).toBe(false);
    expect(firstMessageHasLink({ channel: "email", message_body: "Veja https://exemplo.pt" }, 0)).toBe(false);
  });
});
