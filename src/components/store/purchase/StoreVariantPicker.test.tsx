import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { StoreVariantPicker } from "./StoreVariantPicker";
import { parseStoreOptions } from "@/lib/store/productOptions";
import {
  variantAxes,
  withVariantOptions,
  type StoreVariantRow,
} from "@/lib/store/productVariants";

const row = (
  id: string,
  cor: string,
  tamanho: string,
  over: Partial<StoreVariantRow> = {},
): StoreVariantRow => ({
  id,
  product_id: "p",
  name: `${cor} / ${tamanho}`,
  sku: null,
  price_override: null,
  stock_quantity: 0,
  stock_reserved: 0,
  track_stock: false,
  attributes: { Cor: cor, Tamanho: tamanho },
  ...over,
});
const variants = [
  row("a140", "Azul", "140"),
  row("a160", "Azul", "160", { price_override: 350 }),
  row("c140", "Cinza", "140"),
  row("c160", "Cinza", "160", { track_stock: true }),
  row("b140", "Bege", "140", { track_stock: true }),
];

function setup() {
  const onChange = vi.fn();
  const group = parseStoreOptions(
    withVariantOptions({ base_price: 300, metadata: {} }, variants).metadata,
  )[0]!;
  function Host() {
    const [value, setValue] = useState<string | undefined>();
    return (
      <StoreVariantPicker
        axes={variantAxes(variants)!}
        variants={variants}
        group={group}
        value={value}
        onChange={(id) => {
          onChange(id);
          setValue(id);
        }}
      />
    );
  }
  render(<Host />);
  return onChange;
}
const click = (name: RegExp) =>
  fireEvent.click(screen.getByRole("radio", { name }));

describe("escolha de variantes na loja", () => {
  it("só confirma a variante quando todas as escolhas estão feitas", () => {
    const onChange = setup();
    click(/^Azul/);
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    expect(screen.getByRole("radio", { name: /^160/ })).toHaveTextContent(
      "+50,00 €",
    );
    click(/^160/);
    expect(onChange).toHaveBeenLastCalledWith("a160");
    // O acréscimo é do tamanho: não se repete na cor
    expect(screen.getByRole("radio", { name: /^Azul/ })).not.toHaveTextContent(
      "€",
    );
  });

  it("bloqueia valores esgotados e, sem a combinação, volta a pedir a outra escolha", () => {
    const onChange = setup();
    expect(screen.getByRole("radio", { name: /^Bege/ })).toBeDisabled();
    click(/^Azul/);
    click(/^160/);
    click(/^Cinza/);
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    expect(screen.getByRole("radio", { name: /^160/ })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: /^Cinza/ })).toBeChecked();
  });
});
