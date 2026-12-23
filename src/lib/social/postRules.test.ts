import { describe, expect, it } from "vitest";
import {
  blockingIssues, buildMediaPath, captionLength, countHashtags, formatLisbonDateTime, isoToLisbonHm, isoToLisbonYmd,
  lisbonDateTimeToIso, validateMediaFile, validatePostDraft, validateSchedule,
  type SocialMediaItem, type SocialPostDraft,
} from "./postRules";

const WS = "11111111-1111-1111-1111-111111111111";
const jpeg = (name = "a"): SocialMediaItem => ({ path: `${WS}/user/${name}.jpg`, type: "image", mime: "image/jpeg" });
const png = (name = "b"): SocialMediaItem => ({ path: `${WS}/user/${name}.png`, type: "image", mime: "image/png" });
const video = (name = "v"): SocialMediaItem => ({ path: `${WS}/user/${name}.mp4`, type: "video", mime: "video/mp4" });

const draft = (overrides: Partial<SocialPostDraft> = {}): SocialPostDraft => ({
  targets: ["facebook"], caption: "Olá", linkUrl: null, media: [], pageHasInstagram: true, workspaceId: WS, ...overrides,
});
const codes = (overrides: Partial<SocialPostDraft> = {}) => validatePostDraft(draft(overrides)).map((issue) => issue.code);

describe("contagens da legenda", () => {
  it("conta caracteres e hashtags, incluindo acentos", () => {
    expect(captionLength("Olá")).toBe(3);
    expect(countHashtags("Novo curso #formação #2026 #beleza_pt e um # solto")).toBe(3);
    expect(countHashtags("Sem etiquetas")).toBe(0);
  });
});

describe("validatePostDraft", () => {
  it("aceita uma publicação de texto para o Facebook", () => {
    expect(codes()).toEqual([]);
  });

  it("exige pelo menos um destino", () => {
    expect(codes({ targets: [] })).toContain("no_target");
  });

  it("recusa o Instagram quando a Página não tem conta ligada", () => {
    expect(codes({ targets: ["instagram"], media: [jpeg()], pageHasInstagram: false })).toContain("instagram_unavailable");
  });

  it("o Instagram exige media e só aceita imagens JPEG", () => {
    expect(codes({ targets: ["instagram"] })).toContain("instagram_needs_media");
    expect(codes({ targets: ["instagram"], media: [png()] })).toContain("instagram_jpeg_only");
    expect(codes({ targets: ["instagram"], media: [jpeg()] })).toEqual([]);
    expect(codes({ targets: ["facebook"], media: [png()] })).toEqual([]);
  });

  it("limita a legenda a 2200 caracteres", () => {
    expect(codes({ caption: "a".repeat(2200) })).toEqual([]);
    expect(codes({ caption: "a".repeat(2201) })).toContain("caption_too_long");
  });

  it("limita a 30 hashtags só quando o Instagram é destino", () => {
    const caption = Array.from({ length: 31 }, (_, index) => `#tag${index}`).join(" ");
    expect(codes({ caption })).toEqual([]);
    expect(codes({ caption, targets: ["facebook", "instagram"], media: [jpeg()] })).toContain("too_many_hashtags");
  });

  it("limita a media: 10 ficheiros, um vídeo, sem misturar no Facebook", () => {
    expect(codes({ media: Array.from({ length: 10 }, (_, index) => jpeg(String(index))) })).toEqual([]);
    expect(codes({ media: Array.from({ length: 11 }, (_, index) => jpeg(String(index))) })).toContain("too_many_media");
    expect(codes({ media: [video("1"), video("2")] })).toContain("multiple_videos");
    expect(codes({ media: [jpeg(), video()] })).toContain("facebook_mixed_media");
    expect(codes({ targets: ["instagram"], media: [jpeg(), video()] })).not.toContain("facebook_mixed_media");
  });

  it("o link só serve para o Facebook e sem media", () => {
    expect(codes({ linkUrl: "https://fastcrm.pt/curso" })).toEqual([]);
    expect(codes({ linkUrl: "fastcrm" })).toContain("link_invalid");
    expect(codes({ linkUrl: "https://fastcrm.pt", media: [jpeg()] })).toContain("link_with_media");
    expect(codes({ linkUrl: "https://fastcrm.pt", targets: ["instagram"], media: [jpeg()] })).toContain("link_needs_facebook");
  });

  it("recusa ficheiros de outra organização e publicações vazias", () => {
    expect(codes({ media: [{ path: "outra/user/x.jpg", type: "image", mime: "image/jpeg" }] })).toContain("media_wrong_workspace");
    expect(codes({ caption: "   " })).toContain("empty_post");
  });

  it("um rascunho pode estar incompleto, mas não inválido", () => {
    const incomplete = validatePostDraft(draft({ targets: ["instagram"], caption: "" }));
    expect(incomplete.map((issue) => issue.code)).toEqual(["instagram_needs_media", "empty_post"]);
    expect(blockingIssues(incomplete, "draft")).toEqual([]);
    expect(blockingIssues(incomplete, "now")).toHaveLength(2);
    const invalid = validatePostDraft(draft({ targets: ["instagram"], caption: "a".repeat(2201) }));
    expect(blockingIssues(invalid, "draft").map((issue) => issue.code)).toEqual(["caption_too_long"]);
  });

  it("as mensagens são em português", () => {
    expect(validatePostDraft(draft({ targets: [] }))[0]!.message).toBe("Escolha pelo menos um destino: Facebook ou Instagram.");
  });
});

describe("ficheiros", () => {
  it("valida formato e tamanho", () => {
    expect(validateMediaFile({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validateMediaFile({ type: "image/gif", size: 1000, name: "a.gif" })).toContain("formato não aceite");
    expect(validateMediaFile({ type: "video/mp4", size: 100 * 1024 * 1024 + 1 })).toContain("100 MB");
  });

  it("constrói o caminho workspaceId/userId/<uuid>.<ext>", () => {
    expect(buildMediaPath(WS, "user", "abc", "video/quicktime")).toBe(`${WS}/user/abc.mov`);
    expect(buildMediaPath(WS, "user", "abc", "image/gif")).toBeNull();
  });
});

describe("hora de Lisboa", () => {
  it("converte a hora de inverno (UTC+0) e de verão (UTC+1)", () => {
    expect(lisbonDateTimeToIso("2026-12-10", "18:30")).toBe("2026-12-10T18:30:00.000Z");
    expect(lisbonDateTimeToIso("2026-07-10", "18:30")).toBe("2026-07-10T17:30:00.000Z");
    expect(lisbonDateTimeToIso("2026-07-01", "00:15")).toBe("2026-06-30T23:15:00.000Z");
  });

  it("recusa datas e horas inválidas", () => {
    expect(lisbonDateTimeToIso("2026-02-30", "10:00")).toBeNull();
    expect(lisbonDateTimeToIso("2026-12-10", "25:00")).toBeNull();
    expect(lisbonDateTimeToIso("", "10:00")).toBeNull();
    expect(lisbonDateTimeToIso("2026-12-10", "")).toBeNull();
  });

  it("lê o dia e a hora de Lisboa de um instante", () => {
    expect(isoToLisbonYmd("2026-06-30T23:15:00.000Z")).toBe("2026-07-01");
    expect(isoToLisbonHm("2026-06-30T23:15:00.000Z")).toBe("00:15");
    expect(formatLisbonDateTime("2026-12-04T18:30:00.000Z")).toBe("04/12/2026 às 18:30");
    expect(formatLisbonDateTime(null)).toBe("");
    expect(isoToLisbonYmd("não é data")).toBeNull();
  });
});

describe("validateSchedule", () => {
  const now = new Date("2026-12-06T12:00:00.000Z");
  const at = (ms: number) => new Date(now.getTime() + ms).toISOString();

  it("exige data", () => {
    expect(validateSchedule(null, now)).toContain("Indique a data e a hora");
  });

  it("exige pelo menos 2 minutos de antecedência", () => {
    expect(validateSchedule(at(-60_000), now)).toContain("2 minutos");
    expect(validateSchedule(at(119_000), now)).toContain("2 minutos");
    expect(validateSchedule(at(120_000), now)).toBeNull();
  });

  it("aceita até 75 dias", () => {
    expect(validateSchedule(at(75 * 86_400_000), now)).toBeNull();
    expect(validateSchedule(at(75 * 86_400_000 + 60_000), now)).toContain("75 dias");
  });
});
