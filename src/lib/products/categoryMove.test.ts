import { describe, expect, it } from "vitest";
import {
  buildMoveBefore,
  buildMoveRequest,
  buildStep,
  compareCategoryNames,
  isNoopMove,
  moveBlockReason,
  moveImpact,
  needsConfirmation,
  siblingIds,
  dropKindFor,
} from "./categoryMove";

const cats = [
  { id: "mob", name: "Mobiliário", parent_id: null, position: 0 },
  { id: "sof", name: "Sofás", parent_id: "mob", position: 0 },
  { id: "chs", name: "Chaise Longue", parent_id: "sof", position: 0 },
  { id: "can", name: "Canto", parent_id: "sof", position: 1 },
  { id: "cam", name: "Camas", parent_id: null, position: 1 },
  { id: "esc", name: "Escondida", parent_id: null, position: 2, store_visible: false },
  { id: "ina", name: "Inativa", parent_id: null, position: 3, is_active: false },
  { id: "sof2", name: "sofas", parent_id: "cam", position: 0 },
];

describe("categoryMove", () => {
  it("bloqueia mover para si própria ou para uma subcategoria", () => {
    expect(moveBlockReason(cats, "mob", "mob")).toBe("self");
    expect(moveBlockReason(cats, "mob", "chs")).toBe("descendant");
    expect(moveBlockReason(cats, "chs", null)).toBeNull();
    expect(moveBlockReason(cats, "chs", "cam")).toBeNull();
  });

  it("dentro de: vai para o fim do nível de destino com a ordem completa", () => {
    expect(buildMoveRequest(cats, "chs", "cam")).toEqual({ categoryId: "chs", newParentId: "cam", orderedIds: ["sof2", "chs"] });
    expect(buildMoveRequest(cats, "chs", null).orderedIds).toEqual(["mob", "cam", "esc", "ina", "chs"]);
  });

  it("antes de: mesmo nível do alvo, imediatamente antes", () => {
    expect(buildMoveBefore(cats, "cam", "mob")).toEqual({ categoryId: "cam", newParentId: null, orderedIds: ["cam", "mob", "esc", "ina"] });
    expect(buildMoveBefore(cats, "mob", "chs")).toEqual({ categoryId: "mob", newParentId: "sof", orderedIds: ["mob", "chs", "can"] });
  });

  it("subir e descer dentro do nível; nos limites não há movimento", () => {
    expect(buildStep(cats, "can", -1)?.orderedIds).toEqual(["can", "chs"]);
    expect(buildStep(cats, "chs", -1)).toBeNull();
    expect(buildStep(cats, "can", 1)).toBeNull();
  });

  it("reconhece quando nada muda", () => {
    expect(isNoopMove(cats, { categoryId: "chs", newParentId: "sof", orderedIds: ["chs", "can"] })).toBe(true);
    expect(isNoopMove(cats, { categoryId: "chs", newParentId: "sof", orderedIds: ["can", "chs"] })).toBe(false);
  });

  it("impacto: caminho novo, destino oculto/inativo, nome repetido (sem acentos/maiúsculas)", () => {
    const toHidden = moveImpact(cats, buildMoveRequest(cats, "chs", "esc"));
    expect(toHidden).toMatchObject({ changesLevel: true, newPath: "Escondida › Chaise Longue", hiddenBy: { name: "Escondida", reason: "hidden" } });
    expect(moveImpact(cats, buildMoveRequest(cats, "chs", "ina")).hiddenBy).toEqual({ name: "Inativa", reason: "inactive" });
    const clash = moveImpact(cats, buildMoveRequest(cats, "sof", "cam"));
    expect(clash.nameClash).toBe(true);
    expect(clash.subtreeIds.sort()).toEqual(["can", "chs", "sof"]);
  });

  it("confirmação só quando muda de nível e afeta produtos, loja ou nome", () => {
    const reorder = moveImpact(cats, buildStep(cats, "can", -1)!);
    expect(needsConfirmation(reorder, 50)).toBe(false);
    const plain = moveImpact(cats, buildMoveRequest(cats, "chs", "cam"));
    expect(needsConfirmation(plain, 0)).toBe(false);
    expect(needsConfirmation(plain, 3)).toBe(true);
  });

  it("ordem por posição na gestão; alfabética (sem acentos/maiúsculas) nos seletores", () => {
    expect(siblingIds(cats, null)).toEqual(["mob", "cam", "esc", "ina"]);
    expect(["Zebra", "árvore", "Almofada", "camas"].sort(compareCategoryNames)).toEqual(["Almofada", "árvore", "camas", "Zebra"]);
  });

  it("largar no topo da linha = antes; no resto = dentro", () => {
    expect(dropKindFor(105, { top: 100, height: 40 })).toBe("before");
    expect(dropKindFor(125, { top: 100, height: 40 })).toBe("into");
  });
});
