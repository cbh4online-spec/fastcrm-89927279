/**
 * Anexos de WhatsApp na Caixa de Entrada: lista de ficheiros escolhidos e envio um a um.
 * As regras (tipos, tamanhos, legenda) são as mesmas do servidor (`_shared/whatsappAttachments.ts`);
 * o servidor volta sempre a validar, por isso isto só serve para avisar cedo o utilizador.
 */
import {
  WA_ATTACHMENT_MAX_FILES,
  checkDeclaredAttachment,
  splitTextForAttachments,
  type WaAttachmentKind,
} from "../../../supabase/functions/_shared/whatsappAttachments";

export type PendingAttachmentStatus = "ready" | "uploading" | "sending" | "sent" | "failed";

export interface PendingAttachment {
  id: string;
  file: File;
  kind: WaAttachmentKind;
  status: PendingAttachmentStatus;
  /** 0–100 durante o carregamento. */
  progress: number;
  error?: string | undefined;
  /** Caminho no bucket privado, guardado depois de carregar (uma nova tentativa não volta a carregar). */
  storagePath?: string | undefined;
  /** Endereço local (blob:) para pré-visualizar imagens e vídeos; nunca sai do browser. */
  previewUrl?: string | null | undefined;
}

export interface RejectedFile {
  name: string;
  message: string;
}

const sameFile = (a: File, b: File) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

/** Junta ficheiros escolhidos à lista, recusando os incompatíveis, os repetidos e os que passam do máximo. */
export function addAttachments(
  current: PendingAttachment[],
  files: File[],
  makeId: () => string,
  makePreview: (file: File, kind: WaAttachmentKind) => string | null = () => null,
): { next: PendingAttachment[]; rejected: RejectedFile[] } {
  const next = [...current];
  const rejected: RejectedFile[] = [];
  for (const file of files) {
    if (next.some((p) => p.status !== "sent" && sameFile(p.file, file))) continue;
    const active = next.filter((p) => p.status !== "sent").length;
    if (active >= WA_ATTACHMENT_MAX_FILES) {
      rejected.push({ name: file.name, message: `Pode enviar até ${WA_ATTACHMENT_MAX_FILES} ficheiros de cada vez.` });
      continue;
    }
    const check = checkDeclaredAttachment({ fileName: file.name, mimeType: file.type, size: file.size });
    if (check.ok === false) {
      rejected.push({ name: file.name, message: check.message });
      continue;
    }
    next.push({
      id: makeId(),
      file,
      kind: check.rule.kind,
      status: "ready",
      progress: 0,
      previewUrl: makePreview(file, check.rule.kind),
    });
  }
  return { next, rejected };
}

export interface AttachmentSendDeps {
  /** Pede ao servidor um endereço de carregamento assinado. Lança Error com o motivo. */
  requestUpload: (file: File) => Promise<{ path: string; signedUrl: string; mimeType: string }>;
  /** Carrega o ficheiro para o endereço assinado, com progresso. */
  upload: (signedUrl: string, file: File, mimeType: string, onProgress: (pct: number) => void) => Promise<void>;
  /** Envia um anexo já carregado pelo WhatsApp. Lança Error com o motivo. */
  sendAttachment: (input: { storagePath: string; fileName: string; kind: WaAttachmentKind; caption: string | null }) => Promise<void>;
  /** Envia texto pelo caminho normal da conversa. Devolve false se não saiu. */
  sendText: (text: string) => Promise<boolean>;
}

export interface AttachmentSendResult {
  sent: number;
  failed: number;
  /** O texto escrito chegou ao cliente (como mensagem própria ou como legenda). */
  textDelivered: boolean;
}

/**
 * Envia os anexos por ordem, um de cada vez, e informa o estado de cada um.
 * Texto curto segue como legenda do primeiro anexo que for entregue; texto longo vai antes, numa
 * mensagem própria, e se essa falhar nenhum anexo é enviado. Uma falha num anexo não impede os outros.
 */
export async function sendPendingAttachments(
  items: PendingAttachment[],
  text: string,
  deps: AttachmentSendDeps,
  onUpdate: (id: string, patch: Partial<PendingAttachment>) => void,
): Promise<AttachmentSendResult> {
  const { leadingText, caption } = splitTextForAttachments(text);
  let textDelivered = !leadingText && !caption;

  if (leadingText) {
    const ok = await deps.sendText(leadingText).catch(() => false);
    if (!ok) return { sent: 0, failed: 0, textDelivered: false };
    textDelivered = true;
  }

  let captionPending = caption;
  let sent = 0;
  let failed = 0;
  for (const item of items) {
    if (item.status === "sent") continue;
    let storagePath = item.storagePath;
    try {
      if (!storagePath) {
        onUpdate(item.id, { status: "uploading", progress: 0, error: undefined });
        const target = await deps.requestUpload(item.file);
        await deps.upload(target.signedUrl, item.file, target.mimeType, (pct) =>
          onUpdate(item.id, { progress: Math.max(0, Math.min(100, Math.round(pct))) }),
        );
        storagePath = target.path;
        onUpdate(item.id, { storagePath, progress: 100 });
      }
      onUpdate(item.id, { status: "sending", error: undefined });
      await deps.sendAttachment({ storagePath, fileName: item.file.name, kind: item.kind, caption: captionPending });
      if (captionPending) {
        captionPending = null;
        textDelivered = true;
      }
      onUpdate(item.id, { status: "sent" });
      sent++;
    } catch (err) {
      failed++;
      onUpdate(item.id, {
        status: "failed",
        error: err instanceof Error && err.message ? err.message : "Falha ao enviar o anexo",
      });
    }
  }
  return { sent, failed, textDelivered };
}

/** Carregamento direto para o endereço assinado do Storage, com progresso (o SDK não o expõe). */
export function putFileWithProgress(
  signedUrl: string,
  file: File,
  mimeType: string,
  apiKey: string,
  onProgress: (pct: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl);
    xhr.setRequestHeader("content-type", mimeType);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("cache-control", "max-age=3600");
    if (apiKey) xhr.setRequestHeader("apikey", apiKey);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress((e.loaded / e.total) * 100);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(xhr.status === 413 ? "O ficheiro é demasiado grande." : "O carregamento do ficheiro falhou."));
    xhr.onerror = () => reject(new Error("Sem ligação ao carregar o ficheiro."));
    xhr.onabort = () => reject(new Error("Carregamento cancelado."));
    xhr.send(file);
  });
}
