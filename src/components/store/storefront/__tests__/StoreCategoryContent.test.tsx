import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "@/lib/router-compat-testing";
import { describe, expect, it } from "vitest";
import { parseCategoryContent } from "@/lib/store/storeCategoryContent";
import { StoreCategoryContent } from "../StoreCategoryContent";

describe("StoreCategoryContent", () => {
  it("mostra o texto com ligações e as perguntas", async () => {
    render(
      <MemoryRouter>
        <StoreCategoryContent
          categoryName="Alarmes"
          content={parseCategoryContent(
            "## Como escolher\nVeja os [kits](/store/x/categoria/kits).",
            [{ question: "Funciona sem internet?", answer: "Com cartão SIM." }],
          )!}
        />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Como escolher" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "kits" }).getAttribute("href"),
    ).toBe("/store/x/categoria/kits");
    expect(screen.getByText("Funciona sem internet?")).toBeTruthy();
    expect(screen.getByText("Com cartão SIM.")).toBeTruthy();
  });
});
