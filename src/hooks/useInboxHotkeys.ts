import { useEffect, useCallback } from "react";
import { canRunLetterHotkey, isTypingTarget, type HotkeyFocusState } from "@/lib/inbox/hotkeyGuard";

export interface InboxHotkeyActions {
  onCompose?: (() => void) | undefined;
  onNextConversation?: (() => void) | undefined;
  onPrevConversation?: (() => void) | undefined;
  onResolve?: (() => void) | undefined;
  onReply?: (() => void) | undefined;
  onFollowUp?: (() => void) | undefined;
  onArchive?: (() => void) | undefined;
  onToggleCRMPanel?: (() => void) | undefined;
  onToggleSidebar?: (() => void) | undefined;
  onShowShortcuts?: (() => void) | undefined;
}

function readFocusState(): HotkeyFocusState {
  const el = document.activeElement as HTMLElement | null;
  return {
    activeTag: el ? el.tagName.toLowerCase() : null,
    activeIsEditable: !!el?.isContentEditable,
    overlayOpen: !!document.querySelector(
      '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]',
    ),
  };
}

export function useInboxHotkeys(actions: InboxHotkeyActions) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Allow Cmd+Enter everywhere (send)
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") return;

      // Don't intercept with modifier keys
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Atalhos de uma letra só com o foco fora de qualquer controlo e sem diálogos abertos.
      const focus = readFocusState();
      if (isTypingTarget(focus)) return;
      if (!canRunLetterHotkey(focus)) return;

      switch (e.key.toLowerCase()) {
        case "c":
          e.preventDefault();
          actions.onCompose?.();
          break;
        case "j":
          e.preventDefault();
          actions.onNextConversation?.();
          break;
        case "k":
          e.preventDefault();
          actions.onPrevConversation?.();
          break;
        case "e":
          e.preventDefault();
          actions.onResolve?.();
          break;
        case "r":
          e.preventDefault();
          actions.onReply?.();
          break;
        case "f":
          e.preventDefault();
          actions.onFollowUp?.();
          break;
        case "#":
          e.preventDefault();
          actions.onArchive?.();
          break;
        case "p":
          e.preventDefault();
          actions.onToggleCRMPanel?.();
          break;
        case "[":
          e.preventDefault();
          actions.onToggleSidebar?.();
          break;
        case "?":
          e.preventDefault();
          actions.onShowShortcuts?.();
          break;
      }
    },
    [actions]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
}
