import { describe, expect, it } from "vitest";
import Papa from "papaparse";
import {
  importedImageRows, parseProductImages, suggestImageField, feedImageUrls,
} from "../../../supabase/functions/_shared/productImportImages";

const sku = "10XAJ-BRANDPLATES-B";
const base = "https://d1x12lhh8s9nlj.cloudfront.net/images/productos/products/" + sku + "/";
const cover = base + sku + ".png";
const photos = [1, 2, 3].map(n => base + "detalle" + n + ".png");
const details = photos.flatMap(url => [url, url.replace(".png", "_thumb.png")]);
const json = JSON.stringify({ details });
const links = [cover, ...photos];
const markdown = (url: string) => "[" + url + "](" + url + ")";

describe("Importação de imagens do catálogo", () => {
  it("dá prioridade à capa independentemente da ordem das colunas", () => {
    expect(parseProductImages([json, cover])).toEqual(links);
    expect(parseProductImages([cover], [json])).toEqual(links);
    expect(parseProductImages([cover, { details }])).toEqual(links);
  });

  it("aceita os links copiados com Markdown e espaços HTML", () => {
    const pasted = JSON.stringify({ details: details.map(markdown) });
    const main = "&#x20;" + markdown(cover);
    expect(parseProductImages([pasted, main])).toEqual(links);
    expect(parseProductImages([pasted + "\n" + main])).toEqual(links);
  });

  it.each([",", ";", "\t"])("preserva o JSON no CSV delimitado por %s e não desloca o SKU", delimiter => {
    const csv = Papa.unparse([["Fotos", "SKU", "Imagen"], [json, sku, cover]], { delimiter });
    const [headers, cells] = Papa.parse<string[]>(csv, { delimiter }).data;
    expect(cells![1]).toBe(sku);
    expect(headers!.map((h, i) => suggestImageField(h, [cells![i]!]))).toEqual(["image_details", undefined, "image_url"]);
    expect(parseProductImages([cells![0], cells![2]])).toEqual(links);
  });

  it("reconhece colunas do fornecedor por nome ou conteúdo", () => {
    expect(suggestImageField("URL da imagem", [cover])).toBe("image_url");
    expect(suggestImageField("URL_IMAGEN", [])).toBe("image_url");
    expect(suggestImageField("Imágenes", [cover])).toBe("image_url");
    expect(suggestImageField("Imágenes", [json])).toBe("image_details");
    expect(suggestImageField("image_details", [])).toBe("image_details");
    expect(suggestImageField("Multimédia", ["", json])).toBe("image_details");
    expect(suggestImageField("Manual", [base + "manual.pdf"])).toBeUndefined();
    expect(suggestImageField("Link", ["https://example.org/product/1"])).toBeUndefined();
  });

  it("mantém listas antigas e parâmetros, remove repetições e miniaturas", () => {
    const signed = photos[0] + "?resize=800,600&x=a;b";
    expect(parseProductImages([cover + ";" + signed + ", " + cover, photos[2]])).toEqual([cover, signed, photos[2]]);
    expect(parseProductImages([], [JSON.stringify(details), details, json])).toEqual(photos);
    expect(parseProductImages([base + "foto_THUMB.JPG?v=2", cover])).toEqual([cover]);
  });

  it("ignora valores inválidos sem perder as imagens válidas", () => {
    expect(parseProductImages([undefined, null, "", "javascript:alert(1)", "data:image/png;base64,abc",
      "https://user:password@example.org/p.png", '{"details":["broken"', { other: [photos[0]] },
      { details: [false, null, cover, cover, "not a url"] }])).toEqual([cover]);
    expect(parseProductImages([], [json])).toEqual(photos);
    expect(parseProductImages(["{}", "[]", "ftp://example.org/file", "https://"])).toEqual([]);
  });

  it("recupera o par de imagens nas configurações antigas com uma única coluna", () => {
    const row = { Fotos: json, Imagen: cover, Ficha: "https://example.org/ficha.pdf" };
    expect(feedImageUrls(row, { image_url: "Imagen" })).toEqual(links);
    expect(feedImageUrls(row, { image_url: "Fotos" })).toEqual(links);
    expect(feedImageUrls(row, { image_url: "Imagen", image_details: "Fotos" })).toEqual(links);
  });

  it("respeita campos desligados e ignora imagens de outro produto em feeds antigos", () => {
    const row = { Fotos: json, Imagen: cover };
    expect(feedImageUrls(row, {})).toEqual([]);
    expect(feedImageUrls(row, { image_url: "Imagen", image_details: "" })).toEqual([cover]);
    expect(feedImageUrls(row, { image_details: "Fotos" })).toEqual(photos);
    const other = { ...row, Fotos: JSON.stringify({ details: ["https://example.org/other/p.png"] }) };
    expect(feedImageUrls(other, { image_url: "Imagen" })).toEqual([cover]);
  });

  it("grava uma só capa e três detalhes. A segunda execução não cria linhas", () => {
    const product = { id: "p1" };
    const rows = importedImageRows("w1", product, links);
    expect(rows).toEqual(links.map((url, position) => ({
      workspace_id: "w1", product_id: "p1", url, position, is_cover: position === 0,
    })));
    expect(importedImageRows("w1", { ...product, product_images: rows }, links)).toEqual([]);
  });

  it("respeita uma galeria existente com posições não consecutivas", () => {
    const product = { id: "p2", product_images: [{ url: cover, position: 0 }, { url: photos[0], position: 8 }] };
    const rows = importedImageRows("w2", product as never, links);
    expect(rows.map(r => [r.url, r.position, r.is_cover])).toEqual([[photos[1], 9, false], [photos[2], 10, false]]);
    expect(importedImageRows("w2", product as never, [])).toEqual([]);
  });

  it("preserva uma capa escolhida na lista antiga ao iniciar a galeria", () => {
    const product = { id: "p3", images: [cover, photos[2]], primary_image_index: 1 };
    const rows = importedImageRows("w3", product as never, links);
    expect(rows.map(r => r.url)).toEqual([photos[2], cover, photos[0], photos[1]]);
    expect(rows.map(r => r.is_cover)).toEqual([true, false, false, false]);
    expect(product.images).toEqual([cover, photos[2]]);
  });
});
