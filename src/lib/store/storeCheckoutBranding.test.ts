import { describe, expect, it, vi } from "vitest";
import {
  STRIPE_BRANDING_API_VERSION,
  createBrandedCheckoutSession,
  storeCheckoutBranding,
} from "./storeCheckoutBranding";

const favicon = "https://cdn.exemplo.pt/favicon.png";

describe("marca da loja na página de pagamento", () => {
  it("envia o nome, o logótipo e o ícone da loja", () => {
    expect(
      storeCheckoutBranding({
        store_name: " Loja A ",
        logo_url: "https://cdn.exemplo.pt/logo.SVG?v=2",
        product_page_config: { favicon_url: favicon },
      }),
    ).toEqual({
      display_name: "Loja A",
      logo: { type: "url", url: "https://cdn.exemplo.pt/logo.SVG?v=2" },
      icon: { type: "url", url: favicon },
    });
  });

  it("deixa de fora um logótipo WebP ou sem https e mantém o nome e o ícone", () => {
    for (const logo_url of [
      "https://cdn.exemplo.pt/logo.webp",
      "http://cdn.exemplo.pt/logo.png",
      null,
    ]) {
      expect(
        storeCheckoutBranding({
          store_name: "Loja A",
          logo_url,
          product_page_config: { favicon_url: favicon },
        }),
      ).toEqual({
        display_name: "Loja A",
        icon: { type: "url", url: favicon },
      });
    }
  });

  it("sem nome de loja, usa a identidade da conta Stripe", () => {
    expect(storeCheckoutBranding(null)).toBeNull();
    expect(
      storeCheckoutBranding({
        store_name: "",
        product_page_config: { favicon_url: favicon },
      }),
    ).toBeNull();
  });
});

describe("criação da sessão com a marca", () => {
  const branding = { display_name: "Loja A" };
  const config = { mode: "payment" };

  it("pede a versão da API que aceita a marca, só nesse pedido", async () => {
    const create = vi.fn().mockResolvedValue("sessão");
    await expect(
      createBrandedCheckoutSession(create, config, branding),
    ).resolves.toBe("sessão");
    expect(create.mock.calls).toEqual([
      [
        { mode: "payment", branding_settings: branding },
        { apiVersion: STRIPE_BRANDING_API_VERSION },
      ],
    ]);
  });

  it("se a Stripe recusar o pedido, repete-o sem a marca", async () => {
    const create = vi
      .fn()
      .mockRejectedValueOnce({
        type: "StripeInvalidRequestError",
        message: "imagem inválida",
      })
      .mockResolvedValue("sessão");
    const onRejected = vi.fn();
    await expect(
      createBrandedCheckoutSession(create, config, branding, onRejected),
    ).resolves.toBe("sessão");
    expect(create).toHaveBeenLastCalledWith(config);
    expect(onRejected).toHaveBeenCalledWith("imagem inválida");
  });

  it("não repete os outros erros", async () => {
    const error = { type: "StripeAuthenticationError" };
    const create = vi.fn().mockRejectedValue(error);
    await expect(
      createBrandedCheckoutSession(create, config, branding),
    ).rejects.toBe(error);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("não muda as subscrições nem as lojas sem nome", async () => {
    const create = vi.fn().mockResolvedValue("sessão");
    await createBrandedCheckoutSession(
      create,
      { mode: "subscription" },
      branding,
    );
    await createBrandedCheckoutSession(create, config, null);
    expect(create.mock.calls).toEqual([[{ mode: "subscription" }], [config]]);
  });
});
