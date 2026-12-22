import { afterEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error Worker do Cloudflare em JavaScript, sem tipos.
import worker from "../../../cloudflare-worker-store-domain.js";

/** Imita só o que o Worker usa do HTMLRewriter: junta o <head> da loja. */
class FakeRewriter {
  private added = "";
  on(selector: string, handler: { element: (el: unknown) => void }) {
    if (selector === "head")
      handler.element({ append: (html: string) => (this.added = html) });
    return this;
  }
  transform(res: Response) {
    return new Response(this.added, { headers: res.headers });
  }
}

function setup(meta: { status: number; body: unknown }) {
  vi.stubGlobal("HTMLRewriter", FakeRewriter);
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (input: Request | string) => {
    const url = typeof input === "string" ? input : input.url;
    calls.push(url);
    return url.includes("/functions/v1/")
      ? new Response(JSON.stringify(meta.body), { status: meta.status })
      : new Response("<html>origem</html>", {
          headers: { "content-type": "text/html" },
        });
  });
  return calls;
}
const open = (path: string, accept = "text/html"): Promise<Response> =>
  worker.fetch(
    new Request(`https://vigiatotal.com${path}`, { headers: { accept } }),
  );

afterEach(() => vi.unstubAllGlobals());

describe("Worker do domínio da loja", () => {
  it("passa o endereço antigo da categoria para o novo com 301", async () => {
    setup({
      status: 200,
      body: {
        head: "<title>x</title>",
        redirect: "/store/ajax/categoria/alarmes",
      },
    });
    const res = await open(
      "/store/ajax?category=1d208cbe-3285-45d0-8d9e-7d2bd6e9b2d6&utm_source=meta",
    );
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe(
      "https://vigiatotal.com/store/ajax/categoria/alarmes?utm_source=meta",
    );
  });
  it("responde 404 quando a ficha não existe e 200 quando existe", async () => {
    setup({ status: 200, body: { head: "<title>x</title>", status: 404 } });
    expect((await open("/store/ajax/product/nao-existe")).status).toBe(404);
    setup({ status: 200, body: { head: "<title>x</title>" } });
    expect((await open("/store/ajax/product/existe")).status).toBe(200);
  });
  it("um endereço que não é da loja responde 404 sem indexar", async () => {
    setup({ status: 404, body: { error: "not a store page" } });
    const res = await open("/login");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("noindex");
  });
  it("se a função falhar ou o domínio não for de uma loja, serve a página do alojamento", async () => {
    for (const meta of [
      { status: 503, body: {} },
      { status: 404, body: { error: "store not found" } },
    ]) {
      setup(meta);
      const res = await open("/store/ajax");
      expect(res.status).toBe(200);
      expect(await res.text()).toContain("origem");
    }
  });
  it("não mexe em ficheiros, API nem pedidos que não são páginas", async () => {
    for (const [path, accept] of [
      ["/assets/a.js", "*/*"],
      ["/favicon.ico", "text/html"],
      ["/api/x", "text/html"],
      ["/~oauth", "text/html"],
      ["/dados", "application/json"],
    ] as const) {
      const calls = setup({ status: 404, body: { error: "not a store page" } });
      expect((await open(path, accept)).status).toBe(200);
      expect(calls.some((c) => c.includes("/functions/v1/"))).toBe(false);
    }
  });
});
