import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { o as useNavigate$1, t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as Check } from "../_libs/lucide-react12.mjs";
import { t as CircleAlert } from "../_libs/lucide-react17.mjs";
import { t as Copy } from "../_libs/lucide-react23.mjs";
import { n as DollarSign, t as Download } from "../_libs/lucide-react24.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react32.mjs";
import { t as Lock } from "../_libs/lucide-react33.mjs";
import { t as Search } from "../_libs/lucide-react39.mjs";
import { t as Sparkles } from "../_libs/lucide-react43.mjs";
import { t as Target } from "../_libs/lucide-react44.mjs";
import { t as TrendingUp } from "../_libs/lucide-react45.mjs";
import { s as Label } from "./dialog-CCokVciO.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { t as Card } from "./card-Duu4acoD.mjs";
import { t as Badge } from "./badge-DNW3ANd3.mjs";
import { t as Input } from "./input-BtL2Ogkt.mjs";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-au6wjjTE.mjs";
import { i as TabsTrigger, n as TabsContent, r as TabsList, t as Tabs } from "./tabs-VKUZHKp0.mjs";
import { r as useTracking } from "./Breadcrumbs-DHgG8JxV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/KeywordGeneratorWidget-DRe0l-eu.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function useKeywordGenerator() {
	const [keywords, setKeywords] = (0, import_react.useState)(null);
	const [seedKeyword, setSeedKeyword] = (0, import_react.useState)("");
	const [totalCount, setTotalCount] = (0, import_react.useState)(0);
	const [previewLimit, setPreviewLimit] = (0, import_react.useState)(5);
	const [isGenerating, setIsGenerating] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [isAuthenticated, setIsAuthenticated] = (0, import_react.useState)(false);
	const { trackToolRunStarted, trackToolRunCompleted, trackCTAClick } = useTracking();
	const checkAuth = (0, import_react.useCallback)(async () => {
		const { data: { session } } = await supabase.auth.getSession();
		setIsAuthenticated(!!session);
		return !!session;
	}, []);
	return {
		keywords,
		seedKeyword,
		totalCount,
		previewLimit,
		isGenerating,
		error,
		generateKeywords: (0, import_react.useCallback)(async (params) => {
			if (!params.seed_keyword || params.seed_keyword.trim().length < 2) {
				setError("Keyword must be at least 2 characters");
				return;
			}
			setIsGenerating(true);
			setError(null);
			trackToolRunStarted({
				tool_name: "keyword-ideas",
				input_type: "text"
			});
			try {
				await checkAuth();
				const { data, error: fnError } = await supabase.functions.invoke("generate-keyword-ideas", { body: params });
				if (fnError) throw new Error(fnError.message || "Failed to generate keywords");
				const response = data;
				if (!response.success) throw new Error(response.error || "Failed to generate keywords");
				setKeywords(response.keywords);
				setSeedKeyword(response.seed_keyword);
				setTotalCount(response.total_count);
				setPreviewLimit(response.preview_limit);
				trackToolRunCompleted({
					tool_name: "keyword-ideas",
					result_type: "success",
					results_count: response.total_count
				});
			} catch (err) {
				const message = err instanceof Error ? err.message : "Failed to generate keywords";
				setError(message);
				trackToolRunCompleted({
					tool_name: "keyword-ideas",
					result_type: "error"
				});
			} finally {
				setIsGenerating(false);
			}
		}, [
			checkAuth,
			trackToolRunStarted,
			trackToolRunCompleted
		]),
		clearKeywords: (0, import_react.useCallback)(() => {
			setKeywords(null);
			setSeedKeyword("");
			setTotalCount(0);
			setError(null);
		}, []),
		isAuthenticated
	};
}
var volumeConfig = {
	high: {
		label: "Alto",
		bars: 3,
		color: "text-green-600"
	},
	medium: {
		label: "Médio",
		bars: 2,
		color: "text-yellow-600"
	},
	low: {
		label: "Baixo",
		bars: 1,
		color: "text-gray-500"
	}
};
var difficultyConfig = {
	easy: {
		label: "Fácil",
		variant: "outline",
		className: "border-green-500 text-green-700"
	},
	medium: {
		label: "Médio",
		variant: "outline",
		className: "border-yellow-500 text-yellow-700"
	},
	hard: {
		label: "Difícil",
		variant: "outline",
		className: "border-red-500 text-red-700"
	}
};
var intentConfig = {
	informational: {
		label: "Info",
		icon: "📚"
	},
	commercial: {
		label: "Comercial",
		icon: "🔍"
	},
	transactional: {
		label: "Compra",
		icon: "🛒"
	}
};
var typeConfig = {
	main: {
		label: "Principal",
		className: "bg-primary text-primary-foreground"
	},
	"long-tail": {
		label: "Long-tail",
		className: "bg-blue-100 text-blue-800"
	},
	question: {
		label: "Pergunta",
		className: "bg-purple-100 text-purple-800"
	}
};
function KeywordResultCard({ keyword, isBlurred = false, onCopy }) {
	const [copied, setCopied] = (0, import_react.useState)(false);
	const handleCopy = () => {
		if (isBlurred) return;
		navigator.clipboard.writeText(keyword.keyword);
		setCopied(true);
		onCopy?.(keyword.keyword);
		setTimeout(() => setCopied(false), 2e3);
	};
	const volume = volumeConfig[keyword.estimated_volume];
	const difficulty = difficultyConfig[keyword.difficulty];
	const intent = intentConfig[keyword.intent];
	const type = typeConfig[keyword.type];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		className: cn("p-4 hover:shadow-md transition-shadow cursor-pointer group", isBlurred && "select-none"),
		onClick: handleCopy,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: cn(isBlurred && "blur-xs pointer-events-none"),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between gap-2 mb-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-medium text-foreground flex-1",
					children: keyword.keyword
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-muted rounded-xs",
					onClick: (e) => {
						e.stopPropagation();
						handleCopy();
					},
					children: copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4 text-green-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-4 h-4 text-muted-foreground" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
						className: cn("text-xs", type.className),
						children: type.label
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1",
						title: `Volume: ${volume.label}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: cn("w-3 h-3", volume.color) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex gap-0.5",
							children: [
								1,
								2,
								3
							].map((bar) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("w-1 h-3 rounded-sm", bar <= volume.bars ? "bg-current" : "bg-gray-200", volume.color) }, bar))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
						variant: difficulty.variant,
						className: cn("text-xs", difficulty.className),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { className: "w-3 h-3 mr-1" }), difficulty.label]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
						variant: "secondary",
						className: "text-xs",
						children: [
							intent.icon,
							" ",
							intent.label
						]
					}),
					keyword.cpc_indicator && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
						variant: "outline",
						className: "text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DollarSign, { className: "w-3 h-3 mr-0.5" }), keyword.cpc_indicator === "high" ? "€€€" : keyword.cpc_indicator === "medium" ? "€€" : "€"]
					})
				]
			})]
		})
	});
}
function KeywordUnlockCTA({ totalCount, visibleCount, onUnlock, variant = "inline" }) {
	const { trackCTAClick } = useTracking();
	const hiddenCount = totalCount - visibleCount;
	const handleClick = () => {
		trackCTAClick({
			cta_type: "unlock_keywords",
			placement: variant,
			page_type: "tool"
		});
		onUnlock();
	};
	if (variant === "banner") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed bottom-0 left-0 right-0 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground p-4 shadow-lg z-50",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "container flex items-center justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-5 h-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-medium",
					children: [
						"+",
						hiddenCount,
						" keywords bloqueadas"
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
				to: "/auth",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "secondary",
					size: "sm",
					onClick: handleClick,
					children: ["Desbloquear Agora", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4 ml-2" })]
				})
			})]
		})
	});
	if (variant === "overlay") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "absolute inset-0 bg-gradient-to-t from-background via-background/95 to-transparent flex items-end justify-center pb-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "p-6 text-center max-w-md mx-4 shadow-xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-6 h-6 text-primary" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
					className: "text-xl font-bold mb-2",
					children: [
						"+",
						hiddenCount,
						" Keywords Escondidas"
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted-foreground mb-4",
					children: "Crie uma conta gratuita para desbloquear todas as keyword ideas e exportar em CSV."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
					to: "/auth",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						className: "w-full gap-2",
						onClick: handleClick,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4" }), "Criar Conta Gratuita"]
					})
				})
			]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		className: "mt-6 p-6 bg-gradient-to-br from-primary/5 to-transparent border-primary/20",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col md:flex-row items-center gap-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "shrink-0 w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-6 h-6 text-primary" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 text-center md:text-left",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
						className: "font-semibold text-lg",
						children: [
							"Desbloqueie +",
							hiddenCount,
							" Keywords"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-muted-foreground text-sm",
						children: [
							"Está a ver ",
							visibleCount,
							" de ",
							totalCount,
							" keywords. Crie uma conta para ver todas e exportar."
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
					to: "/auth",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						className: "gap-2 whitespace-nowrap",
						onClick: handleClick,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4" }), "Desbloquear Todas"]
					})
				})
			]
		})
	});
}
function KeywordResultsList({ keywords, previewLimit, isAuthenticated, onUnlockClick }) {
	const [activeTab, setActiveTab] = (0, import_react.useState)("all");
	const { trackCTAClick } = useTracking();
	const allKeywords = (0, import_react.useMemo)(() => {
		return [
			...keywords.main,
			...keywords.long_tail,
			...keywords.questions
		];
	}, [keywords]);
	const getKeywordsByTab = (tab) => {
		switch (tab) {
			case "main": return keywords.main;
			case "long-tail": return keywords.long_tail;
			case "questions": return keywords.questions;
			default: return allKeywords;
		}
	};
	const currentKeywords = getKeywordsByTab(activeTab);
	const visibleLimit = isAuthenticated ? currentKeywords.length : previewLimit;
	const handleExportClick = () => {
		if (!isAuthenticated) {
			trackCTAClick({
				cta_type: "export_gated",
				placement: "results_list",
				page_type: "tool"
			});
			onUnlockClick();
			return;
		}
		const csvContent = currentKeywords.map((k) => `"${k.keyword}","${k.type}","${k.estimated_volume}","${k.difficulty}","${k.intent}"`).join("\n");
		const blob = new Blob([`"Keyword","Type","Volume","Difficulty","Intent"\n${csvContent}`], { type: "text/csv" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "keywords.csv";
		a.click();
	};
	const handleCopy = (keyword) => {
		trackCTAClick({
			cta_type: "copy_keyword",
			placement: "results_list",
			page_type: "tool"
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
				className: "font-semibold text-lg",
				children: [currentKeywords.length, " Keywords Encontradas"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "outline",
				size: "sm",
				onClick: handleExportClick,
				className: "gap-2",
				children: isAuthenticated ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4" }), "Exportar CSV"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4" }), "Exportar (Premium)"] })
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tabs, {
			value: activeTab,
			onValueChange: (v) => setActiveTab(v),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsList, {
				className: "grid w-full grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
						value: "all",
						children: [
							"Todas (",
							allKeywords.length,
							")"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
						value: "main",
						children: [
							"Principais (",
							keywords.main.length,
							")"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
						value: "long-tail",
						children: [
							"Long-tail (",
							keywords.long_tail.length,
							")"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
						value: "questions",
						children: [
							"Perguntas (",
							keywords.questions.length,
							")"
						]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsContent, {
				value: activeTab,
				className: "mt-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2",
					children: [currentKeywords.slice(0, visibleLimit).map((keyword, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordResultCard, {
						keyword,
						onCopy: handleCopy
					}, `${keyword.keyword}-${index}`)), currentKeywords.slice(visibleLimit).map((keyword, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordResultCard, {
						keyword,
						isBlurred: true
					}, `blurred-${keyword.keyword}-${index}`))]
				}), !isAuthenticated && currentKeywords.length > previewLimit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordUnlockCTA, {
					totalCount: currentKeywords.length,
					visibleCount: previewLimit,
					onUnlock: onUnlockClick
				})]
			})]
		})]
	});
}
var countries = [
	{
		value: "PT",
		label: "🇵🇹 Portugal"
	},
	{
		value: "BR",
		label: "🇧🇷 Brasil"
	},
	{
		value: "US",
		label: "🇺🇸 Estados Unidos"
	},
	{
		value: "ES",
		label: "🇪🇸 Espanha"
	},
	{
		value: "UK",
		label: "🇬🇧 Reino Unido"
	}
];
var languages = [
	{
		value: "pt",
		label: "Português"
	},
	{
		value: "en",
		label: "English"
	},
	{
		value: "es",
		label: "Español"
	}
];
function KeywordGeneratorWidget({ className = "", showResults = true, compact = false, initialSeedKeyword = "", autoFocus = false, placement = "widget" }) {
	const [seedKeyword, setSeedKeyword] = (0, import_react.useState)(initialSeedKeyword);
	const [country, setCountry] = (0, import_react.useState)("");
	const [language, setLanguage] = (0, import_react.useState)("");
	const navigate = useNavigate$1();
	const { trackCTAClick } = useTracking();
	const { keywords, totalCount, previewLimit, isGenerating, error, generateKeywords, isAuthenticated } = useKeywordGenerator();
	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!seedKeyword.trim()) return;
		trackCTAClick({
			cta_type: "generate_keywords",
			placement: "widget",
			page_type: "tool"
		});
		await generateKeywords({
			seed_keyword: seedKeyword.trim(),
			country: country || void 0,
			language: language || void 0
		});
	};
	const handleUnlockClick = () => {
		trackCTAClick({
			cta_type: "unlock_signup",
			placement: "results",
			page_type: "tool"
		});
		navigate("/auth");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "p-6 bg-gradient-to-br from-primary/5 to-transparent border-primary/20",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 mb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-5 h-5 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "font-semibold",
					children: "Gerador de Keyword Ideas"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
						htmlFor: "seed-keyword",
						children: "Seed Keyword"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative mt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "seed-keyword",
							value: seedKeyword,
							onChange: (e) => setSeedKeyword(e.target.value),
							placeholder: "Ex: email marketing, CRM software...",
							className: "pl-10",
							disabled: isGenerating
						})]
					})] }),
					!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "country",
							children: "País (opcional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: country,
							onValueChange: setCountry,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
								id: "country",
								className: "mt-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Selecionar país" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: countries.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
								value: c.value,
								children: c.label
							}, c.value)) })]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "language",
							children: "Idioma (opcional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: language,
							onValueChange: setLanguage,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
								id: "language",
								className: "mt-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Selecionar idioma" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: languages.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
								value: l.value,
								children: l.label
							}, l.value)) })]
						})] })]
					}),
					error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-destructive text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "w-4 h-4" }), error]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						className: "w-full gap-2",
						disabled: isGenerating || !seedKeyword.trim(),
						children: isGenerating ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }), "A gerar keywords..."] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4" }), "Gerar Keyword Ideas"] })
					})
				]
			})]
		}), showResults && keywords && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordResultsList, {
				keywords,
				previewLimit,
				isAuthenticated,
				onUnlockClick: handleUnlockClick
			})
		})]
	});
}
//#endregion
export { KeywordGeneratorWidget as t };
