//#region node_modules/.nitro/vite/services/ssr/assets/phoneSearch-Bdixv6pK.js
/**
* Pesquisa por telefone, tolerante ao formato.
* "+351 964 449 703", "964 449 703", "00351964449703" e números colados do
* WhatsApp ou do telemóvel (que trazem caracteres invisíveis) encontram
* "+351964449703", e o inverso.
*/
var INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;
var ODD_SPACES = /[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g;
/** Remove caracteres invisíveis e converte espaços especiais em espaços normais. */
function stripInvisible(value) {
	if (value === null || value === void 0) return "";
	return String(value).replace(INVISIBLE, "").replace(ODD_SPACES, " ");
}
function onlyDigits(value) {
	return String(value ?? "").replace(/\D/g, "");
}
/** Dígitos do número sem "00" inicial nem indicativo português. */
function corePhoneDigits(value) {
	let d = onlyDigits(value);
	if (d.startsWith("00")) d = d.slice(2);
	if (d.startsWith("351") && d.length === 12) d = d.slice(3);
	return d;
}
/**
* Dígitos a procurar quando a pesquisa é essencialmente um número
* (dígitos, espaços, +, parênteses, pontos, hífenes ou barras); senão null.
*/
function phoneQueryDigits(rawQuery) {
	const q = stripInvisible(rawQuery).trim();
	if (!q) return null;
	if (q.replace(/[\s+()./-]/g, "").replace(/^pt/i, "") !== onlyDigits(q)) return null;
	const d = corePhoneDigits(q);
	return d.length >= 3 ? d : null;
}
/** true se algum dos valores contém o número pesquisado, seja qual for o formato. */
function matchesPhoneDigits(values, queryDigits) {
	return values.some((v) => v !== null && v !== void 0 && v !== "" && corePhoneDigits(v).includes(queryDigits));
}
/**
* Padrão ilike para procurar o número na base de dados mesmo que esteja
* guardado com espaços ou pontuação ("964 449 703"). Com poucos dígitos
* procura-os seguidos, para não devolver resultados a mais.
*/
function phoneIlikePattern(queryDigits) {
	return queryDigits.length >= 7 ? `%${queryDigits.split("").join("%")}%` : `%${queryDigits}%`;
}
//#endregion
export { stripInvisible as a, phoneQueryDigits as i, onlyDigits as n, phoneIlikePattern as r, matchesPhoneDigits as t };
