import { describe, expect, it } from "vitest";
import { customDomainUrl, storeParamToRedirect } from "./customDomainRedirect";

const at = (
  pathname: string,
  search = "",
  hostname = "fastcrm.metodopare.ai",
  hash = "",
) => ({ hostname, pathname, search, hash });
const loja = { storeSlug: "ajax", customDomain: "vigiatotal.com" };

describe("storeParamToRedirect", () => {
  it("identifica a loja nas páginas da loja do domínio da plataforma", () => {
    expect(storeParamToRedirect(at("/store/ajax"))).toBe("ajax");
    expect(storeParamToRedirect(at("/store/ajax/categoria/sirenes"))).toBe(
      "ajax",
    );
  });
  it("não mexe noutros domínios, no backoffice, no pagamento nem na pré-visualização de templates", () => {
    expect(
      storeParamToRedirect(at("/store/ajax", "", "vigiatotal.com")),
    ).toBeNull();
    expect(
      storeParamToRedirect(at("/store/ajax", "", "id-preview--x.lovable.app")),
    ).toBeNull();
    expect(storeParamToRedirect(at("/store/ajax", "", "localhost"))).toBeNull();
    expect(storeParamToRedirect(at("/dashboard/store-templates"))).toBeNull();
    for (const page of ["checkout", "success", "cancel"])
      expect(storeParamToRedirect(at(`/store/ajax/${page}`))).toBeNull();
    expect(
      storeParamToRedirect(at("/store/ajax", "?template_preview=draft")),
    ).toBeNull();
  });
});

describe("customDomainUrl", () => {
  it("mantém a página, os filtros e a âncora", () => {
    expect(
      customDomainUrl(
        at("/store/ajax/categoria/sirenes", "?marca=Ajax", undefined, "#p"),
        loja,
      ),
    ).toBe("https://vigiatotal.com/store/ajax/categoria/sirenes?marca=Ajax#p");
  });
  it("troca o id ou o slug do workspace pelo slug da loja", () => {
    expect(customDomainUrl(at("/store/outro-slug/product/x"), loja)).toBe(
      "https://vigiatotal.com/store/ajax/product/x",
    );
  });
  it("não reencaminha sem domínio próprio válido", () => {
    for (const customDomain of [
      null,
      "",
      "fastcrm.metodopare.ai",
      "https://fastcrm.metodopare.ai/",
      "sem-ponto",
      "a b.com",
    ])
      expect(
        customDomainUrl(at("/store/ajax"), { storeSlug: "ajax", customDomain }),
      ).toBeNull();
    expect(
      customDomainUrl(at("/store/ajax"), {
        storeSlug: null,
        customDomain: "vigiatotal.com",
      }),
    ).toBeNull();
  });
});
