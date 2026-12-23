import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1, i as Outlet$1, o as useNavigate$1 } from "./router-compat-C2yEE0AY.mjs";
import { n as FunctionsHttpError } from "../_libs/supabase__functions-js.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as Check } from "../_libs/lucide-react12.mjs";
import { t as ChevronLeft } from "../_libs/lucide-react14.mjs";
import { t as ChevronRight } from "../_libs/lucide-react15.mjs";
import { a as CircleX, i as Maximize2, n as RotateCcw, o as CircleCheck, r as Presentation, t as Trophy } from "../_libs/lucide-react19.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react32.mjs";
import { t as Rocket } from "../_libs/lucide-react37.mjs";
import { n as SkipForward, t as Square } from "../_libs/lucide-react42.mjs";
import { t as Sparkles } from "../_libs/lucide-react43.mjs";
import { t as Target } from "../_libs/lucide-react44.mjs";
import { t as Users } from "../_libs/lucide-react47.mjs";
import { t as X } from "../_libs/lucide-react48.mjs";
import { n as DialogContent, s as Label, t as Dialog } from "./dialog-CCokVciO.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { t as Card } from "./card-Duu4acoD.mjs";
import { t as Badge } from "./badge-DNW3ANd3.mjs";
import { t as Input } from "./input-BtL2Ogkt.mjs";
import { n as useAuth, t as AuthProvider } from "./AuthContext-k7f1-yoO.mjs";
import { n as generateRequestId, t as emitKernelEvent } from "./kernelEmitter-By9blwFD.mjs";
import { n as useWorkspace, t as WorkspaceProvider } from "./WorkspaceContext-BihcQClV.mjs";
import { n as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { t as useMutation } from "../_libs/tanstack__react-query2.mjs";
import { t as toast } from "../_libs/sonner.mjs";
import { a as useWorkspaceInstance, n as WorkspaceInstanceProvider, t as SubscriptionProvider } from "./SubscriptionContext-BI8QQQ1O.mjs";
import { i as useBusinessContext, n as fetchWorkspaceLeads, t as Progress } from "./progress-CW0440BL.mjs";
import { t as instance } from "../_libs/i18next.mjs";
import { a as SheetTitle, i as SheetHeader, n as SheetContent, r as SheetDescription, t as Sheet } from "./sheet-Bg3Y5Bcs.mjs";
import { t as Textarea } from "./textarea-Bxp5LtUN.mjs";
import { t as GDPRBanner } from "./GDPRBanner-B44Ca1fh.mjs";
import { t as ActivityProfileProvider } from "./ActivityProfileContext-BI8I5Z3m.mjs";
import { n as formatInTimeZone, t as fromZonedTime } from "../_libs/date-fns-tz.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/route-BGWHUUf_.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ENRICHMENT_FIELDS = [
	"company_name",
	"linkedin_url",
	"city",
	"inferred_profession",
	"instagram_bio",
	"website",
	"industry"
];
function getEnrichmentStatus(lead) {
	const filledFields = ENRICHMENT_FIELDS.filter((f) => lead[f] != null && lead[f] !== "").length;
	if (!!lead.company_name && filledFields >= 3) return "enriched";
	if (filledFields >= 1) return "partial";
	return "pending";
}
function useEnrichLead(enricherSettings) {
	const { currentWorkspace } = useWorkspace();
	const { workspaceClient } = useWorkspaceInstance();
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (lead) => {
			if (!currentWorkspace) throw new Error("No workspace");
			const { data: creditResult, error: creditError } = await supabase.rpc("consume_funnel_credits", {
				p_workspace_id: currentWorkspace.id,
				p_user_id: (await supabase.auth.getUser()).data.user?.id,
				p_action_key: "lead_enrich_single",
				p_idempotency_key: `enrich-${lead.id}-${Date.now()}`,
				p_reference_type: "lead",
				p_reference_id: lead.id,
				p_metadata: {}
			});
			if (creditError) console.warn("[ENRICHER] Credit check failed, proceeding anyway:", creditError.message);
			else {
				const cr = creditResult?.[0];
				if (cr && !cr.success) throw new Error(cr.message || "Créditos insuficientes para enriquecer");
			}
			emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "LEAD.ENRICH_REQUESTED",
				entity_kind: "lead",
				entity_id: lead.id,
				source_module: "crm-lead-enricher",
				payload: {
					has_email: !!lead.email,
					has_phone: !!lead.phone,
					settings_sources: enricherSettings ? {
						google: enricherSettings.google_enabled,
						linkedin: enricherSettings.linkedin_enabled,
						webscraping: enricherSettings.webscraping_enabled
					} : void 0
				}
			});
			const { data, error } = await supabase.functions.invoke("contact-enrich", { body: {
				name: lead.name,
				email: lead.email,
				phone: lead.phone,
				workspaceId: currentWorkspace.id,
				settings: enricherSettings ? {
					google_enabled: enricherSettings.google_enabled,
					linkedin_enabled: enricherSettings.linkedin_enabled,
					webscraping_enabled: enricherSettings.webscraping_enabled,
					google_places_enabled: enricherSettings.google_places_enabled,
					nif_lookup_enabled: enricherSettings.nif_lookup_enabled,
					instagram_enrich_enabled: enricherSettings.instagram_enrich_enabled,
					icp_score_enabled: enricherSettings.icp_score_enabled
				} : void 0
			} });
			if (error) throw new Error(error.message || "Erro ao enriquecer");
			if (!data?.success) throw new Error(data?.error || "Erro ao enriquecer");
			const enrichment = data.data;
			if (!enrichment) return lead;
			const updates = {};
			if (enrichment.company?.value) updates["company_name"] = enrichment.company.value;
			if (enrichment.companyWebsite) updates["website"] = enrichment.companyWebsite;
			if (enrichment.jobTitle?.value) updates["inferred_profession"] = enrichment.jobTitle.value;
			if (enrichment.country?.value && !enrichment.city?.value) updates["city"] = enrichment.country.value;
			if (enrichment.company?.confidence === "high") updates["confidence_score"] = 90;
			else if (enrichment.company?.confidence === "medium") updates["confidence_score"] = 70;
			else if (enrichment.company?.confidence === "low") updates["confidence_score"] = 40;
			if (enrichment.industry?.value) updates["industry"] = enrichment.industry.value;
			if (enrichment.numberOfEmployees?.value) updates["number_of_employees"] = enrichment.numberOfEmployees.value;
			if (enrichment.annualRevenue?.value) updates["annual_revenue"] = enrichment.annualRevenue.value;
			if (enrichment.about?.value) updates["about"] = enrichment.about.value;
			if (enrichment.linkedinUrl?.value) updates["linkedin_url"] = enrichment.linkedinUrl.value;
			if (enrichment.facebookUrl?.value) updates["facebook_url"] = enrichment.facebookUrl.value;
			if (enrichment.instagramUrl?.value) updates["instagram_url"] = enrichment.instagramUrl.value;
			if (enrichment.twitterUrl?.value) updates["twitter_url"] = enrichment.twitterUrl.value;
			if (enrichment.contactEmail?.value && !lead.email) updates["email"] = enrichment.contactEmail.value;
			if (enrichment.contactPhone?.value && !lead.phone) updates["phone"] = enrichment.contactPhone.value;
			if (enrichment.address?.value) updates["address"] = enrichment.address.value;
			if (enrichment.city?.value) updates["city"] = enrichment.city.value;
			if (enrichment.postalCode?.value) updates["postal_code"] = enrichment.postalCode.value;
			if (enrichment.region?.value) updates["region"] = enrichment.region.value;
			if (enrichment.taxId?.value) updates["tax_id"] = enrichment.taxId.value;
			if (enrichment.caeCodes?.value) updates["cae_codes"] = enrichment.caeCodes.value;
			if (enrichment.caeDescription?.value) updates["cae_description"] = enrichment.caeDescription.value;
			if (enrichment.legalNature?.value) updates["legal_nature"] = enrichment.legalNature.value;
			if (enrichment.capitalSocial?.value) updates["capital_social"] = enrichment.capitalSocial.value;
			if (enrichment.foundingDate?.value) updates["founding_date"] = enrichment.foundingDate.value;
			if (enrichment.instagramFollowers?.value != null) updates["instagram_followers_count"] = enrichment.instagramFollowers.value;
			if (enrichment.instagramBio?.value) updates["instagram_bio"] = enrichment.instagramBio.value;
			if (enrichment.icpFitScore?.value != null) updates["icp_fit_score"] = enrichment.icpFitScore.value;
			let emailValidated = false;
			if (enricherSettings?.email_validation_enabled && lead.email) try {
				const { data: validationResult } = await supabase.functions.invoke("validate-email", { body: { email: lead.email } });
				if (validationResult?.success && validationResult.data) {
					updates["email_verified"] = validationResult.data.status === "valid";
					emailValidated = true;
				}
			} catch (e) {
				console.warn("[ENRICHER] EMAIL_VALIDATION_FAILED", {
					leadId: lead.id,
					error: e.message
				});
			}
			if (Object.keys(updates).length > 0) {
				const { error: updateError } = await workspaceClient.from("leads").update(updates).eq("id", lead.id);
				if (updateError) throw updateError;
			}
			let companyId = null;
			if (updates["company_name"]) {
				const { data: existingCompany } = await workspaceClient.from("companies").select("id, website, city").eq("name", updates["company_name"]).maybeSingle();
				if (existingCompany) {
					companyId = existingCompany.id;
					const companyUpdates = {};
					if (!existingCompany.website && updates["website"]) companyUpdates["website"] = updates["website"];
					if (!existingCompany.city && updates["city"]) companyUpdates["city"] = updates["city"];
					if (Object.keys(companyUpdates).length > 0) await workspaceClient.from("companies").update(companyUpdates).eq("id", existingCompany.id);
				} else {
					const userId = (await supabase.auth.getUser()).data.user?.id || "";
					const { data: newCompany } = await workspaceClient.from("companies").insert({
						name: updates["company_name"],
						website: updates["website"] || null,
						city: updates["city"] || null,
						source: "lead-enricher",
						created_by: userId,
						workspace_id: currentWorkspace.id
					}).select("id").single();
					if (newCompany) companyId = newCompany.id;
				}
			}
			if (lead.email || lead.phone) {
				let contactQuery = workspaceClient.from("contacts").select("id, company, company_id, job_title, city");
				if (lead.email) contactQuery = contactQuery.eq("email", lead.email);
				else if (lead.phone) contactQuery = contactQuery.eq("phone", lead.phone);
				const { data: matchingContacts } = await contactQuery;
				if (matchingContacts && matchingContacts.length > 0) for (const contact of matchingContacts) {
					const contactUpdates = {};
					if (!contact.company && updates["company_name"]) contactUpdates["company"] = updates["company_name"];
					if (!contact.company_id && companyId) contactUpdates["company_id"] = companyId;
					if (!contact.job_title && updates["inferred_profession"]) contactUpdates["job_title"] = updates["inferred_profession"];
					if (!contact.city && updates["city"]) contactUpdates["city"] = updates["city"];
					if (Object.keys(contactUpdates).length > 0) await workspaceClient.from("contacts").update(contactUpdates).eq("id", contact.id);
				}
			}
			emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "LEAD.ENRICH_COMPLETED",
				entity_kind: "lead",
				entity_id: lead.id,
				source_module: "crm-lead-enricher",
				payload: {
					fields_updated: Object.keys(updates),
					confidence_score: updates["confidence_score"],
					email_validated: emailValidated,
					company_synced: !!companyId,
					contacts_updated: !!(lead.email || lead.phone)
				}
			});
			console.log(`[ENRICHER] Lead enriched: ${lead.id}, fields: ${Object.keys(updates).join(", ")}, company_synced: ${!!companyId}`);
			return {
				...lead,
				...updates
			};
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["leads", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["contacts"] });
			queryClient.invalidateQueries({ queryKey: ["companies"] });
		},
		onError: (error, lead) => {
			console.warn("[ENRICHER] ENRICH_FAILED", {
				leadId: lead.id,
				error: error.message
			});
			toast.error(error.message || "Não foi possível enriquecer o lead");
		}
	});
}
var DEFAULT_SETTINGS = {
	google_enabled: true,
	linkedin_enabled: true,
	webscraping_enabled: true,
	auto_enrich_enabled: false,
	email_validation_enabled: false,
	google_places_enabled: false,
	nif_lookup_enabled: false,
	instagram_enrich_enabled: false,
	icp_score_enabled: false,
	default_prospecting_tone: "casual",
	service_offer: "",
	service_pain_points: ""
};
function useLeadEnricherSettings() {
	const { currentWorkspace } = useWorkspace();
	const { workspaceClient } = useWorkspaceInstance();
	const queryClient = useQueryClient();
	const query = useQuery({
		queryKey: ["lead-enricher-settings", currentWorkspace?.id],
		queryFn: async () => {
			if (!currentWorkspace) return DEFAULT_SETTINGS;
			const { data, error } = await workspaceClient.from("lead_enricher_settings").select("*").eq("workspace_id", currentWorkspace.id).maybeSingle();
			if (error) throw error;
			if (!data) return DEFAULT_SETTINGS;
			return {
				id: data.id,
				workspace_id: data.workspace_id,
				google_enabled: data.google_enabled,
				linkedin_enabled: data.linkedin_enabled,
				webscraping_enabled: data.webscraping_enabled,
				auto_enrich_enabled: data.auto_enrich_enabled,
				email_validation_enabled: data.email_validation_enabled,
				google_places_enabled: data.google_places_enabled ?? false,
				nif_lookup_enabled: data.nif_lookup_enabled ?? false,
				instagram_enrich_enabled: data.instagram_enrich_enabled ?? false,
				icp_score_enabled: data.icp_score_enabled ?? false,
				default_prospecting_tone: data.default_prospecting_tone ?? "casual",
				service_offer: data.service_offer ?? "",
				service_pain_points: data.service_pain_points ?? ""
			};
		},
		enabled: !!currentWorkspace
	});
	const updateSettings = useMutation({
		mutationFn: async (updates) => {
			if (!currentWorkspace) throw new Error("No workspace");
			const { data: existing } = await workspaceClient.from("lead_enricher_settings").select("id").eq("workspace_id", currentWorkspace.id).maybeSingle();
			if (existing) {
				const { error } = await workspaceClient.from("lead_enricher_settings").update(updates).eq("workspace_id", currentWorkspace.id);
				if (error) throw error;
			} else {
				const { error } = await workspaceClient.from("lead_enricher_settings").insert({
					workspace_id: currentWorkspace.id,
					...updates
				});
				if (error) throw error;
			}
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["lead-enricher-settings", currentWorkspace?.id] });
			console.log("[ENRICHER] Settings updated");
			toast.success("Configurações guardadas");
		},
		onError: (error) => {
			console.warn("[ENRICHER] SETTINGS_UPDATE_FAILED", error.message);
			toast.error(`Erro ao guardar: ${error.message}`);
		}
	});
	return {
		settings: query.data ?? DEFAULT_SETTINGS,
		isLoading: query.isLoading,
		updateSettings
	};
}
var EnrichmentProcessorContext = (0, import_react.createContext)({
	batchProgress: null,
	isBatchRunning: false,
	startBatchEnrichment: async () => {},
	stopRequested: false,
	requestStop: () => {}
});
var useEnrichmentProcessor = () => (0, import_react.useContext)(EnrichmentProcessorContext);
function EnrichmentProcessorProvider({ children }) {
	const queryClient = useQueryClient();
	const { currentWorkspace } = useWorkspace();
	const { workspaceClient } = useWorkspaceInstance();
	const { settings } = useLeadEnricherSettings();
	const enrichLead = useEnrichLead(settings);
	const [batchProgress, setBatchProgress] = (0, import_react.useState)(null);
	const stopRef = (0, import_react.useRef)(false);
	const [stopRequested, setStopRequested] = (0, import_react.useState)(false);
	const runningRef = (0, import_react.useRef)(false);
	const isBatchRunning = batchProgress !== null && batchProgress.done < batchProgress.total;
	const requestStop = (0, import_react.useCallback)(() => {
		stopRef.current = true;
		setStopRequested(true);
	}, []);
	const startBatchEnrichment = (0, import_react.useCallback)(async (customLeads) => {
		if (runningRef.current) return;
		let targetLeads = customLeads ?? [];
		if (!customLeads) {
			const wsId = currentWorkspace?.id;
			if (!wsId) return;
			targetLeads = (await queryClient.fetchQuery({
				queryKey: [
					"leads",
					wsId,
					void 0
				],
				queryFn: () => fetchWorkspaceLeads(workspaceClient, wsId)
			})).filter((l) => getEnrichmentStatus(l) === "pending");
		}
		if (targetLeads.length === 0) return;
		runningRef.current = true;
		stopRef.current = false;
		setStopRequested(false);
		const total = targetLeads.length;
		let successCount = 0;
		setBatchProgress({
			done: 0,
			total,
			current: targetLeads[0].name
		});
		for (let i = 0; i < total; i++) {
			if (stopRef.current) {
				setBatchProgress((prev) => prev ? {
					...prev,
					current: "Parado pelo utilizador"
				} : null);
				break;
			}
			const lead = targetLeads[i];
			setBatchProgress({
				done: i,
				total,
				current: lead.name
			});
			try {
				await enrichLead.mutateAsync(lead);
				successCount++;
			} catch (e) {
				console.warn(`[ENRICHER-BG] Failed: ${lead.name}`, e.message);
			}
		}
		setBatchProgress({
			done: stopRef.current ? successCount : total,
			total,
			current: ""
		});
		setTimeout(() => {
			setBatchProgress(null);
			runningRef.current = false;
			stopRef.current = false;
			setStopRequested(false);
		}, 2e3);
	}, [
		queryClient,
		currentWorkspace?.id,
		workspaceClient,
		enrichLead
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EnrichmentProcessorContext.Provider, {
		value: {
			batchProgress,
			isBatchRunning,
			startBatchEnrichment,
			stopRequested,
			requestStop
		},
		children
	});
}
function EnrichmentFloatingIndicator() {
	const { batchProgress, isBatchRunning, requestStop } = useEnrichmentProcessor();
	const isOnEnricherPage = useLocation$1().pathname === "/dashboard/lead-enricher";
	if (!batchProgress || !isBatchRunning || isOnEnricherPage) return null;
	const pct = Math.round(batchProgress.done / batchProgress.total * 100);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed bottom-4 right-4 z-50 w-80 rounded-lg border bg-card shadow-lg p-4 animate-in slide-in-from-bottom-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between mb-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-sm font-medium",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4 text-primary animate-pulse" }), "Enriquecimento em curso"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: requestStop,
					className: "text-muted-foreground hover:text-foreground transition-colors",
					title: "Parar processamento",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "h-3.5 w-3.5" })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground mb-2 truncate",
				children: batchProgress.current || "A processar..."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
				value: pct,
				className: "h-1.5"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-muted-foreground mt-1 text-right",
				children: [
					batchProgress.done,
					"/",
					batchProgress.total
				]
			})
		]
	});
}
var SEND_CONTROL_CODE = "SEND_CONTROL";
var STATES = [
	"allowed",
	"not_applicable",
	"paused",
	"daily_limit",
	"wait",
	"recent_contact",
	"opted_out",
	"invalid_target"
];
var KINDS = [
	"new",
	"continuation",
	"followup",
	"reply",
	"group"
];
/** Recusas do número inteiro: o envio seguinte teria a mesma resposta, por isso quem envia em série para. */
var NUMBER_WIDE_STATES = [
	"paused",
	"daily_limit",
	"wait",
	"unavailable"
];
function lisbon(iso, withDate) {
	if (!iso) return null;
	const at = new Date(iso);
	if (Number.isNaN(at.getTime())) return null;
	const parts = new Intl.DateTimeFormat("pt-PT", {
		timeZone: "Europe/Lisbon",
		day: "2-digit",
		month: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		hour12: false
	}).formatToParts(at);
	const get = (t) => parts.find((p) => p.type === t)?.value ?? "";
	const time = `${get("hour")}h${get("minute")}`;
	return withDate ? `${get("day")}/${get("month")}, ${time}` : time;
}
/** Mensagem para a pessoa que tentou enviar. Nunca inclui o número nem o texto da mensagem. */
function sendRefusalMessage(d) {
	const count = typeof d.used === "number" && typeof d.limit === "number" ? ` (${d.used} de ${d.limit})` : "";
	switch (d.state) {
		case "paused": {
			const until = lisbon(d.retryAt, true);
			return `Os envios de WhatsApp deste número estão em pausa${until ? ` até ${until}` : " até serem retomados"}. A mensagem não foi enviada.`;
		}
		case "daily_limit": return `O limite de ${d.kind === "new" ? "conversas novas" : "seguimentos"} de hoje foi atingido${count}. A mensagem não foi enviada; pode agendá-la para amanhã.`;
		case "wait": {
			const at = lisbon(d.retryAt, false);
			return `Ainda não passou o intervalo mínimo entre conversas novas${at ? `: pode enviar a partir das ${at}` : ""}. A mensagem não foi enviada.`;
		}
		case "recent_contact": {
			const at = lisbon(d.retryAt, true);
			return `Esta pessoa já recebeu uma mensagem há pouco tempo e ainda não respondeu${at ? `. Próximo contacto a partir de ${at}` : ""}. A mensagem não foi enviada.`;
		}
		case "opted_out": return "Este contacto pediu para não receber mensagens WhatsApp.";
		case "invalid_target": return "Número inválido para WhatsApp.";
		case "unavailable": return "Não foi possível confirmar os limites de envio deste número. A mensagem não foi enviada; tente de novo dentro de momentos.";
		default: return "A mensagem não foi enviada.";
	}
}
/** Lê uma recusa a partir da resposta de uma função de envio (ou `null` se não for uma recusa do controlo). */
function readSendRefusal(data) {
	if (!data || typeof data !== "object") return null;
	const r = data;
	if (r["code"] !== "SEND_CONTROL") return null;
	const c = r["control"] && typeof r["control"] === "object" ? r["control"] : {};
	const state = [...STATES, "unavailable"].find((s) => s === c["state"]) ?? "unavailable";
	return {
		error: typeof r["error"] === "string" && r["error"] ? r["error"] : sendRefusalMessage({ state }),
		code: SEND_CONTROL_CODE,
		control: {
			state,
			kind: KINDS.find((k) => k === c["kind"]) ?? null,
			retryAt: typeof c["retryAt"] === "string" ? c["retryAt"] : null
		},
		fallback: false
	};
}
/**
* O servidor recusou o envio antes de falar com a Z-API (pausa, limite, intervalo, contacto recente
* ou oposição): a mensagem não saiu, por isso um envio automático pode voltar à fila sem risco de duplicar.
*/
var SendControlRefusedError = class extends Error {
	refusal;
	constructor(refusal) {
		super(refusal.error);
		this.name = "SendControlRefusedError";
		this.refusal = refusal;
	}
	get state() {
		return this.refusal.control.state;
	}
	get retryAt() {
		return this.refusal.control.retryAt;
	}
	/** A recusa é do número inteiro (pausa, limite, intervalo): os envios seguintes teriam a mesma resposta. */
	get numberWide() {
		return NUMBER_WIDE_STATES.includes(this.refusal.control.state);
	}
};
/** Lança `SendControlRefusedError` quando a resposta de uma função de envio é uma recusa do controlo. */
function throwIfSendRefused(data) {
	const refusal = readSendRefusal(data);
	if (refusal) throw new SendControlRefusedError(refusal);
}
var DEFAULT_RETRY_MS = 9e5;
/** Quando voltar a tentar um envio automático recusado: a hora do servidor ou, sem ela, 15 minutos. */
function refusalRetryAt(retryAt, now = /* @__PURE__ */ new Date()) {
	const at = retryAt ? new Date(retryAt).getTime() : NaN;
	return new Date(Number.isNaN(at) || at <= now.getTime() ? now.getTime() + DEFAULT_RETRY_MS : at).toISOString();
}
/** Normaliza para E.164 sem "+" (formato exigido pelos deep links do WhatsApp). */
function normalizeWhatsAppNumber(raw, defaultDial = "351") {
	if (!raw) return null;
	let digits = String(raw).replace(/[^\d+]/g, "");
	if (digits.startsWith("00")) digits = `+${digits.slice(2)}`;
	if (digits.startsWith("+")) digits = digits.slice(1).replace(/\D/g, "");
	else {
		digits = digits.replace(/\D/g, "");
		if (digits.length <= 9) digits = `${defaultDial}${digits}`;
	}
	if (digits.length < 8 || digits.length > 15) return null;
	return digits;
}
/**
* Envio de mensagens WhatsApp a partir das fichas (Contacto, Lead, Empresa).
*
* Canais suportados:
*  - "pro"   → motor FastCRM WhatsApp Pro (edge function `whatsapp-pro-send`)
*  - "link"  → deep link wa.me (envio assistido, sem confirmação de entrega)
*
* Todos os envios ficam registados na timeline (`entity_activities`) da entidade.
*/
var WHATSAPP_MESSAGE_MAX_LENGTH = 4e3;
var channelLabel = {
	pro: "FastCRM WhatsApp",
	link: "WhatsApp (envio assistido)"
};
/**
* Envia (ou regista) a mensagem e escreve na atividade da ficha. Função única usada pelo envio feito
* à mão e pelo envio agendado, para as duas vias passarem pelas mesmas regras e pelo mesmo registo.
*/
async function sendWhatsAppMessageNow(input, ctx) {
	const normalized = normalizeWhatsAppNumber(input.phone);
	if (!normalized) throw new Error("Número de telefone inválido");
	const text = input.message.trim();
	if (!text) throw new Error("Escreva uma mensagem");
	if (text.length > 4e3) throw new Error(`A mensagem excede ${WHATSAPP_MESSAGE_MAX_LENGTH} caracteres`);
	let providerMessageId = null;
	if (input.channel === "pro") {
		const { data, error } = await supabase.functions.invoke("whatsapp-pro-send", { body: {
			workspaceId: ctx.workspaceId,
			phone: `+${normalized}`,
			messageType: "text",
			text,
			contactId: input.entityType === "contact" ? input.entityId : null,
			conversationId: input.conversationId ?? null,
			...input.replyToMessageId ? { replyToMessageId: input.replyToMessageId } : {},
			metadata: {
				source: ctx.source ?? "entity_detail",
				entity_type: input.entityType,
				entity_id: input.entityId
			}
		} });
		if (error) throw new Error(await readEdgeError(error, "Falha ao enviar pelo canal FastCRM"));
		throwIfSendRefused(data);
		if (data?.error) throw new Error(data.error);
		providerMessageId = data?.providerMessageId ?? null;
	}
	const { error: actError } = await supabase.from("entity_activities").insert({
		workspace_id: ctx.workspaceId,
		entity_type: input.entityType,
		entity_id: input.entityId,
		activity_type: "message_sent",
		title: input.channel === "link" ? "Mensagem WhatsApp (envio assistido)" : `Mensagem WhatsApp enviada — ${channelLabel[input.channel]}`,
		description: [
			`Para +${normalized}`,
			input.templateName ? `template ${input.templateName}` : null,
			text.length > 280 ? `${text.slice(0, 280)}…` : text
		].filter(Boolean).join(" · "),
		metadata: {
			channel: "whatsapp",
			send_channel: input.channel,
			to_number: `+${normalized}`,
			provider_message_id: providerMessageId,
			template_name: input.templateName ?? null,
			assisted: input.channel === "link",
			scheduled: ctx.source === "scheduled_send",
			message: text
		},
		related_type: input.conversationId ? "conversation" : null,
		related_id: input.conversationId ?? null,
		created_by: ctx.userId
	});
	if (actError && input.channel === "link") throw actError;
	return {
		providerMessageId,
		activityLogged: !actError
	};
}
async function readEdgeError(error, fallback) {
	try {
		const ctx = error?.context;
		if (ctx?.json) {
			const body = await ctx.json();
			if (body?.error) return body.error;
		}
	} catch {}
	return error?.message || fallback;
}
/**
* Variantes equivalentes de um número para verificar opt-out (PT por defeito).
* Espelho de supabase/functions/_shared/phoneVariants.ts — manter iguais (teste de paridade).
* Mais variantes = mais correspondências = mais restritivo (nunca mais permissivo).
*/
function phoneOptOutVariants(raw) {
	let d = String(raw ?? "").replace(/\D/g, "");
	if (d.startsWith("00")) d = d.slice(2);
	if (d.length < 6) return [];
	const set = /* @__PURE__ */ new Set([d]);
	if (d.length === 9 && /^[239]/.test(d)) set.add(`351${d}`);
	if (d.startsWith("351") && d.length === 12) set.add(d.slice(3));
	const out = /* @__PURE__ */ new Set();
	for (const v of set) {
		out.add(v);
		out.add(`+${v}`);
	}
	return [...out];
}
/**
* Oposição ou consentimento retirado para este número. Usado pelos envios que saem sozinhos na
* sessão do utilizador (agendados e sequências). Em caso de erro, lança: quem chama não envia.
*/
async function isWhatsAppStopped(workspaceId, phone) {
	const variants = phoneOptOutVariants(phone);
	if (variants.length === 0) return true;
	const [opt, cons] = await Promise.all([supabase.from("whatsapp_optouts").select("id").eq("workspace_id", workspaceId).in("phone", variants).limit(1), supabase.from("whatsapp_consents").select("status,updated_at").eq("workspace_id", workspaceId).in("phone", variants).order("updated_at", { ascending: false }).limit(1)]);
	if (opt.error || cons.error) throw new Error("Não foi possível confirmar a oposição do contacto.");
	const last = (cons.data ?? [])[0];
	return (opt.data ?? []).length > 0 || last?.status === "revoked";
}
/**
* Regras do envio agendado a partir do diálogo «Enviar WhatsApp».
*
* A mensagem fica guardada em `whatsapp_scheduled_messages` com `metadata.dispatch = "browser"` e é
* enviada pela sessão do próprio utilizador quando o FastCRM está aberto (mesmo caminho e mesmas
* guardas de um envio feito à mão). Por isso há uma tolerância: uma mensagem cuja hora passou sai
* quando o utilizador volta a abrir o FastCRM, mas nunca fora do horário permitido nem com mais de
* um dia de atraso.
*/
var SCHEDULE_TZ = "Europe/Lisbon";
var BROWSER_DISPATCH = "browser";
var YMD = /^\d{4}-\d{2}-\d{2}$/;
var HM = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Data e hora de Lisboa → instante ISO (UTC). `null` quando os valores não são válidos. */
function lisbonDateTimeToIso(ymd, hm) {
	if (!YMD.test(ymd) || !HM.test(hm)) return null;
	const instant = fromZonedTime(`${ymd}T${hm}:00`, SCHEDULE_TZ);
	return Number.isNaN(instant.getTime()) ? null : instant.toISOString();
}
/** Minutos desde a meia-noite, em Lisboa. */
function lisbonMinutesOfDay(at) {
	const [h, m] = formatInTimeZone(at, SCHEDULE_TZ, "HH:mm").split(":").map(Number);
	return h * 60 + m;
}
/** Dentro do horário em que se pode enviar (8h00 às 22h00 de Lisboa, inclusive). */
function isWithinSendingHours(at) {
	const minutes = lisbonMinutesOfDay(at);
	return minutes >= 480 && minutes <= 1320;
}
/** Dia de calendário de Lisboa (aaaa-mm-dd) deste instante. */
function lisbonYmd(at) {
	return formatInTimeZone(at, SCHEDULE_TZ, "yyyy-MM-dd");
}
/**
* O que fazer agora com uma mensagem agendada:
* - `wait`: ainda não chegou a hora;
* - `send`: chegou a hora e estamos no horário permitido;
* - `outside_hours`: a hora já passou mas agora é noite; espera pela manhã;
* - `too_late`: passou mais de um dia; não é enviada sozinha.
*/
function decideDue(scheduledAtIso, now = /* @__PURE__ */ new Date()) {
	const scheduled = new Date(scheduledAtIso).getTime();
	if (Number.isNaN(scheduled) || scheduled > now.getTime()) return "wait";
	if (now.getTime() - scheduled > 864e5) return "too_late";
	return isWithinSendingHours(now) ? "send" : "outside_hours";
}
/**
* Por onde sai uma mensagem agendada:
* - `group`: linha da fila com `target_type = "group"` → envio direto ao grupo (`group_id`), sem verificação de oposição;
* - `inbox`: agendada na conversa (também grupos e conversas sem ficha) → mesmo envio da caixa de escrita;
* - `entity`: agendada a partir de uma ficha (lead/contacto/empresa) → envio do diálogo «Enviar WhatsApp»;
* - `invalid`: sem conversa nem ficha → não é enviada.
*/
function scheduledRowRoute(metadata, conversationId, target) {
	const meta = metadata ?? {};
	if (target?.target_type === "group") return target.group_id && /.-group$/.test(target.group_id) ? "group" : "invalid";
	if (meta["source"] === "inbox") return conversationId ? "inbox" : "invalid";
	const type = meta["entity_type"];
	return (type === "lead" || type === "contact" || type === "company") && typeof meta["entity_id"] === "string" && !!meta["entity_id"] ? "entity" : "invalid";
}
/**
* Ritmo da fila automática no momento do envio: o máximo diário (dia de Lisboa) e o intervalo
* mínimo entre mensagens. As mensagens de grupo contam para o mesmo máximo.
*/
function queuePaceDecision(input) {
	if (input.sentToday >= Math.max(1, input.dailyLimit)) return "daily_limit";
	const last = input.lastSentAtIso ? new Date(input.lastSentAtIso).getTime() : NaN;
	const now = (input.now ?? /* @__PURE__ */ new Date()).getTime();
	if (!Number.isNaN(last) && now - last < Math.max(60, input.gapSeconds) * 1e3) return "gap";
	return "send";
}
/** Início do dia de hoje em Lisboa, como instante ISO. */
function lisbonDayStartIso(now = /* @__PURE__ */ new Date()) {
	return lisbonDateTimeToIso(lisbonYmd(now), "00:00") ?? (/* @__PURE__ */ new Date(now.getTime() - 864e5)).toISOString();
}
/** Corpo do pedido a `whatsapp-pro-send` para uma linha de grupo (texto, com citação opcional). */
function groupQueueSendBody(row, workspaceId) {
	const reply = row.reply_to_message_id?.trim();
	return {
		workspaceId,
		groupId: row.group_id ?? "",
		...row.conversation_id ? { conversationId: row.conversation_id } : {},
		messageType: "text",
		text: row.body,
		...reply ? { replyToMessageId: reply } : {},
		metadata: {
			source: "scheduled_send",
			queue_id: row.id
		}
	};
}
/** Motivo da falha: a mensagem da função e, quando existe, o motivo devolvido pela Z-API. */
function groupQueueFailureReason(data) {
	const error = typeof data?.error === "string" && data.error ? data.error : "Falha ao enviar para o grupo";
	const details = typeof data?.details === "string" && data.details ? data.details : "";
	return details && !error.includes(details) ? `${error}: ${details}` : error;
}
/**
* Envia uma linha da fila para um grupo WhatsApp pela sessão do utilizador. Os dados da Z-API
* ficam só no servidor; a função grava a mensagem de saída na conversa do grupo.
*/
async function sendQueuedGroupMessage(row, workspaceId) {
	const { data, error } = await supabase.functions.invoke("whatsapp-pro-send", { body: groupQueueSendBody(row, workspaceId) });
	if (error) {
		let detail = null;
		try {
			detail = await error.context?.clone().json() ?? null;
		} catch {}
		throw new Error(detail?.error ? groupQueueFailureReason(detail) : "Falha ao enviar para o grupo");
	}
	throwIfSendRefused(data);
	if (data?.error || !data?.success) throw new Error(groupQueueFailureReason(data));
	return { providerMessageId: typeof data.providerMessageId === "string" ? data.providerMessageId : null };
}
/**
* Espera de uma mensagem da fila (agendadas e lembretes) que o controlo do número recusou antes de
* sair: fica guardada em `metadata.send_control` e a linha volta a estar por reservar (sem
* `browser_state`). Só se usa depois de uma recusa do servidor, nunca depois de uma tentativa na Z-API.
*/
var CONTROL_HOLD_KEY = "send_control";
/** Metadados da linha libertada: sem reserva do navegador e com a hora a partir da qual volta a ser tentada. */
function withControlHold(metadata, state, retryAtIso) {
	const { browser_state: _state, browser_claimed_at: _claimed, ...rest } = metadata ?? {};
	return {
		...rest,
		[CONTROL_HOLD_KEY]: {
			state,
			retry_at: retryAtIso
		}
	};
}
/** `true` enquanto a hora indicada pelo servidor não chegou. Um valor ilegível não segura a linha. */
function controlHoldActive(hold, now = /* @__PURE__ */ new Date()) {
	if (!hold || typeof hold !== "object") return false;
	const retry = hold["retry_at"];
	if (typeof retry !== "string") return false;
	const at = new Date(retry).getTime();
	return !Number.isNaN(at) && at > now.getTime();
}
var DEFAULT_MESSAGE_LOOP_CONFIG = {
	maxMessagesPerConversationPerHour: 20,
	maxConsecutiveOutbound: 5,
	minSecondsBetweenMessages: 10,
	cooldownAfterLoopDetection: 30
};
var messageHistory = /* @__PURE__ */ new Map();
function recordMessage(conversationId, direction, isAutomated = false) {
	const history = messageHistory.get(conversationId) || [];
	history.push({
		conversationId,
		direction,
		timestamp: Date.now(),
		isAutomated
	});
	const hourAgo = Date.now() - 36e5;
	const filtered = history.filter((m) => m.timestamp > hourAgo);
	messageHistory.set(conversationId, filtered);
}
function checkMessageLoop(conversationId, config = DEFAULT_MESSAGE_LOOP_CONFIG) {
	const history = messageHistory.get(conversationId) || [];
	const hourAgo = Date.now() - 36e5;
	const recentMessages = history.filter((m) => m.timestamp > hourAgo);
	if (recentMessages.length >= config.maxMessagesPerConversationPerHour) return {
		canExecute: false,
		reason: `Limite de ${config.maxMessagesPerConversationPerHour} mensagens por hora atingido para esta conversa.`,
		code: "RATE_LIMIT"
	};
	const lastMessages = recentMessages.slice(-config.maxConsecutiveOutbound);
	if (lastMessages.length >= config.maxConsecutiveOutbound && lastMessages.every((m) => m.direction === "outbound")) return {
		canExecute: false,
		reason: `Detectado loop: ${config.maxConsecutiveOutbound} mensagens de saída consecutivas.`,
		code: "CHAIN_DEPTH"
	};
	const lastOutbound = recentMessages.filter((m) => m.direction === "outbound" && m.isAutomated).pop();
	if (lastOutbound) {
		const secondsSince = (Date.now() - lastOutbound.timestamp) / 1e3;
		if (secondsSince < config.minSecondsBetweenMessages) return {
			canExecute: false,
			reason: `Aguarde ${Math.ceil(config.minSecondsBetweenMessages - secondsSince)}s antes de enviar outra mensagem automática.`,
			code: "RATE_LIMIT"
		};
	}
	return { canExecute: true };
}
/**
* Lançado quando a linha WhatsApp do CRM não consegue enviar (ex.: Z-API desligado)
* e o servidor indica `fallback: true`. A interface oferece então «Abrir no WhatsApp Web»
* com o texto pré-preenchido. Nunca é usado para bloqueios (opt-out/permissões).
*/
var WhatsAppWebFallbackError = class extends Error {
	phone;
	text;
	constructor(phone, text, reason) {
		super(`Linha WhatsApp do CRM indisponível (${reason}). Envie pelo WhatsApp Web.`);
		this.name = "WhatsAppWebFallbackError";
		this.phone = phone;
		this.text = text;
	}
};
/** Extrai o motivo real de um erro de edge function (corpo JSON ou texto). */
async function readFunctionError(error, fallback) {
	try {
		const ctx = error?.context;
		if (error instanceof FunctionsHttpError || ctx && typeof ctx.text === "function") {
			const raw = await ctx.clone().text();
			try {
				const body = JSON.parse(raw);
				return {
					message: body?.error || body?.message || fallback,
					code: body?.code
				};
			} catch {
				return { message: raw || fallback };
			}
		}
	} catch {}
	return { message: error?.message || fallback };
}
function useSendMessage() {
	const queryClient = useQueryClient();
	const { currentWorkspace } = useWorkspace();
	const { workspaceClient, mainClient } = useWorkspaceInstance();
	const { user } = useAuth();
	return useMutation({
		mutationFn: async ({ conversationId, content, attachments = [], isAutomated = false, skipSafetyCheck = false, replyToMessageId = null }) => {
			if (!currentWorkspace || !user) throw new Error("Not authenticated");
			if (isAutomated && !skipSafetyCheck) {
				const safetyCheck = checkMessageLoop(conversationId);
				if (!safetyCheck.canExecute) throw new Error(safetyCheck.reason || "Mensagem bloqueada por controlo de segurança");
			}
			const { data: conversation, error: convError } = await workspaceClient.from("conversations").select("channel, channel_metadata, external_thread_id, lead:leads(email, phone), contact:contacts(email, phone)").eq("id", conversationId).single();
			if (convError) throw convError;
			const channelMeta = conversation.channel_metadata;
			const pickOne = (v) => (Array.isArray(v) ? v[0] : v) ?? null;
			const lead = pickOne(conversation.lead);
			if (["messenger", "instagram"].includes(conversation.channel) && channelMeta?.["source"] === "meta_page") {
				const { data, error } = await mainClient.functions.invoke("meta-messages-send", { body: {
					conversationId,
					message: content
				} });
				if (error) {
					const { message } = await readFunctionError(error, "Falha ao enviar mensagem");
					throw new Error(message);
				}
				if (data?.error) throw new Error(data.message || data.error);
				return {
					id: data?.messageId || crypto.randomUUID(),
					conversation_id: conversationId,
					workspace_id: currentWorkspace.id,
					direction: "outbound",
					content,
					attachments: [],
					sender_id: user.id,
					sent_at: (/* @__PURE__ */ new Date()).toISOString(),
					delivered_at: (/* @__PURE__ */ new Date()).toISOString(),
					read_at: null,
					created_at: (/* @__PURE__ */ new Date()).toISOString(),
					email_subject: null,
					email_message_id: null,
					email_in_reply_to: null
				};
			}
			if (conversation.channel === "whatsapp") {
				const isGroup = channelMeta?.is_group === true;
				const groupId = channelMeta?.group_id;
				const recipientPhone = channelMeta?.["phone"] || lead?.phone || (!isGroup ? conversation.external_thread_id : "") || "";
				if (!isGroup && !recipientPhone) throw new Error("Número de telefone não encontrado para esta conversa");
				if (isGroup && !groupId) throw new Error("ID do grupo não encontrado para esta conversa");
				const { data, error } = await mainClient.functions.invoke("whatsapp-pro-send", { body: {
					workspaceId: currentWorkspace.id,
					conversationId,
					...isGroup ? { groupId } : { phone: recipientPhone },
					messageType: "text",
					text: content,
					...replyToMessageId ? { replyToMessageId } : {},
					metadata: { source: "inbox" }
				} });
				if (error) {
					const { message } = await readFunctionError(error, "Falha ao enviar mensagem WhatsApp");
					throw new Error(message);
				}
				throwIfSendRefused(data);
				if (data?.error) {
					if (data?.fallback && !isGroup && recipientPhone) throw new WhatsAppWebFallbackError(String(recipientPhone), content, String(data.error));
					throw new Error(data.error);
				}
				return {
					id: data?.providerMessageId || data?.externalMessageId || crypto.randomUUID(),
					conversation_id: conversationId,
					workspace_id: currentWorkspace.id,
					direction: "outbound",
					content,
					attachments: [],
					sender_id: user.id,
					sent_at: (/* @__PURE__ */ new Date()).toISOString(),
					delivered_at: (/* @__PURE__ */ new Date()).toISOString(),
					read_at: null,
					created_at: (/* @__PURE__ */ new Date()).toISOString(),
					email_subject: null,
					email_message_id: null,
					email_in_reply_to: null
				};
			}
			if (conversation.channel === "sms" && channelMeta?.["source"] === "twilio") {
				const recipientPhone = channelMeta?.["phone"] || lead?.phone || "";
				if (!recipientPhone) throw new Error("Número de telefone não encontrado para esta conversa");
				const { data, error } = await mainClient.functions.invoke("twilio-send-sms", { body: {
					workspaceId: currentWorkspace.id,
					conversationId,
					to: recipientPhone,
					message: content
				} });
				if (error) {
					let errorMsg = "Falha ao enviar SMS via Twilio";
					try {
						const ctx = error?.context;
						if (ctx?.json) errorMsg = (await ctx.json())?.error || errorMsg;
						else if (data?.error) errorMsg = data.error;
						else errorMsg = error.message || errorMsg;
					} catch {
						errorMsg = data?.error || error.message || errorMsg;
					}
					throw new Error(errorMsg);
				}
				if (data?.error) throw new Error(data.error);
				return {
					id: data.messageId || crypto.randomUUID(),
					conversation_id: conversationId,
					workspace_id: currentWorkspace.id,
					direction: "outbound",
					content,
					attachments: [],
					sender_id: user.id,
					sent_at: (/* @__PURE__ */ new Date()).toISOString(),
					delivered_at: (/* @__PURE__ */ new Date()).toISOString(),
					read_at: null,
					created_at: (/* @__PURE__ */ new Date()).toISOString(),
					email_subject: null,
					email_message_id: null,
					email_in_reply_to: null
				};
			}
			if (conversation.channel === "instagram") {
				const { data, error } = await mainClient.functions.invoke("instagram-send-message", { body: {
					conversationId,
					message: content
				} });
				if (error) throw error;
				if (data?.error) throw new Error(data.error);
				return {
					id: data.messageId || crypto.randomUUID(),
					conversation_id: conversationId,
					workspace_id: currentWorkspace.id,
					direction: "outbound",
					content,
					attachments: [],
					sender_id: user.id,
					sent_at: (/* @__PURE__ */ new Date()).toISOString(),
					delivered_at: (/* @__PURE__ */ new Date()).toISOString(),
					read_at: null,
					created_at: (/* @__PURE__ */ new Date()).toISOString()
				};
			}
			if (conversation.channel === "email") {
				const { data: emailConnection, error: connError } = await workspaceClient.from("email_connections").select("id").eq("workspace_id", currentWorkspace.id).eq("is_active", true).maybeSingle();
				if (connError) throw connError;
				if (!emailConnection) throw new Error("Nenhuma conexão de email ativa configurada");
				const channelMeta = conversation.channel_metadata;
				const contactParty = pickOne(conversation.contact);
				const recipientEmail = lead?.email || contactParty?.email || channelMeta?.["recipient_email"] || channelMeta?.["from_email"];
				if (!recipientEmail) throw new Error("Não foi possível determinar o email de destino");
				const subject = channelMeta?.["subject"] || "Re: Conversa";
				const { data: lastInbound } = await workspaceClient.from("messages").select("email_message_id, email_references").eq("conversation_id", conversationId).eq("direction", "inbound").order("sent_at", { ascending: false }).limit(1).maybeSingle();
				const inReplyTo = lastInbound?.email_message_id || void 0;
				const references = lastInbound?.email_references;
				let finalBody = content;
				let finalIsHtml = false;
				try {
					const { data: wsSettings } = await workspaceClient.from("workspace_settings").select("email_signature_html").eq("workspace_id", currentWorkspace.id).maybeSingle();
					if (wsSettings?.email_signature_html) {
						const raw = wsSettings.email_signature_html;
						let sigHtml = null;
						try {
							sigHtml = JSON.parse(raw).html || null;
						} catch {
							sigHtml = raw;
						}
						if (sigHtml) {
							finalBody = `${content}<br/><br/>--<br/>${sigHtml}`;
							finalIsHtml = true;
						}
					}
				} catch {}
				const { data, error } = await mainClient.functions.invoke("email-send", { body: {
					connectionId: emailConnection.id,
					workspaceId: currentWorkspace.id,
					conversationId,
					to: recipientEmail,
					subject: subject.startsWith("Re:") ? subject : `Re: ${subject}`,
					body: finalBody,
					isHtml: finalIsHtml,
					inReplyTo,
					references
				} });
				if (error) throw error;
				if (data?.error) throw new Error(data.error);
				return {
					id: data.messageId || crypto.randomUUID(),
					conversation_id: conversationId,
					workspace_id: currentWorkspace.id,
					direction: "outbound",
					content,
					attachments: [],
					sender_id: user.id,
					sent_at: (/* @__PURE__ */ new Date()).toISOString(),
					delivered_at: (/* @__PURE__ */ new Date()).toISOString(),
					read_at: null,
					created_at: (/* @__PURE__ */ new Date()).toISOString(),
					email_subject: subject,
					email_message_id: null,
					email_in_reply_to: inReplyTo || null
				};
			}
			if ([
				"messenger",
				"facebook",
				"instagram",
				"whatsapp",
				"sms"
			].includes(conversation.channel)) throw new Error("Esta conversa não está ligada a nenhum canal de envio configurado. Ligue o canal (Meta/WhatsApp) antes de responder.");
			const { data: message, error: messageError } = await workspaceClient.from("messages").insert({
				conversation_id: conversationId,
				workspace_id: currentWorkspace.id,
				direction: "outbound",
				content,
				attachments,
				sender_id: user.id,
				sent_at: (/* @__PURE__ */ new Date()).toISOString()
			}).select().single();
			if (messageError) throw messageError;
			const messagePreview = content.substring(0, 100);
			await workspaceClient.from("conversations").update({
				last_message_at: (/* @__PURE__ */ new Date()).toISOString(),
				last_message_preview: messagePreview
			}).eq("id", conversationId);
			return {
				...message,
				direction: message.direction,
				attachments: message.attachments || []
			};
		},
		onSuccess: (data, variables) => {
			recordMessage(data.conversation_id, "outbound", variables.isAutomated);
			queryClient.refetchQueries({ queryKey: ["messages", data.conversation_id] });
			queryClient.invalidateQueries({ queryKey: ["conversations", currentWorkspace?.id] });
			if (currentWorkspace?.id) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "MESSAGE.SENT",
				entity_kind: "message",
				entity_id: data.id,
				actor_type: "user",
				actor_id: user?.id,
				payload: {
					conversation_id: data.conversation_id,
					direction: "outbound",
					is_automated: variables.isAutomated || false
				},
				source_module: "inbox",
				correlation_id: generateRequestId()
			});
		},
		onError: (error, variables) => {
			console.error("[useSendMessage] Falha ao enviar:", error.message, "conversationId:", variables.conversationId);
		}
	});
}
/** Invalida tudo o que mostra tarefas: listas, contadores e a página de Alertas. */
function invalidateTaskQueries(queryClient, workspaceId) {
	queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
	queryClient.invalidateQueries({ queryKey: ["productivity-hub"] });
	queryClient.invalidateQueries({ queryKey: ["task-sequence-execution", workspaceId] });
	queryClient.invalidateQueries({ queryKey: ["sequence-task-message", workspaceId] });
	queryClient.invalidateQueries({ queryKey: ["entity-counts"] });
}
/** Render real data only; never invent a proposed appointment from a task deadline. */
function renderTaskSequenceMessage(template, lead, proposedTime) {
	const name = lead.name?.trim() ?? "";
	const values = {
		nome: name || "[nome em falta]",
		primeiro_nome: name.split(/\s+/)[0] || "[primeiro nome em falta]",
		horario_proposto: proposedTime?.trim() || "[horário proposto em falta]",
		email: lead.email?.trim() || "[email em falta]",
		empresa: lead.company_name?.trim() || "[empresa em falta]"
	};
	return template.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (token, variable) => values[variable] ?? token);
}
function sequenceMessageHasMissingData(text) {
	return /\[[^\]]+ em falta\]|\{\{[^{}]+\}\}/.test(text);
}
var CHECK_EVERY_MS$2 = 6e4;
/** `metadata.source` das mensagens postas em fila pelo conector (ver src/lib/mcp/whatsapp/browserQueue.ts). */
var CONNECTOR_SOURCE = "mcp";
var ENTITY_TYPES = [
	"lead",
	"contact",
	"company"
];
var scheduledTable = () => supabase.from("whatsapp_scheduled_messages");
/**
* Uma mensagem de grupo da fila pode sair agora? Conta as mensagens automáticas já enviadas hoje
* (fila do conector e grupos) contra o máximo diário e o intervalo mínimo do workspace.
* Sem conseguir ler os limites ou a contagem, não envia (tenta de novo no minuto seguinte).
*/
async function groupQueueMaySend(workspaceId) {
	const db = supabase;
	const [limits, sent] = await Promise.all([db.from("workspace_send_windows").select("auto_daily_limit,auto_min_gap_seconds").eq("workspace_id", workspaceId).limit(1).maybeSingle(), scheduledTable().select("sent_at", { count: "exact" }).eq("workspace_id", workspaceId).eq("status", "sent").gte("sent_at", lisbonDayStartIso()).or(`target_type.eq.group,metadata->>source.eq.${CONNECTOR_SOURCE}`).order("sent_at", { ascending: false }).limit(1)]);
	if (limits.error || sent.error || typeof sent.count !== "number") return false;
	return queuePaceDecision({
		sentToday: sent.count,
		lastSentAtIso: sent.data?.[0]?.sent_at ?? null,
		dailyLimit: typeof limits.data?.auto_daily_limit === "number" ? limits.data.auto_daily_limit : 30,
		gapSeconds: typeof limits.data?.auto_min_gap_seconds === "number" ? limits.data.auto_min_gap_seconds : 120
	}) === "send";
}
/**
* O servidor recusou o envio antes de falar com a Z-API (pausa, limite, intervalo, contacto recente):
* a mensagem não saiu, por isso volta à fila e só é tentada de novo depois da hora indicada.
*/
async function holdForControl$1(row, err) {
	await scheduledTable().update({
		status: "pending",
		attempts: row.attempts ?? 0,
		last_error: err.message.slice(0, 300),
		metadata: withControlHold(row.metadata, err.state, refusalRetryAt(err.retryAt))
	}).eq("id", row.id).eq("metadata->>browser_state", "sending");
}
/** Fecha o registo com o resultado; `browser_state` impede que volte a ser tentado sozinho. */
async function finish$1(row, patch, state) {
	await scheduledTable().update({
		...patch,
		metadata: {
			...row.metadata,
			browser_state: state,
			browser_finished_at: (/* @__PURE__ */ new Date()).toISOString()
		}
	}).eq("id", row.id);
}
/**
* Envia as mensagens WhatsApp que o utilizador agendou no diálogo «Enviar WhatsApp», enquanto tem o
* FastCRM aberto: usa a sessão dele e o mesmo caminho de um envio feito à mão. Cada mensagem é
* reservada antes de sair (uma só aba envia) e nunca é repetida sozinha depois de uma tentativa.
*/
function ScheduledWhatsAppDispatcher() {
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const queryClient = useQueryClient();
	const running = (0, import_react.useRef)(false);
	const inboxSend = useSendMessage();
	const inboxSendRef = (0, import_react.useRef)(inboxSend.mutateAsync);
	inboxSendRef.current = inboxSend.mutateAsync;
	const userId = user?.id ?? null;
	const workspaceId = currentWorkspace?.id ?? null;
	(0, import_react.useEffect)(() => {
		if (!userId || !workspaceId) return;
		let stopped = false;
		const tick = async () => {
			if (running.current || stopped) return;
			running.current = true;
			try {
				const { data, error } = await scheduledTable().select("*").eq("workspace_id", workspaceId).eq("created_by", userId).in("status", ["pending", "failed"]).eq("metadata->>dispatch", BROWSER_DISPATCH).filter("metadata->>browser_state", "is", null).lte("scheduled_at", (/* @__PURE__ */ new Date()).toISOString()).order("scheduled_at", { ascending: true }).limit(10);
				if (error || !data?.length) return;
				let touched = false;
				let connectorTried = false;
				let groupTried = false;
				for (const row of data) {
					if (stopped) break;
					const decision = decideDue(row.scheduled_at);
					if (decision === "wait" || decision === "outside_hours") continue;
					const held = row.metadata?.[CONTROL_HOLD_KEY];
					if (decision === "send" && controlHoldActive(held)) continue;
					const fromConnector = row.metadata?.["source"] === CONNECTOR_SOURCE;
					if (fromConnector && decision === "send") {
						if (connectorTried) continue;
						connectorTried = true;
					}
					if (row.target_type === "group" && decision === "send") {
						if (groupTried) continue;
						groupTried = true;
						if (!await groupQueueMaySend(workspaceId)) continue;
					}
					touched = true;
					if (decision === "too_late") {
						await finish$1(row, {
							status: "failed",
							last_error: held ? "Não enviada: os envios deste número estiveram em pausa ou no limite durante mais de um dia." : "Não enviada: passou mais de um dia da hora marcada sem o FastCRM aberto."
						}, "expired");
						toast.warning("Uma mensagem agendada não foi enviada", { description: "Passou mais de um dia da hora marcada. Veja em WhatsApp → Agendadas." });
						continue;
					}
					const { data: claimed } = await scheduledTable().update({
						status: "pending",
						attempts: (row.attempts ?? 0) + 1,
						metadata: {
							...row.metadata,
							browser_state: "sending",
							browser_claimed_at: (/* @__PURE__ */ new Date()).toISOString()
						}
					}).eq("id", row.id).in("status", ["pending", "failed"]).filter("metadata->>browser_state", "is", null).select("id");
					if (!claimed?.length) continue;
					const reserved = {
						...row,
						metadata: {
							...row.metadata,
							browser_state: "sending"
						}
					};
					const meta = row.metadata;
					const entityType = ENTITY_TYPES.find((t) => t === meta["entity_type"]) ?? null;
					const entityId = typeof meta["entity_id"] === "string" ? meta["entity_id"] : null;
					const name = typeof meta["entity_name"] === "string" && meta["entity_name"] ? meta["entity_name"] : row.to_phone;
					try {
						const route = scheduledRowRoute(meta, row.conversation_id, row);
						if (route === "invalid" || route === "entity" && (!entityType || !entityId)) throw new Error("Falta a ficha ou a conversa de origem da mensagem.");
						if (route !== "group" && meta["is_group"] !== true && await isWhatsAppStopped(workspaceId, row.to_phone)) {
							await finish$1(reserved, {
								status: "cancelled",
								last_error: "Não enviada: o contacto pediu para não ser contactado por WhatsApp."
							}, "stopped");
							toast.warning(`Mensagem agendada para ${name} não enviada`, { description: "O contacto pediu para não ser contactado por WhatsApp." });
							continue;
						}
						const { data: current, error: currentError } = await scheduledTable().select("status").eq("id", row.id).maybeSingle();
						if (currentError) throw new Error("Não foi possível confirmar o estado do agendamento.");
						if (current?.status !== "pending") continue;
						if (route === "group") {
							const sent = await sendQueuedGroupMessage(row, workspaceId);
							await finish$1(reserved, {
								status: "sent",
								sent_at: (/* @__PURE__ */ new Date()).toISOString(),
								external_message_id: sent.providerMessageId,
								last_error: null
							}, "sent");
							toast.success("Mensagem agendada enviada ao grupo");
							continue;
						}
						if (route === "inbox") {
							const providerId = (await inboxSendRef.current({
								conversationId: row.conversation_id,
								content: row.body,
								replyToMessageId: row.reply_to_message_id?.trim() || null
							}))?.external_message_id ?? null;
							await finish$1(reserved, {
								status: "sent",
								sent_at: (/* @__PURE__ */ new Date()).toISOString(),
								external_message_id: providerId,
								last_error: null
							}, "sent");
							toast.success(`Mensagem agendada enviada a ${name}`);
							continue;
						}
						const result = await sendWhatsAppMessageNow({
							channel: "pro",
							message: row.body,
							phone: row.to_phone,
							entityType,
							entityId,
							entityName: typeof meta["entity_name"] === "string" ? meta["entity_name"] : null,
							conversationId: row.conversation_id,
							templateName: typeof meta["template_name"] === "string" ? meta["template_name"] : null,
							replyToMessageId: row.reply_to_message_id?.trim() || null
						}, {
							workspaceId,
							userId,
							source: "scheduled_send"
						});
						await finish$1(reserved, {
							status: "sent",
							sent_at: (/* @__PURE__ */ new Date()).toISOString(),
							external_message_id: result.providerMessageId,
							last_error: null
						}, "sent");
						if (fromConnector && typeof meta["task_id"] === "string") try {
							await supabase.from("tasks").update({ status: "done" }).eq("id", meta["task_id"]).eq("workspace_id", workspaceId).eq("status", "pending");
							invalidateTaskQueries(queryClient, workspaceId);
						} catch {}
						toast.success(`Mensagem agendada enviada a ${name}`);
					} catch (err) {
						if (err instanceof SendControlRefusedError && err.state === "opted_out") {
							await finish$1(reserved, {
								status: "cancelled",
								last_error: `Não enviada: ${err.message}`
							}, "stopped");
							toast.warning(`Mensagem agendada para ${name} não enviada`, { description: err.message });
							continue;
						}
						if (err instanceof SendControlRefusedError && err.state !== "invalid_target") {
							await holdForControl$1(row, err);
							toast.warning(`Mensagem agendada para ${name} ficou à espera`, { description: err.message });
							continue;
						}
						const reason = err instanceof Error ? err.message : "Erro desconhecido";
						await finish$1(reserved, {
							status: "failed",
							last_error: reason.slice(0, 300)
						}, "failed");
						toast.error(`Mensagem agendada para ${name} não foi enviada`, { description: reason });
					}
				}
				if (touched) [
					"whatsapp-scheduled",
					"entity-activities",
					"entity-timeline",
					"conversations",
					"messages"
				].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
			} catch {} finally {
				running.current = false;
			}
		};
		const first = window.setTimeout(tick, 5e3);
		const timer = window.setInterval(tick, CHECK_EVERY_MS$2);
		return () => {
			stopped = true;
			window.clearTimeout(first);
			window.clearInterval(timer);
		};
	}, [
		userId,
		workspaceId,
		queryClient
	]);
	return null;
}
var text = (value) => typeof value === "string" && value.trim() ? value : null;
/** Só devolve a reserva quando o servidor respondeu «claimed» com tudo o que o envio precisa. */
function parseSequenceAutoClaim(data) {
	if (!data || typeof data !== "object") return null;
	const row = data;
	if (row["state"] !== "claimed") return null;
	const logId = text(row["log_id"]);
	const entityId = text(row["entity_id"]);
	const phone = text(row["phone"]);
	const body = text(row["body"]);
	if (!logId || !entityId || !phone || !body) return null;
	if (row["entity_type"] !== "lead" && row["entity_type"] !== "contact") return null;
	return {
		log_id: logId,
		task_id: text(row["task_id"]),
		entity_type: row["entity_type"],
		entity_id: entityId,
		name: text(row["name"]),
		email: text(row["email"]),
		company_name: text(row["company_name"]),
		phone,
		body
	};
}
var NAME_VARIABLE = /\{\{\s*(primeiro_nome|nome)\s*\}\}/;
var FIRST_NAME_VARIABLE = /\{\{\s*primeiro_nome\s*\}\}/;
var PLACEHOLDER_NAME = /^(sem nome|desconhecid[oa]|unknown|lead|whatsapp)\b/i;
var PLAIN_FIRST_NAME = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’-]+$/;
/**
* Um nome que não pode ser usado para tratar a pessoa numa mensagem que sai sozinha: vazio,
* provisório («Sem nome 2») ou, quando a mensagem usa o primeiro nome, um primeiro nome que não é
* uma palavra simples («T.A», letras decorativas, uma só letra).
*/
function sequenceNameUnusable(name, body) {
	if (!NAME_VARIABLE.test(body)) return false;
	const clean = name?.trim() ?? "";
	if (!clean || PLACEHOLDER_NAME.test(clean)) return true;
	return FIRST_NAME_VARIABLE.test(body) && !PLAIN_FIRST_NAME.test(clean.split(/\s+/)[0]);
}
/**
* Texto final de uma mensagem automática. Nunca sai com dados em falta nem com um nome duvidoso:
* nesses casos a mensagem fica em erro e a tarefa continua aberta para a pessoa tratar à mão.
*/
function buildSequenceAutoMessage(claim) {
	if (sequenceNameUnusable(claim.name, claim.body)) return {
		ok: false,
		reason: "Não enviada: o nome da ficha não serve para tratar a pessoa na mensagem. Corrija o nome ou envie à mão."
	};
	const rendered = renderTaskSequenceMessage(claim.body, {
		name: claim.name,
		email: claim.email,
		company_name: claim.company_name
	}).trim();
	if (!rendered) return {
		ok: false,
		reason: "Não enviada: o passo não tem texto de mensagem."
	};
	if (sequenceMessageHasMissingData(rendered)) return {
		ok: false,
		reason: "Não enviada: faltam dados para completar a mensagem."
	};
	return {
		ok: true,
		text: rendered
	};
}
/** A função ainda não existe na base de dados (migração por aplicar). */
function isMissingSequenceAutoRpc(error) {
	if (!error) return false;
	return error.code === "PGRST202" || error.code === "42883" || /sequence_auto_(claim_next|finish|reconcile)/.test(error.message ?? "");
}
/** Falha sem código de erro: o pedido não chegou ao servidor ou a resposta perdeu-se (rede, gateway). */
function isTransientSequenceRpcFailure(error) {
	return Boolean(error) && !error?.code;
}
/**
* Regista o resultado de um envio repetindo até 3 vezes quando a falha é de rede. Só serve para
* chamadas idempotentes (`sequence_auto_finish`); um erro do servidor (com código) nunca é repetido.
*/
async function callSequenceRpcWithRetry(call, retries = 3, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))) {
	let last = {
		data: null,
		error: { message: "network" }
	};
	for (let attempt = 0; attempt <= retries; attempt++) {
		if (attempt > 0) await wait(1e3 * 2 ** (attempt - 1));
		try {
			last = await call();
		} catch {
			last = {
				data: null,
				error: { message: "network" }
			};
		}
		if (!isTransientSequenceRpcFailure(last.error)) return last;
	}
	return last;
}
var CHECK_EVERY_MS$1 = 6e4;
var PAUSE_AFTER_FAILURE_MS = 9e5;
var PAUSE_WITHOUT_RPC_MS = 36e5;
var RECONCILE_EVERY_MS = 3e5;
/**
* Envia os passos WhatsApp automáticos das sequências de tarefas enquanto o utilizador tem o FastCRM
* aberto: usa a sessão dele e o mesmo caminho de um envio feito à mão. O servidor decide o que pode
* sair (janela de envio, limite diário, intervalo entre envios, resposta da pessoa, oposição) e
* reserva uma mensagem de cada vez. O resultado de um envio é registado com até 3 repetições se a
* rede falhar; uma reserva que fique sem resultado mais de 15 minutos é reconciliada no servidor
* (`sequence_auto_reconcile`): fechada como enviada se a mensagem está na conversa, libertada se
* não está. Uma mensagem que já saiu nunca é reenviada.
*/
function SequenceAutoDispatcher() {
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const { workspaceClient, isLoading, error: instanceError } = useWorkspaceInstance();
	const queryClient = useQueryClient();
	const running = (0, import_react.useRef)(false);
	const pausedUntil = (0, import_react.useRef)(0);
	const reconciledAt = (0, import_react.useRef)(0);
	const userId = user?.id ?? null;
	const workspaceId = currentWorkspace?.id ?? null;
	(0, import_react.useEffect)(() => {
		if (!userId || !workspaceId || isLoading || instanceError) return;
		let stopped = false;
		const rpc = (name, args) => workspaceClient.rpc(name, args);
		const refresh = () => {
			invalidateTaskQueries(queryClient, workspaceId);
			[
				"entity-activities",
				"entity-timeline",
				"conversations",
				"messages"
			].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
		};
		const tick = async () => {
			if (running.current || stopped || Date.now() < pausedUntil.current) return;
			running.current = true;
			try {
				if (Date.now() - reconciledAt.current >= RECONCILE_EVERY_MS) {
					reconciledAt.current = Date.now();
					const summary = (await rpc("sequence_auto_reconcile", { p_workspace_id: workspaceId }).then((r) => r, () => null))?.data;
					if (summary && ((summary.closed ?? 0) > 0 || (summary.released ?? 0) > 0 || (summary.failed ?? 0) > 0)) refresh();
				}
				const claimed = await rpc("sequence_auto_claim_next", { p_workspace_id: workspaceId });
				if (claimed.error) {
					if (isMissingSequenceAutoRpc(claimed.error)) pausedUntil.current = Date.now() + PAUSE_WITHOUT_RPC_MS;
					return;
				}
				const claim = parseSequenceAutoClaim(claimed.data);
				if (!claim) {
					const state = claimed.data?.state;
					if (state === "skipped") refresh();
					if (state === "unsupported_provider") pausedUntil.current = Date.now() + PAUSE_WITHOUT_RPC_MS;
					return;
				}
				const name = claim.name?.trim() || claim.phone;
				const fail = async (reason, pause) => {
					await rpc("sequence_auto_finish", {
						p_log_id: claim.log_id,
						p_sent: false,
						p_error: reason.slice(0, 300)
					});
					if (pause) pausedUntil.current = Date.now() + PAUSE_AFTER_FAILURE_MS;
					toast.error(`Mensagem da sequência para ${name} não foi enviada`, { description: `${reason} A tarefa continua aberta.` });
				};
				const message = buildSequenceAutoMessage(claim);
				if (message.ok === false) {
					await fail(message.reason, false);
					refresh();
					return;
				}
				let providerMessageId = null;
				try {
					if (await isWhatsAppStopped(workspaceId, claim.phone)) {
						await fail("O contacto pediu para não ser contactado por WhatsApp.", false);
						refresh();
						return;
					}
					providerMessageId = (await sendWhatsAppMessageNow({
						channel: "pro",
						message: message.text,
						phone: claim.phone,
						entityType: claim.entity_type,
						entityId: claim.entity_id,
						entityName: claim.name
					}, {
						workspaceId,
						userId,
						source: "task_sequence"
					})).providerMessageId;
				} catch (err) {
					if (err instanceof SendControlRefusedError && err.state !== "opted_out" && err.state !== "invalid_target") {
						if (((await rpc("sequence_auto_release", { p_log_id: claim.log_id }).then((r) => r, () => null))?.data)?.state === "released") {
							if (err.numberWide) {
								pausedUntil.current = new Date(refusalRetryAt(err.retryAt)).getTime();
								toast.warning("Mensagens da sequência à espera", { description: err.message });
							}
							refresh();
							return;
						}
					}
					await fail(err instanceof Error ? err.message : "Erro desconhecido.", true);
					refresh();
					return;
				}
				if ((await callSequenceRpcWithRetry(() => rpc("sequence_auto_finish", {
					p_log_id: claim.log_id,
					p_sent: true,
					p_provider_message_id: providerMessageId,
					p_body: message.text
				}))).error) toast.warning(`Mensagem enviada a ${name}, mas a sequência não ficou atualizada`, { description: "Conclua a tarefa à mão para a sequência avançar." });
				else toast.success(`Mensagem da sequência enviada a ${name}`);
				refresh();
			} catch {} finally {
				running.current = false;
			}
		};
		const first = window.setTimeout(tick, 15e3);
		const timer = window.setInterval(tick, CHECK_EVERY_MS$1);
		return () => {
			stopped = true;
			window.clearTimeout(first);
			window.clearInterval(timer);
		};
	}, [
		userId,
		workspaceId,
		isLoading,
		instanceError,
		workspaceClient,
		queryClient
	]);
	return null;
}
var REMINDER_BROWSER_STATE = "browser_state";
/** Antecedência de cada lembrete em relação ao início do agendamento. */
var REMINDER_OFFSET_MS = {
	reminder_24h: 864e5,
	reminder_2h: 72e5,
	reminder_1h: 36e5,
	reminder_15m: 9e5
};
/** Atraso máximo com que o lembrete ainda sai (o texto fala em «amanhã», «2 horas», «15 minutos»). */
var REMINDER_LATE_LIMIT_MS = {
	reminder_24h: 144e5,
	reminder_2h: 27e5,
	reminder_1h: 15e5,
	reminder_15m: 48e4
};
/** Estados do agendamento em que já não se lembra o cliente. */
var CLOSED_APPOINTMENT_STATUSES = /* @__PURE__ */ new Set([
	"cancelled",
	"completed",
	"no_show",
	"rescheduled"
]);
/** Diferença tolerada entre a hora gravada no lembrete e a hora atual do agendamento. */
var MOVED_TOLERANCE_MS = 6e4;
function isAppointmentReminderType(value) {
	return typeof value === "string" && value in REMINDER_OFFSET_MS;
}
/**
* Confirmação de uma marcação feita pelo cliente na página pública: fica em fila com a hora da
* marcação e sai assim que o anfitrião tiver o FastCRM aberto, desde que o agendamento ainda não
* tenha começado.
*/
var CONFIRMATION_TYPE = "confirmation";
/** Tipos que este envio trata; os restantes (seguimentos) pertencem a outros fluxos e não são tocados. */
var DISPATCHED_REMINDER_TYPES = [...Object.keys(REMINDER_OFFSET_MS), CONFIRMATION_TYPE];
function decideReminder(facts, now = /* @__PURE__ */ new Date()) {
	const isConfirmation = facts.reminderType === CONFIRMATION_TYPE;
	if (!isConfirmation && !isAppointmentReminderType(facts.reminderType)) return "unsupported";
	const due = new Date(facts.dueAt).getTime();
	const start = facts.appointmentStart ? new Date(facts.appointmentStart).getTime() : NaN;
	if (Number.isNaN(due)) return "unsupported";
	if (Number.isNaN(start)) return "appointment_closed";
	if (facts.appointmentStatus && CLOSED_APPOINTMENT_STATUSES.has(facts.appointmentStatus)) return "appointment_closed";
	if (isConfirmation) {
		if (due > now.getTime()) return "wait";
		if (now.getTime() >= start) return "expired";
		return isWithinSendingHours(now) ? "send" : "outside_hours";
	}
	const type = facts.reminderType;
	if (Math.abs(start - REMINDER_OFFSET_MS[type] - due) > MOVED_TOLERANCE_MS) return "appointment_moved";
	if (due > now.getTime()) return "wait";
	if (now.getTime() >= start) return "expired";
	if (now.getTime() - due > REMINDER_LATE_LIMIT_MS[type]) return "expired";
	return isWithinSendingHours(now) ? "send" : "outside_hours";
}
/** Motivo gravado no lembrete quando não é enviado. */
var REMINDER_SKIP_REASON = {
	expired: "Não enviado: a hora do lembrete passou sem o FastCRM aberto.",
	appointment_closed: "Não enviado: o agendamento foi cancelado, concluído ou remarcado.",
	appointment_moved: "Não enviado: a hora do agendamento foi alterada depois de o lembrete ser criado.",
	unsupported: "Não enviado: tipo de lembrete sem envio automático."
};
/** O contacto pediu para não ser contactado por WhatsApp: a mensagem não sai. */
var WhatsAppStoppedError = class extends Error {
	constructor() {
		super("O contacto pediu para não ser contactado por WhatsApp.");
		this.name = "WhatsAppStoppedError";
	}
};
/**
* Envia a confirmação ou um lembrete de um agendamento pela sessão do utilizador, pelo mesmo
* caminho de um envio feito à mão (`sendWhatsAppMessageNow`), depois de confirmar a oposição do
* contacto. Conversas sem ficha (nem contacto nem lead) seguem diretamente pela conversa.
*/
async function sendAppointmentWhatsApp(input) {
	if (await isWhatsAppStopped(input.workspaceId, input.phone)) throw new WhatsAppStoppedError();
	const entity = input.contactId ? {
		entityType: "contact",
		entityId: input.contactId
	} : input.leadId ? {
		entityType: "lead",
		entityId: input.leadId
	} : null;
	if (entity) return { providerMessageId: (await sendWhatsAppMessageNow({
		channel: "pro",
		message: input.message,
		phone: input.phone,
		entityType: entity.entityType,
		entityId: entity.entityId,
		entityName: input.contactName ?? null,
		conversationId: input.conversationId ?? null
	}, {
		workspaceId: input.workspaceId,
		userId: input.userId,
		source: input.source
	})).providerMessageId };
	const normalized = normalizeWhatsAppNumber(input.phone);
	if (!normalized) throw new Error("Número de telefone inválido");
	const text = input.message.trim();
	if (!text) throw new Error("Mensagem vazia");
	const { data, error } = await supabase.functions.invoke("whatsapp-pro-send", { body: {
		workspaceId: input.workspaceId,
		phone: `+${normalized}`,
		messageType: "text",
		text,
		conversationId: input.conversationId ?? null,
		metadata: { source: input.source }
	} });
	if (error) throw new Error(error.message || "Falha ao enviar pelo canal FastCRM");
	throwIfSendRefused(data);
	if (data?.error) throw new Error(String(data.error));
	return { providerMessageId: data?.providerMessageId ?? null };
}
var CHECK_EVERY_MS = 6e4;
var remindersTable = () => supabase.from("whatsapp_scheduled_reminders");
/** O servidor recusou o envio antes de falar com a Z-API: o lembrete não saiu e volta à fila até à hora indicada. */
async function holdForControl(row, err) {
	await remindersTable().update({
		status: "scheduled",
		attempts: row.attempts ?? 0,
		last_error: err.message.slice(0, 300),
		metadata: withControlHold(row.metadata ?? {}, err.state, refusalRetryAt(err.retryAt))
	}).eq("id", row.id).eq(`metadata->>${REMINDER_BROWSER_STATE}`, "sending");
}
/** Fecha o lembrete com o resultado; `browser_state` impede que volte a ser tentado sozinho. */
async function finish(row, patch, state) {
	await remindersTable().update({
		...patch,
		metadata: {
			...row.metadata ?? {},
			[REMINDER_BROWSER_STATE]: state,
			browser_finished_at: (/* @__PURE__ */ new Date()).toISOString()
		}
	}).eq("id", row.id);
}
/**
* Envia os lembretes WhatsApp dos agendamentos (criados em «Agendar interação» ou marcados pelo
* cliente na página pública, incluindo a confirmação dessa marcação), enquanto o dono dos lembretes
* tem o FastCRM aberto: usa a sessão dele e o mesmo caminho de um envio feito à mão. Cada
* lembrete é reservado antes de sair (uma só aba envia) e nunca é repetido sozinho depois de uma
* tentativa. Lembretes fora de tempo não são enviados (regras em `appointmentReminders.ts`).
*/
function AppointmentReminderDispatcher() {
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const queryClient = useQueryClient();
	const running = (0, import_react.useRef)(false);
	const userId = user?.id ?? null;
	const workspaceId = currentWorkspace?.id ?? null;
	(0, import_react.useEffect)(() => {
		if (!userId || !workspaceId) return;
		let stopped = false;
		const tick = async () => {
			if (running.current || stopped) return;
			running.current = true;
			try {
				const { data, error } = await remindersTable().select("id, appointment_id, conversation_id, contact_id, reminder_type, message_content, to_phone, due_at, attempts, metadata").eq("workspace_id", workspaceId).eq("created_by", userId).eq("channel", "whatsapp").eq("status", "scheduled").in("reminder_type", DISPATCHED_REMINDER_TYPES).filter(`metadata->>${REMINDER_BROWSER_STATE}`, "is", null).lte("due_at", (/* @__PURE__ */ new Date()).toISOString()).order("due_at", { ascending: true }).limit(10);
				if (error || !data?.length) return;
				const rows = data;
				const appointmentIds = [...new Set(rows.map((r) => r.appointment_id).filter((id) => !!id))];
				const appointments = /* @__PURE__ */ new Map();
				if (appointmentIds.length > 0) {
					const { data: events, error: eventsError } = await supabase.from("calendar_events").select("id, title, start_time, status, contact_id, lead_id").in("id", appointmentIds);
					if (eventsError) return;
					for (const event of events ?? []) appointments.set(event.id, event);
				}
				let touched = false;
				for (const row of rows) {
					if (stopped) break;
					const appointment = row.appointment_id ? appointments.get(row.appointment_id) ?? null : null;
					const decision = decideReminder({
						reminderType: row.reminder_type,
						dueAt: row.due_at,
						appointmentStart: appointment?.start_time ?? null,
						appointmentStatus: appointment?.status ?? null
					});
					if (decision === "wait" || decision === "outside_hours") continue;
					if (decision === "send" && controlHoldActive((row.metadata ?? {})["send_control"])) continue;
					touched = true;
					if (decision !== "send") {
						await finish(row, {
							status: decision === "appointment_closed" ? "cancelled" : "skipped",
							last_error: REMINDER_SKIP_REASON[decision]
						}, decision);
						continue;
					}
					if (!row.to_phone) {
						await finish(row, {
							status: "skipped",
							last_error: "Não enviado: o agendamento não tem telefone."
						}, "no_phone");
						continue;
					}
					const { data: claimed } = await remindersTable().update({
						status: "pending",
						attempts: (row.attempts ?? 0) + 1,
						metadata: {
							...row.metadata ?? {},
							[REMINDER_BROWSER_STATE]: "sending",
							browser_claimed_at: (/* @__PURE__ */ new Date()).toISOString()
						}
					}).eq("id", row.id).eq("status", "scheduled").filter(`metadata->>${REMINDER_BROWSER_STATE}`, "is", null).select("id");
					if (!claimed?.length) continue;
					const reserved = {
						...row,
						metadata: {
							...row.metadata ?? {},
							[REMINDER_BROWSER_STATE]: "sending"
						}
					};
					const label = appointment?.title || "agendamento";
					try {
						const result = await sendAppointmentWhatsApp({
							workspaceId,
							userId,
							phone: row.to_phone,
							message: row.message_content,
							contactId: appointment?.contact_id ?? row.contact_id,
							leadId: appointment?.lead_id ?? null,
							conversationId: row.conversation_id,
							source: "appointment_reminder"
						});
						await finish(reserved, {
							status: "sent",
							sent_at: (/* @__PURE__ */ new Date()).toISOString(),
							provider_message_id: result.providerMessageId,
							last_error: null
						}, "sent");
						if (row.reminder_type === "confirmation" && appointment) await supabase.from("calendar_events").update({ confirmation_sent_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", appointment.id);
						toast.success(`${row.reminder_type === "confirmation" ? "Confirmação enviada" : "Lembrete enviado"}: ${label}`);
					} catch (err) {
						if (err instanceof WhatsAppStoppedError) {
							await finish(reserved, {
								status: "cancelled",
								last_error: `Não enviado: ${err.message}`
							}, "stopped");
							toast.warning(`Lembrete não enviado: ${label}`, { description: err.message });
							continue;
						}
						if (err instanceof SendControlRefusedError && err.state === "opted_out") {
							await finish(reserved, {
								status: "cancelled",
								last_error: `Não enviado: ${err.message}`
							}, "stopped");
							toast.warning(`Lembrete não enviado: ${label}`, { description: err.message });
							continue;
						}
						if (err instanceof SendControlRefusedError && err.state !== "invalid_target") {
							await holdForControl(row, err);
							toast.warning(`Lembrete à espera: ${label}`, { description: err.message });
							continue;
						}
						const reason = err instanceof Error ? err.message : "Erro desconhecido";
						await finish(reserved, {
							status: "failed",
							last_error: reason.slice(0, 300)
						}, "failed");
						toast.error(`Lembrete não enviado: ${label}`, { description: reason });
					}
				}
				if (touched) [
					"whatsapp-reminders",
					"whatsapp-appointments",
					"entity-activities",
					"entity-timeline",
					"conversations",
					"messages"
				].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
			} catch {} finally {
				running.current = false;
			}
		};
		const first = window.setTimeout(tick, 8e3);
		const timer = window.setInterval(tick, CHECK_EVERY_MS);
		return () => {
			stopped = true;
			window.clearTimeout(first);
			window.clearInterval(timer);
		};
	}, [
		userId,
		workspaceId,
		queryClient
	]);
	return null;
}
function useActivationGoals() {
	return useQuery({
		queryKey: ["activation-goals"],
		queryFn: async () => {
			const { data, error } = await supabase.from("activation_goals").select("*").eq("is_active", true).order("display_order");
			if (error) throw error;
			return data || [];
		},
		staleTime: 3e5
	});
}
function useActivationProgress() {
	const { currentWorkspace } = useWorkspace();
	const wsId = currentWorkspace?.id;
	return useQuery({
		queryKey: ["activation-progress", wsId],
		queryFn: async () => {
			if (!wsId) return [];
			const { data, error } = await supabase.from("workspace_activation_progress").select("*").eq("workspace_id", wsId);
			if (error) throw error;
			return data || [];
		},
		enabled: !!wsId
	});
}
function useOnboardingState() {
	const { currentWorkspace } = useWorkspace();
	const queryClient = useQueryClient();
	const wsId = currentWorkspace?.id;
	const query = useQuery({
		queryKey: ["onboarding-state", wsId],
		queryFn: async () => {
			if (!wsId) return null;
			const { data, error } = await supabase.from("workspace_onboarding_state").select("*").eq("workspace_id", wsId).maybeSingle();
			if (error) throw error;
			if (!data) {
				const { data: created } = await supabase.from("workspace_onboarding_state").insert({ workspace_id: wsId }).select().maybeSingle();
				return created || null;
			}
			return data;
		},
		enabled: !!wsId
	});
	const update = useMutation({
		mutationFn: async (patch) => {
			if (!wsId) throw new Error("No workspace");
			const { error } = await supabase.from("workspace_onboarding_state").upsert({
				workspace_id: wsId,
				...patch,
				updated_at: (/* @__PURE__ */ new Date()).toISOString()
			}, { onConflict: "workspace_id" });
			if (error) throw error;
		},
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["onboarding-state", wsId] })
	});
	return {
		state: query.data,
		isLoading: query.isLoading,
		update
	};
}
function useMarkGoal() {
	const { currentWorkspace } = useWorkspace();
	const queryClient = useQueryClient();
	const wsId = currentWorkspace?.id;
	return useMutation({
		mutationFn: async ({ goalKey, source = "manual" }) => {
			if (!wsId) throw new Error("No workspace");
			const { error } = await supabase.rpc("mark_activation_goal", {
				_workspace_id: wsId,
				_goal_key: goalKey,
				_source: source
			});
			if (error) throw error;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["activation-progress", wsId] });
			queryClient.invalidateQueries({ queryKey: ["activation-score", wsId] });
		}
	});
}
function useActivationScore() {
	const { currentWorkspace } = useWorkspace();
	const wsId = currentWorkspace?.id;
	return useQuery({
		queryKey: ["activation-score", wsId],
		queryFn: async () => {
			if (!wsId) return null;
			const { data, error } = await supabase.rpc("compute_workspace_activation_score", { _workspace_id: wsId });
			if (error) throw error;
			return Array.isArray(data) ? data[0] : data;
		},
		enabled: !!wsId
	});
}
/**
* Deteta automaticamente metas concluídas com base em dados reais do workspace.
* Corre uma vez por sessão / mudança de workspace.
*/
function useActivationDetector() {
	const { currentWorkspace } = useWorkspace();
	const { data: progress } = useActivationProgress();
	const { data: businessContext } = useBusinessContext();
	const mark = useMarkGoal();
	const ranRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const wsId = currentWorkspace?.id;
		if (!wsId || !progress) return;
		if (ranRef.current === wsId) return;
		ranRef.current = wsId;
		const completed = new Set(progress.filter((p) => p.completed_at).map((p) => p.goal_key));
		const check = async (goalKey, predicate) => {
			if (completed.has(goalKey)) return;
			try {
				if (await predicate()) await mark.mutateAsync({
					goalKey,
					source: "auto"
				});
			} catch (e) {}
		};
		const countGte = async (table, min) => {
			const { count } = await supabase.from(table).select("id", {
				count: "exact",
				head: true
			}).eq("workspace_id", wsId);
			return (count ?? 0) >= min;
		};
		(async () => {
			await check("business_context", async () => !!businessContext?.business_description);
			await check("create_pipeline", () => countGte("pipelines", 1));
			await check("invite_member", async () => {
				const { count } = await supabase.from("workspace_members").select("user_id", {
					count: "exact",
					head: true
				}).eq("workspace_id", wsId);
				return (count ?? 0) >= 2;
			});
			await check("first_contact", () => countGte("contacts", 5));
			await check("first_company", () => countGte("companies", 1));
			await check("first_deal", () => countGte("deals", 1));
			await check("connect_whatsapp", async () => {
				const { count } = await supabase.from("whatsapp_zapi_connections").select("id", {
					count: "exact",
					head: true
				}).eq("workspace_id", wsId).eq("status", "connected");
				return (count ?? 0) >= 1;
			});
			await check("first_product", () => countGte("products", 1));
		})();
	}, [
		currentWorkspace?.id,
		progress,
		businessContext,
		mark
	]);
}
var STEPS = [
	{
		id: 1,
		title: "Conta-nos sobre o teu negócio",
		icon: Sparkles
	},
	{
		id: 2,
		title: "Define o teu pipeline",
		icon: Target
	},
	{
		id: 3,
		title: "Adiciona o primeiro contacto",
		icon: Users
	}
];
function ActivationWizard({ open, onOpenChange }) {
	const navigate = useNavigate$1();
	const { currentWorkspace } = useWorkspace();
	const { state, update } = useOnboardingState();
	const { upsert: upsertContext } = useBusinessContext();
	const mark = useMarkGoal();
	const [step, setStep] = (0, import_react.useState)(state?.wizard_step || 1);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [businessDescription, setBusinessDescription] = (0, import_react.useState)("");
	const [businessModel, setBusinessModel] = (0, import_react.useState)("");
	const [pipelineName, setPipelineName] = (0, import_react.useState)("Pipeline de Vendas");
	const [stages, setStages] = (0, import_react.useState)("Lead, Qualificado, Proposta, Negociação, Ganho");
	const [contactName, setContactName] = (0, import_react.useState)("");
	const [contactEmail, setContactEmail] = (0, import_react.useState)("");
	const skip = async () => {
		await update.mutateAsync({
			wizard_skipped: true,
			wizard_completed_at: (/* @__PURE__ */ new Date()).toISOString()
		});
		onOpenChange(false);
		toast.info("Podes completar o setup mais tarde a partir do widget de progresso.");
	};
	const next = async () => {
		setSaving(true);
		try {
			if (step === 1) {
				await upsertContext.mutateAsync({
					business_description: businessDescription,
					business_model: businessModel || null
				});
				await mark.mutateAsync({
					goalKey: "business_context",
					source: "manual"
				});
				await update.mutateAsync({ wizard_step: 2 });
				setStep(2);
			} else if (step === 2) {
				if (!currentWorkspace) throw new Error("Workspace não encontrado");
				const stageList = stages.split(",").map((s, idx) => ({
					name: s.trim(),
					order: idx
				}));
				const { data: pipeline, error } = await supabase.from("pipelines").insert({
					workspace_id: currentWorkspace.id,
					name: pipelineName
				}).select().single();
				if (error) throw error;
				if (pipeline) await supabase.from("pipeline_stages").insert(stageList.map((s) => ({
					pipeline_id: pipeline.id,
					name: s.name,
					position: s.order,
					workspace_id: currentWorkspace.id
				})));
				await mark.mutateAsync({
					goalKey: "create_pipeline",
					source: "manual"
				});
				await update.mutateAsync({ wizard_step: 3 });
				setStep(3);
			} else if (step === 3) {
				if (!currentWorkspace) throw new Error("Workspace não encontrado");
				if (contactName) await supabase.from("contacts").insert({
					workspace_id: currentWorkspace.id,
					name: contactName,
					email: contactEmail || null
				});
				await update.mutateAsync({
					wizard_completed_at: (/* @__PURE__ */ new Date()).toISOString(),
					wizard_step: 3
				});
				onOpenChange(false);
				toast.success("Boa! O teu workspace está pronto. Completa as restantes metas no widget.");
				navigate("/dashboard/onboarding");
			}
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Erro ao guardar");
		} finally {
			setSaving(false);
		}
	};
	const StepIcon = STEPS[step - 1].icon;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-w-2xl p-0 overflow-hidden gap-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-8 border-b",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between mb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "size-10 rounded-xl bg-primary/15 grid place-items-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StepIcon, { className: "size-5 text-primary" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-medium text-muted-foreground uppercase tracking-wider",
								children: [
									"Passo ",
									step,
									" de ",
									STEPS.length
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-xl font-semibold",
								children: STEPS[step - 1].title
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "ghost",
							size: "sm",
							onClick: skip,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4 mr-1" }), " Saltar"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						value: step / STEPS.length * 100,
						className: "h-1.5"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-8 space-y-5",
					children: [
						step === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "biz-desc",
								children: "Descreve o teu negócio em 1-2 frases"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								id: "biz-desc",
								value: businessDescription,
								onChange: (e) => setBusinessDescription(e.target.value),
								placeholder: "Ex: Vendemos software de gestão para clínicas dentárias em Portugal.",
								rows: 3,
								maxLength: 500
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "biz-model",
								children: "Modelo de negócio"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "biz-model",
								value: businessModel,
								onChange: (e) => setBusinessModel(e.target.value),
								placeholder: "Ex: SaaS B2B, Agência, E-commerce...",
								maxLength: 100
							})]
						})] }),
						step === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
								htmlFor: "pipe-name",
								children: "Nome do pipeline"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "pipe-name",
								value: pipelineName,
								onChange: (e) => setPipelineName(e.target.value),
								maxLength: 80
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
									htmlFor: "stages",
									children: "Estágios (separados por vírgula)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
									id: "stages",
									value: stages,
									onChange: (e) => setStages(e.target.value),
									rows: 3,
									placeholder: "Lead, Qualificado, Proposta, Negociação, Ganho"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "Podes ajustar mais tarde em /dashboard/pipelines."
								})
							]
						})] }),
						step === 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
									htmlFor: "contact-name",
									children: "Nome do contacto"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									id: "contact-name",
									value: contactName,
									onChange: (e) => setContactName(e.target.value),
									placeholder: "Ex: Maria Silva",
									maxLength: 120
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
									htmlFor: "contact-email",
									children: "Email (opcional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									id: "contact-email",
									type: "email",
									value: contactEmail,
									onChange: (e) => setContactEmail(e.target.value),
									placeholder: "maria@empresa.pt",
									maxLength: 200
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Podes saltar e importar centenas de contactos depois via CSV."
							})
						] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-8 py-5 border-t bg-muted/30 flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3 inline mr-1" }), " Auto-guardado"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: next,
						disabled: saving,
						className: "gap-2",
						children: [step === STEPS.length ? "Concluir" : "Próximo", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
					})]
				})
			]
		})
	});
}
var CATEGORY_LABELS = {
	setup_base: "Setup base",
	primeiros_dados: "Primeiros dados",
	comunicacao_automacao: "Comunicação & automação",
	comercio_checkout: "Comércio & checkout"
};
var HIDDEN_PATHS = [
	"/login",
	"/signup",
	"/auth",
	"/forgot-password",
	"/onboarding",
	"/",
	"/fastcrm",
	"/pricing",
	"/precos",
	"/changelog"
];
function ActivationWidget() {
	const navigate = useNavigate$1();
	const location = useLocation$1();
	const [open, setOpen] = (0, import_react.useState)(false);
	const { data: goals = [] } = useActivationGoals();
	const { data: progress = [] } = useActivationProgress();
	const { data: score } = useActivationScore();
	const { state, update } = useOnboardingState();
	useMarkGoal();
	const completedSet = (0, import_react.useMemo)(() => new Set(progress.filter((p) => p.completed_at).map((p) => p.goal_key)), [progress]);
	const pct = score?.score ?? 0;
	const done = score?.goals_completed ?? 0;
	const total = score?.goals_total ?? goals.length;
	const goalsByCategory = (0, import_react.useMemo)(() => {
		const groups = {};
		for (const g of goals) {
			if (!groups[g.category]) groups[g.category] = [];
			groups[g.category].push(g);
		}
		return groups;
	}, [goals]);
	if (HIDDEN_PATHS.some((p) => location.pathname === p || location.pathname.startsWith(p + "/")) || state?.widget_dismissed || pct >= 100 || !state?.wizard_completed_at) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		onClick: () => setOpen(true),
		className: cn("fixed bottom-6 right-6 z-40 group", "flex items-center gap-3 pl-2 pr-4 py-2 rounded-full", "bg-primary text-primary-foreground shadow-2xl shadow-primary/30", "hover:scale-105 active:scale-95 transition-transform"),
		"aria-label": "Abrir checklist de ativação",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative size-10 grid place-items-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
				className: "absolute inset-0 -rotate-90",
				viewBox: "0 0 40 40",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "20",
					cy: "20",
					r: "16",
					stroke: "currentColor",
					strokeOpacity: "0.25",
					strokeWidth: "3",
					fill: "none"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "20",
					cy: "20",
					r: "16",
					stroke: "currentColor",
					strokeWidth: "3",
					fill: "none",
					strokeDasharray: `${pct / 100 * 100.5} 100.5`,
					strokeLinecap: "round"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rocket, { className: "size-4" })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "text-left",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium opacity-80 leading-none",
				children: "Ativação"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm font-bold leading-tight",
				children: [Math.round(pct), "%"]
			})]
		})]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open,
		onOpenChange: setOpen,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full sm:max-w-md p-0 flex flex-col",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetHeader, {
					className: "p-6 border-b bg-gradient-to-br from-primary/10 to-transparent",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rocket, { className: "size-5 text-primary" }), "Configura o teu workspace"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetDescription, { children: [
							done,
							" de ",
							total,
							" metas concluídas • Score ",
							Math.round(pct),
							"%"
						] })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex gap-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								size: "icon",
								onClick: () => {
									update.mutate({ widget_dismissed: true });
									setOpen(false);
								},
								title: "Esconder permanentemente",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						value: pct,
						className: "h-2 mt-3"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 overflow-y-auto px-6 py-4 space-y-6",
					children: Object.keys(goalsByCategory).map((cat) => {
						const list = goalsByCategory[cat];
						const catDone = list.filter((g) => completedSet.has(g.goal_key)).length;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between mb-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "text-sm font-semibold",
								children: CATEGORY_LABELS[cat]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
								variant: "secondary",
								className: "text-xs",
								children: [
									catDone,
									"/",
									list.length
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "space-y-2",
							children: list.map((g) => {
								const isDone = completedSet.has(g.goal_key);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => {
										if (g.cta_route) {
											navigate(g.cta_route);
											setOpen(false);
										}
									},
									className: cn("w-full text-left p-3 rounded-lg border transition-colors", "hover:bg-accent/50 hover:border-primary/40", isDone && "bg-primary/5 border-primary/30"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: cn("size-5 rounded-full grid place-items-center mt-0.5 shrink-0", isDone ? "bg-primary text-primary-foreground" : "border-2 border-muted-foreground/30"),
												children: isDone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex-1 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: cn("text-sm font-medium", isDone && "line-through text-muted-foreground"),
													children: g.title
												}), g.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-muted-foreground mt-0.5",
													children: g.description
												})]
											}),
											!isDone && g.cta_route && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-4 text-muted-foreground shrink-0 mt-1" })
										]
									})
								}) }, g.id);
							})
						})] }, cat);
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-4 border-t bg-muted/20",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						className: "w-full",
						onClick: () => {
							navigate("/dashboard/onboarding");
							setOpen(false);
						},
						children: "Abrir centro de configuração"
					})
				})
			]
		})
	})] });
}
/**
* Provider único que monta wizard inicial + widget flutuante.
* Deve ficar dentro de WorkspaceProvider.
*/
function ActivationProvider() {
	const { user } = useAuth();
	const { currentWorkspace, isSuperAdmin } = useWorkspace();
	const { state, isLoading } = useOnboardingState();
	const [wizardOpen, setWizardOpen] = (0, import_react.useState)(false);
	useActivationDetector();
	(0, import_react.useEffect)(() => {
		if (!user || !currentWorkspace || isSuperAdmin || isLoading || !state) return;
		if (!state.wizard_completed_at && !state.wizard_skipped) {
			const t = setTimeout(() => setWizardOpen(true), 800);
			return () => clearTimeout(t);
		}
	}, [
		user,
		currentWorkspace,
		isSuperAdmin,
		state,
		isLoading
	]);
	if (!user || !currentWorkspace || isSuperAdmin) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivationWizard, {
		open: wizardOpen,
		onOpenChange: setWizardOpen
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivationWidget, {})] });
}
async function fetchPresentation(moduleSlug, tier, lang) {
	const { data: primary } = await supabase.from("module_presentations").select("*").eq("module_slug", moduleSlug).eq("tier", tier).eq("lang", lang).eq("is_active", true).maybeSingle();
	if (primary) return primary;
	const { data: fallback } = await supabase.from("module_presentations").select("*").eq("module_slug", moduleSlug).eq("tier", tier).eq("lang", "pt").eq("is_active", true).maybeSingle();
	return fallback ?? null;
}
function useModuleOnboarding(moduleSlug, tier = "welcome") {
	const { user } = useAuth();
	const { currentWorkspace, isSuperAdmin } = useWorkspace();
	const queryClient = useQueryClient();
	const lang = (instance.language || "pt").split("-")[0];
	const presentationQuery = useQuery({
		queryKey: [
			"module-presentation",
			moduleSlug,
			tier,
			lang
		],
		queryFn: () => fetchPresentation(moduleSlug, tier, lang),
		enabled: !!moduleSlug,
		staleTime: 3e5
	});
	const presentation = presentationQuery.data;
	const slidesQuery = useQuery({
		queryKey: [
			"module-onboarding-slides",
			moduleSlug,
			lang,
			presentation?.id ?? null
		],
		queryFn: async () => {
			if (presentation?.id) {
				const { data } = await supabase.from("module_onboarding_presentations").select("*").eq("presentation_id", presentation.id).eq("is_active", true).order("slide_order", { ascending: true });
				if (data && data.length) return data;
			}
			const { data: primary } = await supabase.from("module_onboarding_presentations").select("*").eq("module_slug", moduleSlug).eq("lang", lang).is("presentation_id", null).eq("is_active", true).order("slide_order", { ascending: true });
			if (primary && primary.length > 0) return primary;
			const { data: fb } = await supabase.from("module_onboarding_presentations").select("*").eq("module_slug", moduleSlug).eq("lang", "pt").is("presentation_id", null).eq("is_active", true).order("slide_order", { ascending: true });
			return fb ?? [];
		},
		enabled: !!moduleSlug && !presentationQuery.isLoading,
		staleTime: 3e5
	});
	const quizQuery = useQuery({
		queryKey: ["module-quiz", presentation?.id ?? null],
		queryFn: async () => {
			if (!presentation?.id) return [];
			const { data } = await supabase.from("module_quizzes").select("*").eq("presentation_id", presentation.id).eq("is_active", true).order("order_index", { ascending: true });
			return (data ?? []).map((q) => ({
				...q,
				options: Array.isArray(q.options) ? q.options : []
			}));
		},
		enabled: !!presentation?.id,
		staleTime: 3e5
	});
	const completionQuery = useQuery({
		queryKey: [
			"module-onboarding-completion",
			moduleSlug,
			user?.id,
			currentWorkspace?.id
		],
		queryFn: async () => {
			if (!user?.id || !currentWorkspace?.id) return null;
			const { data } = await supabase.from("module_onboarding_completions").select("*").eq("user_id", user.id).eq("workspace_id", currentWorkspace.id).eq("module_slug", moduleSlug).maybeSingle();
			return data;
		},
		enabled: !!user?.id && !!currentWorkspace?.id && !!moduleSlug,
		staleTime: 6e4
	});
	const lastQuizAttemptQuery = useQuery({
		queryKey: [
			"module-quiz-attempt",
			presentation?.id,
			user?.id,
			currentWorkspace?.id
		],
		queryFn: async () => {
			if (!presentation?.id || !user?.id || !currentWorkspace?.id) return null;
			const { data } = await supabase.from("module_quiz_attempts").select("*").eq("user_id", user.id).eq("workspace_id", currentWorkspace.id).eq("presentation_id", presentation.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
			return data;
		},
		enabled: !!presentation?.id && !!user?.id && !!currentWorkspace?.id,
		staleTime: 3e4
	});
	const completeMutation = useMutation({
		mutationFn: async (payload) => {
			if (!user?.id || !currentWorkspace?.id) throw new Error("Sessão inválida");
			const { error } = await supabase.from("module_onboarding_completions").insert({
				workspace_id: currentWorkspace.id,
				user_id: user.id,
				module_slug: moduleSlug,
				slides_viewed: payload.slidesViewed,
				total_slides: payload.totalSlides,
				duration_seconds: payload.durationSeconds,
				skipped: payload.skipped ?? false
			});
			if (error && !error.message.includes("duplicate")) throw error;
			if (presentation?.xp_reward) await supabase.rpc("award_xp", {
				_user_id: user.id,
				_workspace_id: currentWorkspace.id,
				_event_type: "module_completed",
				_xp_amount: presentation.xp_reward,
				_reference_id: presentation.id,
				_reference_type: "presentation",
				_metadata: {
					module_slug: moduleSlug,
					tier
				}
			});
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["module-onboarding-completion", moduleSlug] });
			queryClient.invalidateQueries({ queryKey: ["user-progression"] });
		}
	});
	const submitQuizMutation = useMutation({
		mutationFn: async (answers) => {
			if (!presentation?.id || !currentWorkspace?.id) throw new Error("Apresentação ou workspace inválido");
			const { data, error } = await supabase.rpc("submit_quiz_attempt", {
				_presentation_id: presentation.id,
				_workspace_id: currentWorkspace.id,
				_answers: answers
			});
			if (error) throw error;
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["module-quiz-attempt"] });
			queryClient.invalidateQueries({ queryKey: ["user-progression"] });
		}
	});
	const slides = slidesQuery.data ?? [];
	const quiz = quizQuery.data ?? [];
	const hasPresentation = slides.length > 0;
	const hasQuiz = quiz.length > 0;
	const lastAttempt = lastQuizAttemptQuery.data;
	const quizPassed = !!lastAttempt?.passed;
	const isCompleted = !!completionQuery.data && (!hasQuiz || quizPassed);
	return {
		presentation,
		slides,
		quiz,
		hasPresentation,
		hasQuiz,
		isCompleted,
		quizPassed,
		lastAttempt,
		isLoading: presentationQuery.isLoading || slidesQuery.isLoading || completionQuery.isLoading || quizQuery.isLoading,
		requiresOnboarding: hasPresentation && !isCompleted && !isSuperAdmin,
		completeMutation,
		submitQuizMutation,
		isSuperAdmin
	};
}
function ModuleQuiz({ questions, minScorePercent, xpReward, isSubmitting, onSubmit, onPassed, onRetry }) {
	const [index, setIndex] = (0, import_react.useState)(0);
	const [answers, setAnswers] = (0, import_react.useState)(() => Array(questions.length).fill(-1));
	const [result, setResult] = (0, import_react.useState)(null);
	const total = questions.length;
	const q = questions[index];
	const isLast = index === total - 1;
	const allAnswered = answers.every((a) => a >= 0);
	const setAnswer = (optIdx) => {
		setAnswers((prev) => {
			const next = [...prev];
			next[index] = optIdx;
			return next;
		});
	};
	const submit = async () => {
		const r = await onSubmit(answers);
		setResult(r);
		if (r?.passed) setTimeout(onPassed, 2500);
	};
	const restart = () => {
		setAnswers(Array(questions.length).fill(-1));
		setIndex(0);
		setResult(null);
		onRetry();
	};
	if (result) {
		const passed = result.passed;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex-1 flex items-center justify-center p-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "max-w-lg w-full p-8 text-center space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: cn("mx-auto w-20 h-20 rounded-full flex items-center justify-center", passed ? "bg-emerald-500/10" : "bg-destructive/10"),
						children: passed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-10 h-10 text-emerald-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-10 h-10 text-destructive" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-2xl font-bold text-foreground",
								children: passed ? "Parabéns!" : "Quase lá"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-muted-foreground",
								children: [
									"Acertaste ",
									result.correct_answers,
									" de ",
									result.total_questions,
									" (",
									result.score_percent,
									"%)"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm text-muted-foreground",
								children: ["Pontuação mínima: ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [minScorePercent, "%"] })]
							})
						]
					}),
					passed && result.xp_awarded > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 rounded-lg bg-primary/5 border border-primary/20",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-center gap-2 text-primary font-semibold",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-5 h-5" }),
								"+",
								result.xp_awarded,
								" XP"
							]
						}), result.progression?.leveled_up && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm mt-1 text-emerald-600 dark:text-emerald-400 font-medium",
							children: [
								"🎉 Subiste para o nível ",
								result.progression.current_level,
								"!"
							]
						})]
					}),
					!passed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: restart,
						className: "w-full",
						size: "lg",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-4 h-4 mr-2" }), "Rever apresentação e tentar novamente"]
					}),
					passed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "A libertar acesso ao módulo..."
					})
				]
			})
		});
	}
	if (!q) return null;
	const progressPct = (index + 1) / total * 100;
	const selected = answers[index];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col flex-1",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-6 py-3 border-b border-border bg-muted/30",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between mb-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs font-medium text-muted-foreground uppercase tracking-wider",
						children: [
							"Quiz · Pergunta ",
							index + 1,
							" de ",
							total
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs text-muted-foreground",
						children: [
							"Mínimo ",
							minScorePercent,
							"% para passar · +",
							xpReward,
							" XP"
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
					value: progressPct,
					className: "h-1.5"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex-1 overflow-auto flex items-center justify-center p-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "max-w-2xl w-full p-8 space-y-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-xl md:text-2xl font-semibold text-foreground leading-snug",
						children: q.question
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2.5",
						children: q.options.map((opt, i) => {
							const isSelected = selected === i;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => setAnswer(i),
								disabled: isSubmitting,
								className: cn("w-full text-left p-4 rounded-lg border-2 transition-all flex items-center gap-3", isSelected ? "border-primary bg-primary/5 text-foreground" : "border-border hover:border-primary/40 hover:bg-muted/50 text-foreground"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: cn("w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0", isSelected ? "border-primary bg-primary" : "border-muted-foreground/30"),
									children: isSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-primary-foreground" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm md:text-base",
									children: opt
								})]
							}, i);
						})
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-t border-border px-6 py-4 flex items-center justify-between",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setIndex((i) => Math.max(0, i - 1)),
						disabled: index === 0 || isSubmitting,
						children: "Anterior"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-1.5",
						children: questions.map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("h-2 rounded-full transition-all", i === index ? "w-8 bg-primary" : answers[i] >= 0 ? "w-2 bg-primary/50" : "w-2 bg-muted") }, i))
					}),
					isLast ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: submit,
						disabled: !allAnswered || isSubmitting,
						children: [isSubmitting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 mr-2 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 mr-2" }), "Submeter"]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => setIndex((i) => Math.min(total - 1, i + 1)),
						disabled: selected < 0,
						children: "Seguinte"
					})
				]
			})
		]
	});
}
var fastcrm_logo_default = "/assets/fastcrm-logo-CR3UgbWb.png";
var fastcrm_mark_default = "/assets/fastcrm-mark-DsOAefKF.png";
function ModulePresentationViewer({ moduleName, slides, quiz = [], minScorePercent = 70, xpReward = 50, allowLiveMode = true, onComplete, onSubmitQuiz, onClose, reviewMode = false, isSuperAdmin = false, isSubmitting = false, isQuizSubmitting = false }) {
	const { currentWorkspace } = useWorkspace();
	const [phase, setPhase] = (0, import_react.useState)("slides");
	const [index, setIndex] = (0, import_react.useState)(0);
	const [secondsOnSlide, setSecondsOnSlide] = (0, import_react.useState)(0);
	const [liveMode, setLiveMode] = (0, import_react.useState)(false);
	const startedAtRef = (0, import_react.useRef)(Date.now());
	const viewedRef = (0, import_react.useRef)(/* @__PURE__ */ new Set([0]));
	const total = slides.length;
	const slide = slides[index];
	const isLast = index === total - 1;
	const minDuration = slide?.min_duration_seconds ?? 3;
	const canAdvance = reviewMode || liveMode || secondsOnSlide >= minDuration;
	const hasQuiz = quiz.length > 0;
	(0, import_react.useEffect)(() => {
		setSecondsOnSlide(0);
		viewedRef.current.add(index);
		const timer = setInterval(() => setSecondsOnSlide((s) => s + 1), 1e3);
		return () => clearInterval(timer);
	}, [index]);
	(0, import_react.useEffect)(() => {
		if (phase !== "slides") return;
		const handler = (e) => {
			if (e.key === "ArrowRight" || e.key === " ") {
				e.preventDefault();
				goNext();
			} else if (e.key === "ArrowLeft") {
				e.preventDefault();
				goPrev();
			} else if (e.key === "Escape" && (reviewMode || liveMode)) onClose?.();
			else if (e.key === "f" || e.key === "F") toggleFullscreen();
		};
		window.addEventListener("keydown", handler);
		return () => window.removeEventListener("keydown", handler);
	}, [
		phase,
		index,
		canAdvance,
		isLast,
		reviewMode,
		liveMode
	]);
	const toggleFullscreen = () => {
		if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
		else document.exitFullscreen?.().catch(() => {});
	};
	const goNext = () => {
		if (!canAdvance) return;
		if (isLast) handleSlidesEnd();
		else setIndex((i) => Math.min(i + 1, total - 1));
	};
	const goPrev = () => setIndex((i) => Math.max(i - 1, 0));
	const handleSlidesEnd = async () => {
		if (reviewMode || liveMode) {
			onClose?.();
			return;
		}
		const durationSeconds = Math.round((Date.now() - startedAtRef.current) / 1e3);
		try {
			await onComplete({
				slidesViewed: viewedRef.current.size,
				totalSlides: total,
				durationSeconds,
				skipped: false
			});
		} catch {
			return;
		}
		if (hasQuiz) setPhase("quiz");
		else {
			setPhase("done");
			onClose?.();
		}
	};
	const handleSkip = async () => {
		const durationSeconds = Math.round((Date.now() - startedAtRef.current) / 1e3);
		await onComplete({
			slidesViewed: viewedRef.current.size,
			totalSlides: total,
			durationSeconds,
			skipped: true
		});
		onClose?.();
	};
	const progressPct = (0, import_react.useMemo)(() => (index + 1) / Math.max(total, 1) * 100, [index, total]);
	if (!slide) return null;
	if (phase === "quiz" && onSubmitQuiz) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("fixed inset-0 z-[100] flex flex-col", liveMode ? "bg-background" : "bg-background/95 backdrop-blur-xs"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CoBrandedHeader, {
			moduleName,
			subtitle: "Quiz final",
			workspaceName: currentWorkspace?.name,
			workspaceLogo: currentWorkspace?.logo_url,
			liveMode: false
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModuleQuiz, {
			questions: quiz,
			minScorePercent,
			xpReward,
			isSubmitting: isQuizSubmitting,
			onSubmit: async (answers) => {
				try {
					return await onSubmitQuiz(answers);
				} catch {
					return null;
				}
			},
			onPassed: () => onClose?.(),
			onRetry: () => {
				setPhase("slides");
				setIndex(0);
				startedAtRef.current = Date.now();
				viewedRef.current = /* @__PURE__ */ new Set([0]);
			}
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("fixed inset-0 z-[100] flex flex-col", liveMode ? "bg-background" : "bg-background/95 backdrop-blur-xs"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CoBrandedHeader, {
				moduleName,
				subtitle: liveMode ? "Apresentação ao vivo" : reviewMode ? "Guia do módulo" : "Bem-vindo",
				workspaceName: currentWorkspace?.name,
				workspaceLogo: currentWorkspace?.logo_url,
				liveMode,
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-sm text-muted-foreground",
							children: [
								index + 1,
								" / ",
								total
							]
						}),
						allowLiveMode && (reviewMode || isSuperAdmin) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "ghost",
							size: "sm",
							onClick: () => {
								setLiveMode((v) => !v);
								if (!liveMode) toggleFullscreen();
							},
							title: "Modo apresentação ao vivo (F)",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Presentation, { className: "w-4 h-4 mr-1" }), liveMode ? "Sair" : "Live"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "icon",
							onClick: toggleFullscreen,
							title: "Ecrã inteiro (F)",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-4 h-4" })
						}),
						(reviewMode || liveMode || isSuperAdmin) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "ghost",
							size: "sm",
							onClick: () => reviewMode || liveMode ? onClose?.() : handleSkip(),
							disabled: isSubmitting,
							children: [reviewMode || liveMode ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4 mr-1" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, { className: "w-4 h-4 mr-1" }), reviewMode || liveMode ? "Fechar" : "Saltar"]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
				value: progressPct,
				className: "h-1 rounded-none"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex-1 overflow-auto flex items-center justify-center p-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: cn("w-full p-8 md:p-12 space-y-6 shadow-lg", liveMode ? "max-w-5xl" : "max-w-3xl"),
					children: [
						slide.image_url && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-lg overflow-hidden bg-muted aspect-video",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: slide.image_url,
								alt: slide.heading,
								className: "w-full h-full object-cover"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: cn("font-bold text-foreground", liveMode ? "text-3xl md:text-5xl" : "text-2xl md:text-3xl"),
								children: slide.heading
							}), slide.body && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: cn("text-muted-foreground leading-relaxed", liveMode ? "text-lg md:text-xl" : "text-base md:text-lg"),
								children: slide.body
							})]
						}),
						Array.isArray(slide.bullets) && slide.bullets.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "space-y-2.5",
							children: slide.bullets.map((b, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex items-start gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: cn("text-primary mt-0.5 shrink-0", liveMode ? "w-6 h-6" : "w-5 h-5") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: cn("text-foreground", liveMode ? "text-lg" : ""),
									children: b
								})]
							}, i))
						}),
						!canAdvance && !reviewMode && !liveMode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground italic",
							children: [
								"A ler... (",
								Math.max(0, minDuration - secondsOnSlide),
								"s)"
							]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-t border-border px-6 py-4 flex items-center justify-between",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						onClick: goPrev,
						disabled: index === 0 || isSubmitting,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "w-4 h-4 mr-1" }), " Anterior"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-1.5",
						children: slides.map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setIndex(i),
							className: `h-2 rounded-full transition-all ${i === index ? "w-8 bg-primary" : "w-2 bg-muted hover:bg-muted-foreground/30"}`,
							"aria-label": `Ir para slide ${i + 1}`
						}, i))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: goNext,
						disabled: !canAdvance || isSubmitting,
						children: [
							isSubmitting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 mr-1 animate-spin" }) : isLast ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 mr-1" }) : null,
							isLast ? hasQuiz && !reviewMode && !liveMode ? "Avançar para Quiz" : slide.cta_label || "Concluir" : "Seguinte",
							!isLast && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4 ml-1" })
						]
					})
				]
			})
		]
	});
}
function CoBrandedHeader({ moduleName, subtitle, workspaceName, workspaceLogo, liveMode, right }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("flex items-center justify-between px-6 py-4 border-b border-border", liveMode ? "bg-card" : ""),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: fastcrm_mark_default,
						alt: "FastCRM",
						className: "h-7 w-auto"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: fastcrm_logo_default,
						alt: "FastCRM",
						className: "h-5 w-auto hidden sm:block opacity-80"
					})]
				}),
				workspaceName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-8 w-px bg-border" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [workspaceLogo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: workspaceLogo,
						alt: workspaceName,
						className: "h-7 w-7 rounded-xs object-cover"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-7 w-7 rounded-xs bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center",
						children: workspaceName.slice(0, 2).toUpperCase()
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm font-medium text-foreground hidden md:block",
						children: workspaceName
					})]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden lg:block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs uppercase tracking-wider text-muted-foreground",
						children: subtitle
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-semibold text-foreground -mt-0.5",
						children: moduleName
					})]
				})
			]
		}), right]
	});
}
var RULES = [
	{
		test: /^\/dashboard\/contacts/,
		slug: "contacts",
		name: "Contactos"
	},
	{
		test: /^\/dashboard\/leads/,
		slug: "leads",
		name: "Leads"
	},
	{
		test: /^\/dashboard\/opportunities|^\/dashboard\/pipeline/,
		slug: "pipeline",
		name: "Pipeline"
	},
	{
		test: /^\/dashboard\/deals/,
		slug: "deals",
		name: "Negócios"
	},
	{
		test: /^\/dashboard\/clients/,
		slug: "clients",
		name: "Clientes"
	},
	{
		test: /^\/dashboard\/proposals/,
		slug: "proposals",
		name: "Propostas"
	},
	{
		test: /^\/dashboard\/tasks/,
		slug: "tasks",
		name: "Tarefas"
	},
	{
		test: /^\/dashboard\/calendar|^\/dashboard\/agenda/,
		slug: "calendar",
		name: "Calendário"
	},
	{
		test: /^\/dashboard\/inbox/,
		slug: "inbox",
		name: "Inbox"
	},
	{
		test: /^\/dashboard\/email-marketing|^\/dashboard\/campaigns/,
		slug: "email-marketing",
		name: "Email Marketing"
	},
	{
		test: /^\/dashboard\/whatsapp/,
		slug: "whatsapp",
		name: "WhatsApp"
	},
	{
		test: /^\/dashboard\/sms/,
		slug: "sms",
		name: "SMS"
	},
	{
		test: /^\/dashboard\/products|^\/dashboard\/catalog/,
		slug: "products",
		name: "Produtos"
	},
	{
		test: /^\/dashboard\/orders/,
		slug: "orders",
		name: "Encomendas"
	},
	{
		test: /^\/dashboard\/invoices/,
		slug: "invoices",
		name: "Faturas"
	},
	{
		test: /^\/dashboard\/store/,
		slug: "store",
		name: "Loja"
	},
	{
		test: /^\/dashboard\/checkout/,
		slug: "checkout",
		name: "Checkout"
	},
	{
		test: /^\/dashboard\/automations/,
		slug: "automations",
		name: "Automações"
	},
	{
		test: /^\/dashboard\/reports/,
		slug: "reports",
		name: "Relatórios"
	},
	{
		test: /^\/dashboard\/intelligence/,
		slug: "intelligence",
		name: "Intelligence"
	},
	{
		test: /^\/dashboard\/team/,
		slug: "team",
		name: "Equipa"
	},
	{
		test: /^\/dashboard\/hr/,
		slug: "hr",
		name: "RH"
	},
	{
		test: /^\/dashboard\/security/,
		slug: "security",
		name: "Segurança"
	},
	{
		test: /^\/dashboard\/knowledge/,
		slug: "knowledge-base",
		name: "Base de Conhecimento"
	},
	{
		test: /^\/dashboard\/ai/,
		slug: "ai",
		name: "IA"
	},
	{
		test: /^\/dashboard\/?$/,
		slug: "dashboard",
		name: "Dashboard"
	}
];
function resolveModuleFromPath(pathname) {
	for (const r of RULES) if (r.test.test(pathname)) return {
		slug: r.slug,
		name: r.name
	};
	const m = pathname.match(/^\/dashboard\/([^/?#]+)/);
	if (m) {
		const slug = m[1].toLowerCase();
		return {
			slug,
			name: slug.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
		};
	}
	return null;
}
function isInputFocused() {
	const el = document.activeElement;
	if (!el) return false;
	const tag = el.tagName.toLowerCase();
	if (tag === "input" || tag === "textarea" || tag === "select") return true;
	if (el.isContentEditable) return true;
	return false;
}
/**
* Global keyboard shortcut to open the onboarding guide for the current module.
*
* Shortcut: Shift+G  (does not conflict with the existing G→D / G→C sequential nav)
* Behaviour: resolves the current route → moduleSlug, opens the welcome-tier
* presentation in review mode. If no guide exists, shows a toast.
*/
function OnboardingShortcutProvider() {
	const location = useLocation$1();
	const [tier, setTier] = (0, import_react.useState)(null);
	const [resolved, setResolved] = (0, import_react.useState)(null);
	const open = (0, import_react.useCallback)(() => {
		const r = resolveModuleFromPath(location.pathname);
		if (!r) {
			toast.info("Sem guia disponível para esta página");
			return;
		}
		setResolved(r);
		setTier("welcome");
	}, [location.pathname]);
	(0, import_react.useEffect)(() => {
		const handler = (e) => {
			if (e.metaKey || e.ctrlKey || e.altKey) return;
			if (isInputFocused()) return;
			if (e.shiftKey && (e.key === "G" || e.key === "g")) {
				e.preventDefault();
				open();
			}
		};
		window.addEventListener("keydown", handler);
		return () => window.removeEventListener("keydown", handler);
	}, [open]);
	if (!tier || !resolved) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutViewer, {
		moduleSlug: resolved.slug,
		moduleName: resolved.name,
		tier,
		onClose: () => {
			setTier(null);
			setResolved(null);
		}
	});
}
function ShortcutViewer({ moduleSlug, moduleName, tier, onClose }) {
	const { presentation, slides, quiz, hasPresentation, isLoading } = useModuleOnboarding(moduleSlug, tier);
	(0, import_react.useEffect)(() => {
		if (!isLoading && !hasPresentation) {
			toast.info(`Sem guia disponível para ${moduleName}`);
			onClose();
		}
	}, [
		isLoading,
		hasPresentation,
		moduleName,
		onClose
	]);
	if (isLoading || !hasPresentation) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModulePresentationViewer, {
		moduleName,
		slides,
		quiz,
		minScorePercent: presentation?.min_score_percent ?? 70,
		xpReward: presentation?.xp_reward ?? 50,
		allowLiveMode: presentation?.allow_live_mode ?? true,
		reviewMode: true,
		onComplete: async () => {},
		onClose
	});
}
var PageLoader = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: "flex items-center justify-center min-h-screen",
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "animate-spin rounded-full h-8 w-8 border-b-2 border-primary" })
});
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivityProfileProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceInstanceProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubscriptionProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(EnrichmentProcessorProvider, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
			fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageLoader, {}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet$1, {})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EnrichmentFloatingIndicator, {}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScheduledWhatsAppDispatcher, {}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SequenceAutoDispatcher, {}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppointmentReminderDispatcher, {}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivationProvider, {}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OnboardingShortcutProvider, {}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GDPRBanner, {})
	] }) }) }) }) }) });
}
//#endregion
export { RouteComponent as component };
