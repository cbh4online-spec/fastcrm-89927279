import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  IFTHENPAY_SETTINGS_PUBLIC_COLUMNS,
  STRIPE_CONFIG_PUBLIC_COLUMNS,
  buildIfthenpayPatch,
  describeSecret,
  parseCredentialsStatus,
} from "@/lib/payments/credentialStatus";
import { constantTimeEqual, redactCallbackParams } from "../../../supabase/functions/_shared/ifthenpayCallback";

describe("estado das credenciais", () => {
  it("normaliza a resposta e nunca aceita um hint longo (que poderia ser a chave)", () => {
    const s = parseCredentialsStatus({
      ifthenpay: { mb_key: { configured: true, hint: "••••1234" }, cc_key: { configured: true, hint: "x".repeat(40) } },
      stripe: { secret_key: { configured: "yes" } },
    });
    expect(s.ifthenpay.mb_key).toEqual({ configured: true, hint: "••••1234" });
    expect(s.ifthenpay.cc_key).toEqual({ configured: true, hint: null });
    expect(s.ifthenpay.pix_key).toEqual({ configured: false, hint: null });
    expect(s.stripe.secret_key.configured).toBe(false);
    expect(parseCredentialsStatus(null).stripe.webhook_secret.configured).toBe(false);
  });

  it("descreve o estado sem valores", () => {
    expect(describeSecret(undefined)).toBe("Não configurada");
    expect(describeSecret({ configured: true, hint: "••••beef" })).toBe("Configurada (••••beef)");
  });

  it("as colunas pedidas pelo browser não incluem segredos", () => {
    for (const secret of ["mb_key", "mbway_key", "cc_key", "payshop_key", "pix_key", "anti_phishing_key"]) {
      expect(IFTHENPAY_SETTINGS_PUBLIC_COLUMNS.split(/,\s*/)).not.toContain(secret);
    }
    expect(STRIPE_CONFIG_PUBLIC_COLUMNS).not.toMatch(/secret/);
  });
});

describe("gravação do formulário Ifthenpay", () => {
  it("campo de chave vazio mantém a chave; remover é explícito", () => {
    expect(buildIfthenpayPatch({ mb_key: "  ", mbway_key: " NEW " })).toEqual({ mbway_key: "NEW" });
    expect(buildIfthenpayPatch({}, new Set(["cc_key"] as const))).toEqual({ cc_key: null });
  });

  it("não deixa escrever a chave anti-phishing nem campos desconhecidos; limita a validade a 1–30 dias", () => {
    expect(buildIfthenpayPatch({ anti_phishing_key: "x", foo: "y", expiry_days: "60", mb_entidade: "" })).toEqual({
      expiry_days: 30,
      mb_entidade: null,
    });
  });
});

describe("callback Ifthenpay", () => {
  it("nunca grava a chave anti-phishing", () => {
    expect(redactCallbackParams({ key: "s3cret", Key: "x", orderId: "LV1", amount: "10.00" })).toEqual({
      orderId: "LV1",
      amount: "10.00",
    });
  });

  it("compara a chave em tempo constante e rejeita vazios", () => {
    expect(constantTimeEqual("abc", "abc")).toBe(true);
    expect(constantTimeEqual("abc", "abd")).toBe(false);
    expect(constantTimeEqual("abc", "ab")).toBe(false);
    expect(constantTimeEqual("", "")).toBe(false);
  });
});

// Proteção contra regressões: nenhum código do browser volta a pedir as colunas secretas.
describe("código do browser", () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) {
        if (f !== "test" && f !== "__tests__" && !p.endsWith(join("integrations", "supabase"))) walk(p);
      } else if (/\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f)) files.push(p);
    }
  };
  walk(resolve(__dirname, "../.."));

  it("não lê ifthenpay_settings nem workspace_stripe_config com select('*')", () => {
    const offenders = files.filter((f) => {
      const src = readFileSync(f, "utf8");
      return /from\(["'](ifthenpay_settings|workspace_stripe_config)["']\)\s*\.select\(\s*(["']\*["']|\))/.test(src);
    });
    expect(offenders).toEqual([]);
  });

  it("não lê as colunas secretas", () => {
    const offenders = files.filter((f) =>
      /\.select\([^)]*(stripe_secret_key_encrypted|webhook_secret_encrypted|anti_phishing_key|mbway_key|mb_key)/.test(
        readFileSync(f, "utf8"),
      ),
    );
    expect(offenders).toEqual([]);
  });
});
