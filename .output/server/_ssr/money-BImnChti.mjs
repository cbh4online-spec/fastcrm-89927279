import { t as Decimal } from "../_libs/decimal.js.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/money-BImnChti.js
Decimal.set({
	precision: 20,
	rounding: Decimal.ROUND_HALF_UP
});
function toMoney(value) {
	return new Decimal(value);
}
function moneyAdd(a, b) {
	return toMoney(a).plus(toMoney(b));
}
function moneyMul(a, b) {
	return toMoney(a).times(toMoney(b));
}
function moneyToNumber(value) {
	if (typeof value === "number") return value;
	return value.toNumber();
}
/**
* Format a monetary value for display.
* Returns string like "12.50" (without currency symbol).
*/
function formatMoney(value, _currency) {
	return toMoney(value).toFixed(2);
}
/**
* Format with € symbol prefix.
*/
function formatMoneyEur(value) {
	return `€${formatMoney(value)}`;
}
/**
* Calculate line total: price × quantity
*/
function lineTotal(price, quantity) {
	return moneyMul(price, quantity);
}
/**
* Calculate subtotal from an array of { price, quantity } items.
*/
function calcSubtotal(items) {
	return items.reduce((sum, item) => moneyAdd(sum, lineTotal(item.price, item.quantity)), toMoney(0));
}
//#endregion
export { formatMoneyEur as n, moneyToNumber as r, calcSubtotal as t };
