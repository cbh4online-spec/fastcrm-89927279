import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1, t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as Menu } from "../_libs/lucide-react34.mjs";
import { t as Zap } from "../_libs/lucide-react49.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as SheetContent, o as SheetTrigger, t as Sheet } from "./sheet-Bg3Y5Bcs.mjs";
import { t as GDPRBanner } from "./GDPRBanner-B44Ca1fh.mjs";
import { t as Helmet } from "../_libs/react-helmet-async~keyword-ideas-CvhqE4nW~_slug-Ccb-okN7~_slug-BuYDwnkP~_slug-CyQEoeA~l1u89aqd+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/SEOPublicLayout-COJOwsyU.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var BASE_URL = "https://fastcrm.metodopare.ai";
var DEFAULT_OG_IMAGE = `${BASE_URL}/og-image.png`;
var SITE_NAME = "FastCRM";
function SEOHead({ entity, comparison, title: customTitle, description: customDescription, canonicalUrl: customCanonical, ogImage: customOgImage, noIndex = false, breadcrumbs, additionalSchema = [] }) {
	const title = customTitle || entity?.title || comparison?.title || SITE_NAME;
	const description = customDescription || entity?.meta_description || comparison?.meta_description || "";
	const canonical = customCanonical || entity?.canonical_url || `${BASE_URL}/${entity?.entity_type}s/${entity?.slug}` || "";
	const ogImage = customOgImage || entity?.og_image || DEFAULT_OG_IMAGE;
	const schemas = [];
	if (entity?.schema_markup) schemas.push(entity.schema_markup);
	if (comparison?.schema_markup) schemas.push(comparison.schema_markup);
	if (breadcrumbs && breadcrumbs.length > 0) schemas.push({
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: breadcrumbs.map((crumb, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name: crumb.name,
			item: crumb.url.startsWith("http") ? crumb.url : `${BASE_URL}${crumb.url}`
		}))
	});
	if (entity?.content?.faqs && entity.content.faqs.length > 0) schemas.push({
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity: entity.content.faqs.map((faq) => ({
			"@type": "Question",
			name: faq.question,
			acceptedAnswer: {
				"@type": "Answer",
				text: faq.answer
			}
		}))
	});
	if (entity?.entity_type === "tool") schemas.push({
		"@context": "https://schema.org",
		"@type": "SoftwareApplication",
		name: entity.title,
		description: entity.meta_description,
		applicationCategory: "BusinessApplication",
		operatingSystem: "Web",
		offers: {
			"@type": "Offer",
			price: "0",
			priceCurrency: "EUR"
		}
	});
	if ([
		"blog",
		"guide",
		"glossary"
	].includes(entity?.entity_type || "")) schemas.push({
		"@context": "https://schema.org",
		"@type": "Article",
		headline: entity?.h1 || entity?.title,
		description: entity?.meta_description,
		datePublished: entity?.published_at,
		dateModified: entity?.updated_at,
		author: {
			"@type": "Organization",
			name: SITE_NAME
		},
		publisher: {
			"@type": "Organization",
			name: SITE_NAME,
			logo: {
				"@type": "ImageObject",
				url: `${BASE_URL}/logo.png`
			}
		}
	});
	schemas.push(...additionalSchema);
	const fullTitle = /\bFastCRM\s*$/.test(title) ? title : `${title} | ${SITE_NAME}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Helmet, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("title", { children: fullTitle }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			name: "description",
			content: description
		}),
		noIndex && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			name: "robots",
			content: "noindex, nofollow"
		}),
		canonical && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("link", {
			rel: "canonical",
			href: canonical
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			property: "og:title",
			content: title
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			property: "og:description",
			content: description
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			property: "og:image",
			content: ogImage
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			property: "og:type",
			content: "website"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			property: "og:site_name",
			content: SITE_NAME
		}),
		canonical && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			property: "og:url",
			content: canonical
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			name: "twitter:card",
			content: "summary_large_image"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			name: "twitter:title",
			content: title
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			name: "twitter:description",
			content: description
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			name: "twitter:image",
			content: ogImage
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("html", { lang: entity?.language || "pt" }),
		entity?.language && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meta", {
			property: "og:locale",
			content: entity.language === "pt" ? "pt_PT" : "en_US"
		}),
		schemas.map((schema, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("script", {
			type: "application/ld+json",
			children: JSON.stringify(schema)
		}, index))
	] });
}
function generateBreadcrumbs(entity) {
	const crumbs = [{
		name: "Início",
		url: "/"
	}];
	crumbs.push({
		name: {
			keyword: "Keywords",
			template: "Templates",
			category: "Categorias",
			tool: "Ferramentas",
			glossary: "Glossário",
			guide: "Guias",
			blog: "Blog",
			profile: "Perfis"
		}[entity.entity_type] || entity.entity_type,
		url: `/${entity.entity_type}s`
	});
	crumbs.push({
		name: entity.title,
		url: `/${entity.entity_type}s/${entity.slug}`
	});
	return crumbs;
}
var navItems = [
	{
		label: "Ferramentas",
		href: "/tools"
	},
	{
		label: "Templates",
		href: "/templates"
	},
	{
		label: "Blog",
		href: "/blog"
	},
	{
		label: "Guias",
		href: "/guides"
	},
	{
		label: "Glossário",
		href: "/glossary"
	}
];
function SEOHeader() {
	const [isOpen, setIsOpen] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
		className: "sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur-sm supports-[backdrop-filter]:bg-background/60",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "container flex h-16 items-center justify-between",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
					to: "/",
					className: "flex items-center gap-2 font-bold text-xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-6 w-6 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "FastCRM" })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					className: "hidden md:flex items-center gap-6",
					children: navItems.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
						to: item.href,
						className: "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
						children: item.label
					}, item.href))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden md:flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
							to: "/login",
							children: "Entrar"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
							to: "/signup",
							children: "Criar Conta Grátis"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
					open: isOpen,
					onOpenChange: setIsOpen,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTrigger, {
						asChild: true,
						className: "md:hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "ghost",
							size: "icon",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "h-5 w-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "sr-only",
								children: "Abrir menu"
							})]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetContent, {
						side: "right",
						className: "w-[280px]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
							className: "flex flex-col gap-4 mt-8",
							children: [
								navItems.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
									to: item.href,
									onClick: () => setIsOpen(false),
									className: "text-lg font-medium text-muted-foreground transition-colors hover:text-foreground",
									children: item.label
								}, item.href)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("hr", { className: "my-4" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									asChild: true,
									className: "w-full",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
										to: "/login",
										onClick: () => setIsOpen(false),
										children: "Entrar"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									asChild: true,
									className: "w-full",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
										to: "/signup",
										onClick: () => setIsOpen(false),
										children: "Criar Conta Grátis"
									})
								})
							]
						})
					})]
				})
			]
		})
	});
}
var DEFAULTS = {
	company_name: "Simples e Divertido, Unipessoal, Lda",
	nif: "509625690",
	address_street: "",
	address_postal_code: "",
	address_city: "Portugal",
	email_general: "online@metodopare.ai",
	email_dpo: "dpo@fastcrm.pt",
	phone: "+351 925 990 747"
};
var DEFAULT_SOCIAL = {
	linkedin_url: "",
	facebook_url: "",
	instagram_url: "",
	twitter_url: ""
};
function usePublicCompanyData() {
	const { data, isLoading } = useQuery({
		queryKey: ["public_company_legal_data"],
		queryFn: async () => {
			const { data, error } = await supabase.from("admin_settings").select("value").eq("key", "company_legal_data").maybeSingle();
			if (error) {
				console.warn("Failed to load company legal data:", error.message);
				return DEFAULTS;
			}
			const val = data?.value;
			if (!val || !val.company_name) return DEFAULTS;
			const filled = Object.fromEntries(Object.entries(val).filter(([, v]) => typeof v === "string" && v.trim() !== ""));
			return {
				...DEFAULTS,
				...filled
			};
		},
		staleTime: 3e5
	});
	const { data: socialData } = useQuery({
		queryKey: ["public_company_social_links"],
		queryFn: async () => {
			const { data, error } = await supabase.from("admin_settings").select("value").eq("key", "company_social_links").maybeSingle();
			if (error) {
				console.warn("Failed to load social links:", error.message);
				return DEFAULT_SOCIAL;
			}
			const val = data?.value;
			return val ? {
				...DEFAULT_SOCIAL,
				...val
			} : DEFAULT_SOCIAL;
		},
		staleTime: 3e5
	});
	const c = data ?? DEFAULTS;
	return {
		company: c,
		fullAddress: [
			c.address_street,
			c.address_postal_code,
			c.address_city
		].filter(Boolean).join(", "),
		socialLinks: socialData ?? DEFAULT_SOCIAL,
		isLoading
	};
}
var footerLinks = {
	produto: [
		{
			label: "Ferramentas",
			href: "/tools"
		},
		{
			label: "Templates",
			href: "/templates"
		},
		{
			label: "Preços",
			href: "/precos"
		},
		{
			label: "Changelog",
			href: "/changelog"
		}
	],
	recursos: [
		{
			label: "Blog",
			href: "/blog"
		},
		{
			label: "Guias",
			href: "/guides"
		},
		{
			label: "Glossário",
			href: "/glossary"
		},
		{
			label: "Comparações",
			href: "/compare"
		}
	],
	categorias: [
		{
			label: "CRM",
			href: "/categories/crm"
		},
		{
			label: "Vendas",
			href: "/categories/vendas"
		},
		{
			label: "Marketing Digital",
			href: "/categories/marketing-digital"
		},
		{
			label: "Automação",
			href: "/categories/automacao"
		},
		{
			label: "SEO",
			href: "/categories/seo"
		},
		{
			label: "E-commerce",
			href: "/categories/ecommerce"
		}
	],
	empresa: [
		{
			label: "Sobre Nós",
			href: "/about"
		},
		{
			label: "Contacto",
			href: "/contact"
		},
		{
			label: "Carreiras",
			href: "/careers"
		},
		{
			label: "Parceiros",
			href: "/partners"
		}
	],
	legal: [
		{
			label: "Termos de Uso",
			href: "/terms"
		},
		{
			label: "Política de Privacidade",
			href: "/privacy"
		},
		{
			label: "Política de Cookies",
			href: "/cookies"
		},
		{
			label: "RGPD",
			href: "/gdpr"
		},
		{
			label: "Eliminação de dados",
			href: "/data-deletion"
		}
	]
};
function SEOFooter() {
	const currentYear = (/* @__PURE__ */ new Date()).getFullYear();
	const { socialLinks } = usePublicCompanyData();
	const socialItems = [
		{
			url: socialLinks.twitter_url,
			label: "Twitter",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
				className: "h-5 w-5",
				fill: "currentColor",
				viewBox: "0 0 24 24",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" })
			})
		},
		{
			url: socialLinks.linkedin_url,
			label: "LinkedIn",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
				className: "h-5 w-5",
				fill: "currentColor",
				viewBox: "0 0 24 24",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" })
			})
		},
		{
			url: socialLinks.facebook_url,
			label: "Facebook",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
				className: "h-5 w-5",
				fill: "currentColor",
				viewBox: "0 0 24 24",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" })
			})
		},
		{
			url: socialLinks.instagram_url,
			label: "Instagram",
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
				className: "h-5 w-5",
				fill: "currentColor",
				viewBox: "0 0 24 24",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" })
			})
		}
	].filter((item) => item.url);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
		className: "border-t bg-muted/30",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "container py-12 md:py-16",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-8 md:grid-cols-2 lg:grid-cols-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
							to: "/",
							className: "flex items-center gap-2 font-bold text-xl mb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-6 w-6 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "FastCRM" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground max-w-xs",
							children: "A plataforma de CRM mais rápida para equipas de vendas modernas. Automatize processos e feche mais negócios."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-semibold mb-4",
						children: "Produto"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "space-y-2",
						children: footerLinks.produto.map((link) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
							to: link.href,
							className: "text-sm text-muted-foreground hover:text-foreground transition-colors",
							children: link.label
						}) }, link.href))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-semibold mb-4",
						children: "Recursos"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "space-y-2",
						children: footerLinks.recursos.map((link) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
							to: link.href,
							className: "text-sm text-muted-foreground hover:text-foreground transition-colors",
							children: link.label
						}) }, link.href))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-semibold mb-4",
						children: "Categorias"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "space-y-2",
						children: footerLinks.categorias.map((link) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
							to: link.href,
							className: "text-sm text-muted-foreground hover:text-foreground transition-colors",
							children: link.label
						}) }, link.href))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-semibold mb-4",
						children: "Legal"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "space-y-2",
						children: footerLinks.legal.map((link) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
							to: link.href,
							className: "text-sm text-muted-foreground hover:text-foreground transition-colors",
							children: link.label
						}) }, link.href))
					})] })
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-12 pt-8 border-t flex flex-col md:flex-row justify-between items-center gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted-foreground",
					children: [
						"© ",
						currentYear,
						" FastCRM. Todos os direitos reservados."
					]
				}), socialItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-4",
					children: socialItems.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: item.url,
						target: "_blank",
						rel: "noopener noreferrer",
						className: "text-muted-foreground hover:text-foreground transition-colors",
						"aria-label": item.label,
						children: item.icon
					}, item.label))
				})]
			})]
		})
	});
}
var TRACK_URL = `https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1/seo-track`;
var ANON_KEY = "sb_publishable_UEsMJCZWZOQmDbX-wNP85g_5_RWWkou";
function getVisitorId() {
	let id = localStorage.getItem("_seo_vid");
	if (!id) {
		id = crypto.randomUUID();
		localStorage.setItem("_seo_vid", id);
	}
	return id;
}
function getSessionId() {
	let id = sessionStorage.getItem("_seo_sid");
	if (!id) {
		id = crypto.randomUUID();
		sessionStorage.setItem("_seo_sid", id);
	}
	return id;
}
function getDeviceType() {
	const w = window.innerWidth;
	if (w < 768) return "mobile";
	if (w < 1024) return "tablet";
	return "desktop";
}
function getUtmParams() {
	const params = new URLSearchParams(window.location.search);
	return {
		utm_source: params.get("utm_source") || void 0,
		utm_medium: params.get("utm_medium") || void 0,
		utm_campaign: params.get("utm_campaign") || void 0
	};
}
var eventBuffer = [];
var flushTimeout = null;
function flushEvents() {
	if (eventBuffer.length === 0) return;
	const batch = [...eventBuffer];
	eventBuffer = [];
	if (flushTimeout) {
		clearTimeout(flushTimeout);
		flushTimeout = null;
	}
	fetch(TRACK_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			apikey: ANON_KEY
		},
		body: JSON.stringify(batch),
		keepalive: true,
		credentials: "omit"
	}).catch(() => {});
}
function queueEvent(event) {
	eventBuffer.push(event);
	if (eventBuffer.length >= 10) flushEvents();
	else if (!flushTimeout) flushTimeout = setTimeout(flushEvents, 3e3);
}
/**
* UX tracker hook for public-facing pages.
* Captures: page_view, scroll_depth, cta_click, rage_click, dead_click, error_shown
*/
function useSeoUxTracker(options) {
	const { workspaceId, entityId, pageType, enabled = true } = options;
	const rageClickMap = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	const scrollMilestones = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const maxScroll = (0, import_react.useRef)(0);
	const basePayload = (0, import_react.useCallback)(() => ({
		workspace_id: workspaceId,
		entity_id: entityId,
		visitor_id: getVisitorId(),
		session_id: getSessionId(),
		page_url: window.location.pathname,
		page_type: pageType,
		device_type: getDeviceType(),
		referrer: document.referrer || void 0,
		...getUtmParams()
	}), [
		workspaceId,
		entityId,
		pageType
	]);
	const trackEvent = (0, import_react.useCallback)((event) => {
		if (!enabled) return;
		queueEvent({
			...basePayload(),
			...event
		});
	}, [enabled, basePayload]);
	(0, import_react.useEffect)(() => {
		if (!enabled) return;
		trackEvent({ event_type: "page_view" });
	}, [enabled, trackEvent]);
	(0, import_react.useEffect)(() => {
		if (!enabled) return;
		const milestones = [
			25,
			50,
			75,
			100
		];
		const handler = () => {
			const scrollTop = window.scrollY;
			const docHeight = document.documentElement.scrollHeight - window.innerHeight;
			if (docHeight <= 0) return;
			const pct = Math.round(scrollTop / docHeight * 100);
			maxScroll.current = Math.max(maxScroll.current, pct);
			for (const m of milestones) if (pct >= m && !scrollMilestones.current.has(m)) {
				scrollMilestones.current.add(m);
				trackEvent({
					event_type: "scroll_depth",
					event_data: { depth: m }
				});
			}
		};
		window.addEventListener("scroll", handler, { passive: true });
		return () => window.removeEventListener("scroll", handler);
	}, [enabled, trackEvent]);
	(0, import_react.useEffect)(() => {
		if (!enabled) return;
		const handler = (e) => {
			const key = `${Math.round(e.clientX / 50)}-${Math.round(e.clientY / 50)}`;
			const now = Date.now();
			const entry = rageClickMap.current.get(key);
			if (entry && now - entry.lastTime < 1e3) {
				entry.count++;
				entry.lastTime = now;
				if (entry.count === 3) {
					const target = e.target;
					trackEvent({
						event_type: "rage_click",
						event_data: {
							x: e.clientX,
							y: e.clientY,
							target_tag: target.tagName,
							target_text: target.textContent?.slice(0, 50)
						}
					});
				}
			} else rageClickMap.current.set(key, {
				count: 1,
				lastTime: now
			});
			const target = e.target;
			if (!target.closest("a, button, input, select, textarea, [role='button'], [onclick]") && target.textContent?.trim()) trackEvent({
				event_type: "dead_click",
				event_data: {
					target_tag: target.tagName,
					target_text: target.textContent?.slice(0, 50)
				}
			});
		};
		document.addEventListener("click", handler);
		return () => document.removeEventListener("click", handler);
	}, [enabled, trackEvent]);
	(0, import_react.useEffect)(() => {
		if (!enabled) return;
		const handler = (e) => {
			trackEvent({
				event_type: "error_shown",
				event_data: {
					message: e.message?.slice(0, 200),
					filename: e.filename,
					lineno: e.lineno
				}
			});
		};
		window.addEventListener("error", handler);
		return () => window.removeEventListener("error", handler);
	}, [enabled, trackEvent]);
	(0, import_react.useEffect)(() => {
		if (!enabled) return;
		const handler = () => {
			if (maxScroll.current < 75 && maxScroll.current > 0) queueEvent({
				...basePayload(),
				event_type: "scroll_abandon",
				event_data: { max_depth: maxScroll.current }
			});
			flushEvents();
		};
		window.addEventListener("beforeunload", handler);
		return () => window.removeEventListener("beforeunload", handler);
	}, [enabled, basePayload]);
	return {
		trackEvent,
		trackCtaClick: (0, import_react.useCallback)((placement, ctaText) => {
			trackEvent({
				event_type: "cta_click",
				event_data: {
					placement,
					cta_text: ctaText
				}
			});
		}, [trackEvent]),
		trackEmptyState: (0, import_react.useCallback)((section) => {
			trackEvent({
				event_type: "empty_state",
				event_data: { section }
			});
		}, [trackEvent])
	};
}
function getPageTypeFromPath(pathname) {
	return pathname.split("/").filter(Boolean)[0] || "home";
}
function SEOPublicLayout({ children }) {
	useSeoUxTracker({
		pageType: getPageTypeFromPath(useLocation$1().pathname),
		enabled: true
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen flex flex-col bg-background",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOHeader, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex-1",
				children
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SEOFooter, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GDPRBanner, {})
		]
	});
}
//#endregion
export { useSeoUxTracker as a, usePublicCompanyData as i, SEOPublicLayout as n, generateBreadcrumbs as r, SEOHead as t };
