import { a as stringType, i as objectType, n as enumType, s as ZodIssueCode, t as booleanType } from "../_libs/zod.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/leadIntake.server-DfHgZ1Gv.js
function phoneVariantsFor(phone) {
	if (!phone) return [];
	const digits = phone.replace(/\D/g, "");
	const set = /* @__PURE__ */ new Set([
		phone,
		digits,
		`+${digits}`
	]);
	if (digits.startsWith("351") && digits.length === 12) set.add(digits.slice(3));
	return [...set];
}
function orFilter(email, phones) {
	const parts = [];
	if (email) parts.push(`email.ilike.${email}`);
	for (const p of phones) parts.push(`phone.eq.${p}`);
	return parts.length ? parts.join(",") : null;
}
async function resolveMymiaTarget(admin, workspaceId, linkedLeadId, email, phone) {
	const filter = orFilter(email, phoneVariantsFor(phone));
	if (filter) {
		const { data: contact, error } = await admin.from("contacts").select("id").eq("workspace_id", workspaceId).is("archived_at", null).or(filter).limit(1).maybeSingle();
		if (error) return {
			action: "skip",
			reason: "erro_verificacao"
		};
		if (contact) return {
			action: "skip",
			reason: "ja_e_contacto",
			contactId: contact.id
		};
	}
	let lead = null;
	if (linkedLeadId) {
		const { data, error } = await admin.from("leads").select("id, archived_at, status, merged_into_lead_id").eq("id", linkedLeadId).maybeSingle();
		if (error) return {
			action: "skip",
			reason: "erro_verificacao"
		};
		lead = data;
	}
	if (!lead && filter) {
		const { data, error } = await admin.from("leads").select("id, archived_at, status, merged_into_lead_id").eq("workspace_id", workspaceId).or(filter).order("archived_at", {
			ascending: true,
			nullsFirst: true
		}).order("created_at", { ascending: true }).limit(1).maybeSingle();
		if (error) return {
			action: "skip",
			reason: "erro_verificacao"
		};
		lead = data;
	}
	if (lead?.archived_at && lead.merged_into_lead_id) {
		const { data, error } = await admin.from("leads").select("id, archived_at, status, merged_into_lead_id").eq("id", lead.merged_into_lead_id).maybeSingle();
		if (error) return {
			action: "skip",
			reason: "erro_verificacao"
		};
		if (data) lead = data;
	}
	if (!lead && (email || phone)) {
		const { data, error } = await admin.rpc("lead_find_existing", {
			p_workspace: workspaceId,
			p_email: email,
			p_phone: phone
		});
		if (error) return {
			action: "skip",
			reason: "erro_verificacao"
		};
		const row = Array.isArray(data) ? data[0] : data;
		if (row?.id) return {
			action: "update",
			leadId: row.id
		};
	}
	if (lead) {
		if (lead.archived_at) return {
			action: "skip",
			reason: "lead_convertida_ou_arquivada",
			leadId: lead.id
		};
		return {
			action: "update",
			leadId: lead.id
		};
	}
	return { action: "create" };
}
var ACADEMY_WORKSPACE_ID = "430c7917-8398-4c71-9c2d-d39389ad04e5";
var ACADEMY_SOURCE = "myMIA Academy";
var ACADEMY_BASE_TAG = "Academy";
var ACADEMY_ABANDONED_TAG = "academy-checkout-abandonado";
var ACADEMY_STUDENT_TAG = "academy-aluno";
var ACADEMY_EVENTS = [
	"info",
	"masterclass",
	"checkout_started",
	"purchase",
	"waitlist"
];
var ACADEMY_EVENT_TAGS = {
	info: "academy-info",
	masterclass: "academy-masterclass",
	checkout_started: ACADEMY_ABANDONED_TAG,
	purchase: ACADEMY_STUDENT_TAG,
	waitlist: "academy-lista-espera"
};
var EVENT_LABELS = {
	info: "Pedido de informações",
	masterclass: "Inscrição na masterclass",
	checkout_started: "Checkout iniciado",
	purchase: "Compra",
	waitlist: "Lista de espera"
};
var CLAIM_STALE_MS = 12e4;
var EVENTS_TABLE = "academy_intake_events";
var optText = (max) => stringType().trim().max(max).optional().nullable();
var optDate = stringType().datetime({ offset: true }).optional().nullable();
var IntakeSchema = objectType({
	external_id: stringType().trim().min(1).max(128),
	event: enumType(ACADEMY_EVENTS),
	name: optText(255),
	email: stringType().trim().email().max(255).optional().nullable(),
	phone: stringType().trim().min(6).max(32).optional().nullable(),
	course: optText(200),
	campaign: optText(200),
	utm_source: optText(200),
	utm_medium: optText(200),
	utm_content: optText(200),
	referrer: optText(500),
	profession: optText(120),
	company: optText(255),
	locality: optText(120),
	marketing_consent: booleanType().optional().nullable(),
	marketing_consent_at: optDate,
	occurred_at: optDate,
	notes: optText(2e3)
}).strict().superRefine((v, ctx) => {
	if (!normalizeEmail(v.email) && !normalizePhone(v.phone)) ctx.addIssue({
		code: ZodIssueCode.custom,
		path: ["email"],
		message: "email_or_phone_required"
	});
});
/** Normaliza para E.164 assumindo Portugal quando não há indicativo. */
function normalizePhone(raw) {
	if (!raw) return null;
	let digits = raw.replace(/[^\d+]/g, "");
	if (digits.startsWith("00")) digits = `+${digits.slice(2)}`;
	if (!digits.startsWith("+")) {
		const only = digits.replace(/\D/g, "");
		if (only.length === 9) digits = `+351${only}`;
		else if (only.length > 9) digits = `+${only}`;
		else return null;
	}
	const only = digits.replace(/\D/g, "");
	if (only.length < 9 || only.length > 15) return null;
	return `+${only}`;
}
function normalizeEmail(raw) {
	const v = (raw ?? "").trim().toLowerCase();
	return v.length > 0 ? v : null;
}
var clean = (v) => {
	const t = (v ?? "").trim();
	return t.length > 0 ? t : null;
};
var blank = (v) => typeof v !== "string" || v.trim().length === 0;
function hexToBytes(hex) {
	if (!/^[0-9a-f]{64}$/i.test(hex)) return null;
	const out = /* @__PURE__ */ new Uint8Array(32);
	for (let i = 0; i < 32; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	return out;
}
function timingSafeEqual(a, b) {
	if (a.length !== b.length) return false;
	let r = 0;
	for (let i = 0; i < a.length; i++) r |= (a[i] ?? 0) ^ (b[i] ?? 0);
	return r === 0;
}
async function signAcademyBody(secret, timestamp, rawBody) {
	const enc = new TextEncoder();
	const key = await crypto.subtle.importKey("raw", enc.encode(secret), {
		name: "HMAC",
		hash: "SHA-256"
	}, false, ["sign"]);
	return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${timestamp}.${rawBody}`)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
/** Timestamp em segundos Unix (10 dígitos) ou milissegundos (13 dígitos). */
async function verifyAcademySignature(secret, timestampHeader, signatureHeader, rawBody, nowMs) {
	const ts = (timestampHeader ?? "").trim();
	let sig = (signatureHeader ?? "").trim();
	if (!ts || !sig) return {
		ok: false,
		reason: "missing_headers"
	};
	if (!/^\d{10}$|^\d{13}$/.test(ts)) return {
		ok: false,
		reason: "bad_timestamp"
	};
	const tsMs = ts.length === 13 ? Number(ts) : Number(ts) * 1e3;
	if (Math.abs(nowMs - tsMs) > 3e5) return {
		ok: false,
		reason: "timestamp_out_of_window"
	};
	if (sig.toLowerCase().startsWith("sha256=")) sig = sig.slice(7);
	const provided = hexToBytes(sig);
	const expected = hexToBytes(await signAcademyBody(secret, ts, rawBody));
	const same = timingSafeEqual(provided ?? /* @__PURE__ */ new Uint8Array(32), expected ?? /* @__PURE__ */ new Uint8Array(32));
	return provided && expected && same ? { ok: true } : {
		ok: false,
		reason: "bad_signature"
	};
}
var has = (tags, tag) => tags.some((t) => t.toLowerCase() === tag.toLowerCase());
/**
* Junta as etiquetas da Academy sem tocar nas existentes. Só uma compra retira
* «academy-checkout-abandonado»; um checkout que chegue depois da compra não a repõe.
*/
function mergeAcademyTags(existing, event) {
	const before = Array.isArray(existing) ? existing.filter((t) => typeof t === "string") : [];
	let tags = [...before];
	if (event === "purchase") tags = tags.filter((t) => t.toLowerCase() !== ACADEMY_ABANDONED_TAG);
	if (!has(tags, "Academy")) tags.push(ACADEMY_BASE_TAG);
	const eventTag = ACADEMY_EVENT_TAGS[event];
	if (!(event === "checkout_started" && has(tags, "academy-aluno")) && !has(tags, eventTag)) tags.push(eventTag);
	const changed = tags.length !== before.length || tags.some((t, i) => t !== before[i]);
	return {
		tags,
		changed
	};
}
function noteMarker(p) {
	return `ref academy:${p.external_id}:${p.event}`;
}
function ptDate(iso, now) {
	const d = iso ? new Date(iso) : now;
	return new Intl.DateTimeFormat("pt-PT", {
		timeZone: "Europe/Lisbon",
		dateStyle: "short",
		timeStyle: "short"
	}).format(d);
}
function buildAcademyNote(p, now) {
	const lines = [`[myMIA Academy · ${EVENT_LABELS[p.event]} · ${ptDate(p.occurred_at, now)}] (${noteMarker(p)})`];
	const add = (label, value) => {
		const v = clean(value);
		if (v) lines.push(`${label}: ${v}`);
	};
	add("Curso", p.course);
	add("Campanha", p.campaign);
	const utm = [
		p.utm_source,
		p.utm_medium,
		p.utm_content
	].map((v) => clean(v) ?? "—");
	if (utm.some((v) => v !== "—")) lines.push(`UTM (origem / meio / conteúdo): ${utm.join(" / ")}`);
	add("Página de origem", p.referrer);
	add("Profissão", p.profession);
	add("Empresa", p.company);
	add("Localidade", p.locality);
	lines.push(p.marketing_consent === true ? `Consentimento de marketing: sim (${ptDate(p.marketing_consent_at ?? p.occurred_at, now)})` : "Consentimento de marketing: não dado. Sem base para contacto comercial.");
	add("Notas", p.notes);
	return lines.join("\n");
}
/** Acrescenta a nota uma só vez (o marcador identifica o pedido). */
function appendAcademyNote(existing, note, marker) {
	const current = existing ?? "";
	if (current.includes(marker)) return null;
	return current.trim().length > 0 ? `${current.trimEnd()}\n\n${note}` : note;
}
/** Lead ativa com este email ou telefone em qualquer formato (segue leads fundidas). */
async function findActiveLeadId(admin, input) {
	try {
		const { data, error } = await admin.rpc("lead_find_existing", {
			p_workspace: ACADEMY_WORKSPACE_ID,
			p_email: input.email ?? null,
			p_phone: input.phone ?? null
		});
		if (error) return {
			id: null,
			error: true
		};
		const row = Array.isArray(data) ? data[0] : data;
		return {
			id: typeof row?.id === "string" ? row.id : null,
			error: false
		};
	} catch {
		return {
			id: null,
			error: true
		};
	}
}
/** Lead existente quando a base de dados recusa a criação por telefone repetido (regra do myMYA Hub). */
async function leadFromPhoneConflict(admin, error) {
	if (error?.code !== "23505") return null;
	const id = /existing_lead_id=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(error.details ?? "")?.[1];
	if (!id) return null;
	const { data, error: lookupError } = await admin.from("leads").select("id").eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("id", id.toLowerCase()).is("archived_at", null).maybeSingle();
	return lookupError || !data?.id ? null : data.id;
}
async function claimEvent(admin, p, now) {
	const ins = await admin.from(EVENTS_TABLE).insert({
		workspace_id: ACADEMY_WORKSPACE_ID,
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
	const { data: row, error } = await admin.from(EVENTS_TABLE).select("id, status, result, updated_at").eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("external_id", p.external_id).eq("event", p.event).maybeSingle();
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
		updated_at: now.toISOString()
	}).eq("id", id);
	return !error;
}
/** Só com consentimento expresso se regista base para contacto comercial; nunca substitui um registo existente. */
async function recordConsent(admin, entityType, entityId, p, email, phone, now) {
	if (p.marketing_consent !== true) return true;
	const channels = [];
	if (email) channels.push("email");
	if (phone) channels.push("whatsapp");
	const { error } = await admin.from("outreach_validations").insert({
		workspace_id: ACADEMY_WORKSPACE_ID,
		entity_type: entityType,
		entity_id: entityId,
		is_validated: false,
		legal_basis: "consent",
		consent_source: `Consentimento de marketing dado na myMIA Academy (${EVENT_LABELS[p.event]})`,
		consent_recorded_at: p.marketing_consent_at ?? p.occurred_at ?? now.toISOString(),
		allowed_channels: channels,
		recipient_category: "individual",
		relationship_kind: p.event === "purchase" ? "existing_customer" : "new",
		notes: "Preenchido automaticamente a partir da myMIA Academy. Confirme antes de contactar."
	});
	return !error || error.code === "23505";
}
/** Campos que uma lead existente pode receber: nunca source, status, responsável nem nome. */
function buildExistingLeadPatch(lead, p, note, fillable) {
	const patch = {};
	const merged = mergeAcademyTags(lead.tags, p.event);
	if (merged.changed) patch.tags = merged.tags;
	const notes = appendAcademyNote(lead.notes, note, noteMarker(p));
	if (notes !== null) patch.notes = notes;
	const fill = (column, value) => {
		const v = clean(value);
		if (v && blank(lead[column])) patch[column] = v;
	};
	fill("email", fillable.email);
	fill("phone", fillable.phone);
	fill("company_name", p.company);
	fill("city", p.locality);
	fill("origin_course", p.course);
	fill("origin_campaign", p.campaign);
	return patch;
}
async function applyToExistingLead(admin, leadId, p, email, phone, note, now) {
	const { data, error } = await admin.from("leads").select("id, tags, notes, email, phone, company_name, city, origin_course, origin_campaign").eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("id", leadId).maybeSingle();
	if (error || !data) return null;
	const lead = data;
	const freeFor = async (input) => {
		const found = await findActiveLeadId(admin, input);
		return !found.error && (!found.id || found.id === lead.id);
	};
	const patch = buildExistingLeadPatch(lead, p, note, {
		email: email && blank(lead.email) && await freeFor({ email }) ? email : null,
		phone: phone && blank(lead.phone) && await freeFor({ phone }) ? phone : null
	});
	if (Object.keys(patch).length > 0) {
		if ((await admin.from("leads").update(patch).eq("workspace_id", "430c7917-8398-4c71-9c2d-d39389ad04e5").eq("id", lead.id)).error) return null;
	}
	if (!await recordConsent(admin, "lead", lead.id, p, email, phone, now)) return null;
	return {
		result: "updated",
		lead_id: lead.id
	};
}
async function applyToContact(admin, contactId, p, email, phone, note, now) {
	const { data: contact, error } = await admin.from("contacts").select("id, tags, notes").eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("id", contactId).maybeSingle();
	if (error || !contact) return null;
	const patch = {};
	const merged = mergeAcademyTags(contact.tags, p.event);
	if (merged.changed) patch.tags = merged.tags;
	const notes = appendAcademyNote(contact.notes, note, noteMarker(p));
	if (notes !== null) patch.notes = notes;
	if (Object.keys(patch).length > 0) {
		if ((await admin.from("contacts").update(patch).eq("workspace_id", "430c7917-8398-4c71-9c2d-d39389ad04e5").eq("id", contact.id)).error) return null;
	}
	if (!await recordConsent(admin, "contact", contact.id, p, email, phone, now)) return null;
	return {
		result: "already_contact",
		contact_id: contact.id
	};
}
async function createLead(admin, p, email, phone, note, now) {
	const row = {
		workspace_id: ACADEMY_WORKSPACE_ID,
		name: clean(p.name) ?? email ?? phone,
		email,
		phone,
		status: "new",
		source: ACADEMY_SOURCE,
		tags: mergeAcademyTags([], p.event).tags,
		origin_course: clean(p.course),
		origin_campaign: clean(p.campaign),
		company_name: clean(p.company),
		city: clean(p.locality),
		notes: note
	};
	const ins = await admin.from("leads").insert(row).select("id").maybeSingle();
	if (ins.error || !ins.data?.id) {
		const existingId = await leadFromPhoneConflict(admin, ins.error);
		return existingId ? applyToExistingLead(admin, existingId, p, email, phone, note, now) : null;
	}
	if (!await recordConsent(admin, "lead", ins.data.id, p, email, phone, now)) return null;
	return {
		result: "created",
		lead_id: ins.data.id
	};
}
async function processIntake(admin, p, now) {
	const email = normalizeEmail(p.email);
	const phone = normalizePhone(p.phone);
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
	try {
		const { data: earlier, error: earlierErr } = await admin.from(EVENTS_TABLE).select("lead_id").eq("workspace_id", ACADEMY_WORKSPACE_ID).eq("external_id", p.external_id).eq("status", "done").order("updated_at", { ascending: false }).limit(5);
		if (earlierErr) throw new Error("lookup_failed");
		const target = await resolveMymiaTarget(admin, ACADEMY_WORKSPACE_ID, (earlier ?? []).find((r) => r.lead_id)?.lead_id ?? null, email, phone);
		const note = buildAcademyNote(p, now);
		if (target.action === "create") result = await createLead(admin, p, email, phone, note, now);
		else if (target.action === "update") result = await applyToExistingLead(admin, target.leadId, p, email, phone, note, now);
		else if (target.reason === "ja_e_contacto" && target.contactId) result = await applyToContact(admin, target.contactId, p, email, phone, note, now);
		else if (target.reason === "lead_convertida_ou_arquivada") result = {
			result: "skipped",
			reason: "lead_archived",
			lead_id: target.leadId ?? null
		};
	} catch {
		result = null;
	}
	const settled = await settleEvent(admin, claim.id, now, result);
	if (!result || !settled) return {
		status: 503,
		body: {
			ok: false,
			error: "temporarily_unavailable"
		}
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
async function handleIntakeRequest(req, deps) {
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
	const check = await verifyAcademySignature(deps.secret, req.headers.get("x-academy-timestamp"), req.headers.get("x-academy-signature"), rawBody, now.getTime());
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
	const parsed = IntakeSchema.safeParse(parsedJson);
	if (!parsed.success) {
		const fields = [...new Set(parsed.error.issues.map((i) => i.code === "unrecognized_keys" ? "unknown_fields" : String(i.path[0] ?? "body")))];
		log({
			outcome: "invalid_payload",
			fields
		});
		return json({
			status: 400,
			body: {
				ok: false,
				error: "invalid_payload",
				fields
			}
		});
	}
	const res = await processIntake(await deps.getAdmin(), parsed.data, now);
	log({
		outcome: res.status === 200 ? "ok" : "error",
		status: res.status,
		event: parsed.data.event,
		result: res.body["result"] ?? res.body["error"] ?? null,
		duplicate: res.body["duplicate"] ?? null,
		lead_id: res.body["lead_id"] ?? null,
		contact_id: res.body["contact_id"] ?? null
	});
	return json(res);
}
//#endregion
export { handleIntakeRequest, normalizeEmail, normalizePhone, verifyAcademySignature };
