import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { SlidesEditor } from "../SlidesEditor";
import type { HeroSlide } from "@/lib/store/templates/storeTemplates";

let latest: HeroSlide[] = [];
function Harness({ upload }: { upload: (f: File) => Promise<string> }) {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  latest = slides;
  return (
    <SlidesEditor
      slides={slides}
      onChange={setSlides}
      categories={[{ id: "c1", path: "Câmaras", isRoot: true }]}
      heroVisible
      onUploadImage={upload}
    />
  );
}

describe("SlidesEditor", () => {
  it("adiciona, preenche e reordena slides", () => {
    render(<Harness upload={vi.fn()} />);
    const add = screen.getByRole("button", { name: "Adicionar slide" });
    fireEvent.click(add);
    fireEvent.click(add);
    fireEvent.change(screen.getAllByLabelText("Título")[1]!, {
      target: { value: "Natal" },
    });
    fireEvent.change(screen.getAllByLabelText("Ao clicar, abre")[1]!, {
      target: { value: "category" },
    });
    fireEvent.change(screen.getByLabelText("Categoria"), {
      target: { value: "c1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Subir slide 2" }));
    expect(latest.map((s) => [s.title, s.linkType, s.linkValue])).toEqual([
      ["Natal", "category", "c1"],
      ["", "none", ""],
    ]);
  });

  it("o texto escrito durante o carregamento da imagem não se perde", async () => {
    let done: (url: string) => void = () => {};
    render(<Harness upload={() => new Promise((r) => (done = r))} />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar slide" }));
    const file = new File(["x"], "a.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Imagem do slide 1"), {
      target: { files: [file] },
    });
    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Natal" },
    });
    expect(
      screen.getByRole("button", { name: "Remover slide 1" }),
    ).toHaveProperty("disabled", true);
    await act(async () => done("https://x.pt/a.png"));
    expect(latest[0]).toMatchObject({
      title: "Natal",
      imageUrl: "https://x.pt/a.png",
    });
  });
});
