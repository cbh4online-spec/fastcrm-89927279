/**
 * TanStack writes the string "2" as ?page=%222%22 (quoted, because it parses numbers back).
 * react-router writes ?page=2, so plain whole numbers go in as numbers.
 */
export function searchParamsToObject(
  params: URLSearchParams,
): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  params.forEach((value, key) => {
    const n = Number(value);
    const isWholeNumber =
      value !== "" && Number.isSafeInteger(n) && String(n) === value;
    out[key] = isWholeNumber ? n : value;
  });
  return out;
}
