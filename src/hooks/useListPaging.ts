import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { safeStorageGet, safeStorageSet } from "@/lib/browser/safeBrowser";
import { clampPage, sanitizePage, sanitizePageSize, LIST_PAGE_SIZES } from "@/lib/lists/listPaging";

function read(kind: "local" | "session", key: string): unknown {
  const raw = safeStorageGet(kind, key);
  if (raw == null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Página e tamanho de página de uma lista, guardados para que abrir um registo e voltar
 * (ou usar «Voltar» do navegador) regresse à mesma página com o mesmo número de linhas.
 * - tamanho de página: guardado no navegador (localStorage), como os filtros;
 * - página: guardada só neste separador (sessionStorage), para um novo separador começar na 1.
 * Usar com `useClampListPage` depois de conhecido o total.
 */
export function useListPaging(storageKey: string, allowedSizes: readonly number[] = LIST_PAGE_SIZES) {
  const pageKey = `${storageKey}-page`;
  const sizeKey = `${storageKey}-pageSize`;
  const [page, setPageState] = useState<number>(() => sanitizePage(read("session", pageKey)));
  const [pageSize, setPageSizeState] = useState<number>(() => sanitizePageSize(read("local", sizeKey), allowedSizes));

  useEffect(() => {
    safeStorageSet("session", pageKey, JSON.stringify(page));
  }, [pageKey, page]);
  useEffect(() => {
    safeStorageSet("local", sizeKey, JSON.stringify(pageSize));
  }, [sizeKey, pageSize]);

  const setPage: Dispatch<SetStateAction<number>> = useCallback((v) => {
    setPageState((prev) => sanitizePage(typeof v === "function" ? (v as (p: number) => number)(prev) : v));
  }, []);
  const setPageSize = useCallback((v: number) => setPageSizeState(sanitizePageSize(v, allowedSizes)), [allowedSizes]);

  return { page, setPage, pageSize, setPageSize };
}

/**
 * Corrige uma página guardada que deixou de existir (lista mais curta). Passar `null` enquanto
 * a lista carrega: um total 0 provisório não pode mandar de volta para a página 1.
 */
export function useClampListPage(page: number, setPage: (p: number) => void, pageSize: number, totalCount: number | null) {
  useEffect(() => {
    const clamped = clampPage(page, pageSize, totalCount);
    if (clamped !== page) setPage(clamped);
  }, [page, setPage, pageSize, totalCount]);
}

/** Estado guardado só neste separador (ex.: «Ativos / Arquivados»), validado ao ler. */
export function useSessionState<T>(key: string, initial: T, isValid: (v: unknown) => v is T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const stored = read("session", key);
    return isValid(stored) ? stored : initial;
  });
  useEffect(() => {
    safeStorageSet("session", key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}
