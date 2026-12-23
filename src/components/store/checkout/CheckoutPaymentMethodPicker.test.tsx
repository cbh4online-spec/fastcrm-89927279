import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StoreKlarnaNote } from "@/components/store/StorePaymentMarks";
import { CheckoutPaymentMethodPicker } from "./CheckoutPaymentMethodPicker";

describe("Klarna no checkout e na ficha", () => {
  it("oferece a Klarna quando está disponível e explica quando não está", () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <CheckoutPaymentMethodPicker
        enabledMethods={{ stripe_card: true, klarna: true }}
        selected="stripe_card"
        onSelect={onSelect}
      />,
    );
    screen.getByRole("button", { name: /Klarna/ }).click();
    expect(onSelect).toHaveBeenCalledWith("klarna");

    rerender(
      <CheckoutPaymentMethodPicker
        enabledMethods={{ stripe_card: true, mbway: true, klarna: false }}
        selected="stripe_card"
        onSelect={onSelect}
        klarnaNote="A Klarna só está disponível para particulares"
      />,
    );
    expect(screen.queryByRole("button", { name: /Klarna/ })).toBeNull();
    expect(
      screen.getByText(/só está disponível para particulares/),
    ).toBeTruthy();
  });

  it("não destaca a Klarna numa loja que não a ligou nem acima do limite", () => {
    const { container, rerender } = render(
      <StoreKlarnaNote paymentMethods={{}} purchase={{ total: 100 }} />,
    );
    expect(container.textContent).toBe("");
    rerender(
      <StoreKlarnaNote
        paymentMethods={{ klarna: true }}
        purchase={{ total: 5000 }}
      />,
    );
    expect(container.textContent).toBe("");
    rerender(
      <StoreKlarnaNote
        paymentMethods={{ klarna: true }}
        purchase={{ total: 100 }}
      />,
    );
    expect(container.textContent).toContain("Pode pagar com a Klarna");
  });
});
