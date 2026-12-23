import { a as taskDueTimeLabel, n as sortTasksWithinDay, r as taskDueBucket } from "./taskDue-DsE4qZDV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/mobile-crm.server-DeLX6xpX.js
var TASK_COLUMNS = "id, title, due_at, priority, status, related_type";
var LEAD_COLUMNS = "id, name, company_name, phone, email, status, source, awaiting_open, created_at";
function toIso(value) {
	return new Date(value).toISOString();
}
function toMobileTask(row, now) {
	return {
		id: row.id,
		title: row.title,
		dueAt: row.due_at ? toIso(row.due_at) : null,
		due: taskDueBucket({
			due_at: row.due_at,
			status: row.status
		}, now),
		timeLabel: taskDueTimeLabel(row.due_at),
		priority: row.priority,
		relatedType: row.related_type
	};
}
function toMobileLead(row) {
	return {
		id: row.id,
		name: row.name?.trim() || row.company_name?.trim() || "Sem nome",
		companyName: row.company_name,
		phone: row.phone,
		email: row.email,
		status: row.status,
		source: row.source,
		isNew: row.awaiting_open === true,
		createdAt: toIso(row.created_at)
	};
}
/** Tarefas pendentes atribuídas ao utilizador, ordenadas por prazo (sem data no fim). */
async function fetchMyPendingTasks(supabase, workspaceId, userId) {
	const { data, error } = await supabase.from("tasks").select(TASK_COLUMNS).eq("workspace_id", workspaceId).eq("assigned_to", userId).eq("status", "pending").order("due_at", {
		ascending: true,
		nullsFirst: false
	}).order("id", { ascending: true }).limit(300);
	if (error) throw error;
	const now = /* @__PURE__ */ new Date();
	return data.map((row) => toMobileTask(row, now));
}
/** «Por tratar»: atrasadas primeiro, depois as de hoje (dia inteiro antes das que têm hora). */
function pickDueNow(tasks) {
	const overdue = tasks.filter((task) => task.due === "overdue");
	const today = sortTasksWithinDay(tasks.filter((task) => task.due === "today").map((task) => ({
		...task,
		due_at: task.dueAt
	}))).map(({ due_at: _dueAt, ...task }) => task);
	return [...overdue, ...today];
}
async function fetchNewLeads(supabase, workspaceId) {
	const [{ data: count, error: countError }, { data, error }] = await Promise.all([supabase.rpc("unseen_inbound_leads_count", { p_workspace_id: workspaceId }), supabase.from("leads").select(LEAD_COLUMNS).eq("workspace_id", workspaceId).eq("awaiting_open", true).is("archived_at", null).order("created_at", { ascending: false }).order("id", { ascending: true }).limit(5)]);
	if (countError) throw countError;
	if (error) throw error;
	return {
		count: Number(count ?? 0),
		leads: data.map(toMobileLead)
	};
}
async function fetchLeadsPage(supabase, workspaceId, search, offset) {
	let query = supabase.from("leads").select(LEAD_COLUMNS).eq("workspace_id", workspaceId).is("archived_at", null);
	const term = search.replace(/[,()%*\\]/g, " ").trim();
	if (term) {
		const like = `%${term}%`;
		query = query.or(`name.ilike.${like},company_name.ilike.${like},email.ilike.${like},phone.ilike.${like}`);
	}
	const { data, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: true }).range(offset, offset + 30);
	if (error) throw error;
	const rows = data;
	const page = rows.slice(0, 30);
	return {
		leads: page.map(toMobileLead),
		nextOffset: rows.length > 30 ? offset + page.length : null
	};
}
//#endregion
export { fetchLeadsPage, fetchMyPendingTasks, fetchNewLeads, pickDueNow };
