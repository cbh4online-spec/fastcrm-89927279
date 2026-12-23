// Reutiliza a base em memória dos testes do store-webhook e acrescenta RPCs simuladas por nome.
import { createClient as baseClient, db, reset } from "../../store-webhook/__tests__/mock_supabase.ts";
export { db, reset };
// deno-lint-ignore no-explicit-any
export const rpcs: Record<string, (args: any) => Promise<{ data: unknown; error: unknown }>> = {};
export function createClient(u: string, k: string) {
  const c = baseClient(u, k);
  const baseRpc = c.rpc;
  // deno-lint-ignore no-explicit-any
  return { ...c, rpc: (fn: string, a: any) => (rpcs[fn] ? rpcs[fn](a) : baseRpc(fn, a)) };
}
