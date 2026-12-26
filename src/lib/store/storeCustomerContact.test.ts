import { describe, expect, it } from "vitest";
import { upsertStoreContact } from "../../../supabase/functions/_shared/storeCustomerContact";

type Row = Record<string, unknown>;

function db(rows: {
  contact?: Row | null;
  owner?: Row | null;
  lookupError?: { message: string };
}) {
  const calls = {
    inserted: [] as Row[],
    updated: [] as Row[],
    emailPattern: "",
  };
  const supabase = {
    from: (table: string) => {
      let inserting = false;
      const query = {
        select: () => query,
        eq: () => query,
        ilike: (_column: string, pattern: string) => {
          calls.emailPattern = pattern;
          return query;
        },
        order: () => query,
        limit: () => query,
        maybeSingle: async () =>
          table === "contacts"
            ? { data: rows.contact ?? null, error: rows.lookupError ?? null }
            : { data: rows.owner ?? null, error: null },
        insert: (row: Row) => {
          inserting = true;
          calls.inserted.push(row);
          return query;
        },
        update: (row: Row) => {
          calls.updated.push(row);
          return query;
        },
        // Como na base de dados: created_by é obrigatório.
        single: async () =>
          inserting && calls.inserted.at(-1)?.["created_by"]
            ? { data: { id: "novo" }, error: null }
            : {
                data: null,
                error: { message: "null value in column created_by" },
              },
      };
      return query;
    },
  };
  return { supabase, calls };
}

const buyer = { name: "Ana", email: " Ana_1@example.com ", phone: "912000000" };

describe("contacto de quem compra na loja", () => {
  it("cria o contacto em nome do dono do workspace", async () => {
    const { supabase, calls } = db({ owner: { user_id: "dono" } });
    expect(await upsertStoreContact(supabase, "ws", buyer)).toBe("novo");
    expect(calls.inserted[0]).toMatchObject({
      workspace_id: "ws",
      created_by: "dono",
      email: "Ana_1@example.com",
      source: "store",
    });
    expect(calls.emailPattern).toBe("Ana\\_1@example.com");
  });

  it("reutiliza o contacto existente e só preenche o que falta", async () => {
    const { supabase, calls } = db({
      contact: { id: "c1", name: "Ana Silva", phone: null },
    });
    expect(await upsertStoreContact(supabase, "ws", buyer)).toBe("c1");
    expect(calls.inserted).toHaveLength(0);
    expect(calls.updated).toEqual([{ phone: "912000000" }]);
  });

  it("nunca impede a compra: sem dono ou com a leitura falhada devolve null sem criar", async () => {
    for (const rows of [
      {},
      { owner: { user_id: "dono" }, lookupError: { message: "falhou" } },
    ]) {
      const { supabase, calls } = db(rows);
      expect(await upsertStoreContact(supabase, "ws", buyer)).toBeNull();
      expect(calls.inserted).toHaveLength(0);
    }
  });
});
