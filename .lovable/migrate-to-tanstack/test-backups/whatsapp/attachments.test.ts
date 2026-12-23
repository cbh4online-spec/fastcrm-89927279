import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  WA_ATTACHMENT_MAX_FILES,
  attachmentHistoryRecord,
  buildAttachmentPath,
  checkDeclaredAttachment,
  isWorkspaceAttachmentPath,
  prepareOutgoingAttachment,
  safeAttachmentName,
  sniffAttachmentMime,
  splitTextForAttachments,
  WA_ATTACHMENT_RULES,
} from "../../../supabase/functions/_shared/whatsappAttachments";
import {
  addAttachments,
  sendPendingAttachments,
  type AttachmentSendDeps,
  type PendingAttachment,
} from "@/lib/whatsapp/attachmentSend";

const MB = 1024 * 1024;
const WS = "11111111-2222-4333-8444-555555555555";
const OTHER_WS = "99999999-8888-4777-8666-555555555555";
const FILE_ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48, 0x44, 0x52]);
const PDF = new TextEncoder().encode("%PDF-1.7\n%âãÏÓ\n1 0");
const MP4 = new Uint8Array([0, 0, 0, 0x20, ...new TextEncoder().encode("ftypisom"), 0, 0, 2, 0]);
const GP3 = new Uint8Array([0, 0, 0, 0x14, ...new TextEncoder().encode("ftyp3gp4"), 0, 0, 2, 0]);
const EXE = new Uint8Array([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0, 0xff, 0xff, 0, 0]);

const path = (ext: string, ws = WS) => `${ws}/whatsapp-out/2026/12/${FILE_ID}.${ext}`;
const stored = (head: Uint8Array, size = 1000) => async () => ({ size, head });

describe("regras declaradas (browser e servidor)", () => {
  it("aceita imagem, PDF e vídeo dentro dos limites", () => {
    expect(checkDeclaredAttachment({ fileName: "foto.JPG", mimeType: "image/jpeg", size: 2 * MB }).ok).toBe(true);
    expect(checkDeclaredAttachment({ fileName: "logo.png", mimeType: "image/png", size: 100 }).ok).toBe(true);
    expect(checkDeclaredAttachment({ fileName: "proposta.pdf", mimeType: "application/pdf", size: 14 * MB }).ok).toBe(true);
    expect(checkDeclaredAttachment({ fileName: "demo.mp4", mimeType: "video/mp4", size: 15 * MB }).ok).toBe(true);
    expect(checkDeclaredAttachment({ fileName: "clip.3gp", mimeType: "", size: 1 * MB }).ok).toBe(true);
  });

  it("recusa formatos não suportados", () => {
    for (const name of ["virus.exe", "folha.xlsx", "imagem.webp", "video.mov", "sem-extensao"]) {
      const r = checkDeclaredAttachment({ fileName: name, mimeType: "", size: 10 });
      expect(r.ok).toBe(false);
      if (r.ok === false) expect(r.code).toBe("ATTACHMENT_UNSUPPORTED_TYPE");
    }
  });

  it("recusa ficheiros demasiado grandes com o limite de cada tipo", () => {
    const big = (fileName: string, size: number) => checkDeclaredAttachment({ fileName, mimeType: "", size });
    for (const [name, size] of [["a.jpg", 5 * MB + 1], ["a.png", 6 * MB], ["a.mp4", 16 * MB + 1], ["a.pdf", 15 * MB + 1]] as const) {
      const r = big(name, size);
      expect(r.ok).toBe(false);
      if (r.ok === false) expect(r.code).toBe("ATTACHMENT_TOO_LARGE");
    }
    const msg = big("a.pdf", 20 * MB);
    if (msg.ok === false) expect(msg.message).toContain("15 MB");
  });

  it("recusa ficheiro vazio e tipo declarado diferente da extensão", () => {
    const empty = checkDeclaredAttachment({ fileName: "a.pdf", mimeType: "application/pdf", size: 0 });
    expect(empty.ok === false && empty.code).toBe("ATTACHMENT_EMPTY");
    const mismatch = checkDeclaredAttachment({ fileName: "a.pdf", mimeType: "image/png", size: 10 });
    expect(mismatch.ok === false && mismatch.code).toBe("ATTACHMENT_TYPE_MISMATCH");
  });

  it("limites respeitam o fornecedor mais restrito (WAScript 15 MB, Meta imagem 5 MB / vídeo 16 MB)", () => {
    for (const r of WA_ATTACHMENT_RULES) expect(r.maxBytes).toBeLessThanOrEqual(16 * MB);
    expect(WA_ATTACHMENT_RULES.filter((r) => r.kind === "image").every((r) => r.maxBytes <= 5 * MB)).toBe(true);
    expect(WA_ATTACHMENT_RULES.find((r) => r.kind === "document")!.maxBytes).toBeLessThanOrEqual(15 * MB);
  });
});

describe("tipo real pelos bytes", () => {
  it("reconhece JPEG, PNG, PDF, MP4 e 3GP", () => {
    expect(sniffAttachmentMime(JPEG)).toBe("image/jpeg");
    expect(sniffAttachmentMime(PNG)).toBe("image/png");
    expect(sniffAttachmentMime(PDF)).toBe("application/pdf");
    expect(sniffAttachmentMime(MP4)).toBe("video/mp4");
    expect(sniffAttachmentMime(GP3)).toBe("video/3gpp");
  });
  it("não reconhece executáveis nem ficheiros vazios", () => {
    expect(sniffAttachmentMime(EXE)).toBeNull();
    expect(sniffAttachmentMime(new Uint8Array())).toBeNull();
  });
});

describe("caminhos e isolamento entre workspaces", () => {
  it("cria caminhos dentro da pasta do workspace", () => {
    const p = buildAttachmentPath(WS, WA_ATTACHMENT_RULES[0], new Date("2026-12-14T10:00:00Z"), FILE_ID);
    expect(p).toBe(`${WS}/whatsapp-out/2026/12/${FILE_ID}.jpg`);
    expect(isWorkspaceAttachmentPath(WS, p)).toBe(true);
  });
  it("recusa caminhos de outro workspace, com pastas extra ou fora de whatsapp-out", () => {
    expect(isWorkspaceAttachmentPath(WS, path("pdf", OTHER_WS))).toBe(false);
    expect(isWorkspaceAttachmentPath(WS, `${WS}/whatsapp-out/2026/12/../../${OTHER_WS}/x.pdf`)).toBe(false);
    expect(isWorkspaceAttachmentPath(WS, `${WS}/whatsapp/2026/12/${FILE_ID}.pdf`)).toBe(false);
    expect(isWorkspaceAttachmentPath(WS, `${WS}/whatsapp-out/2026/12/${FILE_ID}.exe`)).toBe(false);
    expect(isWorkspaceAttachmentPath(WS, null)).toBe(false);
  });
});

describe("validação no servidor antes de enviar (prepareOutgoingAttachment)", () => {
  it("imagem, PDF e vídeo válidos dão o tipo e o nome certos", async () => {
    const img = await prepareOutgoingAttachment({ workspaceId: WS, storagePath: path("jpg"), fileName: "Foto.jpeg" }, { download: stored(JPEG) });
    expect(img.ok && img.attachment).toMatchObject({ kind: "image", mime: "image/jpeg", fileName: "Foto.jpeg" });
    const pdf = await prepareOutgoingAttachment({ workspaceId: WS, storagePath: path("pdf"), fileName: "../../orcamento" }, { download: stored(PDF) });
    expect(pdf.ok && pdf.attachment).toMatchObject({ kind: "document", mime: "application/pdf", fileName: "orcamento.pdf" });
    const vid = await prepareOutgoingAttachment({ workspaceId: WS, storagePath: path("mp4"), fileName: "demo.mp4" }, { download: stored(MP4, 3 * MB) });
    expect(vid.ok && vid.attachment).toMatchObject({ kind: "video", mime: "video/mp4", size: 3 * MB });
  });

  it("anexo de outro workspace é recusado sem ler o ficheiro", async () => {
    const download = vi.fn(stored(PDF));
    const r = await prepareOutgoingAttachment({ workspaceId: WS, storagePath: path("pdf", OTHER_WS) }, { download });
    expect(r.ok === false && r.code).toBe("ATTACHMENT_FORBIDDEN");
    expect(download).not.toHaveBeenCalled();
  });

  it("extensão falsa (executável com nome .pdf) é recusada pelo conteúdo", async () => {
    const r = await prepareOutgoingAttachment({ workspaceId: WS, storagePath: path("pdf") }, { download: stored(EXE) });
    expect(r.ok === false && r.code).toBe("ATTACHMENT_TYPE_MISMATCH");
    const img = await prepareOutgoingAttachment({ workspaceId: WS, storagePath: path("jpg") }, { download: stored(PDF) });
    expect(img.ok === false && img.code).toBe("ATTACHMENT_TYPE_MISMATCH");
  });

  it("ficheiro carregado maior do que o declarado é recusado", async () => {
    const r = await prepareOutgoingAttachment({ workspaceId: WS, storagePath: path("jpg") }, { download: stored(JPEG, 9 * MB) });
    expect(r.ok === false && r.code).toBe("ATTACHMENT_TOO_LARGE");
  });

  it("ficheiro inexistente é recusado", async () => {
    const r = await prepareOutgoingAttachment({ workspaceId: WS, storagePath: path("pdf") }, { download: async () => null });
    expect(r.ok === false && r.code).toBe("ATTACHMENT_NOT_FOUND");
  });
});

describe("texto, nomes e histórico", () => {
  it("texto curto é legenda; texto longo segue antes, numa mensagem própria", () => {
    expect(splitTextForAttachments("  Olá  ")).toEqual({ leadingText: null, caption: "Olá" });
    expect(splitTextForAttachments("")).toEqual({ leadingText: null, caption: null });
    const long = "x".repeat(1025);
    expect(splitTextForAttachments(long)).toEqual({ leadingText: long, caption: null });
  });
  it("nome seguro sem pastas nem caracteres de controlo", () => {
    expect(safeAttachmentName("C:\\Users\\x\\fatura<1>.pdf")).toBe("fatura1.pdf");
    expect(safeAttachmentName("   ")).toBe("anexo");
    expect(safeAttachmentName(`${"a".repeat(300)}.pdf`).length).toBeLessThanOrEqual(120);
  });
  it("o registo no histórico guarda tipo, nome, estado e caminho, nunca um endereço", () => {
    const rec = attachmentHistoryRecord(
      { storagePath: path("pdf"), kind: "document", mime: "application/pdf", size: 10, fileName: "a.pdf" },
      "failed",
      "Segue a proposta",
    );
    expect(rec).toEqual({
      type: "document", name: "a.pdf", mime: "application/pdf", size: 10,
      storage_path: path("pdf"), status: "failed", caption: "Segue a proposta",
    });
    expect(JSON.stringify(rec)).not.toMatch(/https?:|token=/);
  });
});

const file = (name: string, size: number, type = "") => new File([new Uint8Array(Math.min(size, 8))], name, { type, lastModified: 1 }) as File & { size: number };
const sized = (name: string, size: number, type = "") => {
  const f = file(name, size, type);
  Object.defineProperty(f, "size", { value: size });
  return f;
};

describe("lista de anexos na composição", () => {
  let n = 0;
  const id = () => `id-${++n}`;

  it("junta ficheiros compatíveis e recusa os inválidos com motivo", () => {
    const { next, rejected } = addAttachments([], [
      sized("a.jpg", 1000, "image/jpeg"),
      sized("b.pdf", 20 * MB, "application/pdf"),
      sized("c.exe", 10),
      sized("d.mp4", 2 * MB, "video/mp4"),
    ], id, (_f, kind) => (kind === "document" ? null : "blob:preview"));
    expect(next.map((a) => [a.file.name, a.kind, a.status, a.previewUrl])).toEqual([
      ["a.jpg", "image", "ready", "blob:preview"],
      ["d.mp4", "video", "ready", "blob:preview"],
    ]);
    expect(rejected.map((r) => r.name)).toEqual(["b.pdf", "c.exe"]);
    expect(rejected[0].message).toContain("15 MB");
  });

  it(`limita a ${WA_ATTACHMENT_MAX_FILES} ficheiros e ignora repetidos`, () => {
    const files = Array.from({ length: 7 }, (_, i) => sized(`f${i}.png`, 100, "image/png"));
    const { next, rejected } = addAttachments([], [...files, files[0]], id);
    expect(next).toHaveLength(WA_ATTACHMENT_MAX_FILES);
    expect(rejected).toHaveLength(2);
    expect(addAttachments(next, [files[0]], id).next).toHaveLength(WA_ATTACHMENT_MAX_FILES);
  });
});

describe("envio dos anexos (ordem, progresso, falhas do fornecedor)", () => {
  const pending = (name: string, kind: PendingAttachment["kind"], extra: Partial<PendingAttachment> = {}): PendingAttachment => ({
    id: name, file: sized(name, 100), kind, status: "ready", progress: 0, ...extra,
  });
  const makeDeps = (over: Partial<AttachmentSendDeps> = {}) => {
    const deps: AttachmentSendDeps = {
      requestUpload: vi.fn(async (f: File) => ({ path: `p/${f.name}`, signedUrl: `https://storage/upload/${f.name}`, mimeType: "x" })),
      upload: vi.fn(async (_u, _f, _m, onProgress) => { onProgress(50); onProgress(100); }),
      sendAttachment: vi.fn(async () => {}),
      sendText: vi.fn(async () => true),
      ...over,
    };
    return deps;
  };

  it("imagem, PDF e vídeo: carrega, envia por ordem e a legenda vai só no primeiro", async () => {
    const deps = makeDeps();
    const updates: Array<[string, Partial<PendingAttachment>]> = [];
    const res = await sendPendingAttachments(
      [pending("a.jpg", "image"), pending("b.pdf", "document"), pending("c.mp4", "video")],
      "Segue o material",
      deps,
      (i, p) => updates.push([i, p]),
    );
    expect(res).toEqual({ sent: 3, failed: 0, textDelivered: true });
    const calls = (deps.sendAttachment as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0]);
    expect(calls.map((c) => [c.storagePath, c.kind, c.caption])).toEqual([
      ["p/a.jpg", "image", "Segue o material"],
      ["p/b.pdf", "document", null],
      ["p/c.mp4", "video", null],
    ]);
    expect(deps.sendText).not.toHaveBeenCalled();
    expect(updates).toContainEqual(["a.jpg", { progress: 50 }]);
    expect(updates.filter(([, p]) => p.status === "sent")).toHaveLength(3);
  });

  it("erro do fornecedor: o anexo fica como falhou com o motivo, a legenda passa para o seguinte e os outros seguem", async () => {
    const deps = makeDeps({
      sendAttachment: vi.fn(async ({ storagePath }) => {
        if (storagePath === "p/a.jpg") throw new Error("Falha ao enviar via Z-API");
      }),
    });
    const updates: Array<[string, Partial<PendingAttachment>]> = [];
    const res = await sendPendingAttachments([pending("a.jpg", "image"), pending("b.pdf", "document")], "Olá", deps, (i, p) => updates.push([i, p]));
    expect(res).toEqual({ sent: 1, failed: 1, textDelivered: true });
    expect(updates).toContainEqual(["a.jpg", { status: "failed", error: "Falha ao enviar via Z-API" }]);
    const calls = (deps.sendAttachment as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0]);
    expect(calls[1]).toMatchObject({ storagePath: "p/b.pdf", caption: "Olá" });
  });

  it("formato recusado pelo servidor ao preparar o carregamento aparece como falha", async () => {
    const deps = makeDeps({ requestUpload: vi.fn(async () => { throw new Error("Formato não suportado."); }) });
    const updates: Array<[string, Partial<PendingAttachment>]> = [];
    const res = await sendPendingAttachments([pending("a.jpg", "image")], "", deps, (i, p) => updates.push([i, p]));
    expect(res).toEqual({ sent: 0, failed: 1, textDelivered: true });
    expect(updates.at(-1)).toEqual(["a.jpg", { status: "failed", error: "Formato não suportado." }]);
    expect(deps.upload).not.toHaveBeenCalled();
    expect(deps.sendAttachment).not.toHaveBeenCalled();
  });

  it("texto longo vai primeiro; se falhar, nenhum anexo é carregado", async () => {
    const long = "y".repeat(2000);
    const okDeps = makeDeps();
    await sendPendingAttachments([pending("a.jpg", "image")], long, okDeps, () => {});
    expect(okDeps.sendText).toHaveBeenCalledWith(long);
    expect((okDeps.sendAttachment as ReturnType<typeof vi.fn>).mock.calls[0][0].caption).toBeNull();

    const failDeps = makeDeps({ sendText: vi.fn(async () => false) });
    const res = await sendPendingAttachments([pending("a.jpg", "image")], long, failDeps, () => {});
    expect(res).toEqual({ sent: 0, failed: 0, textDelivered: false });
    expect(failDeps.requestUpload).not.toHaveBeenCalled();
  });

  it("nova tentativa usa o ficheiro já carregado e ignora os já enviados", async () => {
    const deps = makeDeps();
    await sendPendingAttachments(
      [pending("a.jpg", "image", { status: "sent" }), pending("b.pdf", "document", { status: "failed", storagePath: "p/b.pdf" })],
      "",
      deps,
      () => {},
    );
    expect(deps.requestUpload).not.toHaveBeenCalled();
    expect((deps.sendAttachment as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0].storagePath)).toEqual(["p/b.pdf"]);
  });
});

describe("funções do servidor (leitura do código)", () => {
  const src = (p: string) => readFileSync(resolve(__dirname, "../../../supabase/functions", p), "utf8");
  const upload = src("whatsapp-attachment-upload/index.ts");
  const proSend = src("whatsapp-pro-send/index.ts");
  const zapiSend = src("whatsapp-zapi-send/index.ts");

  it("carregamento: exige sessão, membro do workspace e conversa WhatsApp do mesmo workspace", () => {
    expect(upload).toMatch(/auth\.getClaims/);
    expect(upload).toMatch(/workspace_members[\s\S]*eq\("workspace_id", workspaceId\)[\s\S]*eq\("user_id", userId\)/);
    expect(upload).toMatch(/is_super_admin/);
    expect(upload).toMatch(/from\("conversations"\)[\s\S]*eq\("id", conversationId\)\.eq\("workspace_id", workspaceId\)/);
    expect(upload).toMatch(/conv\.channel !== "whatsapp"/);
    expect(upload).toMatch(/checkDeclaredAttachment/);
    expect(upload).toMatch(/createSignedUploadUrl/);
    expect(upload).not.toMatch(/getPublicUrl|public:\s*true/);
  });

  it("envio: valida no servidor, recusa anexos no modo worker e na linha oficial Meta", () => {
    expect(proSend).toMatch(/prepareOutgoingAttachment/);
    expect(proSend).toMatch(/body\.mediaUrl \|\| body\.attachment \|\| body\.ctaUrl/);
    expect(proSend).toMatch(/META_ATTACHMENTS_UNSUPPORTED/);
    expect(proSend).toMatch(/createSignedUrl\(prepared\.storagePath, WA_PROVIDER_URL_TTL_SECONDS\)/);
    expect(proSend).toMatch(/attachmentHistoryRecord\(prepared, "failed"/);
    expect(proSend).not.toMatch(/getPublicUrl/);
  });

  it("Z-API: documento com extensão no caminho, caminho do workspace e histórico sem endereço assinado", () => {
    expect(zapiSend).toMatch(/'\/send-document\/' \+ ext/);
    expect(zapiSend).toMatch(/isWorkspaceAttachmentPath\(workspaceId, media\.storagePath\)/);
    expect(zapiSend).toMatch(/storage_path: media\.storagePath/);
  });

  it("registos sem tokens, endereços, números completos nem respostas completas do fornecedor", () => {
    expect(zapiSend).not.toMatch(/console\.(log|error)\([^)]*zapiResp\)/);
    expect(zapiSend).not.toMatch(/console\.log\([^)]*targetPhone/);
    for (const code of [upload, proSend]) {
      expect(code).not.toMatch(/console\.\w+\([^)]*(signedUrl|signed\.|token|storagePath|fileName)/);
    }
  });
});
