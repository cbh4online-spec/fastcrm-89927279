import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { c as ClientOnly, o as useRouter } from "../_libs/@tanstack/react-router~server-CjQQnes2~router-o0t_-tPG~_id-CY_VH2KC~_id-BfNhHtyT~_id-~j6ftar7h+[...].mjs";
import { t as Link } from "../_libs/@tanstack/react-router~router-o0t_-tPG~_id-CY_VH2KC~_id-BfNhHtyT~_id-CYW4YR4l~_id-BTW~hp0e2soz+[...].mjs";
import { a as createFileRoute, i as lazyRouteComponent, n as HeadContent, o as createRootRouteWithContext, r as createRouter, t as Scripts } from "../_libs/@tanstack/react-router~router-o0t_-tPG+[...].mjs";
import { t as createClient } from "../_libs/supabase__supabase-js.mjs";
import { t as QueryClient } from "../_libs/tanstack__query-core4.mjs";
import { n as shortStoreRewrite } from "./storeShortPath-BjoYgjUT.mjs";
import { n as markChunkRecoverySuccessful, r as recoverFromChunkError, t as isChunkLoadError } from "./chunkRecovery-D7xbsMWj.mjs";
import { a as number, c as uuid, i as boolean, l as datetime, n as _undefined, o as object, r as array, s as string, t as _enum } from "../_libs/zod2.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/router-o0t_-tPG.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Conteúdo estático para crawlers que não executam JavaScript (antes vivia em index.html,
* dentro de #root). É servido no HTML inicial e retirado assim que a aplicação arranca.
*/
var SEO_FALLBACK_HTML = `<header>
  <h1>FastCRM — CRM com Inteligência Artificial para Equipas de Vendas em Portugal</h1>
  <p>
    FastCRM é a plataforma portuguesa de CRM com IA que ajuda PMEs e equipas comerciais
    a gerir leads, contactos, oportunidades e pipeline de vendas, automatizar comunicação
    multicanal (WhatsApp, Email, SMS, Voz) e fechar mais negócios. Solução completa para
    vendas B2B e B2C, gestão de propostas, faturação, cobranças, marketing automation,
    loja online, marketplace C2C e portal B2B.
  </p>
</header>

<nav aria-label="Páginas principais">
  <ul>
    <li><a href="/">Início</a></li>
    <li><a href="/funcionalidades">Funcionalidades</a></li>
    <li><a href="/precos">Preços e Planos</a></li>
    <li><a href="/casos">Casos de Sucesso</a></li>
    <li><a href="/sobre">Sobre Nós</a></li>
    <li><a href="/contacto">Contacto</a></li>
    <li><a href="/auth">Entrar / Criar Conta</a></li>
  </ul>
</nav>

<section>
  <h2>Funcionalidades Principais</h2>
  <ul>
    <li><strong>CRM Inteligente:</strong> Gestão de leads, contactos, empresas, oportunidades e pipeline visual.</li>
    <li><strong>WhatsApp Pro:</strong> Inbox unificada, campanhas, sequências, bot, templates e analytics WhatsApp Business.</li>
    <li><strong>IA Generativa:</strong> Assistentes de vendas, copilot CEO, sugestões de próximas ações, autofill de atributos.</li>
    <li><strong>Automações:</strong> Workflows multicanal, sequências de cobrança, follow-ups automáticos, lifecycle.</li>
    <li><strong>Vendas &amp; Faturação:</strong> Propostas, encomendas, faturas, pagamentos, integração InvoiceXpress.</li>
    <li><strong>Marketing:</strong> Email campaigns, funis, landing pages, ebooks, SEO, formulários, Instagram.</li>
    <li><strong>Compras:</strong> Fornecedores, encomendas, RFQs, recepções, importação de preços e produtos.</li>
    <li><strong>Loja Online &amp; Marketplace:</strong> E-commerce B2C, marketplace C2C, portal B2B com pricing customizado.</li>
    <li><strong>Recursos Humanos:</strong> Colaboradores, departamentos, recrutamento, férias, onboarding.</li>
    <li><strong>Suporte:</strong> Helpdesk, tickets, knowledge base com RAG vetorial, customer success.</li>
    <li><strong>Performance:</strong> Gamificação, leaderboards, desafios, modo TV para equipas de vendas.</li>
    <li><strong>Conformidade PT:</strong> NIF, IVA, faturação certificada, RGPD, Lei Omnibus.</li>
  </ul>
</section>

<section>
  <h2>Planos Disponíveis</h2>
  <ul>
    <li><strong>FASTCRM START</strong> — 19 €/utilizador/mês + 39 €/mês por empresa. CRM completo, pipeline, WhatsApp Pro e automações.</li>
    <li><strong>FASTCRM GROW</strong> — 19 €/utilizador/mês + 99 €/mês por empresa. IA comercial, propostas e faturação certificada, marketing.</li>
    <li><strong>FASTCRM PRO</strong> — 29 €/utilizador/mês + 199 €/mês por empresa. Todos os módulos, incluindo loja online, portal B2B e marketplace C2C.</li>
    <li><strong>ENTERPRISE</strong> — sob consulta. SLA dedicado, integrações à medida, SSO e auditoria avançada.</li>

  </ul>
</section>

<section>
  <h2>Para Quem É o FastCRM</h2>
  <p>
    PMEs portuguesas, equipas de vendas B2B e B2C, agências, e-commerce, consultoras,
    empresas de serviços, distribuidores, retalho, formação, saúde e qualquer organização
    que precise centralizar relação com clientes, automatizar comunicação e medir performance comercial.
  </p>
</section>

<footer>
  <p>FastCRM © Método Pare. Lisboa, Portugal. CRM com IA construído para o mercado português.</p>
</footer>`;
var HIDDEN_STYLE = {
	position: "absolute",
	width: 1,
	height: 1,
	padding: 0,
	margin: -1,
	overflow: "hidden",
	clip: "rect(0,0,0,0)",
	whiteSpace: "nowrap",
	border: 0
};
function SeoFallback() {
	const [mounted, setMounted] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setMounted(true), []);
	if (mounted) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		id: "root",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			style: HIDDEN_STYLE,
			"aria-hidden": "true",
			dangerouslySetInnerHTML: { __html: SEO_FALLBACK_HTML }
		})
	});
}
function reportLovableError(error, context = {}) {
	if (typeof window === "undefined") return;
	window.__lovableEvents?.captureException?.(error, {
		source: "react_error_boundary",
		route: window.location.pathname,
		...context
	}, {
		mechanism: "react_error_boundary",
		handled: false,
		severity: "error"
	});
	const stack = error instanceof Error ? error.stack : void 0;
	window.__lovableReportRuntimeError?.({
		message: describeThrown(error),
		...stack !== void 0 && { stack },
		filename: window.location.pathname
	});
}
var MAX_SERIALIZED_LENGTH = 2e3;
function describeThrown(error) {
	if (error instanceof Response) return `Response ${error.status}${error.url ? ` at ${error.url}` : ""}`;
	if (error instanceof Error) return error.message;
	if (typeof error === "string") return error;
	const { message } = error ?? {};
	if (typeof message === "string" && message.length > 0) return message;
	try {
		return JSON.stringify(error)?.slice(0, MAX_SERIALIZED_LENGTH) ?? String(error);
	} catch {
		return String(error);
	}
}
var styles_default = "/assets/styles-6ofvWE3S.css";
var SITE_DESCRIPTION = "Gerencie clientes, automatize vendas e feche mais negócios com o FastCRM. CRM inteligente com IA para PMEs portuguesas. Comece grátis hoje.";
var SOFTWARE_APPLICATION_JSON_LD = "{\n  \"@context\": \"https://schema.org\",\n  \"@type\": \"SoftwareApplication\",\n  \"name\": \"FastCRM\",\n  \"applicationCategory\": \"BusinessApplication\",\n  \"operatingSystem\": \"Web\",\n  \"url\": \"https://fastcrm.metodopare.ai/\",\n  \"description\": \"CRM inteligente com IA para equipas de vendas. Gerencie clientes, automatize vendas e feche mais negócios.\",\n  \"image\": \"https://fastcrm.metodopare.ai/og-image.png\",\n  \"author\": {\n    \"@type\": \"Organization\",\n    \"name\": \"FastCRM\",\n    \"url\": \"https://fastcrm.metodopare.ai/\"\n  },\n  \"offers\": [\n    {\n      \"@type\": \"Offer\",\n      \"name\": \"FASTCRM START\",\n      \"price\": \"19\",\n      \"priceCurrency\": \"EUR\",\n      \"description\": \"19 €/utilizador/mês + 39 €/mês por empresa — CRM completo, pipeline, WhatsApp Pro e automações\"\n    },\n    {\n      \"@type\": \"Offer\",\n      \"name\": \"FASTCRM GROW\",\n      \"price\": \"19\",\n      \"priceCurrency\": \"EUR\",\n      \"description\": \"19 €/utilizador/mês + 99 €/mês por empresa — tudo do Start + IA comercial, propostas e faturação certificada, marketing\"\n    },\n    {\n      \"@type\": \"Offer\",\n      \"name\": \"FASTCRM PRO\",\n      \"price\": \"29\",\n      \"priceCurrency\": \"EUR\",\n      \"description\": \"29 €/utilizador/mês + 199 €/mês por empresa — todos os módulos: loja online, portal B2B, marketplace C2C, suporte, RH\"\n    }\n  ]\n}";
var GA_CONSENT_SCRIPT = "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });\nwindow.__fcLoadGA = function () {\n  if (window.__fcGALoaded) return;\n  window.__fcGALoaded = true;\n  gtag('consent', 'update', { analytics_storage: 'granted' });\n  var s = document.createElement('script');\n  s.async = true;\n  s.src = 'https://www.googletagmanager.com/gtag/js?id=G-RD0F71RQ18';\n  document.head.appendChild(s);\n  gtag('js', new Date());\n  gtag('config', 'G-RD0F71RQ18');\n};\ntry {\n  var m = /^\\/store\\/([^/]+)/.exec(location.pathname);\n  var r = document.querySelector('meta[name=\"store-root\"]');\n  if (!m && r && r.content) m = ['', r.content];\n  var c = JSON.parse(localStorage.getItem('store_cookie_consent' + (m ? ':' + m[1] : '')) || 'null');\n  var p = /^(www\\.)?fastcrm\\.metodopare\\.ai$|^localhost$|^127\\.0\\.0\\.1$|id-preview|lovableproject\\.com$|lovable\\.app$/.test(location.hostname);\n  if ((m || p) && c && c.analytics) window.__fcLoadGA();\n} catch (e) {}";
var PageLoader = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: "flex items-center justify-center min-h-screen",
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "animate-spin rounded-full h-8 w-8 border-b-2 border-primary" })
});
var Route$714 = createRootRouteWithContext()({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=1.0, user-scalable=no"
			},
			{
				name: "apple-mobile-web-app-capable",
				content: "yes"
			},
			{
				name: "apple-mobile-web-app-status-bar-style",
				content: "default"
			},
			{
				name: "apple-mobile-web-app-title",
				content: "FastCRM"
			},
			{
				name: "mobile-web-app-capable",
				content: "yes"
			},
			{
				name: "theme-color",
				content: "#0A6CFF",
				media: "(prefers-color-scheme: light)"
			},
			{
				name: "theme-color",
				content: "#0B1D34",
				media: "(prefers-color-scheme: dark)"
			},
			{ title: "FastCRM — CRM com IA para Equipas de Vendas em Portugal" },
			{
				name: "description",
				content: SITE_DESCRIPTION
			},
			{
				name: "build-version",
				content: "2026-03-13T21:30:00Z"
			},
			{
				name: "author",
				content: "FastCRM"
			},
			{
				name: "keywords",
				content: "CRM Portugal, software CRM, CRM com IA, gestão de clientes, pipeline de vendas"
			},
			{
				name: "robots",
				content: "index, follow"
			},
			{
				property: "og:type",
				content: "website"
			},
			{
				property: "og:url",
				content: "https://fastcrm.metodopare.ai/"
			},
			{
				property: "og:title",
				content: "FastCRM — CRM com IA para Equipas de Vendas"
			},
			{
				property: "og:description",
				content: SITE_DESCRIPTION
			},
			{
				property: "og:image",
				content: "https://fastcrm.metodopare.ai/og/og-home.jpg"
			},
			{
				property: "og:image:width",
				content: "1200"
			},
			{
				property: "og:image:height",
				content: "630"
			},
			{
				property: "og:locale",
				content: "pt_PT"
			},
			{
				property: "og:site_name",
				content: "FastCRM"
			},
			{
				name: "twitter:card",
				content: "summary_large_image"
			},
			{
				name: "twitter:site",
				content: "@FastCRM"
			},
			{
				name: "twitter:title",
				content: "FastCRM — CRM com IA para Equipas de Vendas"
			},
			{
				name: "twitter:description",
				content: SITE_DESCRIPTION
			},
			{
				name: "twitter:image",
				content: "https://fastcrm.metodopare.ai/og/og-home.jpg"
			}
		],
		links: [
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "manifest",
				href: "/manifest.webmanifest"
			},
			{
				rel: "icon",
				href: "/favicon-48.png",
				type: "image/png",
				sizes: "48x48"
			},
			{
				rel: "apple-touch-icon",
				href: "/favicon-192.png"
			},
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&display=swap"
			}
		],
		scripts: [{
			type: "application/ld+json",
			children: SOFTWARE_APPLICATION_JSON_LD
		}, { children: GA_CONSENT_SCRIPT }]
	}),
	shellComponent: RootShell,
	component: RootComponent,
	notFoundComponent: NotFoundComponent,
	errorComponent: RootErrorComponent
});
function RootShell({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "pt",
		suppressHydrationWarning: true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SeoFallback, {}),
			children,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})
		] })]
	});
}
function RootComponent() {
	(0, import_react.useEffect)(() => {
		const onError = (e) => {
			if (isChunkLoadError(e.error ?? e.message)) recoverFromChunkError();
		};
		const onRejection = (e) => {
			if (isChunkLoadError(e.reason)) recoverFromChunkError();
		};
		window.addEventListener("error", onError);
		window.addEventListener("unhandledrejection", onRejection);
		if (document.readyState === "complete") markChunkRecoverySuccessful();
		else window.addEventListener("load", markChunkRecoverySuccessful, { once: true });
		return () => {
			window.removeEventListener("error", onError);
			window.removeEventListener("unhandledrejection", onRejection);
			window.removeEventListener("load", markChunkRecoverySuccessful);
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClientOnly, { fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageLoader, {}) });
}
function NotFoundComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-muted px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mb-4 text-6xl font-bold text-primary",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-6 text-xl font-medium text-foreground",
					children: "Página não encontrada"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground",
					children: "Página Inicial"
				})
			]
		})
	});
}
function RootErrorComponent({ error, reset }) {
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		console.error(error);
		reportLovableError(error, { boundary: "tanstack_root_error_component" });
	}, [error]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl font-semibold tracking-tight text-foreground",
					children: "This page didn't load"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "Algo correu mal do nosso lado. Pode tentar de novo ou voltar ao início."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap items-center justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							router.invalidate();
							reset();
						},
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Try again"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: "/",
						className: "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
						children: "Go home"
					})]
				})
			]
		})
	});
}
var $$splitComponentImporter$706 = () => import("./routes-hvmh_xm3.mjs");
var Route$713 = createFileRoute("/")({ component: lazyRouteComponent($$splitComponentImporter$706, "component") });
var $$splitComponentImporter$705 = () => import("./route-BGWHUUf_.mjs");
var Route$712 = createFileRoute("/_crm")({ component: lazyRouteComponent($$splitComponentImporter$705, "component") });
var $$splitComponentImporter$704 = () => import("./route-Da9x4vhY.mjs");
var Route$711 = createFileRoute("/_marketing")({ component: lazyRouteComponent($$splitComponentImporter$704, "component") });
var $$splitComponentImporter$703 = () => import("./route-BgoQMeMZ.mjs");
var Route$710 = createFileRoute("/client")({ component: lazyRouteComponent($$splitComponentImporter$703, "component") });
var $$splitComponentImporter$702 = () => import("./route-BTof7R26.mjs");
var Route$709 = createFileRoute("/partner")({ component: lazyRouteComponent($$splitComponentImporter$702, "component") });
var $$splitComponentImporter$701 = () => import("./route-rE-vCIeK.mjs");
var Route$708 = createFileRoute("/store")({ component: lazyRouteComponent($$splitComponentImporter$701, "component") });
var $$splitComponentImporter$700 = () => import("../_-tbtGBibc.mjs");
var Route$707 = createFileRoute("/_crm/$")({ component: lazyRouteComponent($$splitComponentImporter$700, "component") });
var $$splitComponentImporter$699 = () => import("./a-quem-ligar-CvMDuBzi.mjs");
var Route$706 = createFileRoute("/a-quem-ligar/")({ component: lazyRouteComponent($$splitComponentImporter$699, "component") });
var $$splitComponentImporter$698 = () => import("./builder-DKbFBMqH.mjs");
var Route$705 = createFileRoute("/builder/")({ component: lazyRouteComponent($$splitComponentImporter$698, "component") });
var $$splitComponentImporter$697 = () => import("./cases-xJcTGstu.mjs");
var Route$704 = createFileRoute("/cases/")({ component: lazyRouteComponent($$splitComponentImporter$697, "component") });
var $$splitComponentImporter$696 = () => import("./client-C4H0CG57.mjs");
var Route$703 = createFileRoute("/client/")({ component: lazyRouteComponent($$splitComponentImporter$696, "component") });
var $$splitComponentImporter$695 = () => import("../_-D9y3V6GB.mjs");
var Route$702 = createFileRoute("/client/$")({ component: lazyRouteComponent($$splitComponentImporter$695, "component") });
var $$splitComponentImporter$694 = () => import("./route--y552jaB.mjs");
var Route$701 = createFileRoute("/club/fastclub")({ component: lazyRouteComponent($$splitComponentImporter$694, "component") });
var $$splitComponentImporter$693 = () => import("./consentimento-whatsapp-uMuYLl-i.mjs");
var Route$700 = createFileRoute("/consentimento-whatsapp/")({ component: lazyRouteComponent($$splitComponentImporter$693, "component") });
var $$splitComponentImporter$692 = () => import("./dashboards-DfVIXomJ.mjs");
var Route$699 = createFileRoute("/dashboards/")({ component: lazyRouteComponent($$splitComponentImporter$692, "component") });
var $$splitComponentImporter$691 = () => import("../_-DMAAFQQe.mjs");
var Route$698 = createFileRoute("/dashboards/$")({ component: lazyRouteComponent($$splitComponentImporter$691, "component") });
var $$splitComponentImporter$690 = () => import("./fastclub-r-UHG7Kw.mjs");
var Route$697 = createFileRoute("/fastclub/")({ component: lazyRouteComponent($$splitComponentImporter$690, "component") });
var $$splitComponentImporter$689 = () => import("./fastcrm-BG5XinJI.mjs");
var Route$696 = createFileRoute("/fastcrm/")({ component: lazyRouteComponent($$splitComponentImporter$689, "component") });
var $$splitComponentImporter$688 = () => import("./install-CiXpm3I_.mjs");
var Route$695 = createFileRoute("/install/")({ component: lazyRouteComponent($$splitComponentImporter$688, "component") });
var $$splitComponentImporter$687 = () => import("./marketplace-DhDUnmaE.mjs");
var Route$694 = createFileRoute("/marketplace/")({ component: lazyRouteComponent($$splitComponentImporter$687, "component") });
var $$splitComponentImporter$686 = () => import("./metodo-pare-3OikxQF4.mjs");
var Route$693 = createFileRoute("/metodo-pare/")({ component: lazyRouteComponent($$splitComponentImporter$686, "component") });
var $$splitComponentImporter$685 = () => import("./partner-9a0u1Zc5.mjs");
var Route$692 = createFileRoute("/partner/")({ component: lazyRouteComponent($$splitComponentImporter$685, "component") });
var $$splitComponentImporter$684 = () => import("../_-v_6JE6jg.mjs");
var Route$691 = createFileRoute("/partner/$")({ component: lazyRouteComponent($$splitComponentImporter$684, "component") });
var $$splitComponentImporter$683 = () => import("./route-Bamp3awH.mjs");
var Route$690 = createFileRoute("/partner/_protected")({ component: lazyRouteComponent($$splitComponentImporter$683, "component") });
var $$splitComponentImporter$682 = () => import("./route-CH2fXZBn.mjs");
var Route$689 = createFileRoute("/store/$workspaceSlug")({ component: lazyRouteComponent($$splitComponentImporter$682, "component") });
var $$splitComponentImporter$681 = () => import("../_slug-B5jmBeWE.mjs");
var Route$688 = createFileRoute("/_crm/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$681, "component") });
var $$splitComponentImporter$680 = () => import("./affiliates-CeLxlmjG.mjs");
var Route$687 = createFileRoute("/_crm/affiliates/")({ component: lazyRouteComponent($$splitComponentImporter$680, "component") });
var $$splitComponentImporter$679 = () => import("./agencias-DudsSPrU.mjs");
var Route$686 = createFileRoute("/_crm/agencias/")({ component: lazyRouteComponent($$splitComponentImporter$679, "component") });
var $$splitComponentImporter$678 = () => import("./auth-CaEtvrsj.mjs");
var Route$685 = createFileRoute("/_crm/auth/")({ component: lazyRouteComponent($$splitComponentImporter$678, "component") });
var $$splitComponentImporter$677 = () => import("./blog-DVNuayaS.mjs");
var Route$684 = createFileRoute("/_crm/blog/")({ component: lazyRouteComponent($$splitComponentImporter$677, "component") });
var $$splitComponentImporter$676 = () => import("./categories-CQZcuUVQ.mjs");
var Route$683 = createFileRoute("/_crm/categories/")({ component: lazyRouteComponent($$splitComponentImporter$676, "component") });
var $$splitComponentImporter$675 = () => import("./changelog-C99m2ju-.mjs");
var Route$682 = createFileRoute("/_crm/changelog/")({ component: lazyRouteComponent($$splitComponentImporter$675, "component") });
var $$splitComponentImporter$674 = () => import("./clinicas-D38TgBZG.mjs");
var Route$681 = createFileRoute("/_crm/clinicas/")({ component: lazyRouteComponent($$splitComponentImporter$674, "component") });
var $$splitComponentImporter$673 = () => import("./command-center-CbUxUJ20.mjs");
var Route$680 = createFileRoute("/_crm/command-center/")({ component: lazyRouteComponent($$splitComponentImporter$673, "component") });
var $$splitComponentImporter$672 = () => import("./compare-BXmx5rS1.mjs");
var Route$679 = createFileRoute("/_crm/compare/")({ component: lazyRouteComponent($$splitComponentImporter$672, "component") });
var $$splitComponentImporter$671 = () => import("./condominios-CZh-VrD0.mjs");
var Route$678 = createFileRoute("/_crm/condominios/")({ component: lazyRouteComponent($$splitComponentImporter$671, "component") });
var $$splitComponentImporter$670 = () => import("./cookies-mCrkrRpL.mjs");
var Route$677 = createFileRoute("/_crm/cookies/")({ component: lazyRouteComponent($$splitComponentImporter$670, "component") });
var $$splitComponentImporter$669 = () => import("./dashboard-BhRM5wrf.mjs");
var Route$676 = createFileRoute("/_crm/dashboard/")({ component: lazyRouteComponent($$splitComponentImporter$669, "component") });
var $$splitComponentImporter$668 = () => import("./data-deletion-BPpxlh0N.mjs");
var Route$675 = createFileRoute("/_crm/data-deletion/")({ component: lazyRouteComponent($$splitComponentImporter$668, "component") });
var $$splitComponentImporter$667 = () => import("./empresas-BxhVwsO5.mjs");
var Route$674 = createFileRoute("/_crm/empresas/")({ component: lazyRouteComponent($$splitComponentImporter$667, "component") });
var $$splitComponentImporter$666 = () => import("./event-rsvp-n-9cdx9m.mjs");
var Route$673 = createFileRoute("/_crm/event-rsvp/")({ component: lazyRouteComponent($$splitComponentImporter$666, "component") });
var $$splitComponentImporter$665 = () => import("./fastcrm-whatsapp-sales-R_gfqbiG.mjs");
var Route$672 = createFileRoute("/_crm/fastcrm-whatsapp-sales/")({ component: lazyRouteComponent($$splitComponentImporter$665, "component") });
var $$splitComponentImporter$664 = () => import("./forgot-password-DKIsnfxz.mjs");
var Route$671 = createFileRoute("/_crm/forgot-password/")({ component: lazyRouteComponent($$splitComponentImporter$664, "component") });
var $$splitComponentImporter$663 = () => import("./formacao-CAjKKM64.mjs");
var Route$670 = createFileRoute("/_crm/formacao/")({ component: lazyRouteComponent($$splitComponentImporter$663, "component") });
var $$splitComponentImporter$662 = () => import("./gdpr-BR82dHQu.mjs");
var Route$669 = createFileRoute("/_crm/gdpr/")({ component: lazyRouteComponent($$splitComponentImporter$662, "component") });
var $$splitComponentImporter$661 = () => import("./glossary-D2kUZDQJ.mjs");
var Route$668 = createFileRoute("/_crm/glossary/")({ component: lazyRouteComponent($$splitComponentImporter$661, "component") });
var $$splitComponentImporter$660 = () => import("./guides-Bpx64NfU.mjs");
var Route$667 = createFileRoute("/_crm/guides/")({ component: lazyRouteComponent($$splitComponentImporter$660, "component") });
var $$splitComponentImporter$659 = () => import("./imobiliarias-CogpsJgp.mjs");
var Route$666 = createFileRoute("/_crm/imobiliarias/")({ component: lazyRouteComponent($$splitComponentImporter$659, "component") });
var $$splitComponentImporter$658 = () => import("./keywords-CdmuDm4O.mjs");
var Route$665 = createFileRoute("/_crm/keywords/")({ component: lazyRouteComponent($$splitComponentImporter$658, "component") });
var $$splitComponentImporter$657 = () => import("./login-BSdCUWmS.mjs");
var Route$664 = createFileRoute("/_crm/login/")({ component: lazyRouteComponent($$splitComponentImporter$657, "component") });
var $$splitComponentImporter$656 = () => import("./messages-c7FM7_A6.mjs");
var Route$663 = createFileRoute("/_crm/messages/")({ component: lazyRouteComponent($$splitComponentImporter$656, "component") });
var $$splitComponentImporter$655 = () => import("./objects-srK-SHuD.mjs");
var Route$662 = createFileRoute("/_crm/objects/")({ component: lazyRouteComponent($$splitComponentImporter$655, "component") });
var $$splitComponentImporter$654 = () => import("./onboarding-BUz0eU1r.mjs");
var Route$661 = createFileRoute("/_crm/onboarding/")({ component: lazyRouteComponent($$splitComponentImporter$654, "component") });
var $$splitComponentImporter$653 = () => import("./pricing-yNy6b5eU.mjs");
/** /pricing foi substituída por /precos; mantém ?ref= dos afiliados e o #. */
var Route$660 = createFileRoute("/_crm/pricing/")({ component: lazyRouteComponent($$splitComponentImporter$653, "component") });
var $$splitComponentImporter$652 = () => import("./privacy-svM1nqpS.mjs");
var Route$659 = createFileRoute("/_crm/privacy/")({ component: lazyRouteComponent($$splitComponentImporter$652, "component") });
var $$splitComponentImporter$651 = () => import("./reset-password-n8XbO1Kt.mjs");
var Route$658 = createFileRoute("/_crm/reset-password/")({ component: lazyRouteComponent($$splitComponentImporter$651, "component") });
var $$splitComponentImporter$650 = () => import("./settings-B1Knhdp3.mjs");
var Route$657 = createFileRoute("/_crm/settings/")({ component: lazyRouteComponent($$splitComponentImporter$650, "component") });
var $$splitComponentImporter$649 = () => import("./signup-CP5HILuK.mjs");
var Route$656 = createFileRoute("/_crm/signup/")({ component: lazyRouteComponent($$splitComponentImporter$649, "component") });
var $$splitComponentImporter$648 = () => import("./super-admin-v2-Crhm-g3T.mjs");
var Route$655 = createFileRoute("/_crm/super-admin-v2/")({ component: lazyRouteComponent($$splitComponentImporter$648, "component") });
var $$splitComponentImporter$647 = () => import("../_-DGak01v3.mjs");
var Route$654 = createFileRoute("/_crm/super-admin-v2/$")({ component: lazyRouteComponent($$splitComponentImporter$647, "component") });
var $$splitComponentImporter$646 = () => import("./super-admin-qqENBYvn.mjs");
var Route$653 = createFileRoute("/_crm/super-admin/")({ component: lazyRouteComponent($$splitComponentImporter$646, "component") });
var $$splitComponentImporter$645 = () => import("./templates-CPLocgdH.mjs");
var Route$652 = createFileRoute("/_crm/templates/")({ component: lazyRouteComponent($$splitComponentImporter$645, "component") });
var $$splitComponentImporter$644 = () => import("./terms-D9BoHd1G.mjs");
var Route$651 = createFileRoute("/_crm/terms/")({ component: lazyRouteComponent($$splitComponentImporter$644, "component") });
var $$splitComponentImporter$643 = () => import("./tools-d_Hh8S-C.mjs");
var Route$650 = createFileRoute("/_crm/tools/")({ component: lazyRouteComponent($$splitComponentImporter$643, "component") });
var $$splitComponentImporter$642 = () => import("./unsubscribe-CZZ26fIs.mjs");
var Route$649 = createFileRoute("/_crm/unsubscribe/")({ component: lazyRouteComponent($$splitComponentImporter$642, "component") });
var $$splitComponentImporter$641 = () => import("./casos-Ds7IKHQw.mjs");
var Route$648 = createFileRoute("/_marketing/casos/")({ component: lazyRouteComponent($$splitComponentImporter$641, "component") });
var $$splitComponentImporter$640 = () => import("./contacto-DLqZzyPk.mjs");
var Route$647 = createFileRoute("/_marketing/contacto/")({ component: lazyRouteComponent($$splitComponentImporter$640, "component") });
var $$splitComponentImporter$639 = () => import("./funcionalidades-Bumri8oe.mjs");
var Route$646 = createFileRoute("/_marketing/funcionalidades/")({ component: lazyRouteComponent($$splitComponentImporter$639, "component") });
var $$splitComponentImporter$638 = () => import("./precos-BIuBy9wn.mjs");
var Route$645 = createFileRoute("/_marketing/precos/")({ component: lazyRouteComponent($$splitComponentImporter$638, "component") });
var $$splitComponentImporter$637 = () => import("./sobre-DRJkOpvC.mjs");
var Route$644 = createFileRoute("/_marketing/sobre/")({ component: lazyRouteComponent($$splitComponentImporter$637, "component") });
var Route$643 = createFileRoute("/api/public/academy-lead-intake")({ server: { handlers: { POST: async ({ request }) => {
	const { handleIntakeRequest } = await import("./leadIntake.server-DfHgZ1Gv.mjs");
	return handleIntakeRequest(request, {
		secret: process.env["ACADEMY_INTAKE_SECRET"],
		getAdmin: async () => (await import("./client.server-KzwUIAkW.mjs")).supabaseAdmin,
		log: (entry) => console.log("[academy-lead-intake]", JSON.stringify(entry))
	});
} } } });
var Route$642 = createFileRoute("/api/public/games-intake")({ server: { handlers: { POST: async ({ request }) => {
	const { handleGamesIntakeRequest } = await import("./gamesIntake.server-BKGCFtgj.mjs");
	return handleGamesIntakeRequest(request, {
		secret: process.env["GAMES_INTAKE_SECRET"],
		getAdmin: async () => (await import("./client.server-KzwUIAkW.mjs")).supabaseAdmin,
		log: (entry) => console.log("[games-intake]", JSON.stringify(entry))
	});
} } } });
var API_VERSION = "1";
var FLOORS = Object.values(/* @__PURE__ */ Object.assign({}))[0] ?? {};
var NO_MINIMUM = "0.0.0";
var corsHeaders$1 = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "GET, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type, Authorization, API-Version, App-Version, App-Platform, App-Env"
};
function parseVersion(value) {
	if (typeof value !== "string") return null;
	const core = value.split(/[+-]/)[0] ?? "";
	if (!/^\d+(\.\d+){0,2}$/.test(core)) return null;
	const parts = core.split(".").map(Number);
	while (parts.length < 3) parts.push(0);
	return parts;
}
function isOlder(version, minimum) {
	for (let i = 0; i < 3; i++) {
		const x = version[i] ?? 0;
		const y = minimum[i] ?? 0;
		if (x !== y) return x < y;
	}
	return false;
}
function higher(a, b) {
	const left = parseVersion(a);
	const right = parseVersion(b);
	if (!left) return right ? String(b) : void 0;
	if (!right) return String(a);
	return isOlder(left, right) ? String(b) : String(a);
}
function decide(request) {
	const decision = {
		allowed: true,
		updateAvailable: false,
		minimumAppVersion: NO_MINIMUM
	};
	const appVersion = parseVersion(request.headers.get("App-Version"));
	if (!appVersion) return decision;
	const platform = request.headers.get("App-Platform")?.trim().toLowerCase();
	const every = FLOORS["*"];
	const floor = platform ? FLOORS[platform] : void 0;
	const minimum = higher(every?.min, floor?.min);
	decision.minimumAppVersion = minimum ?? NO_MINIMUM;
	const parsedMinimum = parseVersion(minimum);
	if (parsedMinimum && isOlder(appVersion, parsedMinimum)) return {
		...decision,
		allowed: false
	};
	const soft = parseVersion(higher(every?.updateAvailable, floor?.updateAvailable));
	decision.updateAvailable = soft !== null && isOlder(appVersion, soft);
	return decision;
}
var Route$641 = createFileRoute("/api/public/version")({ server: { handlers: {
	OPTIONS: async () => new Response(null, {
		status: 204,
		headers: corsHeaders$1
	}),
	GET: async ({ request }) => {
		const decision = decide(request);
		return decision.allowed ? Response.json({
			allowed: true,
			updateAvailable: decision.updateAvailable
		}, { headers: corsHeaders$1 }) : Response.json({
			allowed: false,
			minimumAppVersion: decision.minimumAppVersion,
			apiVersion: API_VERSION
		}, {
			status: 426,
			headers: corsHeaders$1
		});
	}
} } });
var $$splitComponentImporter$636 = () => import("../_shortCode-Dtz3Ze1p.mjs");
var Route$640 = createFileRoute("/b/$shortCode/")({ component: lazyRouteComponent($$splitComponentImporter$636, "component") });
var $$splitComponentImporter$635 = () => import("../_slug-BLAdn2C6.mjs");
var Route$639 = createFileRoute("/book/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$635, "component") });
var $$splitComponentImporter$634 = () => import("../_id-B3pSGrLg.mjs");
var Route$638 = createFileRoute("/builder/$id/")({ component: lazyRouteComponent($$splitComponentImporter$634, "component") });
var $$splitComponentImporter$633 = () => import("../_workspaceSlug-BgucFNBx.mjs");
var Route$637 = createFileRoute("/c2c/$workspaceSlug/")({ component: lazyRouteComponent($$splitComponentImporter$633, "component") });
var $$splitComponentImporter$632 = () => import("../_-B53G1wXz.mjs");
var Route$636 = createFileRoute("/c2c/$workspaceSlug/$")({ component: lazyRouteComponent($$splitComponentImporter$632, "component") });
var $$splitComponentImporter$631 = () => import("../_workspaceSlug-oLKxCrv7.mjs");
var Route$635 = createFileRoute("/careers/$workspaceSlug/")({ component: lazyRouteComponent($$splitComponentImporter$631, "component") });
var $$splitComponentImporter$630 = () => import("../_funnelSlug-CwFAHzwY.mjs");
var Route$634 = createFileRoute("/checkout/$funnelSlug/")({ component: lazyRouteComponent($$splitComponentImporter$630, "component") });
var $$splitComponentImporter$629 = () => import("./approvals-DwJgbcu6.mjs");
var Route$633 = createFileRoute("/client/approvals/")({ component: lazyRouteComponent($$splitComponentImporter$629, "component") });
var $$splitComponentImporter$628 = () => import("./assistant-COiJOwss.mjs");
var Route$632 = createFileRoute("/client/assistant/")({ component: lazyRouteComponent($$splitComponentImporter$628, "component") });
var $$splitComponentImporter$627 = () => import("./cart-MyIDDi5r.mjs");
var Route$631 = createFileRoute("/client/cart/")({ component: lazyRouteComponent($$splitComponentImporter$627, "component") });
var $$splitComponentImporter$626 = () => import("./catalog-Dz12Pz_w.mjs");
var Route$630 = createFileRoute("/client/catalog/")({ component: lazyRouteComponent($$splitComponentImporter$626, "component") });
var $$splitComponentImporter$625 = () => import("./checkout-NgPAvP9f.mjs");
var Route$629 = createFileRoute("/client/checkout/")({ component: lazyRouteComponent($$splitComponentImporter$625, "component") });
var $$splitComponentImporter$624 = () => import("./contracts-q6tmydqq.mjs");
var Route$628 = createFileRoute("/client/contracts/")({ component: lazyRouteComponent($$splitComponentImporter$624, "component") });
var $$splitComponentImporter$623 = () => import("./dashboard-BUCOCQTf.mjs");
var Route$627 = createFileRoute("/client/dashboard/")({ component: lazyRouteComponent($$splitComponentImporter$623, "component") });
var $$splitComponentImporter$622 = () => import("./diagnosis-DgowRSOw.mjs");
var Route$626 = createFileRoute("/client/diagnosis/")({ component: lazyRouteComponent($$splitComponentImporter$622, "component") });
var $$splitComponentImporter$621 = () => import("./favorites-DuMHb8G1.mjs");
var Route$625 = createFileRoute("/client/favorites/")({ component: lazyRouteComponent($$splitComponentImporter$621, "component") });
var $$splitComponentImporter$620 = () => import("./financial-DlNKypdy.mjs");
var Route$624 = createFileRoute("/client/financial/")({ component: lazyRouteComponent($$splitComponentImporter$620, "component") });
var $$splitComponentImporter$619 = () => import("./forgot-password-BIvcwfgr.mjs");
var Route$623 = createFileRoute("/client/forgot-password/")({ component: lazyRouteComponent($$splitComponentImporter$619, "component") });
var $$splitComponentImporter$618 = () => import("./invoices-CedETggX.mjs");
var Route$622 = createFileRoute("/client/invoices/")({ component: lazyRouteComponent($$splitComponentImporter$618, "component") });
var $$splitComponentImporter$617 = () => import("./login-DAs9AJGt.mjs");
var Route$621 = createFileRoute("/client/login/")({ component: lazyRouteComponent($$splitComponentImporter$617, "component") });
var $$splitComponentImporter$616 = () => import("./orders-CXwvfR_s.mjs");
var Route$620 = createFileRoute("/client/orders/")({ component: lazyRouteComponent($$splitComponentImporter$616, "component") });
var $$splitComponentImporter$615 = () => import("./reset-password-7O-nIGbg.mjs");
var Route$619 = createFileRoute("/client/reset-password/")({ component: lazyRouteComponent($$splitComponentImporter$615, "component") });
var $$splitComponentImporter$614 = () => import("./security-BIwqPxXc.mjs");
var Route$618 = createFileRoute("/client/security/")({ component: lazyRouteComponent($$splitComponentImporter$614, "component") });
var $$splitComponentImporter$613 = () => import("./set-password-D7P8aLHM.mjs");
var Route$617 = createFileRoute("/client/set-password/")({ component: lazyRouteComponent($$splitComponentImporter$613, "component") });
var $$splitComponentImporter$612 = () => import("./support-B3vycmv7.mjs");
var Route$616 = createFileRoute("/client/support/")({ component: lazyRouteComponent($$splitComponentImporter$612, "component") });
var $$splitComponentImporter$611 = () => import("./team-Cl4wiZVP.mjs");
var Route$615 = createFileRoute("/client/team/")({ component: lazyRouteComponent($$splitComponentImporter$611, "component") });
var $$splitComponentImporter$610 = () => import("./work-joG0Pkxh.mjs");
var Route$614 = createFileRoute("/client/work/")({ component: lazyRouteComponent($$splitComponentImporter$610, "component") });
var $$splitComponentImporter$609 = () => import("../_slug-wwMFL3dr.mjs");
var Route$613 = createFileRoute("/club/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$609, "component") });
var $$splitComponentImporter$608 = () => import("./fastclub-B70ndfXZ.mjs");
var Route$612 = createFileRoute("/club/fastclub/")({ component: lazyRouteComponent($$splitComponentImporter$608, "component") });
var $$splitComponentImporter$607 = () => import("../_shortCode-BZzZABuq.mjs");
var Route$611 = createFileRoute("/e/$shortCode/")({ component: lazyRouteComponent($$splitComponentImporter$607, "component") });
var $$splitComponentImporter$606 = () => import("../_slug-BEyHdo3j.mjs");
var Route$610 = createFileRoute("/ebook/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$606, "component") });
var $$splitComponentImporter$605 = () => import("../_slug-D_YUwQ7n.mjs");
var Route$609 = createFileRoute("/funnel/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$605, "component") });
var $$splitComponentImporter$604 = () => import("../_workspaceSlug-CzCN_GpS.mjs");
var Route$608 = createFileRoute("/marketplace/$workspaceSlug/")({ component: lazyRouteComponent($$splitComponentImporter$604, "component") });
var $$splitComponentImporter$603 = () => import("./lives-B9KNqmx-.mjs");
var Route$607 = createFileRoute("/marketplace/lives/")({ component: lazyRouteComponent($$splitComponentImporter$603, "component") });
var $$splitComponentImporter$602 = () => import("../_slug-r1C1BSFB.mjs");
var Route$606 = createFileRoute("/p/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$602, "component") });
var $$splitComponentImporter$601 = () => import("./route-Cp5FM2L7.mjs");
/**
* Wrapper de Suspense apenas para o conteúdo das rotas autenticadas.
*
* Fica DENTRO do `PartnerProtectedLayout`, abaixo do header/nav, para que
* o lazy-load de uma nova página só substitua o conteúdo principal —
* o chrome do portal (header, branding, cart badge) permanece montado.
*/
var Route$605 = createFileRoute("/partner/_protected/_content")({ component: lazyRouteComponent($$splitComponentImporter$601, "component") });
var $$splitComponentImporter$600 = () => import("./login-CTNDf_R8.mjs");
var Route$604 = createFileRoute("/partner/login/")({ component: lazyRouteComponent($$splitComponentImporter$600, "component") });
var $$splitComponentImporter$599 = () => import("../_workspaceSlug-DSXhVkjp.mjs");
var Route$603 = createFileRoute("/store/$workspaceSlug/")({ component: lazyRouteComponent($$splitComponentImporter$599, "component") });
var $$splitComponentImporter$598 = () => import("../_token-DylK6V_Q.mjs");
var Route$602 = createFileRoute("/supplier-portal/$token/")({ component: lazyRouteComponent($$splitComponentImporter$598, "component") });
var $$splitComponentImporter$597 = () => import("../_token-BLKkyjef.mjs");
var Route$601 = createFileRoute("/ticket/$token/")({ component: lazyRouteComponent($$splitComponentImporter$597, "component") });
var $$splitComponentImporter$596 = () => import("../_slug-C3EBCWYR.mjs");
var Route$600 = createFileRoute("/$workspaceSlug/book/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$596, "component") });
var $$splitComponentImporter$595 = () => import("./billing-plans-CRtQpJI_.mjs");
var Route$599 = createFileRoute("/_crm/admin/billing-plans/")({ component: lazyRouteComponent($$splitComponentImporter$595, "component") });
var $$splitComponentImporter$594 = () => import("./generate-landing-images-DTqq9asz.mjs");
var Route$598 = createFileRoute("/_crm/admin/generate-landing-images/")({ component: lazyRouteComponent($$splitComponentImporter$594, "component") });
var $$splitComponentImporter$593 = () => import("./kernel-o3Dyu4pO.mjs");
var Route$597 = createFileRoute("/_crm/admin/kernel/")({ component: lazyRouteComponent($$splitComponentImporter$593, "component") });
var $$splitComponentImporter$592 = () => import("./plan-management-8nxiwYRN.mjs");
var Route$596 = createFileRoute("/_crm/admin/plan-management/")({ component: lazyRouteComponent($$splitComponentImporter$592, "component") });
var $$splitComponentImporter$591 = () => import("./product-audit-kXHJ4TB8.mjs");
var Route$595 = createFileRoute("/_crm/admin/product-audit/")({ component: lazyRouteComponent($$splitComponentImporter$591, "component") });
var $$splitComponentImporter$590 = () => import("../_slug-Dd4mr1Bj.mjs");
var Route$594 = createFileRoute("/_crm/blog/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$590, "component") });
var $$splitComponentImporter$589 = () => import("../_slug-DegaR_Le.mjs");
var Route$593 = createFileRoute("/_crm/categories/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$589, "component") });
var $$splitComponentImporter$588 = () => import("../_conversationId-Cv1ifnnC.mjs");
var Route$592 = createFileRoute("/_crm/command-center/$conversationId/")({ component: lazyRouteComponent($$splitComponentImporter$588, "component") });
var $$splitComponentImporter$587 = () => import("../_slug-CLqqpsb2.mjs");
var Route$591 = createFileRoute("/_crm/compare/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$587, "component") });
var $$splitComponentImporter$586 = () => import("./360-DK3rV5rU.mjs");
var Route$590 = createFileRoute("/_crm/dashboard/360/")({ component: lazyRouteComponent($$splitComponentImporter$586, "component") });
var $$splitComponentImporter$585 = () => import("./account-brief-BXu1lLLx.mjs");
var Route$589 = createFileRoute("/_crm/dashboard/account-brief/")({ component: lazyRouteComponent($$splitComponentImporter$585, "component") });
var $$splitComponentImporter$584 = () => import("./actions-CYH75bHH.mjs");
var Route$588 = createFileRoute("/_crm/dashboard/actions/")({ component: lazyRouteComponent($$splitComponentImporter$584, "component") });
var $$splitComponentImporter$583 = () => import("./affiliates-BylO6fjQ.mjs");
var Route$587 = createFileRoute("/_crm/dashboard/affiliates/")({ component: lazyRouteComponent($$splitComponentImporter$583, "component") });
var $$splitComponentImporter$582 = () => import("./agent-ops-BbOFEQb3.mjs");
var Route$586 = createFileRoute("/_crm/dashboard/agent-ops/")({ component: lazyRouteComponent($$splitComponentImporter$582, "component") });
var $$splitComponentImporter$581 = () => import("./ai-agents-BgzeuJHI.mjs");
var Route$585 = createFileRoute("/_crm/dashboard/ai-agents/")({ component: lazyRouteComponent($$splitComponentImporter$581, "component") });
var $$splitComponentImporter$580 = () => import("./ai-assistants-DyCAvjUW.mjs");
var Route$584 = createFileRoute("/_crm/dashboard/ai-assistants/")({ component: lazyRouteComponent($$splitComponentImporter$580, "component") });
var $$splitComponentImporter$579 = () => import("./ai-commerce-Bq62M3Am.mjs");
var Route$583 = createFileRoute("/_crm/dashboard/ai-commerce/")({ component: lazyRouteComponent($$splitComponentImporter$579, "component") });
var $$splitComponentImporter$578 = () => import("./ai-document-ocr-TkpB83l4.mjs");
var Route$582 = createFileRoute("/_crm/dashboard/ai-document-ocr/")({ component: lazyRouteComponent($$splitComponentImporter$578, "component") });
var $$splitComponentImporter$577 = () => import("./ai-employees-DJ97LcCI.mjs");
var Route$581 = createFileRoute("/_crm/dashboard/ai-employees/")({ component: lazyRouteComponent($$splitComponentImporter$577, "component") });
var $$splitComponentImporter$576 = () => import("./ai-operations-DPeDG9u3.mjs");
var Route$580 = createFileRoute("/_crm/dashboard/ai-operations/")({ component: lazyRouteComponent($$splitComponentImporter$576, "component") });
var $$splitComponentImporter$575 = () => import("./ai-profiles-Btjk4zwp.mjs");
var Route$579 = createFileRoute("/_crm/dashboard/ai-profiles/")({ component: lazyRouteComponent($$splitComponentImporter$575, "component") });
var $$splitComponentImporter$574 = () => import("./ai-sales-coach-BWx-sYIm.mjs");
var Route$578 = createFileRoute("/_crm/dashboard/ai-sales-coach/")({ component: lazyRouteComponent($$splitComponentImporter$574, "component") });
var $$splitComponentImporter$573 = () => import("./ai-settings-DN1xbyqz.mjs");
var Route$577 = createFileRoute("/_crm/dashboard/ai-settings/")({ component: lazyRouteComponent($$splitComponentImporter$573, "component") });
var $$splitComponentImporter$572 = () => import("./ai-suggestions-mhzGMq_x.mjs");
var Route$576 = createFileRoute("/_crm/dashboard/ai-suggestions/")({ component: lazyRouteComponent($$splitComponentImporter$572, "component") });
var $$splitComponentImporter$571 = () => import("./ai-usage-BljMbFIY.mjs");
var Route$575 = createFileRoute("/_crm/dashboard/ai-usage/")({ component: lazyRouteComponent($$splitComponentImporter$571, "component") });
var $$splitComponentImporter$570 = () => import("./alerts-BoyAolx0.mjs");
var Route$574 = createFileRoute("/_crm/dashboard/alerts/")({ component: lazyRouteComponent($$splitComponentImporter$570, "component") });
var $$splitComponentImporter$569 = () => import("./ask-BcREalfb.mjs");
var Route$573 = createFileRoute("/_crm/dashboard/ask/")({ component: lazyRouteComponent($$splitComponentImporter$569, "component") });
var $$splitComponentImporter$568 = () => import("./automations-CImZ2TzQ.mjs");
var Route$572 = createFileRoute("/_crm/dashboard/automations/")({ component: lazyRouteComponent($$splitComponentImporter$568, "component") });
var $$splitComponentImporter$567 = () => import("./availability-BoQWIDPG.mjs");
var Route$571 = createFileRoute("/_crm/dashboard/availability/")({ component: lazyRouteComponent($$splitComponentImporter$567, "component") });
var $$splitComponentImporter$566 = () => import("./b2b-clients-DSxWALHB.mjs");
var Route$570 = createFileRoute("/_crm/dashboard/b2b-clients/")({ component: lazyRouteComponent($$splitComponentImporter$566, "component") });
var $$splitComponentImporter$565 = () => import("./b2b-config-D8ytDp9z.mjs");
var Route$569 = createFileRoute("/_crm/dashboard/b2b-config/")({ component: lazyRouteComponent($$splitComponentImporter$565, "component") });
var $$splitComponentImporter$564 = () => import("./b2b-funnel-B5P2DkD9.mjs");
var Route$568 = createFileRoute("/_crm/dashboard/b2b-funnel/")({ component: lazyRouteComponent($$splitComponentImporter$564, "component") });
var $$splitComponentImporter$563 = () => import("./b2b-portal-BL7TE6gM.mjs");
var Route$567 = createFileRoute("/_crm/dashboard/b2b-portal/")({ component: lazyRouteComponent($$splitComponentImporter$563, "component") });
var $$splitComponentImporter$562 = () => import("./b2b-products-B8oq2VqO.mjs");
var Route$566 = createFileRoute("/_crm/dashboard/b2b-products/")({ component: lazyRouteComponent($$splitComponentImporter$562, "component") });
var $$splitComponentImporter$561 = () => import("./b2b-promotions-yn-SYhU4.mjs");
var Route$565 = createFileRoute("/_crm/dashboard/b2b-promotions/")({ component: lazyRouteComponent($$splitComponentImporter$561, "component") });
var $$splitComponentImporter$560 = () => import("./b2b-stock-CXJdTdoQ.mjs");
var Route$564 = createFileRoute("/_crm/dashboard/b2b-stock/")({ component: lazyRouteComponent($$splitComponentImporter$560, "component") });
var $$splitComponentImporter$559 = () => import("./clients-CUKGEo17.mjs");
var Route$563 = createFileRoute("/_crm/dashboard/b2b/clients")({ component: lazyRouteComponent($$splitComponentImporter$559, "component") });
var $$splitComponentImporter$558 = () => import("./funnel-B5LOf089.mjs");
var Route$562 = createFileRoute("/_crm/dashboard/b2b/funnel")({ component: lazyRouteComponent($$splitComponentImporter$558, "component") });
var $$splitComponentImporter$557 = () => import("./promotions-CuI2LlI8.mjs");
var Route$561 = createFileRoute("/_crm/dashboard/b2b/promotions")({ component: lazyRouteComponent($$splitComponentImporter$557, "component") });
var $$splitComponentImporter$556 = () => import("./background-jobs-BfQhNh9v.mjs");
var Route$560 = createFileRoute("/_crm/dashboard/background-jobs/")({ component: lazyRouteComponent($$splitComponentImporter$556, "component") });
var $$splitComponentImporter$555 = () => import("./bio-BHXqo0NU.mjs");
var Route$559 = createFileRoute("/_crm/dashboard/bio/")({ component: lazyRouteComponent($$splitComponentImporter$555, "component") });
var $$splitComponentImporter$554 = () => import("./blog-hSV-EOYQ.mjs");
var Route$558 = createFileRoute("/_crm/dashboard/blog/")({ component: lazyRouteComponent($$splitComponentImporter$554, "component") });
var $$splitComponentImporter$553 = () => import("./board-E3DO1ct3.mjs");
var Route$557 = createFileRoute("/_crm/dashboard/board/")({ component: lazyRouteComponent($$splitComponentImporter$553, "component") });
var $$splitComponentImporter$552 = () => import("./builder-DtnskYUe.mjs");
var Route$556 = createFileRoute("/_crm/dashboard/builder/")({ component: lazyRouteComponent($$splitComponentImporter$552, "component") });
var $$splitComponentImporter$551 = () => import("./bundles-DiAMxPjC.mjs");
var Route$555 = createFileRoute("/_crm/dashboard/bundles/")({ component: lazyRouteComponent($$splitComponentImporter$551, "component") });
var $$splitComponentImporter$550 = () => import("./c2c-CtIOko2Z.mjs");
var Route$554 = createFileRoute("/_crm/dashboard/c2c/")({ component: lazyRouteComponent($$splitComponentImporter$550, "component") });
var $$splitComponentImporter$549 = () => import("./calendars-DKUkFxZs.mjs");
var Route$553 = createFileRoute("/_crm/dashboard/calendars/")({ component: lazyRouteComponent($$splitComponentImporter$549, "component") });
var $$splitComponentImporter$548 = () => import("./ceo-copilot-BIk9U2cu.mjs");
var Route$552 = createFileRoute("/_crm/dashboard/ceo-copilot/")({ component: lazyRouteComponent($$splitComponentImporter$548, "component") });
var $$splitComponentImporter$547 = () => import("./checkout-oJqbsVuw.mjs");
/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
var Route$551 = createFileRoute("/_crm/dashboard/checkout/")({ component: lazyRouteComponent($$splitComponentImporter$547, "component") });
var $$splitComponentImporter$546 = () => import("./client-users-hySl66bV.mjs");
var Route$550 = createFileRoute("/_crm/dashboard/client-users/")({ component: lazyRouteComponent($$splitComponentImporter$546, "component") });
var $$splitComponentImporter$545 = () => import("./collections-BZrmjZjn.mjs");
var Route$549 = createFileRoute("/_crm/dashboard/collections/")({ component: lazyRouteComponent($$splitComponentImporter$545, "component") });
var $$splitComponentImporter$544 = () => import("./comecar-teste-DxDXZGVr.mjs");
var Route$548 = createFileRoute("/_crm/dashboard/comecar-teste/")({ component: lazyRouteComponent($$splitComponentImporter$544, "component") });
var $$splitComponentImporter$543 = () => import("./command-center-CjpFKDGy.mjs");
var Route$547 = createFileRoute("/_crm/dashboard/command-center/")({ component: lazyRouteComponent($$splitComponentImporter$543, "component") });
var $$splitComponentImporter$542 = () => import("./community-DqDx300-.mjs");
var Route$546 = createFileRoute("/_crm/dashboard/community/")({ component: lazyRouteComponent($$splitComponentImporter$542, "component") });
var $$splitComponentImporter$541 = () => import("./companies-BXgz5et1.mjs");
var Route$545 = createFileRoute("/_crm/dashboard/companies/")({ component: lazyRouteComponent($$splitComponentImporter$541, "component") });
var $$splitComponentImporter$540 = () => import("./competitors-C7EzS6AI.mjs");
var Route$544 = createFileRoute("/_crm/dashboard/competitors/")({ component: lazyRouteComponent($$splitComponentImporter$540, "component") });
var $$splitComponentImporter$539 = () => import("./composite-products-Cy9p_XKI.mjs");
var Route$543 = createFileRoute("/_crm/dashboard/composite-products/")({ component: lazyRouteComponent($$splitComponentImporter$539, "component") });
var $$splitComponentImporter$538 = () => import("./contacts-BNlRR87R.mjs");
var Route$542 = createFileRoute("/_crm/dashboard/contacts/")({ component: lazyRouteComponent($$splitComponentImporter$538, "component") });
var $$splitComponentImporter$537 = () => import("./context-os-DdcKdOiQ.mjs");
var Route$541 = createFileRoute("/_crm/dashboard/context-os/")({ component: lazyRouteComponent($$splitComponentImporter$537, "component") });
var $$splitComponentImporter$536 = () => import("./control-tower-BDgbjlGy.mjs");
var Route$540 = createFileRoute("/_crm/dashboard/control-tower/")({ component: lazyRouteComponent($$splitComponentImporter$536, "component") });
var $$splitComponentImporter$535 = () => import("./conversational-engine-B3zespiy.mjs");
var Route$539 = createFileRoute("/_crm/dashboard/conversational-engine/")({ component: lazyRouteComponent($$splitComponentImporter$535, "component") });
var $$splitComponentImporter$534 = () => import("./conversion-5JsLy8HC.mjs");
var Route$538 = createFileRoute("/_crm/dashboard/conversion/")({ component: lazyRouteComponent($$splitComponentImporter$534, "component") });
var $$splitComponentImporter$533 = () => import("./cost-guard-BkQ3L1lA.mjs");
var Route$537 = createFileRoute("/_crm/dashboard/cost-guard/")({ component: lazyRouteComponent($$splitComponentImporter$533, "component") });
var $$splitComponentImporter$532 = () => import("./credit-DO1bmtUE.mjs");
var Route$536 = createFileRoute("/_crm/dashboard/credit/")({ component: lazyRouteComponent($$splitComponentImporter$532, "component") });
var $$splitComponentImporter$531 = () => import("./credits-eqIkIlhx.mjs");
var Route$535 = createFileRoute("/_crm/dashboard/credits/")({ component: lazyRouteComponent($$splitComponentImporter$531, "component") });
var $$splitComponentImporter$530 = () => import("./crm-BG5ZiuXf.mjs");
var Route$534 = createFileRoute("/_crm/dashboard/crm/")({ component: lazyRouteComponent($$splitComponentImporter$530, "component") });
var $$splitComponentImporter$529 = () => import("./customer-success-CLsSyVDX.mjs");
var Route$533 = createFileRoute("/_crm/dashboard/customer-success/")({ component: lazyRouteComponent($$splitComponentImporter$529, "component") });
var $$splitComponentImporter$528 = () => import("./daily-brief-CgK1lW7S.mjs");
var Route$532 = createFileRoute("/_crm/dashboard/daily-brief/")({ component: lazyRouteComponent($$splitComponentImporter$528, "component") });
var $$splitComponentImporter$527 = () => import("./ebooks-CpCrzV_L.mjs");
var Route$531 = createFileRoute("/_crm/dashboard/ebooks/")({ component: lazyRouteComponent($$splitComponentImporter$527, "component") });
var $$splitComponentImporter$526 = () => import("./email-campaigns-DKHffic2.mjs");
var Route$530 = createFileRoute("/_crm/dashboard/email-campaigns/")({ component: lazyRouteComponent($$splitComponentImporter$526, "component") });
var $$splitComponentImporter$525 = () => import("./events-DD7aWnGX.mjs");
var Route$529 = createFileRoute("/_crm/dashboard/events/")({ component: lazyRouteComponent($$splitComponentImporter$525, "component") });
var $$splitComponentImporter$524 = () => import("./executive-command-gBUQhLPn.mjs");
var Route$528 = createFileRoute("/_crm/dashboard/executive-command/")({ component: lazyRouteComponent($$splitComponentImporter$524, "component") });
var $$splitComponentImporter$523 = () => import("./fastclub-j_de2Lur.mjs");
var Route$527 = createFileRoute("/_crm/dashboard/fastclub/")({ component: lazyRouteComponent($$splitComponentImporter$523, "component") });
var $$splitComponentImporter$522 = () => import("../_-DFuDBrwk.mjs");
var Route$526 = createFileRoute("/_crm/dashboard/fastclub/$")({ component: lazyRouteComponent($$splitComponentImporter$522, "component") });
var $$splitComponentImporter$521 = () => import("./fastmatch--arJnOnu.mjs");
var Route$525 = createFileRoute("/_crm/dashboard/fastmatch/")({ component: lazyRouteComponent($$splitComponentImporter$521, "component") });
var $$splitComponentImporter$520 = () => import("./feed-vu8RjTON.mjs");
var Route$524 = createFileRoute("/_crm/dashboard/feed/")({ component: lazyRouteComponent($$splitComponentImporter$520, "component") });
var $$splitComponentImporter$519 = () => import("./forecast-qsJksQpg.mjs");
var Route$523 = createFileRoute("/_crm/dashboard/forecast/")({ component: lazyRouteComponent($$splitComponentImporter$519, "component") });
var $$splitComponentImporter$518 = () => import("./form-studio-DIk0Mk5r.mjs");
var Route$522 = createFileRoute("/_crm/dashboard/form-studio/")({ component: lazyRouteComponent($$splitComponentImporter$518, "component") });
var $$splitComponentImporter$517 = () => import("./funnels-Mcr_yMNo.mjs");
var Route$521 = createFileRoute("/_crm/dashboard/funnels/")({ component: lazyRouteComponent($$splitComponentImporter$517, "component") });
var $$splitComponentImporter$516 = () => import("./gestores-D-FdBW2I.mjs");
var Route$520 = createFileRoute("/_crm/dashboard/gestores/")({ component: lazyRouteComponent($$splitComponentImporter$516, "component") });
var $$splitComponentImporter$515 = () => import("./groups-ILvRt0yD.mjs");
var Route$519 = createFileRoute("/_crm/dashboard/groups/")({ component: lazyRouteComponent($$splitComponentImporter$515, "component") });
var $$splitComponentImporter$514 = () => import("./growth-B1UApRaQ.mjs");
var Route$518 = createFileRoute("/_crm/dashboard/growth/")({ component: lazyRouteComponent($$splitComponentImporter$514, "component") });
var $$splitComponentImporter$513 = () => import("./helpdesk-BdHK7m10.mjs");
var Route$517 = createFileRoute("/_crm/dashboard/helpdesk/")({ component: lazyRouteComponent($$splitComponentImporter$513, "component") });
var $$splitComponentImporter$512 = () => import("./hr-D49SYRmI.mjs");
var Route$516 = createFileRoute("/_crm/dashboard/hr/")({ component: lazyRouteComponent($$splitComponentImporter$512, "component") });
var $$splitComponentImporter$511 = () => import("./imo-ai-DQopWW2f.mjs");
var Route$515 = createFileRoute("/_crm/dashboard/imo-ai/")({ component: lazyRouteComponent($$splitComponentImporter$511, "component") });
var $$splitComponentImporter$510 = () => import("./impact-map-BQ-m04xF.mjs");
var Route$514 = createFileRoute("/_crm/dashboard/impact-map/")({ component: lazyRouteComponent($$splitComponentImporter$510, "component") });
var $$splitComponentImporter$509 = () => import("./imports-B6ifa0mQ.mjs");
var Route$513 = createFileRoute("/_crm/dashboard/imports/")({ component: lazyRouteComponent($$splitComponentImporter$509, "component") });
var $$splitComponentImporter$508 = () => import("./inbox-bYbIxkVZ.mjs");
var Route$512 = createFileRoute("/_crm/dashboard/inbox/")({ component: lazyRouteComponent($$splitComponentImporter$508, "component") });
var $$splitComponentImporter$507 = () => import("./instagram-looter-DwMrdaIM.mjs");
var Route$511 = createFileRoute("/_crm/dashboard/instagram-looter/")({ component: lazyRouteComponent($$splitComponentImporter$507, "component") });
var $$splitComponentImporter$506 = () => import("./intelligence-Wh_FoefD.mjs");
var Route$510 = createFileRoute("/_crm/dashboard/intelligence/")({ component: lazyRouteComponent($$splitComponentImporter$506, "component") });
var $$splitComponentImporter$505 = () => import("./invoices-CR_CXyLq.mjs");
var Route$509 = createFileRoute("/_crm/dashboard/invoices/")({ component: lazyRouteComponent($$splitComponentImporter$505, "component") });
var $$splitComponentImporter$504 = () => import("./kernel-C6XvvPxp.mjs");
var Route$508 = createFileRoute("/_crm/dashboard/kernel/")({ component: lazyRouteComponent($$splitComponentImporter$504, "component") });
var $$splitComponentImporter$503 = () => import("./knowledge-base-CMG5VduG.mjs");
var Route$507 = createFileRoute("/_crm/dashboard/knowledge-base/")({ component: lazyRouteComponent($$splitComponentImporter$503, "component") });
var $$splitComponentImporter$502 = () => import("./knowledge-Hf4AUku4.mjs");
var Route$506 = createFileRoute("/_crm/dashboard/knowledge/")({ component: lazyRouteComponent($$splitComponentImporter$502, "component") });
var $$splitComponentImporter$501 = () => import("./kpis-Dolid1Ep.mjs");
var Route$505 = createFileRoute("/_crm/dashboard/kpis/")({ component: lazyRouteComponent($$splitComponentImporter$501, "component") });
var $$splitComponentImporter$500 = () => import("./landing-pages-DVJRKLOz.mjs");
var Route$504 = createFileRoute("/_crm/dashboard/landing-pages/")({ component: lazyRouteComponent($$splitComponentImporter$500, "component") });
var $$splitComponentImporter$499 = () => import("./lead-enricher-YcNMP03M.mjs");
var Route$503 = createFileRoute("/_crm/dashboard/lead-enricher/")({ component: lazyRouteComponent($$splitComponentImporter$499, "component") });
var $$splitComponentImporter$498 = () => import("./leads-CCm89ssR.mjs");
var Route$502 = createFileRoute("/_crm/dashboard/leads/")({ component: lazyRouteComponent($$splitComponentImporter$498, "component") });
var $$splitComponentImporter$497 = () => import("./ledger-CNWfA097.mjs");
var Route$501 = createFileRoute("/_crm/dashboard/ledger/")({ component: lazyRouteComponent($$splitComponentImporter$497, "component") });
var $$splitComponentImporter$496 = () => import("./lifecycle-BRA7upKl.mjs");
var Route$500 = createFileRoute("/_crm/dashboard/lifecycle/")({ component: lazyRouteComponent($$splitComponentImporter$496, "component") });
var $$splitComponentImporter$495 = () => import("./marketing-CfGJ3gLC.mjs");
var Route$499 = createFileRoute("/_crm/dashboard/marketing/")({ component: lazyRouteComponent($$splitComponentImporter$495, "component") });
var $$splitComponentImporter$494 = () => import("./marketplace-DbLvZyZl.mjs");
var Route$498 = createFileRoute("/_crm/dashboard/marketplace/")({ component: lazyRouteComponent($$splitComponentImporter$494, "component") });
var $$splitComponentImporter$493 = () => import("./meetings-DH6BhLX6.mjs");
var Route$497 = createFileRoute("/_crm/dashboard/meetings/")({ component: lazyRouteComponent($$splitComponentImporter$493, "component") });
var $$splitComponentImporter$492 = () => import("./member-CdGKI5Zy.mjs");
var Route$496 = createFileRoute("/_crm/dashboard/member/")({ component: lazyRouteComponent($$splitComponentImporter$492, "component") });
var $$splitComponentImporter$491 = () => import("./memory-Dn0DBraw.mjs");
var Route$495 = createFileRoute("/_crm/dashboard/memory/")({ component: lazyRouteComponent($$splitComponentImporter$491, "component") });
var $$splitComponentImporter$490 = () => import("./meta-DmTGwHDw.mjs");
var Route$494 = createFileRoute("/_crm/dashboard/meta/")({ component: lazyRouteComponent($$splitComponentImporter$490, "component") });
var $$splitComponentImporter$489 = () => import("./metodo-vision-BYNN2awA.mjs");
var Route$493 = createFileRoute("/_crm/dashboard/metodo-vision/")({ component: lazyRouteComponent($$splitComponentImporter$489, "component") });
var $$splitComponentImporter$488 = () => import("./objectives-CH_60Epo.mjs");
var Route$492 = createFileRoute("/_crm/dashboard/objectives/")({ component: lazyRouteComponent($$splitComponentImporter$488, "component") });
var $$splitComponentImporter$487 = () => import("./objects-239dNSrD.mjs");
var Route$491 = createFileRoute("/_crm/dashboard/objects/")({ component: lazyRouteComponent($$splitComponentImporter$487, "component") });
var $$splitComponentImporter$486 = () => import("./onboarding-D2kJ-haT.mjs");
var Route$490 = createFileRoute("/_crm/dashboard/onboarding/")({ component: lazyRouteComponent($$splitComponentImporter$486, "component") });
var $$splitComponentImporter$485 = () => import("./opportunities-Duea2dEe.mjs");
var Route$489 = createFileRoute("/_crm/dashboard/opportunities/")({ component: lazyRouteComponent($$splitComponentImporter$485, "component") });
var $$splitComponentImporter$484 = () => import("./optimization-Bzp8QCC3.mjs");
var Route$488 = createFileRoute("/_crm/dashboard/optimization/")({ component: lazyRouteComponent($$splitComponentImporter$484, "component") });
var $$splitComponentImporter$483 = () => import("./order-approvals-CjbU_i-_.mjs");
var Route$487 = createFileRoute("/_crm/dashboard/order-approvals/")({ component: lazyRouteComponent($$splitComponentImporter$483, "component") });
var $$splitComponentImporter$482 = () => import("./order-notes-oLPsZuPD.mjs");
var Route$486 = createFileRoute("/_crm/dashboard/order-notes/")({ component: lazyRouteComponent($$splitComponentImporter$482, "component") });
var $$splitComponentImporter$481 = () => import("./packages-BibfX-2I.mjs");
var Route$485 = createFileRoute("/_crm/dashboard/packages/")({ component: lazyRouteComponent($$splitComponentImporter$481, "component") });
var $$splitComponentImporter$480 = () => import("./payments-BpuHlFJI.mjs");
var Route$484 = createFileRoute("/_crm/dashboard/payments/")({ component: lazyRouteComponent($$splitComponentImporter$480, "component") });
var $$splitComponentImporter$479 = () => import("./performance-D3oruhUM.mjs");
var Route$483 = createFileRoute("/_crm/dashboard/performance/")({ component: lazyRouteComponent($$splitComponentImporter$479, "component") });
var $$splitComponentImporter$478 = () => import("./pipeline-CMextS8h.mjs");
var Route$482 = createFileRoute("/_crm/dashboard/pipeline/")({ component: lazyRouteComponent($$splitComponentImporter$478, "component") });
var $$splitComponentImporter$477 = () => import("./pitch-BUACdrNJ.mjs");
var Route$481 = createFileRoute("/_crm/dashboard/pitch/")({ component: lazyRouteComponent($$splitComponentImporter$477, "component") });
var $$splitComponentImporter$476 = () => import("./plans-Bv3XmAsX.mjs");
var Route$480 = createFileRoute("/_crm/dashboard/plans/")({ component: lazyRouteComponent($$splitComponentImporter$476, "component") });
var $$splitComponentImporter$475 = () => import("./portfolio-B5KCR3w7.mjs");
var Route$479 = createFileRoute("/_crm/dashboard/portfolio/")({ component: lazyRouteComponent($$splitComponentImporter$475, "component") });
var $$splitComponentImporter$474 = () => import("./procurement-BYRqWh2o.mjs");
var Route$478 = createFileRoute("/_crm/dashboard/procurement/")({ component: lazyRouteComponent($$splitComponentImporter$474, "component") });
var $$splitComponentImporter$473 = () => import("./productivity-CubQDwZi.mjs");
var Route$477 = createFileRoute("/_crm/dashboard/productivity/")({ component: lazyRouteComponent($$splitComponentImporter$473, "component") });
var $$splitComponentImporter$472 = () => import("./products-BmgXqjD8.mjs");
var Route$476 = createFileRoute("/_crm/dashboard/products/")({ component: lazyRouteComponent($$splitComponentImporter$472, "component") });
var $$splitComponentImporter$471 = () => import("./profile-D530RbRa.mjs");
var Route$475 = createFileRoute("/_crm/dashboard/profile/")({ component: lazyRouteComponent($$splitComponentImporter$471, "component") });
var $$splitComponentImporter$470 = () => import("./proposals-CARZfGB8.mjs");
var Route$474 = createFileRoute("/_crm/dashboard/proposals/")({ component: lazyRouteComponent($$splitComponentImporter$470, "component") });
var $$splitComponentImporter$469 = () => import("./prospecting-Co_RW0LF.mjs");
var Route$473 = createFileRoute("/_crm/dashboard/prospecting/")({ component: lazyRouteComponent($$splitComponentImporter$469, "component") });
var $$splitComponentImporter$468 = () => import("./renewals-CAKpoIyj.mjs");
var Route$472 = createFileRoute("/_crm/dashboard/renewals/")({ component: lazyRouteComponent($$splitComponentImporter$468, "component") });
var $$splitComponentImporter$467 = () => import("./rentals-Dg4gPUzS.mjs");
var Route$471 = createFileRoute("/_crm/dashboard/rentals/")({ component: lazyRouteComponent($$splitComponentImporter$467, "component") });
var $$splitComponentImporter$466 = () => import("./reports-CndWq1aZ.mjs");
var Route$470 = createFileRoute("/_crm/dashboard/reports/")({ component: lazyRouteComponent($$splitComponentImporter$466, "component") });
var $$splitComponentImporter$465 = () => import("./retainers-DW8dGHyj.mjs");
var Route$469 = createFileRoute("/_crm/dashboard/retainers/")({ component: lazyRouteComponent($$splitComponentImporter$465, "component") });
var $$splitComponentImporter$464 = () => import("./revenue-flight-control-Do3Nu2qL.mjs");
var Route$468 = createFileRoute("/_crm/dashboard/revenue-flight-control/")({ component: lazyRouteComponent($$splitComponentImporter$464, "component") });
var $$splitComponentImporter$463 = () => import("./revenue-radar-570uyF9q.mjs");
var Route$467 = createFileRoute("/_crm/dashboard/revenue-radar/")({ component: lazyRouteComponent($$splitComponentImporter$463, "component") });
var $$splitComponentImporter$462 = () => import("./revenue-DLY3JwAb.mjs");
var Route$466 = createFileRoute("/_crm/dashboard/revenue/")({ component: lazyRouteComponent($$splitComponentImporter$462, "component") });
var $$splitComponentImporter$461 = () => import("./sales-forecast-DmwA8Xn6.mjs");
var Route$465 = createFileRoute("/_crm/dashboard/sales-forecast/")({ component: lazyRouteComponent($$splitComponentImporter$461, "component") });
var $$splitComponentImporter$460 = () => import("./scheduling-B1DJp4Ws.mjs");
var Route$464 = createFileRoute("/_crm/dashboard/scheduling/")({ component: lazyRouteComponent($$splitComponentImporter$460, "component") });
var $$splitComponentImporter$459 = () => import("./sdr-Brwno29I.mjs");
var Route$463 = createFileRoute("/_crm/dashboard/sdr/")({ component: lazyRouteComponent($$splitComponentImporter$459, "component") });
var $$splitComponentImporter$458 = () => import("./security-CI9i4Dmb.mjs");
var Route$462 = createFileRoute("/_crm/dashboard/security/")({ component: lazyRouteComponent($$splitComponentImporter$458, "component") });
var $$splitComponentImporter$457 = () => import("./seo-CL1l3qfw.mjs");
var Route$461 = createFileRoute("/_crm/dashboard/seo/")({ component: lazyRouteComponent($$splitComponentImporter$457, "component") });
var $$splitComponentImporter$456 = () => import("./sequences-BLhdPeka.mjs");
var Route$460 = createFileRoute("/_crm/dashboard/sequences/")({ component: lazyRouteComponent($$splitComponentImporter$456, "component") });
var $$splitComponentImporter$455 = () => import("./services-qiE-Cg2G.mjs");
var Route$459 = createFileRoute("/_crm/dashboard/services/")({ component: lazyRouteComponent($$splitComponentImporter$455, "component") });
var $$splitComponentImporter$454 = () => import("./settings-Bk4l9GgU.mjs");
var Route$458 = createFileRoute("/_crm/dashboard/settings/")({ component: lazyRouteComponent($$splitComponentImporter$454, "component") });
var $$splitComponentImporter$453 = () => import("./smart-workflows-GxW3v100.mjs");
var Route$457 = createFileRoute("/_crm/dashboard/smart-workflows/")({ component: lazyRouteComponent($$splitComponentImporter$453, "component") });
var $$splitComponentImporter$452 = () => import("./sponsors-og5gxIni.mjs");
var Route$456 = createFileRoute("/_crm/dashboard/sponsors/")({ component: lazyRouteComponent($$splitComponentImporter$452, "component") });
var $$splitComponentImporter$451 = () => import("./stock-counts-CbGH9nvh.mjs");
var Route$455 = createFileRoute("/_crm/dashboard/stock-counts/")({ component: lazyRouteComponent($$splitComponentImporter$451, "component") });
var $$splitComponentImporter$450 = () => import("./stock-valuation-1aSBbCz_.mjs");
var Route$454 = createFileRoute("/_crm/dashboard/stock-valuation/")({ component: lazyRouteComponent($$splitComponentImporter$450, "component") });
var $$splitComponentImporter$449 = () => import("./store-analytics-DVDopwsX.mjs");
var Route$453 = createFileRoute("/_crm/dashboard/store-analytics/")({ component: lazyRouteComponent($$splitComponentImporter$449, "component") });
var $$splitComponentImporter$448 = () => import("./store-catalogs-CllUBZoW.mjs");
var Route$452 = createFileRoute("/_crm/dashboard/store-catalogs/")({ component: lazyRouteComponent($$splitComponentImporter$448, "component") });
var $$splitComponentImporter$447 = () => import("./store-categories-BetNV6y6.mjs");
var Route$451 = createFileRoute("/_crm/dashboard/store-categories/")({ component: lazyRouteComponent($$splitComponentImporter$447, "component") });
var $$splitComponentImporter$446 = () => import("./store-coupons-0IE_we83.mjs");
var Route$450 = createFileRoute("/_crm/dashboard/store-coupons/")({ component: lazyRouteComponent($$splitComponentImporter$446, "component") });
var $$splitComponentImporter$445 = () => import("./store-orders-BixXWMt6.mjs");
var Route$449 = createFileRoute("/_crm/dashboard/store-orders/")({ component: lazyRouteComponent($$splitComponentImporter$445, "component") });
var $$splitComponentImporter$444 = () => import("./store-products-CELFPtYw.mjs");
var Route$448 = createFileRoute("/_crm/dashboard/store-products/")({ component: lazyRouteComponent($$splitComponentImporter$444, "component") });
var $$splitComponentImporter$443 = () => import("./store-returns-CVBSa-1R.mjs");
var Route$447 = createFileRoute("/_crm/dashboard/store-returns/")({ component: lazyRouteComponent($$splitComponentImporter$443, "component") });
var $$splitComponentImporter$442 = () => import("./store-reviews-DHo45YSp.mjs");
var Route$446 = createFileRoute("/_crm/dashboard/store-reviews/")({ component: lazyRouteComponent($$splitComponentImporter$442, "component") });
var $$splitComponentImporter$441 = () => import("./store-settings-D8GJ-dAC.mjs");
var Route$445 = createFileRoute("/_crm/dashboard/store-settings/")({ component: lazyRouteComponent($$splitComponentImporter$441, "component") });
var $$splitComponentImporter$440 = () => import("./store-templates-D1P3xald.mjs");
var Route$444 = createFileRoute("/_crm/dashboard/store-templates/")({ component: lazyRouteComponent($$splitComponentImporter$440, "component") });
var $$splitComponentImporter$439 = () => import("./strategy-DFKWkGp4.mjs");
var Route$443 = createFileRoute("/_crm/dashboard/strategy/")({ component: lazyRouteComponent($$splitComponentImporter$439, "component") });
var $$splitComponentImporter$438 = () => import("./student-journey-B5YhHoQ2.mjs");
var Route$442 = createFileRoute("/_crm/dashboard/student-journey/")({ component: lazyRouteComponent($$splitComponentImporter$438, "component") });
var $$splitComponentImporter$437 = () => import("./tasks-OLD9y-_1.mjs");
var Route$441 = createFileRoute("/_crm/dashboard/tasks/")({ component: lazyRouteComponent($$splitComponentImporter$437, "component") });
var $$splitComponentImporter$436 = () => import("./telegram-DSqFIujC.mjs");
var Route$440 = createFileRoute("/_crm/dashboard/telegram/")({ component: lazyRouteComponent($$splitComponentImporter$436, "component") });
var $$splitComponentImporter$435 = () => import("./tickets-BkvJDL9q.mjs");
var Route$439 = createFileRoute("/_crm/dashboard/tickets/")({ component: lazyRouteComponent($$splitComponentImporter$435, "component") });
var $$splitComponentImporter$434 = () => import("./vision-Smfml9mJ.mjs");
var Route$438 = createFileRoute("/_crm/dashboard/vision/")({ component: lazyRouteComponent($$splitComponentImporter$434, "component") });
var $$splitComponentImporter$433 = () => import("./voicehub-BhWZyUWx.mjs");
var Route$437 = createFileRoute("/_crm/dashboard/voicehub/")({ component: lazyRouteComponent($$splitComponentImporter$433, "component") });
var $$splitComponentImporter$432 = () => import("./whatsapp-pro-4V5Ip9-3.mjs");
var Route$436 = createFileRoute("/_crm/dashboard/whatsapp-pro/")({ component: lazyRouteComponent($$splitComponentImporter$432, "component") });
var $$splitComponentImporter$431 = () => import("./whatsapp-5akGMrmd.mjs");
var Route$435 = createFileRoute("/_crm/dashboard/whatsapp/")({ component: lazyRouteComponent($$splitComponentImporter$431, "component") });
var $$splitComponentImporter$430 = () => import("./workspace-ops-DbQN634x.mjs");
var Route$434 = createFileRoute("/_crm/dashboard/workspace-ops/")({ component: lazyRouteComponent($$splitComponentImporter$430, "component") });
var $$splitComponentImporter$429 = () => import("./zapier-JnxF_9om.mjs");
var Route$433 = createFileRoute("/_crm/dashboard/zapier/")({ component: lazyRouteComponent($$splitComponentImporter$429, "component") });
var $$splitComponentImporter$428 = () => import("../_slug-DwgpkhLT.mjs");
var Route$432 = createFileRoute("/_crm/glossary/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$428, "component") });
var $$splitComponentImporter$427 = () => import("../_slug-C0voiqgx.mjs");
var Route$431 = createFileRoute("/_crm/guides/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$427, "component") });
var $$splitComponentImporter$426 = () => import("../_token-DioFUFLr.mjs");
var Route$430 = createFileRoute("/_crm/invite/$token/")({ component: lazyRouteComponent($$splitComponentImporter$426, "component") });
var $$splitComponentImporter$425 = () => import("../_slug-CyQEoeAc.mjs");
var Route$429 = createFileRoute("/_crm/keywords/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$425, "component") });
var $$splitComponentImporter$424 = () => import("../_type-DERsm4W8.mjs");
var Route$428 = createFileRoute("/_crm/objects/$type/")({ component: lazyRouteComponent($$splitComponentImporter$424, "component") });
var $$splitComponentImporter$423 = () => import("./data-D01a-hBJ.mjs");
var Route$427 = createFileRoute("/_crm/platform/data/")({ component: lazyRouteComponent($$splitComponentImporter$423, "component") });
var $$splitComponentImporter$422 = () => import("../_slug-CHvFi74r.mjs");
var Route$426 = createFileRoute("/_crm/product/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$422, "component") });
var $$splitComponentImporter$421 = () => import("./ocr-create-CB55W2KZ.mjs");
var Route$425 = createFileRoute("/_crm/products/ocr-create/")({ component: lazyRouteComponent($$splitComponentImporter$421, "component") });
var $$splitComponentImporter$420 = () => import("./quick-create-DvKuYVo9.mjs");
var Route$424 = createFileRoute("/_crm/products/quick-create/")({ component: lazyRouteComponent($$splitComponentImporter$420, "component") });
var $$splitComponentImporter$419 = () => import("../_id-CCeskSwi.mjs");
var Route$423 = createFileRoute("/_crm/proposal/$id/")({ component: lazyRouteComponent($$splitComponentImporter$419, "component") });
var $$splitComponentImporter$418 = () => import("../_section-DN-JVove.mjs");
var Route$422 = createFileRoute("/_crm/settings/$section/")({ component: lazyRouteComponent($$splitComponentImporter$418, "component") });
var $$splitComponentImporter$417 = () => import("./billing-integrations-DL3WfCUE.mjs");
var Route$421 = createFileRoute("/_crm/settings/billing-integrations/")({ component: lazyRouteComponent($$splitComponentImporter$417, "component") });
var $$splitComponentImporter$416 = () => import("./credits-D8XSl2pN.mjs");
var Route$420 = createFileRoute("/_crm/settings/credits/")({ component: lazyRouteComponent($$splitComponentImporter$416, "component") });
var $$splitComponentImporter$415 = () => import("./data-model-BGbEDhnF.mjs");
var Route$419 = createFileRoute("/_crm/settings/data-model/")({ component: lazyRouteComponent($$splitComponentImporter$415, "component") });
var $$splitComponentImporter$414 = () => import("./payment-gateways-DnJr7SIi.mjs");
var Route$418 = createFileRoute("/_crm/settings/payment-gateways/")({ component: lazyRouteComponent($$splitComponentImporter$414, "component") });
var $$splitComponentImporter$413 = () => import("./receipt-permissions-bqjA_avJ.mjs");
var Route$417 = createFileRoute("/_crm/settings/receipt-permissions/")({ component: lazyRouteComponent($$splitComponentImporter$413, "component") });
var $$splitComponentImporter$412 = () => import("./rgpd-CdNrSH4K.mjs");
var Route$416 = createFileRoute("/_crm/settings/rgpd/")({ component: lazyRouteComponent($$splitComponentImporter$412, "component") });
var $$splitComponentImporter$411 = () => import("./tags-Bzbnsmec.mjs");
var Route$415 = createFileRoute("/_crm/settings/tags/")({ component: lazyRouteComponent($$splitComponentImporter$411, "component") });
var $$splitComponentImporter$410 = () => import("./activity-pLs-bY7q.mjs");
var Route$414 = createFileRoute("/_crm/super-admin-v2/activity/")({ component: lazyRouteComponent($$splitComponentImporter$410, "component") });
var $$splitComponentImporter$409 = () => import("./ai-CWsDbWTq.mjs");
var Route$413 = createFileRoute("/_crm/super-admin-v2/ai/")({ component: lazyRouteComponent($$splitComponentImporter$409, "component") });
var $$splitComponentImporter$408 = () => import("./alerts-aQWjsYsU.mjs");
var Route$412 = createFileRoute("/_crm/super-admin-v2/alerts/")({ component: lazyRouteComponent($$splitComponentImporter$408, "component") });
var $$splitComponentImporter$407 = () => import("./billing-BuGCVU1a.mjs");
var Route$411 = createFileRoute("/_crm/super-admin-v2/billing/")({ component: lazyRouteComponent($$splitComponentImporter$407, "component") });
var $$splitComponentImporter$406 = () => import("./bugs-B1KvCOyQ.mjs");
var Route$410 = createFileRoute("/_crm/super-admin-v2/bugs/")({ component: lazyRouteComponent($$splitComponentImporter$406, "component") });
var $$splitComponentImporter$405 = () => import("./features-CjA3NTCU.mjs");
var Route$409 = createFileRoute("/_crm/super-admin-v2/features/")({ component: lazyRouteComponent($$splitComponentImporter$405, "component") });
var $$splitComponentImporter$404 = () => import("./incidents-0AYx96PX.mjs");
var Route$408 = createFileRoute("/_crm/super-admin-v2/incidents/")({ component: lazyRouteComponent($$splitComponentImporter$404, "component") });
var $$splitComponentImporter$403 = () => import("./limits-BER9DhXk.mjs");
var Route$407 = createFileRoute("/_crm/super-admin-v2/limits/")({ component: lazyRouteComponent($$splitComponentImporter$403, "component") });
var $$splitComponentImporter$402 = () => import("./moderation-DqCUGBS9.mjs");
var Route$406 = createFileRoute("/_crm/super-admin-v2/moderation/")({ component: lazyRouteComponent($$splitComponentImporter$402, "component") });
var $$splitComponentImporter$401 = () => import("./payments-CfbHiMD8.mjs");
var Route$405 = createFileRoute("/_crm/super-admin-v2/payments/")({ component: lazyRouteComponent($$splitComponentImporter$401, "component") });
var $$splitComponentImporter$400 = () => import("./permissions-DxWr115h.mjs");
var Route$404 = createFileRoute("/_crm/super-admin-v2/permissions/")({ component: lazyRouteComponent($$splitComponentImporter$400, "component") });
var $$splitComponentImporter$399 = () => import("./pricing-DgN1i-l3.mjs");
var Route$403 = createFileRoute("/_crm/super-admin-v2/pricing/")({ component: lazyRouteComponent($$splitComponentImporter$399, "component") });
var $$splitComponentImporter$398 = () => import("./rollout-DozWC5A6.mjs");
var Route$402 = createFileRoute("/_crm/super-admin-v2/rollout/")({ component: lazyRouteComponent($$splitComponentImporter$398, "component") });
var $$splitComponentImporter$397 = () => import("./settings-ClX-VYYU.mjs");
var Route$401 = createFileRoute("/_crm/super-admin-v2/settings/")({ component: lazyRouteComponent($$splitComponentImporter$397, "component") });
var $$splitComponentImporter$396 = () => import("./stripe-B4Y1p71T.mjs");
var Route$400 = createFileRoute("/_crm/super-admin-v2/stripe/")({ component: lazyRouteComponent($$splitComponentImporter$396, "component") });
var $$splitComponentImporter$395 = () => import("./subscriptions-D4SIccIM.mjs");
var Route$399 = createFileRoute("/_crm/super-admin-v2/subscriptions/")({ component: lazyRouteComponent($$splitComponentImporter$395, "component") });
var $$splitComponentImporter$394 = () => import("./users-4IpO6ZKg.mjs");
var Route$398 = createFileRoute("/_crm/super-admin-v2/users/")({ component: lazyRouteComponent($$splitComponentImporter$394, "component") });
var $$splitComponentImporter$393 = () => import("./workspace-menus-DSV9lRXB.mjs");
var Route$397 = createFileRoute("/_crm/super-admin-v2/workspace-menus/")({ component: lazyRouteComponent($$splitComponentImporter$393, "component") });
var $$splitComponentImporter$392 = () => import("./workspaces-DUmuQO0t.mjs");
var Route$396 = createFileRoute("/_crm/super-admin-v2/workspaces/")({ component: lazyRouteComponent($$splitComponentImporter$392, "component") });
var $$splitComponentImporter$391 = () => import("../_slug-BuYDwnkP.mjs");
var Route$395 = createFileRoute("/_crm/templates/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$391, "component") });
var $$splitComponentImporter$390 = () => import("../_slug-Ccb-okN7.mjs");
var Route$394 = createFileRoute("/_crm/tools/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$390, "component") });
var $$splitComponentImporter$389 = () => import("./keyword-ideas-CvhqE4nW.mjs");
var Route$393 = createFileRoute("/_crm/tools/keyword-ideas/")({ component: lazyRouteComponent($$splitComponentImporter$389, "component") });
var $$splitComponentImporter$388 = () => import("../_slug-GzDo_z5Z.mjs");
var Route$392 = createFileRoute("/_marketing/funcionalidades/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$388, "component") });
var ApiAuthError = class extends Error {};
var authSetups = /* #__PURE__ */ Object.assign({});
var apiAuthModules = /* #__PURE__ */ Object.assign({ "/src/lib/supabase-auth-api.server.ts": () => import("./supabase-auth-api.server-BB4d0aKy.mjs") });
async function authenticateApiRequest(request, allowAnonymous = false) {
	const setup = authSetups["/src/integrations/auth/setup.ts"];
	const hasLovableBinding = Boolean(apiAuthModules["/src/lib/lovable-auth-api.server.ts"]);
	let path = "/src/lib/supabase-auth-api.server.ts";
	if (setup || hasLovableBinding) {
		if (setup?.AUTH_SETUP !== "lovable-auth") throw new Error("Unsupported or missing generated auth setup");
		path = "/src/lib/lovable-auth-api.server.ts";
	}
	const loadBinding = apiAuthModules[path];
	if (!loadBinding) throw new Error(`Missing ${path}. Run the project's Expo auth skill after expo-backend-api.`);
	const identity = await (await loadBinding()).authenticateApiRequest(request, allowAnonymous);
	if (!identity) throw new ApiAuthError("Sign-in required");
	return identity;
}
var API_CONTRACT = Symbol.for("lovable.apiContract");
var ApiRouteError = class extends Error {
	status;
	constructor(status, message) {
		super(message);
		this.name = "ApiRouteError";
		this.status = status;
	}
};
function apiError(status, message) {
	return new ApiRouteError(status, message);
}
var NO_INPUT = _undefined();
function isRetired(entry) {
	return "retired" in entry;
}
function checkPrevious({ operation, previous = [] }, older) {
	const fail = (problem) => {
		throw new Error(`${operation.name}: withPrevious ${problem}`);
	};
	if (!Number.isInteger(older.until) || older.until < 1) fail("needs until as a whole number of 1 or more");
	const newer = previous[previous.length - 1];
	if (newer && older.until >= newer.until) fail(`until ${older.until} must be below ${newer.until}, the entry before it`);
	if (isRetired(older)) return;
	if (!older.input !== !older.up) fail(`until ${older.until} needs input and up together`);
	if (!older.output !== !older.down) fail(`until ${older.until} needs output and down together`);
	if (!older.input && !older.output) fail(`until ${older.until} declares neither an input nor an output`);
}
function versioned(entry) {
	const withPrevious = (older) => {
		checkPrevious(entry, older);
		const next = {
			...entry,
			previous: [...entry.previous ?? [], older]
		};
		return isRetired(older) ? next : versioned(next);
	};
	return {
		...entry,
		withPrevious
	};
}
function define(method) {
	return (operation) => versioned({
		method,
		operation
	});
}
var apiGet = define("GET");
var ALLOWED_HEADERS = "Content-Type, Authorization, API-Version, App-Version, App-Platform, App-Env";
var MAX_BODY_BYTES = 1 << 20;
function corsHeaders(methods) {
	return {
		"Access-Control-Allow-Origin": "*",
		"Access-Control-Allow-Methods": methods,
		"Access-Control-Allow-Headers": ALLOWED_HEADERS
	};
}
async function readBody(request) {
	if (Number(request.headers.get("Content-Length")) > MAX_BODY_BYTES) throw apiError(413, "Request body too large");
	if (!request.body) return "";
	const reader = request.body.getReader();
	const decoder = new TextDecoder();
	let received = 0;
	let text = "";
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		received += value.byteLength;
		if (received > MAX_BODY_BYTES) {
			await reader.cancel();
			throw apiError(413, "Request body too large");
		}
		text += decoder.decode(value, { stream: true });
	}
	return text + decoder.decode();
}
async function readInput(request, method, params) {
	const fromPath = params && typeof params === "object" ? params : {};
	let fromRequest = void 0;
	if (method === "GET" || method === "DELETE") {
		const raw = new URL(request.url).searchParams.get("input");
		if (raw !== null) fromRequest = JSON.parse(raw);
	} else {
		const text = await readBody(request);
		if (text) fromRequest = JSON.parse(text);
	}
	if (Object.keys(fromPath).length === 0) return fromRequest;
	if (fromRequest !== void 0 && (typeof fromRequest !== "object" || fromRequest === null || Array.isArray(fromRequest))) throw apiError(400, "Input must be a JSON object");
	return {
		...fromRequest,
		...fromPath
	};
}
var SUPABASE_ERROR_ANSWERS = {
	PGRST116: {
		status: 404,
		message: "Not found"
	},
	"42501": {
		status: 403,
		message: "Not allowed"
	},
	"23505": {
		status: 409,
		message: "Already exists"
	}
};
function supabaseErrorAnswer(error) {
	const code = error && typeof error === "object" ? error.code : void 0;
	return typeof code === "string" ? SUPABASE_ERROR_ANSWERS[code] : void 0;
}
function isNewSupabaseApiKey(value) {
	return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}
function createSupabaseFetch(supabaseKey, getAccessToken) {
	return async (input, init) => {
		const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : void 0);
		if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
		if (isNewSupabaseApiKey(supabaseKey) && headers.get("Authorization") === `Bearer ${supabaseKey}`) headers.delete("Authorization");
		const token = await getAccessToken();
		if (token) headers.set("Authorization", `Bearer ${token}`);
		headers.set("apikey", supabaseKey);
		return fetch(input, {
			...init,
			headers
		});
	};
}
function createApiDatabaseClient(getAccessToken) {
	const url = process.env["SUPABASE_URL"];
	const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
	if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY. Connect Supabase in Lovable Cloud.");
	return createClient(url, key, {
		global: { fetch: createSupabaseFetch(key, getAccessToken) },
		auth: {
			storage: void 0,
			persistSession: false,
			autoRefreshToken: false
		}
	});
}
function callerApiVersion(request) {
	const core = (request.headers.get("API-Version") ?? "").split(/[+-]/)[0] ?? "";
	const match = /^(\d+)(\.\d+){0,2}$/.exec(core);
	return match ? Number(match[1]) : 1;
}
function respond(entry, cors) {
	const { method, operation, previous = [] } = entry;
	const currentInput = operation.input ?? NO_INPUT;
	const retired = previous.find(isRetired);
	const older = previous.filter((schema) => !isRetired(schema));
	const inputs = [];
	older.forEach((previous, i) => inputs.push(previous.input ?? inputs[i - 1] ?? currentInput));
	return async ({ request, params }) => {
		const json = (body, status = 200) => Response.json(body, {
			status,
			headers: cors
		});
		const mismatch = (what, issues) => {
			console.error(`[api] ${operation.name}: ${what} does not match its schema`, issues);
			return json({ error: "Internal error" }, 500);
		};
		try {
			const { userId, getDataAccessToken } = await authenticateApiRequest(request, operation.public);
			const version = callerApiVersion(request);
			if (retired && version <= retired.until) return json({ error: "Update required" }, 426);
			let picked = -1;
			older.forEach((previous, i) => {
				if (version <= previous.until) picked = i;
			});
			const supabase = createApiDatabaseClient(getDataAccessToken);
			let raw;
			try {
				raw = await readInput(request, method, params);
			} catch (error) {
				if (error instanceof ApiRouteError) throw error;
				return json({ error: "Input is not valid JSON" }, 400);
			}
			const inputSchema = inputs[picked] ?? currentInput;
			if (raw === void 0 && inputSchema !== NO_INPUT) {
				if (!(inputSchema !== currentInput && inputSchema.safeParse(void 0).success)) raw = {};
			}
			const parsedInput = inputSchema.safeParse(raw);
			if (!parsedInput.success) return json({
				error: "Invalid input",
				issues: parsedInput.error.issues
			}, 400);
			let input = parsedInput.data;
			for (let i = picked; i >= 0; i--) {
				const up = older[i]?.up;
				if (!up) continue;
				const newer = (inputs[i - 1] ?? currentInput).safeParse(up(input));
				if (!newer.success) return mismatch(`input translated up from API-Version ${older[i]?.until}`, newer.error.issues);
				input = newer.data;
			}
			const result = await operation.handler({
				input,
				supabase,
				userId,
				request
			});
			const parsedOutput = operation.output.safeParse(result);
			if (!parsedOutput.success) return mismatch("output", parsedOutput.error.issues);
			let output = parsedOutput.data;
			for (let i = 0; i <= picked; i++) {
				const previous = older[i];
				if (!previous?.down) continue;
				const translated = previous.output.safeParse(previous.down(output));
				if (!translated.success) return mismatch(`output translated down to API-Version ${previous.until}`, translated.error.issues);
				output = translated.data;
			}
			return json(output ?? null);
		} catch (error) {
			if (error instanceof ApiAuthError) return json({ error: error.message }, 401);
			if (error instanceof ApiRouteError && error.status < 500) return json({ error: error.message }, error.status);
			const answer = supabaseErrorAnswer(error);
			if (answer) {
				console.warn(`[api] ${operation.name}: ${answer.message}`, error);
				return json({ error: answer.message }, answer.status);
			}
			console.error(`[api] ${operation.name} failed`, error);
			return json({ error: "Internal error" }, 500);
		}
	};
}
function apiHandlers(...entries) {
	const methods = entries.map((entry) => entry.method);
	const duplicate = methods.find((method, i) => methods.indexOf(method) !== i);
	if (duplicate) throw new Error(`apiHandlers: ${duplicate} is declared twice`);
	const cors = corsHeaders([...methods, "OPTIONS"].join(", "));
	const handlers = { OPTIONS: async () => new Response(null, {
		status: 204,
		headers: cors
	}) };
	for (const entry of entries) handlers[entry.method] = respond(entry, cors);
	Object.defineProperty(handlers, API_CONTRACT, {
		value: entries,
		enumerable: false
	});
	return handlers;
}
var MobileWorkspace = object({
	id: uuid(),
	name: string(),
	role: string()
});
var MobileTaskDue = _enum([
	"overdue",
	"today",
	"tomorrow",
	"week",
	"later",
	"none"
]);
var MobileTask = object({
	id: uuid(),
	title: string(),
	dueAt: datetime({ offset: true }).nullable(),
	due: MobileTaskDue,
	timeLabel: string().nullable(),
	priority: string().nullable(),
	relatedType: string().nullable()
});
var MobileLead = object({
	id: uuid(),
	name: string(),
	companyName: string().nullable(),
	phone: string().nullable(),
	email: string().nullable(),
	status: string().nullable(),
	source: string().nullable(),
	isNew: boolean(),
	createdAt: datetime({ offset: true })
});
var WorkspaceInput = object({ workspaceId: uuid() });
var Route$391 = createFileRoute("/api/public/mobile/leads")({ server: { handlers: apiHandlers(apiGet({
	name: "listLeads",
	summary: "Leads ativas do espaço de trabalho, mais recentes primeiro, por páginas.",
	input: object({
		workspaceId: uuid(),
		search: string().trim().max(80).optional(),
		offset: number().int().min(0).max(1e5).optional()
	}),
	output: object({
		leads: array(MobileLead),
		nextOffset: number().int().nullable()
	}),
	handler: async ({ input, supabase }) => {
		const { fetchLeadsPage } = await import("./mobile-crm.server-DeLX6xpX.mjs");
		return fetchLeadsPage(supabase, input.workspaceId, input.search ?? "", input.offset ?? 0);
	}
})) } });
var Route$390 = createFileRoute("/api/public/mobile/tasks")({ server: { handlers: apiHandlers(apiGet({
	name: "listMyTasks",
	summary: "Tarefas pendentes do utilizador, por prazo.",
	input: WorkspaceInput,
	output: object({ tasks: array(MobileTask) }),
	handler: async ({ input, supabase, userId }) => {
		const { fetchMyPendingTasks } = await import("./mobile-crm.server-DeLX6xpX.mjs");
		return { tasks: await fetchMyPendingTasks(supabase, input.workspaceId, userId) };
	}
})) } });
var Route$389 = createFileRoute("/api/public/mobile/today")({ server: { handlers: apiHandlers(apiGet({
	name: "getToday",
	summary: "O que há para tratar agora: tarefas atrasadas e de hoje, e leads novas.",
	input: WorkspaceInput,
	output: object({
		tasks: array(MobileTask),
		upcomingCount: number().int(),
		newLeadsCount: number().int(),
		newLeads: array(MobileLead)
	}),
	handler: async ({ input, supabase, userId }) => {
		const { fetchMyPendingTasks, fetchNewLeads, pickDueNow } = await import("./mobile-crm.server-DeLX6xpX.mjs");
		const [tasks, leads] = await Promise.all([fetchMyPendingTasks(supabase, input.workspaceId, userId), fetchNewLeads(supabase, input.workspaceId)]);
		const dueNow = pickDueNow(tasks);
		return {
			tasks: dueNow,
			upcomingCount: tasks.length - dueNow.length,
			newLeadsCount: leads.count,
			newLeads: leads.leads
		};
	}
})) } });
var Route$388 = createFileRoute("/api/public/mobile/workspaces")({ server: { handlers: apiHandlers(apiGet({
	name: "listWorkspaces",
	summary: "Espaços de trabalho a que o utilizador pertence.",
	output: object({ workspaces: array(MobileWorkspace) }),
	handler: async ({ supabase, userId }) => {
		const { data, error } = await supabase.from("workspace_members").select("role, workspaces(id, name)").eq("user_id", userId).order("created_at", { ascending: true }).limit(200);
		if (error) throw error;
		return { workspaces: (data ?? []).flatMap((row) => {
			const workspace = Array.isArray(row.workspaces) ? row.workspaces[0] : row.workspaces;
			return workspace ? [{
				id: workspace.id,
				name: workspace.name,
				role: String(row.role)
			}] : [];
		}) };
	}
})) } });
var $$splitComponentImporter$387 = () => import("../_pageSlug-Gkw576ue.mjs");
var Route$387 = createFileRoute("/bio/$workspaceSlug/$pageSlug/")({ component: lazyRouteComponent($$splitComponentImporter$387, "component") });
var $$splitComponentImporter$386 = () => import("../_jobSlug-BpniygCh.mjs");
var Route$386 = createFileRoute("/careers/$workspaceSlug/$jobSlug/")({ component: lazyRouteComponent($$splitComponentImporter$386, "component") });
var $$splitComponentImporter$385 = () => import("./dashboard-zoTy_muD.mjs");
var Route$385 = createFileRoute("/careers/$workspaceSlug/dashboard/")({ component: lazyRouteComponent($$splitComponentImporter$385, "component") });
var $$splitComponentImporter$384 = () => import("./login-jemwzf4I.mjs");
var Route$384 = createFileRoute("/careers/$workspaceSlug/login/")({ component: lazyRouteComponent($$splitComponentImporter$384, "component") });
var $$splitComponentImporter$383 = () => import("./register-worker-_T3wzk6Z.mjs");
var Route$383 = createFileRoute("/careers/$workspaceSlug/register-worker/")({ component: lazyRouteComponent($$splitComponentImporter$383, "component") });
var $$splitComponentImporter$382 = () => import("./register-Ax7Jg9CS.mjs");
var Route$382 = createFileRoute("/careers/$workspaceSlug/register/")({ component: lazyRouteComponent($$splitComponentImporter$382, "component") });
var $$splitComponentImporter$381 = () => import("./worker-dashboard-BKGj0WXR.mjs");
var Route$381 = createFileRoute("/careers/$workspaceSlug/worker-dashboard/")({ component: lazyRouteComponent($$splitComponentImporter$381, "component") });
var $$splitComponentImporter$380 = () => import("./thank-you-C1BfFZcg.mjs");
var Route$380 = createFileRoute("/checkout/$funnelSlug/thank-you/")({ component: lazyRouteComponent($$splitComponentImporter$380, "component") });
var $$splitComponentImporter$379 = () => import("../_token-DSXWFPVQ.mjs");
var Route$379 = createFileRoute("/checkout/recover/$token/")({ component: lazyRouteComponent($$splitComponentImporter$379, "component") });
var $$splitComponentImporter$378 = () => import("./catalog-pages-CJYSRyRr.mjs");
var Route$378 = createFileRoute("/client/admin/catalog-pages/")({ component: lazyRouteComponent($$splitComponentImporter$378, "component") });
var $$splitComponentImporter$377 = () => import("./slides-CbpmDcwp.mjs");
var Route$377 = createFileRoute("/client/admin/slides/")({ component: lazyRouteComponent($$splitComponentImporter$377, "component") });
var $$splitComponentImporter$376 = () => import("./grid-D-CxP8zA.mjs");
var Route$376 = createFileRoute("/client/catalog/grid/")({ component: lazyRouteComponent($$splitComponentImporter$376, "component") });
var $$splitComponentImporter$375 = () => import("../_slug-DFrHYHZq.mjs");
var Route$375 = createFileRoute("/client/diagnosis/$slug/")({ component: lazyRouteComponent($$splitComponentImporter$375, "component") });
var $$splitComponentImporter$374 = () => import("./consumption-C9VjbVpR.mjs");
var Route$374 = createFileRoute("/client/insights/consumption/")({ component: lazyRouteComponent($$splitComponentImporter$374, "component") });
var $$splitComponentImporter$373 = () => import("./rankings-vlRLfbAW.mjs");
var Route$373 = createFileRoute("/client/insights/rankings/")({ component: lazyRouteComponent($$splitComponentImporter$373, "component") });
var $$splitComponentImporter$372 = () => import("../_token-C6sEOx3Q.mjs");
var Route$372 = createFileRoute("/client/invite/$token/")({ component: lazyRouteComponent($$splitComponentImporter$372, "component") });
var $$splitComponentImporter$371 = () => import("../_id-gc98k4LU.mjs");
var Route$371 = createFileRoute("/client/orders/$id/")({ component: lazyRouteComponent($$splitComponentImporter$371, "component") });
var $$splitComponentImporter$370 = () => import("../_id-Csgm2Fh-.mjs");
var Route$370 = createFileRoute("/client/protocol/$id/")({ component: lazyRouteComponent($$splitComponentImporter$370, "component") });
var $$splitComponentImporter$369 = () => import("../_ticketId-DnllyrJH.mjs");
var Route$369 = createFileRoute("/client/support/$ticketId/")({ component: lazyRouteComponent($$splitComponentImporter$369, "component") });
var $$splitComponentImporter$368 = () => import("./auth-CctgmTMo.mjs");
var Route$368 = createFileRoute("/club/$slug/auth/")({ component: lazyRouteComponent($$splitComponentImporter$368, "component") });
var $$splitComponentImporter$367 = () => import("./anuncios-BI7JfzXy.mjs");
var Route$367 = createFileRoute("/club/fastclub/anuncios/")({ component: lazyRouteComponent($$splitComponentImporter$367, "component") });
var $$splitComponentImporter$366 = () => import("./atualizacoes-C7CmTvjS.mjs");
var Route$366 = createFileRoute("/club/fastclub/atualizacoes/")({ component: lazyRouteComponent($$splitComponentImporter$366, "component") });
var $$splitComponentImporter$365 = () => import("./demos-RdEGU6Bo.mjs");
var Route$365 = createFileRoute("/club/fastclub/demos/")({ component: lazyRouteComponent($$splitComponentImporter$365, "component") });
var $$splitComponentImporter$364 = () => import("./desafio-7-dias-DB8qLSyB.mjs");
var Route$364 = createFileRoute("/club/fastclub/desafio-7-dias/")({ component: lazyRouteComponent($$splitComponentImporter$364, "component") });
var $$splitComponentImporter$363 = () => import("./fastmatch-Bgy4oqkL.mjs");
var Route$363 = createFileRoute("/club/fastclub/fastmatch/")({ component: lazyRouteComponent($$splitComponentImporter$363, "component") });
var $$splitComponentImporter$362 = () => import("./forum-CyvLWjn1.mjs");
var Route$362 = createFileRoute("/club/fastclub/forum/")({ component: lazyRouteComponent($$splitComponentImporter$362, "component") });
var $$splitComponentImporter$361 = () => import("./hot-seats-Cis2ImNM.mjs");
var Route$361 = createFileRoute("/club/fastclub/hot-seats/")({ component: lazyRouteComponent($$splitComponentImporter$361, "component") });
var $$splitComponentImporter$360 = () => import("./ia-avancada-BPvzMFse.mjs");
var Route$360 = createFileRoute("/club/fastclub/ia-avancada/")({ component: lazyRouteComponent($$splitComponentImporter$360, "component") });
var $$splitComponentImporter$359 = () => import("./implementacao-0td_2PqL.mjs");
var Route$359 = createFileRoute("/club/fastclub/implementacao/")({ component: lazyRouteComponent($$splitComponentImporter$359, "component") });
var $$splitComponentImporter$358 = () => import("./laboratorio-DLuilIH4.mjs");
var Route$358 = createFileRoute("/club/fastclub/laboratorio/")({ component: lazyRouteComponent($$splitComponentImporter$358, "component") });
var $$splitComponentImporter$357 = () => import("./metodo-pare-Co5VBkL2.mjs");
var Route$357 = createFileRoute("/club/fastclub/metodo-pare/")({ component: lazyRouteComponent($$splitComponentImporter$357, "component") });
var $$splitComponentImporter$356 = () => import("./missao-semana-pRSKOtET.mjs");
var Route$356 = createFileRoute("/club/fastclub/missao-semana/")({ component: lazyRouteComponent($$splitComponentImporter$356, "component") });
var $$splitComponentImporter$355 = () => import("./rede-privada--BqL44xK.mjs");
var Route$355 = createFileRoute("/club/fastclub/rede-privada/")({ component: lazyRouteComponent($$splitComponentImporter$355, "component") });
var $$splitComponentImporter$354 = () => import("./resultados-Be_NHqDM.mjs");
var Route$354 = createFileRoute("/club/fastclub/resultados/")({ component: lazyRouteComponent($$splitComponentImporter$354, "component") });
var $$splitComponentImporter$353 = () => import("./rewards-D9EG0mow.mjs");
var Route$353 = createFileRoute("/club/fastclub/rewards/")({ component: lazyRouteComponent($$splitComponentImporter$353, "component") });
var $$splitComponentImporter$352 = () => import("./start-here-Cc2fXWq_.mjs");
var Route$352 = createFileRoute("/club/fastclub/start-here/")({ component: lazyRouteComponent($$splitComponentImporter$352, "component") });
var $$splitComponentImporter$351 = () => import("./apply-3Lk8-C52.mjs");
var Route$351 = createFileRoute("/club/fastclub_/apply/")({ component: lazyRouteComponent($$splitComponentImporter$351, "component") });
var $$splitComponentImporter$350 = () => import("../_pageSlug-iTQVQzIF.mjs");
var Route$350 = createFileRoute("/lp/$workspaceSlug/$pageSlug/")({ component: lazyRouteComponent($$splitComponentImporter$350, "component") });
var $$splitComponentImporter$349 = () => import("../_id-dHHtrX1j.mjs");
var Route$349 = createFileRoute("/marketplace/$workspaceSlug/$id/")({ component: lazyRouteComponent($$splitComponentImporter$349, "component") });
var $$splitComponentImporter$348 = () => import("./create-pY4okL3u.mjs");
var Route$348 = createFileRoute("/marketplace/$workspaceSlug/create/")({ component: lazyRouteComponent($$splitComponentImporter$348, "component") });
var $$splitComponentImporter$347 = () => import("./go-live-s9SICWYy.mjs");
var Route$347 = createFileRoute("/marketplace/$workspaceSlug/go-live/")({ component: lazyRouteComponent($$splitComponentImporter$347, "component") });
var $$splitComponentImporter$346 = () => import("./lives-Biw70gZn.mjs");
var Route$346 = createFileRoute("/marketplace/$workspaceSlug/lives/")({ component: lazyRouteComponent($$splitComponentImporter$346, "component") });
var $$splitComponentImporter$345 = () => import("./search-Fd_kCKDl.mjs");
var Route$345 = createFileRoute("/marketplace/$workspaceSlug/search/")({ component: lazyRouteComponent($$splitComponentImporter$345, "component") });
var $$splitComponentImporter$344 = () => import("./sell-dIS8AP5F.mjs");
var Route$344 = createFileRoute("/marketplace/$workspaceSlug/sell/")({ component: lazyRouteComponent($$splitComponentImporter$344, "component") });
var $$splitComponentImporter$343 = () => import("./sponsor-BTttAS3D.mjs");
var Route$343 = createFileRoute("/marketplace/$workspaceSlug/sponsor/")({ component: lazyRouteComponent($$splitComponentImporter$343, "component") });
var $$splitComponentImporter$342 = () => import("../_id-r6nevqKG.mjs");
var Route$342 = createFileRoute("/marketplace/lives/$id/")({ component: lazyRouteComponent($$splitComponentImporter$342, "component") });
var $$splitComponentImporter$341 = () => import("./studio-Me3L37ld.mjs");
var Route$341 = createFileRoute("/marketplace/lives/studio/")({ component: lazyRouteComponent($$splitComponentImporter$341, "component") });
var $$splitComponentImporter$340 = () => import("../_token-CcCnK1XK.mjs");
var Route$340 = createFileRoute("/pay/invoice/$token/")({ component: lazyRouteComponent($$splitComponentImporter$340, "component") });
var $$splitComponentImporter$339 = () => import("../_token-CKDYS-e5.mjs");
var Route$339 = createFileRoute("/portal/onboarding/$token/")({ component: lazyRouteComponent($$splitComponentImporter$339, "component") });
var $$splitComponentImporter$338 = () => import("../_token-B5KnTGNn.mjs");
var Route$338 = createFileRoute("/portal/proposal/$token/")({ component: lazyRouteComponent($$splitComponentImporter$338, "component") });
var $$splitComponentImporter$337 = () => import("./cancel-DH8YUwT_.mjs");
var Route$337 = createFileRoute("/store/$workspaceSlug/cancel/")({ component: lazyRouteComponent($$splitComponentImporter$337, "component") });
var $$splitComponentImporter$336 = () => import("./checkout-6D1HvLhG.mjs");
var Route$336 = createFileRoute("/store/$workspaceSlug/checkout/")({ component: lazyRouteComponent($$splitComponentImporter$336, "component") });
var $$splitComponentImporter$335 = () => import("./cookies-kWpwukt2.mjs");
var Route$335 = createFileRoute("/store/$workspaceSlug/cookies/")({ component: lazyRouteComponent($$splitComponentImporter$335, "component") });
var $$splitComponentImporter$334 = () => import("./downloads-BK5o3SK8.mjs");
var Route$334 = createFileRoute("/store/$workspaceSlug/downloads/")({ component: lazyRouteComponent($$splitComponentImporter$334, "component") });
var $$splitComponentImporter$333 = () => import("./empresas-DjEbsMqv.mjs");
var Route$333 = createFileRoute("/store/$workspaceSlug/empresas/")({ component: lazyRouteComponent($$splitComponentImporter$333, "component") });
var $$splitComponentImporter$332 = () => import("./gift-cards-BQZLI8BT.mjs");
var Route$332 = createFileRoute("/store/$workspaceSlug/gift-cards/")({ component: lazyRouteComponent($$splitComponentImporter$332, "component") });
var $$splitComponentImporter$331 = () => import("./loyalty-DmILqusW.mjs");
var Route$331 = createFileRoute("/store/$workspaceSlug/loyalty/")({ component: lazyRouteComponent($$splitComponentImporter$331, "component") });
var $$splitComponentImporter$330 = () => import("./orders-CvNdVIB7.mjs");
var Route$330 = createFileRoute("/store/$workspaceSlug/orders/")({ component: lazyRouteComponent($$splitComponentImporter$330, "component") });
var $$splitComponentImporter$329 = () => import("./privacy-Ba0VlwWL.mjs");
var Route$329 = createFileRoute("/store/$workspaceSlug/privacy/")({ component: lazyRouteComponent($$splitComponentImporter$329, "component") });
var $$splitComponentImporter$328 = () => import("./referrals-Cz1Sj1kf.mjs");
var Route$328 = createFileRoute("/store/$workspaceSlug/referrals/")({ component: lazyRouteComponent($$splitComponentImporter$328, "component") });
var $$splitComponentImporter$327 = () => import("./success-qrIDBr1D.mjs");
var Route$327 = createFileRoute("/store/$workspaceSlug/success/")({ component: lazyRouteComponent($$splitComponentImporter$327, "component") });
var $$splitComponentImporter$326 = () => import("./terms-ClsT6eDs.mjs");
var Route$326 = createFileRoute("/store/$workspaceSlug/terms/")({ component: lazyRouteComponent($$splitComponentImporter$326, "component") });
var $$splitComponentImporter$325 = () => import("./wishlist-DSi2zhtR.mjs");
var Route$325 = createFileRoute("/store/$workspaceSlug/wishlist/")({ component: lazyRouteComponent($$splitComponentImporter$325, "component") });
var $$splitComponentImporter$324 = () => import("./consent-p_IA2MCs.mjs");
var Route$324 = createFileRoute("/_crm/.lovable/oauth/consent/")({ component: lazyRouteComponent($$splitComponentImporter$324, "component") });
var $$splitComponentImporter$323 = () => import("./accounts-Y_z2Dsmq.mjs");
var Route$323 = createFileRoute("/_crm/dashboard/account-brief/accounts/")({ component: lazyRouteComponent($$splitComponentImporter$323, "component") });
var $$splitComponentImporter$322 = () => import("./alerts-CoYhb8I1.mjs");
var Route$322 = createFileRoute("/_crm/dashboard/account-brief/alerts/")({ component: lazyRouteComponent($$splitComponentImporter$322, "component") });
var $$splitComponentImporter$321 = () => import("./analysis-Bo9G_2h6.mjs");
var Route$321 = createFileRoute("/_crm/dashboard/account-brief/analysis/")({ component: lazyRouteComponent($$splitComponentImporter$321, "component") });
var $$splitComponentImporter$320 = () => import("./batch-_kf0Vqza.mjs");
var Route$320 = createFileRoute("/_crm/dashboard/account-brief/batch/")({ component: lazyRouteComponent($$splitComponentImporter$320, "component") });
var $$splitComponentImporter$319 = () => import("./compare-z2_CT0GO.mjs");
var Route$319 = createFileRoute("/_crm/dashboard/account-brief/compare/")({ component: lazyRouteComponent($$splitComponentImporter$319, "component") });
var $$splitComponentImporter$318 = () => import("./health-BtB2eoAs.mjs");
var Route$318 = createFileRoute("/_crm/dashboard/account-brief/health/")({ component: lazyRouteComponent($$splitComponentImporter$318, "component") });
var $$splitComponentImporter$317 = () => import("./kpis-BcdPO-Fn.mjs");
var Route$317 = createFileRoute("/_crm/dashboard/account-brief/kpis/")({ component: lazyRouteComponent($$splitComponentImporter$317, "component") });
var $$splitComponentImporter$316 = () => import("./notifications-JTun12ej.mjs");
var Route$316 = createFileRoute("/_crm/dashboard/account-brief/notifications/")({ component: lazyRouteComponent($$splitComponentImporter$316, "component") });
var $$splitComponentImporter$315 = () => import("./onboarding-_XubjmFt.mjs");
var Route$315 = createFileRoute("/_crm/dashboard/account-brief/onboarding/")({ component: lazyRouteComponent($$splitComponentImporter$315, "component") });
var $$splitComponentImporter$314 = () => import("./score-admin-Dh_kmJCv.mjs");
var Route$314 = createFileRoute("/_crm/dashboard/account-brief/score-admin/")({ component: lazyRouteComponent($$splitComponentImporter$314, "component") });
var $$splitComponentImporter$313 = () => import("./segments-DS7dH7Jw.mjs");
var Route$313 = createFileRoute("/_crm/dashboard/account-brief/segments/")({ component: lazyRouteComponent($$splitComponentImporter$313, "component") });
var $$splitComponentImporter$312 = () => import("./settings-NRbuDX2F.mjs");
var Route$312 = createFileRoute("/_crm/dashboard/account-brief/settings/")({ component: lazyRouteComponent($$splitComponentImporter$312, "component") });
var $$splitComponentImporter$311 = () => import("./trial-demo-Ccm6GaCI.mjs");
var Route$311 = createFileRoute("/_crm/dashboard/account-brief/trial-demo/")({ component: lazyRouteComponent($$splitComponentImporter$311, "component") });
var $$splitComponentImporter$310 = () => import("./watchlist-CmwKpPNw.mjs");
var Route$310 = createFileRoute("/_crm/dashboard/account-brief/watchlist/")({ component: lazyRouteComponent($$splitComponentImporter$310, "component") });
var $$splitComponentImporter$309 = () => import("./account-brief-C34QvBzj.mjs");
var Route$309 = createFileRoute("/_crm/dashboard/admin/account-brief/")({ component: lazyRouteComponent($$splitComponentImporter$309, "component") });
var $$splitComponentImporter$308 = () => import("./activation-DIH6fOgt.mjs");
var Route$308 = createFileRoute("/_crm/dashboard/admin/activation/")({ component: lazyRouteComponent($$splitComponentImporter$308, "component") });
var $$splitComponentImporter$307 = () => import("./marketplace-SzRZmL5P.mjs");
var Route$307 = createFileRoute("/_crm/dashboard/admin/marketplace/")({ component: lazyRouteComponent($$splitComponentImporter$307, "component") });
var $$splitComponentImporter$306 = () => import("./admin-B6TgHJbN.mjs");
var Route$306 = createFileRoute("/_crm/dashboard/affiliates/admin/")({ component: lazyRouteComponent($$splitComponentImporter$306, "component") });
var $$splitComponentImporter$305 = () => import("../_id-B7XAwT6i.mjs");
var Route$305 = createFileRoute("/_crm/dashboard/ai-agents/$id/")({ component: lazyRouteComponent($$splitComponentImporter$305, "component") });
var $$splitComponentImporter$304 = () => import("./executions-DC7TAsvT.mjs");
var Route$304 = createFileRoute("/_crm/dashboard/ai-agents/executions/")({ component: lazyRouteComponent($$splitComponentImporter$304, "component") });
var $$splitComponentImporter$303 = () => import("../_botId-CZEopQ2-.mjs");
var Route$303 = createFileRoute("/_crm/dashboard/ai-employees/$botId/")({ component: lazyRouteComponent($$splitComponentImporter$303, "component") });
var $$splitComponentImporter$302 = () => import("./new-BWfy-xfl.mjs");
var Route$302 = createFileRoute("/_crm/dashboard/ai-employees/new/")({ component: lazyRouteComponent($$splitComponentImporter$302, "component") });
var $$splitComponentImporter$301 = () => import("./approvals-jmE4YZOD.mjs");
var Route$301 = createFileRoute("/_crm/dashboard/b2b/approvals/")({ component: lazyRouteComponent($$splitComponentImporter$301, "component") });
var $$splitComponentImporter$300 = () => import("./plans-B09tcEju.mjs");
var Route$300 = createFileRoute("/_crm/dashboard/b2b/plans/")({ component: lazyRouteComponent($$splitComponentImporter$300, "component") });
var $$splitComponentImporter$299 = () => import("./users-DrA7sMJ8.mjs");
var Route$299 = createFileRoute("/_crm/dashboard/b2b/users/")({ component: lazyRouteComponent($$splitComponentImporter$299, "component") });
var $$splitComponentImporter$298 = () => import("../_id-CxMGx5OU.mjs");
var Route$298 = createFileRoute("/_crm/dashboard/builder/$id/")({ component: lazyRouteComponent($$splitComponentImporter$298, "component") });
var $$splitComponentImporter$297 = () => import("../_id-DLiiijF0.mjs");
var Route$297 = createFileRoute("/_crm/dashboard/c2c/$id/")({ component: lazyRouteComponent($$splitComponentImporter$297, "component") });
var $$splitComponentImporter$296 = () => import("./affiliate-admin-CZcZpjbc.mjs");
var Route$296 = createFileRoute("/_crm/dashboard/c2c/affiliate-admin/")({ component: lazyRouteComponent($$splitComponentImporter$296, "component") });
var $$splitComponentImporter$295 = () => import("./affiliates-BhOwOFWW.mjs");
var Route$295 = createFileRoute("/_crm/dashboard/c2c/affiliates/")({ component: lazyRouteComponent($$splitComponentImporter$295, "component") });
var $$splitComponentImporter$294 = () => import("./analytics-CMjyQLJu.mjs");
var Route$294 = createFileRoute("/_crm/dashboard/c2c/analytics/")({ component: lazyRouteComponent($$splitComponentImporter$294, "component") });
var $$splitComponentImporter$293 = () => import("./boost-BcZya45k.mjs");
var Route$293 = createFileRoute("/_crm/dashboard/c2c/boost/")({ component: lazyRouteComponent($$splitComponentImporter$293, "component") });
var $$splitComponentImporter$292 = () => import("./buyer-area-CPbK6DwR.mjs");
var Route$292 = createFileRoute("/_crm/dashboard/c2c/buyer-area/")({ component: lazyRouteComponent($$splitComponentImporter$292, "component") });
var $$splitComponentImporter$291 = () => import("./clients-Ck-Q9Btu.mjs");
var Route$291 = createFileRoute("/_crm/dashboard/c2c/clients/")({ component: lazyRouteComponent($$splitComponentImporter$291, "component") });
var $$splitComponentImporter$290 = () => import("./config-BdJw93Bc.mjs");
var Route$290 = createFileRoute("/_crm/dashboard/c2c/config/")({ component: lazyRouteComponent($$splitComponentImporter$290, "component") });
var $$splitComponentImporter$289 = () => import("./create-EPKD_BYK.mjs");
var Route$289 = createFileRoute("/_crm/dashboard/c2c/create/")({ component: lazyRouteComponent($$splitComponentImporter$289, "component") });
var $$splitComponentImporter$288 = () => import("./disputes-C6Fi9itX.mjs");
var Route$288 = createFileRoute("/_crm/dashboard/c2c/disputes/")({ component: lazyRouteComponent($$splitComponentImporter$288, "component") });
var $$splitComponentImporter$287 = () => import("./favorites-CGvEOrWX.mjs");
var Route$287 = createFileRoute("/_crm/dashboard/c2c/favorites/")({ component: lazyRouteComponent($$splitComponentImporter$287, "component") });
var $$splitComponentImporter$286 = () => import("./loyalty-CVS1jaaY.mjs");
var Route$286 = createFileRoute("/_crm/dashboard/c2c/loyalty/")({ component: lazyRouteComponent($$splitComponentImporter$286, "component") });
var $$splitComponentImporter$285 = () => import("./marketplace-analytics-DEOkI3kr.mjs");
var Route$285 = createFileRoute("/_crm/dashboard/c2c/marketplace-analytics/")({ component: lazyRouteComponent($$splitComponentImporter$285, "component") });
var $$splitComponentImporter$284 = () => import("./messages-Cj3gwRmC.mjs");
var Route$284 = createFileRoute("/_crm/dashboard/c2c/messages/")({ component: lazyRouteComponent($$splitComponentImporter$284, "component") });
var $$splitComponentImporter$283 = () => import("./moderation-BR1U0ybx.mjs");
var Route$283 = createFileRoute("/_crm/dashboard/c2c/moderation/")({ component: lazyRouteComponent($$splitComponentImporter$283, "component") });
var $$splitComponentImporter$282 = () => import("./my-listings-BcVMQaNU.mjs");
var Route$282 = createFileRoute("/_crm/dashboard/c2c/my-listings/")({ component: lazyRouteComponent($$splitComponentImporter$282, "component") });
var $$splitComponentImporter$281 = () => import("./notifications-BjwXW3ff.mjs");
var Route$281 = createFileRoute("/_crm/dashboard/c2c/notifications/")({ component: lazyRouteComponent($$splitComponentImporter$281, "component") });
var $$splitComponentImporter$280 = () => import("./orders-yi_CTOq-.mjs");
var Route$280 = createFileRoute("/_crm/dashboard/c2c/orders/")({ component: lazyRouteComponent($$splitComponentImporter$280, "component") });
var $$splitComponentImporter$279 = () => import("./public-links-DFxa0Me4.mjs");
var Route$279 = createFileRoute("/_crm/dashboard/c2c/public-links/")({ component: lazyRouteComponent($$splitComponentImporter$279, "component") });
var $$splitComponentImporter$278 = () => import("./referrals-Cnscb_AE.mjs");
var Route$278 = createFileRoute("/_crm/dashboard/c2c/referrals/")({ component: lazyRouteComponent($$splitComponentImporter$278, "component") });
var $$splitComponentImporter$277 = () => import("./seller-area-BcSUuMkz.mjs");
var Route$277 = createFileRoute("/_crm/dashboard/c2c/seller-area/")({ component: lazyRouteComponent($$splitComponentImporter$277, "component") });
var $$splitComponentImporter$276 = () => import("./sellers-DpsOw_g-.mjs");
var Route$276 = createFileRoute("/_crm/dashboard/c2c/sellers/")({ component: lazyRouteComponent($$splitComponentImporter$276, "component") });
var $$splitComponentImporter$275 = () => import("./sponsors-DFlcp9Jo.mjs");
var Route$275 = createFileRoute("/_crm/dashboard/c2c/sponsors/")({ component: lazyRouteComponent($$splitComponentImporter$275, "component") });
var $$splitComponentImporter$274 = () => import("./tiers-CDzXXNul.mjs");
var Route$274 = createFileRoute("/_crm/dashboard/c2c/tiers/")({ component: lazyRouteComponent($$splitComponentImporter$274, "component") });
var $$splitComponentImporter$273 = () => import("./verification-B4HQtVF5.mjs");
var Route$273 = createFileRoute("/_crm/dashboard/c2c/verification/")({ component: lazyRouteComponent($$splitComponentImporter$273, "component") });
var $$splitComponentImporter$272 = () => import("../_funnelId-hgzv-MaD.mjs");
/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
var Route$272 = createFileRoute("/_crm/dashboard/checkout/$funnelId/")({ component: lazyRouteComponent($$splitComponentImporter$272, "component") });
var $$splitComponentImporter$271 = () => import("./ab-tests--Bc8fyMK.mjs");
/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
var Route$271 = createFileRoute("/_crm/dashboard/checkout/ab-tests/")({ component: lazyRouteComponent($$splitComponentImporter$271, "component") });
var $$splitComponentImporter$270 = () => import("./abandoned-B3O1-tLL.mjs");
/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
var Route$270 = createFileRoute("/_crm/dashboard/checkout/abandoned/")({ component: lazyRouteComponent($$splitComponentImporter$270, "component") });
var $$splitComponentImporter$269 = () => import("./analytics-B8aFlNr1.mjs");
/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
var Route$269 = createFileRoute("/_crm/dashboard/checkout/analytics/")({ component: lazyRouteComponent($$splitComponentImporter$269, "component") });
var $$splitComponentImporter$268 = () => import("./bundles-DsST3DWq.mjs");
/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
var Route$268 = createFileRoute("/_crm/dashboard/checkout/bundles/")({ component: lazyRouteComponent($$splitComponentImporter$268, "component") });
var $$splitComponentImporter$267 = () => import("./discounts-J7y4ZZsZ.mjs");
/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
var Route$267 = createFileRoute("/_crm/dashboard/checkout/discounts/")({ component: lazyRouteComponent($$splitComponentImporter$267, "component") });
var $$splitComponentImporter$266 = () => import("./offers-B2CBbXXb.mjs");
/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
var Route$266 = createFileRoute("/_crm/dashboard/checkout/offers/")({ component: lazyRouteComponent($$splitComponentImporter$266, "component") });
var $$splitComponentImporter$265 = () => import("./recovery-metrics-D6fAlYE9.mjs");
/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
var Route$265 = createFileRoute("/_crm/dashboard/checkout/recovery-metrics/")({ component: lazyRouteComponent($$splitComponentImporter$265, "component") });
var $$splitComponentImporter$264 = () => import("../_id--G0QtsOp.mjs");
var Route$264 = createFileRoute("/_crm/dashboard/collections/$id/")({ component: lazyRouteComponent($$splitComponentImporter$264, "component") });
var $$splitComponentImporter$263 = () => import("./import-D4V4Lz6d.mjs");
var Route$263 = createFileRoute("/_crm/dashboard/collections/import/")({ component: lazyRouteComponent($$splitComponentImporter$263, "component") });
var $$splitComponentImporter$262 = () => import("./sequences-CYza9dPR.mjs");
var Route$262 = createFileRoute("/_crm/dashboard/collections/sequences/")({ component: lazyRouteComponent($$splitComponentImporter$262, "component") });
var $$splitComponentImporter$261 = () => import("./automations-Du6k3y-i.mjs");
var Route$261 = createFileRoute("/_crm/dashboard/communication/automations/")({ component: lazyRouteComponent($$splitComponentImporter$261, "component") });
var $$splitComponentImporter$260 = () => import("./cost-guard-Bq40QFoB.mjs");
var Route$260 = createFileRoute("/_crm/dashboard/communication/cost-guard/")({ component: lazyRouteComponent($$splitComponentImporter$260, "component") });
var $$splitComponentImporter$259 = () => import("./executive-CYO870Vm.mjs");
var Route$259 = createFileRoute("/_crm/dashboard/communication/executive/")({ component: lazyRouteComponent($$splitComponentImporter$259, "component") });
var $$splitComponentImporter$258 = () => import("./templates-Bg9loP4x.mjs");
var Route$258 = createFileRoute("/_crm/dashboard/communication/templates/")({ component: lazyRouteComponent($$splitComponentImporter$258, "component") });
var $$splitComponentImporter$257 = () => import("../_id-DTdEy58u.mjs");
var Route$257 = createFileRoute("/_crm/dashboard/companies/$id/")({ component: lazyRouteComponent($$splitComponentImporter$257, "component") });
var $$splitComponentImporter$256 = () => import("../_id-WyW-8hMy.mjs");
var Route$256 = createFileRoute("/_crm/dashboard/composite-products/$id/")({ component: lazyRouteComponent($$splitComponentImporter$256, "component") });
var $$splitComponentImporter$255 = () => import("../_id-BlNaVtd6.mjs");
var Route$255 = createFileRoute("/_crm/dashboard/contacts/$id/")({ component: lazyRouteComponent($$splitComponentImporter$255, "component") });
var $$splitComponentImporter$254 = () => import("./new-Bn9z9B95.mjs");
var Route$254 = createFileRoute("/_crm/dashboard/contacts/new/")({ component: lazyRouteComponent($$splitComponentImporter$254, "component") });
var $$splitComponentImporter$253 = () => import("../_id-B1sJI3dl.mjs");
var Route$253 = createFileRoute("/_crm/dashboard/customer-success/$id/")({ component: lazyRouteComponent($$splitComponentImporter$253, "component") });
var $$splitComponentImporter$252 = () => import("./projects-BWz364t-.mjs");
var Route$252 = createFileRoute("/_crm/dashboard/delivery/projects/")({ component: lazyRouteComponent($$splitComponentImporter$252, "component") });
var $$splitComponentImporter$251 = () => import("./templates-2XkmK2Mr.mjs");
var Route$251 = createFileRoute("/_crm/dashboard/ebooks/templates/")({ component: lazyRouteComponent($$splitComponentImporter$251, "component") });
var $$splitComponentImporter$250 = () => import("./suppressions-CdnhWPDD.mjs");
var Route$250 = createFileRoute("/_crm/dashboard/email-campaigns/suppressions/")({ component: lazyRouteComponent($$splitComponentImporter$250, "component") });
var $$splitComponentImporter$249 = () => import("../_eventId-D7vF7Cri.mjs");
var Route$249 = createFileRoute("/_crm/dashboard/events/$eventId/")({ component: lazyRouteComponent($$splitComponentImporter$249, "component") });
var $$splitComponentImporter$248 = () => import("./candidaturas-zypnW_PZ.mjs");
var Route$248 = createFileRoute("/_crm/dashboard/fastclub/candidaturas/")({ component: lazyRouteComponent($$splitComponentImporter$248, "component") });
var $$splitComponentImporter$247 = () => import("./nurture-BN8ngS0K.mjs");
var Route$247 = createFileRoute("/_crm/dashboard/funnels/nurture/")({ component: lazyRouteComponent($$splitComponentImporter$247, "component") });
var $$splitComponentImporter$246 = () => import("./automations-xa3XpNAK.mjs");
var Route$246 = createFileRoute("/_crm/dashboard/helpdesk/automations/")({ component: lazyRouteComponent($$splitComponentImporter$246, "component") });
var $$splitComponentImporter$245 = () => import("./canned-responses--ZMpz-7O.mjs");
var Route$245 = createFileRoute("/_crm/dashboard/helpdesk/canned-responses/")({ component: lazyRouteComponent($$splitComponentImporter$245, "component") });
var $$splitComponentImporter$244 = () => import("./csat-DJH1vUv1.mjs");
var Route$244 = createFileRoute("/_crm/dashboard/helpdesk/csat/")({ component: lazyRouteComponent($$splitComponentImporter$244, "component") });
var $$splitComponentImporter$243 = () => import("./knowledge-base-D5ihjwqu.mjs");
var Route$243 = createFileRoute("/_crm/dashboard/helpdesk/knowledge-base/")({ component: lazyRouteComponent($$splitComponentImporter$243, "component") });
var $$splitComponentImporter$242 = () => import("./sla-policies-D_mJ3s6D.mjs");
var Route$242 = createFileRoute("/_crm/dashboard/helpdesk/sla-policies/")({ component: lazyRouteComponent($$splitComponentImporter$242, "component") });
var $$splitComponentImporter$241 = () => import("./tickets-DFoh1xv-.mjs");
var Route$241 = createFileRoute("/_crm/dashboard/helpdesk/tickets/")({ component: lazyRouteComponent($$splitComponentImporter$241, "component") });
var $$splitComponentImporter$240 = () => import("./absences-DPOT0sS9.mjs");
var Route$240 = createFileRoute("/_crm/dashboard/hr/absences/")({ component: lazyRouteComponent($$splitComponentImporter$240, "component") });
var $$splitComponentImporter$239 = () => import("./checkins-BBHnl584.mjs");
var Route$239 = createFileRoute("/_crm/dashboard/hr/checkins/")({ component: lazyRouteComponent($$splitComponentImporter$239, "component") });
var $$splitComponentImporter$238 = () => import("./departments-BAz_EU4e.mjs");
var Route$238 = createFileRoute("/_crm/dashboard/hr/departments/")({ component: lazyRouteComponent($$splitComponentImporter$238, "component") });
var $$splitComponentImporter$237 = () => import("./employees-Dp4uf4O4.mjs");
var Route$237 = createFileRoute("/_crm/dashboard/hr/employees/")({ component: lazyRouteComponent($$splitComponentImporter$237, "component") });
var $$splitComponentImporter$236 = () => import("./feedback-Da4LlCsn.mjs");
var Route$236 = createFileRoute("/_crm/dashboard/hr/feedback/")({ component: lazyRouteComponent($$splitComponentImporter$236, "component") });
var $$splitComponentImporter$235 = () => import("./kiosk-ChiwDiUC.mjs");
var Route$235 = createFileRoute("/_crm/dashboard/hr/kiosk/")({ component: lazyRouteComponent($$splitComponentImporter$235, "component") });
var $$splitComponentImporter$234 = () => import("./okrs-hgU0K9o0.mjs");
var Route$234 = createFileRoute("/_crm/dashboard/hr/okrs/")({ component: lazyRouteComponent($$splitComponentImporter$234, "component") });
var $$splitComponentImporter$233 = () => import("./onboarding-B7PxFgyu.mjs");
var Route$233 = createFileRoute("/_crm/dashboard/hr/onboarding/")({ component: lazyRouteComponent($$splitComponentImporter$233, "component") });
var $$splitComponentImporter$232 = () => import("./positions-D6is2tsP.mjs");
var Route$232 = createFileRoute("/_crm/dashboard/hr/positions/")({ component: lazyRouteComponent($$splitComponentImporter$232, "component") });
var $$splitComponentImporter$231 = () => import("./recruitment-CZQLNDBh.mjs");
var Route$231 = createFileRoute("/_crm/dashboard/hr/recruitment/")({ component: lazyRouteComponent($$splitComponentImporter$231, "component") });
var $$splitComponentImporter$230 = () => import("./reviews-BbCYyJFm.mjs");
var Route$230 = createFileRoute("/_crm/dashboard/hr/reviews/")({ component: lazyRouteComponent($$splitComponentImporter$230, "component") });
var $$splitComponentImporter$229 = () => import("./schedules-CGjhg1h-.mjs");
var Route$229 = createFileRoute("/_crm/dashboard/hr/schedules/")({ component: lazyRouteComponent($$splitComponentImporter$229, "component") });
var $$splitComponentImporter$228 = () => import("./settings-DxqHXwIy.mjs");
var Route$228 = createFileRoute("/_crm/dashboard/hr/settings/")({ component: lazyRouteComponent($$splitComponentImporter$228, "component") });
var $$splitComponentImporter$227 = () => import("./time-tracking-BaUntl94.mjs");
var Route$227 = createFileRoute("/_crm/dashboard/hr/time-tracking/")({ component: lazyRouteComponent($$splitComponentImporter$227, "component") });
var $$splitComponentImporter$226 = () => import("./saft-a1jyiGGv.mjs");
var Route$226 = createFileRoute("/_crm/dashboard/imports/saft/")({ component: lazyRouteComponent($$splitComponentImporter$226, "component") });
var $$splitComponentImporter$225 = () => import("./ops-CyAg3xB8.mjs");
var Route$225 = createFileRoute("/_crm/dashboard/inbox/ops/")({ component: lazyRouteComponent($$splitComponentImporter$225, "component") });
var $$splitComponentImporter$224 = () => import("./snippets-Ca8R72EY.mjs");
var Route$224 = createFileRoute("/_crm/dashboard/inbox/snippets/")({ component: lazyRouteComponent($$splitComponentImporter$224, "component") });
var $$splitComponentImporter$223 = () => import("../_tab-Bql05aJ7.mjs");
var Route$223 = createFileRoute("/_crm/dashboard/instagram-looter/$tab/")({ component: lazyRouteComponent($$splitComponentImporter$223, "component") });
var $$splitComponentImporter$222 = () => import("./ifthenpay-crKbmWC6.mjs");
var Route$222 = createFileRoute("/_crm/dashboard/integrations/ifthenpay/")({ component: lazyRouteComponent($$splitComponentImporter$222, "component") });
var $$splitComponentImporter$221 = () => import("./mymia-crm-Bpr2It8x.mjs");
var Route$221 = createFileRoute("/_crm/dashboard/integrations/mymia-crm/")({ component: lazyRouteComponent($$splitComponentImporter$221, "component") });
var $$splitComponentImporter$220 = () => import("../_id-Jkd03IM6.mjs");
var Route$220 = createFileRoute("/_crm/dashboard/invoices/$id/")({ component: lazyRouteComponent($$splitComponentImporter$220, "component") });
var $$splitComponentImporter$219 = () => import("../_id-DZ444CD5.mjs");
var Route$219 = createFileRoute("/_crm/dashboard/leads/$id/")({ component: lazyRouteComponent($$splitComponentImporter$219, "component") });
var $$splitComponentImporter$218 = () => import("./anuncios-Aksd0kpk.mjs");
var Route$218 = createFileRoute("/_crm/dashboard/leads/anuncios/")({ component: lazyRouteComponent($$splitComponentImporter$218, "component") });
var $$splitComponentImporter$217 = () => import("./resposta-CINct9kK.mjs");
var Route$217 = createFileRoute("/_crm/dashboard/leads/resposta/")({ component: lazyRouteComponent($$splitComponentImporter$217, "component") });
var $$splitComponentImporter$216 = () => import("./analytics-CAvi7OK3.mjs");
var Route$216 = createFileRoute("/_crm/dashboard/marketplace/analytics/")({ component: lazyRouteComponent($$splitComponentImporter$216, "component") });
var $$splitComponentImporter$215 = () => import("./config-DCbQviJO.mjs");
var Route$215 = createFileRoute("/_crm/dashboard/marketplace/config/")({ component: lazyRouteComponent($$splitComponentImporter$215, "component") });
var $$splitComponentImporter$214 = () => import("./listings-D6pgqHxe.mjs");
var Route$214 = createFileRoute("/_crm/dashboard/marketplace/listings/")({ component: lazyRouteComponent($$splitComponentImporter$214, "component") });
var $$splitComponentImporter$213 = () => import("./lives-C5Ho8gbJ.mjs");
var Route$213 = createFileRoute("/_crm/dashboard/marketplace/lives/")({ component: lazyRouteComponent($$splitComponentImporter$213, "component") });
var $$splitComponentImporter$212 = () => import("./moderation-DVzjDb9g.mjs");
var Route$212 = createFileRoute("/_crm/dashboard/marketplace/moderation/")({ component: lazyRouteComponent($$splitComponentImporter$212, "component") });
var $$splitComponentImporter$211 = () => import("./orders-CdtF5_Gq.mjs");
var Route$211 = createFileRoute("/_crm/dashboard/marketplace/orders/")({ component: lazyRouteComponent($$splitComponentImporter$211, "component") });
var $$splitComponentImporter$210 = () => import("./payouts-KLOUvsyL.mjs");
var Route$210 = createFileRoute("/_crm/dashboard/marketplace/payouts/")({ component: lazyRouteComponent($$splitComponentImporter$210, "component") });
var $$splitComponentImporter$209 = () => import("./sellers-BqDROzsd.mjs");
var Route$209 = createFileRoute("/_crm/dashboard/marketplace/sellers/")({ component: lazyRouteComponent($$splitComponentImporter$209, "component") });
var $$splitComponentImporter$208 = () => import("./anuncios-CH175Hl4.mjs");
var Route$208 = createFileRoute("/_crm/dashboard/meta/anuncios/")({ component: lazyRouteComponent($$splitComponentImporter$208, "component") });
var $$splitComponentImporter$207 = () => import("./connections-BA6oV5dP.mjs");
var Route$207 = createFileRoute("/_crm/dashboard/meta/connections/")({ component: lazyRouteComponent($$splitComponentImporter$207, "component") });
var $$splitComponentImporter$206 = () => import("./field-mapping-pi-8RF_m.mjs");
var Route$206 = createFileRoute("/_crm/dashboard/meta/field-mapping/")({ component: lazyRouteComponent($$splitComponentImporter$206, "component") });
var $$splitComponentImporter$205 = () => import("./health-CpTqVB2Z.mjs");
var Route$205 = createFileRoute("/_crm/dashboard/meta/health/")({ component: lazyRouteComponent($$splitComponentImporter$205, "component") });
var $$splitComponentImporter$204 = () => import("./inbox-tiaTiZBo.mjs");
var Route$204 = createFileRoute("/_crm/dashboard/meta/inbox/")({ component: lazyRouteComponent($$splitComponentImporter$204, "component") });
var $$splitComponentImporter$203 = () => import("./lead-forms-Bz74jcO5.mjs");
var Route$203 = createFileRoute("/_crm/dashboard/meta/lead-forms/")({ component: lazyRouteComponent($$splitComponentImporter$203, "component") });
var $$splitComponentImporter$202 = () => import("./leads-yU7Y7aYs.mjs");
var Route$202 = createFileRoute("/_crm/dashboard/meta/leads/")({ component: lazyRouteComponent($$splitComponentImporter$202, "component") });
var $$splitComponentImporter$201 = () => import("./publicacoes-DbXl-WNq.mjs");
var Route$201 = createFileRoute("/_crm/dashboard/meta/publicacoes/")({ component: lazyRouteComponent($$splitComponentImporter$201, "component") });
var $$splitComponentImporter$200 = () => import("../_id-CotBNdZ0.mjs");
var Route$200 = createFileRoute("/_crm/dashboard/onboarding/$id/")({ component: lazyRouteComponent($$splitComponentImporter$200, "component") });
var $$splitComponentImporter$199 = () => import("../_id-CsTXigYt.mjs");
var Route$199 = createFileRoute("/_crm/dashboard/opportunities/$id/")({ component: lazyRouteComponent($$splitComponentImporter$199, "component") });
var $$splitComponentImporter$198 = () => import("../_id-DajMZV5i.mjs");
var Route$198 = createFileRoute("/_crm/dashboard/order-notes/$id/")({ component: lazyRouteComponent($$splitComponentImporter$198, "component") });
var $$splitComponentImporter$197 = () => import("./create-Cv6dbllR.mjs");
var Route$197 = createFileRoute("/_crm/dashboard/order-notes/create/")({ component: lazyRouteComponent($$splitComponentImporter$197, "component") });
var $$splitComponentImporter$196 = () => import("./quick-CLlDH1Vx.mjs");
var Route$196 = createFileRoute("/_crm/dashboard/order-notes/quick/")({ component: lazyRouteComponent($$splitComponentImporter$196, "component") });
var $$splitComponentImporter$195 = () => import("./activity-DQulL5oN.mjs");
var Route$195 = createFileRoute("/_crm/dashboard/outreach/activity/")({ component: lazyRouteComponent($$splitComponentImporter$195, "component") });
var $$splitComponentImporter$194 = () => import("./challenges-ngYb-L1Y.mjs");
var Route$194 = createFileRoute("/_crm/dashboard/performance/challenges/")({ component: lazyRouteComponent($$splitComponentImporter$194, "component") });
var $$splitComponentImporter$193 = () => import("./goals-Bz6Mc4qf.mjs");
var Route$193 = createFileRoute("/_crm/dashboard/performance/goals/")({ component: lazyRouteComponent($$splitComponentImporter$193, "component") });
var $$splitComponentImporter$192 = () => import("./leaderboard-B8t259dO.mjs");
var Route$192 = createFileRoute("/_crm/dashboard/performance/leaderboard/")({ component: lazyRouteComponent($$splitComponentImporter$192, "component") });
var $$splitComponentImporter$191 = () => import("./metrics-Ct6k8owx.mjs");
var Route$191 = createFileRoute("/_crm/dashboard/performance/metrics/")({ component: lazyRouteComponent($$splitComponentImporter$191, "component") });
var $$splitComponentImporter$190 = () => import("./recognition-CETEmEQG.mjs");
var Route$190 = createFileRoute("/_crm/dashboard/performance/recognition/")({ component: lazyRouteComponent($$splitComponentImporter$190, "component") });
var $$splitComponentImporter$189 = () => import("./settings-Cz38XHfb.mjs");
var Route$189 = createFileRoute("/_crm/dashboard/performance/settings/")({ component: lazyRouteComponent($$splitComponentImporter$189, "component") });
var $$splitComponentImporter$188 = () => import("./tv-mode-DcVDQxCD.mjs");
var Route$188 = createFileRoute("/_crm/dashboard/performance/tv-mode/")({ component: lazyRouteComponent($$splitComponentImporter$188, "component") });
var $$splitComponentImporter$187 = () => import("../_id-ktyAY2Pi.mjs");
var Route$187 = createFileRoute("/_crm/dashboard/pipeline/$id/")({ component: lazyRouteComponent($$splitComponentImporter$187, "component") });
var $$splitComponentImporter$186 = () => import("./compare-N6dWaYFV.mjs");
var Route$186 = createFileRoute("/_crm/dashboard/pitch/compare/")({ component: lazyRouteComponent($$splitComponentImporter$186, "component") });
var $$splitComponentImporter$185 = () => import("./exchange-rates-BWy3S9FO.mjs");
var Route$185 = createFileRoute("/_crm/dashboard/pitch/exchange-rates/")({ component: lazyRouteComponent($$splitComponentImporter$185, "component") });
var $$splitComponentImporter$184 = () => import("./shares-BbX9LUX4.mjs");
var Route$184 = createFileRoute("/_crm/dashboard/pitch/shares/")({ component: lazyRouteComponent($$splitComponentImporter$184, "component") });
var $$splitComponentImporter$183 = () => import("./catalog-yPARdv4n.mjs");
var Route$183 = createFileRoute("/_crm/dashboard/procurement/catalog/")({ component: lazyRouteComponent($$splitComponentImporter$183, "component") });
var $$splitComponentImporter$182 = () => import("./invoices-B-0PBCEI.mjs");
var Route$182 = createFileRoute("/_crm/dashboard/procurement/invoices/")({ component: lazyRouteComponent($$splitComponentImporter$182, "component") });
var $$splitComponentImporter$181 = () => import("./needs-HV-sW271.mjs");
var Route$181 = createFileRoute("/_crm/dashboard/procurement/needs/")({ component: lazyRouteComponent($$splitComponentImporter$181, "component") });
var $$splitComponentImporter$180 = () => import("./orders-CHuS-lxW.mjs");
var Route$180 = createFileRoute("/_crm/dashboard/procurement/orders/")({ component: lazyRouteComponent($$splitComponentImporter$180, "component") });
var $$splitComponentImporter$179 = () => import("./price-import-ChNgz6N5.mjs");
var Route$179 = createFileRoute("/_crm/dashboard/procurement/price-import/")({ component: lazyRouteComponent($$splitComponentImporter$179, "component") });
var $$splitComponentImporter$178 = () => import("./projects-CgANYO4r.mjs");
var Route$178 = createFileRoute("/_crm/dashboard/procurement/projects/")({ component: lazyRouteComponent($$splitComponentImporter$178, "component") });
var $$splitComponentImporter$177 = () => import("./receipts-CzGf3NH2.mjs");
var Route$177 = createFileRoute("/_crm/dashboard/procurement/receipts/")({ component: lazyRouteComponent($$splitComponentImporter$177, "component") });
var $$splitComponentImporter$176 = () => import("./requests-BnezSqIB.mjs");
var Route$176 = createFileRoute("/_crm/dashboard/procurement/requests/")({ component: lazyRouteComponent($$splitComponentImporter$176, "component") });
var $$splitComponentImporter$175 = () => import("./rfqs-dashboard-CKZRoSZt.mjs");
var Route$175 = createFileRoute("/_crm/dashboard/procurement/rfqs-dashboard/")({ component: lazyRouteComponent($$splitComponentImporter$175, "component") });
var $$splitComponentImporter$174 = () => import("./rfqs-BpAVLQjV.mjs");
var Route$174 = createFileRoute("/_crm/dashboard/procurement/rfqs/")({ component: lazyRouteComponent($$splitComponentImporter$174, "component") });
var $$splitComponentImporter$173 = () => import("./suppliers-Doby2lKv.mjs");
var Route$173 = createFileRoute("/_crm/dashboard/procurement/suppliers/")({ component: lazyRouteComponent($$splitComponentImporter$173, "component") });
var $$splitComponentImporter$172 = () => import("../_id-BY-yEErQ.mjs");
/** Links antigos /dashboard/products/:id abrem o catálogo com a ficha aberta. */
var Route$172 = createFileRoute("/_crm/dashboard/products/$id/")({ component: lazyRouteComponent($$splitComponentImporter$172, "component") });
var $$splitComponentImporter$171 = () => import("./ocr-create-BcUBzgEJ.mjs");
var Route$171 = createFileRoute("/_crm/dashboard/products/ocr-create/")({ component: lazyRouteComponent($$splitComponentImporter$171, "component") });
var $$splitComponentImporter$170 = () => import("../_-BbuvzFk0.mjs");
var Route$170 = createFileRoute("/_crm/dashboard/products/ocr-create/$")({ component: lazyRouteComponent($$splitComponentImporter$170, "component") });
var $$splitComponentImporter$169 = () => import("./ocr-drafts-CQOTOkex.mjs");
var Route$169 = createFileRoute("/_crm/dashboard/products/ocr-drafts/")({ component: lazyRouteComponent($$splitComponentImporter$169, "component") });
var $$splitComponentImporter$168 = () => import("./quick-create-gdgYyobm.mjs");
var Route$168 = createFileRoute("/_crm/dashboard/products/quick-create/")({ component: lazyRouteComponent($$splitComponentImporter$168, "component") });
var $$splitComponentImporter$167 = () => import("../_-_vxtA0Xo.mjs");
var Route$167 = createFileRoute("/_crm/dashboard/products/quick-create/$")({ component: lazyRouteComponent($$splitComponentImporter$167, "component") });
var $$splitComponentImporter$166 = () => import("../_id-TsyhIyov.mjs");
var Route$166 = createFileRoute("/_crm/dashboard/proposals/$id/")({ component: lazyRouteComponent($$splitComponentImporter$166, "component") });
var $$splitComponentImporter$165 = () => import("./new-BUFkjkJm.mjs");
/** /dashboard/proposals/new abre a lista com o diálogo de criação (mantém parâmetros). */
var Route$165 = createFileRoute("/_crm/dashboard/proposals/new/")({ component: lazyRouteComponent($$splitComponentImporter$165, "component") });
var $$splitComponentImporter$164 = () => import("./google-local-B-SrHjjh.mjs");
var Route$164 = createFileRoute("/_crm/dashboard/prospecting/google-local/")({ component: lazyRouteComponent($$splitComponentImporter$164, "component") });
var $$splitComponentImporter$163 = () => import("./instagram-Dyy2PYia.mjs");
var Route$163 = createFileRoute("/_crm/dashboard/prospecting/instagram/")({ component: lazyRouteComponent($$splitComponentImporter$163, "component") });
var $$splitComponentImporter$162 = () => import("./professionals-CL2G9_XU.mjs");
var Route$162 = createFileRoute("/_crm/dashboard/prospecting/professionals/")({ component: lazyRouteComponent($$splitComponentImporter$162, "component") });
var $$splitComponentImporter$161 = () => import("./web-search-D3fuae3I.mjs");
var Route$161 = createFileRoute("/_crm/dashboard/prospecting/web-search/")({ component: lazyRouteComponent($$splitComponentImporter$161, "component") });
var $$splitComponentImporter$160 = () => import("../_id-oaMiCCap.mjs");
var Route$160 = createFileRoute("/_crm/dashboard/renewals/$id/")({ component: lazyRouteComponent($$splitComponentImporter$160, "component") });
var $$splitComponentImporter$159 = () => import("../_id-C254MJU_.mjs");
var Route$159 = createFileRoute("/_crm/dashboard/rentals/$id/")({ component: lazyRouteComponent($$splitComponentImporter$159, "component") });
var $$splitComponentImporter$158 = () => import("./equipment-BY3Sw8w8.mjs");
var Route$158 = createFileRoute("/_crm/dashboard/rentals/equipment/")({ component: lazyRouteComponent($$splitComponentImporter$158, "component") });
var $$splitComponentImporter$157 = () => import("./financiers-Cwr1axLC.mjs");
var Route$157 = createFileRoute("/_crm/dashboard/rentals/financiers/")({ component: lazyRouteComponent($$splitComponentImporter$157, "component") });
var $$splitComponentImporter$156 = () => import("./new-BA2W8nui.mjs");
var Route$156 = createFileRoute("/_crm/dashboard/rentals/new/")({ component: lazyRouteComponent($$splitComponentImporter$156, "component") });
var $$splitComponentImporter$155 = () => import("./consumption-BAiqm8EE.mjs");
var Route$155 = createFileRoute("/_crm/dashboard/reports/consumption/")({ component: lazyRouteComponent($$splitComponentImporter$155, "component") });
var $$splitComponentImporter$154 = () => import("./dashboards-Dc5B7pwX.mjs");
var Route$154 = createFileRoute("/_crm/dashboard/reports/dashboards/")({ component: lazyRouteComponent($$splitComponentImporter$154, "component") });
var $$splitComponentImporter$153 = () => import("./financial-CKxUwRVT.mjs");
var Route$153 = createFileRoute("/_crm/dashboard/reports/financial/")({ component: lazyRouteComponent($$splitComponentImporter$153, "component") });
var $$splitComponentImporter$152 = () => import("./forecasts-iaUVVeMk.mjs");
var Route$152 = createFileRoute("/_crm/dashboard/reports/forecasts/")({ component: lazyRouteComponent($$splitComponentImporter$152, "component") });
var $$splitComponentImporter$151 = () => import("./goals-DBJlzcF-.mjs");
var Route$151 = createFileRoute("/_crm/dashboard/reports/goals/")({ component: lazyRouteComponent($$splitComponentImporter$151, "component") });
var $$splitComponentImporter$150 = () => import("./group-Csu2ydfd.mjs");
var Route$150 = createFileRoute("/_crm/dashboard/reports/group/")({ component: lazyRouteComponent($$splitComponentImporter$150, "component") });
var $$splitComponentImporter$149 = () => import("./growth-DR8gT4_J.mjs");
var Route$149 = createFileRoute("/_crm/dashboard/reports/growth/")({ component: lazyRouteComponent($$splitComponentImporter$149, "component") });
var $$splitComponentImporter$148 = () => import("./kpis--AJ2t6mP.mjs");
var Route$148 = createFileRoute("/_crm/dashboard/reports/kpis/")({ component: lazyRouteComponent($$splitComponentImporter$148, "component") });
var $$splitComponentImporter$147 = () => import("./retention-Zi0edn4P.mjs");
var Route$147 = createFileRoute("/_crm/dashboard/reports/retention/")({ component: lazyRouteComponent($$splitComponentImporter$147, "component") });
var $$splitComponentImporter$146 = () => import("./sales-BJJJvSL8.mjs");
var Route$146 = createFileRoute("/_crm/dashboard/reports/sales/")({ component: lazyRouteComponent($$splitComponentImporter$146, "component") });
var $$splitComponentImporter$145 = () => import("../_id-Cwat_ICF.mjs");
var Route$145 = createFileRoute("/_crm/dashboard/retainers/$id/")({ component: lazyRouteComponent($$splitComponentImporter$145, "component") });
var $$splitComponentImporter$144 = () => import("./deals-CqiSXy6H.mjs");
var Route$144 = createFileRoute("/_crm/dashboard/revenue-flight-control/deals/")({ component: lazyRouteComponent($$splitComponentImporter$144, "component") });
var $$splitComponentImporter$143 = () => import("./forecast-BQCwB9T_.mjs");
var Route$143 = createFileRoute("/_crm/dashboard/revenue-flight-control/forecast/")({ component: lazyRouteComponent($$splitComponentImporter$143, "component") });
var $$splitComponentImporter$142 = () => import("./scenarios-Ceo_cnY-.mjs");
var Route$142 = createFileRoute("/_crm/dashboard/revenue-flight-control/scenarios/")({ component: lazyRouteComponent($$splitComponentImporter$142, "component") });
var $$splitComponentImporter$141 = () => import("./settings-BHg1n5RA.mjs");
var Route$141 = createFileRoute("/_crm/dashboard/revenue-flight-control/settings/")({ component: lazyRouteComponent($$splitComponentImporter$141, "component") });
var $$splitComponentImporter$140 = () => import("./clients-DFPGCO9o.mjs");
var Route$140 = createFileRoute("/_crm/dashboard/security/clients/")({ component: lazyRouteComponent($$splitComponentImporter$140, "component") });
var $$splitComponentImporter$139 = () => import("./contracts-BFg1CxLR.mjs");
var Route$139 = createFileRoute("/_crm/dashboard/security/contracts/")({ component: lazyRouteComponent($$splitComponentImporter$139, "component") });
var $$splitComponentImporter$138 = () => import("./documents-_YFYbMZ1.mjs");
var Route$138 = createFileRoute("/_crm/dashboard/security/documents/")({ component: lazyRouteComponent($$splitComponentImporter$138, "component") });
var $$splitComponentImporter$137 = () => import("./equipment-B6fN_i9m.mjs");
var Route$137 = createFileRoute("/_crm/dashboard/security/equipment/")({ component: lazyRouteComponent($$splitComponentImporter$137, "component") });
var $$splitComponentImporter$136 = () => import("./leads-BNvfMehk.mjs");
var Route$136 = createFileRoute("/_crm/dashboard/security/leads/")({ component: lazyRouteComponent($$splitComponentImporter$136, "component") });
var $$splitComponentImporter$135 = () => import("./maintenance-DxEzjxft.mjs");
var Route$135 = createFileRoute("/_crm/dashboard/security/maintenance/")({ component: lazyRouteComponent($$splitComponentImporter$135, "component") });
var $$splitComponentImporter$134 = () => import("./management-g9vZ0Cb8.mjs");
var Route$134 = createFileRoute("/_crm/dashboard/security/management/")({ component: lazyRouteComponent($$splitComponentImporter$134, "component") });
var $$splitComponentImporter$133 = () => import("./occurrences-Bl0UABsM.mjs");
var Route$133 = createFileRoute("/_crm/dashboard/security/occurrences/")({ component: lazyRouteComponent($$splitComponentImporter$133, "component") });
var $$splitComponentImporter$132 = () => import("./partner-requests-DoJXMSuh.mjs");
var Route$132 = createFileRoute("/_crm/dashboard/security/partner-requests/")({ component: lazyRouteComponent($$splitComponentImporter$132, "component") });
var $$splitComponentImporter$131 = () => import("./proposals-DshgTH_i.mjs");
var Route$131 = createFileRoute("/_crm/dashboard/security/proposals/")({ component: lazyRouteComponent($$splitComponentImporter$131, "component") });
var $$splitComponentImporter$130 = () => import("./renewals-LWArGr_m.mjs");
var Route$130 = createFileRoute("/_crm/dashboard/security/renewals/")({ component: lazyRouteComponent($$splitComponentImporter$130, "component") });
var $$splitComponentImporter$129 = () => import("./sites-CxisXURG.mjs");
var Route$129 = createFileRoute("/_crm/dashboard/security/sites/")({ component: lazyRouteComponent($$splitComponentImporter$129, "component") });
var $$splitComponentImporter$128 = () => import("./systems-ndhfj7oV.mjs");
var Route$128 = createFileRoute("/_crm/dashboard/security/systems/")({ component: lazyRouteComponent($$splitComponentImporter$128, "component") });
var $$splitComponentImporter$127 = () => import("./gsc-DgCsg2mV.mjs");
var Route$127 = createFileRoute("/_crm/dashboard/seo/gsc/")({ component: lazyRouteComponent($$splitComponentImporter$127, "component") });
var $$splitComponentImporter$126 = () => import("./search-console-D1xvmVlK.mjs");
var Route$126 = createFileRoute("/_crm/dashboard/seo/search-console/")({ component: lazyRouteComponent($$splitComponentImporter$126, "component") });
var $$splitComponentImporter$125 = () => import("../_section-BKOcnk9x.mjs");
var Route$125 = createFileRoute("/_crm/dashboard/settings/$section/")({ component: lazyRouteComponent($$splitComponentImporter$125, "component") });
var $$splitComponentImporter$124 = () => import("./billing-integrations-Crm-oXHo.mjs");
var Route$124 = createFileRoute("/_crm/dashboard/settings/billing-integrations/")({ component: lazyRouteComponent($$splitComponentImporter$124, "component") });
var $$splitComponentImporter$123 = () => import("./plan-CUDeSm0o.mjs");
var Route$123 = createFileRoute("/_crm/dashboard/settings/plan/")({ component: lazyRouteComponent($$splitComponentImporter$123, "component") });
var $$splitComponentImporter$122 = () => import("./workspace-plan-DWwEfFK6.mjs");
var Route$122 = createFileRoute("/_crm/dashboard/settings/workspace-plan/")({ component: lazyRouteComponent($$splitComponentImporter$122, "component") });
var $$splitComponentImporter$121 = () => import("../_id-DBYNj88q.mjs");
var Route$121 = createFileRoute("/_crm/dashboard/stock-counts/$id/")({ component: lazyRouteComponent($$splitComponentImporter$121, "component") });
var $$splitComponentImporter$120 = () => import("../_id-CNTYoIID.mjs");
var Route$120 = createFileRoute("/_crm/dashboard/store-orders/$id/")({ component: lazyRouteComponent($$splitComponentImporter$120, "component") });
var $$splitComponentImporter$119 = () => import("./activation-DnFN7ytw.mjs");
var Route$119 = createFileRoute("/_crm/dashboard/student-journey/activation/")({ component: lazyRouteComponent($$splitComponentImporter$119, "component") });
var $$splitComponentImporter$118 = () => import("./admissions-C1pxfO_0.mjs");
var Route$118 = createFileRoute("/_crm/dashboard/student-journey/admissions/")({ component: lazyRouteComponent($$splitComponentImporter$118, "component") });
var $$splitComponentImporter$117 = () => import("./cohorts-de_SFrbE.mjs");
var Route$117 = createFileRoute("/_crm/dashboard/student-journey/cohorts/")({ component: lazyRouteComponent($$splitComponentImporter$117, "component") });
var $$splitComponentImporter$116 = () => import("./courses-C2l1BLqN.mjs");
var Route$116 = createFileRoute("/_crm/dashboard/student-journey/courses/")({ component: lazyRouteComponent($$splitComponentImporter$116, "component") });
var $$splitComponentImporter$115 = () => import("./finance-Bsh8zBl0.mjs");
var Route$115 = createFileRoute("/_crm/dashboard/student-journey/finance/")({ component: lazyRouteComponent($$splitComponentImporter$115, "component") });
var $$splitComponentImporter$114 = () => import("./import-BHMeEFDc.mjs");
var Route$114 = createFileRoute("/_crm/dashboard/student-journey/import/")({ component: lazyRouteComponent($$splitComponentImporter$114, "component") });
var $$splitComponentImporter$113 = () => import("./profiles-D8ziqscp.mjs");
var Route$113 = createFileRoute("/_crm/dashboard/student-journey/profiles/")({ component: lazyRouteComponent($$splitComponentImporter$113, "component") });
var $$splitComponentImporter$112 = () => import("./module-onboarding-CsSWqW87.mjs");
var Route$112 = createFileRoute("/_crm/dashboard/super-admin/module-onboarding/")({ component: lazyRouteComponent($$splitComponentImporter$112, "component") });
var $$splitComponentImporter$111 = () => import("./module-presentations-BR0-WbKy.mjs");
var Route$111 = createFileRoute("/_crm/dashboard/super-admin/module-presentations/")({ component: lazyRouteComponent($$splitComponentImporter$111, "component") });
var $$splitComponentImporter$110 = () => import("./dependencies-Orj8wa9A.mjs");
var Route$110 = createFileRoute("/_crm/dashboard/system/dependencies/")({ component: lazyRouteComponent($$splitComponentImporter$110, "component") });
var $$splitComponentImporter$109 = () => import("./event-matrix-CoRe3xTj.mjs");
var Route$109 = createFileRoute("/_crm/dashboard/system/event-matrix/")({ component: lazyRouteComponent($$splitComponentImporter$109, "component") });
var $$splitComponentImporter$108 = () => import("./event-tests-Cykf38EY.mjs");
var Route$108 = createFileRoute("/_crm/dashboard/system/event-tests/")({ component: lazyRouteComponent($$splitComponentImporter$108, "component") });
var $$splitComponentImporter$107 = () => import("./events-CdNxznso.mjs");
var Route$107 = createFileRoute("/_crm/dashboard/system/events/")({ component: lazyRouteComponent($$splitComponentImporter$107, "component") });
var $$splitComponentImporter$106 = () => import("./health-CpETPUML.mjs");
var Route$106 = createFileRoute("/_crm/dashboard/system/health/")({ component: lazyRouteComponent($$splitComponentImporter$106, "component") });
var $$splitComponentImporter$105 = () => import("./progression-DZODPCIl.mjs");
var Route$105 = createFileRoute("/_crm/dashboard/team/progression/")({ component: lazyRouteComponent($$splitComponentImporter$105, "component") });
var $$splitComponentImporter$104 = () => import("../_id-BY5v7MJo.mjs");
var Route$104 = createFileRoute("/_crm/dashboard/tickets/$id/")({ component: lazyRouteComponent($$splitComponentImporter$104, "component") });
var $$splitComponentImporter$103 = () => import("./dashboard-D23LaxqY.mjs");
var Route$103 = createFileRoute("/_crm/dashboard/tickets/dashboard/")({ component: lazyRouteComponent($$splitComponentImporter$103, "component") });
var $$splitComponentImporter$102 = () => import("./settings-DY5e8mlC.mjs");
var Route$102 = createFileRoute("/_crm/dashboard/tickets/settings/")({ component: lazyRouteComponent($$splitComponentImporter$102, "component") });
var $$splitComponentImporter$101 = () => import("./analytics-CVlvkIKl.mjs");
var Route$101 = createFileRoute("/_crm/dashboard/whatsapp-pro/analytics/")({ component: lazyRouteComponent($$splitComponentImporter$101, "component") });
var $$splitComponentImporter$100 = () => import("./bot-rules-f51kfvL-.mjs");
var Route$100 = createFileRoute("/_crm/dashboard/whatsapp-pro/bot-rules/")({ component: lazyRouteComponent($$splitComponentImporter$100, "component") });
var $$splitComponentImporter$99 = () => import("./campaigns-CcQyfexC.mjs");
var Route$99 = createFileRoute("/_crm/dashboard/whatsapp-pro/campaigns/")({ component: lazyRouteComponent($$splitComponentImporter$99, "component") });
var $$splitComponentImporter$98 = () => import("./catalog-CCyYt7rs.mjs");
var Route$98 = createFileRoute("/_crm/dashboard/whatsapp-pro/catalog/")({ component: lazyRouteComponent($$splitComponentImporter$98, "component") });
var $$splitComponentImporter$97 = () => import("./consent-Doi-Sf-7.mjs");
var Route$97 = createFileRoute("/_crm/dashboard/whatsapp-pro/consent/")({ component: lazyRouteComponent($$splitComponentImporter$97, "component") });
var $$splitComponentImporter$96 = () => import("./contacts-import-Ro8bj8W4.mjs");
var Route$96 = createFileRoute("/_crm/dashboard/whatsapp-pro/contacts-import/")({ component: lazyRouteComponent($$splitComponentImporter$96, "component") });
var $$splitComponentImporter$95 = () => import("./groups-IMB0sVk2.mjs");
var Route$95 = createFileRoute("/_crm/dashboard/whatsapp-pro/groups/")({ component: lazyRouteComponent($$splitComponentImporter$95, "component") });
var $$splitComponentImporter$94 = () => import("./inbox-DMsy5k8P.mjs");
var Route$94 = createFileRoute("/_crm/dashboard/whatsapp-pro/inbox/")({ component: lazyRouteComponent($$splitComponentImporter$94, "component") });
var $$splitComponentImporter$93 = () => import("./lookup-BB5iobKF.mjs");
var Route$93 = createFileRoute("/_crm/dashboard/whatsapp-pro/lookup/")({ component: lazyRouteComponent($$splitComponentImporter$93, "component") });
var $$splitComponentImporter$92 = () => import("./quick-replies-DhIXQ17w.mjs");
var Route$92 = createFileRoute("/_crm/dashboard/whatsapp-pro/quick-replies/")({ component: lazyRouteComponent($$splitComponentImporter$92, "component") });
var $$splitComponentImporter$91 = () => import("./quick-templates-BxxPdbQZ.mjs");
var Route$91 = createFileRoute("/_crm/dashboard/whatsapp-pro/quick-templates/")({ component: lazyRouteComponent($$splitComponentImporter$91, "component") });
var $$splitComponentImporter$90 = () => import("./recurring-CNvHZpoR.mjs");
var Route$90 = createFileRoute("/_crm/dashboard/whatsapp-pro/recurring/")({ component: lazyRouteComponent($$splitComponentImporter$90, "component") });
var $$splitComponentImporter$89 = () => import("./scheduled-gaFqMAKR.mjs");
var Route$89 = createFileRoute("/_crm/dashboard/whatsapp-pro/scheduled/")({ component: lazyRouteComponent($$splitComponentImporter$89, "component") });
var $$splitComponentImporter$88 = () => import("./segments-CzeJN1MD.mjs");
var Route$88 = createFileRoute("/_crm/dashboard/whatsapp-pro/segments/")({ component: lazyRouteComponent($$splitComponentImporter$88, "component") });
var $$splitComponentImporter$87 = () => import("./sequences-BFogT5B5.mjs");
var Route$87 = createFileRoute("/_crm/dashboard/whatsapp-pro/sequences/")({ component: lazyRouteComponent($$splitComponentImporter$87, "component") });
var $$splitComponentImporter$86 = () => import("./templates-HPiZ1RFX.mjs");
var Route$86 = createFileRoute("/_crm/dashboard/whatsapp-pro/templates/")({ component: lazyRouteComponent($$splitComponentImporter$86, "component") });
var $$splitComponentImporter$85 = () => import("./throttle-DUGJOW9j.mjs");
var Route$85 = createFileRoute("/_crm/dashboard/whatsapp-pro/throttle/")({ component: lazyRouteComponent($$splitComponentImporter$85, "component") });
var $$splitComponentImporter$84 = () => import("./validar--Zl6hf5u.mjs");
var Route$84 = createFileRoute("/_crm/dashboard/whatsapp-pro/validar/")({ component: lazyRouteComponent($$splitComponentImporter$84, "component") });
var $$splitComponentImporter$83 = () => import("./ops-BFjQIXrz.mjs");
var Route$83 = createFileRoute("/_crm/dashboard/whatsapp/ops/")({ component: lazyRouteComponent($$splitComponentImporter$83, "component") });
var $$splitComponentImporter$82 = () => import("./quick-create-DXKeESaw.mjs");
var Route$82 = createFileRoute("/_crm/mobile/products/quick-create/")({ component: lazyRouteComponent($$splitComponentImporter$82, "component") });
var $$splitComponentImporter$81 = () => import("../_-2lPumlaA.mjs");
var Route$81 = createFileRoute("/_crm/mobile/products/quick-create/$")({ component: lazyRouteComponent($$splitComponentImporter$81, "component") });
var $$splitComponentImporter$80 = () => import("../_id-CwGwaBb9.mjs");
var Route$80 = createFileRoute("/_crm/objects/$type/$id/")({ component: lazyRouteComponent($$splitComponentImporter$80, "component") });
var $$splitComponentImporter$79 = () => import("../_pageSlug-B6ewygn6.mjs");
var Route$79 = createFileRoute("/_crm/p/$workspaceSlug/$pageSlug/")({ component: lazyRouteComponent($$splitComponentImporter$79, "component") });
var $$splitComponentImporter$78 = () => import("./sync-Bq0Eh3Vp.mjs");
var Route$78 = createFileRoute("/_crm/settings/billing-integrations/sync/")({ component: lazyRouteComponent($$splitComponentImporter$78, "component") });
var $$splitComponentImporter$77 = () => import("../_offerId-czxsgmcN.mjs");
var Route$77 = createFileRoute("/checkout/$funnelSlug/downsell/$offerId/")({ component: lazyRouteComponent($$splitComponentImporter$77, "component") });
var $$splitComponentImporter$76 = () => import("../_offerId-CH996jXE.mjs");
var Route$76 = createFileRoute("/checkout/$funnelSlug/upsell/$offerId/")({ component: lazyRouteComponent($$splitComponentImporter$76, "component") });
var $$splitComponentImporter$75 = () => import("../_topicId-mPd5mT1s.mjs");
var Route$75 = createFileRoute("/club/$slug/topic/$topicId/")({ component: lazyRouteComponent($$splitComponentImporter$75, "component") });
var $$splitComponentImporter$74 = () => import("./casos-praticos-lN8EpvI_.mjs");
var Route$74 = createFileRoute("/club/fastclub/demos/casos-praticos/")({ component: lazyRouteComponent($$splitComponentImporter$74, "component") });
var $$splitComponentImporter$73 = () => import("./demonstracoes-DH34WR2_.mjs");
var Route$73 = createFileRoute("/club/fastclub/demos/demonstracoes/")({ component: lazyRouteComponent($$splitComponentImporter$73, "component") });
var $$splitComponentImporter$72 = () => import("./roadmap-CdPFQIlV.mjs");
var Route$72 = createFileRoute("/club/fastclub/demos/roadmap/")({ component: lazyRouteComponent($$splitComponentImporter$72, "component") });
var $$splitComponentImporter$71 = () => import("../_topicId-D2ryJGLM.mjs");
var Route$71 = createFileRoute("/club/fastclub/forum/$topicId/")({ component: lazyRouteComponent($$splitComponentImporter$71, "component") });
var $$splitComponentImporter$70 = () => import("./automacao-CmEgSX0K.mjs");
var Route$70 = createFileRoute("/club/fastclub/metodo-pare/automacao/")({ component: lazyRouteComponent($$splitComponentImporter$70, "component") });
var $$splitComponentImporter$69 = () => import("./eficiencia-DrX8hrxX.mjs");
var Route$69 = createFileRoute("/club/fastclub/metodo-pare/eficiencia/")({ component: lazyRouteComponent($$splitComponentImporter$69, "component") });
var $$splitComponentImporter$68 = () => import("./planeamento-DREkYsTJ.mjs");
var Route$68 = createFileRoute("/club/fastclub/metodo-pare/planeamento/")({ component: lazyRouteComponent($$splitComponentImporter$68, "component") });
var $$splitComponentImporter$67 = () => import("./resultados-CUmD0rsH.mjs");
var Route$67 = createFileRoute("/club/fastclub/metodo-pare/resultados/")({ component: lazyRouteComponent($$splitComponentImporter$67, "component") });
var $$splitComponentImporter$66 = () => import("./como-funciona-Cz2TcsWN.mjs");
var Route$66 = createFileRoute("/club/fastclub/rede-privada/como-funciona/")({ component: lazyRouteComponent($$splitComponentImporter$66, "component") });
var $$splitComponentImporter$65 = () => import("./estrategias-B9VROwmF.mjs");
var Route$65 = createFileRoute("/club/fastclub/rede-privada/estrategias/")({ component: lazyRouteComponent($$splitComponentImporter$65, "component") });
var $$splitComponentImporter$64 = () => import("./indicadores-BYtLOS2x.mjs");
var Route$64 = createFileRoute("/club/fastclub/rede-privada/indicadores/")({ component: lazyRouteComponent($$splitComponentImporter$64, "component") });
var $$splitComponentImporter$63 = () => import("./negocios-fechados-m739AoyA.mjs");
var Route$63 = createFileRoute("/club/fastclub/rede-privada/negocios-fechados/")({ component: lazyRouteComponent($$splitComponentImporter$63, "component") });
var $$splitComponentImporter$62 = () => import("./otimizar-perfil-rheC7FUO.mjs");
var Route$62 = createFileRoute("/club/fastclub/rede-privada/otimizar-perfil/")({ component: lazyRouteComponent($$splitComponentImporter$62, "component") });
var $$splitComponentImporter$61 = () => import("../_category-B4bCMoBH.mjs");
var Route$61 = createFileRoute("/marketplace/$workspaceSlug/category/$category/")({ component: lazyRouteComponent($$splitComponentImporter$61, "component") });
var $$splitComponentImporter$60 = () => import("../_token-yvHwqdZI.mjs");
var Route$60 = createFileRoute("/marketplace/$workspaceSlug/invite/$token/")({ component: lazyRouteComponent($$splitComponentImporter$60, "component") });
var $$splitComponentImporter$59 = () => import("../_id-2xsssxHA.mjs");
var Route$59 = createFileRoute("/marketplace/$workspaceSlug/listing/$id/")({ component: lazyRouteComponent($$splitComponentImporter$59, "component") });
var $$splitComponentImporter$58 = () => import("../_id-qcTxzzFd.mjs");
var Route$58 = createFileRoute("/marketplace/$workspaceSlug/live/$id/")({ component: lazyRouteComponent($$splitComponentImporter$58, "component") });
var $$splitComponentImporter$57 = () => import("../_sellerId-D0NE2hrF.mjs");
var Route$57 = createFileRoute("/marketplace/$workspaceSlug/seller/$sellerId/")({ component: lazyRouteComponent($$splitComponentImporter$57, "component") });
var $$splitComponentImporter$56 = () => import("./account-CqBjim_P.mjs");
var Route$56 = createFileRoute("/partner/_protected/_content/account/")({ component: lazyRouteComponent($$splitComponentImporter$56, "component") });
var $$splitComponentImporter$55 = () => import("./cart-BEXZ0Sin.mjs");
var Route$55 = createFileRoute("/partner/_protected/_content/cart/")({ component: lazyRouteComponent($$splitComponentImporter$55, "component") });
var $$splitComponentImporter$54 = () => import("./catalog-CDsZLNN4.mjs");
var Route$54 = createFileRoute("/partner/_protected/_content/catalog/")({ component: lazyRouteComponent($$splitComponentImporter$54, "component") });
var $$splitComponentImporter$53 = () => import("./checkout-C-NbUMaY.mjs");
var Route$53 = createFileRoute("/partner/_protected/_content/checkout/")({ component: lazyRouteComponent($$splitComponentImporter$53, "component") });
var $$splitComponentImporter$52 = () => import("./dashboard-VY5AhCEo.mjs");
var Route$52 = createFileRoute("/partner/_protected/_content/dashboard/")({ component: lazyRouteComponent($$splitComponentImporter$52, "component") });
var $$splitComponentImporter$51 = () => import("./orders-Dyxppmmq.mjs");
var Route$51 = createFileRoute("/partner/_protected/_content/orders/")({ component: lazyRouteComponent($$splitComponentImporter$51, "component") });
var $$splitComponentImporter$50 = () => import("../_catalogSlug-CTt1vWYv.mjs");
var Route$50 = createFileRoute("/store/$workspaceSlug/catalog/$catalogSlug/")({ component: lazyRouteComponent($$splitComponentImporter$50, "component") });
var $$splitComponentImporter$49 = () => import("../_categorySlug-DRLRJP2F.mjs");
var Route$49 = createFileRoute("/store/$workspaceSlug/categoria/$categorySlug/")({ component: lazyRouteComponent($$splitComponentImporter$49, "component") });
var $$splitComponentImporter$48 = () => import("../_orderId-BsPZckZT.mjs");
var Route$48 = createFileRoute("/store/$workspaceSlug/order/$orderId/")({ component: lazyRouteComponent($$splitComponentImporter$48, "component") });
var $$splitComponentImporter$47 = () => import("../_productId-DnuJGR22.mjs");
var Route$47 = createFileRoute("/store/$workspaceSlug/product/$productId/")({ component: lazyRouteComponent($$splitComponentImporter$47, "component") });
var $$splitComponentImporter$46 = () => import("../_token-a7rvEoS6.mjs");
var Route$46 = createFileRoute("/store/$workspaceSlug/recover/$token/")({ component: lazyRouteComponent($$splitComponentImporter$46, "component") });
var $$splitComponentImporter$45 = () => import("../_sellerSlug-DE8vDcSf.mjs");
var Route$45 = createFileRoute("/store/$workspaceSlug/seller/$sellerSlug/")({ component: lazyRouteComponent($$splitComponentImporter$45, "component") });
var $$splitComponentImporter$44 = () => import("../_id-CXWqI8kq.mjs");
var Route$44 = createFileRoute("/_crm/dashboard/account-brief/accounts/$id/")({ component: lazyRouteComponent($$splitComponentImporter$44, "component") });
var $$splitComponentImporter$43 = () => import("./analytics-psvoC-Il.mjs");
var Route$43 = createFileRoute("/_crm/dashboard/ai-employees/$botId/analytics/")({ component: lazyRouteComponent($$splitComponentImporter$43, "component") });
var $$splitComponentImporter$42 = () => import("../_id-Dtol-rdB.mjs");
var Route$42 = createFileRoute("/_crm/dashboard/c2c/edit/$id/")({ component: lazyRouteComponent($$splitComponentImporter$42, "component") });
var $$splitComponentImporter$41 = () => import("../_sellerId-DwGjgKjj.mjs");
var Route$41 = createFileRoute("/_crm/dashboard/c2c/seller/$sellerId/")({ component: lazyRouteComponent($$splitComponentImporter$41, "component") });
var $$splitComponentImporter$40 = () => import("./edit-BpP0AwYg.mjs");
var Route$40 = createFileRoute("/_crm/dashboard/contacts/$id/edit/")({ component: lazyRouteComponent($$splitComponentImporter$40, "component") });
var $$splitComponentImporter$39 = () => import("../_id-fBNKN-B7.mjs");
var Route$39 = createFileRoute("/_crm/dashboard/delivery/projects/$id/")({ component: lazyRouteComponent($$splitComponentImporter$39, "component") });
var $$splitComponentImporter$38 = () => import("./admin-jdDel9-2.mjs");
var Route$38 = createFileRoute("/_crm/dashboard/ebooks/templates/admin/")({ component: lazyRouteComponent($$splitComponentImporter$38, "component") });
var $$splitComponentImporter$37 = () => import("../_id-nb6vW1OS.mjs");
var Route$37 = createFileRoute("/_crm/dashboard/helpdesk/tickets/$id/")({ component: lazyRouteComponent($$splitComponentImporter$37, "component") });
var $$splitComponentImporter$36 = () => import("../_id-BcNdpHfw.mjs");
var Route$36 = createFileRoute("/_crm/dashboard/hr/employees/$id/")({ component: lazyRouteComponent($$splitComponentImporter$36, "component") });
var $$splitComponentImporter$35 = () => import("./analytics-D3Ke6oWa.mjs");
var Route$35 = createFileRoute("/_crm/dashboard/hr/recruitment/analytics/")({ component: lazyRouteComponent($$splitComponentImporter$35, "component") });
var $$splitComponentImporter$34 = () => import("./candidates-D5t09FZ_.mjs");
var Route$34 = createFileRoute("/_crm/dashboard/hr/recruitment/candidates/")({ component: lazyRouteComponent($$splitComponentImporter$34, "component") });
var $$splitComponentImporter$33 = () => import("./interviews-DftktNcM.mjs");
var Route$33 = createFileRoute("/_crm/dashboard/hr/recruitment/interviews/")({ component: lazyRouteComponent($$splitComponentImporter$33, "component") });
var $$splitComponentImporter$32 = () => import("./jobs-BpE04z4g.mjs");
var Route$32 = createFileRoute("/_crm/dashboard/hr/recruitment/jobs/")({ component: lazyRouteComponent($$splitComponentImporter$32, "component") });
var $$splitComponentImporter$31 = () => import("./talent-search-Qy9cnX_e.mjs");
var Route$31 = createFileRoute("/_crm/dashboard/hr/recruitment/talent-search/")({ component: lazyRouteComponent($$splitComponentImporter$31, "component") });
var $$splitComponentImporter$30 = () => import("../_id-XYxIbsnT.mjs");
var Route$30 = createFileRoute("/_crm/dashboard/marketplace/lives/$id/")({ component: lazyRouteComponent($$splitComponentImporter$30, "component") });
var $$splitComponentImporter$29 = () => import("./setup-D3CtQne5.mjs");
var Route$29 = createFileRoute("/_crm/dashboard/marketplace/lives/setup/")({ component: lazyRouteComponent($$splitComponentImporter$29, "component") });
var $$splitComponentImporter$28 = () => import("./transcript-DO60jcCS.mjs");
var Route$28 = createFileRoute("/_crm/dashboard/meetings/$meetingId/transcript/")({ component: lazyRouteComponent($$splitComponentImporter$28, "component") });
var $$splitComponentImporter$27 = () => import("../_id-7oENdso5.mjs");
var Route$27 = createFileRoute("/_crm/dashboard/procurement/projects/$id/")({ component: lazyRouteComponent($$splitComponentImporter$27, "component") });
var $$splitComponentImporter$26 = () => import("../_id-m1WuoJWW.mjs");
var Route$26 = createFileRoute("/_crm/dashboard/procurement/rfqs/$id/")({ component: lazyRouteComponent($$splitComponentImporter$26, "component") });
var $$splitComponentImporter$25 = () => import("../_id-C6zKrGZA.mjs");
var Route$25 = createFileRoute("/_crm/dashboard/proposals/templates/$id/")({ component: lazyRouteComponent($$splitComponentImporter$25, "component") });
var $$splitComponentImporter$24 = () => import("../_id-Cx_D72T_.mjs");
var Route$24 = createFileRoute("/_crm/dashboard/rentals/equipment/$id/")({ component: lazyRouteComponent($$splitComponentImporter$24, "component") });
var $$splitComponentImporter$23 = () => import("../_id-BGz0KPFr.mjs");
var Route$23 = createFileRoute("/_crm/dashboard/reports/dashboards/$id/")({ component: lazyRouteComponent($$splitComponentImporter$23, "component") });
var $$splitComponentImporter$22 = () => import("../_id-A2cHGoCA.mjs");
var Route$22 = createFileRoute("/_crm/dashboard/security/clients/$id/")({ component: lazyRouteComponent($$splitComponentImporter$22, "component") });
var $$splitComponentImporter$21 = () => import("../_id-DJEhPaTl.mjs");
var Route$21 = createFileRoute("/_crm/dashboard/security/contracts/$id/")({ component: lazyRouteComponent($$splitComponentImporter$21, "component") });
var $$splitComponentImporter$20 = () => import("../_id-4sf6FS_R.mjs");
var Route$20 = createFileRoute("/_crm/dashboard/security/documents/$id/")({ component: lazyRouteComponent($$splitComponentImporter$20, "component") });
var $$splitComponentImporter$19 = () => import("../_id-BPqTktUW.mjs");
var Route$19 = createFileRoute("/_crm/dashboard/security/equipment/$id/")({ component: lazyRouteComponent($$splitComponentImporter$19, "component") });
var $$splitComponentImporter$18 = () => import("../_id-DZmRRdYt.mjs");
var Route$18 = createFileRoute("/_crm/dashboard/security/leads/$id/")({ component: lazyRouteComponent($$splitComponentImporter$18, "component") });
var $$splitComponentImporter$17 = () => import("../_id-Bwl3Qfu5.mjs");
var Route$17 = createFileRoute("/_crm/dashboard/security/maintenance/$id/")({ component: lazyRouteComponent($$splitComponentImporter$17, "component") });
var $$splitComponentImporter$16 = () => import("../_id-eWZxmd1w2.mjs");
var Route$16 = createFileRoute("/_crm/dashboard/security/occurrences/$id/")({ component: lazyRouteComponent($$splitComponentImporter$16, "component") });
var $$splitComponentImporter$15 = () => import("../_id-jaFGAA8V.mjs");
var Route$15 = createFileRoute("/_crm/dashboard/security/partner-requests/$id/")({ component: lazyRouteComponent($$splitComponentImporter$15, "component") });
var $$splitComponentImporter$14 = () => import("../_id-C9hQCe3k.mjs");
var Route$14 = createFileRoute("/_crm/dashboard/security/proposals/$id/")({ component: lazyRouteComponent($$splitComponentImporter$14, "component") });
var $$splitComponentImporter$13 = () => import("../_id-RbrK9PJx.mjs");
var Route$13 = createFileRoute("/_crm/dashboard/security/renewals/$id/")({ component: lazyRouteComponent($$splitComponentImporter$13, "component") });
var $$splitComponentImporter$12 = () => import("../_id-Deg9ikVA.mjs");
var Route$12 = createFileRoute("/_crm/dashboard/security/sites/$id/")({ component: lazyRouteComponent($$splitComponentImporter$12, "component") });
var $$splitComponentImporter$11 = () => import("../_id-CtTagLAC.mjs");
var Route$11 = createFileRoute("/_crm/dashboard/security/systems/$id/")({ component: lazyRouteComponent($$splitComponentImporter$11, "component") });
var $$splitComponentImporter$10 = () => import("./sync-Zsd7c4BD.mjs");
var Route$10 = createFileRoute("/_crm/dashboard/settings/billing-integrations/sync/")({ component: lazyRouteComponent($$splitComponentImporter$10, "component") });
var $$splitComponentImporter$9 = () => import("./count-DqhZlH4o.mjs");
var Route$9 = createFileRoute("/_crm/dashboard/stock-counts/$id/count/")({ component: lazyRouteComponent($$splitComponentImporter$9, "component") });
var $$splitComponentImporter$8 = () => import("./edit-B_LvgR2I.mjs");
var Route$8 = createFileRoute("/_crm/dashboard/store-catalogs/$id/edit/")({ component: lazyRouteComponent($$splitComponentImporter$8, "component") });
var $$splitComponentImporter$7 = () => import("../_id-BTWpvMzZ.mjs");
var Route$7 = createFileRoute("/_crm/dashboard/student-journey/cohorts/$id/")({ component: lazyRouteComponent($$splitComponentImporter$7, "component") });
var $$splitComponentImporter$6 = () => import("../_id-CYW4YR4l.mjs");
var Route$6 = createFileRoute("/_crm/dashboard/student-journey/profiles/$id/")({ component: lazyRouteComponent($$splitComponentImporter$6, "component") });
var $$splitComponentImporter$5 = () => import("../_id-kr6C_ga-.mjs");
var Route$5 = createFileRoute("/_crm/dashboard/whatsapp-pro/sequences/$id/")({ component: lazyRouteComponent($$splitComponentImporter$5, "component") });
var $$splitComponentImporter$4 = () => import("../_token-Dem3XZ8_.mjs");
var Route$4 = createFileRoute("/_crm/vision/duo/accept/$token/")({ component: lazyRouteComponent($$splitComponentImporter$4, "component") });
var $$splitComponentImporter$3 = () => import("../_id-CUAcHKbg2.mjs");
var Route$3 = createFileRoute("/partner/_protected/_content/orders/$id/")({ component: lazyRouteComponent($$splitComponentImporter$3, "component") });
var $$splitComponentImporter$2 = () => import("../_id-CWpQFRI0.mjs");
var Route$2 = createFileRoute("/_crm/dashboard/360/pessoa/$type/$id/")({ component: lazyRouteComponent($$splitComponentImporter$2, "component") });
var $$splitComponentImporter$1 = () => import("../_id-BfNhHtyT.mjs");
var Route$1 = createFileRoute("/_crm/dashboard/hr/recruitment/candidates/$id/")({ component: lazyRouteComponent($$splitComponentImporter$1, "component") });
var $$splitComponentImporter = () => import("../_id-CY_VH2KC.mjs");
var Route = createFileRoute("/_crm/dashboard/hr/recruitment/jobs/$id/")({ component: lazyRouteComponent($$splitComponentImporter, "component") });
var IndexRoute = Route$713.update({
	id: "/",
	path: "/",
	getParentRoute: () => Route$714
});
var CrmRouteRoute = Route$712.update({
	id: "/_crm",
	getParentRoute: () => Route$714
});
var MarketingRouteRoute = Route$711.update({
	id: "/_marketing",
	getParentRoute: () => Route$714
});
var ClientRouteRoute = Route$710.update({
	id: "/client",
	path: "/client",
	getParentRoute: () => Route$714
});
var PartnerRouteRoute = Route$709.update({
	id: "/partner",
	path: "/partner",
	getParentRoute: () => Route$714
});
var StoreRouteRoute = Route$708.update({
	id: "/store",
	path: "/store",
	getParentRoute: () => Route$714
});
var CrmSplatRoute = Route$707.update({
	id: "/$",
	path: "/$",
	getParentRoute: () => CrmRouteRoute
});
var AQuemLigarIndexRoute = Route$706.update({
	id: "/a-quem-ligar/",
	path: "/a-quem-ligar/",
	getParentRoute: () => Route$714
});
var BuilderIndexRoute = Route$705.update({
	id: "/builder/",
	path: "/builder/",
	getParentRoute: () => Route$714
});
var CasesIndexRoute = Route$704.update({
	id: "/cases/",
	path: "/cases/",
	getParentRoute: () => Route$714
});
var ClientIndexRoute = Route$703.update({
	id: "/",
	path: "/",
	getParentRoute: () => ClientRouteRoute
});
var ClientSplatRoute = Route$702.update({
	id: "/$",
	path: "/$",
	getParentRoute: () => ClientRouteRoute
});
var ClubFastclubRouteRoute = Route$701.update({
	id: "/club/fastclub",
	path: "/club/fastclub",
	getParentRoute: () => Route$714
});
var ConsentimentoWhatsappIndexRoute = Route$700.update({
	id: "/consentimento-whatsapp/",
	path: "/consentimento-whatsapp/",
	getParentRoute: () => Route$714
});
var DashboardsIndexRoute = Route$699.update({
	id: "/dashboards/",
	path: "/dashboards/",
	getParentRoute: () => Route$714
});
var DashboardsSplatRoute = Route$698.update({
	id: "/dashboards/$",
	path: "/dashboards/$",
	getParentRoute: () => Route$714
});
var FastclubIndexRoute = Route$697.update({
	id: "/fastclub/",
	path: "/fastclub/",
	getParentRoute: () => Route$714
});
var FastcrmIndexRoute = Route$696.update({
	id: "/fastcrm/",
	path: "/fastcrm/",
	getParentRoute: () => Route$714
});
var InstallIndexRoute = Route$695.update({
	id: "/install/",
	path: "/install/",
	getParentRoute: () => Route$714
});
var MarketplaceIndexRoute = Route$694.update({
	id: "/marketplace/",
	path: "/marketplace/",
	getParentRoute: () => Route$714
});
var MetodoPareIndexRoute = Route$693.update({
	id: "/metodo-pare/",
	path: "/metodo-pare/",
	getParentRoute: () => Route$714
});
var PartnerIndexRoute = Route$692.update({
	id: "/",
	path: "/",
	getParentRoute: () => PartnerRouteRoute
});
var PartnerSplatRoute = Route$691.update({
	id: "/$",
	path: "/$",
	getParentRoute: () => PartnerRouteRoute
});
var PartnerProtectedRouteRoute = Route$690.update({
	id: "/_protected",
	getParentRoute: () => PartnerRouteRoute
});
var StoreWorkspaceSlugRouteRoute = Route$689.update({
	id: "/$workspaceSlug",
	path: "/$workspaceSlug",
	getParentRoute: () => StoreRouteRoute
});
var CrmSlugIndexRoute = Route$688.update({
	id: "/$slug/",
	path: "/$slug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmAffiliatesIndexRoute = Route$687.update({
	id: "/affiliates/",
	path: "/affiliates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmAgenciasIndexRoute = Route$686.update({
	id: "/agencias/",
	path: "/agencias/",
	getParentRoute: () => CrmRouteRoute
});
var CrmAuthIndexRoute = Route$685.update({
	id: "/auth/",
	path: "/auth/",
	getParentRoute: () => CrmRouteRoute
});
var CrmBlogIndexRoute = Route$684.update({
	id: "/blog/",
	path: "/blog/",
	getParentRoute: () => CrmRouteRoute
});
var CrmCategoriesIndexRoute = Route$683.update({
	id: "/categories/",
	path: "/categories/",
	getParentRoute: () => CrmRouteRoute
});
var CrmChangelogIndexRoute = Route$682.update({
	id: "/changelog/",
	path: "/changelog/",
	getParentRoute: () => CrmRouteRoute
});
var CrmClinicasIndexRoute = Route$681.update({
	id: "/clinicas/",
	path: "/clinicas/",
	getParentRoute: () => CrmRouteRoute
});
var CrmCommandCenterIndexRoute = Route$680.update({
	id: "/command-center/",
	path: "/command-center/",
	getParentRoute: () => CrmRouteRoute
});
var CrmCompareIndexRoute = Route$679.update({
	id: "/compare/",
	path: "/compare/",
	getParentRoute: () => CrmRouteRoute
});
var CrmCondominiosIndexRoute = Route$678.update({
	id: "/condominios/",
	path: "/condominios/",
	getParentRoute: () => CrmRouteRoute
});
var CrmCookiesIndexRoute = Route$677.update({
	id: "/cookies/",
	path: "/cookies/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardIndexRoute = Route$676.update({
	id: "/dashboard/",
	path: "/dashboard/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDataDeletionIndexRoute = Route$675.update({
	id: "/data-deletion/",
	path: "/data-deletion/",
	getParentRoute: () => CrmRouteRoute
});
var CrmEmpresasIndexRoute = Route$674.update({
	id: "/empresas/",
	path: "/empresas/",
	getParentRoute: () => CrmRouteRoute
});
var CrmEventRsvpIndexRoute = Route$673.update({
	id: "/event-rsvp/",
	path: "/event-rsvp/",
	getParentRoute: () => CrmRouteRoute
});
var CrmFastcrmWhatsappSalesIndexRoute = Route$672.update({
	id: "/fastcrm-whatsapp-sales/",
	path: "/fastcrm-whatsapp-sales/",
	getParentRoute: () => CrmRouteRoute
});
var CrmForgotPasswordIndexRoute = Route$671.update({
	id: "/forgot-password/",
	path: "/forgot-password/",
	getParentRoute: () => CrmRouteRoute
});
var CrmFormacaoIndexRoute = Route$670.update({
	id: "/formacao/",
	path: "/formacao/",
	getParentRoute: () => CrmRouteRoute
});
var CrmGdprIndexRoute = Route$669.update({
	id: "/gdpr/",
	path: "/gdpr/",
	getParentRoute: () => CrmRouteRoute
});
var CrmGlossaryIndexRoute = Route$668.update({
	id: "/glossary/",
	path: "/glossary/",
	getParentRoute: () => CrmRouteRoute
});
var CrmGuidesIndexRoute = Route$667.update({
	id: "/guides/",
	path: "/guides/",
	getParentRoute: () => CrmRouteRoute
});
var CrmImobiliariasIndexRoute = Route$666.update({
	id: "/imobiliarias/",
	path: "/imobiliarias/",
	getParentRoute: () => CrmRouteRoute
});
var CrmKeywordsIndexRoute = Route$665.update({
	id: "/keywords/",
	path: "/keywords/",
	getParentRoute: () => CrmRouteRoute
});
var CrmLoginIndexRoute = Route$664.update({
	id: "/login/",
	path: "/login/",
	getParentRoute: () => CrmRouteRoute
});
var CrmMessagesIndexRoute = Route$663.update({
	id: "/messages/",
	path: "/messages/",
	getParentRoute: () => CrmRouteRoute
});
var CrmObjectsIndexRoute = Route$662.update({
	id: "/objects/",
	path: "/objects/",
	getParentRoute: () => CrmRouteRoute
});
var CrmOnboardingIndexRoute = Route$661.update({
	id: "/onboarding/",
	path: "/onboarding/",
	getParentRoute: () => CrmRouteRoute
});
var CrmPricingIndexRoute = Route$660.update({
	id: "/pricing/",
	path: "/pricing/",
	getParentRoute: () => CrmRouteRoute
});
var CrmPrivacyIndexRoute = Route$659.update({
	id: "/privacy/",
	path: "/privacy/",
	getParentRoute: () => CrmRouteRoute
});
var CrmResetPasswordIndexRoute = Route$658.update({
	id: "/reset-password/",
	path: "/reset-password/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSettingsIndexRoute = Route$657.update({
	id: "/settings/",
	path: "/settings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSignupIndexRoute = Route$656.update({
	id: "/signup/",
	path: "/signup/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2IndexRoute = Route$655.update({
	id: "/super-admin-v2/",
	path: "/super-admin-v2/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2SplatRoute = Route$654.update({
	id: "/super-admin-v2/$",
	path: "/super-admin-v2/$",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminIndexRoute = Route$653.update({
	id: "/super-admin/",
	path: "/super-admin/",
	getParentRoute: () => CrmRouteRoute
});
var CrmTemplatesIndexRoute = Route$652.update({
	id: "/templates/",
	path: "/templates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmTermsIndexRoute = Route$651.update({
	id: "/terms/",
	path: "/terms/",
	getParentRoute: () => CrmRouteRoute
});
var CrmToolsIndexRoute = Route$650.update({
	id: "/tools/",
	path: "/tools/",
	getParentRoute: () => CrmRouteRoute
});
var CrmUnsubscribeIndexRoute = Route$649.update({
	id: "/unsubscribe/",
	path: "/unsubscribe/",
	getParentRoute: () => CrmRouteRoute
});
var MarketingCasosIndexRoute = Route$648.update({
	id: "/casos/",
	path: "/casos/",
	getParentRoute: () => MarketingRouteRoute
});
var MarketingContactoIndexRoute = Route$647.update({
	id: "/contacto/",
	path: "/contacto/",
	getParentRoute: () => MarketingRouteRoute
});
var MarketingFuncionalidadesIndexRoute = Route$646.update({
	id: "/funcionalidades/",
	path: "/funcionalidades/",
	getParentRoute: () => MarketingRouteRoute
});
var MarketingPrecosIndexRoute = Route$645.update({
	id: "/precos/",
	path: "/precos/",
	getParentRoute: () => MarketingRouteRoute
});
var MarketingSobreIndexRoute = Route$644.update({
	id: "/sobre/",
	path: "/sobre/",
	getParentRoute: () => MarketingRouteRoute
});
var ApiPublicAcademyLeadIntakeRoute = Route$643.update({
	id: "/api/public/academy-lead-intake",
	path: "/api/public/academy-lead-intake",
	getParentRoute: () => Route$714
});
var ApiPublicGamesIntakeRoute = Route$642.update({
	id: "/api/public/games-intake",
	path: "/api/public/games-intake",
	getParentRoute: () => Route$714
});
var ApiPublicVersionRoute = Route$641.update({
	id: "/api/public/version",
	path: "/api/public/version",
	getParentRoute: () => Route$714
});
var BShortCodeIndexRoute = Route$640.update({
	id: "/b/$shortCode/",
	path: "/b/$shortCode/",
	getParentRoute: () => Route$714
});
var BookSlugIndexRoute = Route$639.update({
	id: "/book/$slug/",
	path: "/book/$slug/",
	getParentRoute: () => Route$714
});
var BuilderIdIndexRoute = Route$638.update({
	id: "/builder/$id/",
	path: "/builder/$id/",
	getParentRoute: () => Route$714
});
var C2cWorkspaceSlugIndexRoute = Route$637.update({
	id: "/c2c/$workspaceSlug/",
	path: "/c2c/$workspaceSlug/",
	getParentRoute: () => Route$714
});
var C2cWorkspaceSlugSplatRoute = Route$636.update({
	id: "/c2c/$workspaceSlug/$",
	path: "/c2c/$workspaceSlug/$",
	getParentRoute: () => Route$714
});
var CareersWorkspaceSlugIndexRoute = Route$635.update({
	id: "/careers/$workspaceSlug/",
	path: "/careers/$workspaceSlug/",
	getParentRoute: () => Route$714
});
var CheckoutFunnelSlugIndexRoute = Route$634.update({
	id: "/checkout/$funnelSlug/",
	path: "/checkout/$funnelSlug/",
	getParentRoute: () => Route$714
});
var ClientApprovalsIndexRoute = Route$633.update({
	id: "/approvals/",
	path: "/approvals/",
	getParentRoute: () => ClientRouteRoute
});
var ClientAssistantIndexRoute = Route$632.update({
	id: "/assistant/",
	path: "/assistant/",
	getParentRoute: () => ClientRouteRoute
});
var ClientCartIndexRoute = Route$631.update({
	id: "/cart/",
	path: "/cart/",
	getParentRoute: () => ClientRouteRoute
});
var ClientCatalogIndexRoute = Route$630.update({
	id: "/catalog/",
	path: "/catalog/",
	getParentRoute: () => ClientRouteRoute
});
var ClientCheckoutIndexRoute = Route$629.update({
	id: "/checkout/",
	path: "/checkout/",
	getParentRoute: () => ClientRouteRoute
});
var ClientContractsIndexRoute = Route$628.update({
	id: "/contracts/",
	path: "/contracts/",
	getParentRoute: () => ClientRouteRoute
});
var ClientDashboardIndexRoute = Route$627.update({
	id: "/dashboard/",
	path: "/dashboard/",
	getParentRoute: () => ClientRouteRoute
});
var ClientDiagnosisIndexRoute = Route$626.update({
	id: "/diagnosis/",
	path: "/diagnosis/",
	getParentRoute: () => ClientRouteRoute
});
var ClientFavoritesIndexRoute = Route$625.update({
	id: "/favorites/",
	path: "/favorites/",
	getParentRoute: () => ClientRouteRoute
});
var ClientFinancialIndexRoute = Route$624.update({
	id: "/financial/",
	path: "/financial/",
	getParentRoute: () => ClientRouteRoute
});
var ClientForgotPasswordIndexRoute = Route$623.update({
	id: "/forgot-password/",
	path: "/forgot-password/",
	getParentRoute: () => ClientRouteRoute
});
var ClientInvoicesIndexRoute = Route$622.update({
	id: "/invoices/",
	path: "/invoices/",
	getParentRoute: () => ClientRouteRoute
});
var ClientLoginIndexRoute = Route$621.update({
	id: "/login/",
	path: "/login/",
	getParentRoute: () => ClientRouteRoute
});
var ClientOrdersIndexRoute = Route$620.update({
	id: "/orders/",
	path: "/orders/",
	getParentRoute: () => ClientRouteRoute
});
var ClientResetPasswordIndexRoute = Route$619.update({
	id: "/reset-password/",
	path: "/reset-password/",
	getParentRoute: () => ClientRouteRoute
});
var ClientSecurityIndexRoute = Route$618.update({
	id: "/security/",
	path: "/security/",
	getParentRoute: () => ClientRouteRoute
});
var ClientSetPasswordIndexRoute = Route$617.update({
	id: "/set-password/",
	path: "/set-password/",
	getParentRoute: () => ClientRouteRoute
});
var ClientSupportIndexRoute = Route$616.update({
	id: "/support/",
	path: "/support/",
	getParentRoute: () => ClientRouteRoute
});
var ClientTeamIndexRoute = Route$615.update({
	id: "/team/",
	path: "/team/",
	getParentRoute: () => ClientRouteRoute
});
var ClientWorkIndexRoute = Route$614.update({
	id: "/work/",
	path: "/work/",
	getParentRoute: () => ClientRouteRoute
});
var ClubSlugIndexRoute = Route$613.update({
	id: "/club/$slug/",
	path: "/club/$slug/",
	getParentRoute: () => Route$714
});
var ClubFastclubIndexRoute = Route$612.update({
	id: "/",
	path: "/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var EShortCodeIndexRoute = Route$611.update({
	id: "/e/$shortCode/",
	path: "/e/$shortCode/",
	getParentRoute: () => Route$714
});
var EbookSlugIndexRoute = Route$610.update({
	id: "/ebook/$slug/",
	path: "/ebook/$slug/",
	getParentRoute: () => Route$714
});
var FunnelSlugIndexRoute = Route$609.update({
	id: "/funnel/$slug/",
	path: "/funnel/$slug/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugIndexRoute = Route$608.update({
	id: "/marketplace/$workspaceSlug/",
	path: "/marketplace/$workspaceSlug/",
	getParentRoute: () => Route$714
});
var MarketplaceLivesIndexRoute = Route$607.update({
	id: "/marketplace/lives/",
	path: "/marketplace/lives/",
	getParentRoute: () => Route$714
});
var PSlugIndexRoute = Route$606.update({
	id: "/p/$slug/",
	path: "/p/$slug/",
	getParentRoute: () => Route$714
});
var PartnerProtectedContentRouteRoute = Route$605.update({
	id: "/_content",
	getParentRoute: () => PartnerProtectedRouteRoute
});
var PartnerLoginIndexRoute = Route$604.update({
	id: "/login/",
	path: "/login/",
	getParentRoute: () => PartnerRouteRoute
});
var StoreWorkspaceSlugIndexRoute = Route$603.update({
	id: "/",
	path: "/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var SupplierPortalTokenIndexRoute = Route$602.update({
	id: "/supplier-portal/$token/",
	path: "/supplier-portal/$token/",
	getParentRoute: () => Route$714
});
var TicketTokenIndexRoute = Route$601.update({
	id: "/ticket/$token/",
	path: "/ticket/$token/",
	getParentRoute: () => Route$714
});
var WorkspaceSlugBookSlugIndexRoute = Route$600.update({
	id: "/$workspaceSlug/book/$slug/",
	path: "/$workspaceSlug/book/$slug/",
	getParentRoute: () => Route$714
});
var CrmAdminBillingPlansIndexRoute = Route$599.update({
	id: "/admin/billing-plans/",
	path: "/admin/billing-plans/",
	getParentRoute: () => CrmRouteRoute
});
var CrmAdminGenerateLandingImagesIndexRoute = Route$598.update({
	id: "/admin/generate-landing-images/",
	path: "/admin/generate-landing-images/",
	getParentRoute: () => CrmRouteRoute
});
var CrmAdminKernelIndexRoute = Route$597.update({
	id: "/admin/kernel/",
	path: "/admin/kernel/",
	getParentRoute: () => CrmRouteRoute
});
var CrmAdminPlanManagementIndexRoute = Route$596.update({
	id: "/admin/plan-management/",
	path: "/admin/plan-management/",
	getParentRoute: () => CrmRouteRoute
});
var CrmAdminProductAuditIndexRoute = Route$595.update({
	id: "/admin/product-audit/",
	path: "/admin/product-audit/",
	getParentRoute: () => CrmRouteRoute
});
var CrmBlogSlugIndexRoute = Route$594.update({
	id: "/blog/$slug/",
	path: "/blog/$slug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmCategoriesSlugIndexRoute = Route$593.update({
	id: "/categories/$slug/",
	path: "/categories/$slug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmCommandCenterConversationIdIndexRoute = Route$592.update({
	id: "/command-center/$conversationId/",
	path: "/command-center/$conversationId/",
	getParentRoute: () => CrmRouteRoute
});
var CrmCompareSlugIndexRoute = Route$591.update({
	id: "/compare/$slug/",
	path: "/compare/$slug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboard360IndexRoute = Route$590.update({
	id: "/dashboard/360/",
	path: "/dashboard/360/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefIndexRoute = Route$589.update({
	id: "/dashboard/account-brief/",
	path: "/dashboard/account-brief/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardActionsIndexRoute = Route$588.update({
	id: "/dashboard/actions/",
	path: "/dashboard/actions/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAffiliatesIndexRoute = Route$587.update({
	id: "/dashboard/affiliates/",
	path: "/dashboard/affiliates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAgentOpsIndexRoute = Route$586.update({
	id: "/dashboard/agent-ops/",
	path: "/dashboard/agent-ops/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiAgentsIndexRoute = Route$585.update({
	id: "/dashboard/ai-agents/",
	path: "/dashboard/ai-agents/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiAssistantsIndexRoute = Route$584.update({
	id: "/dashboard/ai-assistants/",
	path: "/dashboard/ai-assistants/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiCommerceIndexRoute = Route$583.update({
	id: "/dashboard/ai-commerce/",
	path: "/dashboard/ai-commerce/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiDocumentOcrIndexRoute = Route$582.update({
	id: "/dashboard/ai-document-ocr/",
	path: "/dashboard/ai-document-ocr/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiEmployeesIndexRoute = Route$581.update({
	id: "/dashboard/ai-employees/",
	path: "/dashboard/ai-employees/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiOperationsIndexRoute = Route$580.update({
	id: "/dashboard/ai-operations/",
	path: "/dashboard/ai-operations/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiProfilesIndexRoute = Route$579.update({
	id: "/dashboard/ai-profiles/",
	path: "/dashboard/ai-profiles/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiSalesCoachIndexRoute = Route$578.update({
	id: "/dashboard/ai-sales-coach/",
	path: "/dashboard/ai-sales-coach/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiSettingsIndexRoute = Route$577.update({
	id: "/dashboard/ai-settings/",
	path: "/dashboard/ai-settings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiSuggestionsIndexRoute = Route$576.update({
	id: "/dashboard/ai-suggestions/",
	path: "/dashboard/ai-suggestions/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiUsageIndexRoute = Route$575.update({
	id: "/dashboard/ai-usage/",
	path: "/dashboard/ai-usage/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAlertsIndexRoute = Route$574.update({
	id: "/dashboard/alerts/",
	path: "/dashboard/alerts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAskIndexRoute = Route$573.update({
	id: "/dashboard/ask/",
	path: "/dashboard/ask/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAutomationsIndexRoute = Route$572.update({
	id: "/dashboard/automations/",
	path: "/dashboard/automations/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAvailabilityIndexRoute = Route$571.update({
	id: "/dashboard/availability/",
	path: "/dashboard/availability/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bClientsIndexRoute = Route$570.update({
	id: "/dashboard/b2b-clients/",
	path: "/dashboard/b2b-clients/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bConfigIndexRoute = Route$569.update({
	id: "/dashboard/b2b-config/",
	path: "/dashboard/b2b-config/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bFunnelIndexRoute = Route$568.update({
	id: "/dashboard/b2b-funnel/",
	path: "/dashboard/b2b-funnel/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bPortalIndexRoute = Route$567.update({
	id: "/dashboard/b2b-portal/",
	path: "/dashboard/b2b-portal/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bProductsIndexRoute = Route$566.update({
	id: "/dashboard/b2b-products/",
	path: "/dashboard/b2b-products/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bPromotionsIndexRoute = Route$565.update({
	id: "/dashboard/b2b-promotions/",
	path: "/dashboard/b2b-promotions/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bStockIndexRoute = Route$564.update({
	id: "/dashboard/b2b-stock/",
	path: "/dashboard/b2b-stock/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bClientsRoute = Route$563.update({
	id: "/dashboard/b2b/clients",
	path: "/dashboard/b2b/clients",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bFunnelRoute = Route$562.update({
	id: "/dashboard/b2b/funnel",
	path: "/dashboard/b2b/funnel",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bPromotionsRoute = Route$561.update({
	id: "/dashboard/b2b/promotions",
	path: "/dashboard/b2b/promotions",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardBackgroundJobsIndexRoute = Route$560.update({
	id: "/dashboard/background-jobs/",
	path: "/dashboard/background-jobs/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardBioIndexRoute = Route$559.update({
	id: "/dashboard/bio/",
	path: "/dashboard/bio/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardBlogIndexRoute = Route$558.update({
	id: "/dashboard/blog/",
	path: "/dashboard/blog/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardBoardIndexRoute = Route$557.update({
	id: "/dashboard/board/",
	path: "/dashboard/board/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardBuilderIndexRoute = Route$556.update({
	id: "/dashboard/builder/",
	path: "/dashboard/builder/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardBundlesIndexRoute = Route$555.update({
	id: "/dashboard/bundles/",
	path: "/dashboard/bundles/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cIndexRoute = Route$554.update({
	id: "/dashboard/c2c/",
	path: "/dashboard/c2c/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCalendarsIndexRoute = Route$553.update({
	id: "/dashboard/calendars/",
	path: "/dashboard/calendars/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCeoCopilotIndexRoute = Route$552.update({
	id: "/dashboard/ceo-copilot/",
	path: "/dashboard/ceo-copilot/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCheckoutIndexRoute = Route$551.update({
	id: "/dashboard/checkout/",
	path: "/dashboard/checkout/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardClientUsersIndexRoute = Route$550.update({
	id: "/dashboard/client-users/",
	path: "/dashboard/client-users/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCollectionsIndexRoute = Route$549.update({
	id: "/dashboard/collections/",
	path: "/dashboard/collections/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardComecarTesteIndexRoute = Route$548.update({
	id: "/dashboard/comecar-teste/",
	path: "/dashboard/comecar-teste/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCommandCenterIndexRoute = Route$547.update({
	id: "/dashboard/command-center/",
	path: "/dashboard/command-center/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCommunityIndexRoute = Route$546.update({
	id: "/dashboard/community/",
	path: "/dashboard/community/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCompaniesIndexRoute = Route$545.update({
	id: "/dashboard/companies/",
	path: "/dashboard/companies/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCompetitorsIndexRoute = Route$544.update({
	id: "/dashboard/competitors/",
	path: "/dashboard/competitors/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCompositeProductsIndexRoute = Route$543.update({
	id: "/dashboard/composite-products/",
	path: "/dashboard/composite-products/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardContactsIndexRoute = Route$542.update({
	id: "/dashboard/contacts/",
	path: "/dashboard/contacts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardContextOsIndexRoute = Route$541.update({
	id: "/dashboard/context-os/",
	path: "/dashboard/context-os/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardControlTowerIndexRoute = Route$540.update({
	id: "/dashboard/control-tower/",
	path: "/dashboard/control-tower/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardConversationalEngineIndexRoute = Route$539.update({
	id: "/dashboard/conversational-engine/",
	path: "/dashboard/conversational-engine/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardConversionIndexRoute = Route$538.update({
	id: "/dashboard/conversion/",
	path: "/dashboard/conversion/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCostGuardIndexRoute = Route$537.update({
	id: "/dashboard/cost-guard/",
	path: "/dashboard/cost-guard/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCreditIndexRoute = Route$536.update({
	id: "/dashboard/credit/",
	path: "/dashboard/credit/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCreditsIndexRoute = Route$535.update({
	id: "/dashboard/credits/",
	path: "/dashboard/credits/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCrmIndexRoute = Route$534.update({
	id: "/dashboard/crm/",
	path: "/dashboard/crm/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCustomerSuccessIndexRoute = Route$533.update({
	id: "/dashboard/customer-success/",
	path: "/dashboard/customer-success/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardDailyBriefIndexRoute = Route$532.update({
	id: "/dashboard/daily-brief/",
	path: "/dashboard/daily-brief/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardEbooksIndexRoute = Route$531.update({
	id: "/dashboard/ebooks/",
	path: "/dashboard/ebooks/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardEmailCampaignsIndexRoute = Route$530.update({
	id: "/dashboard/email-campaigns/",
	path: "/dashboard/email-campaigns/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardEventsIndexRoute = Route$529.update({
	id: "/dashboard/events/",
	path: "/dashboard/events/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardExecutiveCommandIndexRoute = Route$528.update({
	id: "/dashboard/executive-command/",
	path: "/dashboard/executive-command/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardFastclubIndexRoute = Route$527.update({
	id: "/dashboard/fastclub/",
	path: "/dashboard/fastclub/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardFastclubSplatRoute = Route$526.update({
	id: "/dashboard/fastclub/$",
	path: "/dashboard/fastclub/$",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardFastmatchIndexRoute = Route$525.update({
	id: "/dashboard/fastmatch/",
	path: "/dashboard/fastmatch/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardFeedIndexRoute = Route$524.update({
	id: "/dashboard/feed/",
	path: "/dashboard/feed/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardForecastIndexRoute = Route$523.update({
	id: "/dashboard/forecast/",
	path: "/dashboard/forecast/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardFormStudioIndexRoute = Route$522.update({
	id: "/dashboard/form-studio/",
	path: "/dashboard/form-studio/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardFunnelsIndexRoute = Route$521.update({
	id: "/dashboard/funnels/",
	path: "/dashboard/funnels/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardGestoresIndexRoute = Route$520.update({
	id: "/dashboard/gestores/",
	path: "/dashboard/gestores/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardGroupsIndexRoute = Route$519.update({
	id: "/dashboard/groups/",
	path: "/dashboard/groups/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardGrowthIndexRoute = Route$518.update({
	id: "/dashboard/growth/",
	path: "/dashboard/growth/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHelpdeskIndexRoute = Route$517.update({
	id: "/dashboard/helpdesk/",
	path: "/dashboard/helpdesk/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrIndexRoute = Route$516.update({
	id: "/dashboard/hr/",
	path: "/dashboard/hr/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardImoAiIndexRoute = Route$515.update({
	id: "/dashboard/imo-ai/",
	path: "/dashboard/imo-ai/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardImpactMapIndexRoute = Route$514.update({
	id: "/dashboard/impact-map/",
	path: "/dashboard/impact-map/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardImportsIndexRoute = Route$513.update({
	id: "/dashboard/imports/",
	path: "/dashboard/imports/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardInboxIndexRoute = Route$512.update({
	id: "/dashboard/inbox/",
	path: "/dashboard/inbox/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardInstagramLooterIndexRoute = Route$511.update({
	id: "/dashboard/instagram-looter/",
	path: "/dashboard/instagram-looter/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardIntelligenceIndexRoute = Route$510.update({
	id: "/dashboard/intelligence/",
	path: "/dashboard/intelligence/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardInvoicesIndexRoute = Route$509.update({
	id: "/dashboard/invoices/",
	path: "/dashboard/invoices/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardKernelIndexRoute = Route$508.update({
	id: "/dashboard/kernel/",
	path: "/dashboard/kernel/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardKnowledgeBaseIndexRoute = Route$507.update({
	id: "/dashboard/knowledge-base/",
	path: "/dashboard/knowledge-base/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardKnowledgeIndexRoute = Route$506.update({
	id: "/dashboard/knowledge/",
	path: "/dashboard/knowledge/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardKpisIndexRoute = Route$505.update({
	id: "/dashboard/kpis/",
	path: "/dashboard/kpis/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardLandingPagesIndexRoute = Route$504.update({
	id: "/dashboard/landing-pages/",
	path: "/dashboard/landing-pages/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardLeadEnricherIndexRoute = Route$503.update({
	id: "/dashboard/lead-enricher/",
	path: "/dashboard/lead-enricher/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardLeadsIndexRoute = Route$502.update({
	id: "/dashboard/leads/",
	path: "/dashboard/leads/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardLedgerIndexRoute = Route$501.update({
	id: "/dashboard/ledger/",
	path: "/dashboard/ledger/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardLifecycleIndexRoute = Route$500.update({
	id: "/dashboard/lifecycle/",
	path: "/dashboard/lifecycle/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketingIndexRoute = Route$499.update({
	id: "/dashboard/marketing/",
	path: "/dashboard/marketing/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplaceIndexRoute = Route$498.update({
	id: "/dashboard/marketplace/",
	path: "/dashboard/marketplace/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMeetingsIndexRoute = Route$497.update({
	id: "/dashboard/meetings/",
	path: "/dashboard/meetings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMemberIndexRoute = Route$496.update({
	id: "/dashboard/member/",
	path: "/dashboard/member/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMemoryIndexRoute = Route$495.update({
	id: "/dashboard/memory/",
	path: "/dashboard/memory/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMetaIndexRoute = Route$494.update({
	id: "/dashboard/meta/",
	path: "/dashboard/meta/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMetodoVisionIndexRoute = Route$493.update({
	id: "/dashboard/metodo-vision/",
	path: "/dashboard/metodo-vision/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardObjectivesIndexRoute = Route$492.update({
	id: "/dashboard/objectives/",
	path: "/dashboard/objectives/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardObjectsIndexRoute = Route$491.update({
	id: "/dashboard/objects/",
	path: "/dashboard/objects/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOnboardingIndexRoute = Route$490.update({
	id: "/dashboard/onboarding/",
	path: "/dashboard/onboarding/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOpportunitiesIndexRoute = Route$489.update({
	id: "/dashboard/opportunities/",
	path: "/dashboard/opportunities/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOptimizationIndexRoute = Route$488.update({
	id: "/dashboard/optimization/",
	path: "/dashboard/optimization/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOrderApprovalsIndexRoute = Route$487.update({
	id: "/dashboard/order-approvals/",
	path: "/dashboard/order-approvals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOrderNotesIndexRoute = Route$486.update({
	id: "/dashboard/order-notes/",
	path: "/dashboard/order-notes/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPackagesIndexRoute = Route$485.update({
	id: "/dashboard/packages/",
	path: "/dashboard/packages/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPaymentsIndexRoute = Route$484.update({
	id: "/dashboard/payments/",
	path: "/dashboard/payments/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPerformanceIndexRoute = Route$483.update({
	id: "/dashboard/performance/",
	path: "/dashboard/performance/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPipelineIndexRoute = Route$482.update({
	id: "/dashboard/pipeline/",
	path: "/dashboard/pipeline/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPitchIndexRoute = Route$481.update({
	id: "/dashboard/pitch/",
	path: "/dashboard/pitch/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPlansIndexRoute = Route$480.update({
	id: "/dashboard/plans/",
	path: "/dashboard/plans/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPortfolioIndexRoute = Route$479.update({
	id: "/dashboard/portfolio/",
	path: "/dashboard/portfolio/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementIndexRoute = Route$478.update({
	id: "/dashboard/procurement/",
	path: "/dashboard/procurement/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProductivityIndexRoute = Route$477.update({
	id: "/dashboard/productivity/",
	path: "/dashboard/productivity/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProductsIndexRoute = Route$476.update({
	id: "/dashboard/products/",
	path: "/dashboard/products/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProfileIndexRoute = Route$475.update({
	id: "/dashboard/profile/",
	path: "/dashboard/profile/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProposalsIndexRoute = Route$474.update({
	id: "/dashboard/proposals/",
	path: "/dashboard/proposals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProspectingIndexRoute = Route$473.update({
	id: "/dashboard/prospecting/",
	path: "/dashboard/prospecting/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRenewalsIndexRoute = Route$472.update({
	id: "/dashboard/renewals/",
	path: "/dashboard/renewals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRentalsIndexRoute = Route$471.update({
	id: "/dashboard/rentals/",
	path: "/dashboard/rentals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsIndexRoute = Route$470.update({
	id: "/dashboard/reports/",
	path: "/dashboard/reports/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRetainersIndexRoute = Route$469.update({
	id: "/dashboard/retainers/",
	path: "/dashboard/retainers/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRevenueFlightControlIndexRoute = Route$468.update({
	id: "/dashboard/revenue-flight-control/",
	path: "/dashboard/revenue-flight-control/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRevenueRadarIndexRoute = Route$467.update({
	id: "/dashboard/revenue-radar/",
	path: "/dashboard/revenue-radar/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRevenueIndexRoute = Route$466.update({
	id: "/dashboard/revenue/",
	path: "/dashboard/revenue/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSalesForecastIndexRoute = Route$465.update({
	id: "/dashboard/sales-forecast/",
	path: "/dashboard/sales-forecast/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSchedulingIndexRoute = Route$464.update({
	id: "/dashboard/scheduling/",
	path: "/dashboard/scheduling/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSdrIndexRoute = Route$463.update({
	id: "/dashboard/sdr/",
	path: "/dashboard/sdr/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityIndexRoute = Route$462.update({
	id: "/dashboard/security/",
	path: "/dashboard/security/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSeoIndexRoute = Route$461.update({
	id: "/dashboard/seo/",
	path: "/dashboard/seo/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSequencesIndexRoute = Route$460.update({
	id: "/dashboard/sequences/",
	path: "/dashboard/sequences/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardServicesIndexRoute = Route$459.update({
	id: "/dashboard/services/",
	path: "/dashboard/services/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSettingsIndexRoute = Route$458.update({
	id: "/dashboard/settings/",
	path: "/dashboard/settings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSmartWorkflowsIndexRoute = Route$457.update({
	id: "/dashboard/smart-workflows/",
	path: "/dashboard/smart-workflows/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSponsorsIndexRoute = Route$456.update({
	id: "/dashboard/sponsors/",
	path: "/dashboard/sponsors/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStockCountsIndexRoute = Route$455.update({
	id: "/dashboard/stock-counts/",
	path: "/dashboard/stock-counts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStockValuationIndexRoute = Route$454.update({
	id: "/dashboard/stock-valuation/",
	path: "/dashboard/stock-valuation/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreAnalyticsIndexRoute = Route$453.update({
	id: "/dashboard/store-analytics/",
	path: "/dashboard/store-analytics/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreCatalogsIndexRoute = Route$452.update({
	id: "/dashboard/store-catalogs/",
	path: "/dashboard/store-catalogs/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreCategoriesIndexRoute = Route$451.update({
	id: "/dashboard/store-categories/",
	path: "/dashboard/store-categories/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreCouponsIndexRoute = Route$450.update({
	id: "/dashboard/store-coupons/",
	path: "/dashboard/store-coupons/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreOrdersIndexRoute = Route$449.update({
	id: "/dashboard/store-orders/",
	path: "/dashboard/store-orders/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreProductsIndexRoute = Route$448.update({
	id: "/dashboard/store-products/",
	path: "/dashboard/store-products/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreReturnsIndexRoute = Route$447.update({
	id: "/dashboard/store-returns/",
	path: "/dashboard/store-returns/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreReviewsIndexRoute = Route$446.update({
	id: "/dashboard/store-reviews/",
	path: "/dashboard/store-reviews/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreSettingsIndexRoute = Route$445.update({
	id: "/dashboard/store-settings/",
	path: "/dashboard/store-settings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreTemplatesIndexRoute = Route$444.update({
	id: "/dashboard/store-templates/",
	path: "/dashboard/store-templates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStrategyIndexRoute = Route$443.update({
	id: "/dashboard/strategy/",
	path: "/dashboard/strategy/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStudentJourneyIndexRoute = Route$442.update({
	id: "/dashboard/student-journey/",
	path: "/dashboard/student-journey/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardTasksIndexRoute = Route$441.update({
	id: "/dashboard/tasks/",
	path: "/dashboard/tasks/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardTelegramIndexRoute = Route$440.update({
	id: "/dashboard/telegram/",
	path: "/dashboard/telegram/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardTicketsIndexRoute = Route$439.update({
	id: "/dashboard/tickets/",
	path: "/dashboard/tickets/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardVisionIndexRoute = Route$438.update({
	id: "/dashboard/vision/",
	path: "/dashboard/vision/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardVoicehubIndexRoute = Route$437.update({
	id: "/dashboard/voicehub/",
	path: "/dashboard/voicehub/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProIndexRoute = Route$436.update({
	id: "/dashboard/whatsapp-pro/",
	path: "/dashboard/whatsapp-pro/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappIndexRoute = Route$435.update({
	id: "/dashboard/whatsapp/",
	path: "/dashboard/whatsapp/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWorkspaceOpsIndexRoute = Route$434.update({
	id: "/dashboard/workspace-ops/",
	path: "/dashboard/workspace-ops/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardZapierIndexRoute = Route$433.update({
	id: "/dashboard/zapier/",
	path: "/dashboard/zapier/",
	getParentRoute: () => CrmRouteRoute
});
var CrmGlossarySlugIndexRoute = Route$432.update({
	id: "/glossary/$slug/",
	path: "/glossary/$slug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmGuidesSlugIndexRoute = Route$431.update({
	id: "/guides/$slug/",
	path: "/guides/$slug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmInviteTokenIndexRoute = Route$430.update({
	id: "/invite/$token/",
	path: "/invite/$token/",
	getParentRoute: () => CrmRouteRoute
});
var CrmKeywordsSlugIndexRoute = Route$429.update({
	id: "/keywords/$slug/",
	path: "/keywords/$slug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmObjectsTypeIndexRoute = Route$428.update({
	id: "/objects/$type/",
	path: "/objects/$type/",
	getParentRoute: () => CrmRouteRoute
});
var CrmPlatformDataIndexRoute = Route$427.update({
	id: "/platform/data/",
	path: "/platform/data/",
	getParentRoute: () => CrmRouteRoute
});
var CrmProductSlugIndexRoute = Route$426.update({
	id: "/product/$slug/",
	path: "/product/$slug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmProductsOcrCreateIndexRoute = Route$425.update({
	id: "/products/ocr-create/",
	path: "/products/ocr-create/",
	getParentRoute: () => CrmRouteRoute
});
var CrmProductsQuickCreateIndexRoute = Route$424.update({
	id: "/products/quick-create/",
	path: "/products/quick-create/",
	getParentRoute: () => CrmRouteRoute
});
var CrmProposalIdIndexRoute = Route$423.update({
	id: "/proposal/$id/",
	path: "/proposal/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSettingsSectionIndexRoute = Route$422.update({
	id: "/settings/$section/",
	path: "/settings/$section/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSettingsBillingIntegrationsIndexRoute = Route$421.update({
	id: "/settings/billing-integrations/",
	path: "/settings/billing-integrations/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSettingsCreditsIndexRoute = Route$420.update({
	id: "/settings/credits/",
	path: "/settings/credits/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSettingsDataModelIndexRoute = Route$419.update({
	id: "/settings/data-model/",
	path: "/settings/data-model/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSettingsPaymentGatewaysIndexRoute = Route$418.update({
	id: "/settings/payment-gateways/",
	path: "/settings/payment-gateways/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSettingsReceiptPermissionsIndexRoute = Route$417.update({
	id: "/settings/receipt-permissions/",
	path: "/settings/receipt-permissions/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSettingsRgpdIndexRoute = Route$416.update({
	id: "/settings/rgpd/",
	path: "/settings/rgpd/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSettingsTagsIndexRoute = Route$415.update({
	id: "/settings/tags/",
	path: "/settings/tags/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2ActivityIndexRoute = Route$414.update({
	id: "/super-admin-v2/activity/",
	path: "/super-admin-v2/activity/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2AiIndexRoute = Route$413.update({
	id: "/super-admin-v2/ai/",
	path: "/super-admin-v2/ai/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2AlertsIndexRoute = Route$412.update({
	id: "/super-admin-v2/alerts/",
	path: "/super-admin-v2/alerts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2BillingIndexRoute = Route$411.update({
	id: "/super-admin-v2/billing/",
	path: "/super-admin-v2/billing/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2BugsIndexRoute = Route$410.update({
	id: "/super-admin-v2/bugs/",
	path: "/super-admin-v2/bugs/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2FeaturesIndexRoute = Route$409.update({
	id: "/super-admin-v2/features/",
	path: "/super-admin-v2/features/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2IncidentsIndexRoute = Route$408.update({
	id: "/super-admin-v2/incidents/",
	path: "/super-admin-v2/incidents/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2LimitsIndexRoute = Route$407.update({
	id: "/super-admin-v2/limits/",
	path: "/super-admin-v2/limits/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2ModerationIndexRoute = Route$406.update({
	id: "/super-admin-v2/moderation/",
	path: "/super-admin-v2/moderation/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2PaymentsIndexRoute = Route$405.update({
	id: "/super-admin-v2/payments/",
	path: "/super-admin-v2/payments/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2PermissionsIndexRoute = Route$404.update({
	id: "/super-admin-v2/permissions/",
	path: "/super-admin-v2/permissions/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2PricingIndexRoute = Route$403.update({
	id: "/super-admin-v2/pricing/",
	path: "/super-admin-v2/pricing/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2RolloutIndexRoute = Route$402.update({
	id: "/super-admin-v2/rollout/",
	path: "/super-admin-v2/rollout/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2SettingsIndexRoute = Route$401.update({
	id: "/super-admin-v2/settings/",
	path: "/super-admin-v2/settings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2StripeIndexRoute = Route$400.update({
	id: "/super-admin-v2/stripe/",
	path: "/super-admin-v2/stripe/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2SubscriptionsIndexRoute = Route$399.update({
	id: "/super-admin-v2/subscriptions/",
	path: "/super-admin-v2/subscriptions/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2UsersIndexRoute = Route$398.update({
	id: "/super-admin-v2/users/",
	path: "/super-admin-v2/users/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2WorkspaceMenusIndexRoute = Route$397.update({
	id: "/super-admin-v2/workspace-menus/",
	path: "/super-admin-v2/workspace-menus/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSuperAdminV2WorkspacesIndexRoute = Route$396.update({
	id: "/super-admin-v2/workspaces/",
	path: "/super-admin-v2/workspaces/",
	getParentRoute: () => CrmRouteRoute
});
var CrmTemplatesSlugIndexRoute = Route$395.update({
	id: "/templates/$slug/",
	path: "/templates/$slug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmToolsSlugIndexRoute = Route$394.update({
	id: "/tools/$slug/",
	path: "/tools/$slug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmToolsKeywordIdeasIndexRoute = Route$393.update({
	id: "/tools/keyword-ideas/",
	path: "/tools/keyword-ideas/",
	getParentRoute: () => CrmRouteRoute
});
var MarketingFuncionalidadesSlugIndexRoute = Route$392.update({
	id: "/funcionalidades/$slug/",
	path: "/funcionalidades/$slug/",
	getParentRoute: () => MarketingRouteRoute
});
var ApiPublicMobileLeadsRoute = Route$391.update({
	id: "/api/public/mobile/leads",
	path: "/api/public/mobile/leads",
	getParentRoute: () => Route$714
});
var ApiPublicMobileTasksRoute = Route$390.update({
	id: "/api/public/mobile/tasks",
	path: "/api/public/mobile/tasks",
	getParentRoute: () => Route$714
});
var ApiPublicMobileTodayRoute = Route$389.update({
	id: "/api/public/mobile/today",
	path: "/api/public/mobile/today",
	getParentRoute: () => Route$714
});
var ApiPublicMobileWorkspacesRoute = Route$388.update({
	id: "/api/public/mobile/workspaces",
	path: "/api/public/mobile/workspaces",
	getParentRoute: () => Route$714
});
var BioWorkspaceSlugPageSlugIndexRoute = Route$387.update({
	id: "/bio/$workspaceSlug/$pageSlug/",
	path: "/bio/$workspaceSlug/$pageSlug/",
	getParentRoute: () => Route$714
});
var CareersWorkspaceSlugJobSlugIndexRoute = Route$386.update({
	id: "/careers/$workspaceSlug/$jobSlug/",
	path: "/careers/$workspaceSlug/$jobSlug/",
	getParentRoute: () => Route$714
});
var CareersWorkspaceSlugDashboardIndexRoute = Route$385.update({
	id: "/careers/$workspaceSlug/dashboard/",
	path: "/careers/$workspaceSlug/dashboard/",
	getParentRoute: () => Route$714
});
var CareersWorkspaceSlugLoginIndexRoute = Route$384.update({
	id: "/careers/$workspaceSlug/login/",
	path: "/careers/$workspaceSlug/login/",
	getParentRoute: () => Route$714
});
var CareersWorkspaceSlugRegisterWorkerIndexRoute = Route$383.update({
	id: "/careers/$workspaceSlug/register-worker/",
	path: "/careers/$workspaceSlug/register-worker/",
	getParentRoute: () => Route$714
});
var CareersWorkspaceSlugRegisterIndexRoute = Route$382.update({
	id: "/careers/$workspaceSlug/register/",
	path: "/careers/$workspaceSlug/register/",
	getParentRoute: () => Route$714
});
var CareersWorkspaceSlugWorkerDashboardIndexRoute = Route$381.update({
	id: "/careers/$workspaceSlug/worker-dashboard/",
	path: "/careers/$workspaceSlug/worker-dashboard/",
	getParentRoute: () => Route$714
});
var CheckoutFunnelSlugThankYouIndexRoute = Route$380.update({
	id: "/checkout/$funnelSlug/thank-you/",
	path: "/checkout/$funnelSlug/thank-you/",
	getParentRoute: () => Route$714
});
var CheckoutRecoverTokenIndexRoute = Route$379.update({
	id: "/checkout/recover/$token/",
	path: "/checkout/recover/$token/",
	getParentRoute: () => Route$714
});
var ClientAdminCatalogPagesIndexRoute = Route$378.update({
	id: "/admin/catalog-pages/",
	path: "/admin/catalog-pages/",
	getParentRoute: () => ClientRouteRoute
});
var ClientAdminSlidesIndexRoute = Route$377.update({
	id: "/admin/slides/",
	path: "/admin/slides/",
	getParentRoute: () => ClientRouteRoute
});
var ClientCatalogGridIndexRoute = Route$376.update({
	id: "/catalog/grid/",
	path: "/catalog/grid/",
	getParentRoute: () => ClientRouteRoute
});
var ClientDiagnosisSlugIndexRoute = Route$375.update({
	id: "/diagnosis/$slug/",
	path: "/diagnosis/$slug/",
	getParentRoute: () => ClientRouteRoute
});
var ClientInsightsConsumptionIndexRoute = Route$374.update({
	id: "/insights/consumption/",
	path: "/insights/consumption/",
	getParentRoute: () => ClientRouteRoute
});
var ClientInsightsRankingsIndexRoute = Route$373.update({
	id: "/insights/rankings/",
	path: "/insights/rankings/",
	getParentRoute: () => ClientRouteRoute
});
var ClientInviteTokenIndexRoute = Route$372.update({
	id: "/invite/$token/",
	path: "/invite/$token/",
	getParentRoute: () => ClientRouteRoute
});
var ClientOrdersIdIndexRoute = Route$371.update({
	id: "/orders/$id/",
	path: "/orders/$id/",
	getParentRoute: () => ClientRouteRoute
});
var ClientProtocolIdIndexRoute = Route$370.update({
	id: "/protocol/$id/",
	path: "/protocol/$id/",
	getParentRoute: () => ClientRouteRoute
});
var ClientSupportTicketIdIndexRoute = Route$369.update({
	id: "/support/$ticketId/",
	path: "/support/$ticketId/",
	getParentRoute: () => ClientRouteRoute
});
var ClubSlugAuthIndexRoute = Route$368.update({
	id: "/club/$slug/auth/",
	path: "/club/$slug/auth/",
	getParentRoute: () => Route$714
});
var ClubFastclubAnunciosIndexRoute = Route$367.update({
	id: "/anuncios/",
	path: "/anuncios/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubAtualizacoesIndexRoute = Route$366.update({
	id: "/atualizacoes/",
	path: "/atualizacoes/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubDemosIndexRoute = Route$365.update({
	id: "/demos/",
	path: "/demos/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubDesafio7DiasIndexRoute = Route$364.update({
	id: "/desafio-7-dias/",
	path: "/desafio-7-dias/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubFastmatchIndexRoute = Route$363.update({
	id: "/fastmatch/",
	path: "/fastmatch/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubForumIndexRoute = Route$362.update({
	id: "/forum/",
	path: "/forum/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubHotSeatsIndexRoute = Route$361.update({
	id: "/hot-seats/",
	path: "/hot-seats/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubIaAvancadaIndexRoute = Route$360.update({
	id: "/ia-avancada/",
	path: "/ia-avancada/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubImplementacaoIndexRoute = Route$359.update({
	id: "/implementacao/",
	path: "/implementacao/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubLaboratorioIndexRoute = Route$358.update({
	id: "/laboratorio/",
	path: "/laboratorio/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubMetodoPareIndexRoute = Route$357.update({
	id: "/metodo-pare/",
	path: "/metodo-pare/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubMissaoSemanaIndexRoute = Route$356.update({
	id: "/missao-semana/",
	path: "/missao-semana/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubRedePrivadaIndexRoute = Route$355.update({
	id: "/rede-privada/",
	path: "/rede-privada/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubResultadosIndexRoute = Route$354.update({
	id: "/resultados/",
	path: "/resultados/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubRewardsIndexRoute = Route$353.update({
	id: "/rewards/",
	path: "/rewards/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubStartHereIndexRoute = Route$352.update({
	id: "/start-here/",
	path: "/start-here/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubApplyIndexRoute = Route$351.update({
	id: "/club/fastclub_/apply/",
	path: "/club/fastclub/apply/",
	getParentRoute: () => Route$714
});
var LpWorkspaceSlugPageSlugIndexRoute = Route$350.update({
	id: "/lp/$workspaceSlug/$pageSlug/",
	path: "/lp/$workspaceSlug/$pageSlug/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugIdIndexRoute = Route$349.update({
	id: "/marketplace/$workspaceSlug/$id/",
	path: "/marketplace/$workspaceSlug/$id/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugCreateIndexRoute = Route$348.update({
	id: "/marketplace/$workspaceSlug/create/",
	path: "/marketplace/$workspaceSlug/create/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugGoLiveIndexRoute = Route$347.update({
	id: "/marketplace/$workspaceSlug/go-live/",
	path: "/marketplace/$workspaceSlug/go-live/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugLivesIndexRoute = Route$346.update({
	id: "/marketplace/$workspaceSlug/lives/",
	path: "/marketplace/$workspaceSlug/lives/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugSearchIndexRoute = Route$345.update({
	id: "/marketplace/$workspaceSlug/search/",
	path: "/marketplace/$workspaceSlug/search/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugSellIndexRoute = Route$344.update({
	id: "/marketplace/$workspaceSlug/sell/",
	path: "/marketplace/$workspaceSlug/sell/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugSponsorIndexRoute = Route$343.update({
	id: "/marketplace/$workspaceSlug/sponsor/",
	path: "/marketplace/$workspaceSlug/sponsor/",
	getParentRoute: () => Route$714
});
var MarketplaceLivesIdIndexRoute = Route$342.update({
	id: "/marketplace/lives/$id/",
	path: "/marketplace/lives/$id/",
	getParentRoute: () => Route$714
});
var MarketplaceLivesStudioIndexRoute = Route$341.update({
	id: "/marketplace/lives/studio/",
	path: "/marketplace/lives/studio/",
	getParentRoute: () => Route$714
});
var PayInvoiceTokenIndexRoute = Route$340.update({
	id: "/pay/invoice/$token/",
	path: "/pay/invoice/$token/",
	getParentRoute: () => Route$714
});
var PortalOnboardingTokenIndexRoute = Route$339.update({
	id: "/portal/onboarding/$token/",
	path: "/portal/onboarding/$token/",
	getParentRoute: () => Route$714
});
var PortalProposalTokenIndexRoute = Route$338.update({
	id: "/portal/proposal/$token/",
	path: "/portal/proposal/$token/",
	getParentRoute: () => Route$714
});
var StoreWorkspaceSlugCancelIndexRoute = Route$337.update({
	id: "/cancel/",
	path: "/cancel/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugCheckoutIndexRoute = Route$336.update({
	id: "/checkout/",
	path: "/checkout/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugCookiesIndexRoute = Route$335.update({
	id: "/cookies/",
	path: "/cookies/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugDownloadsIndexRoute = Route$334.update({
	id: "/downloads/",
	path: "/downloads/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugEmpresasIndexRoute = Route$333.update({
	id: "/empresas/",
	path: "/empresas/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugGiftCardsIndexRoute = Route$332.update({
	id: "/gift-cards/",
	path: "/gift-cards/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugLoyaltyIndexRoute = Route$331.update({
	id: "/loyalty/",
	path: "/loyalty/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugOrdersIndexRoute = Route$330.update({
	id: "/orders/",
	path: "/orders/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugPrivacyIndexRoute = Route$329.update({
	id: "/privacy/",
	path: "/privacy/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugReferralsIndexRoute = Route$328.update({
	id: "/referrals/",
	path: "/referrals/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugSuccessIndexRoute = Route$327.update({
	id: "/success/",
	path: "/success/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugTermsIndexRoute = Route$326.update({
	id: "/terms/",
	path: "/terms/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugWishlistIndexRoute = Route$325.update({
	id: "/wishlist/",
	path: "/wishlist/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var CrmDotlovableOauthConsentIndexRoute = Route$324.update({
	id: "/.lovable/oauth/consent/",
	path: "/.lovable/oauth/consent/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefAccountsIndexRoute = Route$323.update({
	id: "/dashboard/account-brief/accounts/",
	path: "/dashboard/account-brief/accounts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefAlertsIndexRoute = Route$322.update({
	id: "/dashboard/account-brief/alerts/",
	path: "/dashboard/account-brief/alerts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefAnalysisIndexRoute = Route$321.update({
	id: "/dashboard/account-brief/analysis/",
	path: "/dashboard/account-brief/analysis/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefBatchIndexRoute = Route$320.update({
	id: "/dashboard/account-brief/batch/",
	path: "/dashboard/account-brief/batch/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefCompareIndexRoute = Route$319.update({
	id: "/dashboard/account-brief/compare/",
	path: "/dashboard/account-brief/compare/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefHealthIndexRoute = Route$318.update({
	id: "/dashboard/account-brief/health/",
	path: "/dashboard/account-brief/health/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefKpisIndexRoute = Route$317.update({
	id: "/dashboard/account-brief/kpis/",
	path: "/dashboard/account-brief/kpis/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefNotificationsIndexRoute = Route$316.update({
	id: "/dashboard/account-brief/notifications/",
	path: "/dashboard/account-brief/notifications/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefOnboardingIndexRoute = Route$315.update({
	id: "/dashboard/account-brief/onboarding/",
	path: "/dashboard/account-brief/onboarding/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefScoreAdminIndexRoute = Route$314.update({
	id: "/dashboard/account-brief/score-admin/",
	path: "/dashboard/account-brief/score-admin/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefSegmentsIndexRoute = Route$313.update({
	id: "/dashboard/account-brief/segments/",
	path: "/dashboard/account-brief/segments/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefSettingsIndexRoute = Route$312.update({
	id: "/dashboard/account-brief/settings/",
	path: "/dashboard/account-brief/settings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefTrialDemoIndexRoute = Route$311.update({
	id: "/dashboard/account-brief/trial-demo/",
	path: "/dashboard/account-brief/trial-demo/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAccountBriefWatchlistIndexRoute = Route$310.update({
	id: "/dashboard/account-brief/watchlist/",
	path: "/dashboard/account-brief/watchlist/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAdminAccountBriefIndexRoute = Route$309.update({
	id: "/dashboard/admin/account-brief/",
	path: "/dashboard/admin/account-brief/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAdminActivationIndexRoute = Route$308.update({
	id: "/dashboard/admin/activation/",
	path: "/dashboard/admin/activation/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAdminMarketplaceIndexRoute = Route$307.update({
	id: "/dashboard/admin/marketplace/",
	path: "/dashboard/admin/marketplace/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAffiliatesAdminIndexRoute = Route$306.update({
	id: "/dashboard/affiliates/admin/",
	path: "/dashboard/affiliates/admin/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiAgentsIdIndexRoute = Route$305.update({
	id: "/dashboard/ai-agents/$id/",
	path: "/dashboard/ai-agents/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiAgentsExecutionsIndexRoute = Route$304.update({
	id: "/dashboard/ai-agents/executions/",
	path: "/dashboard/ai-agents/executions/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiEmployeesBotIdIndexRoute = Route$303.update({
	id: "/dashboard/ai-employees/$botId/",
	path: "/dashboard/ai-employees/$botId/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiEmployeesNewIndexRoute = Route$302.update({
	id: "/dashboard/ai-employees/new/",
	path: "/dashboard/ai-employees/new/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bApprovalsIndexRoute = Route$301.update({
	id: "/dashboard/b2b/approvals/",
	path: "/dashboard/b2b/approvals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bPlansIndexRoute = Route$300.update({
	id: "/dashboard/b2b/plans/",
	path: "/dashboard/b2b/plans/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardB2bUsersIndexRoute = Route$299.update({
	id: "/dashboard/b2b/users/",
	path: "/dashboard/b2b/users/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardBuilderIdIndexRoute = Route$298.update({
	id: "/dashboard/builder/$id/",
	path: "/dashboard/builder/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cIdIndexRoute = Route$297.update({
	id: "/dashboard/c2c/$id/",
	path: "/dashboard/c2c/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cAffiliateAdminIndexRoute = Route$296.update({
	id: "/dashboard/c2c/affiliate-admin/",
	path: "/dashboard/c2c/affiliate-admin/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cAffiliatesIndexRoute = Route$295.update({
	id: "/dashboard/c2c/affiliates/",
	path: "/dashboard/c2c/affiliates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cAnalyticsIndexRoute = Route$294.update({
	id: "/dashboard/c2c/analytics/",
	path: "/dashboard/c2c/analytics/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cBoostIndexRoute = Route$293.update({
	id: "/dashboard/c2c/boost/",
	path: "/dashboard/c2c/boost/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cBuyerAreaIndexRoute = Route$292.update({
	id: "/dashboard/c2c/buyer-area/",
	path: "/dashboard/c2c/buyer-area/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cClientsIndexRoute = Route$291.update({
	id: "/dashboard/c2c/clients/",
	path: "/dashboard/c2c/clients/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cConfigIndexRoute = Route$290.update({
	id: "/dashboard/c2c/config/",
	path: "/dashboard/c2c/config/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cCreateIndexRoute = Route$289.update({
	id: "/dashboard/c2c/create/",
	path: "/dashboard/c2c/create/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cDisputesIndexRoute = Route$288.update({
	id: "/dashboard/c2c/disputes/",
	path: "/dashboard/c2c/disputes/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cFavoritesIndexRoute = Route$287.update({
	id: "/dashboard/c2c/favorites/",
	path: "/dashboard/c2c/favorites/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cLoyaltyIndexRoute = Route$286.update({
	id: "/dashboard/c2c/loyalty/",
	path: "/dashboard/c2c/loyalty/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cMarketplaceAnalyticsIndexRoute = Route$285.update({
	id: "/dashboard/c2c/marketplace-analytics/",
	path: "/dashboard/c2c/marketplace-analytics/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cMessagesIndexRoute = Route$284.update({
	id: "/dashboard/c2c/messages/",
	path: "/dashboard/c2c/messages/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cModerationIndexRoute = Route$283.update({
	id: "/dashboard/c2c/moderation/",
	path: "/dashboard/c2c/moderation/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cMyListingsIndexRoute = Route$282.update({
	id: "/dashboard/c2c/my-listings/",
	path: "/dashboard/c2c/my-listings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cNotificationsIndexRoute = Route$281.update({
	id: "/dashboard/c2c/notifications/",
	path: "/dashboard/c2c/notifications/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cOrdersIndexRoute = Route$280.update({
	id: "/dashboard/c2c/orders/",
	path: "/dashboard/c2c/orders/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cPublicLinksIndexRoute = Route$279.update({
	id: "/dashboard/c2c/public-links/",
	path: "/dashboard/c2c/public-links/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cReferralsIndexRoute = Route$278.update({
	id: "/dashboard/c2c/referrals/",
	path: "/dashboard/c2c/referrals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cSellerAreaIndexRoute = Route$277.update({
	id: "/dashboard/c2c/seller-area/",
	path: "/dashboard/c2c/seller-area/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cSellersIndexRoute = Route$276.update({
	id: "/dashboard/c2c/sellers/",
	path: "/dashboard/c2c/sellers/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cSponsorsIndexRoute = Route$275.update({
	id: "/dashboard/c2c/sponsors/",
	path: "/dashboard/c2c/sponsors/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cTiersIndexRoute = Route$274.update({
	id: "/dashboard/c2c/tiers/",
	path: "/dashboard/c2c/tiers/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cVerificationIndexRoute = Route$273.update({
	id: "/dashboard/c2c/verification/",
	path: "/dashboard/c2c/verification/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCheckoutFunnelIdIndexRoute = Route$272.update({
	id: "/dashboard/checkout/$funnelId/",
	path: "/dashboard/checkout/$funnelId/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCheckoutAbTestsIndexRoute = Route$271.update({
	id: "/dashboard/checkout/ab-tests/",
	path: "/dashboard/checkout/ab-tests/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCheckoutAbandonedIndexRoute = Route$270.update({
	id: "/dashboard/checkout/abandoned/",
	path: "/dashboard/checkout/abandoned/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCheckoutAnalyticsIndexRoute = Route$269.update({
	id: "/dashboard/checkout/analytics/",
	path: "/dashboard/checkout/analytics/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCheckoutBundlesIndexRoute = Route$268.update({
	id: "/dashboard/checkout/bundles/",
	path: "/dashboard/checkout/bundles/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCheckoutDiscountsIndexRoute = Route$267.update({
	id: "/dashboard/checkout/discounts/",
	path: "/dashboard/checkout/discounts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCheckoutOffersIndexRoute = Route$266.update({
	id: "/dashboard/checkout/offers/",
	path: "/dashboard/checkout/offers/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCheckoutRecoveryMetricsIndexRoute = Route$265.update({
	id: "/dashboard/checkout/recovery-metrics/",
	path: "/dashboard/checkout/recovery-metrics/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCollectionsIdIndexRoute = Route$264.update({
	id: "/dashboard/collections/$id/",
	path: "/dashboard/collections/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCollectionsImportIndexRoute = Route$263.update({
	id: "/dashboard/collections/import/",
	path: "/dashboard/collections/import/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCollectionsSequencesIndexRoute = Route$262.update({
	id: "/dashboard/collections/sequences/",
	path: "/dashboard/collections/sequences/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCommunicationAutomationsIndexRoute = Route$261.update({
	id: "/dashboard/communication/automations/",
	path: "/dashboard/communication/automations/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCommunicationCostGuardIndexRoute = Route$260.update({
	id: "/dashboard/communication/cost-guard/",
	path: "/dashboard/communication/cost-guard/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCommunicationExecutiveIndexRoute = Route$259.update({
	id: "/dashboard/communication/executive/",
	path: "/dashboard/communication/executive/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCommunicationTemplatesIndexRoute = Route$258.update({
	id: "/dashboard/communication/templates/",
	path: "/dashboard/communication/templates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCompaniesIdIndexRoute = Route$257.update({
	id: "/dashboard/companies/$id/",
	path: "/dashboard/companies/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCompositeProductsIdIndexRoute = Route$256.update({
	id: "/dashboard/composite-products/$id/",
	path: "/dashboard/composite-products/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardContactsIdIndexRoute = Route$255.update({
	id: "/dashboard/contacts/$id/",
	path: "/dashboard/contacts/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardContactsNewIndexRoute = Route$254.update({
	id: "/dashboard/contacts/new/",
	path: "/dashboard/contacts/new/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardCustomerSuccessIdIndexRoute = Route$253.update({
	id: "/dashboard/customer-success/$id/",
	path: "/dashboard/customer-success/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardDeliveryProjectsIndexRoute = Route$252.update({
	id: "/dashboard/delivery/projects/",
	path: "/dashboard/delivery/projects/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardEbooksTemplatesIndexRoute = Route$251.update({
	id: "/dashboard/ebooks/templates/",
	path: "/dashboard/ebooks/templates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardEmailCampaignsSuppressionsIndexRoute = Route$250.update({
	id: "/dashboard/email-campaigns/suppressions/",
	path: "/dashboard/email-campaigns/suppressions/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardEventsEventIdIndexRoute = Route$249.update({
	id: "/dashboard/events/$eventId/",
	path: "/dashboard/events/$eventId/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardFastclubCandidaturasIndexRoute = Route$248.update({
	id: "/dashboard/fastclub/candidaturas/",
	path: "/dashboard/fastclub/candidaturas/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardFunnelsNurtureIndexRoute = Route$247.update({
	id: "/dashboard/funnels/nurture/",
	path: "/dashboard/funnels/nurture/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHelpdeskAutomationsIndexRoute = Route$246.update({
	id: "/dashboard/helpdesk/automations/",
	path: "/dashboard/helpdesk/automations/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHelpdeskCannedResponsesIndexRoute = Route$245.update({
	id: "/dashboard/helpdesk/canned-responses/",
	path: "/dashboard/helpdesk/canned-responses/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHelpdeskCsatIndexRoute = Route$244.update({
	id: "/dashboard/helpdesk/csat/",
	path: "/dashboard/helpdesk/csat/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHelpdeskKnowledgeBaseIndexRoute = Route$243.update({
	id: "/dashboard/helpdesk/knowledge-base/",
	path: "/dashboard/helpdesk/knowledge-base/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHelpdeskSlaPoliciesIndexRoute = Route$242.update({
	id: "/dashboard/helpdesk/sla-policies/",
	path: "/dashboard/helpdesk/sla-policies/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHelpdeskTicketsIndexRoute = Route$241.update({
	id: "/dashboard/helpdesk/tickets/",
	path: "/dashboard/helpdesk/tickets/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrAbsencesIndexRoute = Route$240.update({
	id: "/dashboard/hr/absences/",
	path: "/dashboard/hr/absences/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrCheckinsIndexRoute = Route$239.update({
	id: "/dashboard/hr/checkins/",
	path: "/dashboard/hr/checkins/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrDepartmentsIndexRoute = Route$238.update({
	id: "/dashboard/hr/departments/",
	path: "/dashboard/hr/departments/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrEmployeesIndexRoute = Route$237.update({
	id: "/dashboard/hr/employees/",
	path: "/dashboard/hr/employees/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrFeedbackIndexRoute = Route$236.update({
	id: "/dashboard/hr/feedback/",
	path: "/dashboard/hr/feedback/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrKioskIndexRoute = Route$235.update({
	id: "/dashboard/hr/kiosk/",
	path: "/dashboard/hr/kiosk/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrOkrsIndexRoute = Route$234.update({
	id: "/dashboard/hr/okrs/",
	path: "/dashboard/hr/okrs/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrOnboardingIndexRoute = Route$233.update({
	id: "/dashboard/hr/onboarding/",
	path: "/dashboard/hr/onboarding/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrPositionsIndexRoute = Route$232.update({
	id: "/dashboard/hr/positions/",
	path: "/dashboard/hr/positions/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrRecruitmentIndexRoute = Route$231.update({
	id: "/dashboard/hr/recruitment/",
	path: "/dashboard/hr/recruitment/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrReviewsIndexRoute = Route$230.update({
	id: "/dashboard/hr/reviews/",
	path: "/dashboard/hr/reviews/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrSchedulesIndexRoute = Route$229.update({
	id: "/dashboard/hr/schedules/",
	path: "/dashboard/hr/schedules/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrSettingsIndexRoute = Route$228.update({
	id: "/dashboard/hr/settings/",
	path: "/dashboard/hr/settings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrTimeTrackingIndexRoute = Route$227.update({
	id: "/dashboard/hr/time-tracking/",
	path: "/dashboard/hr/time-tracking/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardImportsSaftIndexRoute = Route$226.update({
	id: "/dashboard/imports/saft/",
	path: "/dashboard/imports/saft/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardInboxOpsIndexRoute = Route$225.update({
	id: "/dashboard/inbox/ops/",
	path: "/dashboard/inbox/ops/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardInboxSnippetsIndexRoute = Route$224.update({
	id: "/dashboard/inbox/snippets/",
	path: "/dashboard/inbox/snippets/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardInstagramLooterTabIndexRoute = Route$223.update({
	id: "/dashboard/instagram-looter/$tab/",
	path: "/dashboard/instagram-looter/$tab/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardIntegrationsIfthenpayIndexRoute = Route$222.update({
	id: "/dashboard/integrations/ifthenpay/",
	path: "/dashboard/integrations/ifthenpay/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardIntegrationsMymiaCrmIndexRoute = Route$221.update({
	id: "/dashboard/integrations/mymia-crm/",
	path: "/dashboard/integrations/mymia-crm/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardInvoicesIdIndexRoute = Route$220.update({
	id: "/dashboard/invoices/$id/",
	path: "/dashboard/invoices/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardLeadsIdIndexRoute = Route$219.update({
	id: "/dashboard/leads/$id/",
	path: "/dashboard/leads/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardLeadsAnunciosIndexRoute = Route$218.update({
	id: "/dashboard/leads/anuncios/",
	path: "/dashboard/leads/anuncios/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardLeadsRespostaIndexRoute = Route$217.update({
	id: "/dashboard/leads/resposta/",
	path: "/dashboard/leads/resposta/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplaceAnalyticsIndexRoute = Route$216.update({
	id: "/dashboard/marketplace/analytics/",
	path: "/dashboard/marketplace/analytics/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplaceConfigIndexRoute = Route$215.update({
	id: "/dashboard/marketplace/config/",
	path: "/dashboard/marketplace/config/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplaceListingsIndexRoute = Route$214.update({
	id: "/dashboard/marketplace/listings/",
	path: "/dashboard/marketplace/listings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplaceLivesIndexRoute = Route$213.update({
	id: "/dashboard/marketplace/lives/",
	path: "/dashboard/marketplace/lives/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplaceModerationIndexRoute = Route$212.update({
	id: "/dashboard/marketplace/moderation/",
	path: "/dashboard/marketplace/moderation/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplaceOrdersIndexRoute = Route$211.update({
	id: "/dashboard/marketplace/orders/",
	path: "/dashboard/marketplace/orders/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplacePayoutsIndexRoute = Route$210.update({
	id: "/dashboard/marketplace/payouts/",
	path: "/dashboard/marketplace/payouts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplaceSellersIndexRoute = Route$209.update({
	id: "/dashboard/marketplace/sellers/",
	path: "/dashboard/marketplace/sellers/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMetaAnunciosIndexRoute = Route$208.update({
	id: "/dashboard/meta/anuncios/",
	path: "/dashboard/meta/anuncios/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMetaConnectionsIndexRoute = Route$207.update({
	id: "/dashboard/meta/connections/",
	path: "/dashboard/meta/connections/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMetaFieldMappingIndexRoute = Route$206.update({
	id: "/dashboard/meta/field-mapping/",
	path: "/dashboard/meta/field-mapping/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMetaHealthIndexRoute = Route$205.update({
	id: "/dashboard/meta/health/",
	path: "/dashboard/meta/health/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMetaInboxIndexRoute = Route$204.update({
	id: "/dashboard/meta/inbox/",
	path: "/dashboard/meta/inbox/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMetaLeadFormsIndexRoute = Route$203.update({
	id: "/dashboard/meta/lead-forms/",
	path: "/dashboard/meta/lead-forms/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMetaLeadsIndexRoute = Route$202.update({
	id: "/dashboard/meta/leads/",
	path: "/dashboard/meta/leads/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMetaPublicacoesIndexRoute = Route$201.update({
	id: "/dashboard/meta/publicacoes/",
	path: "/dashboard/meta/publicacoes/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOnboardingIdIndexRoute = Route$200.update({
	id: "/dashboard/onboarding/$id/",
	path: "/dashboard/onboarding/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOpportunitiesIdIndexRoute = Route$199.update({
	id: "/dashboard/opportunities/$id/",
	path: "/dashboard/opportunities/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOrderNotesIdIndexRoute = Route$198.update({
	id: "/dashboard/order-notes/$id/",
	path: "/dashboard/order-notes/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOrderNotesCreateIndexRoute = Route$197.update({
	id: "/dashboard/order-notes/create/",
	path: "/dashboard/order-notes/create/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOrderNotesQuickIndexRoute = Route$196.update({
	id: "/dashboard/order-notes/quick/",
	path: "/dashboard/order-notes/quick/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardOutreachActivityIndexRoute = Route$195.update({
	id: "/dashboard/outreach/activity/",
	path: "/dashboard/outreach/activity/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPerformanceChallengesIndexRoute = Route$194.update({
	id: "/dashboard/performance/challenges/",
	path: "/dashboard/performance/challenges/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPerformanceGoalsIndexRoute = Route$193.update({
	id: "/dashboard/performance/goals/",
	path: "/dashboard/performance/goals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPerformanceLeaderboardIndexRoute = Route$192.update({
	id: "/dashboard/performance/leaderboard/",
	path: "/dashboard/performance/leaderboard/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPerformanceMetricsIndexRoute = Route$191.update({
	id: "/dashboard/performance/metrics/",
	path: "/dashboard/performance/metrics/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPerformanceRecognitionIndexRoute = Route$190.update({
	id: "/dashboard/performance/recognition/",
	path: "/dashboard/performance/recognition/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPerformanceSettingsIndexRoute = Route$189.update({
	id: "/dashboard/performance/settings/",
	path: "/dashboard/performance/settings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPerformanceTvModeIndexRoute = Route$188.update({
	id: "/dashboard/performance/tv-mode/",
	path: "/dashboard/performance/tv-mode/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPipelineIdIndexRoute = Route$187.update({
	id: "/dashboard/pipeline/$id/",
	path: "/dashboard/pipeline/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPitchCompareIndexRoute = Route$186.update({
	id: "/dashboard/pitch/compare/",
	path: "/dashboard/pitch/compare/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPitchExchangeRatesIndexRoute = Route$185.update({
	id: "/dashboard/pitch/exchange-rates/",
	path: "/dashboard/pitch/exchange-rates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardPitchSharesIndexRoute = Route$184.update({
	id: "/dashboard/pitch/shares/",
	path: "/dashboard/pitch/shares/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementCatalogIndexRoute = Route$183.update({
	id: "/dashboard/procurement/catalog/",
	path: "/dashboard/procurement/catalog/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementInvoicesIndexRoute = Route$182.update({
	id: "/dashboard/procurement/invoices/",
	path: "/dashboard/procurement/invoices/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementNeedsIndexRoute = Route$181.update({
	id: "/dashboard/procurement/needs/",
	path: "/dashboard/procurement/needs/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementOrdersIndexRoute = Route$180.update({
	id: "/dashboard/procurement/orders/",
	path: "/dashboard/procurement/orders/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementPriceImportIndexRoute = Route$179.update({
	id: "/dashboard/procurement/price-import/",
	path: "/dashboard/procurement/price-import/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementProjectsIndexRoute = Route$178.update({
	id: "/dashboard/procurement/projects/",
	path: "/dashboard/procurement/projects/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementReceiptsIndexRoute = Route$177.update({
	id: "/dashboard/procurement/receipts/",
	path: "/dashboard/procurement/receipts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementRequestsIndexRoute = Route$176.update({
	id: "/dashboard/procurement/requests/",
	path: "/dashboard/procurement/requests/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementRfqsDashboardIndexRoute = Route$175.update({
	id: "/dashboard/procurement/rfqs-dashboard/",
	path: "/dashboard/procurement/rfqs-dashboard/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementRfqsIndexRoute = Route$174.update({
	id: "/dashboard/procurement/rfqs/",
	path: "/dashboard/procurement/rfqs/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementSuppliersIndexRoute = Route$173.update({
	id: "/dashboard/procurement/suppliers/",
	path: "/dashboard/procurement/suppliers/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProductsIdIndexRoute = Route$172.update({
	id: "/dashboard/products/$id/",
	path: "/dashboard/products/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProductsOcrCreateIndexRoute = Route$171.update({
	id: "/dashboard/products/ocr-create/",
	path: "/dashboard/products/ocr-create/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProductsOcrCreateSplatRoute = Route$170.update({
	id: "/dashboard/products/ocr-create/$",
	path: "/dashboard/products/ocr-create/$",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProductsOcrDraftsIndexRoute = Route$169.update({
	id: "/dashboard/products/ocr-drafts/",
	path: "/dashboard/products/ocr-drafts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProductsQuickCreateIndexRoute = Route$168.update({
	id: "/dashboard/products/quick-create/",
	path: "/dashboard/products/quick-create/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProductsQuickCreateSplatRoute = Route$167.update({
	id: "/dashboard/products/quick-create/$",
	path: "/dashboard/products/quick-create/$",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProposalsIdIndexRoute = Route$166.update({
	id: "/dashboard/proposals/$id/",
	path: "/dashboard/proposals/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProposalsNewIndexRoute = Route$165.update({
	id: "/dashboard/proposals/new/",
	path: "/dashboard/proposals/new/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProspectingGoogleLocalIndexRoute = Route$164.update({
	id: "/dashboard/prospecting/google-local/",
	path: "/dashboard/prospecting/google-local/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProspectingInstagramIndexRoute = Route$163.update({
	id: "/dashboard/prospecting/instagram/",
	path: "/dashboard/prospecting/instagram/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProspectingProfessionalsIndexRoute = Route$162.update({
	id: "/dashboard/prospecting/professionals/",
	path: "/dashboard/prospecting/professionals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProspectingWebSearchIndexRoute = Route$161.update({
	id: "/dashboard/prospecting/web-search/",
	path: "/dashboard/prospecting/web-search/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRenewalsIdIndexRoute = Route$160.update({
	id: "/dashboard/renewals/$id/",
	path: "/dashboard/renewals/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRentalsIdIndexRoute = Route$159.update({
	id: "/dashboard/rentals/$id/",
	path: "/dashboard/rentals/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRentalsEquipmentIndexRoute = Route$158.update({
	id: "/dashboard/rentals/equipment/",
	path: "/dashboard/rentals/equipment/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRentalsFinanciersIndexRoute = Route$157.update({
	id: "/dashboard/rentals/financiers/",
	path: "/dashboard/rentals/financiers/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRentalsNewIndexRoute = Route$156.update({
	id: "/dashboard/rentals/new/",
	path: "/dashboard/rentals/new/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsConsumptionIndexRoute = Route$155.update({
	id: "/dashboard/reports/consumption/",
	path: "/dashboard/reports/consumption/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsDashboardsIndexRoute = Route$154.update({
	id: "/dashboard/reports/dashboards/",
	path: "/dashboard/reports/dashboards/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsFinancialIndexRoute = Route$153.update({
	id: "/dashboard/reports/financial/",
	path: "/dashboard/reports/financial/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsForecastsIndexRoute = Route$152.update({
	id: "/dashboard/reports/forecasts/",
	path: "/dashboard/reports/forecasts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsGoalsIndexRoute = Route$151.update({
	id: "/dashboard/reports/goals/",
	path: "/dashboard/reports/goals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsGroupIndexRoute = Route$150.update({
	id: "/dashboard/reports/group/",
	path: "/dashboard/reports/group/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsGrowthIndexRoute = Route$149.update({
	id: "/dashboard/reports/growth/",
	path: "/dashboard/reports/growth/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsKpisIndexRoute = Route$148.update({
	id: "/dashboard/reports/kpis/",
	path: "/dashboard/reports/kpis/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsRetentionIndexRoute = Route$147.update({
	id: "/dashboard/reports/retention/",
	path: "/dashboard/reports/retention/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsSalesIndexRoute = Route$146.update({
	id: "/dashboard/reports/sales/",
	path: "/dashboard/reports/sales/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRetainersIdIndexRoute = Route$145.update({
	id: "/dashboard/retainers/$id/",
	path: "/dashboard/retainers/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRevenueFlightControlDealsIndexRoute = Route$144.update({
	id: "/dashboard/revenue-flight-control/deals/",
	path: "/dashboard/revenue-flight-control/deals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRevenueFlightControlForecastIndexRoute = Route$143.update({
	id: "/dashboard/revenue-flight-control/forecast/",
	path: "/dashboard/revenue-flight-control/forecast/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRevenueFlightControlScenariosIndexRoute = Route$142.update({
	id: "/dashboard/revenue-flight-control/scenarios/",
	path: "/dashboard/revenue-flight-control/scenarios/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRevenueFlightControlSettingsIndexRoute = Route$141.update({
	id: "/dashboard/revenue-flight-control/settings/",
	path: "/dashboard/revenue-flight-control/settings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityClientsIndexRoute = Route$140.update({
	id: "/dashboard/security/clients/",
	path: "/dashboard/security/clients/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityContractsIndexRoute = Route$139.update({
	id: "/dashboard/security/contracts/",
	path: "/dashboard/security/contracts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityDocumentsIndexRoute = Route$138.update({
	id: "/dashboard/security/documents/",
	path: "/dashboard/security/documents/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityEquipmentIndexRoute = Route$137.update({
	id: "/dashboard/security/equipment/",
	path: "/dashboard/security/equipment/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityLeadsIndexRoute = Route$136.update({
	id: "/dashboard/security/leads/",
	path: "/dashboard/security/leads/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityMaintenanceIndexRoute = Route$135.update({
	id: "/dashboard/security/maintenance/",
	path: "/dashboard/security/maintenance/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityManagementIndexRoute = Route$134.update({
	id: "/dashboard/security/management/",
	path: "/dashboard/security/management/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityOccurrencesIndexRoute = Route$133.update({
	id: "/dashboard/security/occurrences/",
	path: "/dashboard/security/occurrences/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityPartnerRequestsIndexRoute = Route$132.update({
	id: "/dashboard/security/partner-requests/",
	path: "/dashboard/security/partner-requests/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityProposalsIndexRoute = Route$131.update({
	id: "/dashboard/security/proposals/",
	path: "/dashboard/security/proposals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityRenewalsIndexRoute = Route$130.update({
	id: "/dashboard/security/renewals/",
	path: "/dashboard/security/renewals/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecuritySitesIndexRoute = Route$129.update({
	id: "/dashboard/security/sites/",
	path: "/dashboard/security/sites/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecuritySystemsIndexRoute = Route$128.update({
	id: "/dashboard/security/systems/",
	path: "/dashboard/security/systems/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSeoGscIndexRoute = Route$127.update({
	id: "/dashboard/seo/gsc/",
	path: "/dashboard/seo/gsc/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSeoSearchConsoleIndexRoute = Route$126.update({
	id: "/dashboard/seo/search-console/",
	path: "/dashboard/seo/search-console/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSettingsSectionIndexRoute = Route$125.update({
	id: "/dashboard/settings/$section/",
	path: "/dashboard/settings/$section/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSettingsBillingIntegrationsIndexRoute = Route$124.update({
	id: "/dashboard/settings/billing-integrations/",
	path: "/dashboard/settings/billing-integrations/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSettingsPlanIndexRoute = Route$123.update({
	id: "/dashboard/settings/plan/",
	path: "/dashboard/settings/plan/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSettingsWorkspacePlanIndexRoute = Route$122.update({
	id: "/dashboard/settings/workspace-plan/",
	path: "/dashboard/settings/workspace-plan/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStockCountsIdIndexRoute = Route$121.update({
	id: "/dashboard/stock-counts/$id/",
	path: "/dashboard/stock-counts/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreOrdersIdIndexRoute = Route$120.update({
	id: "/dashboard/store-orders/$id/",
	path: "/dashboard/store-orders/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStudentJourneyActivationIndexRoute = Route$119.update({
	id: "/dashboard/student-journey/activation/",
	path: "/dashboard/student-journey/activation/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStudentJourneyAdmissionsIndexRoute = Route$118.update({
	id: "/dashboard/student-journey/admissions/",
	path: "/dashboard/student-journey/admissions/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStudentJourneyCohortsIndexRoute = Route$117.update({
	id: "/dashboard/student-journey/cohorts/",
	path: "/dashboard/student-journey/cohorts/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStudentJourneyCoursesIndexRoute = Route$116.update({
	id: "/dashboard/student-journey/courses/",
	path: "/dashboard/student-journey/courses/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStudentJourneyFinanceIndexRoute = Route$115.update({
	id: "/dashboard/student-journey/finance/",
	path: "/dashboard/student-journey/finance/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStudentJourneyImportIndexRoute = Route$114.update({
	id: "/dashboard/student-journey/import/",
	path: "/dashboard/student-journey/import/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStudentJourneyProfilesIndexRoute = Route$113.update({
	id: "/dashboard/student-journey/profiles/",
	path: "/dashboard/student-journey/profiles/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSuperAdminModuleOnboardingIndexRoute = Route$112.update({
	id: "/dashboard/super-admin/module-onboarding/",
	path: "/dashboard/super-admin/module-onboarding/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSuperAdminModulePresentationsIndexRoute = Route$111.update({
	id: "/dashboard/super-admin/module-presentations/",
	path: "/dashboard/super-admin/module-presentations/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSystemDependenciesIndexRoute = Route$110.update({
	id: "/dashboard/system/dependencies/",
	path: "/dashboard/system/dependencies/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSystemEventMatrixIndexRoute = Route$109.update({
	id: "/dashboard/system/event-matrix/",
	path: "/dashboard/system/event-matrix/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSystemEventTestsIndexRoute = Route$108.update({
	id: "/dashboard/system/event-tests/",
	path: "/dashboard/system/event-tests/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSystemEventsIndexRoute = Route$107.update({
	id: "/dashboard/system/events/",
	path: "/dashboard/system/events/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSystemHealthIndexRoute = Route$106.update({
	id: "/dashboard/system/health/",
	path: "/dashboard/system/health/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardTeamProgressionIndexRoute = Route$105.update({
	id: "/dashboard/team/progression/",
	path: "/dashboard/team/progression/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardTicketsIdIndexRoute = Route$104.update({
	id: "/dashboard/tickets/$id/",
	path: "/dashboard/tickets/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardTicketsDashboardIndexRoute = Route$103.update({
	id: "/dashboard/tickets/dashboard/",
	path: "/dashboard/tickets/dashboard/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardTicketsSettingsIndexRoute = Route$102.update({
	id: "/dashboard/tickets/settings/",
	path: "/dashboard/tickets/settings/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProAnalyticsIndexRoute = Route$101.update({
	id: "/dashboard/whatsapp-pro/analytics/",
	path: "/dashboard/whatsapp-pro/analytics/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProBotRulesIndexRoute = Route$100.update({
	id: "/dashboard/whatsapp-pro/bot-rules/",
	path: "/dashboard/whatsapp-pro/bot-rules/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProCampaignsIndexRoute = Route$99.update({
	id: "/dashboard/whatsapp-pro/campaigns/",
	path: "/dashboard/whatsapp-pro/campaigns/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProCatalogIndexRoute = Route$98.update({
	id: "/dashboard/whatsapp-pro/catalog/",
	path: "/dashboard/whatsapp-pro/catalog/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProConsentIndexRoute = Route$97.update({
	id: "/dashboard/whatsapp-pro/consent/",
	path: "/dashboard/whatsapp-pro/consent/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProContactsImportIndexRoute = Route$96.update({
	id: "/dashboard/whatsapp-pro/contacts-import/",
	path: "/dashboard/whatsapp-pro/contacts-import/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProGroupsIndexRoute = Route$95.update({
	id: "/dashboard/whatsapp-pro/groups/",
	path: "/dashboard/whatsapp-pro/groups/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProInboxIndexRoute = Route$94.update({
	id: "/dashboard/whatsapp-pro/inbox/",
	path: "/dashboard/whatsapp-pro/inbox/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProLookupIndexRoute = Route$93.update({
	id: "/dashboard/whatsapp-pro/lookup/",
	path: "/dashboard/whatsapp-pro/lookup/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProQuickRepliesIndexRoute = Route$92.update({
	id: "/dashboard/whatsapp-pro/quick-replies/",
	path: "/dashboard/whatsapp-pro/quick-replies/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProQuickTemplatesIndexRoute = Route$91.update({
	id: "/dashboard/whatsapp-pro/quick-templates/",
	path: "/dashboard/whatsapp-pro/quick-templates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProRecurringIndexRoute = Route$90.update({
	id: "/dashboard/whatsapp-pro/recurring/",
	path: "/dashboard/whatsapp-pro/recurring/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProScheduledIndexRoute = Route$89.update({
	id: "/dashboard/whatsapp-pro/scheduled/",
	path: "/dashboard/whatsapp-pro/scheduled/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProSegmentsIndexRoute = Route$88.update({
	id: "/dashboard/whatsapp-pro/segments/",
	path: "/dashboard/whatsapp-pro/segments/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProSequencesIndexRoute = Route$87.update({
	id: "/dashboard/whatsapp-pro/sequences/",
	path: "/dashboard/whatsapp-pro/sequences/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProTemplatesIndexRoute = Route$86.update({
	id: "/dashboard/whatsapp-pro/templates/",
	path: "/dashboard/whatsapp-pro/templates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProThrottleIndexRoute = Route$85.update({
	id: "/dashboard/whatsapp-pro/throttle/",
	path: "/dashboard/whatsapp-pro/throttle/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProValidarIndexRoute = Route$84.update({
	id: "/dashboard/whatsapp-pro/validar/",
	path: "/dashboard/whatsapp-pro/validar/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappOpsIndexRoute = Route$83.update({
	id: "/dashboard/whatsapp/ops/",
	path: "/dashboard/whatsapp/ops/",
	getParentRoute: () => CrmRouteRoute
});
var CrmMobileProductsQuickCreateIndexRoute = Route$82.update({
	id: "/mobile/products/quick-create/",
	path: "/mobile/products/quick-create/",
	getParentRoute: () => CrmRouteRoute
});
var CrmMobileProductsQuickCreateSplatRoute = Route$81.update({
	id: "/mobile/products/quick-create/$",
	path: "/mobile/products/quick-create/$",
	getParentRoute: () => CrmRouteRoute
});
var CrmObjectsTypeIdIndexRoute = Route$80.update({
	id: "/objects/$type/$id/",
	path: "/objects/$type/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmPWorkspaceSlugPageSlugIndexRoute = Route$79.update({
	id: "/p/$workspaceSlug/$pageSlug/",
	path: "/p/$workspaceSlug/$pageSlug/",
	getParentRoute: () => CrmRouteRoute
});
var CrmSettingsBillingIntegrationsSyncIndexRoute = Route$78.update({
	id: "/settings/billing-integrations/sync/",
	path: "/settings/billing-integrations/sync/",
	getParentRoute: () => CrmRouteRoute
});
var CheckoutFunnelSlugDownsellOfferIdIndexRoute = Route$77.update({
	id: "/checkout/$funnelSlug/downsell/$offerId/",
	path: "/checkout/$funnelSlug/downsell/$offerId/",
	getParentRoute: () => Route$714
});
var CheckoutFunnelSlugUpsellOfferIdIndexRoute = Route$76.update({
	id: "/checkout/$funnelSlug/upsell/$offerId/",
	path: "/checkout/$funnelSlug/upsell/$offerId/",
	getParentRoute: () => Route$714
});
var ClubSlugTopicTopicIdIndexRoute = Route$75.update({
	id: "/club/$slug/topic/$topicId/",
	path: "/club/$slug/topic/$topicId/",
	getParentRoute: () => Route$714
});
var ClubFastclubDemosCasosPraticosIndexRoute = Route$74.update({
	id: "/demos/casos-praticos/",
	path: "/demos/casos-praticos/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubDemosDemonstracoesIndexRoute = Route$73.update({
	id: "/demos/demonstracoes/",
	path: "/demos/demonstracoes/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubDemosRoadmapIndexRoute = Route$72.update({
	id: "/demos/roadmap/",
	path: "/demos/roadmap/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubForumTopicIdIndexRoute = Route$71.update({
	id: "/forum/$topicId/",
	path: "/forum/$topicId/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubMetodoPareAutomacaoIndexRoute = Route$70.update({
	id: "/metodo-pare/automacao/",
	path: "/metodo-pare/automacao/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubMetodoPareEficienciaIndexRoute = Route$69.update({
	id: "/metodo-pare/eficiencia/",
	path: "/metodo-pare/eficiencia/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubMetodoParePlaneamentoIndexRoute = Route$68.update({
	id: "/metodo-pare/planeamento/",
	path: "/metodo-pare/planeamento/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubMetodoPareResultadosIndexRoute = Route$67.update({
	id: "/metodo-pare/resultados/",
	path: "/metodo-pare/resultados/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubRedePrivadaComoFuncionaIndexRoute = Route$66.update({
	id: "/rede-privada/como-funciona/",
	path: "/rede-privada/como-funciona/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubRedePrivadaEstrategiasIndexRoute = Route$65.update({
	id: "/rede-privada/estrategias/",
	path: "/rede-privada/estrategias/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubRedePrivadaIndicadoresIndexRoute = Route$64.update({
	id: "/rede-privada/indicadores/",
	path: "/rede-privada/indicadores/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubRedePrivadaNegociosFechadosIndexRoute = Route$63.update({
	id: "/rede-privada/negocios-fechados/",
	path: "/rede-privada/negocios-fechados/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var ClubFastclubRedePrivadaOtimizarPerfilIndexRoute = Route$62.update({
	id: "/rede-privada/otimizar-perfil/",
	path: "/rede-privada/otimizar-perfil/",
	getParentRoute: () => ClubFastclubRouteRoute
});
var MarketplaceWorkspaceSlugCategoryCategoryIndexRoute = Route$61.update({
	id: "/marketplace/$workspaceSlug/category/$category/",
	path: "/marketplace/$workspaceSlug/category/$category/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugInviteTokenIndexRoute = Route$60.update({
	id: "/marketplace/$workspaceSlug/invite/$token/",
	path: "/marketplace/$workspaceSlug/invite/$token/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugListingIdIndexRoute = Route$59.update({
	id: "/marketplace/$workspaceSlug/listing/$id/",
	path: "/marketplace/$workspaceSlug/listing/$id/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugLiveIdIndexRoute = Route$58.update({
	id: "/marketplace/$workspaceSlug/live/$id/",
	path: "/marketplace/$workspaceSlug/live/$id/",
	getParentRoute: () => Route$714
});
var MarketplaceWorkspaceSlugSellerSellerIdIndexRoute = Route$57.update({
	id: "/marketplace/$workspaceSlug/seller/$sellerId/",
	path: "/marketplace/$workspaceSlug/seller/$sellerId/",
	getParentRoute: () => Route$714
});
var PartnerProtectedContentAccountIndexRoute = Route$56.update({
	id: "/account/",
	path: "/account/",
	getParentRoute: () => PartnerProtectedContentRouteRoute
});
var PartnerProtectedContentCartIndexRoute = Route$55.update({
	id: "/cart/",
	path: "/cart/",
	getParentRoute: () => PartnerProtectedContentRouteRoute
});
var PartnerProtectedContentCatalogIndexRoute = Route$54.update({
	id: "/catalog/",
	path: "/catalog/",
	getParentRoute: () => PartnerProtectedContentRouteRoute
});
var PartnerProtectedContentCheckoutIndexRoute = Route$53.update({
	id: "/checkout/",
	path: "/checkout/",
	getParentRoute: () => PartnerProtectedContentRouteRoute
});
var PartnerProtectedContentDashboardIndexRoute = Route$52.update({
	id: "/dashboard/",
	path: "/dashboard/",
	getParentRoute: () => PartnerProtectedContentRouteRoute
});
var PartnerProtectedContentOrdersIndexRoute = Route$51.update({
	id: "/orders/",
	path: "/orders/",
	getParentRoute: () => PartnerProtectedContentRouteRoute
});
var StoreWorkspaceSlugCatalogCatalogSlugIndexRoute = Route$50.update({
	id: "/catalog/$catalogSlug/",
	path: "/catalog/$catalogSlug/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugCategoriaCategorySlugIndexRoute = Route$49.update({
	id: "/categoria/$categorySlug/",
	path: "/categoria/$categorySlug/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugOrderOrderIdIndexRoute = Route$48.update({
	id: "/order/$orderId/",
	path: "/order/$orderId/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugProductProductIdIndexRoute = Route$47.update({
	id: "/product/$productId/",
	path: "/product/$productId/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugRecoverTokenIndexRoute = Route$46.update({
	id: "/recover/$token/",
	path: "/recover/$token/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var StoreWorkspaceSlugSellerSellerSlugIndexRoute = Route$45.update({
	id: "/seller/$sellerSlug/",
	path: "/seller/$sellerSlug/",
	getParentRoute: () => StoreWorkspaceSlugRouteRoute
});
var CrmDashboardAccountBriefAccountsIdIndexRoute = Route$44.update({
	id: "/dashboard/account-brief/accounts/$id/",
	path: "/dashboard/account-brief/accounts/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardAiEmployeesBotIdAnalyticsIndexRoute = Route$43.update({
	id: "/dashboard/ai-employees/$botId/analytics/",
	path: "/dashboard/ai-employees/$botId/analytics/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cEditIdIndexRoute = Route$42.update({
	id: "/dashboard/c2c/edit/$id/",
	path: "/dashboard/c2c/edit/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardC2cSellerSellerIdIndexRoute = Route$41.update({
	id: "/dashboard/c2c/seller/$sellerId/",
	path: "/dashboard/c2c/seller/$sellerId/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardContactsIdEditIndexRoute = Route$40.update({
	id: "/dashboard/contacts/$id/edit/",
	path: "/dashboard/contacts/$id/edit/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardDeliveryProjectsIdIndexRoute = Route$39.update({
	id: "/dashboard/delivery/projects/$id/",
	path: "/dashboard/delivery/projects/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardEbooksTemplatesAdminIndexRoute = Route$38.update({
	id: "/dashboard/ebooks/templates/admin/",
	path: "/dashboard/ebooks/templates/admin/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHelpdeskTicketsIdIndexRoute = Route$37.update({
	id: "/dashboard/helpdesk/tickets/$id/",
	path: "/dashboard/helpdesk/tickets/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrEmployeesIdIndexRoute = Route$36.update({
	id: "/dashboard/hr/employees/$id/",
	path: "/dashboard/hr/employees/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrRecruitmentAnalyticsIndexRoute = Route$35.update({
	id: "/dashboard/hr/recruitment/analytics/",
	path: "/dashboard/hr/recruitment/analytics/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrRecruitmentCandidatesIndexRoute = Route$34.update({
	id: "/dashboard/hr/recruitment/candidates/",
	path: "/dashboard/hr/recruitment/candidates/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrRecruitmentInterviewsIndexRoute = Route$33.update({
	id: "/dashboard/hr/recruitment/interviews/",
	path: "/dashboard/hr/recruitment/interviews/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrRecruitmentJobsIndexRoute = Route$32.update({
	id: "/dashboard/hr/recruitment/jobs/",
	path: "/dashboard/hr/recruitment/jobs/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardHrRecruitmentTalentSearchIndexRoute = Route$31.update({
	id: "/dashboard/hr/recruitment/talent-search/",
	path: "/dashboard/hr/recruitment/talent-search/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplaceLivesIdIndexRoute = Route$30.update({
	id: "/dashboard/marketplace/lives/$id/",
	path: "/dashboard/marketplace/lives/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMarketplaceLivesSetupIndexRoute = Route$29.update({
	id: "/dashboard/marketplace/lives/setup/",
	path: "/dashboard/marketplace/lives/setup/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardMeetingsMeetingIdTranscriptIndexRoute = Route$28.update({
	id: "/dashboard/meetings/$meetingId/transcript/",
	path: "/dashboard/meetings/$meetingId/transcript/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementProjectsIdIndexRoute = Route$27.update({
	id: "/dashboard/procurement/projects/$id/",
	path: "/dashboard/procurement/projects/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProcurementRfqsIdIndexRoute = Route$26.update({
	id: "/dashboard/procurement/rfqs/$id/",
	path: "/dashboard/procurement/rfqs/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardProposalsTemplatesIdIndexRoute = Route$25.update({
	id: "/dashboard/proposals/templates/$id/",
	path: "/dashboard/proposals/templates/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardRentalsEquipmentIdIndexRoute = Route$24.update({
	id: "/dashboard/rentals/equipment/$id/",
	path: "/dashboard/rentals/equipment/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardReportsDashboardsIdIndexRoute = Route$23.update({
	id: "/dashboard/reports/dashboards/$id/",
	path: "/dashboard/reports/dashboards/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityClientsIdIndexRoute = Route$22.update({
	id: "/dashboard/security/clients/$id/",
	path: "/dashboard/security/clients/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityContractsIdIndexRoute = Route$21.update({
	id: "/dashboard/security/contracts/$id/",
	path: "/dashboard/security/contracts/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityDocumentsIdIndexRoute = Route$20.update({
	id: "/dashboard/security/documents/$id/",
	path: "/dashboard/security/documents/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityEquipmentIdIndexRoute = Route$19.update({
	id: "/dashboard/security/equipment/$id/",
	path: "/dashboard/security/equipment/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityLeadsIdIndexRoute = Route$18.update({
	id: "/dashboard/security/leads/$id/",
	path: "/dashboard/security/leads/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityMaintenanceIdIndexRoute = Route$17.update({
	id: "/dashboard/security/maintenance/$id/",
	path: "/dashboard/security/maintenance/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityOccurrencesIdIndexRoute = Route$16.update({
	id: "/dashboard/security/occurrences/$id/",
	path: "/dashboard/security/occurrences/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityPartnerRequestsIdIndexRoute = Route$15.update({
	id: "/dashboard/security/partner-requests/$id/",
	path: "/dashboard/security/partner-requests/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityProposalsIdIndexRoute = Route$14.update({
	id: "/dashboard/security/proposals/$id/",
	path: "/dashboard/security/proposals/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecurityRenewalsIdIndexRoute = Route$13.update({
	id: "/dashboard/security/renewals/$id/",
	path: "/dashboard/security/renewals/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecuritySitesIdIndexRoute = Route$12.update({
	id: "/dashboard/security/sites/$id/",
	path: "/dashboard/security/sites/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSecuritySystemsIdIndexRoute = Route$11.update({
	id: "/dashboard/security/systems/$id/",
	path: "/dashboard/security/systems/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardSettingsBillingIntegrationsSyncIndexRoute = Route$10.update({
	id: "/dashboard/settings/billing-integrations/sync/",
	path: "/dashboard/settings/billing-integrations/sync/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStockCountsIdCountIndexRoute = Route$9.update({
	id: "/dashboard/stock-counts/$id/count/",
	path: "/dashboard/stock-counts/$id/count/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStoreCatalogsIdEditIndexRoute = Route$8.update({
	id: "/dashboard/store-catalogs/$id/edit/",
	path: "/dashboard/store-catalogs/$id/edit/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStudentJourneyCohortsIdIndexRoute = Route$7.update({
	id: "/dashboard/student-journey/cohorts/$id/",
	path: "/dashboard/student-journey/cohorts/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardStudentJourneyProfilesIdIndexRoute = Route$6.update({
	id: "/dashboard/student-journey/profiles/$id/",
	path: "/dashboard/student-journey/profiles/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmDashboardWhatsappProSequencesIdIndexRoute = Route$5.update({
	id: "/dashboard/whatsapp-pro/sequences/$id/",
	path: "/dashboard/whatsapp-pro/sequences/$id/",
	getParentRoute: () => CrmRouteRoute
});
var CrmVisionDuoAcceptTokenIndexRoute = Route$4.update({
	id: "/vision/duo/accept/$token/",
	path: "/vision/duo/accept/$token/",
	getParentRoute: () => CrmRouteRoute
});
var PartnerProtectedContentOrdersIdIndexRoute = Route$3.update({
	id: "/orders/$id/",
	path: "/orders/$id/",
	getParentRoute: () => PartnerProtectedContentRouteRoute
});
var CrmRouteRouteChildren = {
	CrmSplatRoute,
	CrmSuperAdminV2SplatRoute,
	CrmSlugIndexRoute,
	CrmAffiliatesIndexRoute,
	CrmAgenciasIndexRoute,
	CrmAuthIndexRoute,
	CrmBlogIndexRoute,
	CrmCategoriesIndexRoute,
	CrmChangelogIndexRoute,
	CrmClinicasIndexRoute,
	CrmCommandCenterIndexRoute,
	CrmCompareIndexRoute,
	CrmCondominiosIndexRoute,
	CrmCookiesIndexRoute,
	CrmDashboardIndexRoute,
	CrmDataDeletionIndexRoute,
	CrmEmpresasIndexRoute,
	CrmEventRsvpIndexRoute,
	CrmFastcrmWhatsappSalesIndexRoute,
	CrmForgotPasswordIndexRoute,
	CrmFormacaoIndexRoute,
	CrmGdprIndexRoute,
	CrmGlossaryIndexRoute,
	CrmGuidesIndexRoute,
	CrmImobiliariasIndexRoute,
	CrmKeywordsIndexRoute,
	CrmLoginIndexRoute,
	CrmMessagesIndexRoute,
	CrmObjectsIndexRoute,
	CrmOnboardingIndexRoute,
	CrmPricingIndexRoute,
	CrmPrivacyIndexRoute,
	CrmResetPasswordIndexRoute,
	CrmSettingsIndexRoute,
	CrmSignupIndexRoute,
	CrmSuperAdminV2IndexRoute,
	CrmSuperAdminIndexRoute,
	CrmTemplatesIndexRoute,
	CrmTermsIndexRoute,
	CrmToolsIndexRoute,
	CrmUnsubscribeIndexRoute,
	CrmDashboardB2bClientsRoute,
	CrmDashboardB2bFunnelRoute,
	CrmDashboardB2bPromotionsRoute,
	CrmDashboardFastclubSplatRoute,
	CrmAdminBillingPlansIndexRoute,
	CrmAdminGenerateLandingImagesIndexRoute,
	CrmAdminKernelIndexRoute,
	CrmAdminPlanManagementIndexRoute,
	CrmAdminProductAuditIndexRoute,
	CrmBlogSlugIndexRoute,
	CrmCategoriesSlugIndexRoute,
	CrmCommandCenterConversationIdIndexRoute,
	CrmCompareSlugIndexRoute,
	CrmDashboard360IndexRoute,
	CrmDashboardAccountBriefIndexRoute,
	CrmDashboardActionsIndexRoute,
	CrmDashboardAffiliatesIndexRoute,
	CrmDashboardAgentOpsIndexRoute,
	CrmDashboardAiAgentsIndexRoute,
	CrmDashboardAiAssistantsIndexRoute,
	CrmDashboardAiCommerceIndexRoute,
	CrmDashboardAiDocumentOcrIndexRoute,
	CrmDashboardAiEmployeesIndexRoute,
	CrmDashboardAiOperationsIndexRoute,
	CrmDashboardAiProfilesIndexRoute,
	CrmDashboardAiSalesCoachIndexRoute,
	CrmDashboardAiSettingsIndexRoute,
	CrmDashboardAiSuggestionsIndexRoute,
	CrmDashboardAiUsageIndexRoute,
	CrmDashboardAlertsIndexRoute,
	CrmDashboardAskIndexRoute,
	CrmDashboardAutomationsIndexRoute,
	CrmDashboardAvailabilityIndexRoute,
	CrmDashboardB2bClientsIndexRoute,
	CrmDashboardB2bConfigIndexRoute,
	CrmDashboardB2bFunnelIndexRoute,
	CrmDashboardB2bPortalIndexRoute,
	CrmDashboardB2bProductsIndexRoute,
	CrmDashboardB2bPromotionsIndexRoute,
	CrmDashboardB2bStockIndexRoute,
	CrmDashboardBackgroundJobsIndexRoute,
	CrmDashboardBioIndexRoute,
	CrmDashboardBlogIndexRoute,
	CrmDashboardBoardIndexRoute,
	CrmDashboardBuilderIndexRoute,
	CrmDashboardBundlesIndexRoute,
	CrmDashboardC2cIndexRoute,
	CrmDashboardCalendarsIndexRoute,
	CrmDashboardCeoCopilotIndexRoute,
	CrmDashboardCheckoutIndexRoute,
	CrmDashboardClientUsersIndexRoute,
	CrmDashboardCollectionsIndexRoute,
	CrmDashboardComecarTesteIndexRoute,
	CrmDashboardCommandCenterIndexRoute,
	CrmDashboardCommunityIndexRoute,
	CrmDashboardCompaniesIndexRoute,
	CrmDashboardCompetitorsIndexRoute,
	CrmDashboardCompositeProductsIndexRoute,
	CrmDashboardContactsIndexRoute,
	CrmDashboardContextOsIndexRoute,
	CrmDashboardControlTowerIndexRoute,
	CrmDashboardConversationalEngineIndexRoute,
	CrmDashboardConversionIndexRoute,
	CrmDashboardCostGuardIndexRoute,
	CrmDashboardCreditIndexRoute,
	CrmDashboardCreditsIndexRoute,
	CrmDashboardCrmIndexRoute,
	CrmDashboardCustomerSuccessIndexRoute,
	CrmDashboardDailyBriefIndexRoute,
	CrmDashboardEbooksIndexRoute,
	CrmDashboardEmailCampaignsIndexRoute,
	CrmDashboardEventsIndexRoute,
	CrmDashboardExecutiveCommandIndexRoute,
	CrmDashboardFastclubIndexRoute,
	CrmDashboardFastmatchIndexRoute,
	CrmDashboardFeedIndexRoute,
	CrmDashboardForecastIndexRoute,
	CrmDashboardFormStudioIndexRoute,
	CrmDashboardFunnelsIndexRoute,
	CrmDashboardGestoresIndexRoute,
	CrmDashboardGroupsIndexRoute,
	CrmDashboardGrowthIndexRoute,
	CrmDashboardHelpdeskIndexRoute,
	CrmDashboardHrIndexRoute,
	CrmDashboardImoAiIndexRoute,
	CrmDashboardImpactMapIndexRoute,
	CrmDashboardImportsIndexRoute,
	CrmDashboardInboxIndexRoute,
	CrmDashboardInstagramLooterIndexRoute,
	CrmDashboardIntelligenceIndexRoute,
	CrmDashboardInvoicesIndexRoute,
	CrmDashboardKernelIndexRoute,
	CrmDashboardKnowledgeBaseIndexRoute,
	CrmDashboardKnowledgeIndexRoute,
	CrmDashboardKpisIndexRoute,
	CrmDashboardLandingPagesIndexRoute,
	CrmDashboardLeadEnricherIndexRoute,
	CrmDashboardLeadsIndexRoute,
	CrmDashboardLedgerIndexRoute,
	CrmDashboardLifecycleIndexRoute,
	CrmDashboardMarketingIndexRoute,
	CrmDashboardMarketplaceIndexRoute,
	CrmDashboardMeetingsIndexRoute,
	CrmDashboardMemberIndexRoute,
	CrmDashboardMemoryIndexRoute,
	CrmDashboardMetaIndexRoute,
	CrmDashboardMetodoVisionIndexRoute,
	CrmDashboardObjectivesIndexRoute,
	CrmDashboardObjectsIndexRoute,
	CrmDashboardOnboardingIndexRoute,
	CrmDashboardOpportunitiesIndexRoute,
	CrmDashboardOptimizationIndexRoute,
	CrmDashboardOrderApprovalsIndexRoute,
	CrmDashboardOrderNotesIndexRoute,
	CrmDashboardPackagesIndexRoute,
	CrmDashboardPaymentsIndexRoute,
	CrmDashboardPerformanceIndexRoute,
	CrmDashboardPipelineIndexRoute,
	CrmDashboardPitchIndexRoute,
	CrmDashboardPlansIndexRoute,
	CrmDashboardPortfolioIndexRoute,
	CrmDashboardProcurementIndexRoute,
	CrmDashboardProductivityIndexRoute,
	CrmDashboardProductsIndexRoute,
	CrmDashboardProfileIndexRoute,
	CrmDashboardProposalsIndexRoute,
	CrmDashboardProspectingIndexRoute,
	CrmDashboardRenewalsIndexRoute,
	CrmDashboardRentalsIndexRoute,
	CrmDashboardReportsIndexRoute,
	CrmDashboardRetainersIndexRoute,
	CrmDashboardRevenueFlightControlIndexRoute,
	CrmDashboardRevenueRadarIndexRoute,
	CrmDashboardRevenueIndexRoute,
	CrmDashboardSalesForecastIndexRoute,
	CrmDashboardSchedulingIndexRoute,
	CrmDashboardSdrIndexRoute,
	CrmDashboardSecurityIndexRoute,
	CrmDashboardSeoIndexRoute,
	CrmDashboardSequencesIndexRoute,
	CrmDashboardServicesIndexRoute,
	CrmDashboardSettingsIndexRoute,
	CrmDashboardSmartWorkflowsIndexRoute,
	CrmDashboardSponsorsIndexRoute,
	CrmDashboardStockCountsIndexRoute,
	CrmDashboardStockValuationIndexRoute,
	CrmDashboardStoreAnalyticsIndexRoute,
	CrmDashboardStoreCatalogsIndexRoute,
	CrmDashboardStoreCategoriesIndexRoute,
	CrmDashboardStoreCouponsIndexRoute,
	CrmDashboardStoreOrdersIndexRoute,
	CrmDashboardStoreProductsIndexRoute,
	CrmDashboardStoreReturnsIndexRoute,
	CrmDashboardStoreReviewsIndexRoute,
	CrmDashboardStoreSettingsIndexRoute,
	CrmDashboardStoreTemplatesIndexRoute,
	CrmDashboardStrategyIndexRoute,
	CrmDashboardStudentJourneyIndexRoute,
	CrmDashboardTasksIndexRoute,
	CrmDashboardTelegramIndexRoute,
	CrmDashboardTicketsIndexRoute,
	CrmDashboardVisionIndexRoute,
	CrmDashboardVoicehubIndexRoute,
	CrmDashboardWhatsappProIndexRoute,
	CrmDashboardWhatsappIndexRoute,
	CrmDashboardWorkspaceOpsIndexRoute,
	CrmDashboardZapierIndexRoute,
	CrmGlossarySlugIndexRoute,
	CrmGuidesSlugIndexRoute,
	CrmInviteTokenIndexRoute,
	CrmKeywordsSlugIndexRoute,
	CrmObjectsTypeIndexRoute,
	CrmPlatformDataIndexRoute,
	CrmProductSlugIndexRoute,
	CrmProductsOcrCreateIndexRoute,
	CrmProductsQuickCreateIndexRoute,
	CrmProposalIdIndexRoute,
	CrmSettingsSectionIndexRoute,
	CrmSettingsBillingIntegrationsIndexRoute,
	CrmSettingsCreditsIndexRoute,
	CrmSettingsDataModelIndexRoute,
	CrmSettingsPaymentGatewaysIndexRoute,
	CrmSettingsReceiptPermissionsIndexRoute,
	CrmSettingsRgpdIndexRoute,
	CrmSettingsTagsIndexRoute,
	CrmSuperAdminV2ActivityIndexRoute,
	CrmSuperAdminV2AiIndexRoute,
	CrmSuperAdminV2AlertsIndexRoute,
	CrmSuperAdminV2BillingIndexRoute,
	CrmSuperAdminV2BugsIndexRoute,
	CrmSuperAdminV2FeaturesIndexRoute,
	CrmSuperAdminV2IncidentsIndexRoute,
	CrmSuperAdminV2LimitsIndexRoute,
	CrmSuperAdminV2ModerationIndexRoute,
	CrmSuperAdminV2PaymentsIndexRoute,
	CrmSuperAdminV2PermissionsIndexRoute,
	CrmSuperAdminV2PricingIndexRoute,
	CrmSuperAdminV2RolloutIndexRoute,
	CrmSuperAdminV2SettingsIndexRoute,
	CrmSuperAdminV2StripeIndexRoute,
	CrmSuperAdminV2SubscriptionsIndexRoute,
	CrmSuperAdminV2UsersIndexRoute,
	CrmSuperAdminV2WorkspaceMenusIndexRoute,
	CrmSuperAdminV2WorkspacesIndexRoute,
	CrmTemplatesSlugIndexRoute,
	CrmToolsSlugIndexRoute,
	CrmToolsKeywordIdeasIndexRoute,
	CrmDashboardProductsOcrCreateSplatRoute,
	CrmDashboardProductsQuickCreateSplatRoute,
	CrmMobileProductsQuickCreateSplatRoute,
	CrmDotlovableOauthConsentIndexRoute,
	CrmDashboardAccountBriefAccountsIndexRoute,
	CrmDashboardAccountBriefAlertsIndexRoute,
	CrmDashboardAccountBriefAnalysisIndexRoute,
	CrmDashboardAccountBriefBatchIndexRoute,
	CrmDashboardAccountBriefCompareIndexRoute,
	CrmDashboardAccountBriefHealthIndexRoute,
	CrmDashboardAccountBriefKpisIndexRoute,
	CrmDashboardAccountBriefNotificationsIndexRoute,
	CrmDashboardAccountBriefOnboardingIndexRoute,
	CrmDashboardAccountBriefScoreAdminIndexRoute,
	CrmDashboardAccountBriefSegmentsIndexRoute,
	CrmDashboardAccountBriefSettingsIndexRoute,
	CrmDashboardAccountBriefTrialDemoIndexRoute,
	CrmDashboardAccountBriefWatchlistIndexRoute,
	CrmDashboardAdminAccountBriefIndexRoute,
	CrmDashboardAdminActivationIndexRoute,
	CrmDashboardAdminMarketplaceIndexRoute,
	CrmDashboardAffiliatesAdminIndexRoute,
	CrmDashboardAiAgentsIdIndexRoute,
	CrmDashboardAiAgentsExecutionsIndexRoute,
	CrmDashboardAiEmployeesBotIdIndexRoute,
	CrmDashboardAiEmployeesNewIndexRoute,
	CrmDashboardB2bApprovalsIndexRoute,
	CrmDashboardB2bPlansIndexRoute,
	CrmDashboardB2bUsersIndexRoute,
	CrmDashboardBuilderIdIndexRoute,
	CrmDashboardC2cIdIndexRoute,
	CrmDashboardC2cAffiliateAdminIndexRoute,
	CrmDashboardC2cAffiliatesIndexRoute,
	CrmDashboardC2cAnalyticsIndexRoute,
	CrmDashboardC2cBoostIndexRoute,
	CrmDashboardC2cBuyerAreaIndexRoute,
	CrmDashboardC2cClientsIndexRoute,
	CrmDashboardC2cConfigIndexRoute,
	CrmDashboardC2cCreateIndexRoute,
	CrmDashboardC2cDisputesIndexRoute,
	CrmDashboardC2cFavoritesIndexRoute,
	CrmDashboardC2cLoyaltyIndexRoute,
	CrmDashboardC2cMarketplaceAnalyticsIndexRoute,
	CrmDashboardC2cMessagesIndexRoute,
	CrmDashboardC2cModerationIndexRoute,
	CrmDashboardC2cMyListingsIndexRoute,
	CrmDashboardC2cNotificationsIndexRoute,
	CrmDashboardC2cOrdersIndexRoute,
	CrmDashboardC2cPublicLinksIndexRoute,
	CrmDashboardC2cReferralsIndexRoute,
	CrmDashboardC2cSellerAreaIndexRoute,
	CrmDashboardC2cSellersIndexRoute,
	CrmDashboardC2cSponsorsIndexRoute,
	CrmDashboardC2cTiersIndexRoute,
	CrmDashboardC2cVerificationIndexRoute,
	CrmDashboardCheckoutFunnelIdIndexRoute,
	CrmDashboardCheckoutAbTestsIndexRoute,
	CrmDashboardCheckoutAbandonedIndexRoute,
	CrmDashboardCheckoutAnalyticsIndexRoute,
	CrmDashboardCheckoutBundlesIndexRoute,
	CrmDashboardCheckoutDiscountsIndexRoute,
	CrmDashboardCheckoutOffersIndexRoute,
	CrmDashboardCheckoutRecoveryMetricsIndexRoute,
	CrmDashboardCollectionsIdIndexRoute,
	CrmDashboardCollectionsImportIndexRoute,
	CrmDashboardCollectionsSequencesIndexRoute,
	CrmDashboardCommunicationAutomationsIndexRoute,
	CrmDashboardCommunicationCostGuardIndexRoute,
	CrmDashboardCommunicationExecutiveIndexRoute,
	CrmDashboardCommunicationTemplatesIndexRoute,
	CrmDashboardCompaniesIdIndexRoute,
	CrmDashboardCompositeProductsIdIndexRoute,
	CrmDashboardContactsIdIndexRoute,
	CrmDashboardContactsNewIndexRoute,
	CrmDashboardCustomerSuccessIdIndexRoute,
	CrmDashboardDeliveryProjectsIndexRoute,
	CrmDashboardEbooksTemplatesIndexRoute,
	CrmDashboardEmailCampaignsSuppressionsIndexRoute,
	CrmDashboardEventsEventIdIndexRoute,
	CrmDashboardFastclubCandidaturasIndexRoute,
	CrmDashboardFunnelsNurtureIndexRoute,
	CrmDashboardHelpdeskAutomationsIndexRoute,
	CrmDashboardHelpdeskCannedResponsesIndexRoute,
	CrmDashboardHelpdeskCsatIndexRoute,
	CrmDashboardHelpdeskKnowledgeBaseIndexRoute,
	CrmDashboardHelpdeskSlaPoliciesIndexRoute,
	CrmDashboardHelpdeskTicketsIndexRoute,
	CrmDashboardHrAbsencesIndexRoute,
	CrmDashboardHrCheckinsIndexRoute,
	CrmDashboardHrDepartmentsIndexRoute,
	CrmDashboardHrEmployeesIndexRoute,
	CrmDashboardHrFeedbackIndexRoute,
	CrmDashboardHrKioskIndexRoute,
	CrmDashboardHrOkrsIndexRoute,
	CrmDashboardHrOnboardingIndexRoute,
	CrmDashboardHrPositionsIndexRoute,
	CrmDashboardHrRecruitmentIndexRoute,
	CrmDashboardHrReviewsIndexRoute,
	CrmDashboardHrSchedulesIndexRoute,
	CrmDashboardHrSettingsIndexRoute,
	CrmDashboardHrTimeTrackingIndexRoute,
	CrmDashboardImportsSaftIndexRoute,
	CrmDashboardInboxOpsIndexRoute,
	CrmDashboardInboxSnippetsIndexRoute,
	CrmDashboardInstagramLooterTabIndexRoute,
	CrmDashboardIntegrationsIfthenpayIndexRoute,
	CrmDashboardIntegrationsMymiaCrmIndexRoute,
	CrmDashboardInvoicesIdIndexRoute,
	CrmDashboardLeadsIdIndexRoute,
	CrmDashboardLeadsAnunciosIndexRoute,
	CrmDashboardLeadsRespostaIndexRoute,
	CrmDashboardMarketplaceAnalyticsIndexRoute,
	CrmDashboardMarketplaceConfigIndexRoute,
	CrmDashboardMarketplaceListingsIndexRoute,
	CrmDashboardMarketplaceLivesIndexRoute,
	CrmDashboardMarketplaceModerationIndexRoute,
	CrmDashboardMarketplaceOrdersIndexRoute,
	CrmDashboardMarketplacePayoutsIndexRoute,
	CrmDashboardMarketplaceSellersIndexRoute,
	CrmDashboardMetaAnunciosIndexRoute,
	CrmDashboardMetaConnectionsIndexRoute,
	CrmDashboardMetaFieldMappingIndexRoute,
	CrmDashboardMetaHealthIndexRoute,
	CrmDashboardMetaInboxIndexRoute,
	CrmDashboardMetaLeadFormsIndexRoute,
	CrmDashboardMetaLeadsIndexRoute,
	CrmDashboardMetaPublicacoesIndexRoute,
	CrmDashboardOnboardingIdIndexRoute,
	CrmDashboardOpportunitiesIdIndexRoute,
	CrmDashboardOrderNotesIdIndexRoute,
	CrmDashboardOrderNotesCreateIndexRoute,
	CrmDashboardOrderNotesQuickIndexRoute,
	CrmDashboardOutreachActivityIndexRoute,
	CrmDashboardPerformanceChallengesIndexRoute,
	CrmDashboardPerformanceGoalsIndexRoute,
	CrmDashboardPerformanceLeaderboardIndexRoute,
	CrmDashboardPerformanceMetricsIndexRoute,
	CrmDashboardPerformanceRecognitionIndexRoute,
	CrmDashboardPerformanceSettingsIndexRoute,
	CrmDashboardPerformanceTvModeIndexRoute,
	CrmDashboardPipelineIdIndexRoute,
	CrmDashboardPitchCompareIndexRoute,
	CrmDashboardPitchExchangeRatesIndexRoute,
	CrmDashboardPitchSharesIndexRoute,
	CrmDashboardProcurementCatalogIndexRoute,
	CrmDashboardProcurementInvoicesIndexRoute,
	CrmDashboardProcurementNeedsIndexRoute,
	CrmDashboardProcurementOrdersIndexRoute,
	CrmDashboardProcurementPriceImportIndexRoute,
	CrmDashboardProcurementProjectsIndexRoute,
	CrmDashboardProcurementReceiptsIndexRoute,
	CrmDashboardProcurementRequestsIndexRoute,
	CrmDashboardProcurementRfqsDashboardIndexRoute,
	CrmDashboardProcurementRfqsIndexRoute,
	CrmDashboardProcurementSuppliersIndexRoute,
	CrmDashboardProductsIdIndexRoute,
	CrmDashboardProductsOcrCreateIndexRoute,
	CrmDashboardProductsOcrDraftsIndexRoute,
	CrmDashboardProductsQuickCreateIndexRoute,
	CrmDashboardProposalsIdIndexRoute,
	CrmDashboardProposalsNewIndexRoute,
	CrmDashboardProspectingGoogleLocalIndexRoute,
	CrmDashboardProspectingInstagramIndexRoute,
	CrmDashboardProspectingProfessionalsIndexRoute,
	CrmDashboardProspectingWebSearchIndexRoute,
	CrmDashboardRenewalsIdIndexRoute,
	CrmDashboardRentalsIdIndexRoute,
	CrmDashboardRentalsEquipmentIndexRoute,
	CrmDashboardRentalsFinanciersIndexRoute,
	CrmDashboardRentalsNewIndexRoute,
	CrmDashboardReportsConsumptionIndexRoute,
	CrmDashboardReportsDashboardsIndexRoute,
	CrmDashboardReportsFinancialIndexRoute,
	CrmDashboardReportsForecastsIndexRoute,
	CrmDashboardReportsGoalsIndexRoute,
	CrmDashboardReportsGroupIndexRoute,
	CrmDashboardReportsGrowthIndexRoute,
	CrmDashboardReportsKpisIndexRoute,
	CrmDashboardReportsRetentionIndexRoute,
	CrmDashboardReportsSalesIndexRoute,
	CrmDashboardRetainersIdIndexRoute,
	CrmDashboardRevenueFlightControlDealsIndexRoute,
	CrmDashboardRevenueFlightControlForecastIndexRoute,
	CrmDashboardRevenueFlightControlScenariosIndexRoute,
	CrmDashboardRevenueFlightControlSettingsIndexRoute,
	CrmDashboardSecurityClientsIndexRoute,
	CrmDashboardSecurityContractsIndexRoute,
	CrmDashboardSecurityDocumentsIndexRoute,
	CrmDashboardSecurityEquipmentIndexRoute,
	CrmDashboardSecurityLeadsIndexRoute,
	CrmDashboardSecurityMaintenanceIndexRoute,
	CrmDashboardSecurityManagementIndexRoute,
	CrmDashboardSecurityOccurrencesIndexRoute,
	CrmDashboardSecurityPartnerRequestsIndexRoute,
	CrmDashboardSecurityProposalsIndexRoute,
	CrmDashboardSecurityRenewalsIndexRoute,
	CrmDashboardSecuritySitesIndexRoute,
	CrmDashboardSecuritySystemsIndexRoute,
	CrmDashboardSeoGscIndexRoute,
	CrmDashboardSeoSearchConsoleIndexRoute,
	CrmDashboardSettingsSectionIndexRoute,
	CrmDashboardSettingsBillingIntegrationsIndexRoute,
	CrmDashboardSettingsPlanIndexRoute,
	CrmDashboardSettingsWorkspacePlanIndexRoute,
	CrmDashboardStockCountsIdIndexRoute,
	CrmDashboardStoreOrdersIdIndexRoute,
	CrmDashboardStudentJourneyActivationIndexRoute,
	CrmDashboardStudentJourneyAdmissionsIndexRoute,
	CrmDashboardStudentJourneyCohortsIndexRoute,
	CrmDashboardStudentJourneyCoursesIndexRoute,
	CrmDashboardStudentJourneyFinanceIndexRoute,
	CrmDashboardStudentJourneyImportIndexRoute,
	CrmDashboardStudentJourneyProfilesIndexRoute,
	CrmDashboardSuperAdminModuleOnboardingIndexRoute,
	CrmDashboardSuperAdminModulePresentationsIndexRoute,
	CrmDashboardSystemDependenciesIndexRoute,
	CrmDashboardSystemEventMatrixIndexRoute,
	CrmDashboardSystemEventTestsIndexRoute,
	CrmDashboardSystemEventsIndexRoute,
	CrmDashboardSystemHealthIndexRoute,
	CrmDashboardTeamProgressionIndexRoute,
	CrmDashboardTicketsIdIndexRoute,
	CrmDashboardTicketsDashboardIndexRoute,
	CrmDashboardTicketsSettingsIndexRoute,
	CrmDashboardWhatsappProAnalyticsIndexRoute,
	CrmDashboardWhatsappProBotRulesIndexRoute,
	CrmDashboardWhatsappProCampaignsIndexRoute,
	CrmDashboardWhatsappProCatalogIndexRoute,
	CrmDashboardWhatsappProConsentIndexRoute,
	CrmDashboardWhatsappProContactsImportIndexRoute,
	CrmDashboardWhatsappProGroupsIndexRoute,
	CrmDashboardWhatsappProInboxIndexRoute,
	CrmDashboardWhatsappProLookupIndexRoute,
	CrmDashboardWhatsappProQuickRepliesIndexRoute,
	CrmDashboardWhatsappProQuickTemplatesIndexRoute,
	CrmDashboardWhatsappProRecurringIndexRoute,
	CrmDashboardWhatsappProScheduledIndexRoute,
	CrmDashboardWhatsappProSegmentsIndexRoute,
	CrmDashboardWhatsappProSequencesIndexRoute,
	CrmDashboardWhatsappProTemplatesIndexRoute,
	CrmDashboardWhatsappProThrottleIndexRoute,
	CrmDashboardWhatsappProValidarIndexRoute,
	CrmDashboardWhatsappOpsIndexRoute,
	CrmMobileProductsQuickCreateIndexRoute,
	CrmObjectsTypeIdIndexRoute,
	CrmPWorkspaceSlugPageSlugIndexRoute,
	CrmSettingsBillingIntegrationsSyncIndexRoute,
	CrmDashboardAccountBriefAccountsIdIndexRoute,
	CrmDashboardAiEmployeesBotIdAnalyticsIndexRoute,
	CrmDashboardC2cEditIdIndexRoute,
	CrmDashboardC2cSellerSellerIdIndexRoute,
	CrmDashboardContactsIdEditIndexRoute,
	CrmDashboardDeliveryProjectsIdIndexRoute,
	CrmDashboardEbooksTemplatesAdminIndexRoute,
	CrmDashboardHelpdeskTicketsIdIndexRoute,
	CrmDashboardHrEmployeesIdIndexRoute,
	CrmDashboardHrRecruitmentAnalyticsIndexRoute,
	CrmDashboardHrRecruitmentCandidatesIndexRoute,
	CrmDashboardHrRecruitmentInterviewsIndexRoute,
	CrmDashboardHrRecruitmentJobsIndexRoute,
	CrmDashboardHrRecruitmentTalentSearchIndexRoute,
	CrmDashboardMarketplaceLivesIdIndexRoute,
	CrmDashboardMarketplaceLivesSetupIndexRoute,
	CrmDashboardMeetingsMeetingIdTranscriptIndexRoute,
	CrmDashboardProcurementProjectsIdIndexRoute,
	CrmDashboardProcurementRfqsIdIndexRoute,
	CrmDashboardProposalsTemplatesIdIndexRoute,
	CrmDashboardRentalsEquipmentIdIndexRoute,
	CrmDashboardReportsDashboardsIdIndexRoute,
	CrmDashboardSecurityClientsIdIndexRoute,
	CrmDashboardSecurityContractsIdIndexRoute,
	CrmDashboardSecurityDocumentsIdIndexRoute,
	CrmDashboardSecurityEquipmentIdIndexRoute,
	CrmDashboardSecurityLeadsIdIndexRoute,
	CrmDashboardSecurityMaintenanceIdIndexRoute,
	CrmDashboardSecurityOccurrencesIdIndexRoute,
	CrmDashboardSecurityPartnerRequestsIdIndexRoute,
	CrmDashboardSecurityProposalsIdIndexRoute,
	CrmDashboardSecurityRenewalsIdIndexRoute,
	CrmDashboardSecuritySitesIdIndexRoute,
	CrmDashboardSecuritySystemsIdIndexRoute,
	CrmDashboardSettingsBillingIntegrationsSyncIndexRoute,
	CrmDashboardStockCountsIdCountIndexRoute,
	CrmDashboardStoreCatalogsIdEditIndexRoute,
	CrmDashboardStudentJourneyCohortsIdIndexRoute,
	CrmDashboardStudentJourneyProfilesIdIndexRoute,
	CrmDashboardWhatsappProSequencesIdIndexRoute,
	CrmVisionDuoAcceptTokenIndexRoute,
	CrmDashboard360PessoaTypeIdIndexRoute: Route$2.update({
		id: "/dashboard/360/pessoa/$type/$id/",
		path: "/dashboard/360/pessoa/$type/$id/",
		getParentRoute: () => CrmRouteRoute
	}),
	CrmDashboardHrRecruitmentCandidatesIdIndexRoute: Route$1.update({
		id: "/dashboard/hr/recruitment/candidates/$id/",
		path: "/dashboard/hr/recruitment/candidates/$id/",
		getParentRoute: () => CrmRouteRoute
	}),
	CrmDashboardHrRecruitmentJobsIdIndexRoute: Route.update({
		id: "/dashboard/hr/recruitment/jobs/$id/",
		path: "/dashboard/hr/recruitment/jobs/$id/",
		getParentRoute: () => CrmRouteRoute
	})
};
var CrmRouteRouteWithChildren = CrmRouteRoute._addFileChildren(CrmRouteRouteChildren);
var MarketingRouteRouteChildren = {
	MarketingCasosIndexRoute,
	MarketingContactoIndexRoute,
	MarketingFuncionalidadesIndexRoute,
	MarketingPrecosIndexRoute,
	MarketingSobreIndexRoute,
	MarketingFuncionalidadesSlugIndexRoute
};
var MarketingRouteRouteWithChildren = MarketingRouteRoute._addFileChildren(MarketingRouteRouteChildren);
var ClientRouteRouteChildren = {
	ClientSplatRoute,
	ClientIndexRoute,
	ClientApprovalsIndexRoute,
	ClientAssistantIndexRoute,
	ClientCartIndexRoute,
	ClientCatalogIndexRoute,
	ClientCheckoutIndexRoute,
	ClientContractsIndexRoute,
	ClientDashboardIndexRoute,
	ClientDiagnosisIndexRoute,
	ClientFavoritesIndexRoute,
	ClientFinancialIndexRoute,
	ClientForgotPasswordIndexRoute,
	ClientInvoicesIndexRoute,
	ClientLoginIndexRoute,
	ClientOrdersIndexRoute,
	ClientResetPasswordIndexRoute,
	ClientSecurityIndexRoute,
	ClientSetPasswordIndexRoute,
	ClientSupportIndexRoute,
	ClientTeamIndexRoute,
	ClientWorkIndexRoute,
	ClientAdminCatalogPagesIndexRoute,
	ClientAdminSlidesIndexRoute,
	ClientCatalogGridIndexRoute,
	ClientDiagnosisSlugIndexRoute,
	ClientInsightsConsumptionIndexRoute,
	ClientInsightsRankingsIndexRoute,
	ClientInviteTokenIndexRoute,
	ClientOrdersIdIndexRoute,
	ClientProtocolIdIndexRoute,
	ClientSupportTicketIdIndexRoute
};
var ClientRouteRouteWithChildren = ClientRouteRoute._addFileChildren(ClientRouteRouteChildren);
var PartnerProtectedContentRouteRouteChildren = {
	PartnerProtectedContentAccountIndexRoute,
	PartnerProtectedContentCartIndexRoute,
	PartnerProtectedContentCatalogIndexRoute,
	PartnerProtectedContentCheckoutIndexRoute,
	PartnerProtectedContentDashboardIndexRoute,
	PartnerProtectedContentOrdersIndexRoute,
	PartnerProtectedContentOrdersIdIndexRoute
};
var PartnerProtectedRouteRouteChildren = { PartnerProtectedContentRouteRoute: PartnerProtectedContentRouteRoute._addFileChildren(PartnerProtectedContentRouteRouteChildren) };
var PartnerRouteRouteChildren = {
	PartnerProtectedRouteRoute: PartnerProtectedRouteRoute._addFileChildren(PartnerProtectedRouteRouteChildren),
	PartnerSplatRoute,
	PartnerIndexRoute,
	PartnerLoginIndexRoute
};
var PartnerRouteRouteWithChildren = PartnerRouteRoute._addFileChildren(PartnerRouteRouteChildren);
var StoreWorkspaceSlugRouteRouteChildren = {
	StoreWorkspaceSlugIndexRoute,
	StoreWorkspaceSlugCancelIndexRoute,
	StoreWorkspaceSlugCheckoutIndexRoute,
	StoreWorkspaceSlugCookiesIndexRoute,
	StoreWorkspaceSlugDownloadsIndexRoute,
	StoreWorkspaceSlugEmpresasIndexRoute,
	StoreWorkspaceSlugGiftCardsIndexRoute,
	StoreWorkspaceSlugLoyaltyIndexRoute,
	StoreWorkspaceSlugOrdersIndexRoute,
	StoreWorkspaceSlugPrivacyIndexRoute,
	StoreWorkspaceSlugReferralsIndexRoute,
	StoreWorkspaceSlugSuccessIndexRoute,
	StoreWorkspaceSlugTermsIndexRoute,
	StoreWorkspaceSlugWishlistIndexRoute,
	StoreWorkspaceSlugCatalogCatalogSlugIndexRoute,
	StoreWorkspaceSlugCategoriaCategorySlugIndexRoute,
	StoreWorkspaceSlugOrderOrderIdIndexRoute,
	StoreWorkspaceSlugProductProductIdIndexRoute,
	StoreWorkspaceSlugRecoverTokenIndexRoute,
	StoreWorkspaceSlugSellerSellerSlugIndexRoute
};
var StoreRouteRouteChildren = { StoreWorkspaceSlugRouteRoute: StoreWorkspaceSlugRouteRoute._addFileChildren(StoreWorkspaceSlugRouteRouteChildren) };
var StoreRouteRouteWithChildren = StoreRouteRoute._addFileChildren(StoreRouteRouteChildren);
var ClubFastclubRouteRouteChildren = {
	ClubFastclubIndexRoute,
	ClubFastclubAnunciosIndexRoute,
	ClubFastclubAtualizacoesIndexRoute,
	ClubFastclubDemosIndexRoute,
	ClubFastclubDesafio7DiasIndexRoute,
	ClubFastclubFastmatchIndexRoute,
	ClubFastclubForumIndexRoute,
	ClubFastclubHotSeatsIndexRoute,
	ClubFastclubIaAvancadaIndexRoute,
	ClubFastclubImplementacaoIndexRoute,
	ClubFastclubLaboratorioIndexRoute,
	ClubFastclubMetodoPareIndexRoute,
	ClubFastclubMissaoSemanaIndexRoute,
	ClubFastclubRedePrivadaIndexRoute,
	ClubFastclubResultadosIndexRoute,
	ClubFastclubRewardsIndexRoute,
	ClubFastclubStartHereIndexRoute,
	ClubFastclubDemosCasosPraticosIndexRoute,
	ClubFastclubDemosDemonstracoesIndexRoute,
	ClubFastclubDemosRoadmapIndexRoute,
	ClubFastclubForumTopicIdIndexRoute,
	ClubFastclubMetodoPareAutomacaoIndexRoute,
	ClubFastclubMetodoPareEficienciaIndexRoute,
	ClubFastclubMetodoParePlaneamentoIndexRoute,
	ClubFastclubMetodoPareResultadosIndexRoute,
	ClubFastclubRedePrivadaComoFuncionaIndexRoute,
	ClubFastclubRedePrivadaEstrategiasIndexRoute,
	ClubFastclubRedePrivadaIndicadoresIndexRoute,
	ClubFastclubRedePrivadaNegociosFechadosIndexRoute,
	ClubFastclubRedePrivadaOtimizarPerfilIndexRoute
};
var rootRouteChildren = {
	IndexRoute,
	CrmRouteRoute: CrmRouteRouteWithChildren,
	MarketingRouteRoute: MarketingRouteRouteWithChildren,
	ClientRouteRoute: ClientRouteRouteWithChildren,
	PartnerRouteRoute: PartnerRouteRouteWithChildren,
	StoreRouteRoute: StoreRouteRouteWithChildren,
	ClubFastclubRouteRoute: ClubFastclubRouteRoute._addFileChildren(ClubFastclubRouteRouteChildren),
	DashboardsSplatRoute,
	AQuemLigarIndexRoute,
	BuilderIndexRoute,
	CasesIndexRoute,
	ConsentimentoWhatsappIndexRoute,
	DashboardsIndexRoute,
	FastclubIndexRoute,
	FastcrmIndexRoute,
	InstallIndexRoute,
	MarketplaceIndexRoute,
	MetodoPareIndexRoute,
	ApiPublicAcademyLeadIntakeRoute,
	ApiPublicGamesIntakeRoute,
	ApiPublicVersionRoute,
	C2cWorkspaceSlugSplatRoute,
	BShortCodeIndexRoute,
	BookSlugIndexRoute,
	BuilderIdIndexRoute,
	C2cWorkspaceSlugIndexRoute,
	CareersWorkspaceSlugIndexRoute,
	CheckoutFunnelSlugIndexRoute,
	ClubSlugIndexRoute,
	EShortCodeIndexRoute,
	EbookSlugIndexRoute,
	FunnelSlugIndexRoute,
	MarketplaceWorkspaceSlugIndexRoute,
	MarketplaceLivesIndexRoute,
	PSlugIndexRoute,
	SupplierPortalTokenIndexRoute,
	TicketTokenIndexRoute,
	ApiPublicMobileLeadsRoute,
	ApiPublicMobileTasksRoute,
	ApiPublicMobileTodayRoute,
	ApiPublicMobileWorkspacesRoute,
	WorkspaceSlugBookSlugIndexRoute,
	BioWorkspaceSlugPageSlugIndexRoute,
	CareersWorkspaceSlugJobSlugIndexRoute,
	CareersWorkspaceSlugDashboardIndexRoute,
	CareersWorkspaceSlugLoginIndexRoute,
	CareersWorkspaceSlugRegisterWorkerIndexRoute,
	CareersWorkspaceSlugRegisterIndexRoute,
	CareersWorkspaceSlugWorkerDashboardIndexRoute,
	CheckoutFunnelSlugThankYouIndexRoute,
	CheckoutRecoverTokenIndexRoute,
	ClubSlugAuthIndexRoute,
	ClubFastclubApplyIndexRoute,
	LpWorkspaceSlugPageSlugIndexRoute,
	MarketplaceWorkspaceSlugIdIndexRoute,
	MarketplaceWorkspaceSlugCreateIndexRoute,
	MarketplaceWorkspaceSlugGoLiveIndexRoute,
	MarketplaceWorkspaceSlugLivesIndexRoute,
	MarketplaceWorkspaceSlugSearchIndexRoute,
	MarketplaceWorkspaceSlugSellIndexRoute,
	MarketplaceWorkspaceSlugSponsorIndexRoute,
	MarketplaceLivesIdIndexRoute,
	MarketplaceLivesStudioIndexRoute,
	PayInvoiceTokenIndexRoute,
	PortalOnboardingTokenIndexRoute,
	PortalProposalTokenIndexRoute,
	CheckoutFunnelSlugDownsellOfferIdIndexRoute,
	CheckoutFunnelSlugUpsellOfferIdIndexRoute,
	ClubSlugTopicTopicIdIndexRoute,
	MarketplaceWorkspaceSlugCategoryCategoryIndexRoute,
	MarketplaceWorkspaceSlugInviteTokenIndexRoute,
	MarketplaceWorkspaceSlugListingIdIndexRoute,
	MarketplaceWorkspaceSlugLiveIdIndexRoute,
	MarketplaceWorkspaceSlugSellerSellerIdIndexRoute
};
var routeTree = Route$714._addFileChildren(rootRouteChildren)._addFileTypes();
var getRouter = () => {
	const queryClient = new QueryClient({ defaultOptions: { queries: {
		staleTime: 3e4,
		refetchOnWindowFocus: false,
		retry: 1
	} } });
	const rewrite = shortStoreRewrite();
	return createRouter({
		routeTree,
		...rewrite ? { rewrite } : {},
		context: { queryClient },
		scrollRestoration: true,
		defaultPreloadStaleTime: 0
	});
};
//#endregion
export { getRouter };
