import { useCallback, useRef, useState } from "react";
import { ContactPauseConfirmDialog } from "@/components/leads/ContactPauseConfirmDialog";
import { isContactPaused, type LeadContactPauseFields } from "@/lib/leads/contactPauseDisplay";

/** `confirm()` resolve true logo se não houver pausa; senão abre a confirmação. */
export function useContactPauseConfirm(pause: LeadContactPauseFields | null | undefined) {
  const [open, setOpen] = useState(false);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const confirm = useCallback(() => {
    if (!isContactPaused(pause)) return Promise.resolve(true);
    setOpen(true);
    return new Promise<boolean>((res) => { resolver.current = res; });
  }, [pause]);
  const close = (v: boolean) => { setOpen(false); resolver.current?.(v); resolver.current = null; };
  const dialog = <ContactPauseConfirmDialog open={open} pause={pause} onCancel={() => close(false)} onConfirm={() => close(true)} />;
  return { confirm, dialog };
}
