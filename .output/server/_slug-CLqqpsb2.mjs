import { o as __toESM } from "./_runtime.mjs";
import { t as require_react } from "./_libs/react.mjs";
import { t as require_jsx_runtime } from "./_libs/react2.mjs";
import { s as useParams$1 } from "./_ssr/router-compat-C2yEE0AY.mjs";
import { t as cn } from "./_ssr/utils-C_uf36nf.mjs";
import { t as Check } from "./_libs/lucide-react12.mjs";
import { t as CircleCheckBig } from "./_libs/lucide-react18.mjs";
import { t as Minus } from "./_libs/lucide-react35.mjs";
import { t as Users } from "./_libs/lucide-react47.mjs";
import { t as Zap } from "./_libs/lucide-react49.mjs";
import { a as CardTitle, i as CardHeader, n as CardContent, t as Card } from "./_ssr/card-Duu4acoD.mjs";
import { n as useScrollDepthTracking, r as useTracking, t as Breadcrumbs } from "./_ssr/Breadcrumbs-DHgG8JxV.mjs";
import { n as useSEOComparison } from "./_ssr/useSEOEntity-CubdeNUa.mjs";
import { t as KeywordGeneratorWidget } from "./_ssr/KeywordGeneratorWidget-DRe0l-eu.mjs";
import { n as SEOPublicLayout, t as SEOHead } from "./_ssr/SEOPublicLayout-COJOwsyU.mjs";
import { t as PageSkeleton } from "./_ssr/PageSkeleton-BM11K8aP.mjs";
import { t as FAQSection } from "./_ssr/FAQSection-DRHWukjj.mjs";
import { t as CTASection } from "./_ssr/CTASection-Cssevky_.mjs";
import { t as NotFound } from "./_ssr/NotFound-B7yzhVHj.mjs";
import { t as HeroSection } from "./_ssr/HeroSection-DphprhdJ.mjs";
import { t as StickyCTABar } from "./_ssr/StickyCTABar-Hg-Id1-C.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_slug-CLqqpsb2.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var Table = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: "relative w-full overflow-x-auto",
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("table", {
		ref,
		className: cn("w-full min-w-max caption-bottom text-sm", className),
		...props
	})
}));
Table.displayName = "Table";
var TableHeader = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
	ref,
	className: cn("[&_tr]:border-b", className),
	...props
}));
TableHeader.displayName = "TableHeader";
var TableBody = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
	ref,
	className: cn("[&_tr:last-child]:border-0", className),
	...props
}));
TableBody.displayName = "TableBody";
var TableFooter = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tfoot", {
	ref,
	className: cn("border-t bg-muted/50 font-medium [&>tr]:last:border-b-0", className),
	...props
}));
TableFooter.displayName = "TableFooter";
var TableRow = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
	ref,
	className: cn("border-b transition-colors data-[state=selected]:bg-muted hover:bg-muted/50", className),
	...props
}));
TableRow.displayName = "TableRow";
var TableHead = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
	ref,
	className: cn("h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0", className),
	...props
}));
TableHead.displayName = "TableHead";
var TableCell = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
	ref,
	className: cn("p-4 align-middle [&:has([role=checkbox])]:pr-0", className),
	...props
}));
TableCell.displayName = "TableCell";
var TableCaption = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("caption", {
	ref,
	className: cn("mt-4 text-sm text-muted-foreground", className),
	...props
}));
TableCaption.displayName = "TableCaption";
function WinnerIcon({ winner }) {
	if (winner === "a" || winner === "b") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4 text-green-500" });
	if (winner === "tie") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "h-4 w-4 text-muted-foreground" });
	return null;
}
function ComparisonTable({ criteria, entityA, entityB }) {
	if (!criteria?.length) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rounded-lg border overflow-hidden",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, {
			className: "bg-muted/50",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
					className: "w-[200px]",
					children: "Critério"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
					className: "text-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center justify-center gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold",
							children: entityA?.title || "Opção A"
						})
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
					className: "text-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center justify-center gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold",
							children: entityB?.title || "Opção B"
						})
					})
				})
			]
		}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: criteria.map((criterion, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
				className: "font-medium",
				children: criterion.name
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
				className: "text-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: criterion.entity_a_value }), criterion.winner === "a" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WinnerIcon, { winner: "a" })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
				className: "text-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: criterion.entity_b_value }), criterion.winner === "b" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WinnerIcon, { winner: "b" })]
				})
			})
		] }, index)) })] })
	});
}
function ComparisonConclusion({ winner, conclusion, entityA, entityB }) {
	const getWinnerName = () => {
		if (winner === "a") return entityA?.title || "Opção A";
		if (winner === "b") return entityB?.title || "Opção B";
		if (winner === "tie") return "Empate";
		return null;
	};
	const winnerName = getWinnerName();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-8 p-6 rounded-lg bg-muted/50 border",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-lg font-semibold mb-4",
				children: "Conclusão"
			}),
			winnerName && winner !== "tie" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 mb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-5 w-5 text-green-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-medium",
					children: ["Vencedor: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-primary",
						children: winnerName
					})]
				})]
			}),
			winner === "tie" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 mb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "h-5 w-5 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-medium",
					children: "Resultado: Empate técnico"
				})]
			}),
			conclusion && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted-foreground",
				children: conclusion
			})
		]
	});
}
function ComparePage() {
	const { slug } = useParams$1();
	const { data: comparison, isLoading } = useSEOComparison(slug || "");
	const { trackPageView } = useTracking();
	const generatorRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (comparison) trackPageView({
			page_type: "compare",
			entity_slug: slug,
			intent: "commercial"
		});
	}, [
		comparison,
		slug,
		trackPageView
	]);
	useScrollDepthTracking("compare", slug);
	const scrollToGenerator = () => {
		generatorRef.current?.scrollIntoView({
			behavior: "smooth",
			block: "center"
		});
	};
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOPublicLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, { variant: "comparison" }) });
	if (!comparison) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotFound, {});
	const breadcrumbs = [
		{
			name: "Início",
			url: "/"
		},
		{
			name: "Comparações",
			url: "/compare"
		},
		{
			name: comparison.title,
			url: `/compare/${slug}`
		}
	];
	const competitorName = comparison.entity_b?.title || "Concorrente";
	const switchReasons = [
		{
			icon: Zap,
			title: "Mais Rápido",
			description: "Gere keywords em segundos, não minutos."
		},
		{
			icon: Users,
			title: "Mais Intuitivo",
			description: "Interface simples e focada no que importa."
		},
		{
			icon: CircleCheckBig,
			title: "Grátis para Começar",
			description: "Experimente todas as funcionalidades sem pagar."
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SEOPublicLayout, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHead, {
			comparison,
			breadcrumbs,
			title: comparison.title,
			description: comparison.meta_description || void 0
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "container",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Breadcrumbs, {
					items: breadcrumbs,
					className: "pt-4"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeroSection, {
					title: comparison.title,
					subtitle: comparison.content?.introduction || `Compare as funcionalidades e veja qual ferramenta é melhor para gerar keyword ideas`,
					ctaText: "Gerar Keyword Ideas com FastCRM",
					ctaOnClick: scrollToGenerator,
					secondaryCTAText: "Experimentar Grátis",
					secondaryCTAUrl: "/auth",
					badge: "Comparação",
					pageType: "compare",
					entitySlug: slug
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "max-w-4xl mx-auto mb-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ComparisonTable, {
						criteria: comparison.content?.criteria,
						entityA: comparison.entity_a,
						entityB: comparison.entity_b
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "max-w-4xl mx-auto mb-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ComparisonConclusion, {
						winner: comparison.winner,
						conclusion: comparison.content?.conclusion,
						entityA: comparison.entity_a,
						entityB: comparison.entity_b
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "max-w-4xl mx-auto mb-12 border-primary/20",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, {
						className: "flex items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5 text-primary" }),
							"Porquê utilizadores mudam de ",
							competitorName
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid md:grid-cols-3 gap-6",
						children: switchReasons.map((reason, index) => {
							const Icon = reason.icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-5 w-5 text-primary" })
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-semibold mb-1",
									children: reason.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted-foreground",
									children: reason.description
								})] })]
							}, index);
						})
					}) })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-3xl mx-auto mb-12 text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl font-bold mb-4",
						children: "Experimente e veja a diferença"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-muted-foreground mb-6",
						children: "Gere keyword ideas agora mesmo e compare com a sua ferramenta atual."
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					ref: generatorRef,
					className: "max-w-3xl mx-auto mb-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeywordGeneratorWidget, {
						showResults: true,
						placement: "page"
					})
				}),
				comparison.content?.faqs && comparison.content.faqs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "max-w-3xl mx-auto mb-12",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FAQSection, { faqs: comparison.content.faqs })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "max-w-2xl mx-auto mb-16",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CTASection, {
						cta: {
							type: "try_tool",
							text: "Gerar Keyword Ideas Agora",
							url: "/tools/keyword-ideas",
							variant: "primary"
						},
						variant: "hero",
						pageType: "compare",
						entitySlug: slug
					})
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StickyCTABar, {
			ctaText: "Experimentar Grátis",
			ctaUrl: "/auth",
			showAfterScroll: 25,
			pageType: "compare",
			entitySlug: slug
		})
	] });
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ComparePage, {});
}
//#endregion
export { RouteComponent as component };
