import type { AnchorHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

vi.mock("@/lib/router-compat", () => ({
  Link: ({
    to,
    children,
    ...rest
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
  useSearchParams: () => [new URLSearchParams("utm=x")],
}));

import { HomeSlides, SLIDE_INTERVAL_MS } from "../HomeSlides";
import {
  emptySlide,
  type HeroSlide,
} from "@/lib/store/templates/storeTemplates";

const slide = (p: Partial<HeroSlide>): HeroSlide => ({ ...emptySlide(), ...p });
const three = [
  slide({ title: "Um" }),
  slide({ title: "Dois" }),
  slide({ title: "Três" }),
];
const active = () =>
  screen
    .getAllByRole("group", { hidden: true })
    .filter((g) => !g.hasAttribute("inert"))
    .map((g) => g.textContent);
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe("HomeSlides", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("passa sozinho e volta ao início", () => {
    render(<HomeSlides slides={three} storeName="Loja" />);
    expect(active()).toEqual(["Um"]);
    pass(SLIDE_INTERVAL_MS);
    expect(active()).toEqual(["Dois"]);
    pass(SLIDE_INTERVAL_MS);
    pass(SLIDE_INTERVAL_MS);
    expect(active()).toEqual(["Um"]);
  });

  it("botão de pausa, setas e pontos", () => {
    render(<HomeSlides slides={three} storeName="Loja" />);
    fireEvent.click(
      screen.getByRole("button", { name: "Parar a passagem automática" }),
    );
    pass(SLIDE_INTERVAL_MS * 2);
    expect(active()).toEqual(["Um"]);
    fireEvent.click(screen.getByRole("button", { name: "Slide anterior" }));
    expect(active()).toEqual(["Três"]);
    fireEvent.click(screen.getByRole("button", { name: "Ver slide 2" }));
    expect(active()).toEqual(["Dois"]);
  });

  it("não passa sozinho para quem pediu menos movimento", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<HomeSlides slides={three} storeName="Loja" />);
    pass(SLIDE_INTERVAL_MS * 2);
    expect(active()).toEqual(["Um"]);
  });

  it("deslizar com o dedo muda de slide; deslizar na vertical não", () => {
    const { container } = render(
      <HomeSlides slides={three} storeName="Loja" />,
    );
    const area = container.querySelector("section > div")!;
    const swipe = (dx: number, dy: number) => {
      fireEvent.touchStart(area, { touches: [{ clientX: 200, clientY: 200 }] });
      fireEvent.touchEnd(area, {
        changedTouches: [{ clientX: 200 + dx, clientY: 200 + dy }],
      });
    };
    swipe(-80, 10);
    expect(active()).toEqual(["Dois"]);
    swipe(-60, 120);
    expect(active()).toEqual(["Dois"]);
  });

  it("um só slide: sem controlos; só imagem = slide inteiro clicável e com nome", () => {
    render(
      <HomeSlides
        storeName="Vigia Total"
        slides={[
          slide({
            imageUrl: "https://x.pt/a.jpg",
            linkType: "category",
            linkValue: "abc",
          }),
        ]}
      />,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("link").getAttribute("href")).toBe(
      "?utm=x&category=abc",
    );
    expect(screen.getByRole("img", { name: "Vigia Total" })).toBeTruthy();
  });
});
