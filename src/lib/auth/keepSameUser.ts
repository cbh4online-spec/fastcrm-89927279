import type { User } from "@supabase/supabase-js";

/**
 * O Supabase cria um objeto `user` novo em cada evento (arranque, renovação da sessão, voltar ao
 * separador). Mantém o anterior quando nada mudou, para não repetir tudo o que depende dele.
 */
export function keepSameUser(
  previous: User | null,
  next: User | null,
): User | null {
  return previous && next && JSON.stringify(previous) === JSON.stringify(next)
    ? previous
    : next;
}
