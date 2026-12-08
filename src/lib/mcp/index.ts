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
import listEmailCampaigns from "./tools/list-email-campaigns";
import getEmailCampaignTracking from "./tools/get-email-campaign-tracking";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "fastcrm-mcp",
  title: "FastCRM",
  version: "0.7.0",
  instructions:
    "Ferramentas do FastCRM. Comece sempre por `list_workspaces` para obter o `workspace_id` do utilizador; todas as outras ferramentas exigem esse ID. Pode procurar contactos e empresas, listar leads, oportunidades e faturas, ver um resumo do pipeline, as suas tarefas abertas e pesquisar o catálogo público, criar leads e tarefas, e ler conversas do WhatsApp Pro. Os envios de WhatsApp não estão disponíveis por esta via. Os dados devolvidos respeitam as permissões do utilizador autenticado. Pode consultar sequências de tarefas, inscrever leads, contactos, empresas e oportunidades, concluir tarefas e parar sequências; nenhuma destas ações envia mensagens. Pode listar grupos WhatsApp e ler as suas mensagens, só em leitura. Pode listar as campanhas de email do Marketing e ler o tracking por destinatário (aberturas, cliques, bounces, cancelamentos e respostas), só em leitura.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    listWorkspaces,
    searchContacts,
    searchCompanies,
    listLeads,
    listOpportunities,
    listInvoices,
    createLead,
    createTask,
    addLeadTag,
    getWhatsAppConversation,
    getPipelineSummary,
    listMyOpenTasks,
    searchPublicCatalog,
    listTaskSequences,
    enrollInTaskSequence,
    completeTask,
    stopTaskSequence,
    listWhatsAppGroups,
    listWhatsAppCommunities,
    getWhatsAppGroupMessages,
    listEmailCampaigns,
    getEmailCampaignTracking,
  ],
});
