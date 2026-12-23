import { lazy, type ComponentType } from "react";

/**
 * Como `lazy()`, mas começa logo a descarregar a página quando o ficheiro da rota é carregado, sem
 * esperar que a aplicação chegue a desenhá-la. Serve as páginas grandes atrás do login: a sessão e
 * o workspace são lidos enquanto o código chega.
 */
export function preloadedLazy<T extends ComponentType<object>>(
  load: () => Promise<{ default: T }>,
) {
  let early: Promise<{ default: T }> | undefined = load();
  // Se a antecipação falhar, `lazy` volta a pedir e o erro segue o caminho normal.
  early.catch(() => {
    early = undefined;
  });
  return lazy(() => early ?? load());
}
