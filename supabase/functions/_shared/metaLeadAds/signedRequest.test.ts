import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  CONFIRMATION_CODE_RE,
  buildSignedRequest,
  bytesToBase64Url,
  callbackKind,
  constantTimeEqual,
  deletionStatusUrl,
  newConfirmationCode,
  parseSignedRequest,
} from "./signedRequest.ts";

const SECRET = "test-app-secret";

Deno.test("signed_request válido devolve o user_id", async () => {
  const signed = await buildSignedRequest({ algorithm: "HMAC-SHA256", user_id: "1234567890", issued_at: 1700000000 }, SECRET);
  const result = await parseSignedRequest(signed, SECRET);
  assert(result.ok);
  if (result.ok) {
    assertEquals(result.userId, "1234567890");
    assertEquals(result.issuedAt, 1700000000);
  }
});

Deno.test("user_id numérico é aceite como texto", async () => {
  const signed = await buildSignedRequest({ algorithm: "HMAC-SHA256", user_id: 42 }, SECRET);
  const result = await parseSignedRequest(signed, SECRET);
  assert(result.ok);
  if (result.ok) assertEquals(result.userId, "42");
});

Deno.test("segredo errado é recusado", async () => {
  const signed = await buildSignedRequest({ algorithm: "HMAC-SHA256", user_id: "1" }, "outro-segredo");
  assertEquals(await parseSignedRequest(signed, SECRET), { ok: false, reason: "bad_signature" });
});

Deno.test("payload alterado depois de assinado é recusado", async () => {
  const signed = await buildSignedRequest({ algorithm: "HMAC-SHA256", user_id: "1" }, SECRET);
  const [signature] = signed.split(".");
  const forged = bytesToBase64Url(new TextEncoder().encode(JSON.stringify({ algorithm: "HMAC-SHA256", user_id: "2" })));
  assertEquals(await parseSignedRequest(`${signature}.${forged}`, SECRET), { ok: false, reason: "bad_signature" });
});

Deno.test("formatos inválidos", async () => {
  assertEquals(await parseSignedRequest(null, SECRET), { ok: false, reason: "missing" });
  assertEquals(await parseSignedRequest("", SECRET), { ok: false, reason: "missing" });
  assertEquals(await parseSignedRequest("abc", SECRET), { ok: false, reason: "malformed" });
  assertEquals(await parseSignedRequest("a.b.c", SECRET), { ok: false, reason: "malformed" });
  assertEquals(await parseSignedRequest("ab+c.def", SECRET), { ok: false, reason: "malformed" });
  assertEquals(await parseSignedRequest("x".repeat(9000) + ".y", SECRET), { ok: false, reason: "malformed" });
});

Deno.test("algoritmo diferente e falta de user_id", async () => {
  const otherAlgo = await buildSignedRequest({ algorithm: "HMAC-SHA1", user_id: "1" }, SECRET);
  assertEquals(await parseSignedRequest(otherAlgo, SECRET), { ok: false, reason: "bad_algorithm" });
  const noUser = await buildSignedRequest({ algorithm: "HMAC-SHA256" }, SECRET);
  assertEquals(await parseSignedRequest(noUser, SECRET), { ok: false, reason: "missing_user" });
  const badUser = await buildSignedRequest({ algorithm: "HMAC-SHA256", user_id: "abc" }, SECRET);
  assertEquals(await parseSignedRequest(badUser, SECRET), { ok: false, reason: "missing_user" });
});

Deno.test("payload que não é JSON (assinado) é recusado", async () => {
  const { hmacSha256 } = await import("./signedRequest.ts");
  const encoded = bytesToBase64Url(new TextEncoder().encode("not json"));
  const signature = bytesToBase64Url(await hmacSha256(SECRET, encoded));
  assertEquals(await parseSignedRequest(`${signature}.${encoded}`, SECRET), { ok: false, reason: "malformed" });
});

Deno.test("constantTimeEqual", () => {
  assert(constantTimeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3])));
  assert(!constantTimeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4])));
  assert(!constantTimeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2])));
});

Deno.test("callbackKind: caminho ou ?type=deauthorize", () => {
  const base = "https://x.supabase.co/functions/v1/meta-data-deletion";
  assertEquals(callbackKind(new URL(base)), "deletion");
  assertEquals(callbackKind(new URL(`${base}?type=deauthorize`)), "deauthorize");
  assertEquals(callbackKind(new URL(`${base}/deauthorize`)), "deauthorize");
  assertEquals(callbackKind(new URL(`${base}?type=deletion`)), "deletion");
});

Deno.test("código de confirmação e URL de estado", () => {
  const code = newConfirmationCode();
  assert(CONFIRMATION_CODE_RE.test(code));
  assert(code !== newConfirmationCode());
  assertEquals(deletionStatusUrl("abc"), "https://fastcrm.metodopare.ai/data-deletion?code=abc");
});
