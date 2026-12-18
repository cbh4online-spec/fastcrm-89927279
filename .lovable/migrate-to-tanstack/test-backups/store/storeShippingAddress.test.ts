import { describe, expect, it } from "vitest";
import { formatPostalCode, shippingAddressFromInput, shippingAddressProblems } from "@/lib/store/storeShippingAddress";

describe("morada de entrega do checkout", () => {
  it("aceita morada completa e normaliza o código postal PT", () => {
    const a = shippingAddressFromInput(
      { line1: "  Rua Gil Vicente   36 ", line2: "1.º", city: "São Domingos de Rana" },
      "Ana Silva",
      "2785064",
      "PT",
    );
    expect(a).toEqual({
      name: "Ana Silva",
      line1: "Rua Gil Vicente 36",
      line2: "1.º",
      city: "São Domingos de Rana",
      postal_code: "2785-064",
      country: "PT",
    });
  });

  it("complemento vazio fica null", () => {
    expect(shippingAddressFromInput({ line1: "Rua A 1", city: "Lisboa" }, "X", "1000-001", "PT")?.line2).toBeNull();
  });

  it("morada incompleta devolve null (o Stripe volta a pedi-la)", () => {
    expect(shippingAddressFromInput({ line1: "", city: "Lisboa" }, "X", "1000-001", "PT")).toBeNull();
    expect(shippingAddressFromInput({ line1: "Rua A 1", city: "Lisboa" }, "X", "1000", "PT")).toBeNull();
    expect(shippingAddressFromInput(null, "X", "1000-001", "PT")).toBeNull();
  });

  it("lista os campos em falta", () => {
    expect(shippingAddressProblems({ line1: "R", city: "" }, "12", "PT")).toEqual(["line1", "city", "postal_code"]);
    expect(shippingAddressProblems({ line1: "Calle Mayor 1", city: "Madrid" }, "28013", "ES")).toEqual([]);
  });

  it("formata só o PT", () => {
    expect(formatPostalCode("9000018", "PT")).toBe("9000-018");
    expect(formatPostalCode("sw1a 1aa", "GB")).toBe("SW1A 1AA");
  });
});
