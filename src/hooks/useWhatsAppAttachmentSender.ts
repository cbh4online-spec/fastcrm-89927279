import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { readFunctionError } from "@/lib/whatsapp/sendFallback";
import {
  putFileWithProgress,
  sendPendingAttachments,
  type AttachmentSendDeps,
  type PendingAttachment,
} from "@/lib/whatsapp/attachmentSend";

const PUBLISHABLE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ?? "";

/**
 * Envio de anexos de uma conversa de WhatsApp: carrega cada ficheiro para o bucket privado
 * (endereço assinado dado por `whatsapp-attachment-upload`) e envia-o por `whatsapp-pro-send`.
 * O texto longo segue por `sendText` (o envio normal da conversa).
 */
export function useWhatsAppAttachmentSender(conversationId: string, sendText: (text: string) => Promise<boolean>) {
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();

  return useCallback(
    async (
      items: PendingAttachment[],
      text: string,
      onUpdate: (id: string, patch: Partial<PendingAttachment>) => void,
    ) => {
      const workspaceId = currentWorkspace?.id;
      if (!workspaceId) throw new Error("Workspace não selecionado");

      const deps: AttachmentSendDeps = {
        requestUpload: async (file) => {
          const { data, error } = await supabase.functions.invoke("whatsapp-attachment-upload", {
            body: { workspaceId, conversationId, fileName: file.name, mimeType: file.type, size: file.size },
          });
          if (error) throw new Error((await readFunctionError(error, "Não foi possível preparar o carregamento")).message);
          if (data?.error) throw new Error(String(data.error));
          if (!data?.path || !data?.signedUrl) throw new Error("Não foi possível preparar o carregamento");
          return { path: String(data.path), signedUrl: String(data.signedUrl), mimeType: String(data.mimeType || file.type) };
        },
        upload: (signedUrl, file, mimeType, onProgress) =>
          putFileWithProgress(signedUrl, file, mimeType, PUBLISHABLE_KEY, onProgress),
        sendAttachment: async ({ storagePath, fileName, kind, caption }) => {
          const { data, error } = await supabase.functions.invoke("whatsapp-pro-send", {
            body: {
              workspaceId,
              conversationId,
              messageType: kind,
              text: caption ?? undefined,
              attachment: { storagePath, fileName },
              metadata: { source: "inbox_attachment" },
            },
          });
          if (error) throw new Error((await readFunctionError(error, "Falha ao enviar o anexo")).message);
          if (data?.error) throw new Error(String(data.error));
        },
        sendText,
      };

      try {
        return await sendPendingAttachments(items, text, deps, onUpdate);
      } finally {
        queryClient.invalidateQueries({ queryKey: ["messages"] });
        queryClient.invalidateQueries({ queryKey: ["conversations", workspaceId] });
      }
    },
    [currentWorkspace?.id, conversationId, queryClient, sendText],
  );
}
