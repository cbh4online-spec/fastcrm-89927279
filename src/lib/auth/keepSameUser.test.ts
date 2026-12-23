import type { User } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { keepSameUser } from "./keepSameUser";

const user = (name: string) =>
  ({ id: "1", user_metadata: { full_name: name } }) as unknown as User;

describe("keepSameUser", () => {
  it("mantém o objeto quando nada mudou e troca-o quando muda", () => {
    const a = user("Ana");
    expect(keepSameUser(a, user("Ana"))).toBe(a);
    const b = user("Bia");
    expect(keepSameUser(a, b)).toBe(b);
    expect(keepSameUser(a, null)).toBeNull();
    expect(keepSameUser(null, a)).toBe(a);
  });
});
