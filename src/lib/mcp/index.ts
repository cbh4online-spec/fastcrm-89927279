import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listWorkspaces from "./tools/list-workspaces";
import searchContacts from "./tools/search-contacts";
import searchCompanies from "./tools/search-companies";
import listLeads from "./tools/list-leads";
import createLead from "./tools/create-lead";
import listOpportunities from "./tools/list-opportunities";
import listInvoices from "./tools/list-invoices";
import createTask from "./tools/create-task";
import addLeadTag from "./tools/add-lead-tag";
// oculto: import {n} from "./tools/send-whatsapp-text";
// oculto: import {n} from "./tools/send-whatsapp-image";
// oculto: import {n} from "./tools/send-whatsapp-video";
import getWhatsAppConversation from "./tools/get-whatsapp-conversation";
// oculto: import {n} from "./tools/schedule-whatsapp-message";
import getPipelineSummary from "./tools/get-pipeline-summary";
import listMyOpenTasks from "./tools/list-my-open-tasks";
import searchPublicCatalog from "./tools/search-public-catalog";
import listTaskSequences from "./tools/list-task-sequences";
import enrollInTaskSequence from "./tools/enroll-in-task-sequence";
import completeTask from "./tools/complete-task";
import stopTaskSequence from "./tools/stop-task-sequence";
import listWhatsAppGroups from "./tools/list-whatsapp-groups";
import listWhatsAppCommunities from "./tools/list-whatsapp-communities";
import getWhatsAppGroupMessages from "./tools/get-whatsapp-group-messages";
import updateTaskSequenceStep from "./tools/update-task-sequence-step";
import setWhatsAppAutoLimits from "./tools/set-whatsapp-auto-limits";
import registerWhatsAppOptout from "./tools/register-whatsapp-optout";
import queueWhatsAppMessage from "./tools/queue-whatsapp-message";
import listQueuedWhatsAppMessages from "./tools/list-queued-whatsapp-messages";
import cancelQueuedWhatsAppMessage from "./tools/cancel-queued-whatsapp-message";
import listWhatsAppAwaitingReply from "./tools/list-whatsapp-awaiting-reply";
import listCalendarEvents from "./tools/list-calendar-events";
import createAppointment from "./tools/create-appointment";
import recordLeadOutcome from "./tools/record-lead-outcome";
import archiveLeads from "./tools/archive-leads";
import fastcrmDirecao from "./tools/fastcrm-direcao";
import listEmailCampaigns from "./tools/list-email-campaigns";
import getEmailCampaignTracking from "./tools/get-email-campaign-tracking";
import queueEmail from "./tools/queue-email";
import listQueuedEmails from "./tools/list-queued-emails";
import cancelQueuedEmail from "./tools/cancel-queued-email";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "fastcrm-mcp",
  title: "FastCRM",
  version: "0.11.0",
  instructions:
    "Ferramentas do FastCRM. Comece sempre por `list_workspaces` para obter o `workspace_id` do utilizador; todas as outras ferramentas exigem esse ID. Para uma reunião de direção ou um perfil de diretor PARE, use fastcrm_direcao no workspace escolhido (confirme em caso de ambiguidade), siga os guias devolvidos e apresente o relatório apenas em modo de leitura. Pode procurar contactos e empresas, listar leads, oportunidades e faturas, ver um resumo do pipeline, as suas tarefas abertas e pesquisar o catálogo público, criar leads e tarefas, e ler conversas do WhatsApp Pro. O conector nunca envia WhatsApp diretamente: pode pôr mensagens de texto em fila (`queue_whatsapp_message`) para uma lead, um contacto ou um grupo, e como resposta a uma mensagem concreta (`reply_to_message_id`), só depois de o utilizador aprovar o texto e o destinatário, e é o FastCRM aberto na sessão do utilizador que as envia, entre as 8h00 e as 22h00 de Lisboa, com intervalo entre mensagens e máximo diário; pode ver e cancelar a fila e listar as conversas à espera de resposta (`list_whatsapp_awaiting_reply`). Pode ver a agenda e marcar reuniões ou demonstrações (`create_appointment`), registar o resultado de um contacto com uma lead e arquivar leads (nunca apagar), sempre depois de o utilizador aprovar. Os dados devolvidos respeitam as permissões do utilizador autenticado. Pode consultar sequências de tarefas, inscrever leads, contactos, empresas e oportunidades, concluir tarefas e parar sequências; nenhuma destas ações envia mensagens. Pode listar grupos WhatsApp e ler as suas mensagens (cada mensagem traz o `message_id` a usar numa resposta). Pode configurar o envio automático de WhatsApp das sequências de tarefas (texto e modo de cada passo, limite diário e intervalo entre mensagens) e registar oposições a WhatsApp; os envios automáticos saem só pelo FastCRM aberto na sessão de um membro, nunca por esta via, e param sozinhos quando a pessoa responde ou se opõe. O conector nunca envia emails: pode guardar um email para uma lead ou contacto na lista «Emails para validar» (`queue_email`), ver essa lista e cancelar um email ainda por enviar; é o utilizador que revê e envia no FastCRM, pela caixa de correio ligada ao workspace. Pode listar as campanhas de email do Marketing e ler o tracking por destinatário (aberturas, cliques, bounces, cancelamentos e respostas), só em leitura.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    listWorkspaces as never,
    searchContacts as never,
    searchCompanies as never,
    listLeads as never,
    listOpportunities as never,
    listInvoices as never,
    createLead as never,
    createTask as never,
    addLeadTag as never,
    getWhatsAppConversation as never,
    getPipelineSummary as never,
    listMyOpenTasks as never,
    searchPublicCatalog as never,
    listTaskSequences as never,
    enrollInTaskSequence as never,
    completeTask as never,
    stopTaskSequence as never,
    listWhatsAppGroups as never,
    listWhatsAppCommunities as never,
    getWhatsAppGroupMessages as never,
    updateTaskSequenceStep as never,
    setWhatsAppAutoLimits as never,
    registerWhatsAppOptout as never,
    queueWhatsAppMessage as never,
    listQueuedWhatsAppMessages as never,
    cancelQueuedWhatsAppMessage as never,
    listWhatsAppAwaitingReply as never,
    listCalendarEvents as never,
    createAppointment as never,
    recordLeadOutcome as never,
    archiveLeads as never,
    fastcrmDirecao as never,
    listEmailCampaigns as never,
    getEmailCampaignTracking as never,
    queueEmail as never,
    listQueuedEmails as never,
    cancelQueuedEmail as never,
  ],
});
