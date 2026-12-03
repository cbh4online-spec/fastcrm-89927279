import { assertEquals } from "jsr:@std/assert@1";
import { ENSI_PAGE_ID } from "./core.ts";
import {
  ENSI_WORKSPACE_ID,
  NO_PAGES_MESSAGE,
  excludedPagesMessage,
  filterPageCandidates,
  genericOwnsPageHealth,
  noPagesMessage,
  withMetaCode,
} from "./pageCandidates.ts";

const OTHER_WS = "11111111-2222-3333-4444-555555555555";
const ensi = { id: ENSI_PAGE_ID, name: "ENSI", token: "t-ensi" };
const pharliss = { id: "222", name: "Pharliss", token: "t-pharliss" };

Deno.test("PHARLISS: a Página ENSI pode ser ligada pelo fluxo genérico", () => {
  assertEquals(filterPageCandidates([ensi, pharliss], ENSI_WORKSPACE_ID), { allowed: [ensi, pharliss], excluded: [] });
});

Deno.test("outro workspace: a Página ENSI é excluída, mas nunca em silêncio", () => {
  const result = filterPageCandidates([ensi, pharliss], OTHER_WS);
  assertEquals(result, { allowed: [pharliss], excluded: [ensi] });
  assertEquals(excludedPagesMessage(result.excluded), "A Página «ENSI» é gerida no workspace PHARLISS e não pode ser ligada aqui.");
});

Deno.test("sem Páginas excluídas não há aviso", () => {
  assertEquals(excludedPagesMessage([]), null);
  assertEquals(filterPageCandidates([pharliss], OTHER_WS).excluded, []);
});

Deno.test("a Meta não devolveu nenhuma Página: indica «Editar definições»", () => {
  assertEquals(noPagesMessage([]), NO_PAGES_MESSAGE);
  assertEquals(NO_PAGES_MESSAGE.includes("«Editar definições»"), true);
});

Deno.test("todas as Páginas reservadas: explica porquê e como ligar outra", () => {
  const message = noPagesMessage([{ id: ENSI_PAGE_ID, name: null }]);
  assertEquals(message.startsWith(`A Página «${ENSI_PAGE_ID}» é gerida no workspace PHARLISS e não pode ser ligada aqui.`), true);
  assertEquals(message.includes("«Editar definições»"), true);
});

Deno.test("o código de erro da Meta vai no texto para o suporte", () => {
  assertEquals(withMetaCode("Falhou.", 200), "Falhou. (código Meta 200)");
  assertEquals(withMetaCode("Falhou.", null), "Falhou.");
});

Deno.test("a saúde da Página ENSI pertence ao fluxo ENSI", () => {
  assertEquals(genericOwnsPageHealth(ENSI_PAGE_ID), false);
  assertEquals(genericOwnsPageHealth("222"), true);
});
