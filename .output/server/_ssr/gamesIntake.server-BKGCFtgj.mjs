import { a as stringType, i as objectType, n as enumType, o as unionType, r as numberType, s as ZodIssueCode, t as booleanType } from "../_libs/zod.mjs";
import { normalizeEmail, normalizePhone, verifyAcademySignature } from "./leadIntake.server-DfHgZ1Gv.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/gamesIntake.server-BKGCFtgj.js
/** Tabelas com lead_id que também têm contact_id e company_id. */
var TABLES_WITH_BOTH_IDS = [
	"conversations",
	"crm_activities",
	"calendar_events",
	"meetings",
	"opportunities",
	"invoices",
	"form_submissions",
	"client_entitlements",
	"client_requirements",
	"fastcrm_proposals",
	"cloudtalk_calls"
];
/** Tabelas com lead_id que só têm contact_id (só migram para contacto). */
var TABLES_CONTACT_ONLY = [
	"conversation_followups",
	"conversation_journey",
	"conversation_sessions",
	"conversation_signals",
	"lead_behavior_signals",
	"product_signals",
	"template_usage_events",
	"inbox_action_logs",
	"inbox_smart_alerts",
	"marketing_recipients",
	"marketing_subscriptions",
	"voice_call_logs"
];
function leadHistoryMigrations(leadId, targetId, target) {
	const idColumn = target === "contact" ? "contact_id" : "company_id";
	const ops = [];
	for (const table of TABLES_WITH_BOTH_IDS) ops.push({
		table,
		match: { lead_id: leadId },
		update: { [idColumn]: targetId }
	});
	if (target === "contact") for (const table of TABLES_CONTACT_ONLY) ops.push({
		table,
		match: { lead_id: leadId },
		update: { contact_id: targetId }
	});
	ops.push({
		table: "entity_notes",
		match: {
			entity_type: "lead",
			entity_id: leadId
		},
		update: {
			entity_type: target,
			entity_id: targetId
		}
	});
	ops.push({
		table: "entity_activities",
		match: {
			entity_type: "lead",
			entity_id: leadId
		},
		update: {
			entity_type: target,
			entity_id: targetId
		}
	});
	ops.push({
		table: "crm_activities",
		match: { lead_id: leadId },
		update: {
			entity_type: target,
			entity_id: targetId
		}
	});
	ops.push({
		table: "tasks",
		match: {
			related_type: "lead",
			related_id: leadId
		},
		update: {
			related_type: target,
			related_id: targetId
		}
	});
	return ops;
}
var GAMES_WORKSPACE_ID = "0d2701a5-e5dd-4f0d-be64-77742c6df661";
var GAMES_SOURCE = "PARE Games";
var GAMES_BASE_TAG = "PARE Games";
var GAMES_CUSTOMER_TAG = "pare-games-cliente";
var GAMES_REFUND_TAG = "pare-games-reembolso";
var GAMES_REFUND_REASON = "Reembolso PARE Games";
var GAMES_NO_CONSENT_NOTE = "PARE Games: sem autorização para marketing (email e WhatsApp).";
var GAMES_CONSENT_SOURCE = "PARE Games: consentimento de marketing";
var GAMES_EVENTS = [
	"lead_created",
	"account_created",
	"game_started",
	"free_limit_reached",
	"game_finished",
	"purchase_paid",
	"purchase_refunded",
	"coupon_redeemed"
];
var EVENT_LABELS = {
	lead_created: "Desafio grátis",
	account_created: "Conta criada",
	game_started: "Jogo iniciado",
	free_limit_reached: "Limite grátis atingido",
	game_finished: "Jogo terminado",
	purchase_paid: "Compra paga",
	purchase_refunded: "Compra reembolsada",
	coupon_redeemed: "Cupão usado"
};
var CLAIM_STALE_MS = 12e4;
var EVENTS_TABLE = "games_intake_events";
var WS = GAMES_WORKSPACE_ID;
var optText = (max) => stringType().trim().max(max).optional().nullable();
var optDate = stringType().datetime({ offset: true }).optional().nullable();
var GamesIntakeSchema = objectType({
	external_id: stringType().trim().min(1).max(128),
	event: enumType(GAMES_EVENTS),
	email: stringType().trim().email().max(255),
	name: optText(255),
	phone: optText(32),
	game: optText(120),
	level: unionType([stringType().trim().max(60), numberType().finite()]).optional().nullable(),
	product: optText(200),
	amount: numberType().finite().min(0).max(1e6).optional().nullable(),
	currency: stringType().trim().regex(/^[A-Za-z]{3}$/).optional().nullable(),
	marketing_consent: booleanType().optional().nullable(),
	marketing_consent_at: optDate,
	campaign: optText(200),
	utm_source: optText(200),
	utm_medium: optText(200),
	utm_content: optText(200),
	occurred_at: optDate
}).superRefine((v, ctx) => {
	if (v.event === "purchase_paid" && typeof v.amount !== "number") ctx.addIssue({
		code: ZodIssueCode.custom,
		path: ["amount"],
		message: "amount_required"
	});
});
var clean = (v) => {
	const t = String(v ?? "").trim();
	return t.length > 0 ? t : null;
};
var blank = (v) => typeof v !== "string" || v.trim().length === 0;
var lower = (v) => String(v ?? "").trim().toLowerCase();
var escapeLike = (v) => v.replace(/[\\%_]/g, (m) => `\\${m}`);
function gameTag(game) {
	const slug = (game ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
	return slug ? `jogo-${slug}` : null;
}
/** Compra paga com valor: é o que faz um cliente e uma oportunidade. Cupões e compras a 0 € não. */
function isPaidPurchase(p) {
	return p.event === "purchase_paid" && typeof p.amount === "number" && p.amount > 0;
}
function eventTags(p) {
	const tags = [GAMES_BASE_TAG];
	const game = gameTag(p.game);
	if (game) tags.push(game);
	if (isPaidPurchase(p)) tags.push(GAMES_CUSTOMER_TAG);
	if (p.event === "purchase_refunded") tags.push(GAMES_REFUND_TAG);
	return tags;
}
/** Junta etiquetas sem retirar nem alterar as que já existem. */
function mergeTags(existing, add) {
	const tags = Array.isArray(existing) ? existing.filter((t) => typeof t === "string") : [];
	const before = tags.length;
	for (const tag of add) if (!tags.some((t) => t.toLowerCase() === tag.toLowerCase())) tags.push(tag);
	return {
		tags,
		changed: tags.length !== before
	};
}
function refMarker(externalId) {
	return `ref pare-games:${externalId}`;
}
function ptDate(iso, now) {
	return new Intl.DateTimeFormat("pt-PT", {
		timeZone: "Europe/Lisbon",
		dateStyle: "short",
		timeStyle: "short"
	}).format(iso ? new Date(iso) : now);
}
function money(p) {
	if (typeof p.amount !== "number") return null;
	return `${p.amount.toFixed(2).replace(".", ",")} ${(clean(p.currency) ?? "EUR").toUpperCase()}`;
}
function buildActivity(p, now) {
	const lines = [];
	const add = (label, value) => {
		const v = clean(value);
		if (v) lines.push(`${label}: ${v}`);
	};
	add("Jogo", p.game);
	add("Nível", p.level);
	add("Produto", p.product);
	add("Valor", money(p));
	add("Campanha", p.campaign);
	const utm = [
		p.utm_source,
		p.utm_medium,
		p.utm_content
	].map((v) => clean(v) ?? "—");
	if (utm.some((v) => v !== "—")) lines.push(`UTM (origem / meio / conteúdo): ${utm.join(" / ")}`);
	lines.push(`Data: ${ptDate(p.occurred_at, now)}`);
	return {
		title: `PARE Games · ${EVENT_LABELS[p.event]}`,
		description: lines.join("\n"),
		metadata: {
			source: "pare_games",
			pare_games_external_id: p.external_id,
			event: p.event,
			game: clean(p.game),
			level: clean(p.level),
			product: clean(p.product),
			amount: typeof p.amount === "number" ? p.amount : null,
			currency: typeof p.amount === "number" ? (clean(p.currency) ?? "EUR").toUpperCase() : null
		}
	};
}
var StepError = class extends Error {};
var must = (res, step) => {
	if (res.error) throw new StepError(step);
	return res;
};
async function findPerson(admin, email) {
	const pattern = escapeLike(email);
	const same = (r) => lower(r?.email) === email;
	const contact = (must(await admin.from("contacts").select("id, email, tags, phone, marketing_opt_in").eq("workspace_id", WS).is("archived_at", null).ilike("email", pattern).order("created_at", { ascending: true }).limit(20), "contact_lookup").data ?? []).find(same) ?? null;
	const rows = (must(await admin.from("leads").select("*").eq("workspace_id", WS).ilike("email", pattern).order("created_at", { ascending: true }).limit(50), "lead_lookup").data ?? []).filter(same);
	let lead = rows.find((r) => !r["archived_at"]) ?? null;
	let archivedLead = null;
	if (!lead) {
		const old = rows[0] ?? null;
		if (old?.["merged_into_lead_id"]) {
			const main = must(await admin.from("leads").select("*").eq("workspace_id", WS).eq("id", old["merged_into_lead_id"]).maybeSingle(), "lead_merge_lookup");
			if (main.data && !main.data.archived_at) lead = main.data;
		}
		if (!lead) archivedLead = old;
	}
	return {
		contact,
		lead,
		archivedLead
	};
}
async function createLead(admin, p, email, phone) {
	const row = {
		workspace_id: WS,
		name: clean(p.name) ?? email,
		email,
		phone,
		status: "new",
		source: GAMES_SOURCE,
		tags: eventTags(p),
		origin_campaign: clean(p.campaign)
	};
	let ins = await admin.from("leads").insert(row).select("*").maybeSingle();
	if (ins.error?.code === "23505" && phone) ins = await admin.from("leads").insert({
		...row,
		phone: null
	}).select("*").maybeSingle();
	if (ins.error || !ins.data?.id) throw new StepError("lead_insert");
	return ins.data;
}
/** Lead existente: só etiquetas novas e campos vazios. Nunca origem, estado, responsável nem notas. */
function buildLeadPatch(lead, p, phone) {
	const patch = {};
	const merged = mergeTags(lead["tags"], eventTags(p));
	if (merged.changed) patch["tags"] = merged.tags;
	const name = clean(p.name);
	if (name && (blank(lead["name"]) || lower(lead["name"]) === lower(lead["email"]))) patch["name"] = name;
	if (phone && blank(lead["phone"])) patch["phone"] = phone;
	const campaign = clean(p.campaign);
	if (campaign && blank(lead["origin_campaign"])) patch["origin_campaign"] = campaign;
	return patch;
}
async function updateLead(admin, lead, p, phone) {
	const patch = buildLeadPatch(lead, p, phone);
	if (Object.keys(patch).length === 0) return lead;
	let upd = await admin.from("leads").update(patch).eq("workspace_id", WS).eq("id", lead.id);
	if (upd.error?.code === "23505" && "phone" in patch) {
		delete patch["phone"];
		if (Object.keys(patch).length === 0) return lead;
		upd = await admin.from("leads").update(patch).eq("workspace_id", WS).eq("id", lead.id);
	}
	must(upd, "lead_update");
	return {
		...lead,
		...patch
	};
}
async function updateContact(admin, contact, p, phone) {
	const patch = {};
	const merged = mergeTags(contact.tags, eventTags(p));
	if (merged.changed) patch["tags"] = merged.tags;
	if (phone && blank(contact.phone)) patch["phone"] = phone;
	if (Object.keys(patch).length === 0) return;
	must(await admin.from("contacts").update(patch).eq("workspace_id", WS).eq("id", contact.id), "contact_update");
}
var CONTACT_COPY_COLUMNS = [
	"linkedin_url",
	"facebook_url",
	"instagram_url",
	"twitter_url",
	"tax_id",
	"address",
	"city",
	"postal_code",
	"region",
	"country",
	"website"
];
async function workspaceOwnerId(admin) {
	const ws = must(await admin.from("workspaces").select("owner_id").eq("id", WS).maybeSingle(), "workspace_lookup");
	if (!ws.data?.owner_id) throw new StepError("workspace_owner_missing");
	return ws.data.owner_id;
}
async function createContactFromLead(admin, lead, p, now) {
	const row = {
		workspace_id: WS,
		created_by: await workspaceOwnerId(admin),
		name: lead["name"],
		email: lead["email"],
		phone: lead["phone"] ?? null,
		tags: mergeTags(lead["tags"], eventTags(p)).tags,
		notes: lead["notes"] ?? null,
		source: lead["source"] ?? "PARE Games",
		client_since: (p.occurred_at ?? now.toISOString()).slice(0, 10),
		marketing_opt_in: p.marketing_consent === true
	};
	for (const column of CONTACT_COPY_COLUMNS) if (!blank(lead[column])) row[column] = lead[column];
	const ins = await admin.from("contacts").insert(row).select("id, tags, phone, marketing_opt_in").maybeSingle();
	if (ins.error || !ins.data?.id) throw new StepError("contact_insert");
	return ins.data;
}
var MISSING_OBJECT_CODES = /* @__PURE__ */ new Set([
	"42P01",
	"42703",
	"PGRST204",
	"PGRST205"
]);
/** Passa o histórico da lead para o contacto e arquiva a lead (nunca a apaga). Pode repetir-se sem estragos. */
async function finishConversion(admin, lead, contactId, now) {
	if ((await Promise.all(leadHistoryMigrations(lead.id, contactId, "contact").map(async (op) => {
		let query = admin.from(op.table).update(op.update);
		for (const [column, value] of Object.entries(op.match)) query = query.eq(column, value);
		const { error } = await query;
		return !error || MISSING_OBJECT_CODES.has(String(error.code ?? ""));
	}))).includes(false)) throw new StepError("history_move");
	const consent = must(await admin.from("outreach_validations").select("*").eq("workspace_id", WS).eq("entity_type", "lead").eq("entity_id", lead.id).maybeSingle(), "consent_lookup");
	if (consent.data) {
		const { id: _id, created_at: _c, updated_at: _u, ...copy } = consent.data;
		const ins = await admin.from("outreach_validations").insert({
			...copy,
			entity_type: "contact",
			entity_id: contactId
		});
		if (ins.error && ins.error.code !== "23505") throw new StepError("consent_copy");
	}
	if (!lead["archived_at"]) must(await admin.from("leads").update({
		archived_at: now.toISOString(),
		status: "completed",
		archive_reason: "converted_to_contact"
	}).eq("workspace_id", WS).eq("id", lead.id), "lead_archive");
}
async function recordActivity(admin, target, p, now) {
	const activity = buildActivity(p, now);
	if ((must(await admin.from("entity_activities").select("id").eq("workspace_id", WS).contains("metadata", { pare_games_external_id: p.external_id }).limit(1), "activity_lookup").data ?? []).length > 0) return;
	must(await admin.from("entity_activities").insert({
		workspace_id: WS,
		entity_type: target.type,
		entity_id: target.id,
		activity_type: "custom",
		title: activity.title,
		description: activity.description,
		metadata: activity.metadata,
		created_at: p.occurred_at ?? now.toISOString()
	}), "activity_insert");
}
/**
* Sem marketing_consent verdadeiro a pessoa fica marcada como sem autorização (sem fundamento, sem canais).
* Um registo confirmado ou escrito por alguém da equipa nunca é alterado; `false` expresso retira só a
* autorização que este recetor tinha registado; um evento sem o campo não retira nada.
*/
async function applyConsent(admin, target, p, phone, customer, now) {
	const row = must(await admin.from("outreach_validations").select("id, legal_basis, consent_source, validated_by, notes").eq("workspace_id", WS).eq("entity_type", target.type).eq("entity_id", target.id).maybeSingle(), "consent_lookup").data;
	const ours = !!row && !row.validated_by;
	const ownMark = ours && !row.legal_basis && (row.notes ?? "").startsWith("PARE Games: sem autorização para marketing (email e WhatsApp).");
	const ownConsent = ours && row.legal_basis === "consent" && (row.consent_source ?? "").startsWith(GAMES_CONSENT_SOURCE);
	const granted = {
		is_validated: false,
		legal_basis: "consent",
		consent_source: `${GAMES_CONSENT_SOURCE} (${EVENT_LABELS[p.event]})`,
		consent_recorded_at: p.marketing_consent_at ?? p.occurred_at ?? now.toISOString(),
		allowed_channels: phone ? ["email", "whatsapp"] : ["email"],
		notes: "Preenchido automaticamente a partir do PARE Games. Confirme antes de contactar."
	};
	const denied = {
		is_validated: false,
		legal_basis: null,
		consent_source: null,
		consent_recorded_at: null,
		allowed_channels: [],
		notes: GAMES_NO_CONSENT_NOTE
	};
	let values = null;
	if (p.marketing_consent === true) {
		if (!row || ownMark) values = granted;
	} else if (!row || p.marketing_consent === false && ownConsent) values = denied;
	if (!values) return;
	if (row) must(await admin.from("outreach_validations").update(values).eq("workspace_id", WS).eq("id", row.id), "consent_update");
	else {
		const ins = await admin.from("outreach_validations").insert({
			workspace_id: WS,
			entity_type: target.type,
			entity_id: target.id,
			recipient_category: "individual",
			relationship_kind: customer ? "existing_customer" : "new",
			...values
		});
		if (ins.error && ins.error.code !== "23505") throw new StepError("consent_insert");
	}
	if (target.type === "contact") must(await admin.from("contacts").update({ marketing_opt_in: values === granted }).eq("workspace_id", WS).eq("id", target.id), "contact_opt_in");
}
async function createWonOpportunity(admin, contactId, p, now) {
	const marker = refMarker(p.external_id);
	const already = (must(await admin.from("opportunities").select("id, notes").eq("workspace_id", WS).eq("source", "PARE Games").ilike("notes", `%${escapeLike(marker)}%`).limit(20), "opportunity_lookup").data ?? []).find((o) => String(o.notes ?? "").includes(`(${marker})`));
	if (already) return { id: already.id };
	const stage = (must(await admin.from("pipeline_stages").select("id, pipeline_id, probability, position").eq("workspace_id", WS).order("probability", {
		ascending: false,
		nullsFirst: false
	}).order("position", { ascending: false }).limit(1), "stage_lookup").data ?? [])[0];
	if (!stage?.id) return {
		id: null,
		note: "no_pipeline_stage"
	};
	const when = p.occurred_at ?? now.toISOString();
	const ins = await admin.from("opportunities").insert({
		workspace_id: WS,
		title: clean(p.product) ?? (clean(p.game) ? `PARE Games · ${clean(p.game)}` : "Compra PARE Games"),
		value: p.amount,
		currency: (clean(p.currency) ?? "EUR").toUpperCase(),
		stage_id: stage.id,
		pipeline_id: stage.pipeline_id ?? null,
		owner_id: await workspaceOwnerId(admin),
		status: "won",
		probability: 100,
		contact_id: contactId,
		source: GAMES_SOURCE,
		campaign: clean(p.campaign),
		expected_close_date: when.slice(0, 10),
		notes: `Compra paga no PARE Games em ${ptDate(p.occurred_at, now)}. (${marker})`
	}).select("id").maybeSingle();
	if (ins.error || !ins.data?.id) throw new StepError("opportunity_insert");
	return { id: ins.data.id };
}
/** Marca o reembolso na compra correspondente, sem apagar: total passa a «perdida», parcial fica só anotado. */
async function markRefund(admin, contactId, p, now) {
	if (!contactId) return {
		id: null,
		note: "no_matching_purchase"
	};
	const marker = refMarker(p.external_id);
	const all = must(await admin.from("opportunities").select("id, title, value, status, notes").eq("workspace_id", WS).eq("source", "PARE Games").eq("contact_id", contactId).order("created_at", { ascending: false }).limit(50), "refund_lookup").data ?? [];
	const done = all.find((o) => (o.notes ?? "").includes(`(${marker})`));
	if (done) return {
		id: done.id,
		note: done.status === "lost" ? "opportunity_marked" : "partial_noted"
	};
	const won = all.filter((o) => o.status === "won");
	const product = lower(p.product);
	const byProduct = product ? won.filter((o) => lower(o.title) === product) : [];
	const opp = product ? byProduct[0] ?? (won.length === 1 ? won[0] : void 0) : won[0];
	if (!opp) return {
		id: null,
		note: "no_matching_purchase"
	};
	const full = typeof p.amount !== "number" || p.amount >= Number(opp.value ?? 0);
	const line = `${full ? "Reembolso total" : `Reembolso parcial de ${money(p)}`} em ${ptDate(p.occurred_at, now)}. (${marker})`;
	const patch = { notes: blank(opp.notes) ? line : `${(opp.notes ?? "").trimEnd()}\n${line}` };
	if (full) {
		patch["status"] = "lost";
		patch["lost_reason"] = GAMES_REFUND_REASON;
	}
	must(await admin.from("opportunities").update(patch).eq("workspace_id", WS).eq("id", opp.id), "refund_update");
	return {
		id: opp.id,
		note: full ? "opportunity_marked" : "partial_noted"
	};
}
async function applyEvent(admin, p, now) {
	const email = normalizeEmail(p.email);
	if (!email) throw new StepError("email_missing");
	const phone = normalizePhone(p.phone);
	const paid = isPaidPurchase(p);
	const person = await findPerson(admin, email);
	let contact = person.contact;
	let lead = person.lead;
	let kind = contact ? "contact_updated" : "updated";
	if (!contact && !lead) {
		if (person.archivedLead && !paid) return {
			result: "skipped",
			reason: "lead_archived",
			lead_id: person.archivedLead.id
		};
		kind = "created";
		if (!person.archivedLead && !paid) lead = await createLead(admin, p, email, phone);
	} else if (!contact && lead) lead = await updateLead(admin, lead, p, phone);
	if (paid) {
		const origin = lead ?? person.archivedLead;
		if (!contact) {
			contact = await createContactFromLead(admin, origin ?? {
				id: "",
				name: clean(p.name) ?? email,
				email,
				phone,
				source: "PARE Games"
			}, p, now);
			if (origin) kind = "converted";
		}
		if (contact && origin) await finishConversion(admin, origin, contact.id, now);
	}
	if (person.contact) await updateContact(admin, person.contact, p, phone);
	const target = contact ? {
		type: "contact",
		id: contact.id
	} : lead ? {
		type: "lead",
		id: lead.id
	} : null;
	if (!target) throw new StepError("no_target");
	await recordActivity(admin, target, p, now);
	await applyConsent(admin, target, p, phone, paid || !!person.contact, now);
	const result = {
		result: kind,
		lead_id: lead?.id ?? person.archivedLead?.id ?? null,
		contact_id: contact?.id ?? null,
		opportunity_id: null
	};
	if (paid && contact) {
		const opp = await createWonOpportunity(admin, contact.id, p, now);
		result.opportunity_id = opp.id;
		if (opp.note) result.opportunity = opp.note;
	} else if (p.event === "purchase_refunded") {
		const refund = await markRefund(admin, contact?.id ?? null, p, now);
		result.opportunity_id = refund.id;
		result.refund = refund.note;
	}
	return result;
}
async function claimEvent(admin, p, now) {
	const ins = await admin.from(EVENTS_TABLE).insert({
		workspace_id: WS,
		external_id: p.external_id,
		event: p.event,
		status: "processing",
		occurred_at: p.occurred_at ?? null
	}).select("id").maybeSingle();
	if (!ins.error && ins.data?.id) return {
		kind: "claimed",
		id: ins.data.id
	};
	if (ins.error?.code !== "23505") return { kind: "error" };
	const { data: row, error } = await admin.from(EVENTS_TABLE).select("id, status, result, updated_at").eq("workspace_id", WS).eq("external_id", p.external_id).maybeSingle();
	if (error || !row) return { kind: "error" };
	if (row.status === "done") return {
		kind: "done",
		result: row.result ?? { result: "skipped" }
	};
	if (row.status === "processing" && now.getTime() - new Date(row.updated_at).getTime() < CLAIM_STALE_MS) return { kind: "busy" };
	const upd = await admin.from(EVENTS_TABLE).update({
		status: "processing",
		updated_at: now.toISOString()
	}).eq("id", row.id).eq("status", row.status).eq("updated_at", row.updated_at).select("id").maybeSingle();
	if (upd.error || !upd.data?.id) return { kind: "busy" };
	return {
		kind: "claimed",
		id: row.id
	};
}
async function settleEvent(admin, id, now, result) {
	const { error } = await admin.from(EVENTS_TABLE).update({
		status: result ? "done" : "failed",
		result,
		lead_id: result?.lead_id ?? null,
		contact_id: result?.contact_id ?? null,
		opportunity_id: result?.opportunity_id ?? null,
		updated_at: now.toISOString()
	}).eq("id", id);
	return !error;
}
async function processGamesEvent(admin, p, now) {
	const claim = await claimEvent(admin, p, now);
	if (claim.kind === "error") return {
		status: 503,
		body: {
			ok: false,
			error: "temporarily_unavailable"
		}
	};
	if (claim.kind === "busy") return {
		status: 409,
		body: {
			ok: false,
			error: "in_progress"
		}
	};
	if (claim.kind === "done") return {
		status: 200,
		body: {
			ok: true,
			duplicate: true,
			...claim.result
		}
	};
	let result = null;
	let step;
	try {
		result = await applyEvent(admin, p, now);
	} catch (e) {
		step = e instanceof StepError ? e.message : "unexpected";
	}
	const settled = await settleEvent(admin, claim.id, now, result);
	if (!result || !settled) return {
		status: 503,
		body: {
			ok: false,
			error: "temporarily_unavailable"
		},
		...step ? { step } : { step: "settle" }
	};
	return {
		status: 200,
		body: {
			ok: true,
			duplicate: false,
			...result
		}
	};
}
function json(res) {
	return new Response(JSON.stringify(res.body), {
		status: res.status,
		headers: {
			"Content-Type": "application/json",
			"Cache-Control": "no-store"
		}
	});
}
async function handleGamesIntakeRequest(req, deps) {
	const now = (deps.now ?? (() => /* @__PURE__ */ new Date()))();
	const log = deps.log ?? (() => {});
	if (req.method !== "POST") return json({
		status: 405,
		body: {
			ok: false,
			error: "method_not_allowed"
		}
	});
	if (!deps.secret) {
		log({ outcome: "not_configured" });
		return json({
			status: 503,
			body: {
				ok: false,
				error: "not_configured"
			}
		});
	}
	const rawBody = await req.text();
	if (new TextEncoder().encode(rawBody).length > 32768) return json({
		status: 413,
		body: {
			ok: false,
			error: "payload_too_large"
		}
	});
	const check = await verifyAcademySignature(deps.secret, req.headers.get("x-games-timestamp"), req.headers.get("x-games-signature"), rawBody, now.getTime());
	if (!check.ok) {
		log({
			outcome: "unauthorized",
			reason: check.reason
		});
		return json({
			status: 401,
			body: {
				ok: false,
				error: "unauthorized",
				reason: check.reason
			}
		});
	}
	let parsedJson;
	try {
		parsedJson = JSON.parse(rawBody);
	} catch {
		return json({
			status: 400,
			body: {
				ok: false,
				error: "invalid_json"
			}
		});
	}
	const parsed = GamesIntakeSchema.safeParse(parsedJson);
	if (!parsed.success) {
		const fields = [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "body")))];
		const unknownEvent = fields.includes("event");
		log({
			outcome: "invalid_payload",
			fields
		});
		return json({
			status: 422,
			body: {
				ok: false,
				error: unknownEvent ? "unknown_event" : "invalid_payload",
				fields
			}
		});
	}
	const res = await processGamesEvent(await deps.getAdmin(), parsed.data, now);
	log({
		outcome: res.status === 200 ? "ok" : "error",
		status: res.status,
		event: parsed.data.event,
		result: res.body["result"] ?? res.body["error"] ?? null,
		step: res.step ?? null,
		duplicate: res.body["duplicate"] ?? null,
		lead_id: res.body["lead_id"] ?? null,
		contact_id: res.body["contact_id"] ?? null,
		opportunity_id: res.body["opportunity_id"] ?? null
	});
	return json({
		status: res.status,
		body: res.body
	});
}
//#endregion
export { handleGamesIntakeRequest };
