import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { c as useSearchParams } from "./router-compat-C2yEE0AY.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { t as LegalPageLayout } from "./LegalPageLayout-D7n_-lBJ.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/data-deletion-BPpxlh0N.js
var import_jsx_runtime = require_jsx_runtime();
/**
* Página pública de eliminação de dados exigida pela Meta (App Review).
* Instruções em português europeu e em inglês e, com `?code=`, o estado do pedido recebido pelo
* callback `meta-data-deletion` (só estado e datas, via RPC `meta_data_deletion_status`).
*/
var CONTACT_EMAIL = "online@metodopare.ai";
var CODE_RE = /^[0-9a-f]{32}$/;
var LAST_UPDATED = "3 de dezembro de 2026";
var STATUS_LABELS = {
	received: {
		pt: "Recebido — em processamento",
		en: "Received — in progress"
	},
	completed: {
		pt: "Concluído",
		en: "Completed"
	},
	failed: {
		pt: "Não foi possível concluir automaticamente — vamos tratar manualmente",
		en: "Could not be completed automatically — we will handle it manually"
	}
};
var formatDate = (value, locale) => value ? new Date(value).toLocaleString(locale, {
	dateStyle: "long",
	timeStyle: "short"
}) : "—";
function RequestStatusCard({ code }) {
	const valid = CODE_RE.test(code);
	const { data, isLoading, isError } = useQuery({
		queryKey: ["meta_data_deletion_status", code],
		enabled: valid,
		queryFn: async () => {
			const { data, error } = await supabase.rpc("meta_data_deletion_status", { p_code: code });
			if (error) throw error;
			return (data ?? [])[0] ?? null;
		}
	});
	let body;
	if (!valid) body = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Código de confirmação inválido. / ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		lang: "en",
		children: "Invalid confirmation code."
	})] });
	else if (isLoading) body = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["A verificar o pedido… / ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		lang: "en",
		children: "Checking the request…"
	})] });
	else if (isError) body = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
		"Não foi possível consultar o pedido. Tente mais tarde ou contacte",
		" ",
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
			href: `mailto:${CONTACT_EMAIL}`,
			children: CONTACT_EMAIL
		}),
		". /",
		" ",
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			lang: "en",
			children: "The request could not be checked. Please try again later or contact us."
		})
	] });
	else if (!data) body = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Não encontrámos nenhum pedido com este código. / ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		lang: "en",
		children: "No request was found with this code."
	})] });
	else {
		const label = STATUS_LABELS[data.status] ?? {
			pt: data.status,
			en: data.status
		};
		body = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
			className: "grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-6 gap-y-2 not-prose text-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "font-medium",
					children: "Código / Code"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
					className: "font-mono break-all",
					children: code
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "font-medium",
					children: "Estado / Status"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [
					label.pt,
					" / ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						lang: "en",
						children: label.en
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "font-medium",
					children: "Recebido / Received"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: formatDate(data.created_at, "pt-PT") }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "font-medium",
					children: "Concluído / Completed"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: formatDate(data.completed_at, "pt-PT") })
			]
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-lg border bg-muted/30 p-6",
		"aria-live": "polite",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
			className: "text-xl font-semibold mb-3",
			children: ["Estado do pedido / ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				lang: "en",
				children: "Request status"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-muted-foreground leading-relaxed",
			children: body
		})]
	});
}
function DataDeletionPage() {
	const [searchParams] = useSearchParams();
	const code = (searchParams.get("code") ?? "").trim().toLowerCase();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(LegalPageLayout, {
		title: "Eliminação de dados — FastCRM",
		description: "Como remover o FastCRM da sua conta do Facebook e pedir a eliminação dos seus dados. How to remove FastCRM from Facebook and request data deletion.",
		lastUpdated: LAST_UPDATED,
		children: [
			code && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RequestStatusCard, { code }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-xl font-semibold mb-3",
				children: "Português"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "prose prose-sm max-w-none dark:prose-invert text-muted-foreground leading-relaxed",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Como remover o FastCRM do Facebook" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							"Abra o Facebook e vá a ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Definições e privacidade → Definições" }),
							"."
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							"Abra ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Integrações empresariais" }),
							" (Business integrations; em algumas contas aparece como «Apps e websites»)."
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							"Encontre o ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "FastCRM" }),
							" e clique em ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Remover" }),
							"."
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Se quiser, marque também a opção para eliminar as publicações, vídeos ou eventos que o FastCRM publicou em seu nome (o FastCRM não publica conteúdo) e confirme." })
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Pode também, nas mesmas definições, pedir a eliminação dos seus dados. O Facebook envia-nos esse pedido automaticamente e recebe um código de confirmação para acompanhar o estado nesta página." }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "O que acontece quando remove a app ou pede a eliminação" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Apagamos de imediato os tokens de acesso das Páginas do Facebook (e do Instagram associado) que autorizou no FastCRM e desligamos essas ligações: deixamos de receber leads e mensagens dessas Páginas." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "O pedido fica registado com um código de confirmação, para poder consultar o estado aqui." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Os leads e as mensagens que já entraram no CRM pertencem à empresa que os recolheu através dos seus formulários e Páginas. O FastCRM trata esses dados apenas por conta dessa empresa (subcontratante, nos termos do RGPD), por isso não os apagamos automaticamente: o responsável pelo tratamento é essa empresa." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							"Se quiser a eliminação total dos seus dados pessoais (por exemplo, como lead de uma empresa que usa o FastCRM, ou como utilizador do FastCRM), escreva para",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: `mailto:${CONTACT_EMAIL}`,
								children: CONTACT_EMAIL
							}),
							" com o assunto «Eliminação de dados». Encaminhamos o pedido à empresa responsável quando for o caso e respondemos no prazo máximo de 30 dias."
						] })
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
						"Para mais informações, consulte a nossa ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: "/privacy",
							children: "Política de Privacidade"
						}),
						"."
					] })
				]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				lang: "en",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-xl font-semibold mb-3",
					children: "English"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "prose prose-sm max-w-none dark:prose-invert text-muted-foreground leading-relaxed",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "How to remove FastCRM from Facebook" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"Open Facebook and go to ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Settings & privacy → Settings" }),
								"."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"Open ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Business integrations" }),
								" (on some accounts it is listed as “Apps and websites”)."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"Find ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "FastCRM" }),
								" and click ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Remove" }),
								"."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Optionally tick the option to delete posts, videos or events FastCRM published on your behalf (FastCRM does not publish content) and confirm." })
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "In the same settings you can also request deletion of your data. Facebook sends us the request automatically and you receive a confirmation code to track its status on this page." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "What happens when you remove the app or request deletion" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "We immediately delete the access tokens of the Facebook Pages (and linked Instagram accounts) you authorised in FastCRM and disable those connections: we stop receiving leads and messages from them." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "The request is recorded with a confirmation code so you can check its status here." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Leads and messages already in the CRM belong to the business that collected them through its own forms and Pages. FastCRM processes that data only on behalf of that business (as a processor under the GDPR), so we do not delete it automatically: that business is the data controller." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"For full deletion of your personal data (for example as a lead of a business using FastCRM, or as a FastCRM user), email ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: `mailto:${CONTACT_EMAIL}`,
									children: CONTACT_EMAIL
								}),
								" with the subject “Data deletion”. Where applicable we forward the request to the responsible business, and we reply within 30 days at most."
							] })
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							"For more information, see our ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: "/privacy",
								children: "Privacy Policy"
							}),
							"."
						] })
					]
				})]
			})
		]
	});
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataDeletionPage, {});
}
//#endregion
export { RouteComponent as component };
