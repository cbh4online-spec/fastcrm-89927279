import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1, i as Outlet$1, r as Navigate, t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { a as CreditCard, i as LogOut, n as ShoppingCart, o as Building2, r as Package, t as User } from "../_libs/lucide-react8.mjs";
import { t as CircleAlert } from "../_libs/lucide-react17.mjs";
import { t as FileText } from "../_libs/lucide-react26.mjs";
import { t as LayoutDashboard } from "../_libs/lucide-react30.mjs";
import { t as Menu } from "../_libs/lucide-react34.mjs";
import { t as X } from "../_libs/lucide-react48.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { t as Badge } from "./badge-DNW3ANd3.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { t as WorkspaceLogo } from "./WorkspaceLogo-C1HSIBJP.mjs";
import { n as formatMoneyEur } from "./money-BImnChti.mjs";
import { t as PartnerLoadingScreen } from "./PartnerLoadingScreen-B7PtNGjt.mjs";
import { i as usePartnerCart, r as usePartnerAuth } from "./PartnerCartContext-BPJ87n0A.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/route-Bamp3awH.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function usePartnerAccount(partnerAccountId) {
	const { data: account, isLoading } = useQuery({
		queryKey: ["partner-account", partnerAccountId],
		enabled: !!partnerAccountId,
		queryFn: async () => {
			const { data, error } = await supabase.from("partner_accounts").select("*, partner_tiers(*), partner_price_lists(*)").eq("id", partnerAccountId).single();
			if (error) throw error;
			return {
				...data,
				tier: data.partner_tiers,
				price_list: data.partner_price_lists
			};
		}
	});
	return {
		account,
		isLoading,
		creditAvailable: account ? account.credit_limit - account.current_credit_exposure : 0,
		creditUsagePercent: account && account.credit_limit > 0 ? account.current_credit_exposure / account.credit_limit * 100 : 0
	};
}
var navItems = [
	{
		path: "/partner/dashboard",
		icon: LayoutDashboard,
		label: "Dashboard"
	},
	{
		path: "/partner/catalog",
		icon: Package,
		label: "Catálogo"
	},
	{
		path: "/partner/cart",
		icon: ShoppingCart,
		label: "Carrinho",
		showBadge: true
	},
	{
		path: "/partner/orders",
		icon: FileText,
		label: "Encomendas"
	},
	{
		path: "/partner/account",
		icon: Building2,
		label: "Conta"
	}
];
function hexToHsl(hex) {
	try {
		const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
		if (!result) return null;
		let r = parseInt(result[1], 16) / 255;
		let g = parseInt(result[2], 16) / 255;
		let b = parseInt(result[3], 16) / 255;
		const max = Math.max(r, g, b), min = Math.min(r, g, b);
		let h = 0, s = 0;
		const l = (max + min) / 2;
		if (max !== min) {
			const d = max - min;
			s = l > .5 ? d / (2 - max - min) : d / (max + min);
			switch (max) {
				case r:
					h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
					break;
				case g:
					h = ((b - r) / d + 2) / 6;
					break;
				case b: h = ((r - g) / d + 4) / 6;
			}
		}
		return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
	} catch {
		return null;
	}
}
/**
* Apresentacional puro: header, nav, footer, branding.
*
* O gate de auth (loading / error / not-authenticated) vive no
* `PartnerProtectedLayout` para que este componente NÃO seja desmontado
* entre transições de rota — eliminando flicker do header e re-fetches
* desnecessários de branding entre Dashboard ↔ Catálogo.
*/
function PartnerLayout({ children }) {
	const { partnerUser, signOut } = usePartnerAuth();
	const { account } = usePartnerAccount(partnerUser?.partner_account_id);
	const { itemCount } = usePartnerCart();
	const location = useLocation$1();
	const [workspaceBranding, setWorkspaceBranding] = (0, import_react.useState)(null);
	const [mobileMenuOpen, setMobileMenuOpen] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		async function fetchBranding() {
			if (!partnerUser?.workspace_id) return;
			const { data } = await supabase.from("public_workspaces").select("name, logo_url, primary_color").eq("id", partnerUser.workspace_id).single();
			if (data) {
				setWorkspaceBranding(data);
				if (data.primary_color) {
					const hsl = hexToHsl(data.primary_color);
					if (hsl) {
						document.documentElement.style.setProperty("--primary", hsl);
						document.documentElement.style.setProperty("--ring", hsl);
					}
				}
			}
		}
		fetchBranding();
		return () => {
			document.documentElement.style.removeProperty("--primary");
			document.documentElement.style.removeProperty("--ring");
		};
	}, [partnerUser?.workspace_id]);
	const portalName = workspaceBranding?.name ? `${workspaceBranding.name} — Partner Center` : "Partner Center";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-gradient-to-br from-background via-background to-muted/20",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "sticky top-0 z-50 border-b bg-background/95 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "container flex h-20 items-center justify-between",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
							to: "/partner/dashboard",
							className: "flex items-center gap-3",
							children: workspaceBranding?.logo_url ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: workspaceBranding.logo_url,
								alt: workspaceBranding?.name || "Workspace",
								className: "h-14 w-auto max-w-[260px] object-contain shrink-0"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceLogo, {
								workspaceName: workspaceBranding?.name,
								size: "xl",
								variant: "portal"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-lg hidden sm:inline tracking-tight",
								children: portalName
							})] })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
							className: "hidden md:flex items-center gap-0.5",
							children: navItems.map((item) => {
								const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + "/");
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
									to: item.path,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: isActive ? "secondary" : "ghost",
										size: "sm",
										className: cn("relative", isActive && "bg-primary/10 text-primary hover:bg-primary/15"),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, { className: "h-4 w-4 mr-1.5" }),
											item.label,
											item.showBadge && itemCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-bold",
												children: itemCount
											})
										]
									})
								}, item.path);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [
								account && account.credit_limit > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "hidden lg:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md bg-muted/50",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "h-3.5 w-3.5 text-muted-foreground" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Crédito:"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold",
											children: formatMoneyEur(account.credit_limit - account.current_credit_exposure)
										})
									]
								}),
								account?.tier && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
									variant: "outline",
									className: "hidden lg:flex",
									style: {
										borderColor: account.tier.color,
										color: account.tier.color
									},
									children: account.tier.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "hidden sm:flex items-center gap-2 text-sm px-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-1.5 rounded-full bg-primary/10",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "h-3.5 w-3.5 text-primary" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: partnerUser?.full_name
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "ghost",
									size: "sm",
									onClick: signOut,
									className: "text-muted-foreground hover:text-destructive",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hidden sm:inline ml-1.5",
										children: "Sair"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									size: "icon",
									className: "md:hidden",
									onClick: () => setMobileMenuOpen(!mobileMenuOpen),
									children: mobileMenuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "h-5 w-5" })
								})
							]
						})
					]
				}), mobileMenuOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "md:hidden border-t bg-background/95 backdrop-blur-xl p-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "flex flex-col gap-1",
						children: navItems.map((item) => {
							const isActive = location.pathname === item.path;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
								to: item.path,
								onClick: () => setMobileMenuOpen(false),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: isActive ? "secondary" : "ghost",
									className: cn("w-full justify-start relative", isActive && "bg-primary/10 text-primary"),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, { className: "h-4 w-4 mr-2" }),
										item.label,
										item.showBadge && itemCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "ml-auto h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center",
											children: itemCount
										})
									]
								})
							}, item.path);
						})
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "container py-8",
				children
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "border-t py-6 mt-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "container flex items-center justify-between text-sm text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
						"© ",
						(/* @__PURE__ */ new Date()).getFullYear(),
						" ",
						workspaceBranding?.name || "FastCRM"
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "hidden sm:block",
						children: "Partner Center — Portal de Parceiros Profissional"
					})]
				})
			})
		]
	});
}
/**
* Layout-route do Partner Center.
*
* - Renderiza-se UMA única vez para todo o portal autenticado.
* - Centraliza o gate de auth (loading / error / unauthenticated) para que
*   `PartnerLayout` (header, branding, nav, footer) NÃO seja desmontado
*   entre páginas (Dashboard ↔ Catálogo ↔ Carrinho…).
* - As páginas filhas renderizam apenas o seu conteúdo via <Outlet/>.
*/
function PartnerProtectedLayout() {
	const { loading, error, isAuthenticated, signOut } = usePartnerAuth();
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartnerLoadingScreen, { message: "A carregar o Partner Center…" });
	if (error) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen flex items-center justify-center bg-background p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md w-full text-center space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-6 w-6 text-destructive",
						"aria-hidden": "true"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-semibold",
					children: "Não foi possível carregar o portal"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground mt-1",
					children: error
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-2 justify-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => window.location.reload(),
						children: "Tentar novamente"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						onClick: signOut,
						children: "Terminar sessão"
					})]
				})
			]
		})
	});
	if (!isAuthenticated) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: "/partner/login",
		replace: true
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartnerLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet$1, {}) });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartnerProtectedLayout, {});
}
//#endregion
export { RouteComponent as component };
