import { assertEquals } from "jsr:@std/assert@1";
import {
  type PostDraft,
  type SocialMedia,
  countHashtags,
  isWorkspaceMediaPath,
  limitAttempts,
  mediaTypeFromMime,
  resolvePostStatus,
  splitMediaPath,
  validatePost,
} from "./rules.ts";

const WS = "0662fc16-6286-4156-a908-08c7dfec0fb7";
const USER = "11111111-2222-3333-4444-555555555555";
const NOW = new Date("2026-12-06T12:00:00Z");
const file = (name: string, mime: string): SocialMedia =>
  ({ path: `${WS}/${USER}/${name}`, type: mime.startsWith("video") ? "video" : "image", mime });
const jpeg = (n = 1) => file(`a${n}.jpg`, "image/jpeg");
const png = file("b.png", "image/png");
const video = file("c.mp4", "video/mp4");

const draft = (over: Partial<PostDraft> = {}): PostDraft =>
  ({ targets: ["facebook"], caption: "Olá", linkUrl: null, media: [], mode: "now", scheduledAt: null, ...over });
const check = (over: Partial<PostDraft> = {}, pageHasInstagram = true) =>
  validatePost(draft(over), { workspaceId: WS, pageHasInstagram, now: NOW });

Deno.test("hashtags: conta letras acentuadas e ignora «#» solto", () => {
  assertEquals(countHashtags("Olá #formação #2026 # sozinho #beleza_pt"), 3);
  assertEquals(countHashtags("sem etiquetas"), 0);
});

Deno.test("tipo do ficheiro a partir do mime", () => {
  assertEquals(mediaTypeFromMime("image/JPEG"), "image");
  assertEquals(mediaTypeFromMime("video/quicktime"), "video");
  assertEquals(mediaTypeFromMime("image/gif"), null);
});

Deno.test("caminho de media: só desta organização e sem segmentos estranhos", () => {
  assertEquals(isWorkspaceMediaPath(`${WS}/${USER}/foto.jpg`, WS), true);
  assertEquals(isWorkspaceMediaPath(`${USER}/${USER}/foto.jpg`, WS), false);
  assertEquals(isWorkspaceMediaPath(`${WS}/${USER}/../x.jpg`, WS), false);
  assertEquals(isWorkspaceMediaPath(`${WS}/foto.jpg`, WS), false);
  assertEquals(splitMediaPath(`${WS}/${USER}/foto.jpg`), { folder: `${WS}/${USER}`, name: "foto.jpg" });
});

Deno.test("publicação simples do Facebook é válida", () => {
  assertEquals(check(), []);
  assertEquals(check({ caption: "", linkUrl: "https://exemplo.pt/artigo" }), []);
});

Deno.test("exige pelo menos um destino", () => {
  assertEquals(check({ targets: [] }), ["Escolha pelo menos um destino (Facebook ou Instagram)."]);
});

Deno.test("Instagram só com conta ligada, com media e com imagens JPEG", () => {
  assertEquals(check({ targets: ["instagram"], media: [jpeg()] }, false), ["Esta Página não tem uma conta profissional de Instagram ligada."]);
  assertEquals(check({ targets: ["instagram"] }), ["O Instagram exige pelo menos uma imagem ou um vídeo."]);
  assertEquals(check({ targets: ["instagram"], media: [png] }), ["O Instagram só aceita imagens em JPEG."]);
  assertEquals(check({ targets: ["facebook", "instagram"], media: [jpeg(1), jpeg(2)] }), []);
  assertEquals(check({ targets: ["facebook"], media: [png] }), []);
});

Deno.test("legenda até 2200 caracteres e 30 hashtags no Instagram", () => {
  assertEquals(check({ caption: "a".repeat(2200) }), []);
  assertEquals(check({ caption: "a".repeat(2201) }), ["A legenda tem mais de 2200 caracteres."]);
  const tags = Array.from({ length: 31 }, (_, i) => `#t${i}`).join(" ");
  assertEquals(check({ targets: ["instagram"], caption: tags, media: [jpeg()] }), ["O Instagram aceita no máximo 30 hashtags por publicação."]);
  assertEquals(check({ targets: ["facebook"], caption: tags }), []);
});

Deno.test("media: máximo 10, um vídeo, sem misturar no Facebook", () => {
  assertEquals(check({ media: Array.from({ length: 11 }, (_, i) => jpeg(i)) }), ["Uma publicação leva no máximo 10 ficheiros."]);
  assertEquals(check({ media: [video, file("d.mp4", "video/mp4")] }), ["Só é possível um vídeo por publicação."]);
  assertEquals(check({ media: [jpeg(), video] }), ["No Facebook não é possível misturar imagens e vídeo na mesma publicação."]);
  assertEquals(check({ targets: ["instagram"], media: [jpeg(), video] }), []);
  assertEquals(check({ media: [{ ...jpeg(), mime: "image/gif" }] }), ["Só são aceites imagens JPEG ou PNG e vídeos MP4 ou MOV."]);
});

Deno.test("ficheiros de outra organização são recusados", () => {
  const other = { path: `${USER}/${USER}/x.jpg`, type: "image" as const, mime: "image/jpeg" };
  assertEquals(check({ media: [other] }), ["Há ficheiros que não pertencem a esta organização. Volte a carregá-los."]);
});

Deno.test("ligação só no Facebook e sem media", () => {
  assertEquals(check({ targets: ["instagram"], media: [jpeg()], linkUrl: "https://exemplo.pt" }), [
    "A ligação só pode ser usada em publicações do Facebook.",
    "A ligação só pode ser usada em publicações sem imagens nem vídeo.",
  ]);
  assertEquals(check({ linkUrl: "javascript:alert(1)" }), ["A ligação não é um endereço válido (tem de começar por https://)."]);
});

Deno.test("agendamento: mínimo 2 minutos, máximo 75 dias", () => {
  const at = (ms: number) => new Date(NOW.getTime() + ms).toISOString();
  assertEquals(check({ mode: "schedule" }), ["Indique a data e a hora da publicação."]);
  assertEquals(check({ mode: "schedule", scheduledAt: at(60_000) }), ["A data tem de estar pelo menos 2 minutos no futuro."]);
  assertEquals(check({ mode: "schedule", scheduledAt: at(3 * 60_000) }), []);
  assertEquals(check({ mode: "schedule", scheduledAt: at(75 * 86_400_000) }), []);
  assertEquals(check({ mode: "schedule", scheduledAt: at(76 * 86_400_000) }), ["Só é possível agendar até 75 dias."]);
});

Deno.test("rascunho pode estar incompleto, mas não pode quebrar os limites", () => {
  assertEquals(check({ mode: "draft", targets: ["instagram"], caption: "" }), []);
  assertEquals(check({ mode: "draft", caption: "" }), []);
  assertEquals(check({ mode: "draft", caption: "a".repeat(2201) }), ["A legenda tem mais de 2200 caracteres."]);
  assertEquals(check({ mode: "now", caption: "  " }), ["Escreva um texto, junte uma ligação ou carregue uma imagem ou um vídeo."]);
});

Deno.test("limites de tentativas: 3 para erros temporários, 6 para vídeo em processamento", () => {
  assertEquals(limitAttempts("retry", 2), "retry");
  assertEquals(limitAttempts("retry", 3), "failed");
  assertEquals(limitAttempts("processing", 5), "processing");
  assertEquals(limitAttempts("processing", 6), "failed");
  assertEquals(limitAttempts("published", 9), "published");
});

Deno.test("estado final da publicação", () => {
  assertEquals(resolvePostStatus(["published", "published"]), "published");
  assertEquals(resolvePostStatus(["published", "failed"]), "partial");
  assertEquals(resolvePostStatus(["failed", "failed"]), "failed");
  assertEquals(resolvePostStatus(["published", "retry"]), "scheduled");
  assertEquals(resolvePostStatus(["retry", "processing"]), "publishing");
  assertEquals(resolvePostStatus(["failed"]), "failed");
  assertEquals(resolvePostStatus([]), "failed");
});
