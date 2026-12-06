import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  IG_LIMIT_MESSAGE,
  IMAGE_MESSAGE,
  RECONNECT_MESSAGE,
  UNCERTAIN_MESSAGE,
  VIDEO_MESSAGE,
  type PublishDeps,
  classifyGraphError,
  publishToFacebook,
  publishToInstagram,
} from "./publish.ts";

type Call = { method: string; path: string; query: URLSearchParams; body: URLSearchParams; headers: Record<string, string> };
type Reply = { status?: number; body: unknown } | "network_error";

/** Graph simulada: regista cada chamada e responde com o que o teste decidir. */
function fakeGraph(reply: (call: Call, index: number) => Reply) {
  const calls: Call[] = [];
  const fetchImpl = ((input: URL | string | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    const call: Call = {
      method: init?.method ?? "GET",
      path: url.pathname.replace(/^\/v\d+\.\d+\//, ""),
      query: url.searchParams,
      body: new URLSearchParams(typeof init?.body === "string" ? init.body : ""),
      headers: (init?.headers ?? {}) as Record<string, string>,
    };
    calls.push(call);
    const answer = reply(call, calls.length - 1);
    if (answer === "network_error") return Promise.reject(new Error("network"));
    return Promise.resolve(new Response(JSON.stringify(answer.body), { status: answer.status ?? 200 }));
  }) as typeof fetch;
  let clock = 0;
  const deps: PublishDeps = {
    config: { appId: "1", appSecret: "secret" },
    token: "PAGE_TOKEN",
    fetchImpl,
    now: () => clock,
    sleep: (ms) => { clock += ms; return Promise.resolve(); },
  };
  return { calls, deps };
}

const graphError = (code: number, subcode?: number) => ({ status: 400, body: { error: { code, ...(subcode ? { error_subcode: subcode } : {}) } } });
const fail = (code: number | null, subcode: number | null = null, status = 400) => ({ ok: false as const, status, code, subcode });
const img = (n: number) => ({ type: "image" as const, url: `https://files.example/${n}.jpg?token=s` });
const vid = { type: "video" as const, url: "https://files.example/v.mp4?token=s" };
const LONG = "Legenda ".repeat(270) + "#fim";

Deno.test("erros da Graph traduzidos para português", () => {
  assertEquals(classifyGraphError(fail(190)).message, RECONNECT_MESSAGE);
  assertEquals(classifyGraphError(fail(200)).kind, "reconnect");
  assertEquals(classifyGraphError(fail(10)).retryable, false);
  assertEquals(classifyGraphError(fail(9, 2207042)).message, IG_LIMIT_MESSAGE);
  assertEquals(classifyGraphError(fail(36003, 2207009)).message, IMAGE_MESSAGE);
  assertEquals(classifyGraphError(fail(352, 2207026)).message, VIDEO_MESSAGE);
  assertEquals(classifyGraphError(fail(2, null, 500)).retryable, true);
  assertEquals(classifyGraphError(fail(null, null, 504)).kind, "temporary");
  assertEquals(classifyGraphError(fail(null, null, 504), { committing: true }).message, UNCERTAIN_MESSAGE);
  assertEquals(classifyGraphError(fail(null, null, 504), { committing: true }).retryable, false);
  assertEquals(classifyGraphError(fail(100, 2207999)).message, "A Meta recusou a publicação. (código Meta 2207999)");
});

Deno.test("Facebook: texto com ligação vai no corpo do POST, com appsecret_proof", async () => {
  const { calls, deps } = fakeGraph(() => ({ body: { id: "111_222" } }));
  const result = await publishToFacebook(deps, { pageId: "111", caption: LONG, linkUrl: "https://exemplo.pt", media: [] });
  assertEquals(result, { status: "published", id: "111_222", permalink: null });
  assertEquals(calls.length, 1);
  assertEquals([calls[0].method, calls[0].path], ["POST", "111/feed"]);
  assertEquals(calls[0].body.get("message"), LONG);
  assertEquals(calls[0].body.get("link"), "https://exemplo.pt");
  // A legenda nunca vai na query string; só a prova do segredo.
  assertEquals([...calls[0].query.keys()], ["appsecret_proof"]);
  assertEquals(calls[0].headers["Content-Type"], "application/x-www-form-urlencoded");
});

Deno.test("Facebook: uma imagem usa /photos e devolve o post_id", async () => {
  const { calls, deps } = fakeGraph(() => ({ body: { id: "900", post_id: "111_900" } }));
  const result = await publishToFacebook(deps, { pageId: "111", caption: "Olá", linkUrl: null, media: [img(1)] });
  assertEquals(result, { status: "published", id: "111_900", permalink: null });
  assertEquals(calls[0].path, "111/photos");
  assertEquals(calls[0].body.get("url"), img(1).url);
  assertEquals(calls[0].body.get("caption"), "Olá");
  assertEquals(calls[0].body.has("published"), false);
});

Deno.test("Facebook: várias imagens ficam por publicar e saem juntas no /feed", async () => {
  const { calls, deps } = fakeGraph((call, index) => ({ body: { id: call.path.endsWith("/feed") ? "111_777" : String(500 + index) } }));
  const result = await publishToFacebook(deps, { pageId: "111", caption: "Álbum", linkUrl: null, media: [img(1), img(2), img(3)] });
  assertEquals(result.status, "published");
  assertEquals(calls.map((call) => call.path), ["111/photos", "111/photos", "111/photos", "111/feed"]);
  assertEquals(calls.slice(0, 3).every((call) => call.body.get("published") === "false"), true);
  assertEquals(calls[3].body.get("attached_media"), JSON.stringify([{ media_fbid: "500" }, { media_fbid: "501" }, { media_fbid: "502" }]));
  assertEquals(calls[3].body.get("message"), "Álbum");
});

Deno.test("Facebook: imagem recusada a meio não publica nada", async () => {
  const { calls, deps } = fakeGraph((_, index) => (index === 1 ? graphError(324) : { body: { id: "500" } }));
  const result = await publishToFacebook(deps, { pageId: "111", caption: "", linkUrl: null, media: [img(1), img(2)] });
  assert(result.status === "failed");
  assertEquals(result.failure.message, IMAGE_MESSAGE);
  assertEquals(calls.some((call) => call.path.endsWith("/feed")), false);
});

Deno.test("Facebook: vídeo usa /videos com file_url e description", async () => {
  const { calls, deps } = fakeGraph(() => ({ body: { id: "321" } }));
  const result = await publishToFacebook(deps, { pageId: "111", caption: "Vídeo", linkUrl: null, media: [vid] });
  assertEquals(result, { status: "published", id: "321", permalink: null });
  assertEquals(calls[0].path, "111/videos");
  assertEquals(calls[0].body.get("file_url"), vid.url);
  assertEquals(calls[0].body.get("description"), "Vídeo");
});

Deno.test("Facebook: token recusado pede para voltar a ligar; sem resposta nunca é repetido sozinho", async () => {
  const rejected = fakeGraph(() => graphError(190, 460));
  const first = await publishToFacebook(rejected.deps, { pageId: "111", caption: "Olá", linkUrl: null, media: [] });
  assert(first.status === "failed");
  assertEquals([first.failure.kind, first.failure.message], ["reconnect", RECONNECT_MESSAGE]);

  const silent = fakeGraph(() => "network_error");
  const second = await publishToFacebook(silent.deps, { pageId: "111", caption: "Olá", linkUrl: null, media: [] });
  assert(second.status === "failed");
  assertEquals([second.failure.kind, second.failure.retryable], ["uncertain", false]);
});

Deno.test("Instagram: imagem cria o contentor, guarda-o e publica", async () => {
  const saved: string[] = [];
  const { calls, deps } = fakeGraph((call) => {
    if (call.path === "178/content_publishing_limit") return { body: { data: [{ quota_usage: 3, config: { quota_total: 100 } }] } };
    if (call.path === "178/media") return { body: { id: "9001" } };
    if (call.path === "178/media_publish") return { body: { id: "7001" } };
    return { body: { permalink: "https://www.instagram.com/p/abc/" } };
  });
  const result = await publishToInstagram(deps, { igUserId: "178", caption: LONG, media: [img(1)], onContainer: (id) => { saved.push(id); } });
  assertEquals(result, { status: "published", id: "7001", permalink: "https://www.instagram.com/p/abc/" });
  assertEquals(calls.map((call) => `${call.method} ${call.path}`), ["GET 178/content_publishing_limit", "POST 178/media", "POST 178/media_publish", "GET 7001"]);
  assertEquals(calls[1].body.get("image_url"), img(1).url);
  assertEquals(calls[1].body.get("caption"), LONG);
  assertEquals(calls[2].body.get("creation_id"), "9001");
  assertEquals(saved, ["9001"]);
});

Deno.test("Instagram: limite diário esgotado recusa sem criar contentor", async () => {
  const { calls, deps } = fakeGraph(() => ({ body: { data: [{ quota_usage: 100, config: { quota_total: 100 } }] } }));
  const result = await publishToInstagram(deps, { igUserId: "178", caption: "", media: [img(1)] });
  assert(result.status === "failed");
  assertEquals(result.failure.message, IG_LIMIT_MESSAGE);
  assertEquals(calls.length, 1);
});

Deno.test("Instagram: carrossel cria os filhos, o contentor CAROUSEL e publica", async () => {
  let next = 100;
  const { calls, deps } = fakeGraph((call) => {
    if (call.path.endsWith("content_publishing_limit")) return { body: { data: [] } };
    if (call.path === "178/media") return { body: { id: String(next++) } };
    if (call.path === "178/media_publish") return { body: { id: "7002" } };
    return { body: {} };
  });
  const result = await publishToInstagram(deps, { igUserId: "178", caption: "Carrossel", media: [img(1), img(2), img(3)] });
  assertEquals(result, { status: "published", id: "7002", permalink: null });
  const created = calls.filter((call) => call.path === "178/media");
  assertEquals(created.length, 4);
  assertEquals(created.slice(0, 3).every((call) => call.body.get("is_carousel_item") === "true" && !call.body.has("caption")), true);
  assertEquals([created[3].body.get("media_type"), created[3].body.get("children"), created[3].body.get("caption")], ["CAROUSEL", "100,101,102", "Carrossel"]);
  assertEquals(calls.find((call) => call.path === "178/media_publish")?.body.get("creation_id"), "103");
});

Deno.test("Instagram: vídeo (REELS) espera pelo processamento e publica", async () => {
  let polls = 0;
  const { calls, deps } = fakeGraph((call) => {
    if (call.path.endsWith("content_publishing_limit")) return { body: { data: [] } };
    if (call.path === "178/media") return { body: { id: "9100" } };
    if (call.path === "9100") return { body: { status_code: ++polls < 3 ? "IN_PROGRESS" : "FINISHED" } };
    if (call.path === "178/media_publish") return { body: { id: "7100" } };
    return { body: {} };
  });
  const result = await publishToInstagram(deps, { igUserId: "178", caption: "Reel", media: [vid] });
  assertEquals(result.status, "published");
  const create = calls.find((call) => call.path === "178/media");
  assertEquals([create?.body.get("media_type"), create?.body.get("video_url")], ["REELS", vid.url]);
  assertEquals(polls, 3);
});

Deno.test("Instagram: vídeo que não termina a tempo devolve o contentor para o agendador retomar", async () => {
  const { calls, deps } = fakeGraph((call) => {
    if (call.path.endsWith("content_publishing_limit")) return { body: { data: [] } };
    if (call.path === "178/media") return { body: { id: "9200" } };
    return { body: { status_code: "IN_PROGRESS" } };
  });
  const result = await publishToInstagram({ ...deps, pollBudgetMs: 12_000, pollIntervalMs: 4_000 }, { igUserId: "178", caption: "", media: [vid] });
  assertEquals(result, { status: "processing", containerId: "9200" });
  assertEquals(calls.some((call) => call.path === "178/media_publish"), false);
});

Deno.test("Instagram: retomar um contentor não cria outro nem volta a ler o limite", async () => {
  const { calls, deps } = fakeGraph((call) => {
    if (call.path === "9200") return { body: { status_code: "FINISHED" } };
    if (call.path === "178/media_publish") return { body: { id: "7200" } };
    return { body: {} };
  });
  const result = await publishToInstagram(deps, { igUserId: "178", caption: "", media: [], containerId: "9200" });
  assertEquals(result.status, "published");
  assertEquals(calls.map((call) => call.path), ["9200", "178/media_publish", "7200"]);
});

Deno.test("Instagram: contentor já publicado numa tentativa anterior nunca é publicado outra vez", async () => {
  const { calls, deps } = fakeGraph(() => ({ body: { status_code: "PUBLISHED" } }));
  const result = await publishToInstagram(deps, { igUserId: "178", caption: "", media: [], containerId: "9300" });
  assertEquals(result, { status: "published", id: null, permalink: null });
  assertEquals(calls.length, 1);
});

Deno.test("Instagram: vídeo com erro de processamento falha com mensagem clara", async () => {
  const { deps } = fakeGraph(() => ({ body: { status_code: "ERROR" } }));
  const result = await publishToInstagram(deps, { igUserId: "178", caption: "", media: [], containerId: "9400" });
  assert(result.status === "failed");
  assertEquals([result.failure.message, result.containerId], [VIDEO_MESSAGE, null]);
});

Deno.test("Instagram: publicação sem resposta confirma pelo contentor e guarda-o para retomar", async () => {
  const published = fakeGraph((call) => {
    if (call.path.endsWith("content_publishing_limit")) return { body: { data: [] } };
    if (call.path === "178/media") return { body: { id: "9500" } };
    if (call.path === "178/media_publish") return "network_error";
    return { body: { status_code: "PUBLISHED" } };
  });
  assertEquals((await publishToInstagram(published.deps, { igUserId: "178", caption: "", media: [img(1)] })).status, "published");

  const unknown = fakeGraph((call) => {
    if (call.path.endsWith("content_publishing_limit")) return { body: { data: [] } };
    if (call.path === "178/media") return { body: { id: "9600" } };
    if (call.path === "178/media_publish") return "network_error";
    return { body: { status_code: "FINISHED" } };
  });
  const result = await publishToInstagram(unknown.deps, { igUserId: "178", caption: "", media: [img(1)] });
  assert(result.status === "failed");
  assertEquals([result.failure.kind, result.containerId], ["uncertain", "9600"]);
});

Deno.test("Instagram: imagem com proporção não aceite", async () => {
  const { deps } = fakeGraph((call) => (call.path === "178/media" ? graphError(36003, 2207009) : { body: { data: [] } }));
  const result = await publishToInstagram(deps, { igUserId: "178", caption: "", media: [img(1)] });
  assert(result.status === "failed");
  assertEquals(result.failure.message, IMAGE_MESSAGE);
});
