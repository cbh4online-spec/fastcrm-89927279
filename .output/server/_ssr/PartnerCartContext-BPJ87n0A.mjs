import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as emitKernelEvent } from "./kernelEmitter-By9blwFD.mjs";
import { t as toast } from "../_libs/sonner.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/PartnerCartContext-BPJ87n0A.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var PartnerAuthContext = (0, import_react.createContext)(void 0);
/**
* Provider único que centraliza autenticação do Partner Center.
* Substitui múltiplas instâncias de usePartnerAuth — agora há 1 só listener
* de auth e 1 só fetch a partner_users por sessão de browser.
*/
function PartnerAuthProvider({ children }) {
	const [user, setUser] = (0, import_react.useState)(null);
	const [partnerUser, setPartnerUser] = (0, import_react.useState)(null);
	const [authLoading, setAuthLoading] = (0, import_react.useState)(true);
	const [partnerLoading, setPartnerLoading] = (0, import_react.useState)(false);
	const [partnerChecked, setPartnerChecked] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const prevRef = (0, import_react.useRef)(null);
	const fetchPartnerUser = (0, import_react.useCallback)(async (userId, workspaceId) => {
		setPartnerLoading(true);
		setPartnerChecked(false);
		try {
			let query = supabase.from("partner_users").select("*").eq("auth_user_id", userId).eq("is_active", true);
			const wsId = workspaceId || localStorage.getItem("partner_workspace_id") || void 0;
			if (wsId) query = query.eq("workspace_id", wsId);
			const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(/* @__PURE__ */ new Error("Partner user query timeout")), 6e3));
			const queryPromise = query.limit(1).maybeSingle();
			const { data, error: fetchError } = await Promise.race([queryPromise, timeoutPromise]);
			if (fetchError) {
				console.error("[PARTNER-AUTH] Error fetching partner user:", fetchError);
				setError("Erro ao carregar perfil de parceiro");
				setPartnerUser(null);
			} else {
				setPartnerUser(data);
				if (data) {
					prevRef.current = data;
					localStorage.setItem("partner_workspace_id", data.workspace_id);
				}
				setError(null);
			}
		} catch (err) {
			console.error("[PARTNER-AUTH] Exception:", err);
			setError("Erro ao carregar perfil");
			setPartnerUser(null);
		} finally {
			setPartnerLoading(false);
			setPartnerChecked(true);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		let isMounted = true;
		const loadingTimeout = setTimeout(() => {
			if (!isMounted) return;
			setAuthLoading(false);
			setPartnerLoading((wasLoading) => {
				if (wasLoading) setError("Não foi possível verificar a sessão. Verifique a sua ligação e tente novamente.");
				return false;
			});
			setPartnerChecked(true);
		}, 6e3);
		const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
			if (!isMounted) return;
			setUser(session?.user ?? null);
			if (session?.user) setTimeout(() => {
				if (isMounted) fetchPartnerUser(session.user.id);
			}, 0);
			else {
				if (prevRef.current) {
					emitKernelEvent({
						workspace_id: prevRef.current.workspace_id,
						type: "PARTNER.SESSION_EXPIRED",
						entity_kind: "partner_user",
						entity_id: prevRef.current.id,
						source_module: "partner-center",
						payload: { event }
					});
					prevRef.current = null;
				}
				setPartnerUser(null);
				setPartnerChecked(true);
				setError(null);
			}
			setAuthLoading(false);
		});
		supabase.auth.getSession().then(({ data: { session } }) => {
			if (!isMounted) return;
			setUser(session?.user ?? null);
			if (session?.user) fetchPartnerUser(session.user.id);
			else setPartnerChecked(true);
			setAuthLoading(false);
		});
		return () => {
			isMounted = false;
			clearTimeout(loadingTimeout);
			subscription.unsubscribe();
		};
	}, [fetchPartnerUser]);
	const signIn = async (email, password, workspaceId) => {
		setAuthLoading(true);
		setPartnerChecked(false);
		setError(null);
		try {
			const { data, error: signInError } = await supabase.auth.signInWithPassword({
				email,
				password
			});
			if (signInError) {
				setError(signInError.message);
				setAuthLoading(false);
				setPartnerChecked(true);
				return { error: signInError };
			}
			if (data?.user) {
				setUser(data.user);
				await fetchPartnerUser(data.user.id, workspaceId);
			} else setPartnerChecked(true);
			setAuthLoading(false);
			return { error: null };
		} catch (err) {
			setError("Erro inesperado durante o login");
			setAuthLoading(false);
			setPartnerChecked(true);
			return { error: err };
		}
	};
	const signOut = async () => {
		await supabase.auth.signOut();
		setUser(null);
		setPartnerUser(null);
		setPartnerChecked(false);
		setError(null);
		localStorage.removeItem("partner_workspace_id");
	};
	const loading = authLoading || !!user && partnerLoading && !partnerChecked;
	const hasAuthButNoPartner = !!user && !partnerUser && !loading && partnerChecked && !error;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartnerAuthContext.Provider, {
		value: {
			user,
			partnerUser,
			loading,
			error,
			signIn,
			signOut,
			isAuthenticated: !!user && !!partnerUser,
			hasAuthButNoPartner
		},
		children
	});
}
function usePartnerAuth() {
	const ctx = (0, import_react.useContext)(PartnerAuthContext);
	if (!ctx) throw new Error("usePartnerAuth must be used within PartnerAuthProvider");
	return ctx;
}
/** Helper canónico para chave de deduplicação no carrinho. */
function partnerCartItemKey(item) {
	return `${item.product_id}::${item.variant_id ?? ""}`;
}
function validatePartnerQuantity(quantity, moq, packSize) {
	if (quantity < moq) return {
		valid: false,
		message: `Quantidade mínima de encomenda: ${moq} unidades`
	};
	if (packSize > 1 && quantity % packSize !== 0) return {
		valid: false,
		message: `Este produto vende-se em múltiplos de ${packSize}`
	};
	return {
		valid: true,
		message: null
	};
}
var PartnerCartContext = (0, import_react.createContext)(void 0);
function PartnerCartProvider({ children }) {
	const { partnerUser } = usePartnerAuth();
	const [items, setItems] = (0, import_react.useState)([]);
	const [poNumber, setPoNumber] = (0, import_react.useState)("");
	const [orderNotes, setOrderNotes] = (0, import_react.useState)("");
	const [couponCode, setCouponCode] = (0, import_react.useState)(null);
	const [cartId, setCartId] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [hydrated, setHydrated] = (0, import_react.useState)(false);
	const saveTimer = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		if (!partnerUser) {
			setLoading(false);
			return;
		}
		(async () => {
			setLoading(true);
			const { data, error } = await supabase.from("partner_carts").select("id, items, po_number, notes, applied_coupon_code").eq("partner_user_id", partnerUser.auth_user_id).maybeSingle();
			if (cancelled) return;
			if (error) console.error("[partner-cart] hydrate error", error);
			else if (data) {
				setCartId(data.id);
				setItems(data.items || []);
				setPoNumber(data.po_number || "");
				setOrderNotes(data.notes || "");
				setCouponCode(data.applied_coupon_code || null);
			}
			setHydrated(true);
			setLoading(false);
		})();
		return () => {
			cancelled = true;
		};
	}, [partnerUser]);
	(0, import_react.useEffect)(() => {
		if (!partnerUser || !hydrated) return;
		const token = new URLSearchParams(window.location.search).get("recover");
		if (!token) return;
		(async () => {
			const { data } = await supabase.rpc("restore_partner_cart_by_token", { p_token: token });
			const result = data;
			if (result?.ok) {
				setItems(result.items || []);
				if (result.cart_id) setCartId(result.cart_id);
				if (result.po_number) setPoNumber(result.po_number);
				if (result.notes) setOrderNotes(result.notes);
				if (result.applied_coupon_code) setCouponCode(result.applied_coupon_code);
				toast.success("Carrinho restaurado a partir do email");
				const url = new URL(window.location.href);
				url.searchParams.delete("recover");
				window.history.replaceState({}, "", url.toString());
			}
		})();
	}, [partnerUser, hydrated]);
	(0, import_react.useEffect)(() => {
		if (!partnerUser || !hydrated) return;
		if (saveTimer.current) window.clearTimeout(saveTimer.current);
		saveTimer.current = window.setTimeout(async () => {
			const subtotal = items.reduce((s, i) => s + i.unit_price_net * i.quantity, 0);
			const payload = {
				workspace_id: partnerUser.workspace_id,
				partner_account_id: partnerUser.partner_account_id,
				partner_user_id: partnerUser.auth_user_id,
				items,
				po_number: poNumber || null,
				notes: orderNotes || null,
				applied_coupon_code: couponCode,
				subtotal_net: Math.round(subtotal * 100) / 100
			};
			const { data, error } = await supabase.from("partner_carts").upsert(payload, { onConflict: "partner_user_id" }).select("id").single();
			if (error) console.error("[partner-cart] save error", error);
			else if (data?.id) setCartId(data.id);
		}, 800);
		return () => {
			if (saveTimer.current) window.clearTimeout(saveTimer.current);
		};
	}, [
		items,
		poNumber,
		orderNotes,
		couponCode,
		partnerUser,
		hydrated
	]);
	const emitFunnelEvent = (0, import_react.useCallback)((eventType, payload = {}) => {
		if (!partnerUser) return;
		supabase.from("partner_funnel_events").insert({
			workspace_id: partnerUser.workspace_id,
			partner_account_id: partnerUser.partner_account_id,
			partner_user_id: partnerUser.auth_user_id,
			cart_id: cartId,
			event_type: eventType,
			payload
		}).then(({ error }) => {
			if (error) console.warn("[partner-funnel]", error.message);
		});
	}, [partnerUser, cartId]);
	const addItem = (0, import_react.useCallback)((item) => {
		const validation = validatePartnerQuantity(item.quantity, item.moq, item.pack_size);
		if (!validation.valid) {
			toast.error(validation.message);
			return;
		}
		const itemKey = partnerCartItemKey(item);
		setItems((prev) => {
			const existing = prev.find((i) => partnerCartItemKey(i) === itemKey);
			if (existing) {
				const newQty = existing.quantity + item.quantity;
				const v = validatePartnerQuantity(newQty, item.moq, item.pack_size);
				if (!v.valid) {
					toast.error(v.message);
					return prev;
				}
				return prev.map((i) => partnerCartItemKey(i) === itemKey ? {
					...i,
					quantity: newQty
				} : i);
			}
			return [...prev, item];
		});
		emitFunnelEvent("add_to_cart", {
			product_id: item.product_id,
			variant_id: item.variant_id ?? null,
			quantity: item.quantity,
			sku: item.sku
		});
		toast.success(`${item.product_name} adicionado ao carrinho`);
	}, [emitFunnelEvent]);
	const updateQuantity = (0, import_react.useCallback)((productId, quantity, variantId = null) => {
		const targetKey = partnerCartItemKey({
			product_id: productId,
			variant_id: variantId
		});
		setItems((prev) => {
			const item = prev.find((i) => partnerCartItemKey(i) === targetKey);
			if (!item) return prev;
			if (quantity <= 0) return prev.filter((i) => partnerCartItemKey(i) !== targetKey);
			const v = validatePartnerQuantity(quantity, item.moq, item.pack_size);
			if (!v.valid) {
				toast.error(v.message);
				return prev;
			}
			return prev.map((i) => partnerCartItemKey(i) === targetKey ? {
				...i,
				quantity
			} : i);
		});
	}, []);
	const removeItem = (0, import_react.useCallback)((productId, variantId = null) => {
		const targetKey = partnerCartItemKey({
			product_id: productId,
			variant_id: variantId
		});
		setItems((prev) => prev.filter((i) => partnerCartItemKey(i) !== targetKey));
		emitFunnelEvent("remove_from_cart", {
			product_id: productId,
			variant_id: variantId
		});
	}, [emitFunnelEvent]);
	const clearCart = (0, import_react.useCallback)(() => {
		setItems([]);
		setPoNumber("");
		setOrderNotes("");
		setCouponCode(null);
	}, []);
	const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
	const subtotalNet = items.reduce((sum, i) => sum + i.unit_price_net * i.quantity, 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartnerCartContext.Provider, {
		value: {
			items,
			itemCount,
			subtotalNet,
			cartId,
			addItem,
			updateQuantity,
			removeItem,
			clearCart,
			poNumber,
			setPoNumber,
			orderNotes,
			setOrderNotes,
			couponCode,
			setCouponCode,
			loading,
			emitFunnelEvent
		},
		children
	});
}
function usePartnerCart() {
	const ctx = (0, import_react.useContext)(PartnerCartContext);
	if (!ctx) throw new Error("usePartnerCart must be used within PartnerCartProvider");
	return ctx;
}
//#endregion
export { usePartnerCart as i, PartnerCartProvider as n, usePartnerAuth as r, PartnerAuthProvider as t };
