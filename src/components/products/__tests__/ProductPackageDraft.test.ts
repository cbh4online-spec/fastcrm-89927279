import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import ts from "typescript";

// Execute the dialog's real callbacks without mounting its unrelated AI/catalogue panels.
const source = readFileSync("src/components/products/CreateProductDialog.tsx", "utf8");
const start = source.indexOf("const saveDraft = useCallback(() => {");
const end = source.indexOf("// Load draft or product data on open", start);
const saveSource = source.slice(start, end);
const dependencies = saveSource.slice(saveSource.lastIndexOf("}, [") + 4, saveSource.lastIndexOf("]"))
  .split(",").map((key) => key.trim()).filter(Boolean);

function save(packageContentsText: string) {
  const storage = { setItem: vi.fn() };
  const values = Object.fromEntries(dependencies.map((key) => [key, ""]));
  Object.assign(values, { isEditing: false, packageContentsText });
  const compiled = ts.transpileModule(`${saveSource}\nsaveDraft();`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function(...dependencies, "useCallback", "localStorage", "setDraftSavedAt", "DRAFT_STORAGE_KEY", compiled)(
    ...dependencies.map((key) => values[key]), (callback: () => void) => callback,
    storage, vi.fn(), "product-form-draft",
  );
  const call = storage.setItem.mock.calls[0];
  if (!call) throw new Error("The product draft was not saved");
  return JSON.parse(call[1] as string) as { packageContents?: string };
}

function restore(draft: { packageContents?: string }) {
  const restoreStart = source.indexOf("// Restore new fields");
  const restoreEnd = source.indexOf("setDraftSavedAt(draft.savedAt)", restoreStart);
  const body = source.slice(restoreStart, restoreEnd);
  const setters = [...body.matchAll(/\b(set\w+)\(/g)].map((match) => match[1]!);
  const packageSetter = vi.fn();
  new Function("draft", ...setters, body)(draft, ...setters.map((key) =>
    key === "setPackageContentsText" ? packageSetter : vi.fn()));
  return packageSetter;
}

describe("product package contents draft", () => {
  it("saves package contents even when it is the only filled field and restores each line", () => {
    const text = "Câmara\nSuporte\nManual de instruções";
    const draft = save(text);
    expect(draft.packageContents).toBe(text);
    expect(restore(draft)).toHaveBeenCalledWith(text);
  });

  it("restores older drafts without package contents as an empty field", () => {
    expect(restore({})).toHaveBeenCalledWith("");
  });
});