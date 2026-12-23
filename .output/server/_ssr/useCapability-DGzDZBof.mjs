import "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { n as useWorkspace } from "./WorkspaceContext-BihcQClV.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { t as useUserRole } from "./useUserRole-D2TQUlSy.mjs";
require_react();
var ALL = [...[
	"workspace.manage",
	"workspace.billing",
	"members.manage",
	"integrations.manage",
	"ai.configure",
	"finance.view",
	"finance.manage",
	"crm.read",
	"crm.write",
	"crm.delete",
	"crm.bulk_export",
	"inbox.read",
	"inbox.reply",
	"catalog.read",
	"catalog.write",
	"reports.operational",
	"reports.executive",
	"hr.access",
	"security.access",
	"audit.view",
	"rentals.view",
	"rentals.manage",
	"whatsapp_groups.view",
	"whatsapp_groups.sync",
	"whatsapp_groups.create",
	"whatsapp_groups.edit",
	"whatsapp_groups.participants_manage",
	"whatsapp_groups.approve",
	"whatsapp_groups.admins_manage",
	"whatsapp_groups.settings_manage",
	"whatsapp_groups.invite_link_view",
	"whatsapp_groups.invite_link_reset",
	"whatsapp_groups.accept_invite",
	"whatsapp_groups.leave",
	"whatsapp_groups.post",
	"whatsapp_groups.schedule_post",
	"whatsapp_groups.mention_all",
	"whatsapp_groups.multi_send",
	"whatsapp_groups.audit_view",
	"whatsapp_groups.analytics_view"
]];
/**
* Matriz canónica role → capabilities concedidas.
*
* - `owner`  : tudo.
* - `admin`  : tudo excepto `workspace.billing` (operações financeiras
*              irreversíveis ficam reservadas ao owner).
* - `agency` : igual a admin (operador externo a gerir o workspace).
* - `hr`     : agente + acesso completo ao módulo HR.
* - `agent`  : operação diária — CRM, inbox, catálogo (leitura), reports
*              operacionais. Não vê finance nem configura integrações.
* - `viewer` : só leitura — CRM/inbox/catálogo, reports operacionais e
*              `finance.view` (KPIs/faturas, sem export).
*/
var ROLE_CAPABILITIES = {
	owner: ALL,
	admin: ALL.filter((c) => c !== "workspace.billing"),
	agency: ALL.filter((c) => c !== "workspace.billing"),
	hr: [
		"crm.read",
		"crm.write",
		"inbox.read",
		"inbox.reply",
		"catalog.read",
		"reports.operational",
		"hr.access"
	],
	agent: [
		"crm.read",
		"crm.write",
		"inbox.read",
		"inbox.reply",
		"catalog.read",
		"reports.operational",
		"rentals.view",
		"whatsapp_groups.view",
		"whatsapp_groups.post"
	],
	viewer: [
		"crm.read",
		"inbox.read",
		"catalog.read",
		"reports.operational",
		"finance.view",
		"rentals.view",
		"whatsapp_groups.view"
	]
};
function roleHasCapability(role, cap) {
	if (!role) return false;
	return ROLE_CAPABILITIES[role]?.includes(cap) ?? false;
}
/** Etiquetas legíveis para UI (mensagens de "Access Denied"). */
var CAPABILITY_LABELS = {
	"workspace.manage": "Gerir workspace",
	"workspace.billing": "Faturação do workspace",
	"members.manage": "Gerir membros",
	"integrations.manage": "Gerir integrações",
	"ai.configure": "Configurar IA",
	"finance.view": "Ver dados financeiros",
	"finance.manage": "Gerir dados financeiros",
	"crm.read": "Ler CRM",
	"crm.write": "Editar CRM",
	"crm.delete": "Apagar registos CRM",
	"crm.bulk_export": "Exportar dados em massa",
	"inbox.read": "Ler inbox",
	"inbox.reply": "Responder no inbox",
	"catalog.read": "Ver catálogo",
	"catalog.write": "Editar catálogo",
	"reports.operational": "Relatórios operacionais",
	"reports.executive": "Relatórios executivos",
	"hr.access": "Aceder a Recursos Humanos",
	"security.access": "Aceder ao módulo Segurança",
	"audit.view": "Ver logs de auditoria",
	"rentals.view": "Ver contratos de renting",
	"rentals.manage": "Gerir contratos de renting",
	"whatsapp_groups.view": "Ver grupos WhatsApp",
	"whatsapp_groups.sync": "Sincronizar grupos WhatsApp",
	"whatsapp_groups.create": "Criar grupos WhatsApp",
	"whatsapp_groups.edit": "Editar nome/imagem/descrição do grupo",
	"whatsapp_groups.participants_manage": "Adicionar/remover participantes",
	"whatsapp_groups.approve": "Aprovar/rejeitar entradas no grupo",
	"whatsapp_groups.admins_manage": "Promover/despromover administradores",
	"whatsapp_groups.settings_manage": "Alterar configurações do grupo",
	"whatsapp_groups.invite_link_view": "Ver link de convite",
	"whatsapp_groups.invite_link_reset": "Redefinir link de convite",
	"whatsapp_groups.accept_invite": "Aceitar convites de grupo",
	"whatsapp_groups.leave": "Sair de grupos",
	"whatsapp_groups.post": "Publicar em grupos",
	"whatsapp_groups.schedule_post": "Agendar publicações em grupos",
	"whatsapp_groups.mention_all": "Mencionar todos",
	"whatsapp_groups.multi_send": "Envio para vários grupos",
	"whatsapp_groups.audit_view": "Ver auditoria de grupos",
	"whatsapp_groups.analytics_view": "Ver métricas de grupos"
};
/** Permissões individuais concedidas ao utilizador no workspace activo. */
function useCapabilityGrants() {
	const { currentWorkspace } = useWorkspace();
	const wsId = currentWorkspace?.id;
	const { data } = useQuery({
		queryKey: ["capability-grants", wsId],
		enabled: !!wsId,
		staleTime: 6e4,
		queryFn: async () => {
			const { data: auth } = await supabase.auth.getUser();
			if (!auth.user) return [];
			const { data, error } = await supabase.from("workspace_member_capability_grants").select("capability").eq("workspace_id", wsId).eq("user_id", auth.user.id);
			if (error) return [];
			return (data ?? []).map((r) => r.capability);
		}
	});
	return data ?? [];
}
/**
* Verifica se o utilizador actual tem uma capability no workspace activo.
* Super admins fazem bypass — devolvem sempre `true`.
*/
function useCapability(cap) {
	const { currentWorkspace, isSuperAdmin } = useWorkspace();
	const { isSuperAdmin: isAppSuperAdmin } = useUserRole();
	const grants = useCapabilityGrants();
	if (isSuperAdmin || isAppSuperAdmin) return true;
	return roleHasCapability(currentWorkspace?.role, cap) || grants.includes(cap);
}
//#endregion
export { useCapability as n, CAPABILITY_LABELS as t };
