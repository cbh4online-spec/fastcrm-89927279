import { describe, expect, it } from "vitest";
import {
  applyImportPrecedence,
  findPackageContentsHeader,
  parsePackageContents,
} from "./supplierAttributes";

describe("parsePackageContents", () => {
  it("coluna content da Visiotech (10XAJ-BRANDPLATES-B): cada <li> é um item, sem HTML", () => {
    const content =
      '<ul class="article_list"><li>Pack de 10 cobertas personalizáveis para sirene exterior</li><li>Manual de instruções</li><li>Material de montagem</li></ul>';
    expect(parsePackageContents(content)).toEqual([
      "Pack de 10 cobertas personalizáveis para sirene exterior",
      "Manual de instruções",
      "Material de montagem",
    ]);
  });

  it("limpa etiquetas internas, entidades e espaços; ignora vazios e repetidos", () => {
    const html =
      "<ul><li> <b>1 x</b>&nbsp;Câmara &amp; suporte </li><li></li><li>-</li><li>Guia r&aacute;pido</li><li>1 x Câmara &amp; suporte</li><li>Cabo 2&#160;m</li></ul>";
    expect(parsePackageContents(html)).toEqual([
      "1 x Câmara & suporte",
      "Guia r&aacute;pido",
      "Cabo 2 m",
    ]);
  });

  it("sem lista: uma linha (ou <br>) por item, como na edição manual", () => {
    expect(
      parsePackageContents("1 × Câmara\n\n- Suporte\r\n• Guia rápido"),
    ).toEqual(["1 × Câmara", "Suporte", "Guia rápido"]);
    expect(parsePackageContents("Câmara<br/>Suporte<br>Parafusos")).toEqual([
      "Câmara",
      "Suporte",
      "Parafusos",
    ]);
  });

  it("valores sem conteúdo dão lista vazia (nada é inventado)", () => {
    for (const v of [null, undefined, "", "   ", "<ul></ul>", 42, {}])
      expect(parsePackageContents(v)).toEqual([]);
  });
});

describe("findPackageContentsHeader", () => {
  const headers = ["name", "brand", "Content", "specifications"];
  it("Visiotech: a coluna «content» é a do conteúdo da embalagem", () => {
    expect(findPackageContentsHeader(headers, "visiotech")).toBe("Content");
  });
  it("formato genérico ou ficheiro sem a coluna: nenhuma", () => {
    expect(findPackageContentsHeader(headers, "generic")).toBeNull();
    expect(
      findPackageContentsHeader(["name", "brand"], "visiotech"),
    ).toBeNull();
  });
});

describe("reimportação: conteúdo da embalagem só preenche quando está vazio", () => {
  const patch = { package_contents: ["Manual de instruções"] };
  it("produto sem conteúdo (null ou lista vazia) recebe o do fornecedor", () => {
    expect(
      applyImportPrecedence(patch, { package_contents: null }, [
        "package_contents",
      ]),
    ).toEqual(patch);
    expect(
      applyImportPrecedence(patch, { package_contents: [] }, [
        "package_contents",
      ]),
    ).toEqual(patch);
  });
  it("produto com conteúdo escrito à mão não é alterado", () => {
    expect(
      applyImportPrecedence(patch, { package_contents: ["1 × Câmara"] }, [
        "package_contents",
      ]),
    ).toEqual({});
  });
});
