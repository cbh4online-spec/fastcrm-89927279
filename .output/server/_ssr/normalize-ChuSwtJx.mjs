import { a as stripInvisible } from "./phoneSearch-Bdixv6pK.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/normalize-ChuSwtJx.js
/**
* Normalização canónica para pesquisas: ignora maiúsculas/minúsculas e acentos.
* "  Luísa PEÑA " -> "luisa pena"
*/
function normalizeSearchTerm(value) {
	if (value === null || value === void 0) return "";
	return stripInvisible(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
//#endregion
export { normalizeSearchTerm as t };
