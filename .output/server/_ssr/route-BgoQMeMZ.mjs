import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { i as Outlet$1 } from "./router-compat-C2yEE0AY.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/route-BgoQMeMZ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function calculateVAT(netAmount, vatRate = 23) {
	return netAmount * (vatRate / 100);
}
var CartContext = (0, import_react.createContext)(void 0);
var CART_STORAGE_KEY = "client_portal_cart";
function calculateItemTotals(quantity, unitPriceNet, vatRate) {
	const line_total_net = quantity * unitPriceNet;
	const vat_amount = calculateVAT(line_total_net, vatRate);
	return {
		line_total_net,
		vat_amount,
		line_total_gross: line_total_net + vat_amount
	};
}
function recalculateCartTotals(items) {
	return items.reduce((acc, item) => ({
		total_net: acc.total_net + item.line_total_net,
		total_vat: acc.total_vat + item.vat_amount,
		total_gross: acc.total_gross + item.line_total_gross
	}), {
		total_net: 0,
		total_vat: 0,
		total_gross: 0
	});
}
function CartProvider({ children }) {
	const [cart, setCart] = (0, import_react.useState)(() => {
		if (typeof window !== "undefined") {
			const saved = localStorage.getItem(CART_STORAGE_KEY);
			if (saved) try {
				return JSON.parse(saved);
			} catch {}
		}
		return {
			items: [],
			total_net: 0,
			total_vat: 0,
			total_gross: 0
		};
	});
	(0, import_react.useEffect)(() => {
		localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
	}, [cart]);
	const addItem = (0, import_react.useCallback)((item) => {
		setCart((prev) => {
			const existingIndex = prev.items.findIndex((i) => i.product_id === item.product_id);
			let newItems;
			if (existingIndex >= 0) newItems = prev.items.map((i, idx) => {
				if (idx === existingIndex) {
					const newQuantity = i.quantity + item.quantity;
					const totals = calculateItemTotals(newQuantity, i.unit_price_net, i.vat_rate);
					return {
						...i,
						quantity: newQuantity,
						...totals
					};
				}
				return i;
			});
			else {
				const totals = calculateItemTotals(item.quantity, item.unit_price_net, item.vat_rate);
				newItems = [...prev.items, {
					...item,
					...totals
				}];
			}
			const cartTotals = recalculateCartTotals(newItems);
			return {
				items: newItems,
				...cartTotals
			};
		});
	}, []);
	const updateQuantity = (0, import_react.useCallback)((productId, quantity) => {
		if (quantity <= 0) {
			removeItem(productId);
			return;
		}
		setCart((prev) => {
			const newItems = prev.items.map((item) => {
				if (item.product_id === productId) {
					const totals = calculateItemTotals(quantity, item.unit_price_net, item.vat_rate);
					return {
						...item,
						quantity,
						...totals
					};
				}
				return item;
			});
			return {
				items: newItems,
				...recalculateCartTotals(newItems)
			};
		});
	}, []);
	const removeItem = (0, import_react.useCallback)((productId) => {
		setCart((prev) => {
			const newItems = prev.items.filter((item) => item.product_id !== productId);
			return {
				items: newItems,
				...recalculateCartTotals(newItems)
			};
		});
	}, []);
	const clearCart = (0, import_react.useCallback)(() => {
		setCart({
			items: [],
			total_net: 0,
			total_vat: 0,
			total_gross: 0
		});
	}, []);
	const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartContext.Provider, {
		value: {
			cart,
			addItem,
			updateQuantity,
			removeItem,
			clearCart,
			itemCount
		},
		children
	});
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet$1, {}) });
}
//#endregion
export { RouteComponent as component };
