import { describe, expect, it } from "vitest";
import { defaultStringifySearch } from "@tanstack/react-router";
import { searchParamsToObject } from "./routerSearchParams";

const written = (query: string) =>
  defaultStringifySearch(searchParamsToObject(new URLSearchParams(query)));

describe("searchParamsToObject", () => {
  it("escreve números sem aspas no endereço", () => {
    expect(written("page=2")).toBe("?page=2");
    expect(written("page=2&utm_source=meta")).toBe("?page=2&utm_source=meta");
  });

  it("não altera texto que só parece um número", () => {
    expect(
      searchParamsToObject(
        new URLSearchParams("a=007&b=1.0&c=&d=12345678901234567890&e=1e3"),
      ),
    ).toEqual({
      a: "007",
      b: "1.0",
      c: "",
      d: "12345678901234567890",
      e: "1e3",
    });
  });
});
