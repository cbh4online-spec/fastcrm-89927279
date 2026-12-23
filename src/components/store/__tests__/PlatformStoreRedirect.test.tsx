import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "@/lib/router-compat-testing";

const db = vi.hoisted(() => ({ domain: null as string | null, fail: false }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      const q = {
        select: () => q,
        eq: () => q,
        maybeSingle: async () =>
          db.fail
            ? { data: null, error: new Error("falhou") }
            : {
                data: {
                  workspace_id: "ws",
                  store_slug: "ajax",
                  custom_domain: db.domain,
                },
                error: null,
              },
      };
      return q;
    },
  },
}));

import { browserNavigation } from "@/lib/store/customDomainRedirect";
import { PlatformStoreRedirect } from "../PlatformStoreRedirect";

const open = (path: string) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={[path]}>
        <PlatformStoreRedirect>
          <p>loja</p>
        </PlatformStoreRedirect>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe("PlatformStoreRedirect", () => {
  let replace: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    db.domain = "vigiatotal.com";
    db.fail = false;
    vi.spyOn(browserNavigation, "hostname").mockReturnValue(
      "fastcrm.metodopare.ai",
    );
    vi.spyOn(browserNavigation, "embedded").mockReturnValue(false);
    replace = vi
      .spyOn(browserNavigation, "replace")
      .mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("passa a categoria para o domínio da loja sem mostrar a página antiga", async () => {
    open("/store/ajax/categoria/sirenes?marca=Ajax#fim");
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        "https://vigiatotal.com/store/ajax/categoria/sirenes?marca=Ajax#fim",
      ),
    );
    expect(screen.queryByText("loja")).toBeNull();
  });

  it("abre normalmente uma loja sem domínio próprio", async () => {
    db.domain = null;
    open("/store/ajax");
    expect(await screen.findByText("loja")).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("se a procura falhar, a loja abre onde está", async () => {
    db.fail = true;
    open("/store/ajax");
    expect(await screen.findByText("loja")).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("não mexe na pré-visualização dentro do backoffice nem nas outras páginas", async () => {
    vi.spyOn(browserNavigation, "embedded").mockReturnValue(true);
    open("/store/ajax");
    expect(await screen.findByText("loja")).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });
});
