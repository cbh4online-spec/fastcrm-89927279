/**
 * Rascunho das variantes na ficha: o utilizador indica as escolhas do cliente (Cor: Azul, Cinza;
 * Tamanho: 140, 160) e as combinações saem daqui, cada uma com preço, stock e SKU.
 *
 * Os valores são referidos por chave e não por texto: corrigir «Azull» para «Azul» mantém a variante,
 * o preço e o stock que já tinha.
 */
import type { ProductVariant } from "@/hooks/useProductVariants";
import {
  MAX_OPTION_VALUES,
  MAX_OPTION_VALUE_LENGTH,
} from "@/lib/store/productOptions";
import { variantAttributes, variantAxes } from "@/lib/store/productVariants";

export const MAX_VARIANT_AXES = 3;
export const MAX_VARIANTS = MAX_OPTION_VALUES;

export interface AxisValueDraft {
  key: string;
  label: string;
}

export interface AxisDraft {
  key: string;
  name: string;
  values: AxisValueDraft[];
  /** Valores retirados nesta edição: voltar a escrevê-los recupera a variante, o preço e o stock. */
  retired?: AxisValueDraft[] | undefined;
}

export interface VariantRowDraft {
  key: string;
  /** Variante já gravada. */
  id?: string | undefined;
  /** Como estava ao abrir: só se grava o que foi mudado, para não repor stock vendido entretanto. */
  before?: ProductVariant | undefined;
  /** Escolha → chave do valor. */
  values: Record<string, string>;
  price: string;
  /** Vazio = sem controlo de stock. */
  stock: string;
  sku: string;
  active: boolean;
}

export interface VariantDraft {
  axes: AxisDraft[];
  /** Todas as linhas conhecidas, incluindo as de valores retirados: voltar a pôr o valor recupera-as. */
  rows: VariantRowDraft[];
  /** Variantes antigas sem atributos coerentes, postas numa só escolha para o utilizador lhe dar nome. */
  legacy: boolean;
  /** Textos escritos como nome de atributo e sem valor (não aparecem na loja). */
  orphanTexts: string[];
  /** Variantes inativas que não cabem nas escolhas: ficam como estão. */
  ignoredIds: string[];
}

export interface VariantPayload {
  name: string;
  sku: string | null;
  price_override: number | null;
  stock_quantity: number;
  track_stock: boolean;
  is_active: boolean;
  attributes: Record<string, string>;
  sort_order: number;
}

export interface VariantChanges {
  create: VariantPayload[];
  /** Só os campos alterados. */
  update: Array<Partial<VariantPayload> & { id: string }>;
  /** Variantes cujo SKU passa para outra: têm de o largar antes. */
  releaseSku: string[];
  remove: ProductVariant[];
}

let counter = 0;
export const newDraftKey = () => `d${++counter}`;

const norm = (s: string) =>
  s.replace(/\s+/g, " ").trim().toLocaleLowerCase("pt-PT");
const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const decimal = (n: number) => String(n).replace(".", ",");

export function emptyVariantDraft(): VariantDraft {
  return { axes: [], rows: [], legacy: false, orphanTexts: [], ignoredIds: [] };
}

export function draftFromVariants(
  variants: ReadonlyArray<ProductVariant>,
): VariantDraft {
  if (variants.length === 0) return emptyVariantDraft();
  let used = [...variants];
  let source = variantAxes(used);
  if (!source || source.length > MAX_VARIANT_AXES) {
    const active = variants.filter((v) => v.is_active);
    const activeAxes = variantAxes(active);
    if (activeAxes && activeAxes.length <= MAX_VARIANT_AXES) {
      used = active;
      source = activeAxes;
    } else {
      source = null;
    }
  }

  const legacy = !source;
  const axes: AxisDraft[] = source
    ? source.map((a) => ({
        key: newDraftKey(),
        name: a.name,
        values: a.values.map((label) => ({ key: newDraftKey(), label })),
      }))
    : [{ key: newDraftKey(), name: "", values: [] }];

  const rows = used.map((v): VariantRowDraft => {
    const values: Record<string, string> = {};
    if (legacy) {
      const value = { key: newDraftKey(), label: v.name };
      axes[0]!.values.push(value);
      values[axes[0]!.key] = value.key;
    } else {
      const attributes = new Map(variantAttributes(v));
      for (const axis of axes) {
        values[axis.key] = axis.values.find(
          (x) => norm(x.label) === norm(attributes.get(axis.name)!),
        )!.key;
      }
    }
    return {
      key: newDraftKey(),
      id: v.id,
      before: v,
      values,
      price: v.price_override == null ? "" : decimal(v.price_override),
      stock: v.track_stock ? String(v.stock_quantity) : "",
      sku: v.sku ?? "",
      active: v.is_active,
    };
  });

  const usedIds = new Set(used.map((v) => v.id));
  return {
    axes,
    // Combinações que nunca existiram aparecem desligadas: editar um preço não as põe à venda
    rows: syncRows(axes, rows).rows.map((r) =>
      r.id ? r : { ...r, active: false },
    ),
    legacy,
    orphanTexts: legacy
      ? [
          ...new Set(
            used.flatMap((v) =>
              Object.entries(v.attributes ?? {})
                .filter(([, value]) => !String(value ?? "").trim())
                .map(([k]) => clean(k)),
            ),
          ),
        ]
      : [],
    ignoredIds: variants.filter((v) => !usedIds.has(v.id)).map((v) => v.id),
  };
}

export function removeAxisValue(axis: AxisDraft, key: string): AxisDraft {
  return {
    ...axis,
    values: axis.values.filter((v) => v.key !== key),
    retired: [
      ...(axis.retired ?? []),
      ...axis.values.filter((v) => v.key === key),
    ],
  };
}

/** Acrescenta valores; os repetidos são ignorados e os retirados voltam com a sua chave. */
export function addAxisValues(
  axis: AxisDraft,
  labels: ReadonlyArray<string>,
): AxisDraft {
  const values = [...axis.values];
  let retired = axis.retired ?? [];
  for (const raw of labels) {
    const label = clean(raw).slice(0, MAX_OPTION_VALUE_LENGTH);
    if (!label || values.some((v) => norm(v.label) === norm(label))) continue;
    const back = retired.find((v) => norm(v.label) === norm(label));
    if (back) retired = retired.filter((v) => v !== back);
    values.push({ key: back?.key ?? newDraftKey(), label });
  }
  return { ...axis, values, retired };
}

/** Escolhas com valores: as que já dão combinações. */
const filledAxes = (axes: ReadonlyArray<AxisDraft>) =>
  axes.filter((a) => a.values.length > 0);

export function combinationCount(axes: ReadonlyArray<AxisDraft>): number {
  const filled = filledAxes(axes);
  return filled.length === 0
    ? 0
    : filled.reduce((n, a) => n * a.values.length, 1);
}

/**
 * Linhas visíveis (uma por combinação, pela ordem dos valores) e o conjunto de linhas atualizado.
 * Uma escolha nova fica com as linhas existentes no seu primeiro valor, para não perder preço nem stock.
 */
export function syncRows(
  axes: ReadonlyArray<AxisDraft>,
  rows: ReadonlyArray<VariantRowDraft>,
): { visible: VariantRowDraft[]; rows: VariantRowDraft[] } {
  const filled = filledAxes(axes);
  if (filled.length === 0 || combinationCount(axes) > MAX_VARIANTS)
    return { visible: [], rows: [...rows] };

  let combinations: Array<Record<string, string>> = [{}];
  for (const axis of filled) {
    combinations = combinations.flatMap((c) =>
      axis.values.map((v) => ({ ...c, [axis.key]: v.key })),
    );
  }
  const pool = [...rows];
  const taken = new Set<string>();
  const visible = combinations.map((combination) => {
    const entries = Object.entries(combination);
    const exact = pool.findIndex(
      (r) => !taken.has(r.key) && entries.every(([a, v]) => r.values[a] === v),
    );
    const index =
      exact >= 0
        ? exact
        : pool.findIndex(
            (r) =>
              !taken.has(r.key) &&
              entries.every(
                ([a, v]) => r.values[a] === undefined || r.values[a] === v,
              ),
          );
    const row: VariantRowDraft =
      index >= 0
        ? {
            ...pool[index]!,
            values: { ...pool[index]!.values, ...combination },
          }
        : {
            key: newDraftKey(),
            values: combination,
            price: "",
            stock: "",
            sku: "",
            active: true,
          };
    if (index >= 0) pool[index] = row;
    else pool.push(row);
    taken.add(row.key);
    return row;
  });
  return { visible, rows: pool };
}

export function rowName(
  axes: ReadonlyArray<AxisDraft>,
  row: VariantRowDraft,
): string {
  return filledAxes(axes)
    .map((a) =>
      clean(a.values.find((v) => v.key === row.values[a.key])?.label ?? ""),
    )
    .join(" / ");
}

/** Número escrito à portuguesa («1.299,90», «359,99») ou com ponto decimal. null = inválido. */
export function parseMoney(text: string): number | null {
  const t = text.replace(/[\s€]/g, "");
  const n = Number(
    t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t,
  );
  return t !== "" && Number.isFinite(n) && n >= 0
    ? Math.round(n * 100) / 100
    : null;
}

/** Primeiro problema que impede guardar; null = pode guardar. */
export function draftProblem(
  axes: ReadonlyArray<AxisDraft>,
  visible: ReadonlyArray<VariantRowDraft>,
): string | null {
  const names = new Set<string>();
  for (const axis of axes) {
    const name = clean(axis.name);
    if (!name && axis.values.length === 0) continue;
    if (!name) return "Dê um nome à escolha (ex.: Cor, Tamanho ou Tecido).";
    if (axis.values.length === 0)
      return `Indique pelo menos um valor em «${name}».`;
    if (names.has(norm(name))) return `A escolha «${name}» está repetida.`;
    names.add(norm(name));
    const labels = new Set<string>();
    for (const v of axis.values) {
      if (!clean(v.label)) return `Há um valor vazio em «${name}».`;
      if (labels.has(norm(v.label)))
        return `«${clean(v.label)}» está repetido em «${name}».`;
      labels.add(norm(v.label));
    }
  }
  const count = combinationCount(axes);
  if (count > MAX_VARIANTS)
    return `São ${count} combinações e o máximo é ${MAX_VARIANTS}. Retire alguns valores.`;
  const skus = new Set<string>();
  for (const row of visible) {
    const name = rowName(axes, row);
    if (name.length > MAX_OPTION_VALUE_LENGTH)
      return `«${name}» é demasiado comprido (máximo ${MAX_OPTION_VALUE_LENGTH} letras).`;
    if (row.price.trim() && parseMoney(row.price) === null)
      return `Preço inválido em «${name}».`;
    if (row.stock.trim() && !/^\d+$/.test(row.stock.trim()))
      return `Stock inválido em «${name}»: use um número inteiro.`;
    const sku = norm(row.sku);
    if (sku && skus.has(sku))
      return `O SKU «${row.sku.trim()}» está em mais do que uma variante.`;
    if (sku) skus.add(sku);
  }
  return null;
}

/** O que muda na base de dados ao guardar. `current` são as variantes que existem agora. */
export function variantChanges(
  axes: ReadonlyArray<AxisDraft>,
  visible: ReadonlyArray<VariantRowDraft>,
  current: ReadonlyArray<ProductVariant>,
  ignoredIds: ReadonlyArray<string>,
): VariantChanges {
  const existing = new Set(current.map((v) => v.id));
  const filled = filledAxes(axes);
  const changes: VariantChanges = {
    create: [],
    update: [],
    remove: [],
    releaseSku: [],
  };
  visible.forEach((row, sort_order) => {
    const before = row.id && existing.has(row.id) ? row.before : undefined;
    const tracked = row.stock.trim() !== "";
    const payload: VariantPayload = {
      name: rowName(axes, row),
      sku: row.sku.trim() || null,
      price_override: row.price.trim() ? parseMoney(row.price) : null,
      stock_quantity: tracked
        ? Number(row.stock.trim())
        : (before?.stock_quantity ?? 0),
      track_stock: tracked,
      is_active: row.active,
      attributes: Object.fromEntries(
        filled.map((a) => [
          clean(a.name),
          clean(a.values.find((v) => v.key === row.values[a.key])!.label),
        ]),
      ),
      sort_order,
    };
    if (!before) {
      if (row.active) changes.create.push(payload);
      return;
    }
    const patch: Partial<VariantPayload> = Object.fromEntries(
      (
        [
          "name",
          "sku",
          "price_override",
          "stock_quantity",
          "track_stock",
          "is_active",
          "sort_order",
        ] as const
      )
        .filter((k) => before[k] !== payload[k])
        .map((k) => [k, payload[k]]),
    );
    const sameAttributes =
      Object.keys(before.attributes ?? {}).length === filled.length &&
      Object.entries(payload.attributes).every(
        ([k, v]) => before.attributes?.[k] === v,
      );
    if (!sameAttributes) patch.attributes = payload.attributes;
    if (Object.keys(patch).length === 0) return;
    changes.update.push({ id: before.id, ...patch });
    const oldSku = norm(before.sku ?? "");
    if (
      patch.sku !== undefined &&
      oldSku &&
      visible.some((r) => r.key !== row.key && norm(r.sku) === oldSku)
    ) {
      changes.releaseSku.push(before.id);
    }
  });
  const kept = new Set([...visible.map((r) => r.id), ...ignoredIds]);
  changes.remove = current.filter((v) => !kept.has(v.id));
  return changes;
}
