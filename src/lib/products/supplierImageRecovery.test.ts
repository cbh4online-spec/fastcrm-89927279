import { describe, expect, it, vi } from "vitest";
import Papa from "papaparse";
import {
  CsvStreamParser, compileImageRowReader, createCatalogueReader, detectDelimiter, mappingProblems,
  normalizeImageMapping, previewCatalogue, referenceKeys, suggestImageMapping, type SnapshotRowPayload,
} from "../../../supabase/functions/_shared/supplierImageRecovery";
import { recoveryReportCsv, runImageRecovery, type RecoveryBatchResult } from "./imageRecoveryRunner";

const sku = "10XAJ-BRANDPLATES-B";
const base = "https://d1x12lhh8s9nlj.cloudfront.net/images/productos/products/" + sku + "/";
const cover = base + sku + ".png";
const photos = [1, 2, 3].map(n => base + "detalle" + n + ".png");
const details = photos.flatMap(url => [url, url.replace(".png", "_thumb.png")]);
const visiotechHeaders = ["id", "name", "description", "image_path", "extra_images_paths"];
const visiotechRow = ["1", sku, '<p>Placa "Ajax", branca;\nkit de 10</p>', cover, JSON.stringify({ details: [...details, cover] })];
const mapping = normalizeImageMapping({
  cover_column: "image_path", gallery_column: "extra_images_paths", reference_columns: ["name"],
});

function parseAll(text: string, delimiter: string, chunk: number) {
  const rows: string[][] = [];
  const parser = new CsvStreamParser(delimiter, cells => { rows.push(cells); });
  for (let i = 0; i < text.length; i += chunk) parser.push(text.slice(i, i + chunk));
  parser.end();
  return rows;
}

describe("Leitor incremental do catálogo", () => {
  const csv = Papa.unparse([visiotechHeaders, visiotechRow, ["2", "AJ-HUB2-W", "", "", ""]], { newline: "\r\n" });

  it.each([1, 2, 3, 7, 64, 100_000])("dá o mesmo resultado que o Papa com pedaços de %i caracteres", chunk => {
    const expected = Papa.parse<string[]>(csv, { skipEmptyLines: true }).data;
    expect(parseAll(csv, ",", chunk)).toEqual(expected);
  });

  it("aceita ponto e vírgula, tabulação, aspas duplicadas e linhas vazias", () => {
    for (const delimiter of [";", "\t"]) {
      const text = Papa.unparse([visiotechHeaders, visiotechRow], { delimiter }) + "\n\n";
      expect(parseAll(text, delimiter, 5)).toEqual([visiotechHeaders, visiotechRow]);
    }
  });

  it("deteta o separador fora das aspas", () => {
    expect(detectDelimiter('"a;b",c,d')).toBe(",");
    expect(detectDelimiter("a;b;c")).toBe(";");
    expect(detectDelimiter("a\tb")).toBe("\t");
  });

  it("pode parar a meio (pré-visualização)", () => {
    const text = Papa.unparse([visiotechHeaders, ...Array.from({ length: 50 }, () => visiotechRow)]);
    const preview = previewCatalogue(text, undefined, 3);
    expect(preview.headers).toEqual(visiotechHeaders);
    expect(preview.samples).toHaveLength(3);
    expect(preview.samples[0]!["name"]).toBe(sku);
  });
});

describe("Mapeamento de imagens", () => {
  it("sugere o mapeamento da Visiotech a partir dos cabeçalhos", () => {
    const samples = [Object.fromEntries(visiotechHeaders.map((h, i) => [h, visiotechRow[i]]))];
    const suggested = suggestImageMapping(visiotechHeaders, samples as never);
    expect(suggested.cover_column).toBe("image_path");
    expect(suggested.gallery_column).toBe("extra_images_paths");
    expect(suggested.reference_columns).toEqual(["name"]);
    expect(suggested.product_fields).toEqual(["sku", "mpn", "supplier_sku"]);
  });

  it("respeita o mapeamento guardado e valida colunas", () => {
    const suggested = suggestImageMapping(["ref", "foto", "fotos"], [], { cover_column: "foto", reference_columns: ["ref"] });
    expect(suggested.cover_column).toBe("foto");
    expect(mappingProblems(normalizeImageMapping({}))).toHaveLength(2);
    expect(mappingProblems(mapping, ["name"])).toEqual(["A coluna «image_path» não existe no ficheiro.", "A coluna «extra_images_paths» não existe no ficheiro."]);
    expect(normalizeImageMapping({ product_fields: ["price", "sku"], base_url: "javascript:x" }))
      .toMatchObject({ product_fields: ["sku"], base_url: "" });
  });

  it("extrai códigos com formato de SKU do texto da referência", () => {
    expect(referenceKeys(["Hub 2 AJ-HUB2-W branco"], true)).toEqual(["Hub 2 AJ-HUB2-W branco", "AJ-HUB2-W"]);
    expect(referenceKeys(["Hub 2 AJ-HUB2-W branco"], false)).toEqual(["Hub 2 AJ-HUB2-W branco"]);
    expect(referenceKeys(["Ajax detector sem fios", ""], true)).toEqual(["Ajax detector sem fios"]);
  });
});

describe("Linha do catálogo → imagens", () => {
  it("capa = image_path; galeria = detalhes sem _thumb e sem repetir a capa", () => {
    const read = compileImageRowReader(visiotechHeaders, mapping);
    expect(read(visiotechRow)).toEqual({ ref: sku, keys: [sku], cover, gallery: photos });
  });

  it("aceita listas, links separados e caminhos relativos com endereço base", () => {
    const relative = normalizeImageMapping({ ...mapping, base_url: "https://cdn.example.test/" });
    const read = compileImageRowReader(visiotechHeaders, relative);
    const row = read(["1", "AJ-1", "", "/img/AJ-1.jpg", '["/img/a.jpg","/img/a_thumb.jpg","/img/a.jpg"]']);
    expect(row).toMatchObject({ cover: "https://cdn.example.test/img/AJ-1.jpg", gallery: ["https://cdn.example.test/img/a.jpg"] });
    const list = read(["1", "AJ-1", "", "", "https://x.test/1.png, https://x.test/2.png"]);
    expect(list).toMatchObject({ cover: "https://x.test/1.png", gallery: ["https://x.test/2.png"] });
  });

  it("ignora linhas sem referência ou sem imagens e conta-as", () => {
    const batches: SnapshotRowPayload[][] = [];
    const reader = createCatalogueReader({ mapping, batchSize: 2, onBatch: b => batches.push(b) });
    const text = Papa.unparse([visiotechHeaders, visiotechRow, visiotechRow, ["3", "", "", cover, ""], ["4", "AJ-X", "", "", ""]]);
    for (let i = 0; i < text.length; i += 13) reader.push(text.slice(i, i + 13));
    const stats = reader.end();
    expect(batches.map(b => b.length)).toEqual([2]);
    expect(stats).toMatchObject({ rows: 4, with_images: 2, without_reference: 1, without_images: 1, gallery_images: 6 });
    expect(batches[0]![1]!.n).toBe(2);
  });

  it("recusa um ficheiro cujo cabeçalho não tem as colunas escolhidas", () => {
    const reader = createCatalogueReader({ mapping, onBatch: () => undefined });
    expect(() => { reader.push("sku;foto\nA;B\n"); reader.end(); }).toThrow(/não existe/);
  });
});

describe("Execução em lotes", () => {
  const result = (remaining: number, done = 1): RecoveryBatchResult => ({ done, failed: 0, skipped: 0, images: done * 3, remaining });

  it("corre até não haver produtos por gravar, com concorrência limitada", async () => {
    let remaining = 10;
    let active = 0;
    let peak = 0;
    const outcome = await runImageRecovery({
      concurrency: 9,
      runBatch: async () => {
        active++; peak = Math.max(peak, active);
        await new Promise(r => setTimeout(r, 1));
        active--;
        remaining = Math.max(0, remaining - 1);
        return result(remaining);
      },
    });
    expect(outcome).toBe("completed");
    expect(peak).toBeLessThanOrEqual(4);
  });

  it("tolera erros passageiros e desiste após erros seguidos", async () => {
    const wait = vi.fn(async () => undefined);
    let calls = 0;
    const flaky = await runImageRecovery({
      concurrency: 1, wait,
      runBatch: async () => { calls++; if (calls === 1) throw new Error("rede"); return result(0); },
    });
    expect(flaky).toBe("completed");
    expect(wait).toHaveBeenCalledWith(1000);
    await expect(runImageRecovery({
      concurrency: 1, wait, runBatch: async () => { throw new Error("sem ligação"); },
    })).rejects.toThrow("sem ligação");
  });

  it("pausa a pedido e indica quando outra sessão tem os produtos reservados", async () => {
    const controller = new AbortController();
    const paused = await runImageRecovery({
      concurrency: 1, signal: controller.signal,
      runBatch: async () => { controller.abort(); return result(5); },
    });
    expect(paused).toBe("stopped");
    const busy = await runImageRecovery({ concurrency: 2, runBatch: async () => result(5, 0) });
    expect(busy).toBe("busy");
  });

  it("exporta o registo em CSV para Excel", () => {
    const csv = recoveryReportCsv([{ status: "no_match", product_name: 'Hub "2"; branco', product_sku: "AJ-1", message: "Sem referência" },
      { status: "done", match_field: "sku", match_kind: "compact", gallery_urls: ["a", "b"], inserted_count: 3 }]);
    const lines = csv.slice(1).split("\r\n");
    expect(lines[1]).toBe('Sem correspondência;"Hub ""2""; branco";AJ-1;;;;;;0;Sem referência');
    expect(lines[2]).toBe("Gravado;;;SKU (sem separadores);;;;a b;3;");
  });
});
