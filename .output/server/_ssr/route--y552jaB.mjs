import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1, i as Outlet$1, r as Navigate, t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { t as BookOpen } from "../_libs/lucide-react5.mjs";
import { a as Crown, i as Gauge, n as Newspaper, o as Briefcase, r as Mic, s as Brain, t as UserCheck } from "../_libs/lucide-react7.mjs";
import { i as CalendarClock, n as FlaskConical, r as Compass, t as Play } from "../_libs/lucide-react9.mjs";
import { t as ChartColumn } from "../_libs/lucide-react11.mjs";
import { t as ChevronDown } from "../_libs/lucide-react13.mjs";
import { t as ChevronRight } from "../_libs/lucide-react15.mjs";
import { t as ClipboardList } from "../_libs/lucide-react21.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react32.mjs";
import { t as Menu } from "../_libs/lucide-react34.mjs";
import { t as Rocket } from "../_libs/lucide-react37.mjs";
import { t as Sparkles } from "../_libs/lucide-react43.mjs";
import { t as Target } from "../_libs/lucide-react44.mjs";
import { t as TrendingUp } from "../_libs/lucide-react45.mjs";
import { t as Users } from "../_libs/lucide-react47.mjs";
import { t as X } from "../_libs/lucide-react48.mjs";
import { t as Zap } from "../_libs/lucide-react49.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { n as useAuth, t as AuthProvider } from "./AuthContext-k7f1-yoO.mjs";
import { n as useWorkspace, t as WorkspaceProvider } from "./WorkspaceContext-BihcQClV.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as WorkspaceInstanceProvider, t as SubscriptionProvider } from "./SubscriptionContext-BI8QQQ1O.mjs";
import { n as CollapsibleContent, r as CollapsibleTrigger, t as Collapsible } from "./collapsible-Ct2uArBC.mjs";
import { t as ActivityProfileProvider } from "./ActivityProfileContext-BI8I5Z3m.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/route--y552jaB.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function useFastClubMembership() {
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const { data, isLoading } = useQuery({
		queryKey: [
			"fastclub-membership",
			currentWorkspace?.id,
			user?.id
		],
		queryFn: async () => {
			if (!user || !currentWorkspace) return null;
			const { data: member } = await supabase.from("community_members").select("membership_tier, is_crm_verified").eq("workspace_id", currentWorkspace.id).eq("user_id", user.id).eq("status", "active").maybeSingle();
			return member;
		},
		enabled: !!user && !!currentWorkspace
	});
	if (!user) return {
		tier: "visitor",
		isCrmVerified: false,
		isLoading: false
	};
	return {
		tier: data?.membership_tier || "free",
		isCrmVerified: data?.is_crm_verified || false,
		isLoading
	};
}
var publicSections = [
	{
		label: "Zona Pública",
		items: [{
			name: "Hub",
			href: "/club/fastclub",
			icon: Zap
		}, {
			name: "Start Here",
			href: "/club/fastclub/start-here",
			icon: Compass
		}]
	},
	{
		label: "Método PARE",
		collapsible: true,
		items: [
			{
				name: "Visão Geral",
				href: "/club/fastclub/metodo-pare",
				icon: Target
			},
			{
				name: "Planeamento",
				href: "/club/fastclub/metodo-pare/planeamento",
				icon: ClipboardList
			},
			{
				name: "Automação",
				href: "/club/fastclub/metodo-pare/automacao",
				icon: Zap
			},
			{
				name: "Resultados",
				href: "/club/fastclub/metodo-pare/resultados",
				icon: ChartColumn
			},
			{
				name: "Eficiência",
				href: "/club/fastclub/metodo-pare/eficiencia",
				icon: Gauge
			}
		]
	},
	{
		label: "FastCRM em Ação",
		collapsible: true,
		items: [
			{
				name: "Visão Geral",
				href: "/club/fastclub/demos",
				icon: Play
			},
			{
				name: "Demonstrações",
				href: "/club/fastclub/demos/demonstracoes",
				icon: Play
			},
			{
				name: "Casos Práticos",
				href: "/club/fastclub/demos/casos-praticos",
				icon: Briefcase
			},
			{
				name: "Roadmap",
				href: "/club/fastclub/demos/roadmap",
				icon: TrendingUp
			}
		]
	},
	{
		label: "Resultados",
		items: [{
			name: "Resultados",
			href: "/club/fastclub/resultados",
			icon: TrendingUp
		}]
	}
];
var redePrivadaSection = {
	label: "Rede Privada",
	collapsible: true,
	items: [
		{
			name: "Visão Geral",
			href: "/club/fastclub/rede-privada",
			icon: Users
		},
		{
			name: "Como Funciona",
			href: "/club/fastclub/rede-privada/como-funciona",
			icon: BookOpen
		},
		{
			name: "Otimizar Perfil",
			href: "/club/fastclub/rede-privada/otimizar-perfil",
			icon: UserCheck
		},
		{
			name: "Indicadores",
			href: "/club/fastclub/rede-privada/indicadores",
			icon: ChartColumn
		},
		{
			name: "Negócios Fechados",
			href: "/club/fastclub/rede-privada/negocios-fechados",
			icon: Briefcase
		},
		{
			name: "Estratégias",
			href: "/club/fastclub/rede-privada/estrategias",
			icon: Target
		}
	]
};
var premiumSections = [{
	label: "Zona Premium",
	premium: true,
	items: [
		{
			name: "Missão da Semana",
			href: "/club/fastclub/missao-semana",
			icon: CalendarClock
		},
		{
			name: "Implementação Guiada",
			href: "/club/fastclub/implementacao",
			icon: BookOpen
		},
		{
			name: "IA Avançada",
			href: "/club/fastclub/ia-avancada",
			icon: Brain
		},
		{
			name: "Laboratório Fast",
			href: "/club/fastclub/laboratorio",
			icon: FlaskConical
		},
		{
			name: "Hot Seats",
			href: "/club/fastclub/hot-seats",
			icon: Mic
		}
	]
}];
var institucionalSection = {
	label: "Institucional",
	items: [{
		name: "Anúncios Oficiais",
		href: "/club/fastclub/anuncios",
		icon: Newspaper
	}, {
		name: "Atualizações",
		href: "/club/fastclub/atualizacoes",
		icon: Rocket
	}]
};
function CollapsibleSection({ section, pathname }) {
	const isActive = section.items.some((item) => pathname === item.href || pathname.startsWith(item.href + "/"));
	const [open, setOpen] = (0, import_react.useState)(isActive);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Collapsible, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CollapsibleTrigger, {
			className: "flex items-center justify-between w-full px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: section.label }), open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3 h-3" })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CollapsibleContent, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-0.5",
			children: section.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarLink, {
				item,
				pathname
			}, item.href))
		}) })]
	});
}
function SidebarLink({ item, pathname }) {
	const isActive = pathname === item.href;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
		to: item.href,
		className: cn("flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors", isActive ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-muted hover:text-foreground"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "truncate",
			children: item.name
		})]
	});
}
function ClubSidebar({ open, onClose }) {
	const pathname = useLocation$1().pathname;
	const { tier } = useFastClubMembership();
	const renderSection = (section) => {
		if (section.collapsible) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CollapsibleSection, {
			section,
			pathname
		}, section.label);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [section.items.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider",
			children: section.label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-0.5",
			children: section.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarLink, {
				item,
				pathname
			}, item.href))
		})] }, section.label);
	};
	const sidebarContent = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col h-full",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 border-b flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-4 h-4 text-primary" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-bold text-sm text-foreground",
						children: "FastClub"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] text-muted-foreground",
						children: "Ecossistema FastCRM"
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					size: "icon",
					onClick: onClose,
					className: "lg:hidden h-8 w-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				className: "flex-1 overflow-y-auto p-3 space-y-4",
				children: [
					publicSections.map(renderSection),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border-t pt-3",
						children: renderSection(redePrivadaSection)
					}),
					tier === "premium" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 px-3 py-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: "w-3 h-3 text-amber-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-amber-600 uppercase tracking-wider",
								children: "Premium"
							})]
						}), premiumSections.map((section) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-0.5",
							children: section.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarLink, {
								item,
								pathname
							}, item.href))
						}, section.label))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border-t pt-3",
						children: renderSection(institucionalSection)
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-3 border-t",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
					to: "/dashboard",
					className: "flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4" }), "Abrir FastCRM"]
				})
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
		className: "hidden lg:flex w-60 shrink-0 rounded-2xl border bg-card flex-col sticky top-6 self-start max-h-[calc(100vh-3rem)]",
		children: sidebarContent
	}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 bg-black/50 z-40 lg:hidden",
		onClick: onClose
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
		className: "fixed inset-y-0 left-0 w-72 bg-card z-50 lg:hidden shadow-xl",
		children: sidebarContent
	})] })] });
}
function ClubLayout({ children }) {
	const { user, loading: authLoading } = useAuth();
	const { loading: workspaceLoading } = useWorkspace();
	const [sidebarOpen, setSidebarOpen] = (0, import_react.useState)(false);
	if (authLoading || workspaceLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen flex items-center justify-center bg-background",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-8 w-8 animate-spin text-primary" })
	});
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: "/club/fastclub/auth",
		replace: true
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-background",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "lg:hidden flex items-center gap-3 p-3 border-b bg-card/50",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				size: "icon",
				onClick: () => setSidebarOpen(true),
				className: "h-9 w-9",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "h-5 w-5" })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold text-sm text-foreground",
				children: "FastClub"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-[1600px] mx-auto lg:flex lg:gap-6 lg:p-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClubSidebar, {
				open: sidebarOpen,
				onClose: () => setSidebarOpen(false)
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex-1 min-w-0 animate-fade-in",
				children
			})]
		})]
	});
}
function FastClubLayout() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceInstanceProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivityProfileProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubscriptionProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClubLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet$1, {}) }) }) }) }) }) });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FastClubLayout, {});
}
//#endregion
export { RouteComponent as component };
