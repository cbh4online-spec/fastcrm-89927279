import { afterEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error Worker do Cloudflare em JavaScript, sem tipos.
import worker from "../../../cloudflare-worker-store-domain.js";

/** Imita só o que o Worker usa do HTMLRewriter: junta o <head> da loja. */
class FakeRewriter {
  private added = "";
  on(selector: string, handler: { element: (el: unknown) => void }) {
    const add = (html: string) => (this.added += html);
    if (selector === "head") handler.element({ append: add, prepend: add });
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
const open = (
  path: string,
  accept = "text/html",
  env: Record<string, string> = {},
): Promise<Response> =>
  worker.fetch(
    new Request(`https://vigiatotal.com${path}`, { headers: { accept } }),
    env,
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

describe("Worker com endereços curtos (STORE_SLUG)", () => {
  const short = (path: string, accept?: string) =>
    open(path, accept, { STORE_SLUG: "ajax" });
  const ok = { status: 200, body: { head: "<title>x</title>" } };

  it("passa os endereços longos para os curtos com um só 301", async () => {
    for (const [from, to] of [
      ["/store/ajax", "/"],
      [
        "/store/ajax/categoria/sirenes?utm_source=meta",
        "/categoria/sirenes?utm_source=meta",
      ],
      ["/store/ajax/success?order_id=1", "/success?order_id=1"],
    ] as const) {
      const calls = setup(ok);
      const res = await short(from);
      expect(res.status).toBe(301);
      expect(res.headers.get("location")).toBe(`https://vigiatotal.com${to}`);
      expect(calls).toEqual([]);
    }
    setup({
      status: 200,
      body: { head: "x", redirect: "/store/ajax/categoria/alarmes" },
    });
    const old = await short(
      "/store/ajax?category=1d208cbe-3285-45d0-8d9e-7d2bd6e9b2d6",
    );
    expect(old.headers.get("location")).toBe(
      "https://vigiatotal.com/categoria/alarmes",
    );
  });

  it("serve a página interna no endereço curto e diz à aplicação que loja é", async () => {
    for (const [path, inner] of [
      ["/", "/store/ajax"],
      ["/categoria/sirenes", "/store/ajax/categoria/sirenes"],
    ] as const) {
      const calls = setup(ok);
      const res = await short(path);
      expect(res.status).toBe(200);
      expect(await res.text()).toContain('name="store-root" content="ajax"');
      expect(calls).toContain(`https://vigiatotal.com${inner}`);
      const meta = new URL(calls.find((c) => c.includes("store-page-meta"))!);
      expect(meta.searchParams.get("path")).toBe(inner);
      expect(meta.searchParams.get("short")).toBe("1");
    }
  });

  it("se a função falhar, a aplicação continua a saber que loja abrir", async () => {
    setup({ status: 503, body: {} });
    const res = await short("/categoria/sirenes");
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('name="store-root"');
  });

  it("não reencaminha outras páginas nem o regresso do pagamento pelo id da loja", async () => {
    for (const path of [
      "/store/1d208cbe-3285-45d0-8d9e-7d2bd6e9b2d6/success",
      "/login",
    ]) {
      const calls = setup(ok);
      expect((await short(path)).status).toBe(200);
      expect(calls).toContain(`https://vigiatotal.com${path}`);
    }
  });

  it("os ficheiros públicos pedem os endereços curtos", async () => {
    const calls = setup(ok);
    await short("/sitemap.xml");
    expect(calls[0]).toContain("file=sitemap.xml&short=1");
  });
});
