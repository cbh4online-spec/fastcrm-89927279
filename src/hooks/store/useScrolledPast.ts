import { useEffect, useState, type RefObject } from "react";

/**
 * Verdadeiro só depois de o elemento ter saído do ecrã por cima (o visitante já passou por ele).
 * As barras fixas de compra usam isto para não aparecerem no topo da ficha, onde repetiam o
 * preço e o botão que ainda estão à vista. Lê a posição no scroll (e não só quando o elemento
 * cruza o ecrã), porque um salto rápido de scroll pode passar por ele sem o cruzar.
 */
export function useScrolledPast(ref: RefObject<HTMLElement | null>): boolean {
  const [past, setPast] = useState(false);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = ref.current;
      setPast(!!el && el.getBoundingClientRect().bottom < 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ref]);

  return past;
}
