import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WhatsAppAttachmentTray } from "@/components/inbox/WhatsAppAttachmentTray";
import type { PendingAttachment } from "@/lib/whatsapp/attachmentSend";

const item = (name: string, kind: PendingAttachment["kind"], extra: Partial<PendingAttachment> = {}): PendingAttachment => ({
  id: name, file: new File(["x"], name), kind, status: "ready", progress: 0, ...extra,
});

describe("WhatsAppAttachmentTray", () => {
  it("mostra pré-visualização da imagem, ícone do PDF, progresso e motivo da falha", () => {
    const { container } = render(
      <WhatsAppAttachmentTray
        onRemove={() => {}}
        items={[
          item("foto.jpg", "image", { previewUrl: "blob:foto", status: "uploading", progress: 40 }),
          item("proposta.pdf", "document", { status: "failed", error: "O ficheiro é demasiado grande." }),
          item("demo.mp4", "video", { previewUrl: "blob:demo", status: "sending" }),
        ]}
      />,
    );
    expect(container.querySelector('img[src="blob:foto"]')).not.toBeNull();
    expect(container.querySelector('video[src="blob:demo"]')).not.toBeNull();
    expect(screen.getByText("40%")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("demasiado grande");
    expect(screen.getByText(/A enviar/)).toBeTruthy();
  });

  it("permite remover, exceto durante o carregamento ou envio", () => {
    const onRemove = vi.fn();
    render(
      <WhatsAppAttachmentTray
        onRemove={onRemove}
        items={[item("a.pdf", "document"), item("b.jpg", "image", { status: "uploading" })]}
      />,
    );
    fireEvent.click(screen.getByLabelText("Remover a.pdf"));
    expect(onRemove).toHaveBeenCalledWith("a.pdf");
    expect((screen.getByLabelText("Remover b.jpg") as HTMLButtonElement).disabled).toBe(true);
  });

  it("não mostra nada sem anexos", () => {
    const { container } = render(<WhatsAppAttachmentTray items={[]} onRemove={() => {}} />);
    expect(container.innerHTML).toBe("");
  });
});
