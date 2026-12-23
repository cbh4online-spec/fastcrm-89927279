import { describe, expect, it } from "vitest";

import {
  buildExistingLeadPatch,
  mergeMymiaTags,
  sanitizeMymiaTags,
} from "../../supabase/functions/_shared/mymiaTags";

const DEFAULTS = ["mymia", "crm"];
const FREE = ["mymia_utilizador", "mymia_status:ativo", "mymia_plano:free"];
const noFields = {
  name: null,
  email: null,
  phone: null,
  company_name: null,
  estimated_value: null,
};

describe("sanitizeMymiaTags", () => {
  it("aceita pedidos sem etiquetas ou com um valor inválido", () => {
    expect(sanitizeMymiaTags(undefined)).toEqual([]);
    expect(sanitizeMymiaTags(null)).toEqual([]);
    expect(sanitizeMymiaTags("mymia_utilizador")).toEqual([]);
  });

  it("ignora etiquetas alheias, vazias ou demasiado longas", () => {
    expect(
      sanitizeMymiaTags([
        "VIP",
        3,
        " mymia_utilizador ",
        "mymia_plano:",
        `mymia_${"a".repeat(80)}`,
      ]),
    ).toEqual(["mymia_utilizador"]);
  });

  it("limita a 20 etiquetas", () => {
    expect(
      sanitizeMymiaTags(Array.from({ length: 30 }, (_, i) => `mymia_${i}`)),
    ).toHaveLength(20);
  });
});

describe("mergeMymiaTags", () => {
  it("lead nova recebe as etiquetas base e as do site", () => {
    expect(mergeMymiaTags([], DEFAULTS, FREE).tags).toEqual([
      ...DEFAULTS,
      ...FREE,
    ]);
  });

  it("contacto existente mantém as etiquetas que já tinha", () => {
    expect(mergeMymiaTags(["Pharliss"], DEFAULTS, FREE).tags).toEqual([
      "Pharliss",
      ...DEFAULTS,
      ...FREE,
    ]);
  });

  it("mudança de plano substitui só o plano anterior", () => {
    const { tags } = mergeMymiaTags(
      ["Pharliss", ...DEFAULTS, ...FREE],
      DEFAULTS,
      ["mymia_plano:starter"],
    );
    expect(tags).toEqual([
      "Pharliss",
      ...DEFAULTS,
      "mymia_utilizador",
      "mymia_status:ativo",
      "mymia_plano:starter",
    ]);
  });

  it("repetir o mesmo envio não altera nada, mesmo com maiúsculas diferentes", () => {
    expect(
      mergeMymiaTags(["MyMIA", "crm", ...FREE], DEFAULTS, FREE).changed,
    ).toBe(false);
  });
});

describe("buildExistingLeadPatch", () => {
  const lead = {
    name: "Ana",
    email: "ana@example.com",
    phone: "+351910000000",
    company_name: "Salão",
    estimated_value: 100,
    tags: [...DEFAULTS, ...FREE],
  };

  it("não apaga nem substitui dados existentes e nunca altera o estado", () => {
    expect(buildExistingLeadPatch(lead, noFields, DEFAULTS, FREE)).toEqual({});
    const other = {
      name: "Outra",
      email: "o@example.com",
      phone: "+351920000000",
      company_name: "X",
      estimated_value: 5,
    };
    expect(buildExistingLeadPatch(lead, other, DEFAULTS, [])).toEqual({});
  });

  it("preenche apenas os campos vazios", () => {
    const patch = buildExistingLeadPatch(
      { ...lead, phone: null, company_name: " " },
      {
        ...noFields,
        name: "Outra",
        phone: "+351920000000",
        company_name: "Clínica",
      },
      DEFAULTS,
      FREE,
    );
    expect(patch).toEqual({ phone: "+351920000000", company_name: "Clínica" });
  });

  it("trata o valor estimado 0 como vazio", () => {
    const zero = { ...lead, estimated_value: 0 };
    expect(
      buildExistingLeadPatch(
        zero,
        { ...noFields, estimated_value: 50 },
        DEFAULTS,
        FREE,
      ),
    ).toEqual({
      estimated_value: 50,
    });
    expect(
      buildExistingLeadPatch(
        zero,
        { ...noFields, estimated_value: 0 },
        DEFAULTS,
        FREE,
      ),
    ).toEqual({});
  });
});
