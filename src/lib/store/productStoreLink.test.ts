import { describe, expect, it } from "vitest";
import { resolveProductStoreLink } from "./productStoreLink";

const base = "https://fastcrm.metodopare.ai";
const published = {
  id: "0b8a7f3e-1111-4222-8333-944455556666",
  status: "active",
  store_published: true,
  store_slug: "teclado-ajax-keypad",
  ai_commerce_gate_blocked: false,
};

describe("resolveProductStoreLink", () => {
  it("usa o slug da loja e o slug do produto", () => {
    expect(
      resolveProductStoreLink(published, { baseUrl: base, storeSlug: "ajax", workspaceSlug: "ajax-systems" }),
    ).toEqual({ available: true, url: `${base}/store/ajax/product/teclado-ajax-keypad`, reason: null, message: null });
  });

  it("sem slug da loja usa o slug do workspace e, sem este, o id", () => {
    expect(resolveProductStoreLink(published, { baseUrl: base, storeSlug: " ", workspaceSlug: "ajax-systems" })).toMatchObject({
      url: `${base}/store/ajax-systems/product/teclado-ajax-keypad`,
    });
    expect(resolveProductStoreLink(published, { baseUrl: base, workspaceId: "ws-uuid" })).toMatchObject({
      url: `${base}/store/ws-uuid/product/teclado-ajax-keypad`,
    });
  });

  it("sem store_slug no produto usa o id (a página redireciona para o slug)", () => {
    expect(resolveProductStoreLink({ ...published, store_slug: null }, { baseUrl: `${base}/`, storeSlug: "ajax" })).toMatchObject({
      url: `${base}/store/ajax/product/${published.id}`,
    });
  });

  it("codifica caracteres especiais no URL", () => {
    expect(resolveProductStoreLink({ ...published, store_slug: "a b/c" }, { baseUrl: base, storeSlug: "loja" })).toMatchObject({
      url: `${base}/store/loja/product/a%20b%2Fc`,
    });
  });

  it("sem URL, devolve sempre o motivo e a mensagem", () => {
    expect(resolveProductStoreLink({ ...published, store_published: false }, { baseUrl: base, storeSlug: "ajax" })).toEqual({
      available: false,
      url: null,
      reason: "not_published",
      message: "Este produto não está publicado na loja online.",
    });
  });

  it("não devolve URL quando o produto não está publicado", () => {
    for (const store_published of [false, null, undefined]) {
      expect(resolveProductStoreLink({ ...published, store_published }, { baseUrl: base, storeSlug: "ajax" })).toMatchObject({
        available: false,
        reason: "not_published",
      });
    }
  });

  it("não devolve URL quando o produto não está ativo (rascunho, revisão, descontinuado, arquivado)", () => {
    for (const status of ["draft", "review", "discontinued", "archived", null]) {
      expect(resolveProductStoreLink({ ...published, status }, { baseUrl: base, storeSlug: "ajax" })).toMatchObject({
        available: false,
        reason: "inactive",
      });
    }
  });

  it("não devolve URL quando o AI Commerce bloqueia a publicação", () => {
    expect(
      resolveProductStoreLink({ ...published, ai_commerce_gate_blocked: true }, { baseUrl: base, storeSlug: "ajax" }),
    ).toMatchObject({ available: false, reason: "blocked" });
  });

  it("não devolve URL sem endereço da loja ou sem domínio válido", () => {
    expect(resolveProductStoreLink(published, { baseUrl: base })).toMatchObject({ available: false, reason: "no_store_address" });
    expect(resolveProductStoreLink(published, { baseUrl: "", storeSlug: "ajax" })).toMatchObject({
      available: false,
      reason: "no_store_address",
    });
  });
});
