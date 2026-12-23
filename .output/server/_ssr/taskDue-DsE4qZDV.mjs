//#region node_modules/.nitro/vite/services/ssr/assets/taskDue-DsE4qZDV.js
/** Dias de calendário em Europe/Lisbon (sem truncagem por horas). */
var TZ$1 = "Europe/Lisbon";
function lisbonYmd(d) {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: TZ$1,
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).formatToParts(d);
	const get = (t) => Number(parts.find((p) => p.type === t)?.value);
	return [
		get("year"),
		get("month"),
		get("day")
	];
}
/** Converte "YYYY-MM-DD" (data pura) ou timestamp para dia de calendário em Lisboa. */
function toDayNumber(value) {
	if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
		const [y, m, d] = value.split("-").map(Number);
		return Date.UTC(y, m - 1, d) / 864e5;
	}
	const [y, m, d] = lisbonYmd(typeof value === "string" ? new Date(value) : value);
	return Date.UTC(y, m - 1, d) / 864e5;
}
/** Diferença em dias de calendário (target − hoje). Negativo = em atraso. */
function calendarDaysFromToday(target, now = /* @__PURE__ */ new Date()) {
	return Math.round(toDayNumber(target) - toDayNumber(now));
}
/** Hoje em Europe/Lisbon como "YYYY-MM-DD". */
function lisbonTodayYmd(now = /* @__PURE__ */ new Date()) {
	const [y, m, d] = lisbonYmd(now);
	return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
/**
* Regras únicas de prazo das tarefas (Europe/Lisbon).
* Usadas pela página de Tarefas e pelos Alertas, para que "atrasada" signifique o mesmo em todo o lado.
*/
var TZ = "Europe/Lisbon";
function lisbonHourMinute(date) {
	const parts = new Intl.DateTimeFormat("en-GB", {
		timeZone: TZ,
		hour: "2-digit",
		minute: "2-digit",
		hourCycle: "h23"
	}).formatToParts(date);
	const get = (type) => Number(parts.find((p) => p.type === type)?.value);
	return [get("hour"), get("minute")];
}
/**
* Uma hora escolhida pelo utilizador tem segundos a zero e não é meia-noite.
* Prazos criados com "agora" (segundos diferentes de zero) ou à meia-noite contam como "dia inteiro".
* O diálogo de criação guarda as tarefas sem hora à meia-noite de Lisboa (não do browser),
* para que a classificação seja igual para quem cria e para quem vê.
*/
function taskDueHasTime(dueAt) {
	if (!dueAt) return false;
	const date = new Date(dueAt);
	if (Number.isNaN(date.getTime())) return false;
	if (date.getUTCSeconds() !== 0 || date.getUTCMilliseconds() !== 0) return false;
	const [hour, minute] = lisbonHourMinute(date);
	return hour !== 0 || minute !== 0;
}
/** Dia de calendário do prazo em Lisboa, como "YYYY-MM-DD". */
function taskDueYmd(dueAt) {
	if (!dueAt) return null;
	const date = new Date(dueAt);
	if (Number.isNaN(date.getTime())) return null;
	return lisbonTodayYmd(date);
}
/** Hora do prazo em Lisboa ("HH:mm"), ou null quando a tarefa é de dia inteiro. */
function taskDueTimeLabel(dueAt) {
	if (!taskDueHasTime(dueAt)) return null;
	const [hour, minute] = lisbonHourMinute(new Date(dueAt));
	return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
/**
* Tarefa atrasada: está pendente e o prazo já passou.
* Com hora definida, fica atrasada assim que a hora passa; sem hora, só no dia seguinte.
*/
function isTaskOverdue(task, now = /* @__PURE__ */ new Date()) {
	if (!task.due_at) return false;
	if (task.status && task.status !== "pending") return false;
	const due = new Date(task.due_at);
	if (Number.isNaN(due.getTime())) return false;
	if (taskDueHasTime(task.due_at)) return due.getTime() < now.getTime();
	return calendarDaysFromToday(due, now) < 0;
}
/** Dias que faltam até ao domingo da semana corrente (semana começa à segunda-feira). */
function daysUntilEndOfWeek(now) {
	const [y, m, d] = lisbonTodayYmd(now).split("-").map(Number);
	const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
	return weekday === 0 ? 0 : 7 - weekday;
}
/** Grupo de prazo de uma tarefa, para listas agrupadas. */
function taskDueBucket(task, now = /* @__PURE__ */ new Date()) {
	if (!task.due_at) return "none";
	const due = new Date(task.due_at);
	if (Number.isNaN(due.getTime())) return "none";
	if (isTaskOverdue(task, now)) return "overdue";
	const days = calendarDaysFromToday(due, now);
	if (days <= 0) return "today";
	if (days === 1) return "tomorrow";
	if (days <= daysUntilEndOfWeek(now)) return "week";
	return "later";
}
/** Ordena tarefas de um dia: dia inteiro primeiro, depois por hora. */
function sortTasksWithinDay(tasks) {
	return [...tasks].sort((a, b) => {
		const aTimed = taskDueHasTime(a.due_at);
		if (aTimed !== taskDueHasTime(b.due_at)) return aTimed ? 1 : -1;
		return new Date(a.due_at ?? 0).getTime() - new Date(b.due_at ?? 0).getTime();
	});
}
//#endregion
export { taskDueTimeLabel as a, taskDueHasTime as i, sortTasksWithinDay as n, taskDueYmd as o, taskDueBucket as r, lisbonTodayYmd as t };
