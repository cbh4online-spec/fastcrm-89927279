import { expect, test } from "bun:test";

import {
  classifySignInError,
  isOfflineFailure,
  isUnauthorizedFailure,
  SIGN_IN_MESSAGES,
} from "./session-messages";

test("palavra-passe ou email errados dão a mensagem de dados incorretos", () => {
  const error = { name: "AuthApiError", status: 400, code: "invalid_credentials", message: "Invalid login credentials" };
  expect(classifySignInError(error)).toBe("credentials");
  expect(SIGN_IN_MESSAGES[classifySignInError(error)]).toBe("Email ou palavra-passe incorretos.");
});

test("sem ligação não é confundido com palavra-passe errada", () => {
  expect(classifySignInError({ name: "AuthRetryableFetchError", status: 0, message: "Network request failed" })).toBe("offline");
  expect(classifySignInError(new TypeError("Failed to fetch"))).toBe("offline");
});

test("email por confirmar e demasiadas tentativas têm mensagem própria", () => {
  expect(classifySignInError({ status: 400, code: "email_not_confirmed", message: "Email not confirmed" })).toBe("unconfirmed");
  expect(classifySignInError({ status: 429, message: "Too many requests" })).toBe("tooMany");
  expect(classifySignInError(new Error("boom"))).toBe("unknown");
});

test("um pedido de dados sem resposta é falta de ligação; um 401 é sessão expirada", () => {
  expect(isOfflineFailure(new TypeError("Network request failed"))).toBe(true);
  expect(isOfflineFailure({ name: "ApiError", status: 500 })).toBe(false);
  expect(isUnauthorizedFailure({ name: "ApiError", status: 401 })).toBe(true);
  expect(isUnauthorizedFailure({ name: "ApiError", status: 403 })).toBe(false);
});
