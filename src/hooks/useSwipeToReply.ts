import { useRef, useState, type TouchEvent } from "react";
import { isReplySwipe } from "@/lib/inbox/messageReply";

const MAX_OFFSET = 72;

/** Deslizar a mensagem para a direita (ecrãs táteis) para lhe responder. */
export function useSwipeToReply(onReply?: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [offset, setOffset] = useState(0);
  if (!onReply) return { offset: 0, handlers: {} };
  const delta = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    return start.current && t ? { dx: t.clientX - start.current.x, dy: t.clientY - start.current.y } : null;
  };
  return {
    offset,
    handlers: {
      onTouchStart: (e: TouchEvent) => {
        const t = e.touches[0];
        start.current = t ? { x: t.clientX, y: t.clientY } : null;
      },
      onTouchMove: (e: TouchEvent) => {
        const d = delta(e);
        if (!d) return;
        setOffset(d.dx > 0 && Math.abs(d.dy) < d.dx / 2 ? Math.min(MAX_OFFSET, d.dx) : 0);
      },
      onTouchEnd: (e: TouchEvent) => {
        const d = delta(e);
        start.current = null;
        setOffset(0);
        if (d && isReplySwipe(d.dx, d.dy)) onReply();
      },
      onTouchCancel: () => {
        start.current = null;
        setOffset(0);
      },
    },
  };
}
