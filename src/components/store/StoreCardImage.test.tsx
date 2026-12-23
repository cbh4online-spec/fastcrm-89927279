import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StoreCardImage } from "./StoreCardImage";

const stored =
  "https://abc.supabase.co/storage/v1/object/public/product-images/a.png";

describe("StoreCardImage", () => {
  it("pede a versão reduzida e volta à original se falhar", () => {
    render(<StoreCardImage src={stored} alt="Câmara" />);
    const image = screen.getByAltText("Câmara");
    expect(image.getAttribute("src")).toBe(
      "https://abc.supabase.co/storage/v1/render/image/public/product-images/a.png?width=600&quality=75",
    );
    fireEvent.error(image);
    expect(image.getAttribute("src")).toBe(stored);
  });

  it("não mexe nas fotografias de outros servidores", () => {
    const external = "https://file.example.com/images/a.png";
    render(<StoreCardImage src={external} alt="Sirene" />);
    const image = screen.getByAltText("Sirene");
    expect(image.getAttribute("src")).toBe(external);
    fireEvent.error(image);
    expect(image.getAttribute("src")).toBe(external);
  });
});
