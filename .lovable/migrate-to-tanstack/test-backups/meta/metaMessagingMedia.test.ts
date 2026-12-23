import { describe, expect, it } from "vitest";
import {
  attachmentKind, attachmentPlaceholder, copyMessageAttachments, extensionFor, fileNameFromUrl, initialAttachments, isMetaMediaUrl,
} from "../../../supabase/functions/_shared/metaLeadAds/media";

const WS = "430c7917-8398-4c71-9c2d-d39389ad04e5";

function fakeStorage() {
  const uploads: any[] = [];
  const updates: any[] = [];
  return {
    uploads, updates,
    client: {
      storage: { from: (bucket: string) => ({ upload: async (path: string, body: Uint8Array, options: any) => { uploads.push({ bucket, path, size: body.byteLength, options }); return { error: null }; } }) },
      from: (table: string) => ({ update: (row: any) => ({ eq: async (column: string, value: string) => { updates.push({ table, row, column, value }); return { error: null }; } }) }),
    },
  };
}

const respond = (bytes: number, type: string, status = 200) =>
  (async () => new Response(new Uint8Array(bytes), { status, headers: { "content-type": type, "content-length": String(bytes) } })) as unknown as typeof fetch;

describe("anexos do Messenger/Instagram", () => {
  it("classifica tipos e textos de substituição", () => {
    expect(attachmentKind("image")).toBe("image");
    expect(attachmentKind("ig_reel")).toBe("video");
    expect(attachmentKind("share")).toBe("link");
    expect(attachmentKind("story_mention", "video/mp4")).toBe("video");
    expect(attachmentKind("file", "application/pdf")).toBe("file");
    expect(attachmentPlaceholder("audio")).toBe("[Áudio]");
    expect(attachmentPlaceholder("story_mention")).toBe("[Menção numa história]");
    expect(extensionFor("image/jpeg", undefined)).toBe("jpg");
    expect(extensionFor("application/octet-stream", "Proposta.pdf")).toBe("pdf");
    expect(fileNameFromUrl("https://cdn.fbsbx.com/v/t59/Proposta%20final.pdf?_nc=1")).toBe("Proposta final.pdf");
  });

  it("só descarrega dos CDNs da Meta", () => {
    expect(isMetaMediaUrl("https://scontent.xx.fbcdn.net/v/t1/a.jpg?x=1")).toBe(true);
    expect(isMetaMediaUrl("https://lookaside.fbsbx.com/ig_messaging_cdn/?asset_id=1")).toBe(true);
    expect(isMetaMediaUrl("https://scontent.cdninstagram.com/v/a.mp4")).toBe(true);
    expect(isMetaMediaUrl("http://scontent.xx.fbcdn.net/a.jpg")).toBe(false);
    expect(isMetaMediaUrl("https://evil.example/fbcdn.net/a.jpg")).toBe(false);
    expect(isMetaMediaUrl("https://fbcdn.net.evil.example/a.jpg")).toBe(false);
  });

  it("copia a imagem para o bucket privado e atualiza a mensagem", async () => {
    const store = fakeStorage();
    const attachments = initialAttachments([{ type: "image", url: "https://scontent.xx.fbcdn.net/v/t1/photo.jpg?x=1" }]);
    const result = await copyMessageAttachments(store.client, {
      workspaceId: WS, messageId: "m-1", channel: "instagram", timestamp: "2026-11-29T10:00:00.000Z", attachments,
    }, respond(2048, "image/jpeg"));
    expect(result.copied).toBe(1);
    expect(store.uploads[0]).toMatchObject({ bucket: "inbox-media", path: `${WS}/instagram/2026/11/m-1-0.jpg`, size: 2048, options: { contentType: "image/jpeg" } });
    expect(store.updates[0]).toMatchObject({ table: "messages", column: "id", value: "m-1" });
    expect(store.updates[0].row.attachments[0]).toMatchObject({ type: "image", mime: "image/jpeg", storage_path: `${WS}/instagram/2026/11/m-1-0.jpg` });
  });

  it("não copia ligações, endereços externos nem ficheiros demasiado grandes", async () => {
    const store = fakeStorage();
    const attachments = [
      ...initialAttachments([{ type: "share", url: "https://www.instagram.com/p/abc/" }]),
      ...initialAttachments([{ type: "image", url: "https://example.com/a.jpg" }]),
      ...initialAttachments([{ type: "video", url: "https://video.xx.fbcdn.net/v/big.mp4" }]),
    ];
    const result = await copyMessageAttachments(store.client, {
      workspaceId: WS, messageId: "m-2", channel: "messenger", timestamp: "2026-11-29T10:00:00.000Z", attachments,
    }, respond(30 * 1024 * 1024, "video/mp4"));
    expect(result.copied).toBe(0);
    expect(store.uploads).toHaveLength(0);
    expect(store.updates).toHaveLength(0);
    expect(result.attachments.map((item) => item.url)).toEqual(attachments.map((item) => item.url));
  });

  it("se a Meta recusar o download, mantém o endereço original", async () => {
    const store = fakeStorage();
    const attachments = initialAttachments([{ type: "audio", url: "https://cdn.fbsbx.com/v/audioclip.mp4" }]);
    const result = await copyMessageAttachments(store.client, {
      workspaceId: WS, messageId: "m-3", channel: "messenger", timestamp: "2026-11-29T10:00:00.000Z", attachments,
    }, respond(10, "text/plain", 403));
    expect(result.copied).toBe(0);
    expect(result.attachments[0]).toMatchObject({ type: "audio", url: "https://cdn.fbsbx.com/v/audioclip.mp4" });
  });
});
