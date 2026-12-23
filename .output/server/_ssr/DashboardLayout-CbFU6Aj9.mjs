import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1, c as useSearchParams, n as NavLink, o as useNavigate$1, r as Navigate, t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { a as taskDueTimeLabel, i as taskDueHasTime, o as taskDueYmd, r as taskDueBucket, t as lisbonTodayYmd } from "./taskDue-DsE4qZDV.mjs";
import { t as supabase$1 } from "./client-47dmfLgg.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { t as cva } from "../_libs/class-variance-authority.mjs";
import { $ as Layers, A as Receipt, At as Award, B as PanelLeftClose, C as SquareCheckBig, Ct as CheckCheck, D as ShieldCheck, Dt as Bug, E as Shield, Et as CalendarCheck, F as Plug, G as MessageCircle, H as Monitor, I as Phone, J as ListTodo, K as Megaphone, L as PenTool, M as QrCode, Mt as ArrowUpDown, N as Puzzle, Nt as Activity, O as ScanText, Ot as Boxes, P as Plus, Q as LayoutGrid, R as Paperclip, S as Star, St as Circle, T as ShoppingBag, Tt as Calendar, U as Minimize2, V as Moon, W as MicOff, X as Link2, Y as ListChecks, Z as LayoutTemplate, _ as ThumbsDown, _t as Facebook, a as WandSparkles, at as Info, b as StickyNote, bt as Cpu, c as Video, ct as HeartPulse, d as UserPlus, dt as Globe, et as Landmark, f as UserCog, ft as GitBranch, g as ThumbsUp, gt as FileCheck, h as Timer, ht as FileQuestionMark, i as Warehouse, it as Instagram, j as Radio, jt as AtSign, k as Repeat, kt as Bell, l as UsersRound, lt as Headphones, m as Truck, mt as Flame, n as Workflow, nt as KeyRound, o as VolumeX, ot as Inbox, p as Tv, pt as FolderCog, q as MapPin, r as WifiOff, rt as Kanban, s as Volume2, st as Heart, t as Wrench, tt as Keyboard, u as UserSearch, ut as HandCoins, v as Sun, vt as ExternalLink, w as ShoppingBasket, wt as Camera, x as Stethoscope, xt as Coins, y as Store, yt as Euro, z as PanelLeftOpen } from "../_libs/lucide-react2.mjs";
import { t as ArrowLeft } from "../_libs/lucide-react3.mjs";
import { t as ArrowRight } from "../_libs/lucide-react4.mjs";
import { t as BookOpen } from "../_libs/lucide-react5.mjs";
import { a as ClipboardCheck, i as Mail, n as Send, o as Bot, r as MessageSquare, t as Upload } from "../_libs/lucide-react6.mjs";
import { a as Crown, i as Gauge, n as Newspaper, o as Briefcase, r as Mic, s as Brain, t as UserCheck } from "../_libs/lucide-react7.mjs";
import { a as CreditCard, i as LogOut, n as ShoppingCart, o as Building2, r as Package, t as User } from "../_libs/lucide-react8.mjs";
import { n as CalendarDays, t as Clock } from "../_libs/lucide-react10.mjs";
import { t as ChartColumn } from "../_libs/lucide-react11.mjs";
import { t as Check } from "../_libs/lucide-react12.mjs";
import { t as ChevronDown } from "../_libs/lucide-react13.mjs";
import { t as ChevronRight } from "../_libs/lucide-react15.mjs";
import { t as ChevronUp } from "../_libs/lucide-react16.mjs";
import { t as CircleCheckBig } from "../_libs/lucide-react18.mjs";
import { a as CircleX, i as Maximize2, n as RotateCcw, o as CircleCheck, r as Presentation, t as Trophy } from "../_libs/lucide-react19.mjs";
import { t as CircleQuestionMark } from "../_libs/lucide-react20.mjs";
import { t as ClipboardList } from "../_libs/lucide-react21.mjs";
import { t as Copy } from "../_libs/lucide-react23.mjs";
import { t as Eye } from "../_libs/lucide-react25.mjs";
import { t as FileText } from "../_libs/lucide-react26.mjs";
import { t as House } from "../_libs/lucide-react29.mjs";
import { t as LayoutDashboard } from "../_libs/lucide-react30.mjs";
import { t as Lightbulb } from "../_libs/lucide-react31.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react32.mjs";
import { t as Lock } from "../_libs/lucide-react33.mjs";
import { t as Menu } from "../_libs/lucide-react34.mjs";
import { t as RefreshCw } from "../_libs/lucide-react36.mjs";
import { t as Rocket } from "../_libs/lucide-react37.mjs";
import { t as Search } from "../_libs/lucide-react39.mjs";
import { t as Settings } from "../_libs/lucide-react40.mjs";
import { t as Sparkles } from "../_libs/lucide-react43.mjs";
import { t as Target } from "../_libs/lucide-react44.mjs";
import { t as TrendingUp } from "../_libs/lucide-react45.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react46.mjs";
import { t as Users } from "../_libs/lucide-react47.mjs";
import { t as X } from "../_libs/lucide-react48.mjs";
import { t as Zap } from "../_libs/lucide-react49.mjs";
import { a as DialogHeader, c as useConsent, i as DialogFooter, n as DialogContent, o as DialogTitle, r as DialogDescription, s as Label, t as Dialog } from "./dialog-CCokVciO.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { a as CardTitle, i as CardHeader, n as CardContent, r as CardDescription, t as Card } from "./card-Duu4acoD.mjs";
import { n as safeStorageGet, r as safeStorageSet } from "./safeBrowser-BSTr5WP2.mjs";
import { t as Badge } from "./badge-DNW3ANd3.mjs";
import { t as Input } from "./input-BtL2Ogkt.mjs";
import { n as useAuth } from "./AuthContext-k7f1-yoO.mjs";
import { t as emitKernelEvent } from "./kernelEmitter-By9blwFD.mjs";
import { n as useWorkspace } from "./WorkspaceContext-BihcQClV.mjs";
import { i as phoneQueryDigits, n as onlyDigits, t as matchesPhoneDigits } from "./phoneSearch-Bdixv6pK.mjs";
import { n as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { t as useMutation } from "../_libs/tanstack__react-query2.mjs";
import { t as toast } from "../_libs/sonner.mjs";
import { a as useWorkspaceInstance, i as useSubscription, r as useOptionalWorkspaceInstance } from "./SubscriptionContext-BI8QQQ1O.mjs";
import { a as useLeads, i as useBusinessContext, r as sanitizeIlikeTerm, t as Progress } from "./progress-CW0440BL.mjs";
import { t as normalizeSearchTerm } from "./normalize-ChuSwtJx.mjs";
import { n as useWorkspaceModules, t as ScrollArea } from "./scroll-area-CRQTb85L.mjs";
import { n as useStoreSettings } from "./useStoreSettings-DQ-Z-BKl.mjs";
import { t as useUserRole } from "./useUserRole-D2TQUlSy.mjs";
import { n as useCapability } from "./useCapability-DGzDZBof.mjs";
import { n as CollapsibleContent, r as CollapsibleTrigger, t as Collapsible } from "./collapsible-Ct2uArBC.mjs";
import { t as WorkspaceLogo } from "./WorkspaceLogo-C1HSIBJP.mjs";
import { t as instance } from "../_libs/i18next.mjs";
import { n as initReactI18next, t as useTranslation } from "../_libs/react-i18next.mjs";
import { t as Browser } from "../_libs/i18next-browser-languagedetector~retainers-DW8dGHyj~recovery-metrics-D6fAlYE9~project~fqmx4si3+[...].mjs";
import { t as formatDistanceToNow } from "../_libs/date-fns3.mjs";
import { t as pt } from "../_libs/date-fns5.mjs";
import { t as j } from "../_libs/next-themes.mjs";
import { i as TooltipTrigger$1, n as TooltipContent$1, r as TooltipProvider$1, t as Tooltip$1 } from "../_libs/radix-ui__react-tooltip.mjs";
import { n as AvatarFallback$1, r as AvatarImage$1, t as Avatar$1 } from "../_libs/radix-ui__react-avatar.mjs";
import { a as DropdownMenuItemIndicator, c as DropdownMenuRadioItem$1, d as DropdownMenuSubTrigger$1, f as DropdownMenuTrigger$1, i as DropdownMenuItem$1, l as DropdownMenuSeparator$1, n as DropdownMenuCheckboxItem$1, o as DropdownMenuLabel$1, r as DropdownMenuContent$1, s as DropdownMenuPortal, t as DropdownMenu$1, u as DropdownMenuSubContent$1 } from "../_libs/@radix-ui/react-dropdown-menu~retainers-DW8dGHyj~recovery-metrics-D6fAlYE9~projects-B~b6gsluir+[...].mjs";
import { t as _e } from "../_libs/cmdk.mjs";
import { t as Markdown } from "../_libs/react-markdown~retainers-DW8dGHyj~recovery-metrics-D6fAlYE9~projects-BWz364t-~offers-~tyor68pi+[...].mjs";
import { i as PopoverTrigger$1, n as PopoverContent$1, r as PopoverPortal, t as Popover$1 } from "../_libs/radix-ui__react-popover.mjs";
import { t as m } from "../_libs/elevenlabs__react.mjs";
import { n as AnimatePresence, t as motion } from "../_libs/framer-motion~retainers-DW8dGHyj~recovery-metrics-D6fAlYE9~projects-BWz364t-~offers-B~grc9qnlx.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/DashboardLayout-CbFU6Aj9.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var common_default$3 = {
	save: "Guardar",
	cancel: "Cancelar",
	"delete": "Eliminar",
	edit: "Editar",
	add: "Adicionar",
	create: "Criar",
	close: "Fechar",
	back: "Voltar",
	next: "Seguinte",
	previous: "Anterior",
	search: "Pesquisar",
	filter: "Filtrar",
	"export": "Exportar",
	"import": "Importar",
	loading: "A carregar...",
	noResults: "Sem resultados",
	confirm: "Confirmar",
	actions: "Ações",
	status: "Estado",
	name: "Nome",
	email: "Email",
	phone: "Telefone",
	date: "Data",
	value: "Valor",
	type: "Tipo",
	description: "Descrição",
	notes: "Notas",
	active: "Ativo",
	inactive: "Inativo",
	all: "Todos",
	none: "Nenhum",
	yes: "Sim",
	no: "Não",
	or: "ou",
	and: "e",
	from: "De",
	to: "Para",
	total: "Total",
	subtotal: "Subtotal",
	discount: "Desconto",
	quantity: "Quantidade",
	price: "Preço",
	amount: "Montante",
	currency: "Moeda",
	percentage: "Percentagem",
	priority: "Prioridade",
	high: "Alta",
	medium: "Média",
	low: "Baixa",
	urgent: "Urgente",
	pending: "Pendente",
	completed: "Concluído",
	open: "Aberto",
	closed: "Fechado",
	"new": "Novo",
	updated: "Atualizado",
	created: "Criado",
	modified: "Modificado",
	owner: "Proprietário",
	assignedTo: "Atribuído a",
	createdAt: "Criado em",
	updatedAt: "Atualizado em",
	viewAll: "Ver todos",
	viewMore: "Ver mais",
	showMore: "Mostrar mais",
	showLess: "Mostrar menos",
	selectAll: "Selecionar todos",
	deselectAll: "Desselecionar todos",
	noData: "Sem dados",
	error: "Erro",
	success: "Sucesso",
	warning: "Aviso",
	info: "Informação",
	copy: "Copiar",
	copied: "Copiado!",
	download: "Descarregar",
	upload: "Carregar",
	refresh: "Atualizar",
	retry: "Tentar novamente",
	required: "Obrigatório",
	optional: "Opcional",
	enabled: "Ativado",
	disabled: "Desativado",
	language: "Idioma",
	extensions: "Extensões",
	yourRole: "O seu cargo",
	profile: "Perfil",
	settings: "Definições",
	fieldUpdated: "Campo atualizado",
	errorUpdatingField: "Erro ao atualizar campo",
	dataAutoFilled: "Dados preenchidos automaticamente!",
	errorAutoFill: "Erro ao preencher dados",
	contactDeleted: "Contacto eliminado",
	errorDeletingContact: "Erro ao eliminar contacto",
	contactNotFound: "Contacto não encontrado",
	sectionInDevelopment: "Secção em desenvolvimento",
	updatedAgo: "Atualizado há {{time}}",
	yourAccessLevel: "O seu nível de acesso",
	sendEmail: "Enviar Email",
	inviteB2B: "Convidar B2B",
	newInvoice: "Nova Fatura",
	analyzeWithAI: "Analisar com IA",
	analyzing: "A analisar...",
	confirmDeleteTitle: "Eliminar Contacto",
	confirmDeleteDescription: "Tem a certeza? Esta ação não pode ser revertida.",
	inheritedFromCompany: "herdado da empresa",
	timeNow: "agora mesmo",
	timeMinutes: "{{count}} min",
	timeHours: "{{count}} horas",
	timeDays: "{{count}} dias",
	roleOwner: "Proprietário",
	roleAdmin: "Administrador",
	roleAgency: "Agência",
	roleAgent: "Vendas",
	roleViewer: "Suporte",
	observations: "Observações",
	file: "Ficheiro",
	selectFile: "Selecionar ficheiro",
	uploading: "A carregar...",
	noDocuments: "Sem documentos",
	clickToAdd: "Clique em Adicionar para carregar.",
	deleteDocument: "Eliminar Documento",
	confirmDeleteDocument: "Tem a certeza? O ficheiro será eliminado permanentemente.",
	restrictedAccess: "Acesso restrito à equipa financeira",
	creditActive: "Crédito Ativo"
};
var nav_default$3 = {
	home: "Início",
	objects: "Objetos",
	inbox: "Caixa de Entrada",
	ask: "Perguntar",
	automations: "Automações",
	intelligence: "Inteligência",
	revenue: "Receita",
	reports: "Relatórios",
	marketplace: "Marketplace",
	settings: "Definições",
	profile: "Perfil",
	signOut: "Terminar sessão",
	signIn: "Iniciar sessão",
	startFree: "Começar Grátis",
	features: "Funcionalidades",
	pricing: "Preços",
	faq: "FAQ",
	fastclub: "FastClub",
	askFastcrm: "Pergunte ao FastCRM sobre a sua receita",
	helpSupport: "Ajuda & Suporte",
	helpResources: "Recursos e assistência",
	knowledgeBase: "Base de Conhecimento",
	videoTutorials: "Tutoriais em Vídeo",
	documentation: "Documentação",
	keyboardShortcuts: "Atalhos de Teclado",
	tipsAndTricks: "Dicas & Truques",
	supportChat: "Chat de Suporte",
	reportBug: "Reportar Problema",
	knowledgeBaseWip: "Base de conhecimento em desenvolvimento",
	supportChatWip: "Chat de suporte em desenvolvimento",
	tutorialsWip: "Tutoriais em vídeo em desenvolvimento",
	bugReportWip: "Formulário de reporte em desenvolvimento",
	shortcutsInfo: "Atalhos de teclado: Ctrl+K para pesquisa global",
	tipsEnabled: "Dicas ativadas!",
	saasManagement: "Gestão SaaS",
	backToFastcrm: "Voltar ao FastCRM",
	quickActions: "Quick Actions",
	favorites: "Favoritos",
	commandCenter: "Command Center",
	executiveBrief: "Brief Executivo",
	aiCeoCopilot: "AI CEO Copilot",
	contextOs: "Context OS",
	impactMap: "Mapa de Impacto",
	revenueFlightControl: "Revenue Flight Control",
	groupReports: "Relatórios",
	reportsOverview: "Visão Geral",
	reportsKpis: "KPIs",
	reportsGoalsResults: "Metas vs Resultados",
	reportsForecasts: "Previsões",
	reportsConsumption: "Consumo",
	groupCrm: "CRM",
	leads: "Leads",
	contacts: "Contactos",
	companies: "Empresas",
	pipeline: "Pipeline",
	lifecycle: "Ciclo de Vida",
	fastmatch: "FastMatch",
	scheduling: "Agendamento",
	groupCommunication: "Comunicação",
	whatsapp: "WhatsApp",
	email: "Email",
	internalFeed: "Mural Interno",
	templates: "Templates",
	groupPerformance: "Performance",
	performanceDashboard: "Dashboard",
	performanceGoals: "Metas",
	leaderboard: "Leaderboard",
	challenges: "Desafios",
	recognitions: "Reconhecimentos",
	tvMode: "TV Mode",
	performanceSettings: "Configurações",
	groupSales: "Vendas",
	proposals: "Propostas",
	invoices: "Faturas",
	products: "Produtos",
	orderNotes: "Notas de Encomenda",
	packagesBundles: "Pacotes & Bundles",
	groupMarketing: "Marketing",
	emailCampaigns: "Campanhas Email",
	landingPages: "Landing Pages",
	bioOs: "Bio OS",
	prospecting: "Prospecção",
	funnels: "Funis",
	leadEnricher: "Lead Enricher",
	googleLocal: "Google Local",
	professionalProspecting: "Prospecção Profissional",
	groupProcurement: "Compras",
	procurementDashboard: "Dashboard Compras",
	procurementNeeds: "Necessidades",
	procurementSuppliers: "Fornecedores",
	procurementRequests: "Requisições",
	procurementOrders: "Ordens de Compra",
	procurementReceipts: "Receção",
	procurementInvoices: "Faturas Fornecedor",
	procurementCatalog: "Catálogo",
	procurementPriceImport: "Importar Preços",
	procurementProjects: "Projetos",
	procurementRfqs: "RFQs",
	procurementRfqsDashboard: "Dashboard RFQs",
	groupB2b: "Portal B2B",
	b2bOrders: "Notas Encomenda",
	b2bApprovals: "Aprovações",
	b2bClients: "Clientes B2B",
	b2bProducts: "Produtos B2B",
	b2bStock: "Stock",
	b2bConfig: "Configuração",
	groupOnlineStore: "Loja Online",
	storeProducts: "Produtos",
	storeOrders: "Encomendas",
	storeCategories: "Categorias",
	storeCoupons: "Cupões",
	storeAnalytics: "Analytics",
	storeTemplates: "Templates da loja",
	storeSettings: "Definições",
	groupC2c: "Marketplace C2C",
	c2cMarketplace: "Marketplace",
	c2cSellerArea: "Área Vendedor",
	c2cMyListings: "Meus Anúncios",
	c2cMessages: "Mensagens C2C",
	c2cAnalytics: "Analytics",
	c2cBoost: "Impulsionar",
	c2cSponsors: "Sponsors",
	c2cSellers: "Vendedores",
	c2cAffiliates: "Afiliados",
	c2cReferrals: "Referências",
	c2cAffiliateAdmin: "Admin Afiliados",
	groupFastclub: "FastClub",
	fastclubOpen: "Abrir FastClub",
	fastclubApplications: "Candidaturas",
	groupTools: "Ferramentas",
	aiAssistants: "Assistentes IA",
	aiEmployees: "AI Employees",
	knowledgeBaseNav: "Knowledge Base",
	integrations: "Integrações",
	seoGrowth: "SEO & Growth",
	conversationalEngine: "Motor Conversacional",
	systemHealth: "System Health",
	eventMap: "Event Map",
	toolsSettings: "Configurações",
	groupStudentJourney: "Student Journey",
	studentPanel: "Painel",
	studentProfiles: "Perfis",
	studentCourses: "Cursos",
	studentCohorts: "Turmas",
	groupInstagramLooter: "Instagram Looter",
	igGlobalSearch: "Busca Global",
	igHashtags: "Hashtags",
	igLocation: "Localização",
	igExplore: "Explore",
	igCollections: "Colecções",
	igLeads: "Leads",
	igSettings: "Configurações",
	searchMenu: "Pesquisar menu...",
	noResults: "Nenhum resultado encontrado",
	addFavorite: "Adicionar aos favoritos",
	removeFavorite: "Remover dos favoritos",
	groupSecurity: "Segurança",
	securityDashboard: "Dashboard",
	securityPartnerRequests: "Pedidos de Parceiro",
	securityLeads: "Leads de Segurança",
	securityProposals: "Propostas",
	securityClients: "Clientes",
	securitySites: "Locais de Instalação",
	securitySystems: "Sistemas",
	securityEquipment: "Equipamentos",
	securityContracts: "Contratos",
	securityDocuments: "Documentos",
	securityMaintenance: "Manutenção",
	securityOccurrences: "Ocorrências",
	securityRenewals: "Renovações",
	securityManagement: "Direção",
	groups: "Grupos",
	telegram: "Telegram",
	perfDashboard: "Dashboard",
	perfMetrics: "Métricas & Metas",
	perfLeaderboard: "Leaderboard",
	perfChallenges: "Desafios",
	perfRecognition: "Reconhecimentos",
	perfTvMode: "TV Mode",
	perfSettings: "Configurações",
	automationsNav: "Automações",
	metodoVision: "Método Vision",
	credit: "Crédito",
	community: "Comunidade",
	c2cOrders: "Encomendas",
	c2cModeration: "Moderação",
	securityPartnerReq: "Pedidos de Parceiro",
	securitySitesNav: "Locais de Instalação",
	securitySystemsNav: "Sistemas",
	securityEquipmentNav: "Equipamentos",
	securityContractsNav: "Contratos",
	securityDocumentsNav: "Documentos",
	securityMaintenanceNav: "Manutenção",
	securityOccurrencesNav: "Ocorrências",
	securityRenewalsNav: "Renovações",
	securityManagementNav: "Gestão"
};
var dashboard_default$3 = {
	welcome: "Bem-vindo",
	goodMorning: "Bom dia, {{name}}",
	goodAfternoon: "Boa tarde, {{name}}",
	goodEvening: "Boa noite, {{name}}",
	dayStatus: "Aqui está o resumo do seu dia.",
	revenue: "Receita",
	activeDeals: "Negócios Ativos",
	newLeads: "Novos Leads",
	conversionRate: "Taxa de Conversão",
	pipeline: "Pipeline",
	forecast: "Previsão",
	forecastConfidence: "Confiança da Previsão",
	healthScore: "Score de Saúde",
	dealsAtRisk: "Negócios em Risco",
	aiInsights: "Insights IA",
	aiSuggestions: "Sugestões IA",
	automationSuggestions: "Sugestões de Automação",
	recentActivity: "Atividade Recente",
	quickActions: "Ações Rápidas",
	pipelineSnapshot: "Resumo do Pipeline",
	salesProgress: "Progresso de Vendas",
	weeklyChart: "Gráfico Semanal",
	myTasks: "As minhas Tarefas",
	smartAlerts: "Alertas Inteligentes",
	nextActions: "Próximas Ações",
	efficiency: "Eficiência",
	revenueOverview: "Visão Geral de Receita",
	pipelineComparison: "Comparação de Pipelines",
	viewFullComparison: "Ver comparação completa",
	healthIndex: "Índice de Saúde",
	riskRatio: "Rácio de Risco",
	velocityIndex: "Índice de Velocidade",
	revenueShare: "Quota de Receita",
	deals: "negócios",
	executiveInsights: "Insights Executivos",
	noPipelinesData: "Dados insuficientes para comparação de pipelines.",
	minDealsRequired: "Mínimo de 5 negócios ativos por pipeline.",
	home: "Início",
	buildCRM: "Constrói o teu CRM. Faz crescer a tua receita.",
	"new": "Novo",
	newLead: "Novo Lead",
	newOpportunity: "Nova Oportunidade",
	newContact: "Novo Contacto",
	newCompany: "Nova Empresa",
	newTask: "Nova Tarefa",
	revenueForecast: "Previsão de Receita",
	highConfidence: "Alta confiança",
	mediumConfidence: "Média confiança",
	lowConfidence: "Baixa confiança",
	insufficientData: "Dados insuficientes",
	expectedCase: "Caso esperado",
	opportunities: "oportunidades",
	riskAdjusted: "Ajustado ao risco",
	stageWeighted: "Ponderado por etapa",
	gross: "Bruto",
	noForecastAvailable: "Previsão de receita ainda não disponível.",
	pipelineHealth: "Saúde do Pipeline",
	healthy: "Saudável",
	watch: "Atenção",
	atRisk: "Em Risco",
	critical: "Crítico",
	dataQuality: "Qualidade dos Dados",
	completeness: "Completude",
	missingValue: "Sem valor",
	missingCloseDate: "Sem data de fecho",
	momentum: "Momentum",
	active7d: "Ativos (7d)",
	stale: "Parados",
	noDataAvailable: "Dados não disponíveis",
	isMyForecastRealistic: "A Minha Previsão É Realista?",
	forecastWellSupported: "A sua previsão está bem suportada por dados.",
	forecastModerateConfidence: "Alguns negócios não têm dados — previsão com confiança moderada.",
	forecastUnreliable: "Muitos negócios sem dados ou em risco — previsão pode não ser fiável.",
	revenueByHealth: "Receita por Saúde",
	risk: "Risco",
	forecastBlockers: "Bloqueios da Previsão",
	dealsWithoutValue: "negócios sem valor",
	dealsWithoutCloseDate: "negócios sem data de fecho",
	dealsAtRiskLabel: "negócios em risco",
	slowStages: "Etapas Lentas",
	dExpected: "{{avg}}d / {{expected}}d esperado",
	noDealsAtRisk: "Nenhum negócio em risco neste momento 🎉",
	revenueBrain: "Revenue Brain",
	productSignals: "Sinais de Produto",
	live: "Ao vivo",
	signups: "registos",
	activated: "ativados",
	qualified: "qualificados",
	pipelineFunnel: "pipeline",
	noProductSignals: "Sem sinais de produto",
	configureWebhook: "Configure a integração webhook para receber eventos de signup, ativação e upgrade.",
	viewAllSignals: "Ver todos os sinais →",
	active: "ativo(s)",
	welcomeStartupTitle: "O teu CRM SaaS está pronto!",
	welcomeStartupTip: "Começa por criar o teu primeiro deal para ver o pipeline em ação.",
	welcomeStartupAction: "Criar primeiro deal",
	welcomeSMBTitle: "O teu CRM está configurado!",
	welcomeSMBTip: "Importa os teus contactos existentes para começar a gerir o pipeline.",
	welcomeSMBAction: "Importar contactos",
	welcomeB2BTitle: "Pipeline B2B ativo!",
	welcomeB2BTip: "Começa por adicionar as empresas-alvo para construir o teu pipeline B2B.",
	welcomeB2BAction: "Adicionar empresa",
	welcomeGenericTitle: "Tudo pronto!",
	welcomeGenericTip: "Explora o dashboard e começa a adicionar leads ao teu pipeline.",
	welcomeGenericAction: "Explorar",
	activeBundle: "Bundle ativo",
	forecastTrend: "Tendência da Previsão",
	expected: "Esperado",
	stageWtd: "Pond. Etapa",
	best: "Melhor",
	worst: "Pior",
	riskAdj: "Aj. Risco",
	bestCase: "Melhor Caso",
	worstCase: "Pior Caso",
	leads: "Leads",
	thisWeek: "{{count}} esta semana",
	activeOpportunities: "Oportunidades Ativas",
	proposalsSent: "Propostas Enviadas",
	proposalsPending: "Propostas Pendentes",
	revenueForecastKPI: "Previsão de Receita",
	leadsTooltip: "Novos leads captados hoje e nos últimos 7 dias. Um aumento indica maior interesse no seu negócio.",
	opportunitiesTooltip: "Oportunidades em progresso no pipeline. O valor representa o potencial total de receita.",
	proposalsSentTooltip: "Total de propostas enviadas este mês. Compare com meses anteriores para avaliar a atividade comercial.",
	proposalsPendingTooltip: "Propostas aguardando resposta do cliente. Propostas antigas podem precisar de follow-up.",
	revenueForecastTooltip: "Receita prevista baseada nas oportunidades ponderadas pela probabilidade de fecho.",
	quickNav: "Navegação Rápida",
	crm: "CRM",
	crmDesc: "Pipeline e gestão",
	leadsNav: "Leads",
	leadsDesc: "Novos contactos",
	opportunitiesNav: "Oportunidades",
	opportunitiesDesc: "Negócios ativos",
	inbox: "Inbox",
	inboxDesc: "Mensagens",
	proposals: "Propostas",
	proposalsDesc: "Orçamentos",
	automations: "Automações",
	automationsDesc: "Workflows",
	contacts: "Contactos",
	contactsDesc: "Base de dados",
	companies: "Empresas",
	companiesDesc: "Organizações",
	formStudio: "Form Studio",
	settings: "Definições",
	smartAlertsTitle: "Alertas Inteligentes",
	allCaughtUp: "Tudo em dia!",
	noAlertsNeeded: "Nenhum alerta que exija ação",
	criticalCount: "{{count}} crítico(s)",
	nextActionsTitle: "Próximas Ações",
	mostImportantToday: "Tarefas mais importantes para hoje",
	allDone: "Tudo em dia!",
	noPendingTasks: "Não há tarefas pendentes.",
	overdue: "Atrasado",
	today: "Hoje",
	overdueCount: "{{count}} atrasada(s)",
	viewAllTasks: "Ver todas as tarefas ({{count}})",
	followUp: "Follow-up",
	call: "Chamada",
	email: "Email",
	meeting: "Reunião",
	task: "Tarefa",
	totalValue: "Valor total: {{value}}",
	stalledStages: "{{count}} etapa(s) parada(s)",
	stalledCount: "{{count}} parado(s)",
	noOpportunities: "Sem oportunidades",
	createFirstOpportunity: "Crie a primeira oportunidade para ver o pipeline.",
	viewFullPipeline: "Ver pipeline completo",
	opportunityCount: "{{count}} oportunidade",
	opportunityCount_plural: "{{count}} oportunidades",
	valueLabel: "Valor: {{value}}",
	noMovement7d: "⚠️ {{count}} sem movimento há +7 dias",
	automationSuggestionsTitle: "Sugestões de Automação",
	newCount: "{{count}} nova(s)",
	viewAllSuggestions: "Ver todas as sugestões",
	warRoom: "War Room",
	warRoomSubtitle: "Semana {{week}} · Dashboard de decisão operacional",
	refresh: "Atualizar",
	weeklyRemainingTitle: "O que falta esta semana",
	revenueGapLabel: "Gap de {{value}} → estimativa baseada em conversão",
	targetGoalBanner: "🎯 Para atingir a meta esta semana precisamos de:",
	leadsLabel: "Leads",
	meetingsLabel: "Reuniões",
	proposalsLabel: "Propostas",
	dealsLabel: "Negócios Fechados",
	newDealsLabel: "Negócios Criados",
	qualifiedLeads: "Leads Qualificados",
	completed: "Concluído",
	remaining: "faltam ({{actual}}/{{target}})",
	gapEstimate: "+{{count}} estimados pelo gap",
	todayActionPlan: "Plano de Ação — Hoje",
	noActionsToday: "Sem ações urgentes recomendadas para hoje.",
	noActionsTodayHint: "O pipeline está estável. Aproveite para rever métricas ou planear a próxima semana.",
	todayRecommends: "Hoje o sistema recomenda {{count}} ações prioritárias:",
	callLead: "Ligar {{name}}",
	leadScoreLabel: "Lead score {{score}}",
	followUpProposal: "Follow-up proposta {{title}}",
	viewsCount: "{{count}} visualizações",
	reactivateDeal: "Reativar {{title}}",
	noValue: "Sem valor",
	viewAll: "Ver tudo",
	executiveDailyBrief: "Executive Daily Brief",
	noBriefGenerated: "Nenhum brief diário gerado.",
	noBriefHint: "Gere o brief para obter um resumo executivo do dia com riscos e ações.",
	generating: "A gerar...",
	generateBrief: "Gerar Brief",
	summary: "Resumo",
	weeklyStatus: "Status Semanal",
	mainRisk: "Risco Principal",
	opportunity: "Oportunidade",
	todayActions: "Ações para Hoje",
	viewFull: "Ver completo",
	pipelineHealthAt: "Pipeline health a {{score}}%",
	noIndividualDealsButLowHealth: "Nenhum deal individual sinalizado, mas a saúde geral está baixa. Revise a qualidade dos dados ou a velocidade por etapa do pipeline.",
	noDealsAtRiskHint: "Sem riscos identificados. Reveja as métricas do pipeline ou crie novas oportunidades.",
	coverageLabel: "Cobertura",
	stagnationLabel: "Estagnação",
	dataLabel: "Dados",
	revenueImpact: "Impacto em Receita",
	valueAtRisk: "Valor em risco",
	weeklyTargetPct: "% da meta semanal",
	healthyPipeline: "Pipeline saudável com cobertura de {{coverage}}x. A maioria dos deals está a progredir normalmente.",
	healthyAction: "Manter cadência de follow-ups e focar em fechar deals maduros.",
	riskPipeline: "Pipeline em risco — {{reasons}}.",
	riskPipelineFallback: "vários indicadores abaixo do ideal",
	riskReasonStalled: "{{pct}}% dos deals estão estagnados",
	riskReasonMissing: "{{pct}}% sem data de fecho",
	riskReasonCoverage: "cobertura de pipeline baixa ({{ratio}}x)",
	riskAction: "Priorizar contacto com deals parados e preencher dados em falta.",
	criticalPipeline: "Pipeline crítico — estagnação alta ({{pct}}%), dados incompletos e cobertura insuficiente.",
	criticalAction: "Requalificar pipeline: remover deals mortos e focar nos viáveis.",
	healthScoreTooltip: "Score = 100 − (Estagnação×40) − (Dados em falta×30) + (Cobertura×30). Valores de 0 a 100.",
	warRoomSituation: "Objetivo - Situação Semanal",
	reachable: "Alcançável",
	atRiskStatus: "Em Risco",
	criticalStatus: "Crítico",
	weeklyTargetCard: "Meta Semanal",
	closedRevenue: "Receita Fechada",
	likelyPipeline: "Pipeline Provável",
	remainingGap: "Gap Restante",
	ofTarget: "de atingir meta",
	progressToTarget: "Progresso para meta",
	closedLabel: "Fechado",
	likelyLabel: "Provável",
	gapLabelBar: "Gap",
	ofTargetPct: "{{pct}}% da meta",
	probabilityLabel: "{{pct}}% probabilidade",
	priorityDeals: "Deals Prioritários",
	noPriorityDeals: "Sem deals prioritários no momento.",
	noPriorityDealsHint: "Crie oportunidades ou atualize os deals existentes.",
	daysInactive: "{{days}}d sem atividade",
	noCloseDate: "Sem data de fecho",
	hotDealClose: "Deal quente — fechar agora",
	highValueFocus: "Alto valor — manter foco",
	openDeal: "Abrir deal",
	callActionTitle: "Ligar",
	followUpActionTitle: "Follow-up",
	aiWeeklyStrategy: "Estratégia Semanal IA",
	loadingStrategy: "A carregar estratégia...",
	weekPriorities: "Prioridades da Semana",
	actionsForToday: "Ações para Hoje",
	gapAnalysisTitle: "Análise de Gap",
	mainRiskTitle: "Risco Principal",
	hiddenOpportunity: "Oportunidade Escondida",
	callHotLeads: "Ligar Leads Hot",
	scheduleMeeting: "Agendar Reunião",
	sendFollowUp: "Enviar Follow-up",
	reactivateDealsAction: "Reativar Deals",
	targets: "Metas",
	weeklyTargetsTitle: "Metas Semanais",
	revenueMetricLabel: "Receita (€)",
	dealsClosedLabel: "Negócios Fechados",
	saveTargets: "Guardar Metas",
	targetsUpdated: "Metas semanais atualizadas",
	conversionRatiosTitle: "Taxas de Conversão",
	leadToMeeting: "Lead → Reunião (%)",
	meetingToProposal: "Reunião → Proposta (%)",
	proposalToDeal: "Proposta → Deal (%)",
	healthWeightsTitle: "Pesos da Saúde do Pipeline",
	stalledWeightLabel: "Peso Estagnação",
	missingDataWeightLabel: "Peso Dados em Falta",
	coverageWeightLabel: "Peso Cobertura",
	exportCsv: "CSV",
	exportPdf: "PDF"
};
var crm_default$3 = {
	leads: "Leads",
	contacts: "Contactos",
	companies: "Empresas",
	opportunities: "Oportunidades",
	deals: "Negócios",
	addLead: "Adicionar Lead",
	addContact: "Adicionar Contacto",
	addCompany: "Adicionar Empresa",
	addDeal: "Adicionar Negócio",
	editLead: "Editar Lead",
	editContact: "Editar Contacto",
	editCompany: "Editar Empresa",
	editDeal: "Editar Negócio",
	deleteLead: "Eliminar Lead",
	deleteContact: "Eliminar Contacto",
	deleteCompany: "Eliminar Empresa",
	deleteDeal: "Eliminar Negócio",
	leadName: "Nome do Lead",
	contactName: "Nome do Contacto",
	companyName: "Nome da Empresa",
	dealName: "Nome do Negócio",
	viewName: "Nome da vista",
	viewType: "Tipo de vista",
	dealValue: "Valor do Negócio",
	stage: "Etapa",
	pipeline: "Pipeline",
	probability: "Probabilidade",
	expectedCloseDate: "Data de Fecho Prevista",
	source: "Origem",
	industry: "Setor",
	website: "Website",
	address: "Morada",
	city: "Cidade",
	country: "País",
	tags: "Etiquetas",
	assignedTo: "Atribuído a",
	lastActivity: "Última Atividade",
	timeline: "Cronologia",
	activities: "Atividades",
	tasks: "Tarefas",
	proposals: "Propostas",
	invoices: "Faturas",
	files: "Ficheiros",
	customFields: "Campos Personalizados",
	kanbanView: "Vista Kanban",
	tableView: "Vista Tabela",
	listView: "Vista Lista",
	filters: "Filtros",
	sortBy: "Ordenar por",
	groupBy: "Agrupar por",
	noLeads: "Sem leads",
	noContacts: "Sem contactos",
	noCompanies: "Sem empresas",
	noDeals: "Sem negócios",
	convertToContact: "Converter em Contacto",
	convertToDeal: "Converter em Negócio",
	won: "Ganho",
	lost: "Perdido",
	qualification: "Qualificação",
	negotiation: "Negociação",
	proposal: "Proposta",
	closing: "Fecho",
	identification: "Identificação",
	identificationDesc: "Dados pessoais e fiscais do cliente.",
	entityType: "Tipo de Entidade",
	fullName: "Nome Completo",
	clientNumber: "Nº Cliente",
	nif: "NIF",
	enterNif: "Introduza o NIF...",
	commercialName: "Nome Comercial",
	commercialNamePlaceholder: "Nome comercial ou marca",
	mainEmail: "Email Principal",
	mobile: "Telemóvel",
	hasWhatsapp: "WhatsApp confirmado",
	whatsappNumber: "Número WhatsApp",
	addressSection: "Morada",
	addressDesc: "Endereço e localização do cliente.",
	streetAddress: "Endereço",
	streetAddressPlaceholder: "Rua, número, andar...",
	locality: "Localidade",
	localityPlaceholder: "Cidade ou vila",
	postalCode: "Código Postal",
	postalCodePlaceholder: "0000-000",
	fiscalAddress: "Morada Fiscal",
	notesObservations: "Notas & Observações",
	notesDesc: "Notas internas e contexto do cliente.",
	notesPlaceholder: "Adicione notas, contexto ou observações importantes sobre este cliente...",
	professionalProfile: "Perfil Profissional (ENI)",
	professionalProfileDesc: "Informação profissional associada à atividade do ENI.",
	caeCode: "Código CAE",
	caePlaceholder: "Código de atividade económica",
	caeDescription: "Descrição CAE",
	caeDescPlaceholder: "Descrição da atividade",
	businessArea: "Área de Atuação",
	fiscalRegime: "Regime Fiscal",
	activityStart: "Início de Atividade",
	clientTypes: "Tipo de Clientes",
	commercialProfile: "Perfil Comercial",
	commercialProfileDesc: "Dados comerciais e status do cliente.",
	clientLabel: "Cliente",
	clientStatus: "Status do Cliente",
	clientSince: "Cliente Desde",
	priceTier: "Escalão de Preço",
	noPriceTier: "Sem escalão",
	leadSource: "Fonte do Lead",
	financial: "Financeiro & Pagamentos",
	financialDesc: "Condições de pagamento e crédito.",
	paymentConditions: "Condições Pagamento",
	paymentMethod: "Forma de Pagamento",
	creditLimit: "Plafond de Crédito",
	creditActiveLabel: "Plafond Ativo",
	documents: "Documentos",
	documentsDesc: "Contratos, acordos e comprovativos.",
	addDocument: "Adicionar Documento",
	documentType: "Tipo de Documento",
	selectType: "Selecione o tipo",
	notesAboutDoc: "Notas sobre o documento...",
	aiInsights: "IA & Insights",
	aiInsightsDesc: "Análise automática e sugestões inteligentes.",
	generateInsights: "Gerar Insights",
	generatingInsights: "A analisar...",
	aiSummary: "Resumo IA",
	nextSuggestedAction: "Próxima Ação Sugerida",
	identifiedType: "Tipo identificado:",
	lastAnalysis: "Última análise:",
	clickGenerateInsights: "Clique em \"Gerar Insights\" para obter análise e sugestões IA.",
	conversion: "conversão",
	temperatureHot: "Quente",
	temperatureWarm: "Morno",
	temperatureCold: "Frio",
	entityConsumidorFinal: "Consumidor Final",
	entityEni: "Empresário em Nome Individual (ENI)",
	entityEmpresa: "Empresa (Lda/SA)",
	statusAtivo: "Ativo",
	statusInativo: "Inativo",
	statusSemCompras: "Não compra há muito",
	col_lead: "Lead",
	col_email: "Email",
	col_phone: "Telefone",
	col_externalEmail: "Email Externo",
	col_fax: "Fax",
	col_source: "Origem",
	col_status: "Status",
	col_leadType: "Tipo",
	col_tags: "Tags",
	col_company: "Empresa",
	col_companyStatus: "Estado Empresa",
	col_address: "Morada",
	col_city: "Cidade",
	col_county: "Concelho",
	col_parish: "Freguesia",
	col_region: "Região",
	col_postalCode: "Código Postal",
	col_latitude: "Latitude",
	col_longitude: "Longitude",
	col_temperature: "Temperatura",
	col_temperatureDesc: "Classificação IA",
	col_score: "Score",
	col_scoreDesc: "Pontuação 0-100",
	col_aiLeadType: "Tipo Lead IA",
	col_nextAction: "Próxima Ação",
	col_insight: "Insight IA",
	col_lastAnalysis: "Última Análise",
	col_sla: "SLA",
	col_slaDesc: "Tempo desde último contacto",
	col_estimatedValue: "Potencial €",
	col_conversionProb: "Prob. %",
	col_automation: "Automação",
	col_assignedTo: "Responsável",
	col_lastContact: "Último Contacto",
	col_businessCategory: "Categoria Negócio",
	col_services: "Serviços",
	col_taxId: "NIF",
	col_foundingDate: "Data Fundação",
	col_capitalSocial: "Capital Social",
	col_legalNature: "Natureza Jurídica",
	col_caeCodes: "Códigos CAE",
	col_caeDescription: "Descrição CAE",
	col_website: "Website",
	col_linkedin: "LinkedIn",
	col_facebook: "Facebook",
	col_instagram: "Instagram",
	col_twitter: "Twitter/X",
	col_googlePlaceId: "Google Place ID",
	col_rating: "Avaliação",
	col_reviewsCount: "Nº Reviews",
	col_priceLevel: "Nível Preço",
	col_instagramId: "Instagram ID",
	col_whatsappId: "WhatsApp ID",
	col_externalUsername: "Username Externo",
	col_createdAt: "Criado Em",
	col_updatedAt: "Atualizado Em",
	col_contact: "Contacto",
	col_clientNumber: "Nº Cliente",
	col_jobTitle: "Cargo",
	col_type: "Tipo",
	col_typeDesc: "Decisor/Influenciador/etc",
	col_notes: "Notas",
	col_abcCategory: "Categoria ABC",
	col_clientStatus: "Estado Cliente",
	col_industry: "Indústria",
	col_size: "Dimensão",
	col_employeeCount: "Funcionários",
	col_annualRevenue: "Faturação",
	col_googleRating: "Rating Google",
	col_contactsCount: "Contactos",
	col_contactsCountDesc: "Nº de contactos associados",
	col_opportunitiesCount: "Oportunidades",
	col_opportunitiesCountDesc: "Nº de oportunidades",
	col_socialPresence: "Redes Sociais",
	filterTemperature: "Temperatura",
	filterStatus: "Estado",
	filterActivity: "Atividade",
	filterSmartFilters: "Filtros Inteligentes",
	filterHot: "Quente",
	filterWarm: "Morno",
	filterCold: "Frio",
	filterNew: "Novos",
	filterContacted: "Contactados",
	filterQualified: "Qualificados",
	filterInProposal: "Em proposta",
	filterLost: "Perdidos",
	filterWaitingReply: "À espera de resposta",
	filterNoReply48h: "Sem resposta há +48h",
	filterActiveConversation: "Em conversa ativa",
	filterMaxPriority: "🔥 Prioridade máxima",
	filterReadyToConvert: "✅ Prontos para converter",
	filterNurture: "🌱 Para nutrir",
	filterAtRisk: "⚠️ Em risco de perder",
	filterActiveClients: "Clientes Ativos",
	filterProspects: "Prospetos",
	filterLeads: "Leads",
	filterInactive: "Inativos",
	filterSizeMicro: "Micro (1-9)",
	filterSizeSmall: "Pequena (10-49)",
	filterSizeMedium: "Média (50-249)",
	filterSizeLarge: "Grande (250+)",
	filterIndTech: "Tecnologia",
	filterIndServices: "Serviços",
	filterIndRetail: "Retalho",
	filterIndManufacturing: "Indústria",
	filterIndOther: "Outros",
	filterRecentContact: "Contactadas recentemente",
	filterNoContact30d: "Sem contacto há +30 dias",
	filterNeverContacted: "Nunca contactadas",
	filterSize: "Dimensão",
	filterIndustry: "Indústria",
	tabLeads: "Leads",
	tabSmartLists: "Listas Inteligentes",
	tabAutomations: "Automações",
	tabImport: "Importar",
	tabCompanies: "Empresas",
	tabBulkActions: "Ações em Massa",
	sortNewest: "Mais recentes",
	sortOldest: "Mais antigos",
	sortOldestFem: "Mais antigas",
	sortHighestScore: "Maior score",
	sortLowestScore: "Menor score",
	sortHighestValue: "Maior potencial",
	sortLastContact: "Último contacto",
	sortNameAsc: "Nome (A-Z)",
	sortNameDesc: "Nome (Z-A)",
	sortCompanyAsc: "Empresa (A-Z)",
	sortHotFirst: "Quentes primeiro",
	sortColdFirst: "Frios primeiro",
	sortHighestRevenue: "Maior receita",
	"import": "Importar",
	newLead: "Novo Lead",
	refresh: "Atualizar",
	searchLeads: "Pesquisar leads...",
	searchCompanies: "Pesquisar empresas...",
	searchContacts: "Pesquisar contactos...",
	searchOpportunities: "Pesquisar oportunidades...",
	selected: "selecionado(s)",
	selectedFem: "selecionada(s)",
	analyzeAI: "Analisar com IA",
	analyzeLinkedIn: "Analisar LinkedIn",
	"export": "Exportar",
	"delete": "Eliminar",
	sendMessage: "Enviar mensagem",
	createOpportunity: "Criar oportunidade",
	activateAutomation: "Ativar automação",
	archive: "Arquivar",
	newCompany: "Nova Empresa",
	newContact: "Novo contacto",
	newOpportunity: "Nova Oportunidade",
	noLeadsYet: "Ainda não há leads",
	noLeadsDesc: "Quando entrarem leads, a IA vai organizá-los por ti",
	noCompaniesYet: "Ainda não há empresas",
	noCompaniesDesc: "Quando entrarem empresas, a IA vai organizá-las por ti",
	noContactsYet: "Ainda não há contactos",
	noContactsDesc: "Quando entrarem contactos, a IA vai organizá-los por ti",
	noOpportunitiesFound: "Nenhuma oportunidade encontrada",
	show: "Mostrar",
	perPage: "por página",
	totalLeads: "{{count}} lead no total",
	totalLeads_plural: "{{count}} leads no total",
	totalCompanies: "{{count}} empresa no total",
	totalCompanies_plural: "{{count}} empresas no total",
	totalContactsLabel: "contactos",
	pageOf: "Página {{current}} de {{total}}",
	leadsDeleted: "{{count}} lead(s) eliminados",
	errorDeletingLeads: "Erro ao eliminar leads",
	leadAnalyzed: "Lead analisado com sucesso",
	rateLimitReached: "Limite de requisições atingido. Tente novamente em alguns minutos.",
	aiCreditsExhausted: "Créditos de IA esgotados. Adicione mais créditos para continuar.",
	errorAnalyzing: "Erro ao analisar lead",
	analyzingLeads: "A analisar {{count}} leads...",
	leadsAnalyzed: "{{successful}} leads analisados com sucesso",
	leadsAnalyzedWithFailures: "{{successful}} leads analisados com sucesso, {{failed}} falharam",
	errorBulkAnalyze: "Erro ao analisar leads em massa",
	noLinkedInUrl: "Nenhum lead selecionado tem URL do LinkedIn",
	analyzingLinkedIn: "A analisar LinkedIn de {{count}} leads...",
	linkedInAnalyzed: "{{successful}} leads analisados",
	linkedInAnalyzedWithFailures: "{{successful}} leads analisados, {{failed}} falharam",
	errorLinkedInBulk: "Erro ao analisar LinkedIn em massa",
	exportComplete: "Exportação concluída",
	companyAnalyzed: "Empresa analisada",
	errorAnalyzingCompany: "Erro ao analisar",
	analyzingCompanies: "A analisar {{count}}...",
	companiesAnalyzed: "{{successful}} analisadas",
	companiesDeleting: "A eliminar {{count}} empresas...",
	companiesDeleted: "{{count}} empresa(s) eliminada(s)",
	errorDeletingCompanies: "Erro ao eliminar empresas",
	noLinkedInUrlCompanies: "Nenhuma empresa selecionada tem URL LinkedIn",
	contactAnalyzed: "Contacto analisado",
	errorAnalyzingContact: "Erro ao analisar",
	contactsUpdated: "{{count}} contactos atualizados",
	importContacts: "Importar contactos",
	importCSV: "Importar CSV",
	exportCSV: "Exportar CSV",
	kpiLeadsToday: "Leads Hoje",
	kpiLeadsTodayDesc: "Novos leads recebidos",
	kpiHotLeads: "Leads Quentes",
	kpiHotLeadsDesc: "Prontos para converter",
	kpiNoResponse24h: "Sem Resposta >24h",
	kpiNoResponse24hDesc: "Precisam de atenção",
	kpiAvgTime: "Tempo Médio",
	kpiAvgTimeDesc: "Resposta média",
	kpiConversions: "Conversões",
	kpiConversionsDesc: "Esta semana",
	kpiPipeline: "Pipeline",
	kpiPipelineDesc: "Valor total",
	kpiTotalContacts: "Total Contactos",
	kpiTotalContactsDesc: "Base de contactos",
	kpiHotContacts: "Contactos Quentes",
	kpiHotContactsDesc: "Prontos para ação",
	kpiNoResponseContacts: "Sem Resposta >24h",
	kpiNoResponseContactsDesc: "Precisam de atenção",
	kpiAvgScore: "Score Médio",
	kpiAvgScoreDesc: "Qualidade da base",
	kpiDecisionMakers: "Decisores",
	kpiDecisionMakersDesc: "Contactos-chave",
	kpiContactsPipeline: "Pipeline",
	kpiContactsPipelineDesc: "Valor estimado",
	kpiTotalCompanies: "Total Empresas",
	kpiTotalCompaniesDesc: "Base de empresas",
	kpiHotCompanies: "Empresas Quentes",
	kpiHotCompaniesDesc: "Prontas para ação",
	kpiNoResponseCompanies: "Sem Resposta >24h",
	kpiNoResponseCompaniesDesc: "Precisam de atenção",
	kpiClients: "Clientes",
	kpiClientsDesc: "Empresas ativas",
	kpiProspects: "Potenciais clientes",
	kpiProspectsDesc: "Oportunidades",
	kpiCompaniesPipeline: "Pipeline",
	kpiCompaniesPipelineDesc: "Valor estimado",
	contactsTitle: "Contactos",
	contactsTooltip: "Base de dados de contactos com análise IA integrada",
	smartFilterHotLeads: "Leads Quentes",
	smartFilterNoResponse: "Sem Resposta",
	smartFilterHighIntent: "Alta Intenção",
	smartFilterAutomation: "Com Automação",
	smartFilterToday: "Hoje",
	smartFilterThisWeek: "Esta Semana",
	smartFiltersLabel: "Filtros rápidos:",
	allStatus: "Todos Status",
	statusNew: "Novo",
	statusInProgress: "Em contacto",
	statusQualified: "Qualificado",
	allTemperatures: "Todas",
	allChannels: "Todos Canais",
	channelEmail: "Email",
	channelWhatsapp: "WhatsApp",
	channelInstagram: "Instagram",
	channelForm: "Formulário",
	advancedColumns: "Colunas Avançadas",
	clearFilters: "Limpar ({{count}})",
	statusNewLabel: "Novo",
	statusInProgressLabel: "Em contacto",
	statusQualifiedLabel: "Qualificado",
	tempTooltip: "Classificação automática baseada na intenção do lead",
	scoreTooltip: "Score calculado automaticamente (0-100)",
	nextActionTooltip: "O que faz mais sentido agora:",
	insightTooltip: "Resumo rápido para decidir sem abrir o lead:",
	actionReplyManual: "Responder manualmente",
	actionSendTemplate: "Enviar template",
	actionCreateOpportunity: "Criar oportunidade",
	actionActivateAutomation: "Ativar automação",
	actionArchive: "Arquivar",
	actionFollowUp: "Follow-up",
	automationActive: "Ativa",
	now: "Agora",
	analyzeWithAI: "Analisar com IA",
	importLeads: "Importar leads",
	smartListsTitle: "Listas Inteligentes",
	smartListsWIP: "Funcionalidade em desenvolvimento",
	importLeadsTitle: "Importar Leads",
	importLeadsWIP: "Funcionalidade em desenvolvimento",
	deleteLeadsTitle: "Eliminar {{count}} lead(s)?",
	deleteLeadsDesc: "Esta ação não pode ser desfeita. Os leads selecionados e todas as suas conversas associadas serão permanentemente eliminados.",
	cancel: "Cancelar",
	deleting: "A eliminar...",
	deleteCompaniesTitle: "Eliminar {{count}} empresa(s)?",
	deleteCompaniesDesc: "Esta ação não pode ser desfeita.",
	importCompanies: "Importar empresas",
	opportunitiesTitle: "Oportunidades",
	opportunitiesDesc: "Gerencie o seu pipeline de vendas",
	pipelineSettings: "Pipeline",
	loadingOpportunities: "A carregar oportunidades...",
	noPipelineStages: "Sem etapas de pipeline",
	noPipelineStagesDesc: "Configure as etapas do pipeline para começar a acompanhar oportunidades.",
	configurePipeline: "Configurar Pipeline",
	opportunityMoved: "Oportunidade movida",
	errorMovingOpportunity: "Erro ao mover oportunidade",
	opportunityWon: "Oportunidade marcada como ganha! 🎉",
	opportunityLost: "Oportunidade marcada como perdida",
	errorUpdatingOpportunity: "Erro ao atualizar oportunidade",
	opportunityDeleted: "Oportunidade eliminada",
	errorDeletingOpportunity: "Erro ao eliminar oportunidade",
	createInvoiceTitle: "Criar Fatura?",
	createInvoiceDesc: "A oportunidade \"{{title}}\" foi marcada como ganha!",
	createInvoiceValue: "Valor:",
	createInvoicePrompt: "Deseja criar uma fatura para este negócio?",
	laterButton: "Mais tarde",
	createInvoice: "Criar Fatura",
	hotDeals: "Negócios quentes",
	score: "Score",
	kanban: "Kanban",
	list: "Lista",
	allStatusFilter: "Todas",
	openFilter: "Abertas",
	wonFilter: "Ganhas",
	lostFilter: "Perdidas",
	oppKpiPipelineValue: "Valor em Pipeline",
	oppKpiPipelineValueDesc: "Total de oportunidades abertas",
	oppKpiWeightedValue: "Valor Ponderado",
	oppKpiWeightedValueDesc: "Baseado na probabilidade",
	oppKpiOpenOpps: "Oportunidades Abertas",
	oppKpiOpenOppsDesc: "Em progresso",
	oppKpiConversionRate: "Taxa de Conversão",
	oppKpiConversionRateDesc: "Ganhas / (Ganhas + Perdidas)",
	oppKpiWon: "Ganhas",
	oppKpiWonDesc: "Oportunidades ganhas",
	oppKpiLost: "Perdidas",
	oppKpiLostDesc: "Oportunidades perdidas",
	oppKpiAvgDealSize: "Valor Médio",
	oppKpiAvgDealSizeDesc: "Por negócio ganho",
	oppKpiAvgCloseTime: "Tempo Médio de Fecho",
	oppKpiAvgCloseTimeDesc: "Dias até fechar",
	pipelineActiveDeals: "Negócios Ativos",
	pipelineTotalValue: "Valor em Pipeline",
	pipelineWeightedValue: "Valor Ponderado",
	pipelineWeightedSublabel: "por probabilidade",
	pipelineAvgCycle: "Ciclo Médio",
	pipelineAvgCycleDays: "{{days}} dias",
	pipelineConversionRate: "Taxa de Conversão",
	pipelineWonCount: "{{count}} ganhas",
	oppTableOpportunity: "Oportunidade",
	oppTableContact: "Contacto",
	oppTableCompany: "Empresa",
	oppTableStage: "Etapa",
	oppTableValue: "Valor",
	oppTableProb: "Prob.",
	oppTableScore: "Score",
	oppTableCloseDate: "Data Fecho",
	oppTableHealth: "Saúde",
	oppTableStatus: "Estado",
	oppTableViewDetails: "Ver detalhes",
	oppTableMarkWon: "Marcar como ganho",
	oppTableMarkLost: "Marcar como perdido",
	oppStatusWon: "Ganho",
	oppStatusLost: "Perdido",
	oppStatusOpen: "Aberto",
	bulkEditSourceWebsite: "Website",
	bulkEditSourceReferral: "Referência",
	bulkEditSourceLinkedIn: "LinkedIn",
	bulkEditSourceColdCall: "Cold Call",
	bulkEditSourceEvent: "Evento",
	bulkEditSourceOther: "Outro",
	bulkEditStatusProspect: "Prospeto",
	bulkEditStatusLead: "Lead",
	bulkEditStatusActive: "Ativo",
	bulkEditStatusChurned: "Perdido",
	bulkEditStatusInactive: "Inativo",
	bulkEditClientStatus: "Estado do Cliente",
	smartListFieldName: "Nome",
	smartListFieldEmail: "Email",
	smartListFieldIndustry: "Indústria",
	smartListFieldPhone: "Telefone",
	smartListFieldCity: "Cidade",
	smartListFieldSource: "Origem",
	smartListFieldTemperature: "Temperatura",
	smartListFieldScore: "Score",
	smartListFieldRevenue: "Faturação",
	smartListFieldEmployees: "Funcionários",
	smartListFieldCreatedAt: "Criado em",
	importExport: "Importar / Exportar",
	kanbanAddOpportunity: "Adicionar oportunidade",
	kanbanTotalValue: "Valor Total",
	kanbanWeighted: "Ponderado",
	kanbanAvgDays: "Média: {{days}} dias",
	kanbanScore: "Score:",
	kanbanDragHere: "Arraste oportunidades para aqui",
	kanbanNewDeal: "Novo Negócio",
	kanbanNextAction: "Próxima Ação:",
	kanbanSource: "Origem",
	kanbanOwner: "Responsável",
	kanbanDaysAgo: "{{days}}d",
	kanbanAddCalculation: "+ Adicionar cálculo",
	kanbanCalcSum: "Soma",
	kanbanCalcAvg: "Média",
	kanbanCalcMin: "Mínimo",
	kanbanCalcMax: "Máximo",
	kanbanCalcCount: "Contagem",
	kanbanStageProgress: "Progresso",
	sourceWebsite: "Website",
	sourceReferral: "Indicação",
	sourceEmail: "Email",
	sourceSocial: "Redes Sociais",
	sourcePhone: "Telefone",
	sourceEvent: "Evento",
	sourceAdvertising: "Publicidade",
	sourcePartner: "Parceiro",
	sourceOther: "Outro",
	oppDetailTitle: "Detalhes da Oportunidade",
	oppDetailNotFound: "Oportunidade não encontrada",
	oppDetailBackToList: "Voltar às oportunidades",
	oppDetailTabOverview: "Visão Geral",
	oppDetailTabInsights: "Insights IA",
	oppDetailTabTasks: "Tarefas",
	oppDetailTabNotes: "Notas",
	oppDetailAdvancedTo: "Avançado para: {{stage}}",
	oppDetailAdvanceError: "Erro ao avançar estágio",
	oppDetailTasksComingSoon: "Gestão de tarefas em breve...",
	oppDetailNotesComingSoon: "Notas em breve...",
	oppDetailActivity: "Atividade",
	oppDetailAction: "Ação: {{action}}",
	oppDetail_highlights: "Destaques",
	oppDetail_dealStage: "Etapa",
	oppDetail_dealOwner: "Responsável",
	oppDetail_dealValue: "Valor",
	oppDetail_associatedCompany: "Empresa",
	oppDetail_ofRecords: "de",
	oppDetail_inStage: "em",
	oppDetail_communication: "Comunicação",
	oppDetail_noCommunication: "Sem comunicação registada",
	oppDetail_lastContact: "Último Contacto",
	oppDetail_dealInfo: "Informação do Negócio",
	oppDetail_companyInfo: "Informação da Empresa",
	oppDetail_associations: "Associações",
	oppDetail_details: "Detalhes",
	oppDetail_comments: "Comentários",
	oppDetail_noComments: "Sem comentários ainda",
	oppDetail_noNotes: "Sem notas registadas",
	oppDetail_addNote: "Adicionar nota",
	oppDetail_saveNote: "Guardar",
	oppDetail_noteSaved: "Nota guardada",
	oppDetail_noTasks: "Sem tarefas",
	oppDetail_addTask: "Adicionar tarefa",
	oppDetail_createTask: "Criar",
	oppDetail_taskCreated: "Tarefa criada",
	oppDetail_taskTitlePlaceholder: "Título da tarefa...",
	oppDetail_overdue: "Atrasada",
	oppDetail_completedTasks: "Concluídas",
	oppDetail_copyUrl: "Copiar URL",
	oppDetail_copyId: "Copiar ID",
	oppDetail_copiedUrl: "URL copiado",
	oppDetail_copiedId: "ID copiado",
	oppDetail_fieldUpdated: "Campo atualizado",
	oppDetail_composeEmail: "Compor email",
	oppDetail_favorite: "Favoritar",
	oppDetail_unfavorite: "Remover favorito",
	oppDetail_associatedCompanyTab: "Empresa",
	oppDetail_associatedPeopleTab: "Contactos",
	oppDetail_callsTab: "Chamadas",
	oppDetail_showAllValues: "Mostrar todos os valores >",
	oppDetail_hideValues: "< Ocultar valores",
	oppDetail_priorityLevel: "Nível de Prioridade",
	oppDetail_listsSection: "Listas",
	oppDetail_addToList: "Adicionar a lista",
	oppDetail_addToListSoon: "Funcionalidade em breve",
	oppDetail_noLists: "Este registo não foi adicionado a nenhuma lista",
	oppDetail_noDealValue: "Sem valor atribuído",
	oppDetail_viewAll: "Ver tudo",
	oppDetail_allActivity: "Toda a atividade",
	oppDetail_noActivity: "Sem atividades registadas",
	oppDetail_noAssociatedCompany: "Sem empresa associada",
	oppDetail_noAssociatedPeople: "Sem contactos associados",
	oppDetail_noCalls: "Sem chamadas registadas",
	oppDetail_logCall: "Registar chamada",
	oppDetail_logCallSoon: "Funcionalidade em breve",
	oppDetail_currency: "Moeda",
	companyTypeProspect: "Prospect",
	companyTypeClient: "Cliente",
	companyTypePartner: "Parceiro",
	companyTypeCompetitor: "Concorrente",
	companyTypeVendor: "Fornecedor",
	companyTypeUnknown: "Desconhecido",
	actionScheduleMeeting: "Agendar reunião",
	actionResearch: "Pesquisar",
	insightQuickSummary: "Resumo rápido para decidir:",
	tempAutoClassification: "Classificação automática baseada na intenção",
	sidebarViews: "Vistas",
	sidebarFavorites: "Favoritos",
	sidebarRecords: "Registos",
	sidebarLists: "Listas",
	sidebarCreateView: "Criar nova vista",
	sidebarAllLists: "Todas as listas",
	sidebarSearchViews: "Pesquisar vistas...",
	sidebarDealsOverview: "Visão geral",
	sidebarAllDeals: "Todos os negócios",
	sidebarNoFavorites: "Sem favoritos ainda",
	sidebarToggleFavorite: "Marcar como favorito",
	sidebarViewSettings: "Definições da vista",
	sidebarCompanies: "Empresas",
	sidebarPeople: "Contactos",
	sidebarDeals: "Negócios",
	sidebarInvoices: "Faturas",
	sidebarDeleteView: "Eliminar vista",
	sidebarEditView: "Editar vista",
	sidebarSetDefault: "Definir como padrão",
	sidebarDuplicate: "Duplicar",
	sidebarRenameView: "Renomear",
	sidebarAddToFavorites: "Adicionar aos favoritos",
	sidebarRemoveFavorite: "Remover dos favoritos",
	sidebarNoLists: "Sem listas ainda",
	filterPillAdd: "Adicionar filtro",
	filterPillRemove: "Remover filtro",
	sortedBy: "Ordenado por",
	viewSettings: "Definições da vista",
	viewSettingsRename: "Renomear",
	exportExcel: "Exportar Excel",
	tableRowCount: "registos",
	addColumn: "+ Adicionar coluna",
	addCalculation: "+ Adicionar cálculo",
	sidebarNotifications: "Notificações",
	sidebarNotes: "Notas",
	sidebarEmails: "Emails",
	sidebarCalls: "Chamadas",
	sidebarReports: "Relatórios",
	sidebarAutomations: "Automações",
	sidebarSequences: "Sequências",
	sidebarWorkflows: "Workflows",
	quickActions: "Ações rápidas",
	inviteTeamMembers: "Convidar membros",
	sidebarUsers: "Utilizadores",
	sidebarWorkspaces: "Workspaces",
	sidebarPartners: "Parceiros",
	commandPaletteSearch: "Pesquisar ou escrever comando...",
	navigation: "Navegação",
	oppDetail_addTab: "+ Adicionar tab",
	oppDetail_addTabSoon: "Adicionar tabs personalizadas em breve",
	oppDetail_addWidget: "Adicionar widget",
	oppDetail_addWidgetSoon: "Adicionar widgets personalizados em breve",
	oppDetail_documents: "Documentos",
	oppDetail_noDocuments: "Sem documentos",
	oppDetail_addSection: "+ Adicionar secção",
	oppDetail_addSectionSoon: "Adicionar secções personalizadas em breve",
	oppDetail_copyTitle: "Título copiado",
	oppDetail_copiedTitle: "Título copiado para a área de transferência",
	oppDetail_shareRecord: "Partilhar registo",
	oppDetail_expandView: "Expandir vista",
	oppDetail_expandViewSoon: "Vista expandida em breve",
	oppDetail_companyDomains: "Domínios",
	oppDetail_companyCategories: "Categorias",
	oppDetail_companyICP: "ICP",
	oppDetail_billingAdmin: "Billing admin",
	oppDetail_workspace: "Workspace",
	oppDetail_keyContact: "Key Contact",
	oppDetail_partner: "Partner",
	oppDetail_noRecordAssociated: "Nenhum {{type}} associado",
	oppDetail_associate: "+ Associar",
	oppDetail_commentsTab: "Comentários",
	oppDetail_addComment: "Escrever um comentário...",
	oppDetail_postComment: "Publicar",
	oppDetail_reply: "Responder",
	oppDetail_deleteComment: "Eliminar",
	oppDetail_deleteCommentConfirm: "Eliminar este comentário?",
	oppDetail_editComment: "Editar",
	oppDetail_repliesCount: "{{count}} respostas",
	oppDetail_mentionSearch: "Procurar membros...",
	oppDetail_commentPosted: "Comentário publicado",
	oppDetail_commentDeleted: "Comentário eliminado",
	oppLayout_configureLayout: "Configurar layout",
	oppLayout_highlights: "Destaques",
	oppLayout_sidebar: "Barra lateral",
	oppLayout_resetDefaults: "Repor predefinições",
	oppLayout_saved: "Layout guardado",
	oppLayout_save: "Guardar",
	oppLayout_dealStage: "Fase do Negócio",
	oppLayout_dealOwner: "Responsável",
	oppLayout_associatedCompany: "Empresa Associada",
	oppLayout_documents: "Documentos",
	oppLayout_dealValue: "Valor do Negócio",
	oppLayout_dragToReorder: "Arrastar para reordenar secções e alternar visibilidade",
	oppLayout_intelligence: "Inteligência",
	col_whatsapp: "WhatsApp",
	col_hasWhatsapp: "Tem WhatsApp",
	col_commercialName: "Nome Comercial",
	col_leadSource: "Fonte do Lead",
	col_primaryContact: "Contacto Principal",
	col_fiscalAddress: "Morada Fiscal",
	col_lastPurchase: "Última Compra",
	col_activityStart: "Início Atividade",
	col_clientSince: "Cliente Desde",
	col_clientTypes: "Tipo Cliente",
	col_entityType: "Tipo Entidade",
	col_leadStatus: "Estado Lifecycle",
	col_icpFit: "Adequação ao perfil ideal (ICP)",
	col_icpFitDesc: "Score 0-100",
	col_engagement: "Envolvimento",
	col_engagementDesc: "Score 0-100",
	col_pare: "PARE",
	col_pareDesc: "Score 0-100",
	col_nextFollowup: "Próximo Follow-up",
	col_marketingOptIn: "Opt-in Marketing",
	col_fiscalRegime: "Regime Fiscal",
	col_businessArea: "Área de Negócio",
	col_caeCode: "Código CAE",
	col_creditActive: "Crédito Ativo",
	col_creditLimit: "Limite Crédito €",
	col_paymentConditions: "Condições Pagamento",
	col_paymentMethod: "Método Pagamento",
	col_averageTicket: "Ticket Médio €",
	col_totalRevenue: "Receita Total €",
	col_sales2023: "Vendas 2023 €",
	col_sales2024: "Vendas 2024 €",
	col_sales2025: "Vendas 2025 €",
	col_sales2026: "Vendas 2026 €",
	filterChurned: "Perdidos",
	filterCategoryABC: "Categoria ABC",
	filterCatA: "A - Alto valor",
	filterCatB: "B - Médio valor",
	filterCatC: "C - Baixo valor",
	tabContacts: "Contactos",
	sortCompanyDesc: "Empresa (Z-A)",
	noLinkedInUrlContacts: "Nenhum contacto selecionado tem URL LinkedIn",
	duplicates: "Duplicados",
	revenueIntelligence: "Revenue Intelligence",
	analyzingRevenueIntelligence: "A analisar revenue intelligence...",
	revenueAnalyzed: "{{count}} empresa(s) analisadas com Revenue Intelligence",
	errorRevenueAnalysis: "Erro na análise de revenue",
	bulkEditTypeDecisionMaker: "Decisor",
	bulkEditTypeInfluencer: "Influenciador",
	bulkEditTypeChampion: "Champion",
	bulkEditTypeBlocker: "Blocker",
	bulkEditTypeEndUser: "Utilizador Final",
	bulkEditTypeUnknown: "Desconhecido",
	bulkEditTypeNurture: "Nutrir",
	bulkEditPayTransfer: "Transferência",
	bulkEditPayCard: "Cartão",
	bulkEditPayCheck: "Cheque",
	bulkEditPayCash: "Dinheiro",
	smartListFieldCompany: "Empresa",
	smartListFieldState: "Estado",
	smartListFieldEstimatedValue: "Valor Estimado",
	smartListFieldLastContact: "Último contacto",
	viewLifecycle: "Ver Ciclo de Vida",
	addressNumber: "Número",
	addressFloor: "Andar",
	region: "Região",
	birthDate: "Data de nascimento"
};
var settings_default$3 = {
	title: "Definições",
	workspace: "Workspace",
	general: "Geral",
	channels: "Canais",
	crm: "CRM",
	templates: "Templates",
	automation: "Automação",
	experience: "Experiência",
	security: "Segurança",
	integrations: "Integrações",
	billing: "Faturação",
	workspaceName: "Nome do Workspace",
	workspaceLogo: "Logotipo do Workspace",
	timezone: "Fuso Horário",
	language: "Idioma",
	languageDescription: "Escolha o idioma da interface",
	currency: "Moeda",
	dateFormat: "Formato de Data",
	notifications: "Notificações",
	emailNotifications: "Notificações por Email",
	pushNotifications: "Notificações Push",
	roles: "Cargos",
	members: "Membros",
	inviteMember: "Convidar Membro",
	removeMember: "Remover Membro",
	dangerZone: "Zona de Perigo",
	deleteWorkspace: "Eliminar Workspace",
	exportData: "Exportar Dados",
	apiKeys: "Chaves API",
	webhooks: "Webhooks",
	savedSuccessfully: "Guardado com sucesso",
	saveFailed: "Erro ao guardar",
	personal: "Pessoal",
	advanced: "Avançado",
	nav_profile: "Perfil",
	nav_appearance: "Aparência",
	nav_notifications: "Notificações",
	nav_general: "Geral",
	nav_membersTeams: "Membros & Equipas",
	nav_channels: "Canais & Fontes",
	nav_crmData: "CRM & Dados",
	nav_templates: "Templates",
	nav_automationAI: "Automação & IA",
	nav_security: "Segurança",
	nav_integrations: "Integrações & API",
	nav_billing: "Plano & Faturação",
	nav_extensions: "Extensões",
	nav_developer: "Developer",
	nav_callIntelligence: "Call Intelligence",
	profile_title: "Perfil",
	profile_description: "Gerir os seus dados pessoais",
	profile_infoBanner: "As alterações aplicam-se a todos os seus workspaces",
	profile_picture: "Foto de Perfil",
	profile_pictureHint: "PNGs, JPEGs e GIFs com menos de 10MB",
	profile_uploadNew: "Carregar nova imagem",
	profile_remove: "Remover",
	profile_firstName: "Primeiro Nome",
	profile_lastName: "Último Nome",
	profile_email: "Endereço de Email Principal",
	profile_editEmail: "Editar",
	profile_timePreferences: "Preferências de Tempo",
	profile_timePreferencesDesc: "Gerir as suas preferências de tempo",
	profile_timezone: "Fuso Horário Preferido",
	profile_weekStart: "Semana começa a",
	profile_monday: "Segunda-feira",
	profile_sunday: "Domingo",
	profile_saturday: "Sábado",
	profile_save: "Guardar Alterações",
	profile_saving: "A guardar...",
	profile_saved: "Perfil atualizado com sucesso",
	profile_error: "Erro ao atualizar perfil",
	profile_logout: "Terminar Sessão",
	profile_logoutDesc: "Sair da sua conta neste dispositivo",
	appearance_title: "Aparência",
	appearance_description: "Personalizar a interface e preferências visuais",
	appearance_theme: "Tema",
	appearance_themeDesc: "Escolha entre claro, escuro ou automático",
	appearance_light: "Claro",
	appearance_dark: "Escuro",
	appearance_system: "Sistema",
	appearance_language: "Idioma",
	appearance_languageDesc: "Escolha o idioma da interface",
	appearance_dateFormat: "Formato de Data",
	appearance_dateFormatDesc: "Como as datas são apresentadas",
	appearance_currency: "Moeda",
	appearance_currencyDesc: "Moeda predefinida para valores monetários",
	notifications_title: "Notificações",
	notifications_description: "Configurar como recebe notificações",
	notifications_email: "Notificações por Email",
	notifications_emailDesc: "Receber notificações importantes por email",
	notifications_push: "Notificações Push",
	notifications_pushDesc: "Receber notificações push no navegador",
	notifications_inApp: "Notificações na App",
	notifications_inAppDesc: "Mostrar notificações dentro da aplicação",
	notifications_newLeads: "Novos Leads",
	notifications_newLeadsDesc: "Notificar quando novos leads são capturados",
	notifications_dealUpdates: "Atualizações de Negócios",
	notifications_dealUpdatesDesc: "Notificar quando negócios mudam de etapa",
	notifications_mentions: "Menções",
	notifications_mentionsDesc: "Notificar quando é mencionado em comentários",
	nav_emailCalendar: "Email & Calendário",
	emailCalendar_title: "Contas de Email & Calendário",
	emailCalendar_description: "Gerir e sincronizar as suas contas de email e calendário",
	emailCalendar_connectedAccounts: "Contas conectadas",
	emailCalendar_privacyNotice: "Levamos a sua privacidade muito a sério. Leia a nossa Política de Privacidade.",
	emailCalendar_connectGoogle: "Conectar Google",
	emailCalendar_connectMicrosoft: "Conectar Microsoft",
	emailCalendar_connectIMAP: "Conectar IMAP",
	emailCalendar_connectHostinger: "Conectar Hostinger",
	emailCalendar_default: "Predefinido",
	emailCalendar_inSync: "Sincronizado",
	emailCalendar_error: "Erro",
	emailCalendar_pending: "Pendente",
	emailCalendar_syncing: "A sincronizar",
	emailCalendar_setDefault: "Definir como predefinido",
	emailCalendar_disconnect: "Desconectar",
	emailCalendar_settings: "Definições",
	emailCalendar_emailCalendar: "Email, Calendário",
	emailCalendar_emailOnly: "Email",
	emailCalendar_signature: "Assinatura de email",
	emailCalendar_signatureDesc: "Configure a sua assinatura de email predefinida",
	emailCalendar_watermark: "Marca de água FastCRM",
	emailCalendar_watermarkDesc: "Adicionar \"Enviado com FastCRM\" no final dos emails enviados",
	emailCalendar_defaultAccount: "Conta de envio predefinida",
	emailCalendar_defaultAccountDesc: "Escolha qual conta é usada ao compor novos emails",
	emailCalendar_noAccounts: "Nenhuma conta conectada",
	emailCalendar_noAccountsDesc: "Conecte uma conta de email para começar a enviar e receber emails",
	searchPlaceholder: "Pesquisar definições...",
	noResults: "Nenhum resultado encontrado",
	resultsFound: "{{count}} resultado encontrado",
	resultsFound_plural: "{{count}} resultados encontrados",
	noMatchingCategories: "Sem categorias correspondentes",
	callIntel_title: "Call Intelligence",
	callIntel_description: "Gerir as definições de gravação de chamadas e análise por IA",
	callIntel_autoRecord: "Gravar reuniões automaticamente",
	callIntel_autoRecordDesc: "Gerir quais reuniões devem ser gravadas automaticamente.",
	callIntel_external: "Reuniões externas",
	callIntel_externalDesc: "Apenas reuniões com participantes externos",
	callIntel_recommended: "Recomendado",
	callIntel_allMeetings: "Todas as reuniões",
	callIntel_allMeetingsDesc: "Todas as reuniões serão gravadas",
	callIntel_none: "Nenhuma",
	callIntel_noneDesc: "Nenhuma reunião será gravada",
	callIntel_transcription: "Transcrição & Resumo por IA",
	callIntel_transcriptionToggle: "Transcrição automática",
	callIntel_transcriptionLang: "Idioma da transcrição",
	callIntel_aiSummary: "Resumo por IA",
	callIntel_aiSummaryToggle: "Resumo automático da reunião",
	callIntel_aiSummaryDesc: "Gerar automaticamente resumos com tópicos-chave e ações após cada chamada.",
	callIntel_privacy: "Privacidade & CRM",
	callIntel_consent: "Notificação de consentimento",
	callIntel_consentDesc: "Notificar participantes que a chamada está a ser gravada",
	callIntel_crmAutoLink: "Associar ao CRM automaticamente",
	callIntel_crmAutoLinkDesc: "Associar gravações a contactos e negócios",
	callIntel_retention: "Retenção de gravações",
	callIntel_retentionDays: "dias",
	callIntel_insightsTemplate: "Template de insights predefinido",
	callIntel_insightsTemplateDesc: "O template selecionado será automaticamente aplicado às suas reuniões.",
	callIntel_saved: "Definições de Call Intelligence guardadas",
	nav_profilePermissions: "Permissões por Perfil",
	nav_profilePermissions_desc: "Defina que menus cada função comercial (Vendedor, Gestor, CEO…) pode ver."
};
var landing_default$3 = {
	nav: {
		"features": "Funcionalidades",
		"intelligence": "Inteligência",
		"pricing": "Preços",
		"faq": "FAQ",
		"fastclub": "FastClub",
		"signIn": "Entrar",
		"careers": "Vagas"
	},
	hero: {
		"badge": "Plataforma para Empreendedores",
		"title1": "Veja a sua",
		"title2": "Receita",
		"title3": "Antes que Aconteça",
		"subtitle": "O CRM inteligente que se adapta ao seu setor — imobiliário, clínicas, formação ou serviços. Simples de usar, poderoso a fechar.",
		"startFree": "Começar Grátis",
		"seeHow": "Ver como funciona",
		"namePlaceholder": "O seu nome",
		"emailPlaceholder": "O seu email profissional",
		"freeNote": "Grátis 14 Dias · Sem cartão de crédito",
		"dashboardTitle": "FastCRM — Dashboard",
		"activeLeads": "Leads Ativos",
		"inbox": "Caixa de Entrada",
		"aiInsights": "Insights IA",
		"conversion": "Conversão",
		"salesPipeline": "Pipeline de Vendas",
		"new": "Novo",
		"qualified": "Qualificado",
		"proposal": "Proposta",
		"close": "Fecho",
		"aiSuggestion": "Sugestão IA",
		"aiSuggestionText": "Lead \"Acme Corp\" tem 87% de probabilidade de conversão. Recomendamos follow-up hoje."
	},
	problem: {
		"badge": "O Problema",
		"title": "Parece familiar?",
		"subtitle": "A maioria dos CRMs armazena contactos. O FastCRM diz-lhe o que fazer com eles.",
		"q1": "\"Não sei quais negócios vão realmente fechar.\"",
		"q2": "\"A minha previsão é um palpite — não uma estratégia.\"",
		"q3": "\"Passo mais tempo a atualizar o CRM do que a vender.\"",
		"q4": "\"Preciso de propostas e faturação, mas não quero outra ferramenta.\""
	},
	solution: {
		"badge": "Plataforma",
		"title": "Tudo o que precisa para",
		"titleHighlight": "fechar mais negócios.",
		"subtitle": "Quatro pilares. Uma plataforma. Com o Método PARE integrado — Preparar, Agir, Rever, Escalar — para dar estrutura real à sua operação comercial.",
		"learnMore": "Saber mais →",
		"pillar1Headline": "Os seus dados, a sua estrutura.",
		"pillar1Name": "CRM Flexível para o Seu Setor",
		"pillar1Desc": "Contactos, Empresas, Negócios como objetos flexíveis. Verticais dedicadas para imobiliário, clínicas, formação, agências e mais.",
		"pillar1F1": "Verticais pré-configuradas que se adaptam ao seu negócio",
		"pillar1F2": "Vistas e filtros guardados para cada membro da equipa",
		"pillar1F3": "Múltiplos pipelines para diferentes produtos ou segmentos",
		"pillar2Headline": "Saiba o que fazer a seguir.",
		"pillar2Name": "Inteligência de Receita Integrada",
		"pillar2Desc": "Health scores, benchmarks por etapa e insights acionáveis — não apenas dashboards decorativos.",
		"pillar2F1": "Health scoring em cada oportunidade",
		"pillar2F2": "Benchmarks por etapa que sinalizam negócios parados",
		"pillar2F3": "IA nativa com sugestões de próximos passos",
		"pillar3Headline": "De follow-up a workflow completo.",
		"pillar3Name": "Automações que Escalam",
		"pillar3Desc": "Comece com lembretes simples. Escale para automações complexas à medida que a equipa cresce.",
		"pillar3F1": "Trigger, condição, ação — builder visual",
		"pillar3F2": "Templates pré-configurados para workflows comuns",
		"pillar3F3": "Sugestões inteligentes baseadas em padrões de negócios",
		"pillar4Headline": "Ative apenas o que precisa.",
		"pillar4Name": "Marketplace Modular",
		"pillar4Desc": "Extensões oficiais para propostas, faturação e mais. Ative com um clique, sem fricção. Pague apenas pelo que usar.",
		"pillar4F1": "Bundles curados com desconto vs. compra individual",
		"pillar4F2": "Ativação instantânea — sem configuração complexa",
		"pillar4F3": "100% integrado no design do CRM — sem sensação de addon"
	},
	comparison: {
		"badge": "Inteligência",
		"title": "Porquê",
		"titleHighlight": "FastCRM?",
		"subtitle": "Inteligência de receita real, não dashboards decorativos.",
		"vsSpreadsheets": "vs Folhas de Cálculo",
		"vsSpreadsheetsP": "Sem health scores. Sem automação. Sem inteligência.",
		"vsSpreadsheetsS": "O FastCRM dá a cada negócio um score e a cada etapa um benchmark.",
		"vsTraditional": "vs CRMs Tradicionais",
		"vsTraditionalP": "Armazenam contactos. Não dizem o que fazer.",
		"vsTraditionalS": "O FastCRM mostra insights acionáveis — não apenas registos.",
		"vsEnterprise": "vs Plataformas Enterprise",
		"vsEnterpriseP": "6 meses de onboarding. Módulos que nunca vai usar. Complexidade.",
		"vsEnterpriseS": "FastCRM: setup em minutos, estenda apenas o que precisa via marketplace."
	},
	architecture: {
		"badge": "Para Quem",
		"title": "Feito para",
		"titleHighlight": "equipas comerciais que vendem.",
		"subtitle": "Do primeiro negócio às operações de receita. O FastCRM adapta-se à sua fase.",
		"founder": "Fundador / Empreendedor",
		"founderSub": "A construir o primeiro processo de vendas estruturado",
		"founderB1": "Configure o pipeline em minutos — não dias",
		"founderB2": "Health scores em cada negócio desde o dia um",
		"founderB3": "Follow-ups automatizados para que nada escape",
		"founderB4": "Comece grátis com até 3 utilizadores.",
		"team": "Equipa de Vendas",
		"teamSub": "5-15 pessoas, prontas para visibilidade real do pipeline",
		"teamB1": "Multi-pipeline para diferentes produtos ou segmentos",
		"teamB2": "Benchmarks por etapa que sinalizam negócios parados",
		"teamB3": "Inbox partilhada com cronologia unificada do cliente",
		"teamB4": "Propostas e faturação sem trocar de ferramenta",
		"growing": "Empresa em Escala",
		"growingSub": "Operações de receita que precisam de inteligência e controlo",
		"growingB1": "Forecasting com base nos seus dados reais",
		"growingB2": "Automações personalizadas com audit trail completo",
		"growingB3": "Acesso API para integrações do tech stack",
		"growingB4": "Roles avançados e controlo de workspaces"
	},
	positioning: {
		"badge": "Para Quem",
		"title": "Não é para todos.",
		"subtitle": "O FastCRM é para empresas e equipas comerciais que valorizam clareza de receita — não armazenamento de contactos.",
		"founders": "Fundadores e Empreendedores",
		"foundersDesc": "A construir a primeira operação de vendas estruturada com inteligência real",
		"teams": "Equipas Comerciais em Crescimento",
		"teamsDesc": "A avançar das folhas de cálculo para visibilidade de pipeline e insights de negócios",
		"leaders": "Líderes de Receita",
		"leadersDesc": "A escalar operações de receita com forecasting, automações e dados"
	},
	pricing: {
		"badge": "Preços",
		"title": "Preços simples e transparentes.",
		"subtitle": "Comece grátis. Escale à medida que cresce. Sem surpresas.",
		"start": "FASTCRM START",
		"startSub": "Para começar",
		"grow": "FASTCRM GROW",
		"growSub": "Para equipas em crescimento",
		"pro": "FASTCRM PRO",
		"proSub": "Para empresas a escalar",
		"starter": "FASTCRM START",
		"starterSub": "Para começar",
		"growth": "FASTCRM GROW",
		"growthSub": "Para equipas em crescimento",
		"scale": "FASTCRM PRO",
		"scaleSub": "Para empresas a escalar",
		"mostPopular": "Mais popular",
		"enterprise": "Enterprise",
		"startFree": "Começar Grátis",
		"startFreeUpgrade": "Começar Grátis, Upgrade Depois",
		"extendBundles": "Estender com bundles",
		"extendBundlesSub": "Packs de extensões pré-configurados. Poupe vs comprar individualmente.",
		"perMonth": "/mês",
		"save": "Poupe {{percent}}%",
		"f_users_1_3": "1-3 utilizadores",
		"f_crm_core": "CRM core (Objetos + Inbox)",
		"f_basic_health": "Health score básico",
		"f_1_pipeline": "1 pipeline",
		"f_3_automations": "3 automações",
		"f_500_emails": "500 emails/mês",
		"f_10_users": "Até 10 utilizadores",
		"f_multi_pipeline": "Multi-pipeline",
		"f_stage_benchmarks": "Stage benchmarks",
		"f_adv_automation": "Templates de automação avançados",
		"f_marketplace": "Marketplace ativo",
		"f_ai_suggestions": "Sugestões e insights IA",
		"f_500_ai": "500 chamadas IA/mês",
		"f_5000_emails": "5.000 emails/mês",
		"f_unlimited_users": "Utilizadores ilimitados",
		"f_adv_intelligence": "Inteligência Avançada",
		"f_adv_automations": "Automações avançadas",
		"f_api_access": "Acesso API",
		"f_adv_roles": "Cargos avançados",
		"f_priority_support": "Suporte prioritário",
		"f_white_label": "Branding white-label",
		"f_5000_ai": "5.000 chamadas IA/mês"
	},
	fastclub: {
		"badge": "Private Capital Circle",
		"title": "O círculo privado do",
		"titleHighlight": "ecossistema FastCRM.",
		"subtitle": "Um ambiente restrito onde empresários, investidores e decisores estratégicos alinham oportunidades com método, controlo e métricas reais.",
		"validatedAccess": "Acesso Validado",
		"validatedAccessDesc": "Entrada sujeita a avaliação estratégica e limitação por setor.",
		"objectiveMatching": "Matching Objetivo",
		"objectiveMatchingDesc": "Conexões baseadas em critérios reais, não em volume.",
		"totalConfidentiality": "Confidencialidade Total",
		"totalConfidentialityDesc": "Dados protegidos, interações rastreáveis, sem exposição pública.",
		"cta": "Conhecer o Private Capital Circle",
		"ctaNote": "Acesso exclusivamente por convite ou candidatura validada."
	},
	finalCta: {
		"title": "Veja a sua receita com clareza.",
		"subtitle": "Comece grátis. Sem cartão de crédito. O seu primeiro insight de negócio em menos de 2 minutos.",
		"cta": "Começar Grátis",
		"emailPlaceholder": "O seu email profissional"
	},
	faq: {
		"badge": "FAQ",
		"title": "Perguntas Frequentes",
		"subtitle": "Tudo o que precisa de saber antes de começar.",
		"q1": "O que está incluído no plano gratuito?",
		"a1": "O FASTCRM START inclui CRM core com objetos, contactos, empresas e negócios. Obtém 1 pipeline, health scores básicos, 3 automações e inbox partilhada. Até 3 utilizadores — perfeito para começar e ver se o FastCRM é ideal para si.",
		"q2": "Como funcionam as extensões?",
		"a2": "As extensões são add-ons oficiais do marketplace que expandem as capacidades do FastCRM. Coisas como Propostas, Faturação, Portal de Cliente B2B. Pode ativá-las individualmente ou em bundles (com desconto). Todas incluem trial gratuito de 14 dias.",
		"q3": "Qual é a diferença entre extensões e bundles?",
		"a3": "As extensões são packs de funcionalidades individuais (ex: Pack de Propostas a €19/mês). Os bundles agrupam extensões relacionadas com desconto — por exemplo, o Bundle SMB Revenue inclui Propostas + Finance por €29/mês em vez de €38/mês.",
		"q4": "Posso mudar de plano a qualquer momento?",
		"a4": "Sim. Upgrade instantâneo, downgrade no final do período de faturação. Sem contratos de fidelização. Pode começar com o FASTCRM START (gratuito) e fazer upgrade quando a equipa estiver pronta.",
		"q5": "Como é que o FastCRM é diferente dos CRMs tradicionais?",
		"a5": "Os CRMs tradicionais armazenam contactos. O FastCRM diz-lhe o que fazer com eles. Cada negócio tem um health score, cada etapa tem benchmarks, e o sistema mostra insights acionáveis. Além disso, oferece verticais dedicadas para o seu setor e o marketplace modular permite ativar apenas o que precisa.",
		"q6": "Preciso de conhecimentos técnicos para usar o FastCRM?",
		"a6": "Não. O FastCRM foi desenhado para equipas comerciais e fundadores, não para developers. A interface é intuitiva, o onboarding é conversacional e a inteligência está integrada. Sem código necessário.",
		"q7": "Os meus dados estão seguros?",
		"a7": "Sim. Implementamos segurança a nível de linha em cada tabela, isolamento de workspace, dados sensíveis encriptados e autenticação robusta. 100% conforme com o RGPD. A plataforma é auditada regularmente.",
		"q8": "Posso integrar com ferramentas que já uso?",
		"a8": "O FastCRM integra nativamente com Stripe, WhatsApp Business, Gmail, Google Calendar e mais. O FASTCRM PRO inclui acesso API para integrações personalizadas. Integrações como Slack, Shopify e Calendly estão em desenvolvimento."
	},
	testimonials: {
		"badge": "Prova Social",
		"title": "Equipas que já aceleram receita",
		"subtitle": "Descubra como empresas como a sua transformaram o pipeline com o FastCRM.",
		"t1Quote": "O FastCRM mudou completamente a forma como gerimos o nosso pipeline. Em 2 semanas, já tínhamos visibilidade total.",
		"t1Name": "Ana Rodrigues",
		"t1Title": "Directora Comercial",
		"t1Company": "TechFlow",
		"t2Quote": "Finalmente um CRM que nos diz o que fazer, não apenas onde guardar contactos. Os health scores são game-changer.",
		"t2Name": "Miguel Santos",
		"t2Title": "Co-Founder",
		"t2Company": "ScaleUp.io",
		"t3Quote": "Passámos de folhas de cálculo para inteligência de receita em menos de uma hora. A equipa adoptou imediatamente.",
		"t3Name": "Sofia Costa",
		"t3Title": "Operações Comerciais",
		"t3Company": "DataBridge",
		"trustedBy": "Feito para empresas portuguesas"
	},
	footer: {
		"tagline": "CRM Inteligente para Equipas Comerciais",
		"privacy": "Privacidade",
		"terms": "Termos",
		"gdpr": "RGPD",
		"allRightsReserved": "Todos os direitos reservados."
	},
	integrations: {
		"badge": "INTEGRAÇÕES",
		"title": "Conecte-se a tudo",
		"subtitle": "O FastCRM integra-se nativamente com as ferramentas que já usa. Pagamentos, comunicação e produtividade — tudo num só lugar."
	}
};
var inbox_default$3 = {
	title: "Caixa de Entrada",
	compose: "Compor",
	reply: "Responder",
	forward: "Reencaminhar",
	archive: "Arquivar",
	markAsRead: "Marcar como lida",
	markAsUnread: "Marcar como não lida",
	"delete": "Eliminar",
	subject: "Assunto",
	to: "Para",
	from: "De",
	cc: "Cc",
	bcc: "Bcc",
	send: "Enviar",
	draft: "Rascunho",
	drafts: "Rascunhos",
	sent: "Enviados",
	trash: "Lixo",
	noMessages: "Sem mensagens",
	attachment: "Anexo",
	attachments: "Anexos"
};
var automations_default$3 = {
	title: "Automações",
	createRule: "Criar Regra",
	editRule: "Editar Regra",
	trigger: "Trigger",
	condition: "Condição",
	action: "Ação",
	active: "Ativa",
	inactive: "Inativa",
	noRules: "Sem regras de automação",
	suggestions: "Sugestões",
	templates: "Templates",
	testRule: "Testar Regra",
	runHistory: "Histórico de Execução",
	lastRun: "Última Execução",
	runsToday: "Execuções Hoje",
	successRate: "Taxa de Sucesso"
};
var intelligence_default$3 = {
	title: "Inteligência",
	healthScore: "Score de Saúde",
	forecast: "Previsão",
	forecastConfidence: "Confiança da Previsão",
	dealHealth: "Saúde do Negócio",
	stageAnalysis: "Análise por Etapa",
	benchmarks: "Benchmarks",
	atRisk: "Em Risco",
	healthy: "Saudável",
	watch: "Monitorizar",
	critical: "Crítico",
	pipelineHealth: "Saúde do Pipeline",
	revenueIntelligence: "Inteligência de Receita",
	multiPipeline: "Multi-Pipeline",
	comparison: "Comparação",
	insights: "Insights",
	noInsights: "Sem insights disponíveis"
};
var invoices_default$3 = {
	title: "Faturas",
	createInvoice: "Criar Fatura",
	editInvoice: "Editar Fatura",
	invoiceNumber: "Número da Fatura",
	issueDate: "Data de Emissão",
	dueDate: "Data de Vencimento",
	paid: "Paga",
	unpaid: "Por Pagar",
	overdue: "Em Atraso",
	draft: "Rascunho",
	sent: "Enviada",
	total: "Total",
	subtotal: "Subtotal",
	tax: "Imposto",
	vat: "IVA",
	vatIncluded: "c/ IVA",
	vatExcluded: "+ IVA ({{rate}}%)",
	discount: "Desconto",
	items: "Itens",
	addItem: "Adicionar Item",
	sendInvoice: "Enviar Fatura",
	downloadPdf: "Descarregar PDF",
	markAsPaid: "Marcar como Paga",
	statusDraft: "Rascunho",
	statusSent: "Enviada",
	statusPaid: "Paga",
	statusPartiallyPaid: "Parcialmente Paga",
	statusOverdue: "Vencida",
	statusCancelled: "Cancelada",
	tabInvoices: "Faturas",
	tabRecurring: "Recorrentes",
	tabFiscal: "Fiscalidade",
	tabSaft: "SAF-T",
	tabSettings: "Configurações",
	sortNewest: "Mais recentes",
	sortOldest: "Mais antigas",
	sortHighestValue: "Maior valor",
	sortLowestValue: "Menor valor",
	sortDueSoon: "Vencimento próximo",
	sortNumberAsc: "Número (A-Z)",
	filterStatus: "Estado",
	filterValue: "Valor",
	filterPeriod: "Período",
	filterSmart: "Filtros Inteligentes",
	valueHigh: "Alto (>5.000€)",
	valueMedium: "Médio (1.000-5.000€)",
	valueLow: "Baixo (<1.000€)",
	timingToday: "Hoje",
	timingWeek: "Esta semana",
	timingMonth: "Este mês",
	timingQuarter: "Este trimestre",
	dueSoon7: "Vence em 7 dias",
	highValuePending: "Alto valor pendente",
	recurringClients: "Clientes recorrentes",
	colNumber: "Número",
	colClient: "Cliente",
	colIssueDate: "Data Emissão",
	colDueDate: "Vencimento",
	colTotal: "Total",
	colPending: "Pendente",
	colStatus: "Estado",
	viewDetails: "Ver detalhes",
	markAsSent: "Marcar como enviada",
	deleteInvoice: "Eliminar",
	confirmDelete: "Tem a certeza que pretende eliminar esta fatura?",
	noInvoices: "Sem faturas",
	noInvoicesDesc: "Crie a sua primeira fatura para começar a gerir recebimentos.",
	createFirstInvoice: "Criar Fatura",
	selectedCount_one: "{{count}} selecionada",
	selectedCount_other: "{{count}} selecionadas",
	"export": "Exportar",
	show: "Mostrar",
	perPage: "por página",
	pageOf: "Página {{current}} de {{total}}",
	searchInvoices: "Pesquisar faturas...",
	newInvoice: "Nova Fatura",
	kpiDraft: "Rascunho",
	kpiSent: "Enviadas",
	kpiPaid: "Pagas",
	kpiOverdue: "Vencidas",
	kpiPartiallyPaid: "Parcialmente Pagas",
	invoicesExported: "{{count}} faturas exportadas",
	csvNumber: "Número",
	csvClient: "Cliente",
	csvEmail: "Email",
	csvIssueDate: "Data Emissão",
	csvDueDate: "Vencimento",
	csvTotal: "Total",
	csvStatus: "Estado",
	bulkSend: "Enviar",
	bulkMarkPaid: "Marcar como paga",
	bulkSent: "{{count}} faturas enviadas",
	bulkPaid: "{{count}} faturas marcadas como pagas",
	noDraftToSend: "Nenhuma fatura em rascunho selecionada",
	noInvoicesToPay: "Nenhuma fatura enviada/vencida selecionada",
	registerPayment: "Registar Pagamento",
	remainingAmount: "Valor em dívida",
	paymentAmount: "Valor",
	fullPayment: "Pagamento Total",
	paymentDate: "Data do Pagamento",
	paymentMethod: "Método de Pagamento",
	selectMethod: "Selecionar método...",
	methodTransfer: "Transferência Bancária",
	methodMBWay: "MB WAY",
	methodMultibanco: "Multibanco",
	methodCash: "Numerário",
	methodCheck: "Cheque",
	methodCard: "Cartão",
	methodOther: "Outro",
	paymentReference: "Referência",
	referencePlaceholder: "Nº comprovativo...",
	paymentNotes: "Observações",
	notesPlaceholder: "Observações opcionais...",
	cancel: "Cancelar",
	confirmPayment: "Confirmar Pagamento",
	paymentRegistered: "Pagamento registado com sucesso",
	paymentError: "Erro ao registar pagamento",
	paymentsHistory: "Histórico de Pagamentos",
	paymentProgress: "Progresso de Pagamento",
	totalPaidLabel: "Pago",
	remainingLabel: "Em dívida",
	noPayments: "Sem pagamentos registados"
};
var products_default$3 = {
	title: "Produtos",
	addProduct: "Adicionar Produto",
	editProduct: "Editar Produto",
	productName: "Nome do Produto",
	category: "Categoria",
	categories: "Categorias",
	sku: "SKU",
	stock: "Stock",
	price: "Preço",
	cost: "Custo",
	margin: "Margem",
	active: "Ativo",
	inactive: "Inativo",
	noProducts: "Sem produtos",
	variants: "Variantes",
	images: "Imagens"
};
var auth_default$3 = {
	welcomeBack: "Bem-vindo de volta",
	signInSubtitle: "Inicie sessão na sua conta para continuar",
	email: "Endereço de email",
	emailPlaceholder: "voce@empresa.com",
	password: "Palavra-passe",
	forgotPassword: "Esqueceu a palavra-passe?",
	signIn: "Entrar",
	noAccount: "Não tem conta?",
	createAccount: "Criar conta",
	invalidCredentials: "Email ou palavra-passe inválidos",
	welcomeBackSuccess: "Bem-vindo de volta!",
	signUp: "Criar Conta",
	signUpSubtitle: "Crie a sua conta para começar",
	fullName: "Nome completo",
	confirmPassword: "Confirmar palavra-passe",
	alreadyHaveAccount: "Já tem conta?",
	authHeroTitle: "Transforme leads em clientes",
	authHeroSubtitle: "com o CRM mais inteligente de Portugal",
	benefit1: "Gestão de contactos simplificada",
	benefit2: "Automação de vendas com IA",
	benefit3: "Relatórios em tempo real",
	benefit4: "Integrações com WhatsApp e Email",
	socialProof: "Mais de 500 empresas já confiam no FastCRM",
	testimonial: "\"Aumentámos as vendas em 40% no primeiro trimestre. O FastCRM revolucionou a nossa operação comercial.\"",
	testimonialAuthor: "— João Silva, CEO da TechStart",
	privacy: "Privacidade",
	terms: "Termos"
};
var reports_default$3 = {
	sales_performance: "Performance de Vendas",
	sales_subtitle: "Análise completa do pipeline, conversões e receita",
	period: "Período",
	this_week: "Esta semana",
	this_month: "Este mês",
	this_quarter: "Trimestre",
	this_year: "Este ano",
	refresh: "Atualizar",
	"export": "Exportar",
	pipeline_value: "Pipeline Total",
	won_revenue: "Receita Ganha",
	win_rate: "Taxa de Conversão",
	avg_cycle: "Ciclo Médio",
	proposal_conversion: "Conversão Propostas",
	mql_to_sql: "MQL → SQL",
	weekly_lead_flow: "Fluxo Semanal de Leads",
	by_source: "por fonte",
	won_revenue_by_month: "Receita Ganha por Mês",
	last_12_months: "Últimos 12 meses",
	arr_trend: "Tendência de Receita",
	cumulative: "Acumulada",
	conversion_funnel: "Funil de Conversão",
	this_quarter_label: "Este Trimestre",
	last_quarter_label: "Trimestre Anterior",
	vs_last_quarter: "vs trimestre anterior",
	sales_velocity: "Velocidade de Vendas",
	velocity_formula: "negócios × valor médio × win rate ÷ ciclo médio",
	deals: "Negócios",
	avg_value: "Valor Médio",
	cycle_days: "Ciclo (dias)",
	velocity_per_day: "por dia",
	top_performers: "Top Performers",
	deals_won: "negócios ganhos",
	no_data: "Sem dados",
	source_analysis: "Análise por Fonte",
	lead_sources: "Fontes de leads",
	active_deals: "negócios ativos",
	no_leads: "Sem leads neste período",
	no_opportunities: "Sem oportunidades",
	loading: "A carregar...",
	stage_duration_heatmap: "Heatmap de Duração por Etapa",
	stage_duration_subtitle: "Tempo médio dos negócios em cada etapa do pipeline",
	stage_avg_days: "média",
	stage_deals_count: "negócios",
	stage_expected: "Esperado",
	stage_under_expected: "Abaixo do esperado",
	stage_on_track: "No prazo",
	stage_over_expected: "Acima do esperado",
	deal_forecast_chart: "Previsão de Negócios por Etapa",
	deal_forecast_subtitle: "Receita projetada com base na probabilidade do pipeline",
	deal_forecast_total: "Valor Total",
	deal_forecast_weighted: "Valor Ponderado",
	deal_forecast_probability: "Probabilidade",
	deal_forecast_total_weighted: "Pipeline Ponderado Total",
	deal_forecast_deals: "negócios"
};
var meetings_default$3 = {
	transcript_title: "Transcrição da Reunião",
	transcript_duration: "Duração",
	transcript_speakers: "participantes",
	transcript_sentiment: "Sentimento",
	transcript_sentimentPositive: "Positivo",
	transcript_sentimentNegative: "Negativo",
	transcript_sentimentNeutral: "Neutro",
	transcript_sentimentMixed: "Misto",
	transcript_aiSummary: "Resumo IA",
	transcript_keyMoments: "Momentos-chave",
	transcript_topics: "Tópicos",
	transcript_actionItems: "Ações",
	transcript_search: "Pesquisar na transcrição...",
	transcript_filterAll: "Todos",
	transcript_filterSpeaker: "Orador",
	transcript_showKeyOnly: "Só momentos-chave",
	transcript_decision: "Decisão",
	transcript_action_item: "Ação",
	transcript_question: "Pergunta",
	transcript_objection: "Objeção",
	transcript_insight: "Insight",
	transcript_commitment: "Compromisso",
	transcript_processing: "A processar",
	transcript_completed: "Concluída",
	transcript_failed: "Falhou",
	transcript_pending: "Pendente",
	transcript_analyze: "Analisar com IA",
	transcript_reanalyze: "Re-analisar",
	transcript_noTranscript: "Nenhuma gravação encontrada para esta reunião.",
	transcript_noSegments: "Nenhum segmento encontrado.",
	transcript_assignee: "Responsável",
	transcript_dueDate: "Data limite",
	transcript_confidence: "Confiança",
	transcript_host: "Anfitrião",
	transcript_client: "Cliente",
	transcript_attendee: "Participante",
	transcript_exportPdf: "Exportar PDF",
	transcript_copyText: "Copiar texto",
	transcript_backToMeeting: "Voltar à reunião",
	transcript_statusLabel: "Estado",
	transcript_keyMoment: "Momento-chave",
	transcript_viewTranscript: "Ver Transcrição",
	recording_upload: "Enviar Gravação",
	recording_dropzone: "Arraste o ficheiro de áudio ou vídeo aqui",
	recording_dropzoneHint: "MP3, WAV, WebM, OGG, MP4, QuickTime",
	recording_uploading: "A enviar gravação...",
	recording_uploadSuccess: "Gravação enviada com sucesso",
	recording_uploadFailed: "Falha no envio",
	recording_maxSize: "Tamanho máximo: 500MB",
	recording_invalidType: "Tipo de ficheiro inválido",
	recording_crmLinks: "Entidades CRM Associadas",
	recording_linkedContact: "Contacto",
	recording_linkedDeal: "Negócio",
	recording_linkedCompany: "Empresa",
	recording_autoLinked: "Ligado automaticamente",
	recording_manualLink: "Ligação manual",
	recording_confirmUpload: "Confirmar Envio"
};
var ask_default$3 = {
	title: "Ask FastCRM",
	subtitle: "Inteligência de receita ao seu comando.",
	emptyTitle: "Pergunte sobre a sua receita",
	emptyDescription: "Consulte o pipeline, previsões e negócios — e actue sobre os resultados.",
	placeholder: "Pergunte sobre a sua receita...",
	recent: "Recentes",
	suggested: "Sugeridos",
	chipsDealsAtRisk: "Negócios em risco",
	chipsNoActivity: "Sem actividade há 14 dias",
	chipsNoNextStep: "Sem próximo passo",
	chipsClosingThisMonth: "A fechar este mês",
	chipsStuckInStage: "Parados na fase",
	chipsHighValue: "Negócios de alto valor",
	autoRisk: "Que negócios estão em risco?",
	autoClose: "O que fecha este mês?",
	autoStuck: "Que negócios estão parados na fase?",
	autoNoActivity: "Negócios sem actividade há 14 dias",
	autoNextStep: "Negócios sem próximo passo",
	autoHighValue: "Mostrar negócios de maior valor",
	autoPipeline: "Como está o meu pipeline?",
	autoForecast: "O que está a bloquear a minha previsão?",
	autoRemind: "Lembrar-me se sem actividade há 7 dias",
	autoAlert: "Alertar-me quando negócios estiverem em risco",
	autoFollowUp: "Criar follow-up quando negócio entrar em Proposta",
	autoNotify: "Notificar-me se data de fecho for em 3 dias",
	autoInvoice: "Alertar-me quando fatura estiver vencida",
	autoAutoAssign: "Atribuir automaticamente negócios de alto valor",
	autoContactReply: "Notificar-me se contacto não respondeu há 14 dias",
	autoNewContact: "Criar tarefa quando novo contacto é criado",
	autoAssignContact: "Atribuir novos contactos à equipa SDR",
	autoDueDate: "Notificar-me 3 dias antes do vencimento da fatura",
	resultHealthRisk: "Risco",
	resultHealthWatch: "Atenção",
	resultHealthOk: "Ok",
	resultEmpty: "Nada encontrado para essa consulta.",
	resultTry: "Tente:",
	resultTryOneOf: "Tente uma destas:",
	resultViewAll: "Ver todos ({{count}})",
	resultMore: "Mais…",
	resultAffect: "Isto afectará {{count}} itens",
	resultAndMore: "…e mais {{count}}",
	resultConfirmProceed: "{{label}} — confirme para continuar.",
	resultConfirm: "Confirmar",
	resultCancel: "Cancelar",
	emptyChip7d: "Sem actividade 7d",
	emptyChip14d: "Sem actividade 14d",
	emptyChip30d: "Sem actividade 30d",
	emptyChipQuery7d: "Negócios sem actividade em 7 dias",
	emptyChipQuery14d: "Negócios sem actividade em 14 dias",
	emptyChipQuery30d: "Negócios sem actividade em 30 dias",
	autoNewRule: "Nova regra de automação",
	autoWhen: "Quando",
	autoIf: "Se",
	autoThen: "Então",
	autoNoActivityFor: "Sem actividade há",
	autoDays: "dias",
	autoDealEntersStage: "Negócio entra na fase",
	autoStageName: "Nome da fase",
	autoOverdueBy: "Vencida há mais de",
	autoDueDateIn: "Data de vencimento em",
	autoStatusChangesTo: "Estado muda para",
	autoStatusPaid: "Pago",
	autoStatusOverdue: "Vencida",
	autoStatusCancelled: "Cancelada",
	autoStatusDraft: "Rascunho",
	autoCreateTask: "Criar tarefa:",
	autoTaskTitle: "Título da tarefa",
	autoDueIn: "Vence em",
	autoPriorityHigh: "Alta",
	autoPriorityMedium: "Média",
	autoPriorityLow: "Baixa",
	autoAlertLabel: "Alerta:",
	autoNotifyLabel: "Notificar:",
	autoMessage: "Mensagem",
	autoMoveToStage: "Mover para fase:",
	autoAssign: "Atribuir:",
	autoAssignRule: "Regra de atribuição",
	autoMarkAtRisk: "Marcar como em risco",
	autoQuota: "{{count}} de {{max}} automações usadas",
	autoUpgradeUnlimited: "Upgrade para ilimitado",
	autoDoneEditing: "Concluir edição",
	autoEdit: "Editar",
	autoConfirmActivate: "Confirmar e Activar",
	autoActivating: "A activar…",
	autoLimitReached: "Limite atingido — Upgrade",
	autoObjDeal: "Negócio",
	autoObjContact: "Contacto",
	autoObjInvoice: "Fatura",
	nudgeAskButton: "Ask FastCRM"
};
var procurement_default$3 = {
	title: "Compras",
	dashboard: "Dashboard Compras",
	suppliers: "Fornecedores",
	requests: "Requisições",
	orders: "Ordens de Compra",
	receipts: "Receção",
	invoices: "Faturas Fornecedor",
	addSupplier: "Adicionar Fornecedor",
	editSupplier: "Editar Fornecedor",
	supplierName: "Nome do Fornecedor",
	vatNumber: "NIF/NIPC",
	paymentTerms: "Condições de Pagamento",
	category: "Categoria",
	address: "Morada",
	iban: "IBAN",
	status: "Estado",
	active: "Ativo",
	inactive: "Inativo",
	newRequest: "Nova Requisição",
	urgency: "Urgência",
	costCenter: "Centro de Custo",
	totalEstimated: "Total Estimado",
	approve: "Aprovar",
	reject: "Rejeitar",
	approved: "Aprovada",
	rejected: "Rejeitada",
	pending: "Pendente",
	draft: "Rascunho",
	newOrder: "Nova Ordem de Compra",
	poNumber: "Nº PO",
	expectedDelivery: "Entrega Prevista",
	totalAmount: "Valor Total",
	generatePO: "Gerar Ordem de Compra",
	sent: "Enviada",
	confirmed: "Confirmada",
	partial: "Parcial",
	received: "Recebida",
	closed: "Fechada",
	cancelled: "Cancelada",
	awaiting_receipt: "Aguarda Receção",
	newReceipt: "Nova Receção",
	quantityReceived: "Qtd. Recebida",
	quantityOrdered: "Qtd. Encomendada",
	newInvoice: "Nova Fatura",
	invoiceNumber: "Nº Fatura",
	invoiceDate: "Data Fatura",
	dueDate: "Data Vencimento",
	paid: "Paga",
	overdue: "Em Atraso",
	totalPurchasesMonth: "Compras este Mês",
	pendingRequests: "Requisições Pendentes",
	unpaidInvoices: "Faturas por Pagar",
	activeOrders: "Encomendas Ativas",
	description: "Descrição",
	quantity: "Quantidade",
	unitPrice: "Preço Unitário",
	estimatedPrice: "Preço Estimado",
	addItem: "Adicionar Item",
	items: "Itens",
	notes: "Notas",
	noSuppliers: "Sem fornecedores",
	noSuppliersHint: "Adicione fornecedores para gerir o catálogo e criar requisições de compra.",
	noRequests: "Sem requisições",
	noRequestsHint: "Crie uma requisição de compra para iniciar o processo de aquisição.",
	noOrders: "Sem ordens de compra",
	noOrdersHint: "As ordens de compra são criadas a partir de requisições aprovadas ou RFQs adjudicadas.",
	noReceipts: "Sem receções",
	noReceiptsHint: "Registe a receção de mercadorias associadas a ordens de compra.",
	noInvoices: "Sem faturas",
	noInvoicesHint: "Registe faturas de fornecedor associadas a ordens de compra recebidas.",
	noCatalogEntriesHint: "Adicione produtos ao catálogo para comparar preços e fornecedores.",
	low: "Baixa",
	medium: "Média",
	high: "Alta",
	critical: "Crítica",
	supplier: "Fornecedor",
	selectSupplier: "Selecionar fornecedor",
	selectPO: "Selecionar ordem de compra",
	general: "Geral",
	services: "Serviços",
	materials: "Materiais",
	technology: "Tecnologia",
	other: "Outro",
	supplierProducts: "Catálogo Fornecedores",
	addCatalogEntry: "Adicionar ao Catálogo",
	editCatalogEntry: "Editar Catálogo",
	noCatalogEntries: "Sem entradas de catálogo",
	catalogPrice: "Preço Catálogo",
	leadTime: "Prazo Entrega",
	preferred: "Preferido",
	qualityScore: "Qualidade",
	reliabilityScore: "Fiabilidade",
	recommended: "Recomendado",
	chooseThis: "Escolher",
	setAsDefault: "Definir como padrão",
	suggestSupplier: "Propor Fornecedor",
	suggesting: "A sugerir...",
	noSuggestionsAvailable: "Sem sugestões — adicione fornecedores ao catálogo primeiro",
	product: "Produto",
	selectProduct: "Selecionar produto",
	searchProduct: "Pesquisar produto...",
	save: "Guardar",
	score: "Score",
	converted: "Convertida",
	importPrices: "Importar Preços",
	priceImport: "Importação de Preços",
	uploadPriceTable: "Upload de Tabela de Preços",
	columnMapping: "Mapeamento de Colunas",
	preview: "Preview",
	confirm: "Confirmar",
	pricingMode: "Tipo de Tabela",
	netPriceOnly: "Preço Net (custo)",
	rrpOnly: "PVP / Preço Recomendado",
	netAndRrp: "Net + PVP",
	discountGlobal: "Desconto Global %",
	discountByCategory: "Desconto por Categoria",
	marginRule: "Regra de Margem",
	matched: "Associado",
	unmatched: "Sem match",
	needsReview: "Revisão",
	commitImport: "Confirmar Importação",
	importCompleted: "Importação Concluída",
	created: "Criados",
	updated: "Atualizados",
	errors: "Erros",
	newImport: "Nova Importação",
	projects: "Projetos",
	procurementProjects: "Projetos de Compras",
	rfq: "Pedido de Cotação",
	rfqs: "Pedidos de Cotação",
	createRFQ: "Criar RFQ",
	sendRFQ: "Enviar RFQ",
	quotes: "Cotações",
	award: "Adjudicar",
	comparison: "Comparação",
	qtyToBuy: "A Comprar",
	qtyInStock: "Em Stock",
	qtySold: "Qtd. Vendida",
	selectWinner: "Selecionar Vencedor",
	procurementNeeds: "Necessidades de Compra",
	projectItems: "Itens do Projeto",
	createProject: "Criar Projeto",
	proposalWon: "Proposta Aceite",
	noProjects: "Sem projetos de compras",
	noRFQs: "Sem pedidos de cotação",
	registerQuote: "Registar Cotação",
	awardAndGeneratePO: "Adjudicar e Gerar PO",
	waitingProcurement: "Aguarda Compras",
	delivered: "Entregue",
	generatePDF: "Gerar PDF",
	exportPDF: "Exportar PDF",
	buyerInfo: "Dados do Comprador",
	deliveryLocation: "Local de Entrega",
	quoteValidity: "Validade da Proposta",
	incoterm: "Incoterm",
	currency: "Moeda",
	rfqNumber: "Nº RFQ",
	buyerName: "Nome do Comprador",
	buyerEmail: "Email do Comprador",
	unit: "Unidade",
	lineNumber: "Linha",
	discountPercent: "Desconto %",
	vatPercent: "IVA %",
	portalToken: "Token Portal",
	respondedAt: "Respondido em",
	submittedViaPortal: "Via Portal",
	supplierPortal: "Portal Fornecedor",
	submitQuote: "Enviar Cotação",
	quoteSubmitted: "Cotação Enviada",
	invalidToken: "Token inválido ou expirado",
	packSize: "Pack Size",
	loading: "A carregar...",
	date: "Data",
	topSuppliers: "Top Fornecedores",
	ordersByStatus: "Encomendas por Estado",
	noData: "Sem dados",
	importPriceTable: "Importar Tabela de Preços",
	importPriceTableDesc: "Importe ficheiros Excel ou CSV com preços de fornecedores e atualize o catálogo automaticamente.",
	noProjectsHint: "Aceite uma proposta com produtos para criar um.",
	name: "Nome",
	origin: "Origem",
	view: "Ver",
	projectNotFound: "Projeto não encontrado.",
	stockAtCreation: "Stock (criação)",
	purchaseNeeds: "Necessidades de Compra",
	needed: "Necessário",
	available: "Disponível",
	rfqsTitle: "Pedidos de Cotação (RFQs)",
	titleLabel: "Título",
	deadline: "Data Limite",
	selectDate: "Selecionar data...",
	itemsCount: "Itens ({{count}} necessidades em aberto)",
	suppliersToInvite: "Fornecedores a convidar",
	cancel: "Cancelar",
	createRFQTitle: "Criar Pedido de Cotação (RFQ)",
	titleOptional: "Título (opcional)",
	sourceProposal: "Proposta de origem",
	responseDeadline: "Data Limite de Resposta",
	searchByTitleNumberProject: "Pesquisar por título, nº RFQ ou projeto...",
	allStatuses: "Todos os estados",
	statusDraft: "Rascunho",
	statusSent: "Enviado",
	statusReceivingQuotes: "A receber cotações",
	statusEvaluated: "Avaliado",
	statusAwarded: "Adjudicado",
	statusClosed: "Fechado",
	noRFQsFound: "Nenhum RFQ encontrado com os filtros aplicados.",
	noRFQsHint: "Sem RFQs. Crie um a partir de um Projeto de Compras.",
	project: "Projeto",
	createdDate: "Data Criação",
	sortCreatedDesc: "Criação ↓",
	sortCreatedAsc: "Criação ↑",
	sortDueDesc: "Data Limite ↓",
	sortDueAsc: "Data Limite ↑",
	rfqsDashboard: "Dashboard RFQs",
	rfqsDashboardSubtitle: "Resumo de pedidos de cotação e deadlines",
	viewAll: "Ver Todos",
	activeRFQs: "RFQs Ativas",
	totalRFQs: "Total RFQs",
	expired: "Expiradas",
	expiringSoon: "A Expirar (7 dias)",
	statusDistribution: "Distribuição por Estado",
	deadlineTimeline: "Timeline de Deadlines",
	noDeadlineRFQs: "Sem RFQs com deadline definido",
	daysLate: "{{count}}d atrasado",
	today: "Hoje",
	daysRemaining: "{{count}}d restantes",
	urgentRFQs: "RFQs Urgentes",
	urgencyExpired: "Expirado",
	urgency3days: "≤3 dias",
	urgency7days: "≤7 dias",
	urgencySafe: ">7 dias",
	rfqNotFound: "RFQ não encontrado.",
	invitedSuppliers: "Fornecedores Convidados",
	addSupplierToRFQ: "Adicionar Fornecedor ao RFQ",
	noSuppliersAdded: "Nenhum fornecedor adicionado.",
	email: "Email",
	sentAt: "Enviado em",
	rfqItems: "Itens do RFQ",
	noItemsInRFQ: "Nenhum item neste RFQ.",
	sku: "SKU",
	specNotes: "Notas",
	quotesTab: "Cotações",
	analysisTab: "Análise & Sugestão",
	historyTab: "Histórico",
	registerQuoteTable: "Registar Cotação (Tabela)",
	importQuoteOCR: "Importar Cotação (PDF/OCR)",
	individualQuote: "Cotação Individual",
	awardAndGeneratePOCount: "Adjudicar e Gerar PO ({{count}})",
	readOnly: "Apenas leitura",
	deadlineLabel: "Prazo",
	companyLabel: "Empresa",
	buyerLabel: "Comprador",
	setDeadline: "Definir...",
	days: "dias",
	generatedPOs: "Ordens de Compra Geradas",
	value: "Valor",
	registerQuoteTitle: "Registar Cotação",
	item: "Item",
	selectItem: "Selecionar item",
	unitPriceEur: "Preço Unitário (€)",
	leadTimeDays: "Lead Time (dias)",
	add: "Adicionar",
	requestForQuotation: "Pedido de Cotação",
	quoteSubmittedSuccess: "Cotação enviada com sucesso!",
	quoteSubmittedMessage: "A sua proposta foi registada com sucesso. Será contactado após a análise das cotações.",
	errorLabel: "Erro",
	fillAtLeastOnePrice: "Preencha pelo menos um preço unitário.",
	itemsProposal: "Itens — Preencha a sua Proposta",
	unitPriceRequired: "Preço Unitário *",
	personalLink: "Este link é pessoal e não deve ser partilhado.",
	noSupplierWarningTitle: "Itens sem fornecedor recomendado",
	noSupplierWarningDesc: "{{missing}} dos {{total}} itens selecionados não têm fornecedor recomendado. A RFQ será criada sem fornecedores pré-selecionados para esses itens. Deseja continuar?",
	"continue": "Continuar",
	csvProduct: "Produto",
	csvSKU: "SKU",
	csvStockAvailable: "Stock Disponível",
	csvDemand: "Procura",
	csvShortage: "Em Falta",
	csvUrgentDate: "Data Urgente",
	csvSupplier: "Fornecedor",
	csvStatus: "Status",
	supplierCreated: "Fornecedor criado",
	supplierUpdated: "Fornecedor atualizado",
	supplierRemoved: "Fornecedor removido",
	errorCreatingSupplier: "Erro ao criar fornecedor",
	errorUpdatingSupplier: "Erro ao atualizar fornecedor",
	errorRemovingSupplier: "Erro ao remover fornecedor",
	requestCreated: "Requisição criada",
	errorCreatingRequest: "Erro ao criar requisição",
	requestApproved: "Requisição aprovada",
	requestRejected: "Requisição rejeitada",
	errorApprovingRequest: "Erro ao aprovar requisição",
	errorRejectingRequest: "Erro ao rejeitar requisição",
	orderCreated: "Ordem de compra criada",
	errorCreatingOrder: "Erro ao criar ordem de compra",
	statusUpdated: "Estado atualizado",
	errorUpdatingStatus: "Erro ao atualizar estado",
	receiptRegistered: "Receção registada",
	errorRegisteringReceipt: "Erro ao registar receção",
	invoiceRegistered: "Fatura registada",
	errorRegisteringInvoice: "Erro ao registar fatura",
	invoiceStatusUpdated: "Estado da fatura atualizado",
	errorUpdatingInvoiceStatus: "Erro ao atualizar estado da fatura",
	catalogEntryCreated: "Entrada de catálogo criada",
	errorCreatingCatalogEntry: "Erro ao criar entrada de catálogo",
	catalogEntryUpdated: "Entrada de catálogo atualizada",
	errorUpdatingCatalogEntry: "Erro ao atualizar entrada de catálogo",
	catalogEntryRemoved: "Entrada de catálogo removida",
	errorRemovingCatalogEntry: "Erro ao remover entrada de catálogo",
	ordersCreatedCount: "{{count}} ordem(ns) de compra criada(s)",
	errorConvertingRequest: "Erro ao converter requisição em ordem de compra",
	posCreatedSuccess: "{{count}} Ordem(ns) de Compra criada(s)!",
	viewPurchaseOrders: "Ver Ordens de Compra",
	pdfGeneratedSuccess: "PDF gerado com sucesso!",
	errorGeneratingPDF: "Erro ao gerar PDF",
	convertToInvoice: "Converter em Fatura",
	invoiceCreatedFromPO: "Fatura criada a partir da ordem de compra",
	errorConvertingToInvoice: "Erro ao converter em fatura",
	importSuppliers: "Importar Fornecedores",
	importSuppliersDesc: "Importe fornecedores a partir de um ficheiro CSV ou Excel.",
	importCatalogPrices: "Importar Preços",
	importCatalogPricesDesc: "Atualize preços em lote a partir de um ficheiro CSV ou Excel.",
	uploadFile: "Carregar Ficheiro",
	selectFile: "Selecionar ficheiro",
	dragDropHint: "Arraste um ficheiro ou clique para selecionar",
	supportedFormats: "Formatos suportados: CSV, XLSX, XLS",
	parsing: "A processar...",
	validating: "A validar...",
	importing: "A importar...",
	importComplete: "Importação concluída",
	importError: "Erro na importação",
	rowsFound: "{{count}} linhas encontradas",
	validRows: "{{count}} válidas",
	invalidRows: "{{count}} inválidas",
	nameRequired: "Nome obrigatório",
	invalidEmail: "Email inválido",
	suppliersImported: "{{count}} fornecedor(es) importado(s)",
	catalogPricesImported: "{{count}} preço(s) atualizado(s)",
	exportCSV: "Exportar CSV",
	dashboardEmptyTitle: "Bem-vindo ao módulo de Compras",
	dashboardEmptyDesc: "Comece por adicionar fornecedores, depois crie requisições de compra para iniciar o fluxo.",
	getStartedStep1: "1. Adicione fornecedores ao sistema",
	getStartedStep2: "2. Crie requisições de compra",
	getStartedStep3: "3. Aprove e converta em ordens de compra",
	nif: "NIF",
	proposalLabel: "Proposta",
	moq: "MOQ",
	phone: "Telefone"
};
var performance_default$3 = {
	title: "Sales Performance Engine",
	description: "Desempenho de vendas alinhado com receita",
	recalculate: "Recalcular",
	closedRevenue: "Receita Fechada",
	pipelineGenerated: "Pipeline Gerado",
	meetingsHeld: "Reuniões Realizadas",
	activePerformers: "Performers Ativos",
	weeklyLeaderboard: "Leaderboard Semanal",
	viewAll: "Ver tudo",
	noPerformanceData: "Sem dados de performance.",
	noPerformanceDataHint: "Clica em \"Recalcular\" para gerar scores.",
	revenue: "receita",
	meetings: "reuniões",
	points: "pontos",
	activeChallenges: "Desafios Ativos",
	createChallenge: "Criar Desafio",
	noChallenges: "Nenhum desafio ativo",
	daysRemaining: "{{count}}d restantes",
	activeGoals: "Metas Ativas",
	manage: "Gerir",
	noGoals: "Nenhuma meta definida",
	recognitions: "Reconhecimentos",
	noRecognitions: "Sem reconhecimentos ainda"
};
var marketplace_default$3 = {
	title: "Marketplace",
	sell: "Vender",
	searchPlaceholder: "Pesquisar produtos, marcas, categorias...",
	searchInMarketplace: "Pesquisar no marketplace...",
	search: "Pesquisar",
	filters: "Filtros",
	allCategories: "Todas",
	clear: "Limpar",
	clearFilters: "Limpar filtros",
	results: "resultado",
	resultsPlural: "resultados",
	noResults: "Nenhum resultado encontrado",
	adjustFilters: "Tente ajustar os filtros",
	emptyMarketplace: "O marketplace está vazio",
	beFirstToPublish: "Sê o primeiro a publicar um anúncio!",
	createListing: "Criar Anúncio",
	seeMore: "ver mais",
	featured: "Destaques",
	mostRecent: "Mais Recentes",
	promoBanner: "Compra e vende de forma segura entre utilizadores!",
	"new": "Novo",
	trustSafePurchase: "Compra Segura",
	trustSafePurchaseDesc: "Transações protegidas",
	trustNationalShipping: "Envio Nacional",
	trustNationalShippingDesc: "Para todo o país",
	trustVerifiedSellers: "Vendedores Verificados",
	trustVerifiedSellersDesc: "Perfis certificados",
	trustDirectChat: "Chat Direto",
	trustDirectChatDesc: "Fale com o vendedor",
	condition: "Condição",
	conditionAny: "Qualquer",
	conditionNew: "Novo",
	conditionLikeNew: "Como novo",
	conditionUsed: "Usado",
	conditionForParts: "Para peças",
	minPrice: "Preço mín.",
	maxPrice: "Preço máx.",
	location: "Localização",
	locationPlaceholder: "Cidade...",
	listingNotFound: "Anúncio não encontrado",
	loading: "A carregar...",
	noPhoto: "Sem foto",
	photos: "Fotos",
	video: "Vídeo",
	dragToRotate: "Arrasta para rodar",
	views: "visualizações",
	description: "Descrição",
	seller: "Vendedor",
	memberSince: "Membro desde",
	viewProfile: "Ver perfil",
	contact: "Contactar",
	buyNow: "Comprar agora",
	makeOffer: "Fazer Oferta",
	sendOffer: "Enviar Oferta",
	sendMessage: "Enviar Mensagem",
	messagePlaceholder: "Enviar mensagem ao vendedor...",
	reportListing: "Denunciar anúncio",
	reportTitle: "Denunciar Anúncio",
	reportReasonPlaceholder: "Motivo da denúncia",
	reportDetailsPlaceholder: "Detalhes adicionais (opcional)",
	sendReport: "Enviar Denúncia",
	reportSpam: "Spam",
	reportFake: "Anúncio falso",
	reportInappropriate: "Conteúdo impróprio",
	reportScam: "Fraude/Burla",
	reportOther: "Outro",
	relatedProducts: "Produtos semelhantes",
	protectedPayment: "Pagamento Protegido",
	protectedPaymentDesc: "Compra segura",
	nationalShipping: "Envio Nacional",
	nationalShippingDesc: "Portugal continental",
	returns14Days: "Devoluções 14 dias",
	returns14DaysDesc: "Garantia de satisfação",
	secureCheckout: "Checkout Seguro",
	secureCheckoutDesc: "Dados encriptados",
	manageMy: "Gerir os Meus Anúncios",
	sponsored: "Patrocinado",
	highlight: "Destaque",
	information: "Informações",
	howItWorks: "Como funciona",
	feesAndCommissions: "Tarifas e comissões",
	premiumProgram: "Programa Premium",
	legal: "Legal",
	termsAndConditions: "Termos e Condições",
	privacyPolicy: "Política de Privacidade",
	footerDescription: "Compra e vende de forma segura. Comissão transparente de 5% (3% para vendedores Premium).",
	allRightsReserved: "Todos os direitos reservados.",
	myListings: "Meus Anúncios",
	boost: "Impulsionar",
	newListing: "Novo Anúncio",
	active: "Ativos",
	activeCount: "Ativos",
	paused: "Pausados",
	sold: "Vendidos",
	all: "Todos",
	noListingsStatus: "Nenhum anúncio com este estado.",
	startSelling: "Começa a vender hoje!",
	startSellingDesc: "Publica o teu primeiro anúncio e alcança milhares de compradores interessados.",
	instantPublishing: "Publicação instantânea",
	thousandsBuyers: "Milhares de compradores",
	safeTransactions: "Transações seguras",
	createFirstListing: "Criar Primeiro Anúncio",
	shareMarketplace: "Partilhar Marketplace",
	statusActive: "Ativo",
	statusPaused: "Pausado",
	statusSold: "Vendido",
	statusFlagged: "Em revisão",
	statusRemoved: "Removido",
	edit: "Editar",
	pause: "Pausar",
	reactivate: "Reativar",
	remove: "Remover",
	favorites: "Favoritos",
	noFavorites: "Ainda não tens favoritos.",
	activity: "Atividade",
	markAllRead: "Marcar todas como lidas",
	noNotifications: "Sem notificações por agora.",
	conversations: "Conversas",
	chat: "Chat",
	product: "Produto",
	makeProposal: "Fazer proposta",
	advertisedPrice: "Preço anunciado",
	yourProposal: "A tua proposta",
	sendProposal: "Enviar proposta",
	createListingTitle: "Criar Anúncio",
	aiAssistant: "Assistente IA",
	listingCompleteness: "Completude do anúncio",
	media: "Media",
	analysingPhoto: "A analisar a tua foto com IA...",
	fillAllAI: "Preencher tudo com IA",
	generatePhotosAI: "Gerar fotos com IA",
	searchWeb: "Buscar na internet",
	generatingImages: "A gerar imagens com IA (pode demorar ~30s)...",
	searchingImages: "A pesquisar imagens na internet...",
	generate360AI: "Gerar 360° com IA",
	generating360: "A gerar 8 vistas 360° com IA (pode demorar ~60s)...",
	generate360Desc: "Gera automaticamente vistas 360° a partir de uma foto ou carrega manualmente.",
	addVideoDesc: "Adiciona um vídeo curto do produto (máx 50MB).",
	addVideo: "Adicionar vídeo",
	manual: "Manual",
	titleField: "Título",
	generateAI: "Gerar com IA",
	titlePlaceholder: "Ex: iPhone 14 Pro Max 256GB",
	descriptionField: "Descrição",
	descriptionPlaceholder: "Descreve o produto em detalhe...",
	priceField: "Preço (€)",
	suggest: "Sugerir",
	belowMarket: "Abaixo do mercado",
	competitive: "Competitivo",
	aboveMarket: "Acima do mercado",
	market: "Mercado",
	suggested: "Sugerido",
	category: "Categoria",
	auto: "Auto",
	select: "Selecionar",
	locationField: "Localização",
	locationFieldPlaceholder: "Ex: Lisboa",
	boostListing: "Impulsionar Anúncio",
	cpcSystem: "Sistema de leilão CPC – paga por clique",
	bidPerClick: "Lance por clique (€)",
	dailyBudget: "Orçamento diário (€)",
	estimatedClicks: "Com {{bid}}€/clique e {{budget}}€/dia, estima-se ~{{clicks}} cliques/dia",
	publishing: "A publicar...",
	publishListing: "Publicar Anúncio",
	back: "Voltar",
	errorUploadPhotos: "Erro ao carregar fotos",
	errorUploadPhotos360: "Erro ao carregar fotos 360°",
	errorUploadVideo: "Erro ao carregar vídeo",
	videoTooLarge: "Vídeo demasiado grande (máx 50MB)",
	fillRequired: "Preenche título, descrição e preço.",
	listingFilledAI: "Anúncio preenchido com IA!",
	titleGenerated: "Título gerado!",
	descriptionGenerated: "Descrição gerada!",
	priceGenerated: "Preço sugerido!",
	categoryGenerated: "Categoria sugerida!",
	needTitleFirst: "Introduz um título primeiro para gerar imagens.",
	needTitleSearch: "Introduz um título primeiro para pesquisar.",
	imagesGenerated: "{{count}} imagem(ns) gerada(s) com IA!",
	imagesFound: "{{count}} imagem(ns) encontrada(s) na internet!",
	noImagesFound: "Nenhuma imagem encontrada na internet para este produto.",
	views360Generated: "{{count}} vistas 360° geradas com IA!",
	needPhotoFirst: "Carrega pelo menos uma foto primeiro.",
	basedOnAI: "Baseado na análise IA do produto",
	boostSales: "Impulsionar Vendas",
	boostDesc: "Destaca os teus anúncios e subscreve o plano Premium",
	premiumSeller: "Vendedor Premium",
	premiumPrice: "9,99€/mês · Cancela quando quiseres",
	premiumBadge: "Badge Premium no perfil",
	premiumCommission: "Comissão reduzida: 3% (vs 5%)",
	premiumExtraListings: "+5 anúncios extra",
	premiumSupport: "Suporte prioritário",
	premiumPriority: "Prioridade nos resultados",
	subscribePremium: "Subscrever Premium",
	activeSince: "Ativo desde {{date}}",
	highlightListings: "Destacar Anúncios",
	highlightDesc: "Dá visibilidade extra a um anúncio com destaque pago. Aparece no topo e com badge \"Patrocinado\".",
	noActiveListings: "Não tens anúncios ativos para destacar.",
	highlighted: "Destacado",
	highlightAction: "Destacar",
	highlightTitle: "Destacar \"{{title}}\"",
	"7days": "7 dias",
	"14days": "14 dias",
	"30days": "30 dias",
	"7daysDesc": "Ideal para testar",
	"14daysDesc": "Mais visibilidade",
	"30daysDesc": "Máxima exposição",
	boostHistory: "Histórico de Destaques",
	boostActive: "Ativo",
	boostExpired: "Expirado",
	impressions: "impressões",
	clicks: "cliques",
	restrictedAccess: "Acesso restrito",
	needApprovedSeller: "Precisas ser um vendedor aprovado para aceder a esta página.",
	becomeSeller: "Tornar-se Vendedor",
	needAccount: "Precisas de uma conta",
	needAccountDesc: "Para te registares como vendedor, cria uma conta ou faz login.",
	login: "Entrar",
	createAccount: "Criar Conta",
	applicationStatus: "Estado da Candidatura",
	statusPending: "Em Análise",
	statusPendingDesc: "A tua candidatura está a ser analisada pela equipa.",
	statusApproved: "Aprovado",
	statusApprovedDesc: "Parabéns! Já podes publicar anúncios no marketplace.",
	statusRejected: "Rejeitado",
	statusSuspended: "Suspenso",
	statusSuspendedDesc: "A tua conta de vendedor está suspensa.",
	goToMarketplace: "Ir para o Marketplace",
	personalInfo: "Informação Pessoal",
	personalInfoDesc: "Como queres aparecer no marketplace",
	sellerName: "Nome de vendedor",
	sellerNamePlaceholder: "O nome que os compradores vão ver",
	aboutYou: "Sobre ti",
	aboutYouPlaceholder: "Conta um pouco sobre ti e o que vendes...",
	phone: "Telefone",
	bankDetails: "Dados Bancários",
	bankDetailsDesc: "Para recebermos os pagamentos das tuas vendas (95%)",
	bank: "Banco",
	bankPlaceholder: "Ex: Millennium BCP",
	accountHolder: "Titular da Conta",
	accountHolderPlaceholder: "Nome completo",
	fiscalData: "Dados Fiscais",
	fiscalDataDesc: "Opcional — necessário para faturação",
	taxNumber: "NIF",
	taxNumberPlaceholder: "Número de contribuinte",
	cancel: "Cancelar",
	submitting: "A submeter...",
	submitApplication: "Submeter Candidatura",
	fastPublishing: "Publicação rápida",
	onlyCommission: "Apenas 5% comissão",
	safePayment: "Pagamento seguro",
	boostAvailable: "Destaque disponível",
	sellerArea: "Área do Vendedor",
	startSellingMarketplace: "Começa a vender no Marketplace",
	startSellingMarketplaceDesc: "Regista-te como vendedor para publicar anúncios, receber ofertas e gerir as tuas vendas.",
	registerAsSeller: "Registar como Vendedor",
	verified: "Verificado",
	viewPublicProfile: "Ver Perfil Público",
	activeListings: "Anúncios Ativos",
	totalSales: "Total Vendas",
	netRevenue: "Receita Líquida",
	rating: "Rating",
	reviews: "avaliações",
	quickActions: "Ações Rápidas",
	messages: "Mensagens",
	analytics: "Analytics",
	publicProfileLink: "Link do Perfil Público",
	publicProfileLinkDesc: "Partilha este link nas redes sociais para atrair compradores ao teu perfil.",
	copy: "Copiar",
	linkCopied: "Link copiado!",
	offerTitle: "Fazer uma Oferta",
	currentPrice: "Preço atual",
	yourOffer: "A tua oferta",
	belowAskedPrice: "{{percent}}% abaixo do preço pedido",
	offerMessage: "Mensagem (opcional)",
	offerMessagePlaceholder: "Adiciona uma mensagem ao vendedor...",
	sendOfferAmount: "Enviar Oferta — {{amount}} {{currency}}",
	recentSearches: "Pesquisas recentes",
	clearAll: "Limpar tudo",
	trending: "Em tendência",
	selectImage: "Por favor selecione uma imagem",
	imageTooLarge: "Imagem demasiado grande (máx. 5MB)",
	visualSearchDone: "Pesquisa visual concluída!",
	visualSearchError: "Não foi possível analisar a imagem",
	visualSearchFailed: "Erro na pesquisa visual",
	searchWithImage: "Pesquisar com imagem",
	downloadQR: "Descarregar QR",
	marketplaceURL: "URL do Marketplace",
	quickShare: "Partilha rápida",
	openMarketplace: "Abrir Marketplace",
	seeOurMarketplace: "Vê o nosso Marketplace!",
	copyError: "Não foi possível copiar o link",
	kpiViews: "Visualizações",
	kpiFavorites: "Favoritos",
	kpiMessages: "Mensagens",
	sortRecent: "Mais recentes",
	sortPriceAsc: "Mais baratos",
	sortPriceDesc: "Mais caros",
	sortPopular: "Mais populares",
	sortRecommended: "Recomendados",
	deliveryMode: "Entrega",
	deliveryAny: "Qualquer",
	deliveryShipping: "Envio",
	deliveryInPerson: "Em mão",
	deliveryBoth: "Ambos",
	savedSearches: "Pesquisas guardadas",
	saveCurrentSearch: "Guardar pesquisa atual",
	noSavedSearches: "Nenhuma pesquisa guardada.",
	savedSearchDefault: "Pesquisa sem nome",
	autocompleteSuggestions: "Sugestões",
	reviewsTitle: "Avaliações",
	writeReview: "Avaliar",
	yourRating: "A tua avaliação",
	reviewCommentPlaceholder: "Escreve um comentário sobre a tua experiência...",
	submitReview: "Submeter Avaliação",
	noReviewsYet: "Ainda sem avaliações.",
	ratingExcellent: "Excelente",
	ratingVeryGood: "Muito Bom",
	ratingGood: "Bom",
	ratingFair: "Regular",
	badgeVerified: "Verificado",
	badgeVerifiedDesc: "Identidade verificada pela equipa",
	badgeSuperSeller: "Super Vendedor",
	badgeSuperSellerDesc: "Mais de 20 vendas, rating ≥ 4.5 e 10+ avaliações",
	badgeTopRated: "Mais Bem Avaliado",
	badgeTopRatedDesc: "Rating médio ≥ 4.0 com 5+ avaliações",
	badgeTrusted: "De Confiança",
	badgeTrustedDesc: "Mais de 5 vendas concluídas",
	badgeRookie: "Novato",
	badgeRookieDesc: "Novo no marketplace",
	shippingMethod: "Método de entrega",
	shippingTabShip: "Envio postal",
	shippingTabMeetup: "Entrega em mão",
	loadingShipping: "A calcular opções de envio...",
	meetupDesc: "Combina um local e hora com o vendedor para entrega presencial.",
	meetupLocationPlaceholder: "Local de encontro (ex: Lisboa, Colombo)",
	freeDelivery: "Grátis — sem custos de envio",
	ordersTitle: "Encomendas",
	ordersPurchases: "Compras",
	ordersSales: "Vendas",
	ordersNoPurchases: "Ainda não fizeste compras.",
	ordersNoSales: "Ainda não tens vendas.",
	orderUnknownProduct: "Produto desconhecido",
	orderStatusPending: "Pendente",
	orderStatusPaid: "Pago",
	orderStatusShipped: "Enviado",
	orderStatusDelivered: "Entregue",
	orderStatusCancelled: "Cancelado",
	orderTrackingCode: "Código de rastreio",
	orderCarrier: "Transportadora",
	orderTrackingUrl: "URL de rastreio",
	orderMarkShipped: "Marcar como enviado",
	orderAddTracking: "Adicionar rastreio",
	orderConfirmDelivery: "Confirmar entrega",
	orderViewListing: "Ver anúncio",
	orderMeetup: "Entrega em mão",
	chooseShipping: "Escolhe o método de entrega antes de comprar.",
	modTitle: "Moderação de Conteúdo",
	modDesc: "Gere denúncias e modera anúncios do marketplace",
	modPending: "pendentes",
	modReports: "Denúncias",
	modQueue: "Fila de Moderação",
	modNoReports: "Sem denúncias pendentes.",
	modNoQueue: "Nenhum anúncio para moderar.",
	modSearchListings: "Pesquisar anúncios...",
	modRemove: "Remover",
	modDismiss: "Ignorar",
	modApprove: "Aprovar",
	modReject: "Rejeitar",
	loyaltyTitle: "Programa de Fidelidade",
	loyaltyDesc: "Ganha pontos com as tuas compras e sobe de nível",
	loyaltyCurrentTier: "Nível atual",
	loyaltyPoints: "pontos disponíveis",
	loyaltyNextTier: "Próximo nível",
	loyaltyPointsToGo: "pontos restantes",
	loyaltyHowToEarn: "Como ganhar pontos",
	loyaltyEarnPurchase: "Compra no marketplace",
	loyaltyEarnReview: "Escreve uma avaliação",
	loyaltyEarnReferral: "Indica um amigo",
	loyaltyEarnMilestone: "Atinge marcos de vendas",
	loyaltyHistory: "Histórico de Pontos",
	loyaltyNoTransactions: "Ainda sem transações de pontos.",
	loyaltyTierBronze: "Bronze",
	loyaltyTierSilver: "Prata",
	loyaltyTierGold: "Ouro",
	loyaltyTierPlatinum: "Platina"
};
var security_default$3 = {
	moduleTitle: "Security Ops",
	dashboard: "Dashboard",
	partnerRequests: "Pedidos de Parceiro",
	securityLeads: "Leads de Segurança",
	proposals: "Propostas",
	contracts: "Contratos",
	sites: "Locais de Instalação",
	systems: "Sistemas",
	equipment: "Equipamentos",
	documents: "Documentos",
	maintenance: "Manutenção",
	occurrences: "Ocorrências",
	renewals: "Renovações",
	management: "Direção",
	catalog: "Catálogo Técnico",
	partners: "Parceiros",
	addPartner: "Adicionar Parceiro",
	partnerName: "Nome do Parceiro",
	partnerNamePlaceholder: "Ex: Securitas, Prosegur...",
	partnerCode: "Código",
	partnerZone: "Zona / Região",
	partnerZonePlaceholder: "Ex: Norte, Centro, Lisboa...",
	managePartners: "Gerir Parceiros",
	noPartners: "Sem parceiros registados",
	noPartnersDesc: "Adicione parceiros para poder associar pedidos e contratos.",
	newPartnerRequest: "Novo Pedido",
	extractData: "Extrair Dados",
	extracting: "A extrair...",
	validate: "Validar",
	convert: "Converter",
	convertToLead: "Converter em Lead",
	convertToOpportunity: "Converter em Oportunidade",
	createDraft: "Criar Rascunho",
	rawMessage: "Mensagem Original",
	extractedFields: "Campos Extraídos",
	missingFields: "Campos em Falta",
	warnings: "Avisos",
	quickActions: "Ações Rápidas",
	attachments: "Anexos",
	partnerRequestsDesc: "Pedidos informais de parceiros para processamento e conversão",
	reqConverted: "Convertidos",
	reqAutoExtract: "Extração automática",
	reqAutoExtractDesc: "Extrair dados com IA imediatamente após criar o pedido",
	reqReExtract: "Re-extrair",
	reqReject: "Rejeitar",
	reqReopen: "Reabrir",
	reqValidateFirst: "Valide o pedido primeiro para poder converter em Lead",
	partner: "Parceiro",
	selectPartner: "Selecionar parceiro",
	sourceChannel: "Canal de Origem",
	pasteMessage: "Cole aqui a mensagem do parceiro (WhatsApp, Telegram, Email...)",
	confidence: "Confiança",
	confidenceHigh: "Alta",
	confidenceMedium: "Média",
	confidenceLow: "Baixa",
	extractionStatus: "Estado da Extração",
	statusPending: "Pendente",
	statusProcessing: "A processar",
	statusExtracted: "Extraído",
	statusNeedsReview: "Necessita revisão",
	statusValidated: "Validado",
	statusRejected: "Rejeitado",
	requestType: "Tipo de Pedido",
	typeCertification: "Certificação",
	typeInstallation: "Instalação",
	typeMaintenance: "Manutenção",
	typeExpansion: "Ampliação",
	typeRegularization: "Regularização",
	systemType: "Tipo de Sistema",
	typeCctv: "CCTV / Videovigilância",
	typeIntrusion: "Deteção de Intrusão",
	typeSadi: "SADI / Deteção de Incêndio",
	typeAccessControl: "Controlo de Acessos",
	typeMixed: "Misto",
	clientName: "Nome / Designação",
	clientType: "Tipo de Cliente",
	clientTypeParticular: "Particular",
	clientTypeCompany: "Empresa",
	clientTypeCondominium: "Condomínio",
	installationAddress: "Morada da Instalação",
	responsiblePerson: "Responsável Local",
	phone: "Telefone",
	email: "Email",
	installationDate: "Data da Instalação",
	observations: "Observações",
	zones: "Zonas",
	devices: "Dispositivos",
	cameras: "Câmaras",
	lifecycleNew: "Nova Instalação",
	lifecycleExisting: "Instalação Existente",
	lifecyclePreventive: "Manutenção Preventiva",
	lifecycleCorrective: "Manutenção Corretiva",
	lifecycleCertification: "Certificação",
	lifecycleRegularization: "Regularização",
	lifecycleExpansion: "Ampliação",
	systemStatusDraft: "Rascunho",
	systemStatusPorValidar: "Por Validar",
	systemStatusActive: "Ativo",
	systemStatusInactive: "Inativo",
	systemStatusUnderMaintenance: "Em Manutenção",
	systemStatusSuspended: "Suspenso",
	systemStatusArchived: "Arquivado",
	contractTypeInstallation: "Instalação",
	contractTypeMaintenance: "Manutenção",
	contractTypeMixed: "Misto",
	contractTypeRenewal: "Renovação",
	contractStatusDraft: "Rascunho",
	contractStatusActive: "Ativo",
	contractStatusExpired: "Expirado",
	contractStatusSuspended: "Suspenso",
	contractStatusTerminated: "Terminado",
	docTypeInstallationCert: "Certificado de Instalação",
	docTypeMaintenanceCert: "Certificado de Manutenção",
	docTypeConformity: "Declaração de Conformidade",
	docTypeOccurrenceBook: "Livro de Ocorrências",
	docTypeTechnicalSheet: "Ficha Técnica",
	docTypeAnnex: "Anexo",
	docTypeOther: "Outro",
	docStatusDraft: "Rascunho",
	docStatusPorValidar: "Por Validar",
	docStatusValidated: "Validado",
	docStatusEmitted: "Emitido",
	docStatusSigned: "Assinado",
	docStatusArchived: "Arquivado",
	occurrenceTypeFault: "Avaria",
	occurrenceTypeDeactivation: "Desativação",
	occurrenceTypePreventive: "Preventiva",
	occurrenceTypeIncident: "Incidente",
	occurrenceTypeAlert: "Alerta",
	occurrenceTypeInspection: "Inspeção",
	occurrenceOriginClient: "Cliente",
	occurrenceOriginPartner: "Parceiro",
	occurrenceOriginTechnician: "Técnico",
	occurrenceOriginAutomation: "Automação",
	occurrenceOriginSystem: "Sistema",
	severityLow: "Baixa",
	severityMedium: "Média",
	severityHigh: "Alta",
	severityCritical: "Crítica",
	occurrenceStatusOpen: "Aberta",
	occurrenceStatusInProgress: "Em Progresso",
	occurrenceStatusWaitingParts: "A Aguardar Peças",
	occurrenceStatusResolved: "Resolvida",
	occurrenceStatusClosed: "Fechada",
	occurrenceStatusCancelled: "Cancelada",
	renewalStageUpcoming90: "Renovação a 90 dias",
	renewalStageUpcoming60: "Renovação a 60 dias",
	renewalStageUpcoming30: "Renovação a 30 dias",
	renewalStageProposalSent: "Proposta Enviada",
	renewalStageNegotiation: "Em Negociação",
	renewalStageRenewed: "Renovado",
	renewalStageLost: "Perdido",
	renewalStageExpired: "Expirado",
	renewalDaysRemaining: "Dias Restantes",
	renewalContactAttempts: "Contactos",
	renewalDueDate: "Data de Vencimento",
	renewalValue: "Valor Renovação",
	renewalLogContact: "Registar Contacto",
	renewalAddNote: "Adicionar Nota",
	renewalClientResponse: "Resposta do Cliente",
	renewalTimeline: "Cronologia",
	renewalAutoDetect: "Detetar Renovações",
	renewalTotalValue: "Valor Total",
	mgmtSubtitle: "Visão executiva e indicadores de desempenho",
	mgmtExportPDF: "Exportar PDF",
	mgmtTotalValue: "Valor Total Contratos",
	mgmtActiveContracts: "Contratos Ativos",
	mgmtAvgContract: "Valor Médio",
	mgmtWinRate: "Taxa de Sucesso",
	mgmtRenewalRate: "Taxa de Renovação",
	mgmtSlaCompliance: "Cumprimento SLA",
	mgmtMaintCompliance: "Manutenção em Dia",
	mgmtAvgResolution: "Resolução Média",
	mgmtPipeline: "Pipeline Comercial",
	mgmtRevenueOverTime: "Receita ao Longo do Tempo",
	mgmtContractsByType: "Contratos por Tipo",
	mgmtSystemsDistribution: "Distribuição de Sistemas",
	mgmtOccurrenceKPIs: "Indicadores de Ocorrências",
	mgmtResolvedTotal: "Total Resolvidas",
	mgmtPartnerPerformance: "Desempenho por Parceiro",
	mgmtPartnerDesc: "Volume e conversão por parceiro de origem",
	mgmtRequests: "Pedidos",
	mgmtWon: "Ganhos",
	mgmtConvRate: "Tx. Conversão",
	kpiDealsByPartner: "Negócios por Parceiro",
	kpiAdjudicationRate: "Taxa de Adjudicação",
	kpiCompletedInstallations: "Instalações Concluídas",
	kpiDocBacklog: "Backlog Documental",
	kpiPendingValidation: "Pendentes de Validação",
	kpiMaintenanceOverdue: "Manutenções em Atraso",
	kpiOpenOccurrences: "Ocorrências Abertas",
	kpiSlaCompliance: "SLA Cumprido",
	kpiRenewals30: "Renovações a 30 Dias",
	kpiRenewals60: "Renovações a 60 Dias",
	kpiRenewals90: "Renovações a 90 Dias",
	kpiAvgRequestToValidation: "Tempo Médio Pedido→Validado",
	kpiAvgOccurrenceToResolution: "Tempo Médio Ocorrência→Resolução",
	criticalTasks: "Tarefas Críticas",
	pendingValidation: "Pendentes de Validação",
	contractsToRenew: "Contratos a Renovar",
	maintenanceSchedule: "Agenda de Manutenções",
	atRiskProcesses: "Processos em Risco",
	noPartnerRequests: "Nenhum pedido de parceiro registado",
	noPartnerRequestsDesc: "Crie o primeiro pedido para começar a processar trabalhos de segurança eletrónica.",
	noSystems: "Nenhum sistema registado",
	noOccurrences: "Nenhuma ocorrência registada",
	noContracts: "Nenhum contrato registado",
	noDocuments: "Nenhum documento registado",
	brand: "Marca",
	model: "Modelo",
	reference: "Referência",
	serialNumber: "Número de Série",
	quantity: "Quantidade",
	location: "Localização",
	category: "Categoria",
	active: "Ativo",
	inactive: "Inativo",
	technicalSpecs: "Especificações Técnicas",
	compatibilityNotes: "Notas de Compatibilidade",
	datasheet: "Ficha Técnica",
	siteName: "Nome do Local",
	addressLine1: "Morada",
	addressLine2: "Morada (complemento)",
	postalCode: "Código Postal",
	locality: "Localidade",
	county: "Concelho",
	district: "Distrito",
	country: "País",
	establishmentType: "Tipo de Estabelecimento",
	accessNotes: "Notas de Acesso",
	onsiteResponsible: "Responsável no Local",
	save: "Guardar",
	cancel: "Cancelar",
	"delete": "Eliminar",
	edit: "Editar",
	view: "Ver",
	close: "Fechar",
	confirm: "Confirmar",
	back: "Voltar",
	filter: "Filtrar",
	search: "Pesquisar",
	"export": "Exportar",
	"import": "Importar",
	addNew: "Adicionar",
	created: "Criado",
	updated: "Atualizado",
	status: "Estado",
	type: "Tipo",
	date: "Data",
	actions: "Ações",
	details: "Detalhes",
	history: "Histórico",
	notes: "Notas",
	total: "Total",
	all: "Todos",
	generateDocument: "Gerar Documento",
	documentPreview: "Pré-visualização",
	markForValidation: "Marcar Por Validar",
	emitDocument: "Emitir Documento",
	confirmEmission: "Confirmar Emissão",
	emissionWarning: "Após emissão, o documento ficará disponível oficialmente. Para alterações será necessário criar uma nova versão.",
	createNewVersion: "Criar Nova Versão",
	versionHistory: "Histórico de Versões",
	version: "Versão",
	emittedAt: "Emitido em",
	sourceData: "Dados Fonte",
	ownerName: "Proprietário",
	installerCompany: "Entidade Instaladora",
	maintenanceCompany: "Entidade de Manutenção",
	selectSystem: "Selecionar sistema",
	selectDocType: "Tipo de documento",
	specialNotes: "Anotações Especiais",
	competentPerson: "Pessoa Competente",
	technicalInstaller: "Técnico Instalador",
	technicalResponsible: "Técnico Responsável",
	signatureOwner: "Proprietário",
	signatureInstaller: "Instalador",
	equipmentInstalled: "Equipamentos Instalados",
	clients: "Clientes",
	newClient: "Novo Cliente",
	clientNamePlaceholder: "Ex: Condomínio Pérola, Empresa ABC Lda.",
	nif: "NIF / NIPC",
	tradeName: "Designação Comercial",
	fiscalAddress: "Morada Fiscal",
	contactInfo: "Informação de Contacto",
	contactPersonName: "Pessoa de Contacto",
	contactPersonPhone: "Telefone do Contacto",
	noClients: "Sem clientes registados",
	noClientsDesc: "Crie o primeiro cliente para associar a locais de instalação e contratos.",
	noSitesForClient: "Nenhum local de instalação associado a este cliente.",
	noContractsForClient: "Nenhum contrato associado a este cliente.",
	clientStatusActive: "Ativo",
	clientStatusInactive: "Inativo",
	clientStatusProspect: "Prospeto"
};
var booking_default$3 = {
	chooseDay: "Escolha um dia",
	noSlotsTitle: "Sem horários disponíveis",
	noSlotsHint: "Tente outro dia",
	"continue": "Continuar",
	changeTime: "Alterar horário",
	yourDetails: "Os seus dados",
	confirmBooking: "Confirmar Marcação",
	confirming: "A confirmar...",
	trustSecure: "Dados seguros",
	trustReschedule: "Reagendamento fácil",
	trustNoCommitment: "Sem compromisso",
	fullName: "Nome completo",
	namePlaceholder: "O seu nome",
	email: "Email",
	emailPlaceholder: "email@exemplo.com",
	phone: "Telefone",
	phonePlaceholder: "+351 912 345 678",
	messagePlaceholder: "Partilhe contexto que ajude a preparar a reunião...",
	selectPlaceholder: "Selecionar...",
	minutes: "minutos",
	min: "min",
	at: "às",
	stepSchedule: "Horário",
	stepDetails: "Dados",
	stepConfirmed: "Confirmado",
	meetingConfirmed: "Reunião Confirmada!",
	confirmationMessage: "Tudo pronto, {{name}}. Receberá uma confirmação por email.",
	rescheduleHint: "Precisa reagendar? Use o link no email de confirmação.",
	questionsHint: "Dúvidas? Responda ao email de confirmação.",
	whatToExpect: "O que esperar",
	expectAnalysis: "Análise do seu processo atual e oportunidades",
	expectStrategies: "Estratégias personalizadas para o seu negócio",
	expectNextSteps: "Próximos passos claros e acionáveis",
	noCommitment: "Reunião sem compromisso",
	canReschedule: "Pode reagendar a qualquer momento",
	dataPrivacy: "Os seus dados são usados apenas para esta marcação",
	loading: "A carregar...",
	notFound: "Link de agendamento não encontrado ou inativo.",
	mobileTrust: "Reunião sem compromisso · Reagendamento fácil",
	mobileDataNote: "Os seus dados são usados apenas para esta marcação"
};
var common_default$2 = {
	save: "Save",
	cancel: "Cancel",
	"delete": "Delete",
	edit: "Edit",
	add: "Add",
	create: "Create",
	close: "Close",
	back: "Back",
	next: "Next",
	previous: "Previous",
	search: "Search",
	filter: "Filter",
	"export": "Export",
	"import": "Import",
	loading: "Loading...",
	noResults: "No results",
	confirm: "Confirm",
	actions: "Actions",
	status: "Status",
	name: "Name",
	email: "Email",
	phone: "Phone",
	date: "Date",
	value: "Value",
	type: "Type",
	description: "Description",
	notes: "Notes",
	active: "Active",
	inactive: "Inactive",
	all: "All",
	none: "None",
	yes: "Yes",
	no: "No",
	or: "or",
	and: "and",
	from: "From",
	to: "To",
	total: "Total",
	subtotal: "Subtotal",
	discount: "Discount",
	quantity: "Quantity",
	price: "Price",
	amount: "Amount",
	currency: "Currency",
	percentage: "Percentage",
	priority: "Priority",
	high: "High",
	medium: "Medium",
	low: "Low",
	urgent: "Urgent",
	pending: "Pending",
	completed: "Completed",
	open: "Open",
	closed: "Closed",
	"new": "New",
	updated: "Updated",
	created: "Created",
	modified: "Modified",
	owner: "Owner",
	assignedTo: "Assigned to",
	createdAt: "Created at",
	updatedAt: "Updated at",
	viewAll: "View all",
	viewMore: "View more",
	showMore: "Show more",
	showLess: "Show less",
	selectAll: "Select all",
	deselectAll: "Deselect all",
	noData: "No data",
	error: "Error",
	success: "Success",
	warning: "Warning",
	info: "Info",
	copy: "Copy",
	copied: "Copied!",
	download: "Download",
	upload: "Upload",
	refresh: "Refresh",
	retry: "Try again",
	required: "Required",
	optional: "Optional",
	enabled: "Enabled",
	disabled: "Disabled",
	language: "Language",
	extensions: "Extensions",
	yourRole: "Your role",
	profile: "Profile",
	settings: "Settings",
	fieldUpdated: "Field updated",
	errorUpdatingField: "Error updating field",
	dataAutoFilled: "Data auto-filled!",
	errorAutoFill: "Error auto-filling data",
	contactDeleted: "Contact deleted",
	errorDeletingContact: "Error deleting contact",
	contactNotFound: "Contact not found",
	sectionInDevelopment: "Section in development",
	updatedAgo: "Updated {{time}} ago",
	yourAccessLevel: "Your access level",
	sendEmail: "Send Email",
	inviteB2B: "Invite B2B",
	newInvoice: "New Invoice",
	analyzeWithAI: "Analyze with AI",
	analyzing: "Analyzing...",
	confirmDeleteTitle: "Delete Contact",
	confirmDeleteDescription: "Are you sure? This action cannot be undone.",
	inheritedFromCompany: "inherited from company",
	timeNow: "just now",
	timeMinutes: "{{count}} min",
	timeHours: "{{count}} hours",
	timeDays: "{{count}} days",
	roleOwner: "Owner",
	roleAdmin: "Administrator",
	roleAgency: "Agency",
	roleAgent: "Sales",
	roleViewer: "Support",
	observations: "Observations",
	file: "File",
	selectFile: "Select file",
	uploading: "Uploading...",
	noDocuments: "No documents",
	clickToAdd: "Click Add to upload.",
	deleteDocument: "Delete Document",
	confirmDeleteDocument: "Are you sure? The file will be permanently deleted.",
	restrictedAccess: "Restricted to finance team",
	creditActive: "Credit Active"
};
var nav_default$2 = {
	home: "Home",
	objects: "Objects",
	inbox: "Inbox",
	ask: "Ask",
	automations: "Automations",
	intelligence: "Intelligence",
	revenue: "Revenue",
	reports: "Reports",
	marketplace: "Marketplace",
	settings: "Settings",
	profile: "Profile",
	signOut: "Sign out",
	signIn: "Sign In",
	startFree: "Start Free",
	features: "Features",
	pricing: "Pricing",
	faq: "FAQ",
	fastclub: "FastClub",
	askFastcrm: "Ask FastCRM about your revenue",
	helpSupport: "Help & Support",
	helpResources: "Resources and assistance",
	knowledgeBase: "Knowledge Base",
	videoTutorials: "Video Tutorials",
	documentation: "Documentation",
	keyboardShortcuts: "Keyboard Shortcuts",
	tipsAndTricks: "Tips & Tricks",
	supportChat: "Support Chat",
	reportBug: "Report Issue",
	knowledgeBaseWip: "Knowledge base in development",
	supportChatWip: "Support chat in development",
	tutorialsWip: "Video tutorials in development",
	bugReportWip: "Report form in development",
	shortcutsInfo: "Keyboard shortcuts: Ctrl+K for global search",
	tipsEnabled: "Tips enabled!",
	saasManagement: "SaaS Management",
	backToFastcrm: "Back to FastCRM",
	quickActions: "Quick Actions",
	favorites: "Favorites",
	commandCenter: "Command Center",
	executiveBrief: "Executive Brief",
	aiCeoCopilot: "AI CEO Copilot",
	contextOs: "Context OS",
	impactMap: "Impact Map",
	revenueFlightControl: "Revenue Flight Control",
	groupReports: "Reports",
	reportsOverview: "Overview",
	reportsKpis: "KPIs",
	reportsGoalsResults: "Goals vs Results",
	reportsForecasts: "Forecasts",
	reportsConsumption: "Consumption",
	groupCrm: "CRM",
	leads: "Leads",
	contacts: "Contacts",
	companies: "Companies",
	pipeline: "Pipeline",
	lifecycle: "Lifecycle",
	fastmatch: "FastMatch",
	scheduling: "Scheduling",
	groupCommunication: "Communication",
	whatsapp: "WhatsApp",
	email: "Email",
	internalFeed: "Internal Feed",
	templates: "Templates",
	groupPerformance: "Performance",
	performanceDashboard: "Dashboard",
	performanceGoals: "Goals",
	leaderboard: "Leaderboard",
	challenges: "Challenges",
	recognitions: "Recognitions",
	tvMode: "TV Mode",
	performanceSettings: "Settings",
	groupSales: "Sales",
	proposals: "Proposals",
	invoices: "Invoices",
	products: "Products",
	orderNotes: "Order Notes",
	packagesBundles: "Packages & Bundles",
	groupMarketing: "Marketing",
	emailCampaigns: "Email Campaigns",
	landingPages: "Landing Pages",
	bioOs: "Bio OS",
	prospecting: "Prospecting",
	funnels: "Funnels",
	leadEnricher: "Lead Enricher",
	googleLocal: "Google Local",
	professionalProspecting: "Professional Prospecting",
	groupProcurement: "Procurement",
	procurementDashboard: "Procurement Dashboard",
	procurementNeeds: "Needs",
	procurementSuppliers: "Suppliers",
	procurementRequests: "Requisitions",
	procurementOrders: "Purchase Orders",
	procurementReceipts: "Receipts",
	procurementInvoices: "Supplier Invoices",
	procurementCatalog: "Catalog",
	procurementPriceImport: "Import Prices",
	procurementProjects: "Projects",
	procurementRfqs: "RFQs",
	procurementRfqsDashboard: "RFQs Dashboard",
	groupB2b: "B2B Portal",
	b2bOrders: "Order Notes",
	b2bApprovals: "Approvals",
	b2bClients: "B2B Clients",
	b2bProducts: "B2B Products",
	b2bStock: "Stock",
	b2bConfig: "Configuration",
	groupOnlineStore: "Online Store",
	storeProducts: "Products",
	storeOrders: "Orders",
	storeCategories: "Categories",
	storeCoupons: "Coupons",
	storeAnalytics: "Analytics",
	storeTemplates: "Store templates",
	storeSettings: "Settings",
	groupC2c: "C2C Marketplace",
	c2cMarketplace: "Marketplace",
	c2cSellerArea: "Seller Area",
	c2cMyListings: "My Listings",
	c2cMessages: "C2C Messages",
	c2cAnalytics: "Analytics",
	c2cBoost: "Boost",
	c2cSponsors: "Sponsors",
	c2cSellers: "Sellers",
	c2cAffiliates: "Affiliates",
	c2cReferrals: "Referrals",
	c2cAffiliateAdmin: "Affiliate Admin",
	groupFastclub: "FastClub",
	fastclubOpen: "Open FastClub",
	fastclubApplications: "Applications",
	groupTools: "Tools",
	aiAssistants: "AI Assistants",
	aiEmployees: "AI Employees",
	knowledgeBaseNav: "Knowledge Base",
	integrations: "Integrations",
	seoGrowth: "SEO & Growth",
	conversationalEngine: "Conversational Engine",
	systemHealth: "System Health",
	eventMap: "Event Map",
	toolsSettings: "Settings",
	groupStudentJourney: "Student Journey",
	studentPanel: "Panel",
	studentProfiles: "Profiles",
	studentCourses: "Courses",
	studentCohorts: "Cohorts",
	groupInstagramLooter: "Instagram Looter",
	igGlobalSearch: "Global Search",
	igHashtags: "Hashtags",
	igLocation: "Location",
	igExplore: "Explore",
	igCollections: "Collections",
	igLeads: "Leads",
	igSettings: "Settings",
	searchMenu: "Search menu...",
	noResults: "No results found",
	addFavorite: "Add to favorites",
	removeFavorite: "Remove from favorites",
	groupSecurity: "Security",
	securityDashboard: "Dashboard",
	securityPartnerRequests: "Partner Requests",
	securityLeads: "Security Leads",
	securityProposals: "Proposals",
	securityClients: "Clients",
	securitySites: "Installation Sites",
	securitySystems: "Systems",
	securityEquipment: "Equipment",
	securityContracts: "Contracts",
	securityDocuments: "Documents",
	securityMaintenance: "Maintenance",
	securityOccurrences: "Occurrences",
	securityRenewals: "Renewals",
	securityManagement: "Management",
	groupAiStrategy: "AI Strategy",
	perfDashboard: "Dashboard",
	perfMetrics: "Metrics & Goals",
	perfLeaderboard: "Leaderboard",
	perfChallenges: "Challenges",
	perfRecognition: "Recognitions",
	perfTvMode: "TV Mode",
	perfSettings: "Settings",
	automationsNav: "Automations",
	metodoVision: "Método Vision",
	credit: "Credit",
	community: "Community",
	c2cOrders: "Orders",
	c2cModeration: "Moderation",
	securityPartnerReq: "Partner Requests",
	securitySitesNav: "Sites",
	securitySystemsNav: "Systems",
	securityEquipmentNav: "Equipment",
	securityContractsNav: "Contracts",
	securityDocumentsNav: "Documents",
	securityMaintenanceNav: "Maintenance",
	securityOccurrencesNav: "Occurrences",
	securityRenewalsNav: "Renewals",
	securityManagementNav: "Management"
};
var dashboard_default$2 = {
	welcome: "Welcome",
	goodMorning: "Good morning, {{name}}",
	goodAfternoon: "Good afternoon, {{name}}",
	goodEvening: "Good evening, {{name}}",
	dayStatus: "Here's your day summary.",
	revenue: "Revenue",
	activeDeals: "Active Deals",
	newLeads: "New Leads",
	conversionRate: "Conversion Rate",
	pipeline: "Pipeline",
	forecast: "Forecast",
	forecastConfidence: "Forecast Confidence",
	healthScore: "Health Score",
	dealsAtRisk: "Deals at Risk",
	aiInsights: "AI Insights",
	aiSuggestions: "AI Suggestions",
	automationSuggestions: "Automation Suggestions",
	recentActivity: "Recent Activity",
	quickActions: "Quick Actions",
	pipelineSnapshot: "Pipeline Snapshot",
	salesProgress: "Sales Progress",
	weeklyChart: "Weekly Chart",
	myTasks: "My Tasks",
	smartAlerts: "Smart Alerts",
	nextActions: "Next Actions",
	efficiency: "Efficiency",
	revenueOverview: "Revenue Overview",
	pipelineComparison: "Pipeline Comparison",
	viewFullComparison: "View full comparison",
	healthIndex: "Health Index",
	riskRatio: "Risk Ratio",
	velocityIndex: "Velocity Index",
	revenueShare: "Revenue Share",
	deals: "deals",
	executiveInsights: "Executive Insights",
	noPipelinesData: "Insufficient data for pipeline comparison.",
	minDealsRequired: "Minimum 5 active deals per pipeline.",
	home: "Home",
	buildCRM: "Build your CRM. Grow your revenue.",
	"new": "New",
	newLead: "New Lead",
	newOpportunity: "New Opportunity",
	newContact: "New Contact",
	newCompany: "New Company",
	newTask: "New Task",
	revenueForecast: "Revenue Forecast",
	highConfidence: "High confidence",
	mediumConfidence: "Medium confidence",
	lowConfidence: "Low confidence",
	insufficientData: "Insufficient data",
	expectedCase: "Expected case",
	opportunities: "opportunities",
	riskAdjusted: "Risk-adjusted",
	stageWeighted: "Stage-Weighted",
	gross: "Gross",
	noForecastAvailable: "No revenue forecast available yet.",
	pipelineHealth: "Pipeline Health",
	healthy: "Healthy",
	watch: "Watch",
	atRisk: "At Risk",
	critical: "Critical",
	dataQuality: "Data Quality",
	completeness: "Completeness",
	missingValue: "Missing value",
	missingCloseDate: "Missing close date",
	momentum: "Momentum",
	active7d: "Active (7d)",
	stale: "Stale",
	noDataAvailable: "No data available",
	isMyForecastRealistic: "Is My Forecast Realistic?",
	forecastWellSupported: "Your forecast is well-supported by data.",
	forecastModerateConfidence: "Some deals lack data — forecast has moderate confidence.",
	forecastUnreliable: "Many deals are missing data or at risk — forecast may be unreliable.",
	revenueByHealth: "Revenue by Health",
	risk: "Risk",
	forecastBlockers: "Forecast Blockers",
	dealsWithoutValue: "deals without value",
	dealsWithoutCloseDate: "deals without close date",
	dealsAtRiskLabel: "deals at risk",
	slowStages: "Slow Stages",
	dExpected: "{{avg}}d / {{expected}}d expected",
	noDealsAtRisk: "No deals at risk right now 🎉",
	revenueBrain: "Revenue Brain",
	productSignals: "Product Signals",
	live: "Live",
	signups: "signups",
	activated: "activated",
	qualified: "qualified",
	pipelineFunnel: "pipeline",
	noProductSignals: "No product signals",
	configureWebhook: "Configure the webhook integration to receive signup, activation and upgrade events.",
	viewAllSignals: "View all signals →",
	active: "active",
	welcomeStartupTitle: "Your SaaS CRM is ready!",
	welcomeStartupTip: "Start by creating your first deal to see the pipeline in action.",
	welcomeStartupAction: "Create first deal",
	welcomeSMBTitle: "Your CRM is set up!",
	welcomeSMBTip: "Import your existing contacts to start managing the pipeline.",
	welcomeSMBAction: "Import contacts",
	welcomeB2BTitle: "B2B Pipeline active!",
	welcomeB2BTip: "Start by adding target companies to build your B2B pipeline.",
	welcomeB2BAction: "Add company",
	welcomeGenericTitle: "All set!",
	welcomeGenericTip: "Explore the dashboard and start adding leads to your pipeline.",
	welcomeGenericAction: "Explore",
	activeBundle: "Active bundle",
	forecastTrend: "Forecast Trend",
	expected: "Expected",
	stageWtd: "Stage-Wtd",
	best: "Best",
	worst: "Worst",
	riskAdj: "Risk-Adj",
	bestCase: "Best Case",
	worstCase: "Worst Case",
	leads: "Leads",
	thisWeek: "{{count}} this week",
	activeOpportunities: "Active Opportunities",
	proposalsSent: "Proposals Sent",
	proposalsPending: "Proposals Pending",
	revenueForecastKPI: "Revenue Forecast",
	leadsTooltip: "New leads captured today and in the last 7 days. An increase indicates greater interest in your business.",
	opportunitiesTooltip: "Opportunities in progress in the pipeline. The value represents total revenue potential.",
	proposalsSentTooltip: "Total proposals sent this month. Compare with previous months to evaluate business activity.",
	proposalsPendingTooltip: "Proposals awaiting client response. Older proposals may need follow-up.",
	revenueForecastTooltip: "Forecast revenue based on opportunities weighted by close probability.",
	quickNav: "Quick Navigation",
	crm: "CRM",
	crmDesc: "Pipeline & management",
	leadsNav: "Leads",
	leadsDesc: "New contacts",
	opportunitiesNav: "Opportunities",
	opportunitiesDesc: "Active deals",
	inbox: "Inbox",
	inboxDesc: "Messages",
	proposals: "Proposals",
	proposalsDesc: "Quotes",
	automations: "Automations",
	automationsDesc: "Workflows",
	contacts: "Contacts",
	contactsDesc: "Database",
	companies: "Companies",
	companiesDesc: "Organizations",
	formStudio: "Form Studio",
	settings: "Settings",
	smartAlertsTitle: "Smart Alerts",
	allCaughtUp: "All caught up!",
	noAlertsNeeded: "No alerts requiring action",
	criticalCount: "{{count}} critical",
	nextActionsTitle: "Next Actions",
	mostImportantToday: "Most important tasks for today",
	allDone: "All done!",
	noPendingTasks: "No pending tasks.",
	overdue: "Overdue",
	today: "Today",
	overdueCount: "{{count}} overdue",
	viewAllTasks: "View all tasks ({{count}})",
	followUp: "Follow-up",
	call: "Call",
	email: "Email",
	meeting: "Meeting",
	task: "Task",
	totalValue: "Total value: {{value}}",
	stalledStages: "{{count}} stalled stage(s)",
	stalledCount: "{{count}} stalled",
	noOpportunities: "No opportunities",
	createFirstOpportunity: "Create your first opportunity to see the pipeline.",
	viewFullPipeline: "View full pipeline",
	opportunityCount: "{{count}} opportunity",
	opportunityCount_plural: "{{count}} opportunities",
	valueLabel: "Value: {{value}}",
	noMovement7d: "⚠️ {{count}} without movement for 7+ days",
	automationSuggestionsTitle: "Automation Suggestions",
	newCount: "{{count}} new",
	viewAllSuggestions: "View all suggestions",
	warRoom: "War Room",
	warRoomSubtitle: "Week {{week}} · Operational decision dashboard",
	refresh: "Refresh",
	weeklyRemainingTitle: "What's left this week",
	revenueGapLabel: "Gap of {{value}} → estimate based on conversion",
	targetGoalBanner: "🎯 To hit this week's target we need:",
	leadsLabel: "Leads",
	meetingsLabel: "Meetings",
	proposalsLabel: "Proposals",
	dealsLabel: "Closed Deals",
	newDealsLabel: "New Deals",
	qualifiedLeads: "Qualified Leads",
	completed: "Completed",
	remaining: "remaining ({{actual}}/{{target}})",
	gapEstimate: "+{{count}} estimated from gap",
	todayActionPlan: "Action Plan — Today",
	noActionsToday: "No urgent actions recommended for today.",
	noActionsTodayHint: "The pipeline is stable. Take the opportunity to review metrics or plan next week.",
	todayRecommends: "Today the system recommends {{count}} priority actions:",
	callLead: "Call {{name}}",
	leadScoreLabel: "Lead score {{score}}",
	followUpProposal: "Follow-up proposal {{title}}",
	viewsCount: "{{count}} views",
	reactivateDeal: "Reactivate {{title}}",
	noValue: "No value",
	viewAll: "View all",
	executiveDailyBrief: "Executive Daily Brief",
	noBriefGenerated: "No daily brief generated.",
	noBriefHint: "Generate the brief for an executive summary of the day with risks and actions.",
	generating: "Generating...",
	generateBrief: "Generate Brief",
	summary: "Summary",
	weeklyStatus: "Weekly Status",
	mainRisk: "Main Risk",
	opportunity: "Opportunity",
	todayActions: "Actions for Today",
	viewFull: "View full",
	pipelineHealthAt: "Pipeline health at {{score}}%",
	noIndividualDealsButLowHealth: "No individual deal flagged, but overall health is low. Review data quality or stage velocity.",
	noDealsAtRiskHint: "No risks identified. Review pipeline metrics or create new opportunities.",
	coverageLabel: "Coverage",
	stagnationLabel: "Stagnation",
	dataLabel: "Data",
	revenueImpact: "Revenue Impact",
	valueAtRisk: "Value at risk",
	weeklyTargetPct: "% of weekly target",
	healthyPipeline: "Healthy pipeline with {{coverage}}x coverage. Most deals are progressing normally.",
	healthyAction: "Maintain follow-up cadence and focus on closing mature deals.",
	riskPipeline: "Pipeline at risk — {{reasons}}.",
	riskPipelineFallback: "several indicators below ideal",
	riskReasonStalled: "{{pct}}% of deals are stalled",
	riskReasonMissing: "{{pct}}% missing close date",
	riskReasonCoverage: "low pipeline coverage ({{ratio}}x)",
	riskAction: "Prioritize contact with stalled deals and fill in missing data.",
	criticalPipeline: "Critical pipeline — high stagnation ({{pct}}%), incomplete data and insufficient coverage.",
	criticalAction: "Requalify pipeline: remove dead deals and focus on viable ones.",
	healthScoreTooltip: "Score = 100 − (Stagnation×40) − (Missing data×30) + (Coverage×30). Values from 0 to 100.",
	warRoomSituation: "Objective - Weekly Situation",
	reachable: "Reachable",
	atRiskStatus: "At Risk",
	criticalStatus: "Critical",
	weeklyTargetCard: "Weekly Target",
	closedRevenue: "Closed Revenue",
	likelyPipeline: "Likely Pipeline",
	remainingGap: "Remaining Gap",
	ofTarget: "of reaching target",
	progressToTarget: "Progress to target",
	closedLabel: "Closed",
	likelyLabel: "Likely",
	gapLabelBar: "Gap",
	ofTargetPct: "{{pct}}% of target",
	probabilityLabel: "{{pct}}% probability",
	priorityDeals: "Priority Deals",
	noPriorityDeals: "No priority deals at the moment.",
	noPriorityDealsHint: "Create opportunities or update existing deals.",
	daysInactive: "{{days}}d inactive",
	noCloseDate: "No close date",
	hotDealClose: "Hot deal — close now",
	highValueFocus: "High value — stay focused",
	openDeal: "Open deal",
	callActionTitle: "Call",
	followUpActionTitle: "Follow-up",
	aiWeeklyStrategy: "AI Weekly Strategy",
	loadingStrategy: "Loading strategy...",
	weekPriorities: "Week Priorities",
	actionsForToday: "Actions for Today",
	gapAnalysisTitle: "Gap Analysis",
	mainRiskTitle: "Main Risk",
	hiddenOpportunity: "Hidden Opportunity",
	callHotLeads: "Call Hot Leads",
	scheduleMeeting: "Schedule Meeting",
	sendFollowUp: "Send Follow-up",
	reactivateDealsAction: "Reactivate Deals",
	targets: "Targets",
	weeklyTargetsTitle: "Weekly Targets",
	revenueMetricLabel: "Revenue (€)",
	dealsClosedLabel: "Closed Deals",
	saveTargets: "Save Targets",
	targetsUpdated: "Weekly targets updated",
	conversionRatiosTitle: "Conversion Ratios",
	leadToMeeting: "Lead → Meeting (%)",
	meetingToProposal: "Meeting → Proposal (%)",
	proposalToDeal: "Proposal → Deal (%)",
	healthWeightsTitle: "Pipeline Health Weights",
	stalledWeightLabel: "Stalled Weight",
	missingDataWeightLabel: "Missing Data Weight",
	coverageWeightLabel: "Coverage Weight",
	exportCsv: "CSV",
	exportPdf: "PDF"
};
var crm_default$2 = {
	leads: "Leads",
	contacts: "Contacts",
	companies: "Companies",
	opportunities: "Opportunities",
	deals: "Deals",
	addLead: "Add Lead",
	addContact: "Add Contact",
	addCompany: "Add Company",
	addDeal: "Add Deal",
	editLead: "Edit Lead",
	editContact: "Edit Contact",
	editCompany: "Edit Company",
	editDeal: "Edit Deal",
	deleteLead: "Delete Lead",
	deleteContact: "Delete Contact",
	deleteCompany: "Delete Company",
	deleteDeal: "Delete Deal",
	leadName: "Lead Name",
	contactName: "Contact Name",
	companyName: "Company Name",
	dealName: "Deal Name",
	dealValue: "Deal Value",
	stage: "Stage",
	pipeline: "Pipeline",
	probability: "Probability",
	expectedCloseDate: "Expected Close Date",
	source: "Source",
	industry: "Industry",
	website: "Website",
	address: "Address",
	city: "City",
	country: "Country",
	tags: "Tags",
	assignedTo: "Assigned to",
	lastActivity: "Last Activity",
	timeline: "Timeline",
	activities: "Activities",
	tasks: "Tasks",
	proposals: "Proposals",
	invoices: "Invoices",
	files: "Files",
	customFields: "Custom Fields",
	kanbanView: "Kanban View",
	tableView: "Table View",
	listView: "List View",
	filters: "Filters",
	sortBy: "Sort by",
	groupBy: "Group by",
	noLeads: "No leads",
	noContacts: "No contacts",
	noCompanies: "No companies",
	noDeals: "No deals",
	convertToContact: "Convert to Contact",
	convertToDeal: "Convert to Deal",
	won: "Won",
	lost: "Lost",
	qualification: "Qualification",
	negotiation: "Negotiation",
	proposal: "Proposal",
	closing: "Closing",
	identification: "Identification",
	identificationDesc: "Personal and fiscal data.",
	entityType: "Entity Type",
	fullName: "Full Name",
	clientNumber: "Client #",
	nif: "Tax ID",
	enterNif: "Enter Tax ID...",
	commercialName: "Commercial Name",
	commercialNamePlaceholder: "Trade name or brand",
	mainEmail: "Main Email",
	mobile: "Mobile",
	hasWhatsapp: "Has WhatsApp",
	whatsappNumber: "WhatsApp Number",
	addressSection: "Address",
	addressDesc: "Client address and location.",
	streetAddress: "Address",
	streetAddressPlaceholder: "Street, number, floor...",
	locality: "City",
	localityPlaceholder: "City or town",
	postalCode: "Postal Code",
	postalCodePlaceholder: "00000",
	fiscalAddress: "Fiscal Address",
	notesObservations: "Notes & Observations",
	notesDesc: "Internal notes and client context.",
	notesPlaceholder: "Add notes, context or important observations about this client...",
	professionalProfile: "Professional Profile (ENI)",
	professionalProfileDesc: "Professional info for the ENI activity.",
	caeCode: "CAE Code",
	caePlaceholder: "Economic activity code",
	caeDescription: "CAE Description",
	caeDescPlaceholder: "Activity description",
	businessArea: "Business Area",
	fiscalRegime: "Fiscal Regime",
	activityStart: "Activity Start",
	clientTypes: "Client Types",
	commercialProfile: "Commercial Profile",
	commercialProfileDesc: "Commercial data and client status.",
	clientLabel: "Client",
	clientStatus: "Client Status",
	clientSince: "Client Since",
	priceTier: "Price Tier",
	noPriceTier: "No tier",
	leadSource: "Lead Source",
	financial: "Financial & Payments",
	financialDesc: "Payment conditions and credit.",
	paymentConditions: "Payment Conditions",
	paymentMethod: "Payment Method",
	creditLimit: "Credit Limit",
	creditActiveLabel: "Credit Active",
	documents: "Documents",
	documentsDesc: "Contracts, agreements and receipts.",
	addDocument: "Add Document",
	documentType: "Document Type",
	selectType: "Select type",
	notesAboutDoc: "Notes about the document...",
	aiInsights: "AI & Insights",
	aiInsightsDesc: "Automatic analysis and smart suggestions.",
	generateInsights: "Generate Insights",
	generatingInsights: "Analyzing...",
	aiSummary: "AI Summary",
	nextSuggestedAction: "Next Suggested Action",
	identifiedType: "Identified type:",
	lastAnalysis: "Last analysis:",
	clickGenerateInsights: "Click \"Generate Insights\" for AI analysis and suggestions.",
	conversion: "conversion",
	temperatureHot: "Hot",
	temperatureWarm: "Warm",
	temperatureCold: "Cold",
	entityConsumidorFinal: "Final Consumer",
	entityEni: "Sole Proprietor (ENI)",
	entityEmpresa: "Company (Ltd/Corp)",
	statusAtivo: "Active",
	statusInativo: "Inactive",
	statusSemCompras: "No recent purchases",
	col_lead: "Lead",
	col_email: "Email",
	col_phone: "Phone",
	col_externalEmail: "External Email",
	col_fax: "Fax",
	col_source: "Source",
	col_status: "Status",
	col_leadType: "Type",
	col_tags: "Tags",
	col_company: "Company",
	col_companyStatus: "Company Status",
	col_address: "Address",
	col_city: "City",
	col_county: "County",
	col_parish: "Parish",
	col_region: "Region",
	col_postalCode: "Postal Code",
	col_latitude: "Latitude",
	col_longitude: "Longitude",
	col_temperature: "Temperature",
	col_temperatureDesc: "AI Classification",
	col_score: "Score",
	col_scoreDesc: "Score 0-100",
	col_aiLeadType: "AI Lead Type",
	col_nextAction: "Next Action",
	col_insight: "AI Insight",
	col_lastAnalysis: "Last Analysis",
	col_sla: "SLA",
	col_slaDesc: "Time since last contact",
	col_estimatedValue: "Est. Value €",
	col_conversionProb: "Prob. %",
	col_automation: "Automation",
	col_assignedTo: "Assigned To",
	col_lastContact: "Last Contact",
	col_businessCategory: "Business Category",
	col_services: "Services",
	col_taxId: "Tax ID",
	col_foundingDate: "Founding Date",
	col_capitalSocial: "Share Capital",
	col_legalNature: "Legal Nature",
	col_caeCodes: "CAE Codes",
	col_caeDescription: "CAE Description",
	col_website: "Website",
	col_linkedin: "LinkedIn",
	col_facebook: "Facebook",
	col_instagram: "Instagram",
	col_twitter: "Twitter/X",
	col_googlePlaceId: "Google Place ID",
	col_rating: "Rating",
	col_reviewsCount: "Reviews",
	col_priceLevel: "Price Level",
	col_instagramId: "Instagram ID",
	col_whatsappId: "WhatsApp ID",
	col_externalUsername: "External Username",
	col_createdAt: "Created At",
	col_updatedAt: "Updated At",
	col_contact: "Contact",
	col_clientNumber: "Client #",
	col_jobTitle: "Job Title",
	col_type: "Type",
	col_typeDesc: "Decision-maker/Influencer/etc",
	col_notes: "Notes",
	col_abcCategory: "ABC Category",
	col_clientStatus: "Client Status",
	col_industry: "Industry",
	col_size: "Size",
	col_employeeCount: "Employees",
	col_annualRevenue: "Revenue",
	col_googleRating: "Google Rating",
	col_contactsCount: "Contacts",
	col_contactsCountDesc: "Associated contacts",
	col_opportunitiesCount: "Opportunities",
	col_opportunitiesCountDesc: "Associated opportunities",
	col_socialPresence: "Social Media",
	filterTemperature: "Temperature",
	filterStatus: "Status",
	filterActivity: "Activity",
	filterSmartFilters: "Smart Filters",
	filterHot: "Hot",
	filterWarm: "Warm",
	filterCold: "Cold",
	filterNew: "New",
	filterContacted: "Contacted",
	filterQualified: "Qualified",
	filterInProposal: "In Proposal",
	filterLost: "Lost",
	filterWaitingReply: "Waiting for reply",
	filterNoReply48h: "No reply +48h",
	filterActiveConversation: "Active conversation",
	filterMaxPriority: "🔥 Max priority",
	filterReadyToConvert: "✅ Ready to convert",
	filterNurture: "🌱 Nurture",
	filterAtRisk: "⚠️ At risk",
	filterActiveClients: "Active Clients",
	filterProspects: "Prospects",
	filterLeads: "Leads",
	filterInactive: "Inactive",
	filterSizeMicro: "Micro (1-9)",
	filterSizeSmall: "Small (10-49)",
	filterSizeMedium: "Medium (50-249)",
	filterSizeLarge: "Large (250+)",
	filterIndTech: "Technology",
	filterIndServices: "Services",
	filterIndRetail: "Retail",
	filterIndManufacturing: "Manufacturing",
	filterIndOther: "Other",
	filterRecentContact: "Recently contacted",
	filterNoContact30d: "No contact +30 days",
	filterNeverContacted: "Never contacted",
	filterSize: "Size",
	filterIndustry: "Industry",
	tabLeads: "Leads",
	tabSmartLists: "Smart Lists",
	tabAutomations: "Automations",
	tabImport: "Import",
	tabCompanies: "Companies",
	tabBulkActions: "Bulk Actions",
	sortNewest: "Newest",
	sortOldest: "Oldest",
	sortOldestFem: "Oldest",
	sortHighestScore: "Highest score",
	sortLowestScore: "Lowest score",
	sortHighestValue: "Highest value",
	sortLastContact: "Last contact",
	sortNameAsc: "Name (A-Z)",
	sortNameDesc: "Name (Z-A)",
	sortCompanyAsc: "Company (A-Z)",
	sortHotFirst: "Hottest first",
	sortColdFirst: "Coldest first",
	sortHighestRevenue: "Highest revenue",
	"import": "Import",
	newLead: "New Lead",
	refresh: "Refresh",
	searchLeads: "Search leads...",
	searchCompanies: "Search companies...",
	searchContacts: "Search contacts...",
	searchOpportunities: "Search opportunities...",
	selected: "selected",
	selectedFem: "selected",
	analyzeAI: "Analyze with AI",
	analyzeLinkedIn: "Analyze LinkedIn",
	"export": "Export",
	"delete": "Delete",
	sendMessage: "Send message",
	createOpportunity: "Create opportunity",
	activateAutomation: "Activate automation",
	archive: "Archive",
	newCompany: "New Company",
	newContact: "New contact",
	newOpportunity: "New Opportunity",
	noLeadsYet: "No leads yet",
	noLeadsDesc: "When leads come in, AI will organize them for you",
	noCompaniesYet: "No companies yet",
	noCompaniesDesc: "When companies come in, AI will organize them for you",
	noContactsYet: "No contacts yet",
	noContactsDesc: "When contacts come in, AI will organize them for you",
	noOpportunitiesFound: "No opportunities found",
	show: "Show",
	perPage: "per page",
	totalLeads: "{{count}} lead total",
	totalLeads_plural: "{{count}} leads total",
	totalCompanies: "{{count}} company total",
	totalCompanies_plural: "{{count}} companies total",
	totalContactsLabel: "contacts",
	pageOf: "Page {{current}} of {{total}}",
	leadsDeleted: "{{count}} lead(s) deleted",
	errorDeletingLeads: "Error deleting leads",
	leadAnalyzed: "Lead analyzed successfully",
	rateLimitReached: "Rate limit reached. Try again in a few minutes.",
	aiCreditsExhausted: "AI credits exhausted. Add more credits to continue.",
	errorAnalyzing: "Error analyzing lead",
	analyzingLeads: "Analyzing {{count}} leads...",
	leadsAnalyzed: "{{successful}} leads analyzed successfully",
	leadsAnalyzedWithFailures: "{{successful}} leads analyzed, {{failed}} failed",
	errorBulkAnalyze: "Error analyzing leads in bulk",
	noLinkedInUrl: "No selected lead has a LinkedIn URL",
	analyzingLinkedIn: "Analyzing LinkedIn for {{count}} leads...",
	linkedInAnalyzed: "{{successful}} leads analyzed",
	linkedInAnalyzedWithFailures: "{{successful}} leads analyzed, {{failed}} failed",
	errorLinkedInBulk: "Error analyzing LinkedIn in bulk",
	exportComplete: "Export complete",
	companyAnalyzed: "Company analyzed",
	errorAnalyzingCompany: "Error analyzing",
	analyzingCompanies: "Analyzing {{count}}...",
	companiesAnalyzed: "{{successful}} analyzed",
	companiesDeleting: "Deleting {{count}} companies...",
	companiesDeleted: "{{count}} company(ies) deleted",
	errorDeletingCompanies: "Error deleting companies",
	noLinkedInUrlCompanies: "No selected company has a LinkedIn URL",
	contactAnalyzed: "Contact analyzed",
	errorAnalyzingContact: "Error analyzing",
	contactsUpdated: "{{count}} contacts updated",
	importContacts: "Import contacts",
	importCSV: "Import CSV",
	exportCSV: "Export CSV",
	kpiLeadsToday: "Leads Today",
	kpiLeadsTodayDesc: "New leads received",
	kpiHotLeads: "Hot Leads",
	kpiHotLeadsDesc: "Ready to convert",
	kpiNoResponse24h: "No Response >24h",
	kpiNoResponse24hDesc: "Need attention",
	kpiAvgTime: "Avg. Time",
	kpiAvgTimeDesc: "Average response",
	kpiConversions: "Conversions",
	kpiConversionsDesc: "This week",
	kpiPipeline: "Pipeline",
	kpiPipelineDesc: "Total value",
	kpiTotalContacts: "Total Contacts",
	kpiTotalContactsDesc: "Contact base",
	kpiHotContacts: "Hot Contacts",
	kpiHotContactsDesc: "Ready for action",
	kpiNoResponseContacts: "No Response >24h",
	kpiNoResponseContactsDesc: "Need attention",
	kpiAvgScore: "Avg. Score",
	kpiAvgScoreDesc: "Base quality",
	kpiDecisionMakers: "Decision-makers",
	kpiDecisionMakersDesc: "Key contacts",
	kpiContactsPipeline: "Pipeline",
	kpiContactsPipelineDesc: "Estimated value",
	kpiTotalCompanies: "Total Companies",
	kpiTotalCompaniesDesc: "Company base",
	kpiHotCompanies: "Hot Companies",
	kpiHotCompaniesDesc: "Ready for action",
	kpiNoResponseCompanies: "No Response >24h",
	kpiNoResponseCompaniesDesc: "Need attention",
	kpiClients: "Clients",
	kpiClientsDesc: "Active companies",
	kpiProspects: "Prospects",
	kpiProspectsDesc: "Opportunities",
	kpiCompaniesPipeline: "Pipeline",
	kpiCompaniesPipelineDesc: "Estimated value",
	contactsTitle: "Contacts",
	contactsTooltip: "Contact database with integrated AI analysis",
	smartFilterHotLeads: "Hot Leads",
	smartFilterNoResponse: "No Response",
	smartFilterHighIntent: "High Intent",
	smartFilterAutomation: "With Automation",
	smartFilterToday: "Today",
	smartFilterThisWeek: "This Week",
	smartFiltersLabel: "Quick filters:",
	allStatus: "All Status",
	statusNew: "New",
	statusInProgress: "In Contact",
	statusQualified: "Qualified",
	allTemperatures: "All",
	allChannels: "All Channels",
	channelEmail: "Email",
	channelWhatsapp: "WhatsApp",
	channelInstagram: "Instagram",
	channelForm: "Form",
	advancedColumns: "Advanced Columns",
	clearFilters: "Clear ({{count}})",
	statusNewLabel: "New",
	statusInProgressLabel: "In contact",
	statusQualifiedLabel: "Qualified",
	tempTooltip: "Automatic classification based on lead intent",
	scoreTooltip: "Automatically calculated score (0-100)",
	nextActionTooltip: "What makes most sense now:",
	insightTooltip: "Quick summary to decide without opening the lead:",
	actionReplyManual: "Reply manually",
	actionSendTemplate: "Send template",
	actionCreateOpportunity: "Create opportunity",
	actionActivateAutomation: "Activate automation",
	actionArchive: "Archive",
	actionFollowUp: "Follow-up",
	automationActive: "Active",
	now: "Now",
	analyzeWithAI: "Analyze with AI",
	importLeads: "Import leads",
	smartListsTitle: "Smart Lists",
	smartListsWIP: "Feature in development",
	importLeadsTitle: "Import Leads",
	importLeadsWIP: "Feature in development",
	deleteLeadsTitle: "Delete {{count}} lead(s)?",
	deleteLeadsDesc: "This action cannot be undone. Selected leads and all associated conversations will be permanently deleted.",
	cancel: "Cancel",
	deleting: "Deleting...",
	deleteCompaniesTitle: "Delete {{count}} company(ies)?",
	deleteCompaniesDesc: "This action cannot be undone.",
	importCompanies: "Import companies",
	opportunitiesTitle: "Opportunities",
	opportunitiesDesc: "Manage your sales pipeline",
	pipelineSettings: "Pipeline",
	loadingOpportunities: "Loading opportunities...",
	noPipelineStages: "No pipeline stages",
	noPipelineStagesDesc: "Configure pipeline stages to start tracking opportunities.",
	configurePipeline: "Configure Pipeline",
	opportunityMoved: "Opportunity moved",
	errorMovingOpportunity: "Error moving opportunity",
	opportunityWon: "Opportunity marked as won! 🎉",
	opportunityLost: "Opportunity marked as lost",
	errorUpdatingOpportunity: "Error updating opportunity",
	opportunityDeleted: "Opportunity deleted",
	errorDeletingOpportunity: "Error deleting opportunity",
	createInvoiceTitle: "Create Invoice?",
	createInvoiceDesc: "The opportunity \"{{title}}\" was marked as won!",
	createInvoiceValue: "Value:",
	createInvoicePrompt: "Would you like to create an invoice for this deal?",
	laterButton: "Later",
	createInvoice: "Create Invoice",
	hotDeals: "Hot Deals",
	score: "Score",
	kanban: "Kanban",
	list: "List",
	allStatusFilter: "All",
	openFilter: "Open",
	wonFilter: "Won",
	lostFilter: "Lost",
	oppKpiPipelineValue: "Pipeline Value",
	oppKpiPipelineValueDesc: "Total open opportunities",
	oppKpiWeightedValue: "Weighted Value",
	oppKpiWeightedValueDesc: "Based on probability",
	oppKpiOpenOpps: "Open Opportunities",
	oppKpiOpenOppsDesc: "In progress",
	oppKpiConversionRate: "Conversion Rate",
	oppKpiConversionRateDesc: "Won / (Won + Lost)",
	oppKpiWon: "Won",
	oppKpiWonDesc: "Won opportunities",
	oppKpiLost: "Lost",
	oppKpiLostDesc: "Lost opportunities",
	oppKpiAvgDealSize: "Avg. Deal Size",
	oppKpiAvgDealSizeDesc: "Per won deal",
	oppKpiAvgCloseTime: "Avg. Close Time",
	oppKpiAvgCloseTimeDesc: "Days to close",
	pipelineActiveDeals: "Active Deals",
	pipelineTotalValue: "Pipeline Value",
	pipelineWeightedValue: "Weighted Value",
	pipelineWeightedSublabel: "by probability",
	pipelineAvgCycle: "Avg. Cycle",
	pipelineAvgCycleDays: "{{days}} days",
	pipelineConversionRate: "Conversion Rate",
	pipelineWonCount: "{{count}} won",
	oppTableOpportunity: "Opportunity",
	oppTableContact: "Contact",
	oppTableCompany: "Company",
	oppTableStage: "Stage",
	oppTableValue: "Value",
	oppTableProb: "Prob.",
	oppTableScore: "Score",
	oppTableCloseDate: "Close Date",
	oppTableHealth: "Health",
	oppTableStatus: "Status",
	oppTableViewDetails: "View details",
	oppTableMarkWon: "Mark as won",
	oppTableMarkLost: "Mark as lost",
	oppStatusWon: "Won",
	oppStatusLost: "Lost",
	oppStatusOpen: "Open",
	bulkEditSourceWebsite: "Website",
	bulkEditSourceReferral: "Referral",
	bulkEditSourceLinkedIn: "LinkedIn",
	bulkEditSourceColdCall: "Cold Call",
	bulkEditSourceEvent: "Event",
	bulkEditSourceOther: "Other",
	bulkEditStatusProspect: "Prospect",
	bulkEditStatusLead: "Lead",
	bulkEditStatusActive: "Active",
	bulkEditStatusChurned: "Churned",
	bulkEditStatusInactive: "Inactive",
	bulkEditClientStatus: "Client Status",
	smartListFieldName: "Name",
	smartListFieldEmail: "Email",
	smartListFieldIndustry: "Industry",
	smartListFieldPhone: "Phone",
	smartListFieldCity: "City",
	smartListFieldSource: "Source",
	smartListFieldTemperature: "Temperature",
	smartListFieldScore: "Score",
	smartListFieldRevenue: "Revenue",
	smartListFieldEmployees: "Employees",
	smartListFieldCreatedAt: "Created at",
	importExport: "Import / Export",
	kanbanAddOpportunity: "Add opportunity",
	kanbanTotalValue: "Total Value",
	kanbanWeighted: "Weighted",
	kanbanAvgDays: "Avg: {{days}} days",
	kanbanScore: "Score:",
	kanbanDragHere: "Drag opportunities here",
	kanbanNewDeal: "New Deal",
	kanbanNextAction: "Next Action:",
	kanbanSource: "Source",
	kanbanOwner: "Owner",
	kanbanDaysAgo: "{{days}}d",
	kanbanAddCalculation: "+ Add calculation",
	kanbanCalcSum: "Sum",
	kanbanCalcAvg: "Average",
	kanbanCalcMin: "Min",
	kanbanCalcMax: "Max",
	kanbanCalcCount: "Count",
	kanbanStageProgress: "Progress",
	sourceWebsite: "Website",
	sourceReferral: "Referral",
	sourceEmail: "Email",
	sourceSocial: "Social Media",
	sourcePhone: "Phone",
	sourceEvent: "Event",
	sourceAdvertising: "Advertising",
	sourcePartner: "Partner",
	sourceOther: "Other",
	oppDetailTitle: "Opportunity Details",
	oppDetailNotFound: "Opportunity not found",
	oppDetailBackToList: "Back to opportunities",
	oppDetailTabOverview: "Overview",
	oppDetailTabInsights: "AI Insights",
	oppDetailTabTasks: "Tasks",
	oppDetailTabNotes: "Notes",
	oppDetailAdvancedTo: "Advanced to: {{stage}}",
	oppDetailAdvanceError: "Error advancing stage",
	oppDetailTasksComingSoon: "Task management coming soon...",
	oppDetailNotesComingSoon: "Notes coming soon...",
	oppDetailActivity: "Activity",
	oppDetailAction: "Action: {{action}}",
	oppDetail_highlights: "Highlights",
	oppDetail_dealStage: "Stage",
	oppDetail_dealOwner: "Owner",
	oppDetail_dealValue: "Value",
	oppDetail_associatedCompany: "Company",
	oppDetail_ofRecords: "of",
	oppDetail_inStage: "in",
	oppDetail_communication: "Communication",
	oppDetail_noCommunication: "No communication recorded",
	oppDetail_lastContact: "Last Contact",
	oppDetail_dealInfo: "Deal Info",
	oppDetail_companyInfo: "Company Info",
	oppDetail_associations: "Associations",
	oppDetail_details: "Details",
	oppDetail_comments: "Comments",
	oppDetail_noComments: "No comments yet",
	oppDetail_noNotes: "No notes recorded",
	oppDetail_addNote: "Add note",
	oppDetail_saveNote: "Save",
	oppDetail_noteSaved: "Note saved",
	oppDetail_noTasks: "No tasks",
	oppDetail_addTask: "Add task",
	oppDetail_createTask: "Create",
	oppDetail_taskCreated: "Task created",
	oppDetail_taskTitlePlaceholder: "Task title...",
	oppDetail_overdue: "Overdue",
	oppDetail_completedTasks: "Completed",
	oppDetail_copyUrl: "Copy URL",
	oppDetail_copyId: "Copy ID",
	oppDetail_copiedUrl: "URL copied",
	oppDetail_copiedId: "ID copied",
	oppDetail_fieldUpdated: "Field updated",
	oppDetail_composeEmail: "Compose email",
	oppDetail_favorite: "Favorite",
	oppDetail_unfavorite: "Unfavorite",
	oppDetail_associatedCompanyTab: "Company",
	oppDetail_associatedPeopleTab: "People",
	oppDetail_callsTab: "Calls",
	oppDetail_showAllValues: "Show all values >",
	oppDetail_hideValues: "< Hide values",
	oppDetail_priorityLevel: "Priority Level",
	oppDetail_listsSection: "Lists",
	oppDetail_addToList: "Add to list",
	oppDetail_addToListSoon: "Feature coming soon",
	oppDetail_noLists: "This record has not been added to any lists",
	oppDetail_noDealValue: "No deal value",
	oppDetail_viewAll: "View all",
	oppDetail_allActivity: "All activity",
	oppDetail_noActivity: "No activities recorded",
	oppDetail_noAssociatedCompany: "No associated company",
	oppDetail_noAssociatedPeople: "No associated people",
	oppDetail_noCalls: "No calls recorded",
	oppDetail_logCall: "Log a call",
	oppDetail_logCallSoon: "Feature coming soon",
	oppDetail_currency: "Currency",
	companyTypeProspect: "Prospect",
	companyTypeClient: "Client",
	companyTypePartner: "Partner",
	companyTypeCompetitor: "Competitor",
	companyTypeVendor: "Vendor",
	companyTypeUnknown: "Unknown",
	actionScheduleMeeting: "Schedule meeting",
	actionResearch: "Research",
	insightQuickSummary: "Quick summary to decide:",
	tempAutoClassification: "Automatic classification based on intent",
	sidebarViews: "Views",
	sidebarFavorites: "Favorites",
	sidebarRecords: "Records",
	sidebarLists: "Lists",
	sidebarCreateView: "Create new view",
	sidebarAllLists: "All lists",
	sidebarSearchViews: "Search views...",
	sidebarDealsOverview: "Deals overview",
	sidebarAllDeals: "All Deals",
	sidebarNoFavorites: "No favorites yet",
	sidebarToggleFavorite: "Toggle favorite",
	sidebarViewSettings: "View settings",
	sidebarCompanies: "Companies",
	sidebarPeople: "People",
	sidebarDeals: "Deals",
	sidebarInvoices: "Invoices",
	sidebarDeleteView: "Delete view",
	sidebarEditView: "Edit view",
	sidebarSetDefault: "Set as default",
	sidebarDuplicate: "Duplicate",
	sidebarRenameView: "Rename",
	sidebarAddToFavorites: "Add to favorites",
	sidebarRemoveFavorite: "Remove from favorites",
	sidebarNoLists: "No lists yet",
	filterPillAdd: "Add filter",
	filterPillRemove: "Remove filter",
	sortedBy: "Sorted by",
	viewSettings: "View settings",
	viewSettingsRename: "Rename",
	exportExcel: "Export Excel",
	tableRowCount: "count",
	addColumn: "+ Add column",
	addCalculation: "+ Add calculation",
	sidebarNotifications: "Notifications",
	sidebarNotes: "Notes",
	sidebarEmails: "Emails",
	sidebarCalls: "Calls",
	sidebarReports: "Reports",
	sidebarAutomations: "Automations",
	sidebarSequences: "Sequences",
	sidebarWorkflows: "Workflows",
	quickActions: "Quick actions",
	inviteTeamMembers: "Invite team members",
	sidebarUsers: "Users",
	sidebarWorkspaces: "Workspaces",
	sidebarPartners: "Partners",
	commandPaletteSearch: "Search or type a command...",
	navigation: "Navigation",
	oppDetail_addTab: "+ Add tab",
	oppDetail_addTabSoon: "Custom tabs coming soon",
	oppDetail_addWidget: "+ Add widget",
	oppDetail_addWidgetSoon: "Custom widgets coming soon",
	oppDetail_documents: "Documents",
	oppDetail_noDocuments: "No documents",
	oppDetail_addSection: "+ Add section",
	oppDetail_addSectionSoon: "Custom sections coming soon",
	oppDetail_copyTitle: "Title copied",
	oppDetail_copiedTitle: "Title copied to clipboard",
	oppDetail_shareRecord: "Share record",
	oppDetail_expandView: "Expand view",
	oppDetail_expandViewSoon: "Expanded view coming soon",
	oppDetail_companyDomains: "Domains",
	oppDetail_companyCategories: "Categories",
	oppDetail_companyICP: "ICP",
	oppDetail_billingAdmin: "Billing admin",
	oppDetail_workspace: "Workspace",
	oppDetail_keyContact: "Key Contact",
	oppDetail_partner: "Partner",
	oppDetail_noRecordAssociated: "No {{type}} associated",
	oppDetail_associate: "+ Associate",
	oppDetail_commentsTab: "Comments",
	oppDetail_addComment: "Write a comment...",
	oppDetail_postComment: "Post",
	oppDetail_reply: "Reply",
	oppDetail_deleteComment: "Delete",
	oppDetail_deleteCommentConfirm: "Delete this comment?",
	oppDetail_editComment: "Edit",
	oppDetail_repliesCount: "{{count}} replies",
	oppDetail_mentionSearch: "Search team members...",
	oppDetail_commentPosted: "Comment posted",
	oppDetail_commentDeleted: "Comment deleted",
	oppLayout_configureLayout: "Configure layout",
	oppLayout_highlights: "Highlights",
	oppLayout_sidebar: "Sidebar",
	oppLayout_resetDefaults: "Reset to defaults",
	oppLayout_saved: "Layout saved",
	oppLayout_save: "Save",
	oppLayout_dealStage: "Deal Stage",
	oppLayout_dealOwner: "Deal Owner",
	oppLayout_associatedCompany: "Associated Company",
	oppLayout_documents: "Documents",
	oppLayout_dealValue: "Deal Value",
	oppLayout_dragToReorder: "Drag to reorder sections and toggle visibility",
	oppLayout_intelligence: "Intelligence",
	col_whatsapp: "WhatsApp",
	col_hasWhatsapp: "Has WhatsApp",
	col_commercialName: "Commercial Name",
	col_leadSource: "Lead Source",
	col_primaryContact: "Primary Contact",
	col_fiscalAddress: "Fiscal Address",
	col_lastPurchase: "Last Purchase",
	col_activityStart: "Activity Start",
	col_clientSince: "Client Since",
	col_clientTypes: "Client Type",
	col_entityType: "Entity Type",
	col_leadStatus: "Lifecycle Status",
	col_icpFit: "ICP Fit",
	col_icpFitDesc: "Score 0-100",
	col_engagement: "Engagement",
	col_engagementDesc: "Score 0-100",
	col_pare: "PARE",
	col_pareDesc: "Score 0-100",
	col_nextFollowup: "Next Follow-up",
	col_marketingOptIn: "Marketing Opt-in",
	col_fiscalRegime: "Fiscal Regime",
	col_businessArea: "Business Area",
	col_caeCode: "CAE Code",
	col_creditActive: "Credit Active",
	col_creditLimit: "Credit Limit €",
	col_paymentConditions: "Payment Conditions",
	col_paymentMethod: "Payment Method",
	col_averageTicket: "Avg. Ticket €",
	col_totalRevenue: "Total Revenue €",
	col_sales2023: "Sales 2023 €",
	col_sales2024: "Sales 2024 €",
	col_sales2025: "Sales 2025 €",
	col_sales2026: "Sales 2026 €",
	filterChurned: "Churned",
	filterCategoryABC: "ABC Category",
	filterCatA: "A - High value",
	filterCatB: "B - Medium value",
	filterCatC: "C - Low value",
	tabContacts: "Contacts",
	sortCompanyDesc: "Company (Z-A)",
	noLinkedInUrlContacts: "No selected contact has a LinkedIn URL",
	duplicates: "Duplicates",
	revenueIntelligence: "Revenue Intelligence",
	analyzingRevenueIntelligence: "Analyzing revenue intelligence...",
	revenueAnalyzed: "{{count}} company(ies) analyzed with Revenue Intelligence",
	errorRevenueAnalysis: "Error analyzing revenue",
	bulkEditTypeDecisionMaker: "Decision-maker",
	bulkEditTypeInfluencer: "Influencer",
	bulkEditTypeChampion: "Champion",
	bulkEditTypeBlocker: "Blocker",
	bulkEditTypeEndUser: "End User",
	bulkEditTypeUnknown: "Unknown",
	bulkEditTypeNurture: "Nurture",
	bulkEditPayTransfer: "Transfer",
	bulkEditPayCard: "Card",
	bulkEditPayCheck: "Check",
	bulkEditPayCash: "Cash",
	smartListFieldCompany: "Company",
	smartListFieldState: "Status",
	smartListFieldEstimatedValue: "Estimated Value",
	smartListFieldLastContact: "Last contact",
	viewLifecycle: "View Lifecycle",
	addressNumber: "Number",
	addressFloor: "Floor",
	region: "Region",
	birthDate: "Birth date"
};
var settings_default$2 = {
	title: "Settings",
	workspace: "Workspace",
	general: "General",
	channels: "Channels",
	crm: "CRM",
	templates: "Templates",
	automation: "Automation",
	experience: "Experience",
	security: "Security",
	integrations: "Integrations",
	billing: "Billing",
	workspaceName: "Workspace Name",
	workspaceLogo: "Workspace Logo",
	timezone: "Timezone",
	language: "Language",
	languageDescription: "Choose the interface language",
	currency: "Currency",
	dateFormat: "Date Format",
	notifications: "Notifications",
	emailNotifications: "Email Notifications",
	pushNotifications: "Push Notifications",
	roles: "Roles",
	members: "Members",
	inviteMember: "Invite Member",
	removeMember: "Remove Member",
	dangerZone: "Danger Zone",
	deleteWorkspace: "Delete Workspace",
	exportData: "Export Data",
	apiKeys: "API Keys",
	webhooks: "Webhooks",
	savedSuccessfully: "Saved successfully",
	saveFailed: "Failed to save",
	personal: "Personal",
	advanced: "Advanced",
	nav_profile: "Profile",
	nav_appearance: "Appearance",
	nav_notifications: "Notifications",
	nav_general: "General",
	nav_membersTeams: "Members & Teams",
	nav_channels: "Channels & Sources",
	nav_crmData: "CRM & Data",
	nav_templates: "Templates",
	nav_automationAI: "Automation & AI",
	nav_security: "Security",
	nav_integrations: "Integrations & API",
	nav_billing: "Plan & Billing",
	nav_extensions: "Extensions",
	nav_developer: "Developer",
	nav_callIntelligence: "Call Intelligence",
	profile_title: "Profile",
	profile_description: "Manage your personal details",
	profile_infoBanner: "Changes apply to all your workspaces",
	profile_picture: "Profile Picture",
	profile_pictureHint: "PNGs, JPEGs and GIFs under 10MB",
	profile_uploadNew: "Upload new image",
	profile_remove: "Remove",
	profile_firstName: "First Name",
	profile_lastName: "Last Name",
	profile_email: "Primary Email Address",
	profile_editEmail: "Edit",
	profile_timePreferences: "Time preferences",
	profile_timePreferencesDesc: "Manage your time preferences",
	profile_timezone: "Preferred Timezone",
	profile_weekStart: "Start week on",
	profile_monday: "Monday",
	profile_sunday: "Sunday",
	profile_saturday: "Saturday",
	profile_save: "Save Changes",
	profile_saving: "Saving...",
	profile_saved: "Profile updated successfully",
	profile_error: "Error updating profile",
	profile_logout: "Log Out",
	profile_logoutDesc: "Sign out of your account on this device",
	appearance_title: "Appearance",
	appearance_description: "Customize the interface and visual preferences",
	appearance_theme: "Theme",
	appearance_themeDesc: "Choose between light, dark or automatic",
	appearance_light: "Light",
	appearance_dark: "Dark",
	appearance_system: "System",
	appearance_language: "Language",
	appearance_languageDesc: "Choose the interface language",
	appearance_dateFormat: "Date Format",
	appearance_dateFormatDesc: "How dates are displayed",
	appearance_currency: "Currency",
	appearance_currencyDesc: "Default currency for monetary values",
	notifications_title: "Notifications",
	notifications_description: "Configure how you receive notifications",
	notifications_email: "Email Notifications",
	notifications_emailDesc: "Receive important notifications by email",
	notifications_push: "Push Notifications",
	notifications_pushDesc: "Receive push notifications in the browser",
	notifications_inApp: "In-App Notifications",
	notifications_inAppDesc: "Show notifications inside the application",
	notifications_newLeads: "New Leads",
	notifications_newLeadsDesc: "Notify when new leads are captured",
	notifications_dealUpdates: "Deal Updates",
	notifications_dealUpdatesDesc: "Notify when deals change stage",
	notifications_mentions: "Mentions",
	notifications_mentionsDesc: "Notify when you are mentioned in comments",
	nav_emailCalendar: "Email & Calendar",
	emailCalendar_title: "Email & Calendar Accounts",
	emailCalendar_description: "Manage and sync your email and calendar accounts",
	emailCalendar_connectedAccounts: "Connected accounts",
	emailCalendar_privacyNotice: "We take your privacy very seriously. Read our Privacy Policy.",
	emailCalendar_connectGoogle: "Connect Google",
	emailCalendar_connectMicrosoft: "Connect Microsoft",
	emailCalendar_connectIMAP: "Connect IMAP",
	emailCalendar_connectHostinger: "Connect Hostinger",
	emailCalendar_default: "Default",
	emailCalendar_inSync: "In Sync",
	emailCalendar_error: "Error",
	emailCalendar_pending: "Pending",
	emailCalendar_syncing: "Syncing",
	emailCalendar_setDefault: "Set as default",
	emailCalendar_disconnect: "Disconnect",
	emailCalendar_settings: "Settings",
	emailCalendar_emailCalendar: "Email, Calendar",
	emailCalendar_emailOnly: "Email",
	emailCalendar_signature: "Email signature",
	emailCalendar_signatureDesc: "Configure your default email signature",
	emailCalendar_watermark: "FastCRM watermark",
	emailCalendar_watermarkDesc: "Add \"Sent with FastCRM\" to the end of emails sent from this platform",
	emailCalendar_defaultAccount: "Default sending account",
	emailCalendar_defaultAccountDesc: "Choose which account is used when composing new emails",
	emailCalendar_noAccounts: "No accounts connected",
	emailCalendar_noAccountsDesc: "Connect an email account to start sending and receiving emails",
	searchPlaceholder: "Search settings...",
	noResults: "No results found",
	resultsFound: "{{count}} result found",
	resultsFound_plural: "{{count}} results found",
	noMatchingCategories: "No matching categories",
	callIntel_title: "Call Intelligence",
	callIntel_description: "Manage your call recording and AI analysis settings",
	callIntel_autoRecord: "Auto-record meetings",
	callIntel_autoRecordDesc: "Manage which meetings should be automatically recorded.",
	callIntel_external: "External meetings",
	callIntel_externalDesc: "Only meetings with external participants",
	callIntel_recommended: "Recommended",
	callIntel_allMeetings: "All meetings",
	callIntel_allMeetingsDesc: "Every meeting will be recorded",
	callIntel_none: "None",
	callIntel_noneDesc: "No meetings will be recorded",
	callIntel_transcription: "AI Transcription & Summary",
	callIntel_transcriptionToggle: "Auto-transcription",
	callIntel_transcriptionLang: "Transcription language",
	callIntel_aiSummary: "AI Summary",
	callIntel_aiSummaryToggle: "AI Meeting Summary",
	callIntel_aiSummaryDesc: "Automatically generate summaries with key topics and action items after each call.",
	callIntel_privacy: "Privacy & CRM",
	callIntel_consent: "Consent notification",
	callIntel_consentDesc: "Notify participants that the call is being recorded",
	callIntel_crmAutoLink: "Auto-link to CRM",
	callIntel_crmAutoLinkDesc: "Associate recordings with contacts and deals",
	callIntel_retention: "Recording retention",
	callIntel_retentionDays: "days",
	callIntel_insightsTemplate: "Default insights template",
	callIntel_insightsTemplateDesc: "The selected template will be automatically applied to your meetings.",
	callIntel_saved: "Call intelligence settings saved",
	nav_profilePermissions: "Profile Permissions",
	nav_profilePermissions_desc: "Choose which menus each sales role can see."
};
var landing_default$2 = {
	nav: {
		"features": "Features",
		"intelligence": "Intelligence",
		"pricing": "Pricing",
		"faq": "FAQ",
		"fastclub": "FastClub",
		"signIn": "Sign In",
		"careers": "Careers"
	},
	hero: {
		"badge": "Platform for Entrepreneurs",
		"title1": "See Your",
		"title2": "Revenue",
		"title3": "Before It Happens",
		"subtitle": "Health scores, deal intelligence, and smart automations — built into every object. Stop guessing. Start closing.",
		"startFree": "Start Free",
		"seeHow": "See how it works",
		"namePlaceholder": "Your name",
		"emailPlaceholder": "Your work email",
		"freeNote": "Free forever for up to 2 users · No credit card required",
		"dashboardTitle": "FastCRM — Dashboard",
		"activeLeads": "Active Leads",
		"inbox": "Inbox",
		"aiInsights": "AI Insights",
		"conversion": "Conversion",
		"salesPipeline": "Sales Pipeline",
		"new": "New",
		"qualified": "Qualified",
		"proposal": "Proposal",
		"close": "Close",
		"aiSuggestion": "AI Suggestion",
		"aiSuggestionText": "Lead \"Acme Corp\" has 87% conversion probability. Recommend follow-up today."
	},
	problem: {
		"badge": "The Problem",
		"title": "Sound familiar?",
		"subtitle": "Most CRMs store contacts. FastCRM tells you what to do with them.",
		"q1": "\"I don't know which deals will actually close.\"",
		"q2": "\"My forecast is a guess — not a strategy.\"",
		"q3": "\"I spend more time updating my CRM than selling.\"",
		"q4": "\"I need proposals and invoicing but don't want another tool.\""
	},
	solution: {
		"badge": "Platform",
		"title": "Everything you need to",
		"titleHighlight": "close more deals.",
		"subtitle": "Four pillars. One platform. Built for revenue teams that want structure without complexity.",
		"learnMore": "Learn more →",
		"pillar1Headline": "Your data, your structure.",
		"pillar1Name": "Flexible Object-Based CRM",
		"pillar1Desc": "Contacts, Companies, Deals as flexible objects. Custom fields, views, and pipelines that adapt to how you sell.",
		"pillar1F1": "Custom objects and fields that match your process",
		"pillar1F2": "Saved views and filters for every team member",
		"pillar1F3": "Multiple pipelines for different products or segments",
		"pillar2Headline": "Know what to do next.",
		"pillar2Name": "Revenue Intelligence Built In",
		"pillar2Desc": "Health scores, stage benchmarks, and deal insights — not just dashboards.",
		"pillar2F1": "Deal health scoring on every opportunity",
		"pillar2F2": "Stage benchmarks that flag stalled deals",
		"pillar2F3": "Win/loss analysis powered by your own data",
		"pillar3Headline": "From follow-up to full workflow.",
		"pillar3Name": "Automations That Scale",
		"pillar3Desc": "Start with simple reminders. Scale to complex, multi-step automations as your team grows.",
		"pillar3F1": "Trigger, condition, action — visual builder",
		"pillar3F2": "Pre-built templates for common workflows",
		"pillar3F3": "Smart suggestions based on deal patterns",
		"pillar4Headline": "Activate what you need.",
		"pillar4Name": "Extend with Marketplace",
		"pillar4Desc": "Official extensions for proposals, invoicing, and B2B revenue. One click to activate, zero friction.",
		"pillar4F1": "Curated extension packs and bundles",
		"pillar4F2": "One-click activation with instant provisioning",
		"pillar4F3": "Extensions follow your CRM design — no \"bolted-on\" feel"
	},
	comparison: {
		"badge": "Intelligence",
		"title": "Why",
		"titleHighlight": "FastCRM?",
		"subtitle": "Revenue intelligence, not revenue guessing.",
		"vsSpreadsheets": "vs Spreadsheets",
		"vsSpreadsheetsP": "No health scores. No automation. No intelligence.",
		"vsSpreadsheetsS": "FastCRM gives every deal a score and every stage a benchmark.",
		"vsTraditional": "vs Traditional CRMs",
		"vsTraditionalP": "They store contacts. They don't tell you what to do.",
		"vsTraditionalS": "FastCRM surfaces insights — not just dashboards.",
		"vsEnterprise": "vs Enterprise Platforms",
		"vsEnterpriseP": "6-month onboarding. Modules you'll never use. Bloat.",
		"vsEnterpriseS": "FastCRM: set up in minutes, extend only what you need."
	},
	architecture: {
		"badge": "Built For",
		"title": "Built for",
		"titleHighlight": "SaaS teams that sell.",
		"subtitle": "From first deal to revenue operations. FastCRM adapts to your stage.",
		"founder": "SaaS Founder",
		"founderSub": "Building your first structured sales process",
		"founderB1": "Set up your pipeline in minutes — not days",
		"founderB2": "Health scores on every deal from day one",
		"founderB3": "Automated follow-ups so nothing slips",
		"founderB4": "Start free. Upgrade when revenue grows.",
		"team": "Small Sales Team",
		"teamSub": "5-15 people, ready for real pipeline visibility",
		"teamB1": "Multi-pipeline for different products or segments",
		"teamB2": "Stage benchmarks that flag stalled deals",
		"teamB3": "Shared inbox with unified customer timeline",
		"teamB4": "Proposals & invoicing without switching tools",
		"growing": "Growing SaaS",
		"growingSub": "Revenue operations that need intelligence at scale",
		"growingB1": "Forecasting powered by your actual data",
		"growingB2": "Custom automations with full audit trail",
		"growingB3": "API access for your tech stack integrations",
		"growingB4": "Advanced roles and workspace controls"
	},
	positioning: {
		"badge": "Built For",
		"title": "Not for everyone.",
		"subtitle": "FastCRM is for SaaS teams that care about revenue clarity — not contact storage.",
		"founders": "SaaS Founders",
		"foundersDesc": "Building their first structured sales motion with real intelligence",
		"teams": "Growing Sales Teams",
		"teamsDesc": "Moving beyond spreadsheets to pipeline visibility and deal insights",
		"leaders": "Revenue Leaders",
		"leadersDesc": "Scaling revenue operations with forecasting, automations, and data"
	},
	pricing: {
		"badge": "Pricing",
		"title": "Simple, transparent pricing.",
		"subtitle": "Start free. Scale as you grow. No surprises.",
		"starter": "Starter",
		"starterSub": "For getting started",
		"growth": "Growth",
		"growthSub": "For growing teams",
		"scale": "Scale",
		"scaleSub": "For scaling companies",
		"mostPopular": "Most popular",
		"enterprise": "Enterprise",
		"startFree": "Start Free",
		"startFreeUpgrade": "Start Free, Upgrade Later",
		"extendBundles": "Extend with bundles",
		"extendBundlesSub": "Pre-configured extension packs. Save vs buying individually.",
		"perMonth": "/mo",
		"save": "Save {{percent}}%",
		"f_users_1_3": "1-3 users",
		"f_crm_core": "CRM core (Objects + Inbox)",
		"f_basic_health": "Basic health score",
		"f_1_pipeline": "1 pipeline",
		"f_3_automations": "3 automations",
		"f_500_emails": "500 emails/month",
		"f_10_users": "Up to 10 users",
		"f_multi_pipeline": "Multi-pipeline",
		"f_stage_benchmarks": "Stage benchmarks",
		"f_adv_automation": "Advanced automation templates",
		"f_marketplace": "Marketplace active",
		"f_ai_suggestions": "AI suggestions & insights",
		"f_500_ai": "500 AI calls/month",
		"f_5000_emails": "5,000 emails/month",
		"f_unlimited_users": "Unlimited users",
		"f_adv_intelligence": "Advanced Intelligence",
		"f_adv_automations": "Advanced automations",
		"f_api_access": "API access",
		"f_adv_roles": "Advanced roles",
		"f_priority_support": "Priority support",
		"f_white_label": "White-label branding",
		"f_5000_ai": "5,000 AI calls/month"
	},
	fastclub: {
		"badge": "Private Capital Circle",
		"title": "The private circle of the",
		"titleHighlight": "FastCRM ecosystem.",
		"subtitle": "A restricted environment where entrepreneurs, investors, and strategic decision-makers align opportunities with method, control, and real metrics.",
		"validatedAccess": "Validated Access",
		"validatedAccessDesc": "Entry subject to strategic evaluation and sector limitation.",
		"objectiveMatching": "Objective Matching",
		"objectiveMatchingDesc": "Connections based on real criteria, not volume.",
		"totalConfidentiality": "Total Confidentiality",
		"totalConfidentialityDesc": "Protected data, traceable interactions, no public exposure.",
		"cta": "Discover the Private Capital Circle",
		"ctaNote": "Access exclusively by invitation or validated application."
	},
	finalCta: {
		"title": "See your revenue clearly.",
		"subtitle": "Start free. No credit card required. Your first deal insight in under 2 minutes.",
		"cta": "Start Free",
		"emailPlaceholder": "Your work email"
	},
	faq: {
		"badge": "FAQ",
		"title": "Frequently Asked Questions",
		"subtitle": "Everything you need to know before getting started.",
		"q1": "What's included in the free plan?",
		"a1": "The Starter plan includes CRM core with objects, contacts, companies, and deals. You get 1 pipeline, basic health scores, 3 automations, and a shared inbox. Up to 3 users — perfect to get started and see if FastCRM is right for you.",
		"q2": "How do extensions work?",
		"a2": "Extensions are official add-ons that expand FastCRM's capabilities. Things like Proposals, Invoicing, B2B Client Portal. You can activate them individually or as bundles (which come with a discount). All extensions include a 14-day free trial.",
		"q3": "What's the difference between extensions and bundles?",
		"a3": "Extensions are individual feature packs (e.g., Proposals Pack at €19/mo). Bundles group related extensions at a discount — for example, the SMB Revenue Bundle includes Proposals + Finance for €29/mo instead of €38/mo.",
		"q4": "Can I switch plans anytime?",
		"a4": "Yes. Upgrade instantly, downgrade at the end of your billing period. No lock-in contracts. You can also start with Starter (free) and upgrade when your team is ready.",
		"q5": "How is FastCRM different from traditional CRMs?",
		"a5": "Traditional CRMs store contacts. FastCRM tells you what to do with them. Every deal gets a health score, every stage has benchmarks, and the system surfaces actionable insights — not just dashboards.",
		"q6": "Do I need technical knowledge to use FastCRM?",
		"a6": "No. FastCRM is designed for sales teams and founders, not developers. The interface is intuitive, onboarding is conversational, and intelligence is built in. No code required.",
		"q7": "Is my data secure?",
		"a7": "Yes. We implement row-level security on every table, workspace isolation, encrypted sensitive data, and robust authentication. The platform is regularly audited.",
		"q8": "Can I integrate with tools I already use?",
		"a8": "FastCRM integrates natively with Stripe, WhatsApp Business, Instagram, email providers (SMTP/Zoho), and more. The Scale plan includes API access for custom integrations."
	},
	testimonials: {
		"badge": "Social Proof",
		"title": "Teams already accelerating revenue",
		"subtitle": "See how companies like yours transformed their pipeline with FastCRM.",
		"t1Quote": "FastCRM completely changed how we manage our pipeline. In 2 weeks, we had full visibility.",
		"t1Name": "Ana Rodrigues",
		"t1Title": "Head of Sales",
		"t1Company": "TechFlow",
		"t2Quote": "Finally a CRM that tells us what to do, not just where to store contacts. Health scores are a game-changer.",
		"t2Name": "Miguel Santos",
		"t2Title": "Co-Founder",
		"t2Company": "ScaleUp.io",
		"t3Quote": "We went from spreadsheets to revenue intelligence in less than an hour. The team adopted it immediately.",
		"t3Name": "Sofia Costa",
		"t3Title": "Revenue Operations",
		"t3Company": "DataBridge",
		"trustedBy": "Companies that trust FastCRM"
	},
	footer: {
		"tagline": "Revenue Intelligence Platform",
		"privacy": "Privacy",
		"terms": "Terms",
		"gdpr": "GDPR",
		"allRightsReserved": "All rights reserved."
	},
	integrations: {
		"badge": "INTEGRATIONS",
		"title": "Connect to everything",
		"subtitle": "FastCRM natively integrates with the tools you already use. Payments, communication, marketing and productivity — all in one place."
	}
};
var inbox_default$2 = {
	title: "Inbox",
	compose: "Compose",
	reply: "Reply",
	forward: "Forward",
	archive: "Archive",
	markAsRead: "Mark as read",
	markAsUnread: "Mark as unread",
	"delete": "Delete",
	subject: "Subject",
	to: "To",
	from: "From",
	cc: "Cc",
	bcc: "Bcc",
	send: "Send",
	draft: "Draft",
	drafts: "Drafts",
	sent: "Sent",
	trash: "Trash",
	noMessages: "No messages",
	attachment: "Attachment",
	attachments: "Attachments"
};
var automations_default$2 = {
	title: "Automations",
	createRule: "Create Rule",
	editRule: "Edit Rule",
	trigger: "Trigger",
	condition: "Condition",
	action: "Action",
	active: "Active",
	inactive: "Inactive",
	noRules: "No automation rules",
	suggestions: "Suggestions",
	templates: "Templates",
	testRule: "Test Rule",
	runHistory: "Run History",
	lastRun: "Last Run",
	runsToday: "Runs Today",
	successRate: "Success Rate"
};
var intelligence_default$2 = {
	title: "Intelligence",
	healthScore: "Health Score",
	forecast: "Forecast",
	forecastConfidence: "Forecast Confidence",
	dealHealth: "Deal Health",
	stageAnalysis: "Stage Analysis",
	benchmarks: "Benchmarks",
	atRisk: "At Risk",
	healthy: "Healthy",
	watch: "Watch",
	critical: "Critical",
	pipelineHealth: "Pipeline Health",
	revenueIntelligence: "Revenue Intelligence",
	multiPipeline: "Multi-Pipeline",
	comparison: "Comparison",
	insights: "Insights",
	noInsights: "No insights available"
};
var invoices_default$2 = {
	title: "Invoices",
	createInvoice: "Create Invoice",
	editInvoice: "Edit Invoice",
	invoiceNumber: "Invoice Number",
	issueDate: "Issue Date",
	dueDate: "Due Date",
	paid: "Paid",
	unpaid: "Unpaid",
	overdue: "Overdue",
	draft: "Draft",
	sent: "Sent",
	total: "Total",
	subtotal: "Subtotal",
	tax: "Tax",
	vat: "VAT",
	vatIncluded: "incl. VAT",
	vatExcluded: "+ VAT ({{rate}}%)",
	discount: "Discount",
	items: "Items",
	addItem: "Add Item",
	sendInvoice: "Send Invoice",
	downloadPdf: "Download PDF",
	markAsPaid: "Mark as Paid",
	statusDraft: "Draft",
	statusSent: "Sent",
	statusPaid: "Paid",
	statusPartiallyPaid: "Partially Paid",
	statusOverdue: "Overdue",
	statusCancelled: "Cancelled",
	tabInvoices: "Invoices",
	tabRecurring: "Recurring",
	tabFiscal: "Fiscal",
	tabSaft: "SAF-T",
	tabSettings: "Settings",
	sortNewest: "Newest",
	sortOldest: "Oldest",
	sortHighestValue: "Highest value",
	sortLowestValue: "Lowest value",
	sortDueSoon: "Due soon",
	sortNumberAsc: "Number (A-Z)",
	filterStatus: "Status",
	filterValue: "Value",
	filterPeriod: "Period",
	filterSmart: "Smart Filters",
	valueHigh: "High (>€5,000)",
	valueMedium: "Medium (€1,000-5,000)",
	valueLow: "Low (<€1,000)",
	timingToday: "Today",
	timingWeek: "This week",
	timingMonth: "This month",
	timingQuarter: "This quarter",
	dueSoon7: "Due in 7 days",
	highValuePending: "High value pending",
	recurringClients: "Recurring clients",
	colNumber: "Number",
	colClient: "Client",
	colIssueDate: "Issue Date",
	colDueDate: "Due Date",
	colTotal: "Total",
	colPending: "Pending",
	colStatus: "Status",
	viewDetails: "View details",
	markAsSent: "Mark as sent",
	deleteInvoice: "Delete",
	confirmDelete: "Are you sure you want to delete this invoice?",
	noInvoices: "No invoices",
	noInvoicesDesc: "Create your first invoice to start managing payments.",
	createFirstInvoice: "Create Invoice",
	selectedCount_one: "{{count}} selected",
	selectedCount_other: "{{count}} selected",
	"export": "Export",
	show: "Show",
	perPage: "per page",
	pageOf: "Page {{current}} of {{total}}",
	searchInvoices: "Search invoices...",
	newInvoice: "New Invoice",
	kpiDraft: "Draft",
	kpiSent: "Sent",
	kpiPaid: "Paid",
	kpiOverdue: "Overdue",
	kpiPartiallyPaid: "Partially Paid",
	invoicesExported: "{{count}} invoices exported",
	csvNumber: "Number",
	csvClient: "Client",
	csvEmail: "Email",
	csvIssueDate: "Issue Date",
	csvDueDate: "Due Date",
	csvTotal: "Total",
	csvStatus: "Status",
	bulkSend: "Send",
	bulkMarkPaid: "Mark as paid",
	bulkSent: "{{count}} invoices sent",
	bulkPaid: "{{count}} invoices marked as paid",
	noDraftToSend: "No draft invoices selected",
	noInvoicesToPay: "No sent/overdue invoices selected",
	registerPayment: "Register Payment",
	remainingAmount: "Remaining balance",
	paymentAmount: "Amount",
	fullPayment: "Full Payment",
	paymentDate: "Payment Date",
	paymentMethod: "Payment Method",
	selectMethod: "Select method...",
	methodTransfer: "Bank Transfer",
	methodMBWay: "MB WAY",
	methodMultibanco: "Multibanco",
	methodCash: "Cash",
	methodCheck: "Check",
	methodCard: "Card",
	methodOther: "Other",
	paymentReference: "Reference",
	referencePlaceholder: "Receipt number...",
	paymentNotes: "Notes",
	notesPlaceholder: "Optional notes...",
	cancel: "Cancel",
	confirmPayment: "Confirm Payment",
	paymentRegistered: "Payment registered successfully",
	paymentError: "Error registering payment",
	paymentsHistory: "Payment History",
	paymentProgress: "Payment Progress",
	totalPaidLabel: "Paid",
	remainingLabel: "Remaining",
	noPayments: "No payments recorded"
};
var products_default$2 = {
	title: "Products",
	addProduct: "Add Product",
	editProduct: "Edit Product",
	productName: "Product Name",
	category: "Category",
	categories: "Categories",
	sku: "SKU",
	stock: "Stock",
	price: "Price",
	cost: "Cost",
	margin: "Margin",
	active: "Active",
	inactive: "Inactive",
	noProducts: "No products",
	variants: "Variants",
	images: "Images"
};
var auth_default$2 = {
	welcomeBack: "Welcome back",
	signInSubtitle: "Sign in to your account to continue",
	email: "Email address",
	emailPlaceholder: "you@company.com",
	password: "Password",
	forgotPassword: "Forgot password?",
	signIn: "Sign In",
	noAccount: "Don't have an account?",
	createAccount: "Create account",
	invalidCredentials: "Invalid email or password",
	welcomeBackSuccess: "Welcome back!",
	signUp: "Create Account",
	signUpSubtitle: "Create your account to get started",
	fullName: "Full name",
	confirmPassword: "Confirm password",
	alreadyHaveAccount: "Already have an account?",
	authHeroTitle: "Turn leads into customers",
	authHeroSubtitle: "with the smartest CRM",
	benefit1: "Simplified contact management",
	benefit2: "AI-powered sales automation",
	benefit3: "Real-time reports",
	benefit4: "WhatsApp and Email integrations",
	socialProof: "Over 500 companies already trust FastCRM",
	testimonial: "\"We increased sales by 40% in the first quarter. FastCRM revolutionized our sales operation.\"",
	testimonialAuthor: "— João Silva, CEO at TechStart",
	privacy: "Privacy",
	terms: "Terms"
};
var reports_default$2 = {
	sales_performance: "Sales Performance",
	sales_subtitle: "Full pipeline, conversion & revenue analysis",
	period: "Period",
	this_week: "This week",
	this_month: "This month",
	this_quarter: "This quarter",
	this_year: "This year",
	refresh: "Refresh",
	"export": "Export",
	pipeline_value: "Total Pipeline",
	won_revenue: "Won Revenue",
	win_rate: "Win Rate",
	avg_cycle: "Avg Cycle",
	proposal_conversion: "Proposal Conversion",
	mql_to_sql: "MQL → SQL",
	weekly_lead_flow: "Weekly Lead Flow",
	by_source: "by source",
	won_revenue_by_month: "Won Revenue by Month",
	last_12_months: "Last 12 months",
	arr_trend: "Revenue Trend",
	cumulative: "Cumulative",
	conversion_funnel: "Conversion Funnel",
	this_quarter_label: "This Quarter",
	last_quarter_label: "Last Quarter",
	vs_last_quarter: "vs last quarter",
	sales_velocity: "Sales Velocity",
	velocity_formula: "deals × avg value × win rate ÷ avg cycle",
	deals: "Deals",
	avg_value: "Avg Value",
	cycle_days: "Cycle (days)",
	velocity_per_day: "per day",
	top_performers: "Top Performers",
	deals_won: "deals won",
	no_data: "No data",
	source_analysis: "Source Analysis",
	lead_sources: "Lead sources",
	active_deals: "active deals",
	no_leads: "No leads in this period",
	no_opportunities: "No opportunities",
	loading: "Loading...",
	stage_duration_heatmap: "Stage Duration Heatmap",
	stage_duration_subtitle: "Average time deals spend in each pipeline stage",
	stage_avg_days: "avg",
	stage_deals_count: "deals",
	stage_expected: "Expected",
	stage_under_expected: "Under expected",
	stage_on_track: "On track",
	stage_over_expected: "Over expected",
	deal_forecast_chart: "Deal Forecast by Stage",
	deal_forecast_subtitle: "Projected revenue based on pipeline probability",
	deal_forecast_total: "Total Value",
	deal_forecast_weighted: "Weighted Value",
	deal_forecast_probability: "Probability",
	deal_forecast_total_weighted: "Total Weighted Pipeline",
	deal_forecast_deals: "deals"
};
var meetings_default$2 = {
	transcript_title: "Meeting Transcript",
	transcript_duration: "Duration",
	transcript_speakers: "speakers",
	transcript_sentiment: "Sentiment",
	transcript_sentimentPositive: "Positive",
	transcript_sentimentNegative: "Negative",
	transcript_sentimentNeutral: "Neutral",
	transcript_sentimentMixed: "Mixed",
	transcript_aiSummary: "AI Summary",
	transcript_keyMoments: "Key Moments",
	transcript_topics: "Topics",
	transcript_actionItems: "Action Items",
	transcript_search: "Search transcript...",
	transcript_filterAll: "All",
	transcript_filterSpeaker: "Speaker",
	transcript_showKeyOnly: "Key moments only",
	transcript_decision: "Decision",
	transcript_action_item: "Action",
	transcript_question: "Question",
	transcript_objection: "Objection",
	transcript_insight: "Insight",
	transcript_commitment: "Commitment",
	transcript_processing: "Processing",
	transcript_completed: "Completed",
	transcript_failed: "Failed",
	transcript_pending: "Pending",
	transcript_analyze: "Analyze with AI",
	transcript_reanalyze: "Re-analyze",
	transcript_noTranscript: "No recording found for this meeting.",
	transcript_noSegments: "No segments found.",
	transcript_assignee: "Assignee",
	transcript_dueDate: "Due date",
	transcript_confidence: "Confidence",
	transcript_host: "Host",
	transcript_client: "Client",
	transcript_attendee: "Attendee",
	transcript_exportPdf: "Export PDF",
	transcript_copyText: "Copy text",
	transcript_backToMeeting: "Back to meeting",
	transcript_statusLabel: "Status",
	transcript_keyMoment: "Key moment",
	transcript_viewTranscript: "View Transcript",
	recording_upload: "Upload Recording",
	recording_dropzone: "Drop your audio or video file here",
	recording_dropzoneHint: "MP3, WAV, WebM, OGG, MP4, QuickTime",
	recording_uploading: "Uploading recording...",
	recording_uploadSuccess: "Recording uploaded successfully",
	recording_uploadFailed: "Upload failed",
	recording_maxSize: "Max file size: 500MB",
	recording_invalidType: "Invalid file type",
	recording_crmLinks: "Linked CRM Entities",
	recording_linkedContact: "Contact",
	recording_linkedDeal: "Deal",
	recording_linkedCompany: "Company",
	recording_autoLinked: "Auto-linked",
	recording_manualLink: "Manual link",
	recording_confirmUpload: "Confirm Upload"
};
var ask_default$2 = {
	title: "Ask FastCRM",
	subtitle: "Revenue intelligence at your command.",
	emptyTitle: "Ask about your revenue",
	emptyDescription: "Query your pipeline, forecast, and deals — then act on the results.",
	placeholder: "Ask about your revenue...",
	recent: "Recent",
	suggested: "Suggested",
	chipsDealsAtRisk: "Deals at risk",
	chipsNoActivity: "No activity in 14 days",
	chipsNoNextStep: "No next step",
	chipsClosingThisMonth: "Closing this month",
	chipsStuckInStage: "Stuck in stage",
	chipsHighValue: "High value deals",
	autoRisk: "Which deals are at risk?",
	autoClose: "What will close this month?",
	autoStuck: "Which deals are stuck in stage?",
	autoNoActivity: "Deals with no activity in 14 days",
	autoNextStep: "Deals with no next step",
	autoHighValue: "Show highest value deals",
	autoPipeline: "How is my pipeline?",
	autoForecast: "What's blocking my forecast?",
	autoRemind: "Remind me if no activity for 7 days",
	autoAlert: "Alert me when deals are at risk",
	autoFollowUp: "Create follow-up when deal enters Proposal",
	autoNotify: "Notify me if close date is in 3 days",
	autoInvoice: "Alert me when invoice is overdue",
	autoAutoAssign: "Auto-assign high value deals",
	autoContactReply: "Notify me if contact hasn't replied in 14 days",
	autoNewContact: "Create task when new contact is created",
	autoAssignContact: "Assign new contacts to SDR team",
	autoDueDate: "Notify me 3 days before invoice due date",
	resultHealthRisk: "Risk",
	resultHealthWatch: "Watch",
	resultHealthOk: "Ok",
	resultEmpty: "Nothing found for that query.",
	resultTry: "Try:",
	resultTryOneOf: "Try one of these:",
	resultViewAll: "View all ({{count}})",
	resultMore: "More…",
	resultAffect: "This will affect {{count}} items",
	resultAndMore: "…and {{count}} more",
	resultConfirmProceed: "{{label}} — confirm to proceed.",
	resultConfirm: "Confirm",
	resultCancel: "Cancel",
	emptyChip7d: "No activity 7d",
	emptyChip14d: "No activity 14d",
	emptyChip30d: "No activity 30d",
	emptyChipQuery7d: "Deals with no activity in 7 days",
	emptyChipQuery14d: "Deals with no activity in 14 days",
	emptyChipQuery30d: "Deals with no activity in 30 days",
	autoNewRule: "New automation rule",
	autoWhen: "When",
	autoIf: "If",
	autoThen: "Then",
	autoNoActivityFor: "No activity for",
	autoDays: "days",
	autoDealEntersStage: "Deal enters stage",
	autoStageName: "Stage name",
	autoOverdueBy: "Overdue by more than",
	autoDueDateIn: "Due date in",
	autoStatusChangesTo: "Status changes to",
	autoStatusPaid: "Paid",
	autoStatusOverdue: "Overdue",
	autoStatusCancelled: "Cancelled",
	autoStatusDraft: "Draft",
	autoCreateTask: "Create task:",
	autoTaskTitle: "Task title",
	autoDueIn: "Due in",
	autoPriorityHigh: "High",
	autoPriorityMedium: "Medium",
	autoPriorityLow: "Low",
	autoAlertLabel: "Alert:",
	autoNotifyLabel: "Notify:",
	autoMessage: "Message",
	autoMoveToStage: "Move to stage:",
	autoAssign: "Assign:",
	autoAssignRule: "Assignment rule",
	autoMarkAtRisk: "Mark as at risk",
	autoQuota: "{{count}} of {{max}} automations used",
	autoUpgradeUnlimited: "Upgrade for unlimited",
	autoDoneEditing: "Done editing",
	autoEdit: "Edit",
	autoConfirmActivate: "Confirm & Activate",
	autoActivating: "Activating…",
	autoLimitReached: "Limit reached — Upgrade",
	autoObjDeal: "Deal",
	autoObjContact: "Contact",
	autoObjInvoice: "Invoice",
	nudgeAskButton: "Ask FastCRM"
};
var procurement_default$2 = {
	title: "Procurement",
	dashboard: "Procurement Dashboard",
	suppliers: "Suppliers",
	requests: "Requests",
	orders: "Purchase Orders",
	receipts: "Goods Receipts",
	invoices: "Supplier Invoices",
	addSupplier: "Add Supplier",
	editSupplier: "Edit Supplier",
	supplierName: "Supplier Name",
	vatNumber: "VAT Number",
	paymentTerms: "Payment Terms",
	category: "Category",
	address: "Address",
	iban: "IBAN",
	status: "Status",
	active: "Active",
	inactive: "Inactive",
	newRequest: "New Request",
	urgency: "Urgency",
	costCenter: "Cost Center",
	totalEstimated: "Estimated Total",
	approve: "Approve",
	reject: "Reject",
	approved: "Approved",
	rejected: "Rejected",
	pending: "Pending",
	draft: "Draft",
	newOrder: "New Purchase Order",
	poNumber: "PO Number",
	expectedDelivery: "Expected Delivery",
	totalAmount: "Total Amount",
	generatePO: "Generate Purchase Order",
	sent: "Sent",
	confirmed: "Confirmed",
	partial: "Partial",
	received: "Received",
	closed: "Closed",
	cancelled: "Cancelled",
	awaiting_receipt: "Awaiting Receipt",
	newReceipt: "New Receipt",
	quantityReceived: "Qty. Received",
	quantityOrdered: "Qty. Ordered",
	newInvoice: "New Invoice",
	invoiceNumber: "Invoice Number",
	invoiceDate: "Invoice Date",
	dueDate: "Due Date",
	paid: "Paid",
	overdue: "Overdue",
	totalPurchasesMonth: "Purchases this Month",
	pendingRequests: "Pending Requests",
	unpaidInvoices: "Unpaid Invoices",
	activeOrders: "Active Orders",
	description: "Description",
	quantity: "Quantity",
	unitPrice: "Unit Price",
	estimatedPrice: "Estimated Price",
	addItem: "Add Item",
	items: "Items",
	notes: "Notes",
	noSuppliers: "No suppliers",
	noSuppliersHint: "Add suppliers to manage the catalog and create purchase requests.",
	noRequests: "No requests",
	noRequestsHint: "Create a purchase request to start the procurement process.",
	noOrders: "No purchase orders",
	noOrdersHint: "Purchase orders are created from approved requests or awarded RFQs.",
	noReceipts: "No receipts",
	noReceiptsHint: "Register goods receipts associated with purchase orders.",
	noInvoices: "No invoices",
	noInvoicesHint: "Register supplier invoices associated with received purchase orders.",
	noCatalogEntriesHint: "Add products to the catalog to compare prices and suppliers.",
	low: "Low",
	medium: "Medium",
	high: "High",
	critical: "Critical",
	supplier: "Supplier",
	selectSupplier: "Select supplier",
	selectPO: "Select purchase order",
	general: "General",
	services: "Services",
	materials: "Materials",
	technology: "Technology",
	other: "Other",
	supplierProducts: "Supplier Catalog",
	addCatalogEntry: "Add to Catalog",
	editCatalogEntry: "Edit Catalog Entry",
	noCatalogEntries: "No catalog entries",
	catalogPrice: "Catalog Price",
	leadTime: "Lead Time",
	preferred: "Preferred",
	qualityScore: "Quality",
	reliabilityScore: "Reliability",
	recommended: "Recommended",
	chooseThis: "Choose",
	setAsDefault: "Set as default",
	suggestSupplier: "Suggest Supplier",
	suggesting: "Suggesting...",
	noSuggestionsAvailable: "No suggestions — add suppliers to catalog first",
	product: "Product",
	selectProduct: "Select product",
	searchProduct: "Search product...",
	save: "Save",
	score: "Score",
	converted: "Converted",
	importPrices: "Import Prices",
	priceImport: "Price Import",
	uploadPriceTable: "Upload Price Table",
	columnMapping: "Column Mapping",
	preview: "Preview",
	confirm: "Confirm",
	pricingMode: "Pricing Mode",
	netPriceOnly: "Net Price (cost)",
	rrpOnly: "RRP / Recommended Price",
	netAndRrp: "Net + RRP",
	discountGlobal: "Global Discount %",
	discountByCategory: "Discount by Category",
	marginRule: "Margin Rule",
	matched: "Matched",
	unmatched: "Unmatched",
	needsReview: "Needs Review",
	commitImport: "Commit Import",
	importCompleted: "Import Completed",
	created: "Created",
	updated: "Updated",
	errors: "Errors",
	newImport: "New Import",
	projects: "Projects",
	procurementProjects: "Procurement Projects",
	rfq: "Request for Quotation",
	rfqs: "Requests for Quotation",
	createRFQ: "Create RFQ",
	sendRFQ: "Send RFQ",
	quotes: "Quotes",
	award: "Award",
	comparison: "Comparison",
	qtyToBuy: "To Buy",
	qtyInStock: "In Stock",
	qtySold: "Qty. Sold",
	selectWinner: "Select Winner",
	procurementNeeds: "Procurement Needs",
	projectItems: "Project Items",
	createProject: "Create Project",
	proposalWon: "Proposal Won",
	noProjects: "No procurement projects",
	noRFQs: "No requests for quotation",
	registerQuote: "Register Quote",
	awardAndGeneratePO: "Award & Generate PO",
	waitingProcurement: "Waiting Procurement",
	delivered: "Delivered",
	generatePDF: "Generate PDF",
	exportPDF: "Export PDF",
	buyerInfo: "Buyer Info",
	deliveryLocation: "Delivery Location",
	quoteValidity: "Quote Validity",
	incoterm: "Incoterm",
	currency: "Currency",
	rfqNumber: "RFQ Number",
	buyerName: "Buyer Name",
	buyerEmail: "Buyer Email",
	unit: "Unit",
	lineNumber: "Line",
	discountPercent: "Discount %",
	vatPercent: "VAT %",
	portalToken: "Portal Token",
	respondedAt: "Responded At",
	submittedViaPortal: "Submitted via Portal",
	supplierPortal: "Supplier Portal",
	submitQuote: "Submit Quote",
	quoteSubmitted: "Quote Submitted",
	invalidToken: "Invalid or expired token",
	packSize: "Pack Size",
	loading: "Loading...",
	date: "Date",
	topSuppliers: "Top Suppliers",
	ordersByStatus: "Orders by Status",
	noData: "No data",
	importPriceTable: "Import Price Table",
	importPriceTableDesc: "Import Excel or CSV files with supplier prices and update the catalog automatically.",
	noProjectsHint: "Accept a proposal with products to create one.",
	name: "Name",
	origin: "Origin",
	view: "View",
	projectNotFound: "Project not found.",
	stockAtCreation: "Stock (at creation)",
	purchaseNeeds: "Purchase Needs",
	needed: "Needed",
	available: "Available",
	rfqsTitle: "Requests for Quotation (RFQs)",
	titleLabel: "Title",
	deadline: "Deadline",
	selectDate: "Select date...",
	itemsCount: "Items ({{count}} open needs)",
	suppliersToInvite: "Suppliers to invite",
	cancel: "Cancel",
	createRFQTitle: "Create Request for Quotation (RFQ)",
	titleOptional: "Title (optional)",
	sourceProposal: "Source proposal",
	responseDeadline: "Response Deadline",
	searchByTitleNumberProject: "Search by title, RFQ # or project...",
	allStatuses: "All statuses",
	statusDraft: "Draft",
	statusSent: "Sent",
	statusReceivingQuotes: "Receiving quotes",
	statusEvaluated: "Evaluated",
	statusAwarded: "Awarded",
	statusClosed: "Closed",
	noRFQsFound: "No RFQs found with the applied filters.",
	noRFQsHint: "No RFQs. Create one from a Procurement Project.",
	project: "Project",
	createdDate: "Created Date",
	sortCreatedDesc: "Created ↓",
	sortCreatedAsc: "Created ↑",
	sortDueDesc: "Deadline ↓",
	sortDueAsc: "Deadline ↑",
	rfqsDashboard: "RFQs Dashboard",
	rfqsDashboardSubtitle: "Summary of quotation requests and deadlines",
	viewAll: "View All",
	activeRFQs: "Active RFQs",
	totalRFQs: "Total RFQs",
	expired: "Expired",
	expiringSoon: "Expiring (7 days)",
	statusDistribution: "Status Distribution",
	deadlineTimeline: "Deadline Timeline",
	noDeadlineRFQs: "No RFQs with deadline set",
	daysLate: "{{count}}d late",
	today: "Today",
	daysRemaining: "{{count}}d remaining",
	urgentRFQs: "Urgent RFQs",
	urgencyExpired: "Expired",
	urgency3days: "≤3 days",
	urgency7days: "≤7 days",
	urgencySafe: ">7 days",
	rfqNotFound: "RFQ not found.",
	invitedSuppliers: "Invited Suppliers",
	addSupplierToRFQ: "Add Supplier to RFQ",
	noSuppliersAdded: "No suppliers added.",
	email: "Email",
	sentAt: "Sent at",
	rfqItems: "RFQ Items",
	noItemsInRFQ: "No items in this RFQ.",
	sku: "SKU",
	specNotes: "Notes",
	quotesTab: "Quotes",
	analysisTab: "Analysis & Suggestion",
	historyTab: "History",
	registerQuoteTable: "Register Quote (Table)",
	importQuoteOCR: "Import Quote (PDF/OCR)",
	individualQuote: "Individual Quote",
	awardAndGeneratePOCount: "Award & Generate PO ({{count}})",
	readOnly: "Read only",
	deadlineLabel: "Deadline",
	companyLabel: "Company",
	buyerLabel: "Buyer",
	setDeadline: "Set...",
	days: "days",
	generatedPOs: "Generated Purchase Orders",
	value: "Value",
	registerQuoteTitle: "Register Quote",
	item: "Item",
	selectItem: "Select item",
	unitPriceEur: "Unit Price (€)",
	leadTimeDays: "Lead Time (days)",
	add: "Add",
	requestForQuotation: "Request for Quotation",
	quoteSubmittedSuccess: "Quote submitted successfully!",
	quoteSubmittedMessage: "Your proposal has been registered successfully. You will be contacted after the quote analysis.",
	errorLabel: "Error",
	fillAtLeastOnePrice: "Fill in at least one unit price.",
	itemsProposal: "Items — Fill in your Proposal",
	unitPriceRequired: "Unit Price *",
	personalLink: "This link is personal and should not be shared.",
	noSupplierWarningTitle: "Items without recommended supplier",
	noSupplierWarningDesc: "{{missing}} of {{total}} selected items don't have a recommended supplier. The RFQ will be created without pre-selected suppliers for those items. Continue?",
	"continue": "Continue",
	csvProduct: "Product",
	csvSKU: "SKU",
	csvStockAvailable: "Stock Available",
	csvDemand: "Demand",
	csvShortage: "Shortage",
	csvUrgentDate: "Urgent Date",
	csvSupplier: "Supplier",
	csvStatus: "Status",
	supplierCreated: "Supplier created",
	supplierUpdated: "Supplier updated",
	supplierRemoved: "Supplier removed",
	errorCreatingSupplier: "Error creating supplier",
	errorUpdatingSupplier: "Error updating supplier",
	errorRemovingSupplier: "Error removing supplier",
	requestCreated: "Request created",
	errorCreatingRequest: "Error creating request",
	requestApproved: "Request approved",
	requestRejected: "Request rejected",
	errorApprovingRequest: "Error approving request",
	errorRejectingRequest: "Error rejecting request",
	orderCreated: "Purchase order created",
	errorCreatingOrder: "Error creating purchase order",
	statusUpdated: "Status updated",
	errorUpdatingStatus: "Error updating status",
	receiptRegistered: "Receipt registered",
	errorRegisteringReceipt: "Error registering receipt",
	invoiceRegistered: "Invoice registered",
	errorRegisteringInvoice: "Error registering invoice",
	invoiceStatusUpdated: "Invoice status updated",
	errorUpdatingInvoiceStatus: "Error updating invoice status",
	catalogEntryCreated: "Catalog entry created",
	errorCreatingCatalogEntry: "Error creating catalog entry",
	catalogEntryUpdated: "Catalog entry updated",
	errorUpdatingCatalogEntry: "Error updating catalog entry",
	catalogEntryRemoved: "Catalog entry removed",
	errorRemovingCatalogEntry: "Error removing catalog entry",
	ordersCreatedCount: "{{count}} purchase order(s) created",
	errorConvertingRequest: "Error converting request to purchase order",
	posCreatedSuccess: "{{count}} Purchase Order(s) created!",
	viewPurchaseOrders: "View Purchase Orders",
	pdfGeneratedSuccess: "PDF generated successfully!",
	errorGeneratingPDF: "Error generating PDF",
	convertToInvoice: "Convert to Invoice",
	invoiceCreatedFromPO: "Invoice created from purchase order",
	errorConvertingToInvoice: "Error converting to invoice",
	importSuppliers: "Import Suppliers",
	importSuppliersDesc: "Import suppliers from a CSV or Excel file.",
	importCatalogPrices: "Import Prices",
	importCatalogPricesDesc: "Batch update prices from a CSV or Excel file.",
	uploadFile: "Upload File",
	selectFile: "Select file",
	dragDropHint: "Drag a file or click to select",
	supportedFormats: "Supported formats: CSV, XLSX, XLS",
	parsing: "Processing...",
	validating: "Validating...",
	importing: "Importing...",
	importComplete: "Import complete",
	importError: "Import error",
	rowsFound: "{{count}} rows found",
	validRows: "{{count}} valid",
	invalidRows: "{{count}} invalid",
	nameRequired: "Name required",
	invalidEmail: "Invalid email",
	suppliersImported: "{{count}} supplier(s) imported",
	catalogPricesImported: "{{count}} price(s) updated",
	exportCSV: "Export CSV",
	dashboardEmptyTitle: "Welcome to Procurement",
	dashboardEmptyDesc: "Start by adding suppliers, then create purchase requests to begin the workflow.",
	getStartedStep1: "1. Add suppliers to the system",
	getStartedStep2: "2. Create purchase requests",
	getStartedStep3: "3. Approve and convert to purchase orders",
	nif: "Tax ID",
	proposalLabel: "Proposal",
	moq: "MOQ",
	phone: "Phone"
};
var performance_default$2 = {
	title: "Sales Performance Engine",
	description: "Sales performance aligned with revenue",
	recalculate: "Recalculate",
	closedRevenue: "Closed Revenue",
	pipelineGenerated: "Pipeline Generated",
	meetingsHeld: "Meetings Held",
	activePerformers: "Active Performers",
	weeklyLeaderboard: "Weekly Leaderboard",
	viewAll: "View all",
	noPerformanceData: "No performance data.",
	noPerformanceDataHint: "Click \"Recalculate\" to generate scores.",
	revenue: "revenue",
	meetings: "meetings",
	points: "points",
	activeChallenges: "Active Challenges",
	createChallenge: "Create Challenge",
	noChallenges: "No active challenges",
	daysRemaining: "{{count}}d remaining",
	activeGoals: "Active Goals",
	manage: "Manage",
	noGoals: "No goals defined",
	recognitions: "Recognitions",
	noRecognitions: "No recognitions yet"
};
var marketplace_default$2 = {
	title: "Marketplace",
	sell: "Sell",
	searchPlaceholder: "Search products, brands, categories...",
	searchInMarketplace: "Search in marketplace...",
	search: "Search",
	filters: "Filters",
	allCategories: "All",
	clear: "Clear",
	clearFilters: "Clear filters",
	results: "result",
	resultsPlural: "results",
	noResults: "No results found",
	adjustFilters: "Try adjusting your filters",
	emptyMarketplace: "The marketplace is empty",
	beFirstToPublish: "Be the first to publish a listing!",
	createListing: "Create Listing",
	seeMore: "see more",
	featured: "Featured",
	mostRecent: "Most Recent",
	promoBanner: "Buy and sell safely between users!",
	"new": "New",
	trustSafePurchase: "Safe Purchase",
	trustSafePurchaseDesc: "Protected transactions",
	trustNationalShipping: "National Shipping",
	trustNationalShippingDesc: "Across the country",
	trustVerifiedSellers: "Verified Sellers",
	trustVerifiedSellersDesc: "Certified profiles",
	trustDirectChat: "Direct Chat",
	trustDirectChatDesc: "Talk to the seller",
	condition: "Condition",
	conditionAny: "Any",
	conditionNew: "New",
	conditionLikeNew: "Like new",
	conditionUsed: "Used",
	conditionForParts: "For parts",
	minPrice: "Min price",
	maxPrice: "Max price",
	location: "Location",
	locationPlaceholder: "City...",
	listingNotFound: "Listing not found",
	loading: "Loading...",
	noPhoto: "No photo",
	photos: "Photos",
	video: "Video",
	dragToRotate: "Drag to rotate",
	views: "views",
	description: "Description",
	seller: "Seller",
	memberSince: "Member since",
	viewProfile: "View profile",
	contact: "Contact",
	buyNow: "Buy now",
	makeOffer: "Make Offer",
	sendOffer: "Send Offer",
	sendMessage: "Send Message",
	messagePlaceholder: "Send a message to the seller...",
	reportListing: "Report listing",
	reportTitle: "Report Listing",
	reportReasonPlaceholder: "Reason for report",
	reportDetailsPlaceholder: "Additional details (optional)",
	sendReport: "Send Report",
	reportSpam: "Spam",
	reportFake: "Fake listing",
	reportInappropriate: "Inappropriate content",
	reportScam: "Scam/Fraud",
	reportOther: "Other",
	relatedProducts: "Similar products",
	protectedPayment: "Protected Payment",
	protectedPaymentDesc: "Safe purchase",
	nationalShipping: "National Shipping",
	nationalShippingDesc: "Mainland Portugal",
	returns14Days: "14-day returns",
	returns14DaysDesc: "Satisfaction guarantee",
	secureCheckout: "Secure Checkout",
	secureCheckoutDesc: "Encrypted data",
	manageMy: "Manage My Listings",
	sponsored: "Sponsored",
	highlight: "Featured",
	information: "Information",
	howItWorks: "How it works",
	feesAndCommissions: "Fees and commissions",
	premiumProgram: "Premium Program",
	legal: "Legal",
	termsAndConditions: "Terms & Conditions",
	privacyPolicy: "Privacy Policy",
	footerDescription: "Buy and sell safely. Transparent commission of 5% (3% for Premium sellers).",
	allRightsReserved: "All rights reserved.",
	myListings: "My Listings",
	boost: "Boost",
	newListing: "New Listing",
	active: "Active",
	activeCount: "Active",
	paused: "Paused",
	sold: "Sold",
	all: "All",
	noListingsStatus: "No listings with this status.",
	startSelling: "Start selling today!",
	startSellingDesc: "Publish your first listing and reach thousands of interested buyers.",
	instantPublishing: "Instant publishing",
	thousandsBuyers: "Thousands of buyers",
	safeTransactions: "Safe transactions",
	createFirstListing: "Create First Listing",
	shareMarketplace: "Share Marketplace",
	statusActive: "Active",
	statusPaused: "Paused",
	statusSold: "Sold",
	statusFlagged: "Under review",
	statusRemoved: "Removed",
	edit: "Edit",
	pause: "Pause",
	reactivate: "Reactivate",
	remove: "Remove",
	favorites: "Favorites",
	noFavorites: "You have no favorites yet.",
	activity: "Activity",
	markAllRead: "Mark all as read",
	noNotifications: "No notifications for now.",
	conversations: "Conversations",
	chat: "Chat",
	product: "Product",
	makeProposal: "Make a proposal",
	advertisedPrice: "Advertised price",
	yourProposal: "Your proposal",
	sendProposal: "Send proposal",
	createListingTitle: "Create Listing",
	aiAssistant: "AI Assistant",
	listingCompleteness: "Listing completeness",
	media: "Media",
	analysingPhoto: "Analysing your photo with AI...",
	fillAllAI: "Fill all with AI",
	generatePhotosAI: "Generate photos with AI",
	searchWeb: "Search the web",
	generatingImages: "Generating images with AI (may take ~30s)...",
	searchingImages: "Searching for images online...",
	generate360AI: "Generate 360° with AI",
	generating360: "Generating 8 360° views with AI (may take ~60s)...",
	generate360Desc: "Auto-generate 360° views from a photo or upload manually.",
	addVideoDesc: "Add a short product video (max 50MB).",
	addVideo: "Add video",
	manual: "Manual",
	titleField: "Title",
	generateAI: "Generate with AI",
	titlePlaceholder: "E.g.: iPhone 14 Pro Max 256GB",
	descriptionField: "Description",
	descriptionPlaceholder: "Describe the product in detail...",
	priceField: "Price (€)",
	suggest: "Suggest",
	belowMarket: "Below market",
	competitive: "Competitive",
	aboveMarket: "Above market",
	market: "Market",
	suggested: "Suggested",
	category: "Category",
	auto: "Auto",
	select: "Select",
	locationField: "Location",
	locationFieldPlaceholder: "E.g.: Lisbon",
	boostListing: "Boost Listing",
	cpcSystem: "CPC auction system – pay per click",
	bidPerClick: "Bid per click (€)",
	dailyBudget: "Daily budget (€)",
	estimatedClicks: "With {{bid}}€/click and {{budget}}€/day, ~{{clicks}} clicks/day estimated",
	publishing: "Publishing...",
	publishListing: "Publish Listing",
	back: "Back",
	errorUploadPhotos: "Error uploading photos",
	errorUploadPhotos360: "Error uploading 360° photos",
	errorUploadVideo: "Error uploading video",
	videoTooLarge: "Video too large (max 50MB)",
	fillRequired: "Fill in title, description and price.",
	listingFilledAI: "Listing filled with AI!",
	titleGenerated: "Title generated!",
	descriptionGenerated: "Description generated!",
	priceGenerated: "Price suggested!",
	categoryGenerated: "Category suggested!",
	needTitleFirst: "Enter a title first to generate images.",
	needTitleSearch: "Enter a title first to search.",
	imagesGenerated: "{{count}} image(s) generated with AI!",
	imagesFound: "{{count}} image(s) found online!",
	noImagesFound: "No images found online for this product.",
	views360Generated: "{{count}} 360° views generated with AI!",
	needPhotoFirst: "Upload at least one photo first.",
	basedOnAI: "Based on AI product analysis",
	boostSales: "Boost Sales",
	boostDesc: "Highlight your listings and subscribe to the Premium plan",
	premiumSeller: "Premium Seller",
	premiumPrice: "€9.99/month · Cancel anytime",
	premiumBadge: "Premium badge on profile",
	premiumCommission: "Reduced commission: 3% (vs 5%)",
	premiumExtraListings: "+5 extra listings",
	premiumSupport: "Priority support",
	premiumPriority: "Priority in search results",
	subscribePremium: "Subscribe Premium",
	activeSince: "Active since {{date}}",
	highlightListings: "Highlight Listings",
	highlightDesc: "Give extra visibility to a listing with paid highlight. Appears at the top with \"Sponsored\" badge.",
	noActiveListings: "You have no active listings to highlight.",
	highlighted: "Highlighted",
	highlightAction: "Highlight",
	highlightTitle: "Highlight \"{{title}}\"",
	"7days": "7 days",
	"14days": "14 days",
	"30days": "30 days",
	"7daysDesc": "Ideal for testing",
	"14daysDesc": "More visibility",
	"30daysDesc": "Maximum exposure",
	boostHistory: "Highlight History",
	boostActive: "Active",
	boostExpired: "Expired",
	impressions: "impressions",
	clicks: "clicks",
	restrictedAccess: "Restricted access",
	needApprovedSeller: "You need to be an approved seller to access this page.",
	becomeSeller: "Become a Seller",
	needAccount: "You need an account",
	needAccountDesc: "To register as a seller, create an account or log in.",
	login: "Log in",
	createAccount: "Create Account",
	applicationStatus: "Application Status",
	statusPending: "Under Review",
	statusPendingDesc: "Your application is being reviewed by the team.",
	statusApproved: "Approved",
	statusApprovedDesc: "Congratulations! You can now publish listings on the marketplace.",
	statusRejected: "Rejected",
	statusSuspended: "Suspended",
	statusSuspendedDesc: "Your seller account is suspended.",
	goToMarketplace: "Go to Marketplace",
	personalInfo: "Personal Information",
	personalInfoDesc: "How you want to appear on the marketplace",
	sellerName: "Seller name",
	sellerNamePlaceholder: "The name buyers will see",
	aboutYou: "About you",
	aboutYouPlaceholder: "Tell a bit about yourself and what you sell...",
	phone: "Phone",
	bankDetails: "Bank Details",
	bankDetailsDesc: "To receive payments from your sales (95%)",
	bank: "Bank",
	bankPlaceholder: "E.g.: Millennium BCP",
	accountHolder: "Account Holder",
	accountHolderPlaceholder: "Full name",
	fiscalData: "Fiscal Data",
	fiscalDataDesc: "Optional — required for invoicing",
	taxNumber: "Tax ID",
	taxNumberPlaceholder: "Tax identification number",
	cancel: "Cancel",
	submitting: "Submitting...",
	submitApplication: "Submit Application",
	fastPublishing: "Fast publishing",
	onlyCommission: "Only 5% commission",
	safePayment: "Safe payment",
	boostAvailable: "Boost available",
	sellerArea: "Seller Area",
	startSellingMarketplace: "Start selling on the Marketplace",
	startSellingMarketplaceDesc: "Register as a seller to publish listings, receive offers and manage your sales.",
	registerAsSeller: "Register as Seller",
	verified: "Verified",
	viewPublicProfile: "View Public Profile",
	activeListings: "Active Listings",
	totalSales: "Total Sales",
	netRevenue: "Net Revenue",
	rating: "Rating",
	reviews: "reviews",
	quickActions: "Quick Actions",
	messages: "Messages",
	analytics: "Analytics",
	publicProfileLink: "Public Profile Link",
	publicProfileLinkDesc: "Share this link on social media to attract buyers to your profile.",
	copy: "Copy",
	linkCopied: "Link copied!",
	offerTitle: "Make an Offer",
	currentPrice: "Current price",
	yourOffer: "Your offer",
	belowAskedPrice: "{{percent}}% below asked price",
	offerMessage: "Message (optional)",
	offerMessagePlaceholder: "Add a message to the seller...",
	sendOfferAmount: "Send Offer — {{amount}} {{currency}}",
	recentSearches: "Recent searches",
	clearAll: "Clear all",
	trending: "Trending",
	selectImage: "Please select an image",
	imageTooLarge: "Image too large (max 5MB)",
	visualSearchDone: "Visual search completed!",
	visualSearchError: "Could not analyse the image",
	visualSearchFailed: "Visual search error",
	searchWithImage: "Search with image",
	downloadQR: "Download QR",
	marketplaceURL: "Marketplace URL",
	quickShare: "Quick share",
	openMarketplace: "Open Marketplace",
	seeOurMarketplace: "Check out our Marketplace!",
	copyError: "Could not copy the link",
	kpiViews: "Views",
	kpiFavorites: "Favorites",
	kpiMessages: "Messages",
	sortRecent: "Most recent",
	sortPriceAsc: "Cheapest",
	sortPriceDesc: "Most expensive",
	sortPopular: "Most popular",
	sortRecommended: "Recommended",
	deliveryMode: "Delivery",
	deliveryAny: "Any",
	deliveryShipping: "Shipping",
	deliveryInPerson: "In person",
	deliveryBoth: "Both",
	savedSearches: "Saved searches",
	saveCurrentSearch: "Save current search",
	noSavedSearches: "No saved searches.",
	savedSearchDefault: "Unnamed search",
	autocompleteSuggestions: "Suggestions",
	reviewsTitle: "Reviews",
	writeReview: "Write Review",
	yourRating: "Your rating",
	reviewCommentPlaceholder: "Write a comment about your experience...",
	submitReview: "Submit Review",
	noReviewsYet: "No reviews yet.",
	ratingExcellent: "Excellent",
	ratingVeryGood: "Very Good",
	ratingGood: "Good",
	ratingFair: "Fair",
	badgeVerified: "Verified",
	badgeVerifiedDesc: "Identity verified by the team",
	badgeSuperSeller: "Super Seller",
	badgeSuperSellerDesc: "20+ sales, rating ≥ 4.5 and 10+ reviews",
	badgeTopRated: "Top Rated",
	badgeTopRatedDesc: "Average rating ≥ 4.0 with 5+ reviews",
	badgeTrusted: "Trusted",
	badgeTrustedDesc: "5+ completed sales",
	badgeRookie: "Rookie",
	badgeRookieDesc: "New to the marketplace",
	shippingMethod: "Delivery method",
	shippingTabShip: "Postal shipping",
	shippingTabMeetup: "In-person delivery",
	loadingShipping: "Calculating shipping options...",
	meetupDesc: "Arrange a location and time with the seller for in-person delivery.",
	meetupLocationPlaceholder: "Meeting point (e.g. Lisbon, Mall)",
	freeDelivery: "Free — no shipping costs",
	ordersTitle: "Orders",
	ordersPurchases: "Purchases",
	ordersSales: "Sales",
	ordersNoPurchases: "You haven't made any purchases yet.",
	ordersNoSales: "You don't have any sales yet.",
	orderUnknownProduct: "Unknown product",
	orderStatusPending: "Pending",
	orderStatusPaid: "Paid",
	orderStatusShipped: "Shipped",
	orderStatusDelivered: "Delivered",
	orderStatusCancelled: "Cancelled",
	orderTrackingCode: "Tracking code",
	orderCarrier: "Carrier",
	orderTrackingUrl: "Tracking URL",
	orderMarkShipped: "Mark as shipped",
	orderAddTracking: "Add tracking",
	orderConfirmDelivery: "Confirm delivery",
	orderViewListing: "View listing",
	orderMeetup: "In-person delivery",
	chooseShipping: "Choose a delivery method before purchasing.",
	modTitle: "Content Moderation",
	modDesc: "Manage reports and moderate marketplace listings",
	modPending: "pending",
	modReports: "Reports",
	modQueue: "Moderation Queue",
	modNoReports: "No pending reports.",
	modNoQueue: "No listings to moderate.",
	modSearchListings: "Search listings...",
	modRemove: "Remove",
	modDismiss: "Dismiss",
	modApprove: "Approve",
	modReject: "Reject",
	loyaltyTitle: "Loyalty Program",
	loyaltyDesc: "Earn points with your purchases and level up",
	loyaltyCurrentTier: "Current tier",
	loyaltyPoints: "available points",
	loyaltyNextTier: "Next tier",
	loyaltyPointsToGo: "points to go",
	loyaltyHowToEarn: "How to earn points",
	loyaltyEarnPurchase: "Buy on the marketplace",
	loyaltyEarnReview: "Write a review",
	loyaltyEarnReferral: "Refer a friend",
	loyaltyEarnMilestone: "Reach sales milestones",
	loyaltyHistory: "Points History",
	loyaltyNoTransactions: "No point transactions yet.",
	loyaltyTierBronze: "Bronze",
	loyaltyTierSilver: "Silver",
	loyaltyTierGold: "Gold",
	loyaltyTierPlatinum: "Platinum"
};
var security_default$2 = {
	moduleTitle: "Security Ops",
	dashboard: "Dashboard",
	partnerRequests: "Partner Requests",
	securityLeads: "Security Leads",
	proposals: "Proposals",
	contracts: "Contracts",
	sites: "Installation Sites",
	systems: "Systems",
	equipment: "Equipment",
	documents: "Documents",
	maintenance: "Maintenance",
	occurrences: "Occurrences",
	renewals: "Renewals",
	management: "Management",
	catalog: "Technical Catalog",
	partners: "Partners",
	addPartner: "Add Partner",
	partnerName: "Partner Name",
	partnerNamePlaceholder: "e.g. Securitas, ADT...",
	partnerCode: "Code",
	partnerZone: "Zone / Region",
	partnerZonePlaceholder: "e.g. North, Central, South...",
	managePartners: "Manage Partners",
	noPartners: "No partners registered",
	noPartnersDesc: "Add partners to associate requests and contracts.",
	newPartnerRequest: "New Request",
	extractData: "Extract Data",
	extracting: "Extracting...",
	validate: "Validate",
	convert: "Convert",
	convertToLead: "Convert to Lead",
	convertToOpportunity: "Convert to Opportunity",
	createDraft: "Create Draft",
	rawMessage: "Original Message",
	extractedFields: "Extracted Fields",
	missingFields: "Missing Fields",
	warnings: "Warnings",
	quickActions: "Quick Actions",
	attachments: "Attachments",
	partnerRequestsDesc: "Informal partner requests for processing and conversion",
	reqConverted: "Converted",
	reqAutoExtract: "Auto-extract",
	reqAutoExtractDesc: "Extract data with AI immediately after creating the request",
	reqReExtract: "Re-extract",
	reqReject: "Reject",
	reqReopen: "Reopen",
	reqValidateFirst: "Validate the request first to convert to Lead",
	partner: "Partner",
	selectPartner: "Select partner",
	sourceChannel: "Source Channel",
	pasteMessage: "Paste partner message here (WhatsApp, Telegram, Email...)",
	confidence: "Confidence",
	confidenceHigh: "High",
	confidenceMedium: "Medium",
	confidenceLow: "Low",
	extractionStatus: "Extraction Status",
	statusPending: "Pending",
	statusProcessing: "Processing",
	statusExtracted: "Extracted",
	statusNeedsReview: "Needs Review",
	statusValidated: "Validated",
	statusRejected: "Rejected",
	requestType: "Request Type",
	typeCertification: "Certification",
	typeInstallation: "Installation",
	typeMaintenance: "Maintenance",
	typeExpansion: "Expansion",
	typeRegularization: "Regularization",
	systemType: "System Type",
	typeCctv: "CCTV / Video Surveillance",
	typeIntrusion: "Intrusion Detection",
	typeSadi: "Fire Detection (SADI)",
	typeAccessControl: "Access Control",
	typeMixed: "Mixed",
	clientName: "Name / Designation",
	clientType: "Client Type",
	clientTypeParticular: "Individual",
	clientTypeCompany: "Company",
	clientTypeCondominium: "Condominium",
	installationAddress: "Installation Address",
	responsiblePerson: "Onsite Responsible",
	phone: "Phone",
	email: "Email",
	installationDate: "Installation Date",
	observations: "Observations",
	zones: "Zones",
	devices: "Devices",
	cameras: "Cameras",
	lifecycleNew: "New Installation",
	lifecycleExisting: "Existing Installation",
	lifecyclePreventive: "Preventive Maintenance",
	lifecycleCorrective: "Corrective Maintenance",
	lifecycleCertification: "Certification",
	lifecycleRegularization: "Regularization",
	lifecycleExpansion: "Expansion",
	systemStatusDraft: "Draft",
	systemStatusPorValidar: "Pending Validation",
	systemStatusActive: "Active",
	systemStatusInactive: "Inactive",
	systemStatusUnderMaintenance: "Under Maintenance",
	systemStatusSuspended: "Suspended",
	systemStatusArchived: "Archived",
	contractTypeInstallation: "Installation",
	contractTypeMaintenance: "Maintenance",
	contractTypeMixed: "Mixed",
	contractTypeRenewal: "Renewal",
	contractStatusDraft: "Draft",
	contractStatusActive: "Active",
	contractStatusExpired: "Expired",
	contractStatusSuspended: "Suspended",
	contractStatusTerminated: "Terminated",
	docTypeInstallationCert: "Installation Certificate",
	docTypeMaintenanceCert: "Maintenance Certificate",
	docTypeConformity: "Conformity Declaration",
	docTypeOccurrenceBook: "Occurrence Book",
	docTypeTechnicalSheet: "Technical Sheet",
	docTypeAnnex: "Annex",
	docTypeOther: "Other",
	docStatusDraft: "Draft",
	docStatusPorValidar: "Pending Validation",
	docStatusValidated: "Validated",
	docStatusEmitted: "Emitted",
	docStatusSigned: "Signed",
	docStatusArchived: "Archived",
	occurrenceTypeFault: "Fault",
	occurrenceTypeDeactivation: "Deactivation",
	occurrenceTypePreventive: "Preventive",
	occurrenceTypeIncident: "Incident",
	occurrenceTypeAlert: "Alert",
	occurrenceTypeInspection: "Inspection",
	occurrenceOriginClient: "Client",
	occurrenceOriginPartner: "Partner",
	occurrenceOriginTechnician: "Technician",
	occurrenceOriginAutomation: "Automation",
	occurrenceOriginSystem: "System",
	severityLow: "Low",
	severityMedium: "Medium",
	severityHigh: "High",
	severityCritical: "Critical",
	occurrenceStatusOpen: "Open",
	occurrenceStatusInProgress: "In Progress",
	occurrenceStatusWaitingParts: "Waiting for Parts",
	occurrenceStatusResolved: "Resolved",
	occurrenceStatusClosed: "Closed",
	occurrenceStatusCancelled: "Cancelled",
	renewalStageUpcoming90: "Renewal in 90 days",
	renewalStageUpcoming60: "Renewal in 60 days",
	renewalStageUpcoming30: "Renewal in 30 days",
	renewalStageProposalSent: "Proposal Sent",
	renewalStageNegotiation: "In Negotiation",
	renewalStageRenewed: "Renewed",
	renewalStageLost: "Lost",
	renewalStageExpired: "Expired",
	renewalDaysRemaining: "Days Remaining",
	renewalContactAttempts: "Contacts",
	renewalDueDate: "Due Date",
	renewalValue: "Renewal Value",
	renewalLogContact: "Log Contact",
	renewalAddNote: "Add Note",
	renewalClientResponse: "Client Response",
	renewalTimeline: "Timeline",
	renewalAutoDetect: "Detect Renewals",
	renewalTotalValue: "Total Value",
	mgmtSubtitle: "Executive view and performance indicators",
	mgmtExportPDF: "Export PDF",
	mgmtTotalValue: "Total Contract Value",
	mgmtActiveContracts: "Active Contracts",
	mgmtAvgContract: "Avg Contract",
	mgmtWinRate: "Win Rate",
	mgmtRenewalRate: "Renewal Rate",
	mgmtSlaCompliance: "SLA Compliance",
	mgmtMaintCompliance: "Maintenance Compliance",
	mgmtAvgResolution: "Avg Resolution",
	mgmtPipeline: "Commercial Pipeline",
	mgmtRevenueOverTime: "Revenue Over Time",
	mgmtContractsByType: "Contracts by Type",
	mgmtSystemsDistribution: "Systems Distribution",
	mgmtOccurrenceKPIs: "Occurrence KPIs",
	mgmtResolvedTotal: "Total Resolved",
	mgmtPartnerPerformance: "Partner Performance",
	mgmtPartnerDesc: "Volume and conversion by source partner",
	mgmtRequests: "Requests",
	mgmtWon: "Won",
	mgmtConvRate: "Conv. Rate",
	kpiAdjudicationRate: "Adjudication Rate",
	kpiCompletedInstallations: "Completed Installations",
	kpiDocBacklog: "Document Backlog",
	kpiPendingValidation: "Pending Validation",
	kpiMaintenanceOverdue: "Overdue Maintenance",
	kpiOpenOccurrences: "Open Occurrences",
	kpiSlaCompliance: "SLA Compliance",
	kpiRenewals30: "Renewals in 30 Days",
	kpiAvgRequestToValidation: "Avg Request→Validation",
	kpiAvgOccurrenceToResolution: "Avg Occurrence→Resolution",
	criticalTasks: "Critical Tasks",
	pendingValidation: "Pending Validation",
	contractsToRenew: "Contracts to Renew",
	maintenanceSchedule: "Maintenance Schedule",
	atRiskProcesses: "At-Risk Processes",
	noPartnerRequests: "No partner requests registered",
	noPartnerRequestsDesc: "Create the first request to start processing electronic security jobs.",
	noSystems: "No systems registered",
	noOccurrences: "No occurrences registered",
	noContracts: "No contracts registered",
	noDocuments: "No documents registered",
	brand: "Brand",
	model: "Model",
	reference: "Reference",
	serialNumber: "Serial Number",
	quantity: "Quantity",
	location: "Location",
	category: "Category",
	active: "Active",
	inactive: "Inactive",
	technicalSpecs: "Technical Specifications",
	compatibilityNotes: "Compatibility Notes",
	datasheet: "Datasheet",
	siteName: "Site Name",
	addressLine1: "Address",
	addressLine2: "Address (complement)",
	postalCode: "Postal Code",
	locality: "Locality",
	county: "County",
	district: "District",
	country: "Country",
	establishmentType: "Establishment Type",
	accessNotes: "Access Notes",
	onsiteResponsible: "Onsite Responsible",
	save: "Save",
	cancel: "Cancel",
	"delete": "Delete",
	edit: "Edit",
	view: "View",
	close: "Close",
	confirm: "Confirm",
	back: "Back",
	filter: "Filter",
	search: "Search",
	"export": "Export",
	"import": "Import",
	addNew: "Add",
	created: "Created",
	updated: "Updated",
	status: "Status",
	type: "Type",
	date: "Date",
	actions: "Actions",
	details: "Details",
	history: "History",
	notes: "Notes",
	total: "Total",
	all: "All",
	generateDocument: "Generate Document",
	documentPreview: "Preview",
	markForValidation: "Mark for Validation",
	emitDocument: "Emit Document",
	confirmEmission: "Confirm Emission",
	emissionWarning: "Once emitted, the document will be officially available. To make changes, a new version must be created.",
	createNewVersion: "Create New Version",
	versionHistory: "Version History",
	version: "Version",
	emittedAt: "Emitted at",
	sourceData: "Source Data",
	ownerName: "Owner",
	installerCompany: "Installer Company",
	maintenanceCompany: "Maintenance Company",
	selectSystem: "Select system",
	selectDocType: "Document type",
	specialNotes: "Special Notes",
	competentPerson: "Competent Person",
	technicalInstaller: "Technical Installer",
	technicalResponsible: "Technical Responsible",
	signatureOwner: "Owner",
	signatureInstaller: "Installer",
	equipmentInstalled: "Installed Equipment",
	clients: "Clients",
	newClient: "New Client",
	clientNamePlaceholder: "e.g. Pearl Condo, ABC Corp.",
	nif: "Tax ID",
	tradeName: "Trade Name",
	fiscalAddress: "Fiscal Address",
	contactInfo: "Contact Information",
	contactPersonName: "Contact Person",
	contactPersonPhone: "Contact Phone",
	noClients: "No clients registered",
	noClientsDesc: "Create the first client to link to installation sites and contracts.",
	noSitesForClient: "No installation sites linked to this client.",
	noContractsForClient: "No contracts linked to this client.",
	clientStatusActive: "Active",
	clientStatusInactive: "Inactive",
	clientStatusProspect: "Prospect"
};
var booking_default$2 = {
	chooseDay: "Choose a day",
	noSlotsTitle: "No available time slots",
	noSlotsHint: "Try another day",
	"continue": "Continue",
	changeTime: "Change time",
	yourDetails: "Your details",
	confirmBooking: "Confirm Booking",
	confirming: "Confirming...",
	trustSecure: "Secure data",
	trustReschedule: "Easy rescheduling",
	trustNoCommitment: "No commitment",
	fullName: "Full name",
	namePlaceholder: "Your name",
	email: "Email",
	emailPlaceholder: "email@example.com",
	phone: "Phone",
	phonePlaceholder: "+44 7911 123456",
	messagePlaceholder: "Share context to help prepare the meeting...",
	selectPlaceholder: "Select...",
	minutes: "minutes",
	min: "min",
	at: "at",
	stepSchedule: "Schedule",
	stepDetails: "Details",
	stepConfirmed: "Confirmed",
	meetingConfirmed: "Meeting Confirmed!",
	confirmationMessage: "All set, {{name}}. You'll receive a confirmation email.",
	rescheduleHint: "Need to reschedule? Use the link in your confirmation email.",
	questionsHint: "Questions? Reply to the confirmation email.",
	whatToExpect: "What to expect",
	expectAnalysis: "Analysis of your current process and opportunities",
	expectStrategies: "Personalised strategies for your business",
	expectNextSteps: "Clear and actionable next steps",
	noCommitment: "No commitment meeting",
	canReschedule: "Reschedule anytime",
	dataPrivacy: "Your data is only used for this booking",
	loading: "Loading...",
	notFound: "Booking link not found or inactive.",
	mobileTrust: "No commitment · Easy rescheduling",
	mobileDataNote: "Your data is only used for this booking"
};
var common_default$1 = {
	save: "Guardar",
	cancel: "Cancelar",
	"delete": "Eliminar",
	edit: "Editar",
	add: "Añadir",
	create: "Crear",
	close: "Cerrar",
	back: "Volver",
	next: "Siguiente",
	previous: "Anterior",
	search: "Buscar",
	filter: "Filtrar",
	"export": "Exportar",
	"import": "Importar",
	loading: "Cargando...",
	noResults: "Sin resultados",
	confirm: "Confirmar",
	actions: "Acciones",
	status: "Estado",
	name: "Nombre",
	email: "Email",
	phone: "Teléfono",
	date: "Fecha",
	value: "Valor",
	type: "Tipo",
	description: "Descripción",
	notes: "Notas",
	active: "Activo",
	inactive: "Inactivo",
	all: "Todos",
	none: "Ninguno",
	yes: "Sí",
	no: "No",
	or: "o",
	and: "y",
	from: "De",
	to: "Para",
	total: "Total",
	subtotal: "Subtotal",
	discount: "Descuento",
	quantity: "Cantidad",
	price: "Precio",
	amount: "Monto",
	currency: "Moneda",
	percentage: "Porcentaje",
	priority: "Prioridad",
	high: "Alta",
	medium: "Media",
	low: "Baja",
	urgent: "Urgente",
	pending: "Pendiente",
	completed: "Completado",
	open: "Abierto",
	closed: "Cerrado",
	"new": "Nuevo",
	updated: "Actualizado",
	created: "Creado",
	modified: "Modificado",
	owner: "Propietario",
	assignedTo: "Asignado a",
	createdAt: "Creado el",
	updatedAt: "Actualizado el",
	viewAll: "Ver todos",
	viewMore: "Ver más",
	showMore: "Mostrar más",
	showLess: "Mostrar menos",
	selectAll: "Seleccionar todos",
	deselectAll: "Deseleccionar todos",
	noData: "Sin datos",
	error: "Error",
	success: "Éxito",
	warning: "Aviso",
	info: "Información",
	copy: "Copiar",
	copied: "¡Copiado!",
	download: "Descargar",
	upload: "Subir",
	refresh: "Actualizar",
	retry: "Intentar de nuevo",
	required: "Obligatorio",
	optional: "Opcional",
	enabled: "Activado",
	disabled: "Desactivado",
	language: "Idioma",
	extensions: "Extensiones",
	yourRole: "Tu cargo",
	profile: "Perfil",
	settings: "Ajustes",
	fieldUpdated: "Campo actualizado",
	errorUpdatingField: "Error al actualizar campo",
	dataAutoFilled: "¡Datos completados automáticamente!",
	errorAutoFill: "Error al completar datos",
	contactDeleted: "Contacto eliminado",
	errorDeletingContact: "Error al eliminar contacto",
	contactNotFound: "Contacto no encontrado",
	sectionInDevelopment: "Sección en desarrollo",
	updatedAgo: "Actualizado hace {{time}}",
	yourAccessLevel: "Tu nivel de acceso",
	sendEmail: "Enviar Email",
	inviteB2B: "Invitar B2B",
	newInvoice: "Nueva Factura",
	analyzeWithAI: "Analizar con IA",
	analyzing: "Analizando...",
	confirmDeleteTitle: "Eliminar Contacto",
	confirmDeleteDescription: "¿Estás seguro? Esta acción no se puede deshacer.",
	inheritedFromCompany: "heredado de la empresa",
	timeNow: "ahora mismo",
	timeMinutes: "{{count}} min",
	timeHours: "{{count}} horas",
	timeDays: "{{count}} días",
	roleOwner: "Propietario",
	roleAdmin: "Administrador",
	roleAgency: "Agencia",
	roleAgent: "Ventas",
	roleViewer: "Soporte",
	observations: "Observaciones",
	file: "Archivo",
	selectFile: "Seleccionar archivo",
	uploading: "Subiendo...",
	noDocuments: "Sin documentos",
	clickToAdd: "Haz clic en Añadir para subir.",
	deleteDocument: "Eliminar Documento",
	confirmDeleteDocument: "¿Estás seguro? El archivo será eliminado permanentemente.",
	restrictedAccess: "Acceso restringido al equipo financiero",
	creditActive: "Crédito Activo"
};
var nav_default$1 = {
	home: "Inicio",
	objects: "Objetos",
	inbox: "Bandeja de Entrada",
	ask: "Preguntar",
	automations: "Automatizaciones",
	intelligence: "Inteligencia",
	revenue: "Ingresos",
	reports: "Informes",
	marketplace: "Marketplace",
	settings: "Ajustes",
	profile: "Perfil",
	signOut: "Cerrar sesión",
	signIn: "Iniciar sesión",
	startFree: "Empezar Gratis",
	features: "Funcionalidades",
	pricing: "Precios",
	faq: "FAQ",
	fastclub: "FastClub",
	askFastcrm: "Pregunta a FastCRM sobre tus ingresos",
	helpSupport: "Ayuda y Soporte",
	helpResources: "Recursos y asistencia",
	knowledgeBase: "Base de Conocimiento",
	videoTutorials: "Tutoriales en Vídeo",
	documentation: "Documentación",
	keyboardShortcuts: "Atajos de Teclado",
	tipsAndTricks: "Consejos y Trucos",
	supportChat: "Chat de Soporte",
	reportBug: "Reportar Problema",
	knowledgeBaseWip: "Base de conocimiento en desarrollo",
	supportChatWip: "Chat de soporte en desarrollo",
	tutorialsWip: "Tutoriales en vídeo en desarrollo",
	bugReportWip: "Formulario de reporte en desarrollo",
	shortcutsInfo: "Atajos de teclado: Ctrl+K para búsqueda global",
	tipsEnabled: "¡Consejos activados!",
	saasManagement: "Gestión SaaS",
	backToFastcrm: "Volver a FastCRM",
	quickActions: "Acciones Rápidas",
	favorites: "Favoritos",
	commandCenter: "Command Center",
	executiveBrief: "Resumen Ejecutivo",
	aiCeoCopilot: "AI CEO Copilot",
	contextOs: "Context OS",
	impactMap: "Mapa de Impacto",
	revenueFlightControl: "Revenue Flight Control",
	groupReports: "Informes",
	reportsOverview: "Visión General",
	reportsKpis: "KPIs",
	reportsGoalsResults: "Metas vs Resultados",
	reportsForecasts: "Previsiones",
	reportsConsumption: "Consumo",
	groupCrm: "CRM",
	leads: "Leads",
	contacts: "Contactos",
	companies: "Empresas",
	pipeline: "Pipeline",
	lifecycle: "Ciclo de Vida",
	fastmatch: "FastMatch",
	scheduling: "Agenda",
	groupCommunication: "Comunicación",
	whatsapp: "WhatsApp",
	email: "Email",
	internalFeed: "Mural Interno",
	templates: "Plantillas",
	groupPerformance: "Rendimiento",
	performanceDashboard: "Dashboard",
	performanceGoals: "Metas",
	leaderboard: "Leaderboard",
	challenges: "Desafíos",
	recognitions: "Reconocimientos",
	tvMode: "Modo TV",
	performanceSettings: "Configuración",
	groupSales: "Ventas",
	proposals: "Propuestas",
	invoices: "Facturas",
	products: "Productos",
	orderNotes: "Notas de Pedido",
	packagesBundles: "Paquetes & Bundles",
	groupMarketing: "Marketing",
	emailCampaigns: "Campañas Email",
	landingPages: "Landing Pages",
	bioOs: "Bio OS",
	prospecting: "Prospección",
	funnels: "Embudos",
	leadEnricher: "Lead Enricher",
	googleLocal: "Google Local",
	professionalProspecting: "Prospección Profesional",
	groupProcurement: "Compras",
	procurementDashboard: "Dashboard Compras",
	procurementNeeds: "Necesidades",
	procurementSuppliers: "Proveedores",
	procurementRequests: "Requisiciones",
	procurementOrders: "Órdenes de Compra",
	procurementReceipts: "Recepción",
	procurementInvoices: "Facturas Proveedor",
	procurementCatalog: "Catálogo",
	procurementPriceImport: "Importar Precios",
	procurementProjects: "Proyectos",
	procurementRfqs: "RFQs",
	procurementRfqsDashboard: "Dashboard RFQs",
	groupB2b: "Portal B2B",
	b2bOrders: "Notas de Pedido",
	b2bApprovals: "Aprobaciones",
	b2bClients: "Clientes B2B",
	b2bProducts: "Productos B2B",
	b2bStock: "Stock",
	b2bConfig: "Configuración",
	groupOnlineStore: "Tienda Online",
	storeProducts: "Productos",
	storeOrders: "Pedidos",
	storeCategories: "Categorías",
	storeCoupons: "Cupones",
	storeAnalytics: "Analytics",
	storeTemplates: "Plantillas de tienda",
	storeSettings: "Ajustes",
	groupC2c: "Marketplace C2C",
	c2cMarketplace: "Marketplace",
	c2cSellerArea: "Área Vendedor",
	c2cMyListings: "Mis Anuncios",
	c2cMessages: "Mensajes C2C",
	c2cAnalytics: "Analytics",
	c2cBoost: "Impulsar",
	c2cSponsors: "Sponsors",
	c2cSellers: "Vendedores",
	c2cAffiliates: "Afiliados",
	c2cReferrals: "Referencias",
	c2cAffiliateAdmin: "Admin Afiliados",
	groupFastclub: "FastClub",
	fastclubOpen: "Abrir FastClub",
	fastclubApplications: "Candidaturas",
	groupTools: "Herramientas",
	aiAssistants: "Asistentes IA",
	aiEmployees: "AI Employees",
	knowledgeBaseNav: "Base de Conocimiento",
	integrations: "Integraciones",
	seoGrowth: "SEO & Growth",
	conversationalEngine: "Motor Conversacional",
	systemHealth: "System Health",
	eventMap: "Event Map",
	toolsSettings: "Configuración",
	groupStudentJourney: "Student Journey",
	studentPanel: "Panel",
	studentProfiles: "Perfiles",
	studentCourses: "Cursos",
	studentCohorts: "Grupos",
	groupInstagramLooter: "Instagram Looter",
	igGlobalSearch: "Búsqueda Global",
	igHashtags: "Hashtags",
	igLocation: "Ubicación",
	igExplore: "Explorar",
	igCollections: "Colecciones",
	igLeads: "Leads",
	igSettings: "Configuración",
	searchMenu: "Buscar en menú...",
	noResults: "Sin resultados",
	addFavorite: "Añadir a favoritos",
	removeFavorite: "Quitar de favoritos",
	groupSecurity: "Seguridad",
	securityDashboard: "Dashboard",
	securityPartnerRequests: "Solicitudes de Socio",
	securityLeads: "Leads de Seguridad",
	securityProposals: "Propuestas",
	securityClients: "Clientes",
	securitySites: "Sitios de Instalación",
	securitySystems: "Sistemas",
	securityEquipment: "Equipos",
	securityContracts: "Contratos",
	securityDocuments: "Documentos",
	securityMaintenance: "Mantenimiento",
	securityOccurrences: "Incidencias",
	securityRenewals: "Renovaciones",
	securityManagement: "Dirección",
	groupAiStrategy: "AI Strategy"
};
var dashboard_default$1 = {
	welcome: "Bienvenido",
	goodMorning: "Buenos días, {{name}}",
	goodAfternoon: "Buenas tardes, {{name}}",
	goodEvening: "Buenas noches, {{name}}",
	dayStatus: "Aquí está el resumen de tu día.",
	revenue: "Ingresos",
	activeDeals: "Negocios Activos",
	newLeads: "Nuevos Leads",
	conversionRate: "Tasa de Conversión",
	pipeline: "Pipeline",
	forecast: "Pronóstico",
	forecastConfidence: "Confianza del Pronóstico",
	healthScore: "Score de Salud",
	dealsAtRisk: "Negocios en Riesgo",
	aiInsights: "Insights IA",
	aiSuggestions: "Sugerencias IA",
	automationSuggestions: "Sugerencias de Automatización",
	recentActivity: "Actividad Reciente",
	quickActions: "Acciones Rápidas",
	pipelineSnapshot: "Resumen del Pipeline",
	salesProgress: "Progreso de Ventas",
	weeklyChart: "Gráfico Semanal",
	myTasks: "Mis Tareas",
	smartAlerts: "Alertas Inteligentes",
	nextActions: "Próximas Acciones",
	efficiency: "Eficiencia",
	revenueOverview: "Visión General de Ingresos",
	pipelineComparison: "Comparación de Pipelines",
	viewFullComparison: "Ver comparación completa",
	healthIndex: "Índice de Salud",
	riskRatio: "Ratio de Riesgo",
	velocityIndex: "Índice de Velocidad",
	revenueShare: "Cuota de Ingresos",
	deals: "negocios",
	executiveInsights: "Insights Ejecutivos",
	noPipelinesData: "Datos insuficientes para comparación de pipelines.",
	minDealsRequired: "Mínimo de 5 negocios activos por pipeline.",
	home: "Inicio",
	buildCRM: "Construye tu CRM. Haz crecer tus ingresos.",
	"new": "Nuevo",
	newLead: "Nuevo Lead",
	newOpportunity: "Nueva Oportunidad",
	newContact: "Nuevo Contacto",
	newCompany: "Nueva Empresa",
	newTask: "Nueva Tarea",
	revenueForecast: "Pronóstico de Ingresos",
	highConfidence: "Alta confianza",
	mediumConfidence: "Media confianza",
	lowConfidence: "Baja confianza",
	insufficientData: "Datos insuficientes",
	expectedCase: "Caso esperado",
	opportunities: "oportunidades",
	riskAdjusted: "Ajustado al riesgo",
	stageWeighted: "Ponderado por etapa",
	gross: "Bruto",
	noForecastAvailable: "Pronóstico de ingresos aún no disponible.",
	pipelineHealth: "Salud del Pipeline",
	healthy: "Saludable",
	watch: "Atención",
	atRisk: "En Riesgo",
	critical: "Crítico",
	dataQuality: "Calidad de Datos",
	completeness: "Completitud",
	missingValue: "Sin valor",
	missingCloseDate: "Sin fecha de cierre",
	momentum: "Momentum",
	active7d: "Activos (7d)",
	stale: "Estancados",
	noDataAvailable: "Datos no disponibles",
	isMyForecastRealistic: "¿Mi Pronóstico Es Realista?",
	forecastWellSupported: "Tu pronóstico está bien respaldado por datos.",
	forecastModerateConfidence: "Algunos negocios carecen de datos — pronóstico con confianza moderada.",
	forecastUnreliable: "Muchos negocios sin datos o en riesgo — el pronóstico puede no ser fiable.",
	revenueByHealth: "Ingresos por Salud",
	risk: "Riesgo",
	forecastBlockers: "Bloqueantes del Pronóstico",
	dealsWithoutValue: "negocios sin valor",
	dealsWithoutCloseDate: "negocios sin fecha de cierre",
	dealsAtRiskLabel: "negocios en riesgo",
	slowStages: "Etapas Lentas",
	dExpected: "{{avg}}d / {{expected}}d esperado",
	noDealsAtRisk: "Ningún negocio en riesgo en este momento 🎉",
	revenueBrain: "Revenue Brain",
	productSignals: "Señales de Producto",
	live: "En vivo",
	signups: "registros",
	activated: "activados",
	qualified: "cualificados",
	pipelineFunnel: "pipeline",
	noProductSignals: "Sin señales de producto",
	configureWebhook: "Configura la integración webhook para recibir eventos de registro, activación y upgrade.",
	viewAllSignals: "Ver todas las señales →",
	active: "activo(s)",
	welcomeStartupTitle: "¡Tu CRM SaaS está listo!",
	welcomeStartupTip: "Empieza creando tu primer deal para ver el pipeline en acción.",
	welcomeStartupAction: "Crear primer deal",
	welcomeSMBTitle: "¡Tu CRM está configurado!",
	welcomeSMBTip: "Importa tus contactos existentes para empezar a gestionar el pipeline.",
	welcomeSMBAction: "Importar contactos",
	welcomeB2BTitle: "¡Pipeline B2B activo!",
	welcomeB2BTip: "Empieza añadiendo empresas objetivo para construir tu pipeline B2B.",
	welcomeB2BAction: "Añadir empresa",
	welcomeGenericTitle: "¡Todo listo!",
	welcomeGenericTip: "Explora el dashboard y empieza a añadir leads a tu pipeline.",
	welcomeGenericAction: "Explorar",
	activeBundle: "Bundle activo",
	forecastTrend: "Tendencia del Pronóstico",
	expected: "Esperado",
	stageWtd: "Pond. Etapa",
	best: "Mejor",
	worst: "Peor",
	riskAdj: "Aj. Riesgo",
	bestCase: "Mejor Caso",
	worstCase: "Peor Caso",
	leads: "Leads",
	thisWeek: "{{count}} esta semana",
	activeOpportunities: "Oportunidades Activas",
	proposalsSent: "Propuestas Enviadas",
	proposalsPending: "Propuestas Pendientes",
	revenueForecastKPI: "Pronóstico de Ingresos",
	leadsTooltip: "Nuevos leads captados hoy y en los últimos 7 días. Un aumento indica mayor interés en tu negocio.",
	opportunitiesTooltip: "Oportunidades en progreso en el pipeline. El valor representa el potencial total de ingresos.",
	proposalsSentTooltip: "Total de propuestas enviadas este mes. Compara con meses anteriores para evaluar la actividad comercial.",
	proposalsPendingTooltip: "Propuestas esperando respuesta del cliente. Las propuestas antiguas pueden necesitar seguimiento.",
	revenueForecastTooltip: "Ingresos previstos basados en oportunidades ponderadas por probabilidad de cierre.",
	quickNav: "Navegación Rápida",
	crm: "CRM",
	crmDesc: "Pipeline y gestión",
	leadsNav: "Leads",
	leadsDesc: "Nuevos contactos",
	opportunitiesNav: "Oportunidades",
	opportunitiesDesc: "Negocios activos",
	inbox: "Inbox",
	inboxDesc: "Mensajes",
	proposals: "Propuestas",
	proposalsDesc: "Presupuestos",
	automations: "Automatizaciones",
	automationsDesc: "Workflows",
	contacts: "Contactos",
	contactsDesc: "Base de datos",
	companies: "Empresas",
	companiesDesc: "Organizaciones",
	formStudio: "Form Studio",
	settings: "Configuración",
	smartAlertsTitle: "Alertas Inteligentes",
	allCaughtUp: "¡Todo al día!",
	noAlertsNeeded: "Ninguna alerta que requiera acción",
	criticalCount: "{{count}} crítico(s)",
	nextActionsTitle: "Próximas Acciones",
	mostImportantToday: "Tareas más importantes para hoy",
	allDone: "¡Todo al día!",
	noPendingTasks: "No hay tareas pendientes.",
	overdue: "Atrasado",
	today: "Hoy",
	overdueCount: "{{count}} atrasada(s)",
	viewAllTasks: "Ver todas las tareas ({{count}})",
	followUp: "Seguimiento",
	call: "Llamada",
	email: "Email",
	meeting: "Reunión",
	task: "Tarea",
	totalValue: "Valor total: {{value}}",
	stalledStages: "{{count}} etapa(s) estancada(s)",
	stalledCount: "{{count}} estancado(s)",
	noOpportunities: "Sin oportunidades",
	createFirstOpportunity: "Crea la primera oportunidad para ver el pipeline.",
	viewFullPipeline: "Ver pipeline completo",
	opportunityCount: "{{count}} oportunidad",
	opportunityCount_plural: "{{count}} oportunidades",
	valueLabel: "Valor: {{value}}",
	noMovement7d: "⚠️ {{count}} sin movimiento en +7 días",
	automationSuggestionsTitle: "Sugerencias de Automatización",
	newCount: "{{count}} nueva(s)",
	viewAllSuggestions: "Ver todas las sugerencias",
	warRoom: "War Room",
	warRoomSubtitle: "Semana {{week}} · Dashboard de decisión operacional",
	refresh: "Actualizar",
	weeklyRemainingTitle: "Lo que falta esta semana",
	revenueGapLabel: "Gap de {{value}} → estimación basada en conversión",
	targetGoalBanner: "🎯 Para alcanzar la meta esta semana necesitamos:",
	leadsLabel: "Leads",
	meetingsLabel: "Reuniones",
	proposalsLabel: "Propuestas",
	dealsLabel: "Negocios Cerrados",
	newDealsLabel: "Negocios Creados",
	qualifiedLeads: "Leads Cualificados",
	completed: "Completado",
	remaining: "faltan ({{actual}}/{{target}})",
	gapEstimate: "+{{count}} estimados por el gap",
	todayActionPlan: "Plan de Acción — Hoy",
	noActionsToday: "Sin acciones urgentes recomendadas para hoy.",
	noActionsTodayHint: "El pipeline está estable. Aproveche para revisar métricas o planificar la próxima semana.",
	todayRecommends: "Hoy el sistema recomienda {{count}} acciones prioritarias:",
	callLead: "Llamar a {{name}}",
	leadScoreLabel: "Lead score {{score}}",
	followUpProposal: "Follow-up propuesta {{title}}",
	viewsCount: "{{count}} visualizaciones",
	reactivateDeal: "Reactivar {{title}}",
	noValue: "Sin valor",
	viewAll: "Ver todo",
	executiveDailyBrief: "Executive Daily Brief",
	noBriefGenerated: "Ningún brief diario generado.",
	noBriefHint: "Genere el brief para obtener un resumen ejecutivo del día con riesgos y acciones.",
	generating: "Generando...",
	generateBrief: "Generar Brief",
	summary: "Resumen",
	weeklyStatus: "Estado Semanal",
	mainRisk: "Riesgo Principal",
	opportunity: "Oportunidad",
	todayActions: "Acciones para Hoy",
	viewFull: "Ver completo",
	pipelineHealthAt: "Pipeline health a {{score}}%",
	noIndividualDealsButLowHealth: "Ningún deal individual señalado, pero la salud general es baja. Revise la calidad de datos o la velocidad por etapa.",
	noDealsAtRiskHint: "Sin riesgos identificados. Revise las métricas del pipeline o cree nuevas oportunidades.",
	coverageLabel: "Cobertura",
	stagnationLabel: "Estancamiento",
	dataLabel: "Datos",
	revenueImpact: "Impacto en Ingresos",
	valueAtRisk: "Valor en riesgo",
	weeklyTargetPct: "% de la meta semanal",
	healthyPipeline: "Pipeline saludable con cobertura de {{coverage}}x. La mayoría de los deals progresan normalmente.",
	healthyAction: "Mantener cadencia de follow-ups y enfocarse en cerrar deals maduros.",
	riskPipeline: "Pipeline en riesgo — {{reasons}}.",
	riskPipelineFallback: "varios indicadores por debajo del ideal",
	riskReasonStalled: "{{pct}}% de los deals están estancados",
	riskReasonMissing: "{{pct}}% sin fecha de cierre",
	riskReasonCoverage: "cobertura de pipeline baja ({{ratio}}x)",
	riskAction: "Priorizar contacto con deals estancados y completar datos faltantes.",
	criticalPipeline: "Pipeline crítico — alto estancamiento ({{pct}}%), datos incompletos y cobertura insuficiente.",
	criticalAction: "Recualificar pipeline: eliminar deals muertos y enfocarse en los viables.",
	healthScoreTooltip: "Score = 100 − (Estancamiento×40) − (Datos faltantes×30) + (Cobertura×30). Valores de 0 a 100.",
	warRoomSituation: "Objetivo - Situación Semanal",
	reachable: "Alcanzable",
	atRiskStatus: "En Riesgo",
	criticalStatus: "Crítico",
	weeklyTargetCard: "Meta Semanal",
	closedRevenue: "Ingresos Cerrados",
	likelyPipeline: "Pipeline Probable",
	remainingGap: "Gap Restante",
	ofTarget: "de alcanzar meta",
	progressToTarget: "Progreso hacia meta",
	closedLabel: "Cerrado",
	likelyLabel: "Probable",
	gapLabelBar: "Gap",
	ofTargetPct: "{{pct}}% de la meta",
	probabilityLabel: "{{pct}}% probabilidad",
	priorityDeals: "Deals Prioritarios",
	noPriorityDeals: "Sin deals prioritarios en este momento.",
	noPriorityDealsHint: "Cree oportunidades o actualice los deals existentes.",
	daysInactive: "{{days}}d sin actividad",
	noCloseDate: "Sin fecha de cierre",
	hotDealClose: "Deal caliente — cerrar ahora",
	highValueFocus: "Alto valor — mantener foco",
	openDeal: "Abrir deal",
	callActionTitle: "Llamar",
	followUpActionTitle: "Seguimiento",
	aiWeeklyStrategy: "Estrategia Semanal IA",
	loadingStrategy: "Cargando estrategia...",
	weekPriorities: "Prioridades de la Semana",
	actionsForToday: "Acciones para Hoy",
	gapAnalysisTitle: "Análisis de Gap",
	mainRiskTitle: "Riesgo Principal",
	hiddenOpportunity: "Oportunidad Oculta",
	callHotLeads: "Llamar Leads Hot",
	scheduleMeeting: "Agendar Reunión",
	sendFollowUp: "Enviar Seguimiento",
	reactivateDealsAction: "Reactivar Deals",
	targets: "Metas",
	weeklyTargetsTitle: "Metas Semanales",
	revenueMetricLabel: "Ingresos (€)",
	dealsClosedLabel: "Deals Cerrados",
	saveTargets: "Guardar Metas",
	targetsUpdated: "Metas semanales actualizadas",
	conversionRatiosTitle: "Tasas de Conversión",
	leadToMeeting: "Lead → Reunión (%)",
	meetingToProposal: "Reunión → Propuesta (%)",
	proposalToDeal: "Propuesta → Deal (%)",
	healthWeightsTitle: "Pesos de Salud del Pipeline",
	stalledWeightLabel: "Peso Estancamiento",
	missingDataWeightLabel: "Peso Datos Faltantes",
	coverageWeightLabel: "Peso Cobertura",
	exportCsv: "CSV",
	exportPdf: "PDF"
};
var crm_default$1 = {
	leads: "Leads",
	contacts: "Contactos",
	companies: "Empresas",
	opportunities: "Oportunidades",
	deals: "Negocios",
	addLead: "Añadir Lead",
	addContact: "Añadir Contacto",
	addCompany: "Añadir Empresa",
	addDeal: "Añadir Negocio",
	editLead: "Editar Lead",
	editContact: "Editar Contacto",
	editCompany: "Editar Empresa",
	editDeal: "Editar Negocio",
	deleteLead: "Eliminar Lead",
	deleteContact: "Eliminar Contacto",
	deleteCompany: "Eliminar Empresa",
	deleteDeal: "Eliminar Negocio",
	leadName: "Nombre del Lead",
	contactName: "Nombre del Contacto",
	companyName: "Nombre de la Empresa",
	dealName: "Nombre del Negocio",
	dealValue: "Valor del Negocio",
	stage: "Etapa",
	pipeline: "Pipeline",
	probability: "Probabilidad",
	expectedCloseDate: "Fecha de Cierre Prevista",
	source: "Origen",
	industry: "Sector",
	website: "Sitio Web",
	address: "Dirección",
	city: "Ciudad",
	country: "País",
	tags: "Etiquetas",
	assignedTo: "Asignado a",
	lastActivity: "Última Actividad",
	timeline: "Cronología",
	activities: "Actividades",
	tasks: "Tareas",
	proposals: "Propuestas",
	invoices: "Facturas",
	files: "Archivos",
	customFields: "Campos Personalizados",
	kanbanView: "Vista Kanban",
	tableView: "Vista Tabla",
	listView: "Vista Lista",
	filters: "Filtros",
	sortBy: "Ordenar por",
	groupBy: "Agrupar por",
	noLeads: "Sin leads",
	noContacts: "Sin contactos",
	noCompanies: "Sin empresas",
	noDeals: "Sin negocios",
	convertToContact: "Convertir en Contacto",
	convertToDeal: "Convertir en Negocio",
	won: "Ganado",
	lost: "Perdido",
	qualification: "Calificación",
	negotiation: "Negociación",
	proposal: "Propuesta",
	closing: "Cierre",
	identification: "Identificación",
	identificationDesc: "Datos personales y fiscales del cliente.",
	entityType: "Tipo de Entidad",
	fullName: "Nombre Completo",
	clientNumber: "Nº Cliente",
	nif: "NIF",
	enterNif: "Introduzca el NIF...",
	commercialName: "Nombre Comercial",
	commercialNamePlaceholder: "Nombre comercial o marca",
	mainEmail: "Email Principal",
	mobile: "Móvil",
	hasWhatsapp: "Tiene WhatsApp",
	whatsappNumber: "Número WhatsApp",
	addressSection: "Dirección",
	addressDesc: "Dirección y ubicación del cliente.",
	streetAddress: "Dirección",
	streetAddressPlaceholder: "Calle, número, piso...",
	locality: "Localidad",
	localityPlaceholder: "Ciudad o pueblo",
	postalCode: "Código Postal",
	postalCodePlaceholder: "00000",
	fiscalAddress: "Dirección Fiscal",
	notesObservations: "Notas y Observaciones",
	notesDesc: "Notas internas y contexto del cliente.",
	notesPlaceholder: "Añade notas, contexto u observaciones importantes sobre este cliente...",
	professionalProfile: "Perfil Profesional (ENI)",
	professionalProfileDesc: "Información profesional de la actividad ENI.",
	caeCode: "Código CAE",
	caePlaceholder: "Código de actividad económica",
	caeDescription: "Descripción CAE",
	caeDescPlaceholder: "Descripción de la actividad",
	businessArea: "Área de Actuación",
	fiscalRegime: "Régimen Fiscal",
	activityStart: "Inicio de Actividad",
	clientTypes: "Tipo de Clientes",
	commercialProfile: "Perfil Comercial",
	commercialProfileDesc: "Datos comerciales y estado del cliente.",
	clientLabel: "Cliente",
	clientStatus: "Estado del Cliente",
	clientSince: "Cliente Desde",
	priceTier: "Nivel de Precio",
	noPriceTier: "Sin nivel",
	leadSource: "Fuente del Lead",
	financial: "Financiero y Pagos",
	financialDesc: "Condiciones de pago y crédito.",
	paymentConditions: "Condiciones de Pago",
	paymentMethod: "Forma de Pago",
	creditLimit: "Límite de Crédito",
	creditActiveLabel: "Crédito Activo",
	documents: "Documentos",
	documentsDesc: "Contratos, acuerdos y comprobantes.",
	addDocument: "Añadir Documento",
	documentType: "Tipo de Documento",
	selectType: "Seleccione el tipo",
	notesAboutDoc: "Notas sobre el documento...",
	aiInsights: "IA e Insights",
	aiInsightsDesc: "Análisis automático y sugerencias inteligentes.",
	generateInsights: "Generar Insights",
	generatingInsights: "Analizando...",
	aiSummary: "Resumen IA",
	nextSuggestedAction: "Siguiente Acción Sugerida",
	identifiedType: "Tipo identificado:",
	lastAnalysis: "Último análisis:",
	clickGenerateInsights: "Haz clic en \"Generar Insights\" para obtener análisis y sugerencias IA.",
	conversion: "conversión",
	temperatureHot: "Caliente",
	temperatureWarm: "Tibio",
	temperatureCold: "Frío",
	entityConsumidorFinal: "Consumidor Final",
	entityEni: "Empresario Individual (ENI)",
	entityEmpresa: "Empresa (SL/SA)",
	statusAtivo: "Activo",
	statusInativo: "Inactivo",
	statusSemCompras: "Sin compras recientes",
	col_lead: "Lead",
	col_email: "Email",
	col_phone: "Teléfono",
	col_externalEmail: "Email Externo",
	col_fax: "Fax",
	col_source: "Origen",
	col_status: "Estado",
	col_tags: "Etiquetas",
	col_company: "Empresa",
	col_companyStatus: "Estado Empresa",
	col_address: "Dirección",
	col_city: "Ciudad",
	col_county: "Municipio",
	col_parish: "Parroquia",
	col_region: "Región",
	col_postalCode: "Código Postal",
	col_latitude: "Latitud",
	col_longitude: "Longitud",
	col_temperature: "Temperatura",
	col_temperatureDesc: "Clasificación IA",
	col_score: "Puntuación",
	col_scoreDesc: "Puntuación 0-100",
	col_aiLeadType: "Tipo Lead IA",
	col_nextAction: "Siguiente Acción",
	col_insight: "Insight IA",
	col_lastAnalysis: "Último Análisis",
	col_sla: "SLA",
	col_slaDesc: "Tiempo desde último contacto",
	col_estimatedValue: "Potencial €",
	col_conversionProb: "Prob. %",
	col_automation: "Automatización",
	col_assignedTo: "Responsable",
	col_lastContact: "Último Contacto",
	col_businessCategory: "Categoría Negocio",
	col_services: "Servicios",
	col_taxId: "NIF",
	col_foundingDate: "Fecha Fundación",
	col_capitalSocial: "Capital Social",
	col_legalNature: "Naturaleza Jurídica",
	col_caeCodes: "Códigos CAE",
	col_caeDescription: "Descripción CAE",
	col_website: "Sitio Web",
	col_linkedin: "LinkedIn",
	col_facebook: "Facebook",
	col_instagram: "Instagram",
	col_twitter: "Twitter/X",
	col_googlePlaceId: "Google Place ID",
	col_rating: "Valoración",
	col_reviewsCount: "Nº Reseñas",
	col_priceLevel: "Nivel Precio",
	col_instagramId: "Instagram ID",
	col_whatsappId: "WhatsApp ID",
	col_externalUsername: "Username Externo",
	col_createdAt: "Creado",
	col_updatedAt: "Actualizado",
	col_contact: "Contacto",
	col_clientNumber: "Nº Cliente",
	col_jobTitle: "Cargo",
	col_type: "Tipo",
	col_typeDesc: "Decisor/Influenciador/etc",
	col_notes: "Notas",
	col_abcCategory: "Categoría ABC",
	col_clientStatus: "Estado Cliente",
	col_industry: "Industria",
	col_size: "Tamaño",
	col_employeeCount: "Empleados",
	col_annualRevenue: "Facturación",
	col_googleRating: "Rating Google",
	col_contactsCount: "Contactos",
	col_contactsCountDesc: "Contactos asociados",
	col_opportunitiesCount: "Oportunidades",
	col_opportunitiesCountDesc: "Oportunidades asociadas",
	col_socialPresence: "Redes Sociales",
	filterTemperature: "Temperatura",
	filterStatus: "Estado",
	filterActivity: "Actividad",
	filterSmartFilters: "Filtros Inteligentes",
	filterHot: "Caliente",
	filterWarm: "Tibio",
	filterCold: "Frío",
	filterNew: "Nuevos",
	filterContacted: "Contactados",
	filterQualified: "Calificados",
	filterInProposal: "En propuesta",
	filterLost: "Perdidos",
	filterWaitingReply: "Esperando respuesta",
	filterNoReply48h: "Sin respuesta +48h",
	filterActiveConversation: "Conversación activa",
	filterMaxPriority: "🔥 Prioridad máxima",
	filterReadyToConvert: "✅ Listos para convertir",
	filterNurture: "🌱 Para nutrir",
	filterAtRisk: "⚠️ En riesgo",
	filterActiveClients: "Clientes Activos",
	filterProspects: "Prospectos",
	filterLeads: "Leads",
	filterInactive: "Inactivos",
	filterSizeMicro: "Micro (1-9)",
	filterSizeSmall: "Pequeña (10-49)",
	filterSizeMedium: "Mediana (50-249)",
	filterSizeLarge: "Grande (250+)",
	filterIndTech: "Tecnología",
	filterIndServices: "Servicios",
	filterIndRetail: "Comercio",
	filterIndManufacturing: "Industria",
	filterIndOther: "Otros",
	filterRecentContact: "Contactadas recientemente",
	filterNoContact30d: "Sin contacto +30 días",
	filterNeverContacted: "Nunca contactadas",
	filterSize: "Tamaño",
	filterIndustry: "Industria",
	tabLeads: "Leads",
	tabSmartLists: "Listas Inteligentes",
	tabAutomations: "Automatizaciones",
	tabImport: "Importar",
	tabCompanies: "Empresas",
	tabBulkActions: "Acciones Masivas",
	sortNewest: "Más recientes",
	sortOldest: "Más antiguos",
	sortOldestFem: "Más antiguas",
	sortHighestScore: "Mayor puntuación",
	sortLowestScore: "Menor puntuación",
	sortHighestValue: "Mayor potencial",
	sortLastContact: "Último contacto",
	sortNameAsc: "Nombre (A-Z)",
	sortNameDesc: "Nombre (Z-A)",
	sortCompanyAsc: "Empresa (A-Z)",
	sortHotFirst: "Más calientes",
	sortColdFirst: "Más fríos",
	sortHighestRevenue: "Mayor facturación",
	"import": "Importar",
	newLead: "Nuevo Lead",
	refresh: "Actualizar",
	searchLeads: "Buscar leads...",
	searchCompanies: "Buscar empresas...",
	searchContacts: "Buscar contactos...",
	searchOpportunities: "Buscar oportunidades...",
	selected: "seleccionado(s)",
	selectedFem: "seleccionada(s)",
	analyzeAI: "Analizar con IA",
	analyzeLinkedIn: "Analizar LinkedIn",
	"export": "Exportar",
	"delete": "Eliminar",
	sendMessage: "Enviar mensaje",
	createOpportunity: "Crear oportunidad",
	activateAutomation: "Activar automatización",
	archive: "Archivar",
	newCompany: "Nueva Empresa",
	newContact: "Nuevo contacto",
	newOpportunity: "Nueva Oportunidad",
	noLeadsYet: "Aún no hay leads",
	noLeadsDesc: "Cuando lleguen leads, la IA los organizará por ti",
	noCompaniesYet: "Aún no hay empresas",
	noCompaniesDesc: "Cuando lleguen empresas, la IA las organizará por ti",
	noContactsYet: "Aún no hay contactos",
	noContactsDesc: "Cuando lleguen contactos, la IA los organizará por ti",
	noOpportunitiesFound: "No se encontraron oportunidades",
	show: "Mostrar",
	perPage: "por página",
	totalLeads: "{{count}} lead en total",
	totalLeads_plural: "{{count}} leads en total",
	totalCompanies: "{{count}} empresa en total",
	totalCompanies_plural: "{{count}} empresas en total",
	totalContactsLabel: "contactos",
	pageOf: "Página {{current}} de {{total}}",
	leadsDeleted: "{{count}} lead(s) eliminados",
	errorDeletingLeads: "Error al eliminar leads",
	leadAnalyzed: "Lead analizado con éxito",
	rateLimitReached: "Límite de solicitudes alcanzado. Intente de nuevo en unos minutos.",
	aiCreditsExhausted: "Créditos de IA agotados. Añada más créditos para continuar.",
	errorAnalyzing: "Error al analizar lead",
	analyzingLeads: "Analizando {{count}} leads...",
	leadsAnalyzed: "{{successful}} leads analizados con éxito",
	leadsAnalyzedWithFailures: "{{successful}} leads analizados, {{failed}} fallaron",
	errorBulkAnalyze: "Error al analizar leads en masa",
	noLinkedInUrl: "Ningún lead seleccionado tiene URL de LinkedIn",
	analyzingLinkedIn: "Analizando LinkedIn de {{count}} leads...",
	linkedInAnalyzed: "{{successful}} leads analizados",
	linkedInAnalyzedWithFailures: "{{successful}} leads analizados, {{failed}} fallaron",
	errorLinkedInBulk: "Error al analizar LinkedIn en masa",
	exportComplete: "Exportación completada",
	companyAnalyzed: "Empresa analizada",
	errorAnalyzingCompany: "Error al analizar",
	analyzingCompanies: "Analizando {{count}}...",
	companiesAnalyzed: "{{successful}} analizadas",
	companiesDeleting: "Eliminando {{count}} empresas...",
	companiesDeleted: "{{count}} empresa(s) eliminada(s)",
	errorDeletingCompanies: "Error al eliminar empresas",
	noLinkedInUrlCompanies: "Ninguna empresa seleccionada tiene URL LinkedIn",
	contactAnalyzed: "Contacto analizado",
	errorAnalyzingContact: "Error al analizar",
	contactsUpdated: "{{count}} contactos actualizados",
	importContacts: "Importar contactos",
	importCSV: "Importar CSV",
	exportCSV: "Exportar CSV",
	kpiLeadsToday: "Leads Hoy",
	kpiLeadsTodayDesc: "Nuevos leads recibidos",
	kpiHotLeads: "Leads Calientes",
	kpiHotLeadsDesc: "Listos para convertir",
	kpiNoResponse24h: "Sin Respuesta >24h",
	kpiNoResponse24hDesc: "Necesitan atención",
	kpiAvgTime: "Tiempo Medio",
	kpiAvgTimeDesc: "Respuesta media",
	kpiConversions: "Conversiones",
	kpiConversionsDesc: "Esta semana",
	kpiPipeline: "Pipeline",
	kpiPipelineDesc: "Valor total",
	kpiTotalContacts: "Total Contactos",
	kpiTotalContactsDesc: "Base de contactos",
	kpiHotContacts: "Contactos Calientes",
	kpiHotContactsDesc: "Listos para acción",
	kpiNoResponseContacts: "Sin Respuesta >24h",
	kpiNoResponseContactsDesc: "Necesitan atención",
	kpiAvgScore: "Puntuación Media",
	kpiAvgScoreDesc: "Calidad de la base",
	kpiDecisionMakers: "Decisores",
	kpiDecisionMakersDesc: "Contactos clave",
	kpiContactsPipeline: "Pipeline",
	kpiContactsPipelineDesc: "Valor estimado",
	kpiTotalCompanies: "Total Empresas",
	kpiTotalCompaniesDesc: "Base de empresas",
	kpiHotCompanies: "Empresas Calientes",
	kpiHotCompaniesDesc: "Listas para acción",
	kpiNoResponseCompanies: "Sin Respuesta >24h",
	kpiNoResponseCompaniesDesc: "Necesitan atención",
	kpiClients: "Clientes",
	kpiClientsDesc: "Empresas activas",
	kpiProspects: "Prospectos",
	kpiProspectsDesc: "Oportunidades",
	kpiCompaniesPipeline: "Pipeline",
	kpiCompaniesPipelineDesc: "Valor estimado",
	contactsTitle: "Contactos",
	contactsTooltip: "Base de datos de contactos con análisis IA integrado",
	smartFilterHotLeads: "Leads Calientes",
	smartFilterNoResponse: "Sin Respuesta",
	smartFilterHighIntent: "Alta Intención",
	smartFilterAutomation: "Con Automatización",
	smartFilterToday: "Hoy",
	smartFilterThisWeek: "Esta Semana",
	smartFiltersLabel: "Filtros rápidos:",
	allStatus: "Todos los Estados",
	statusNew: "Nuevo",
	statusInProgress: "En contacto",
	statusQualified: "Calificado",
	allTemperatures: "Todas",
	allChannels: "Todos los Canales",
	channelEmail: "Email",
	channelWhatsapp: "WhatsApp",
	channelInstagram: "Instagram",
	channelForm: "Formulario",
	advancedColumns: "Columnas Avanzadas",
	clearFilters: "Limpiar ({{count}})",
	statusNewLabel: "Nuevo",
	statusInProgressLabel: "En contacto",
	statusQualifiedLabel: "Calificado",
	tempTooltip: "Clasificación automática basada en la intención del lead",
	scoreTooltip: "Puntuación calculada automáticamente (0-100)",
	nextActionTooltip: "Lo que tiene más sentido ahora:",
	insightTooltip: "Resumen rápido para decidir sin abrir el lead:",
	actionReplyManual: "Responder manualmente",
	actionSendTemplate: "Enviar plantilla",
	actionCreateOpportunity: "Crear oportunidad",
	actionActivateAutomation: "Activar automatización",
	actionArchive: "Archivar",
	actionFollowUp: "Seguimiento",
	automationActive: "Activa",
	now: "Ahora",
	analyzeWithAI: "Analizar con IA",
	importLeads: "Importar leads",
	smartListsTitle: "Listas Inteligentes",
	smartListsWIP: "Funcionalidad en desarrollo",
	importLeadsTitle: "Importar Leads",
	importLeadsWIP: "Funcionalidad en desarrollo",
	deleteLeadsTitle: "¿Eliminar {{count}} lead(s)?",
	deleteLeadsDesc: "Esta acción no se puede deshacer. Los leads seleccionados y todas sus conversaciones asociadas serán eliminados permanentemente.",
	cancel: "Cancelar",
	deleting: "Eliminando...",
	deleteCompaniesTitle: "¿Eliminar {{count}} empresa(s)?",
	deleteCompaniesDesc: "Esta acción no se puede deshacer.",
	importCompanies: "Importar empresas",
	opportunitiesTitle: "Oportunidades",
	opportunitiesDesc: "Gestione su pipeline de ventas",
	pipelineSettings: "Pipeline",
	loadingOpportunities: "Cargando oportunidades...",
	noPipelineStages: "Sin etapas de pipeline",
	noPipelineStagesDesc: "Configure las etapas del pipeline para comenzar a seguir oportunidades.",
	configurePipeline: "Configurar Pipeline",
	opportunityMoved: "Oportunidad movida",
	errorMovingOpportunity: "Error al mover oportunidad",
	opportunityWon: "¡Oportunidad marcada como ganada! 🎉",
	opportunityLost: "Oportunidad marcada como perdida",
	errorUpdatingOpportunity: "Error al actualizar oportunidad",
	opportunityDeleted: "Oportunidad eliminada",
	errorDeletingOpportunity: "Error al eliminar oportunidad",
	createInvoiceTitle: "¿Crear Factura?",
	createInvoiceDesc: "La oportunidad \"{{title}}\" fue marcada como ganada!",
	createInvoiceValue: "Valor:",
	createInvoicePrompt: "¿Desea crear una factura para este negocio?",
	laterButton: "Más tarde",
	createInvoice: "Crear Factura",
	hotDeals: "Hot Deals",
	score: "Score",
	kanban: "Kanban",
	list: "Lista",
	allStatusFilter: "Todas",
	openFilter: "Abiertas",
	wonFilter: "Ganadas",
	lostFilter: "Perdidas",
	oppKpiPipelineValue: "Valor en Pipeline",
	oppKpiPipelineValueDesc: "Total de oportunidades abiertas",
	oppKpiWeightedValue: "Valor Ponderado",
	oppKpiWeightedValueDesc: "Basado en probabilidad",
	oppKpiOpenOpps: "Oportunidades Abiertas",
	oppKpiOpenOppsDesc: "En progreso",
	oppKpiConversionRate: "Tasa de Conversión",
	oppKpiConversionRateDesc: "Ganadas / (Ganadas + Perdidas)",
	oppKpiWon: "Ganadas",
	oppKpiWonDesc: "Oportunidades ganadas",
	oppKpiLost: "Perdidas",
	oppKpiLostDesc: "Oportunidades perdidas",
	oppKpiAvgDealSize: "Valor Medio",
	oppKpiAvgDealSizeDesc: "Por negocio ganado",
	oppKpiAvgCloseTime: "Tiempo Medio de Cierre",
	oppKpiAvgCloseTimeDesc: "Días hasta cerrar",
	pipelineActiveDeals: "Negocios Activos",
	pipelineTotalValue: "Valor en Pipeline",
	pipelineWeightedValue: "Valor Ponderado",
	pipelineWeightedSublabel: "por probabilidad",
	pipelineAvgCycle: "Ciclo Medio",
	pipelineAvgCycleDays: "{{days}} días",
	pipelineConversionRate: "Tasa de Conversión",
	pipelineWonCount: "{{count}} ganadas",
	oppTableOpportunity: "Oportunidad",
	oppTableContact: "Contacto",
	oppTableCompany: "Empresa",
	oppTableStage: "Etapa",
	oppTableValue: "Valor",
	oppTableProb: "Prob.",
	oppTableScore: "Score",
	oppTableCloseDate: "Fecha Cierre",
	oppTableHealth: "Salud",
	oppTableStatus: "Estado",
	oppTableViewDetails: "Ver detalles",
	oppTableMarkWon: "Marcar como ganado",
	oppTableMarkLost: "Marcar como perdido",
	oppStatusWon: "Ganado",
	oppStatusLost: "Perdido",
	oppStatusOpen: "Abierto",
	bulkEditSourceWebsite: "Sitio Web",
	bulkEditSourceReferral: "Referencia",
	bulkEditSourceLinkedIn: "LinkedIn",
	bulkEditSourceColdCall: "Llamada en frío",
	bulkEditSourceEvent: "Evento",
	bulkEditSourceOther: "Otro",
	bulkEditStatusProspect: "Prospecto",
	bulkEditStatusLead: "Lead",
	bulkEditStatusActive: "Activo",
	bulkEditStatusChurned: "Perdido",
	bulkEditStatusInactive: "Inactivo",
	bulkEditClientStatus: "Estado del Cliente",
	smartListFieldName: "Nombre",
	smartListFieldEmail: "Email",
	smartListFieldIndustry: "Industria",
	smartListFieldPhone: "Teléfono",
	smartListFieldCity: "Ciudad",
	smartListFieldSource: "Origen",
	smartListFieldTemperature: "Temperatura",
	smartListFieldScore: "Puntuación",
	smartListFieldRevenue: "Facturación",
	smartListFieldEmployees: "Empleados",
	smartListFieldCreatedAt: "Creado",
	importExport: "Importar / Exportar",
	kanbanAddOpportunity: "Añadir oportunidad",
	kanbanTotalValue: "Valor Total",
	kanbanWeighted: "Ponderado",
	kanbanAvgDays: "Promedio: {{days}} días",
	kanbanScore: "Score:",
	kanbanDragHere: "Arrastre oportunidades aquí",
	kanbanNewDeal: "Nuevo Negocio",
	kanbanNextAction: "Siguiente Acción:",
	kanbanSource: "Origen",
	kanbanOwner: "Responsable",
	kanbanDaysAgo: "{{days}}d",
	kanbanAddCalculation: "+ Añadir cálculo",
	kanbanCalcSum: "Suma",
	kanbanCalcAvg: "Promedio",
	kanbanCalcMin: "Mínimo",
	kanbanCalcMax: "Máximo",
	kanbanCalcCount: "Conteo",
	kanbanStageProgress: "Progreso",
	sourceWebsite: "Website",
	sourceReferral: "Referencia",
	sourceEmail: "Email",
	sourceSocial: "Redes Sociales",
	sourcePhone: "Teléfono",
	sourceEvent: "Evento",
	sourceAdvertising: "Publicidad",
	sourcePartner: "Socio",
	sourceOther: "Otro",
	oppDetailTitle: "Detalles de la Oportunidad",
	oppDetailNotFound: "Oportunidad no encontrada",
	oppDetailBackToList: "Volver a oportunidades",
	oppDetailTabOverview: "Vista General",
	oppDetailTabInsights: "Insights IA",
	oppDetailTabTasks: "Tareas",
	oppDetailTabNotes: "Notas",
	oppDetailAdvancedTo: "Avanzado a: {{stage}}",
	oppDetailAdvanceError: "Error al avanzar etapa",
	oppDetailTasksComingSoon: "Gestión de tareas próximamente...",
	oppDetailNotesComingSoon: "Notas próximamente...",
	oppDetailActivity: "Actividad",
	oppDetailAction: "Acción: {{action}}",
	oppDetail_highlights: "Destacados",
	oppDetail_dealStage: "Etapa",
	oppDetail_dealOwner: "Responsable",
	oppDetail_dealValue: "Valor",
	oppDetail_associatedCompany: "Empresa",
	oppDetail_ofRecords: "de",
	oppDetail_inStage: "en",
	oppDetail_communication: "Comunicación",
	oppDetail_noCommunication: "Sin comunicación registrada",
	oppDetail_lastContact: "Último Contacto",
	oppDetail_dealInfo: "Info del Negocio",
	oppDetail_companyInfo: "Info de la Empresa",
	oppDetail_associations: "Asociaciones",
	oppDetail_details: "Detalles",
	oppDetail_comments: "Comentarios",
	oppDetail_noComments: "Sin comentarios aún",
	oppDetail_noNotes: "Sin notas registradas",
	oppDetail_addNote: "Añadir nota",
	oppDetail_saveNote: "Guardar",
	oppDetail_noteSaved: "Nota guardada",
	oppDetail_noTasks: "Sin tareas",
	oppDetail_addTask: "Añadir tarea",
	oppDetail_createTask: "Crear",
	oppDetail_taskCreated: "Tarea creada",
	oppDetail_taskTitlePlaceholder: "Título de la tarea...",
	oppDetail_overdue: "Atrasada",
	oppDetail_completedTasks: "Completadas",
	oppDetail_copyUrl: "Copiar URL",
	oppDetail_copyId: "Copiar ID",
	oppDetail_copiedUrl: "URL copiada",
	oppDetail_copiedId: "ID copiado",
	oppDetail_fieldUpdated: "Campo actualizado",
	oppDetail_composeEmail: "Redactar email",
	oppDetail_favorite: "Favorito",
	oppDetail_unfavorite: "Quitar favorito",
	oppDetail_associatedCompanyTab: "Empresa",
	oppDetail_associatedPeopleTab: "Contactos",
	oppDetail_callsTab: "Llamadas",
	oppDetail_showAllValues: "Mostrar todos los valores >",
	oppDetail_hideValues: "< Ocultar valores",
	oppDetail_priorityLevel: "Nivel de Prioridad",
	oppDetail_listsSection: "Listas",
	oppDetail_addToList: "Añadir a lista",
	oppDetail_addToListSoon: "Funcionalidad próximamente",
	oppDetail_noLists: "Este registro no se ha añadido a ninguna lista",
	oppDetail_noDealValue: "Sin valor asignado",
	oppDetail_viewAll: "Ver todo",
	oppDetail_allActivity: "Toda la actividad",
	oppDetail_noActivity: "Sin actividades registradas",
	oppDetail_noAssociatedCompany: "Sin empresa asociada",
	oppDetail_noAssociatedPeople: "Sin contactos asociados",
	oppDetail_noCalls: "Sin llamadas registradas",
	oppDetail_logCall: "Registrar llamada",
	oppDetail_logCallSoon: "Funcionalidad próximamente",
	oppDetail_currency: "Moneda",
	oppDetail_addTab: "+ Añadir tab",
	oppDetail_addTabSoon: "Tabs personalizadas próximamente",
	oppDetail_addWidget: "+ Añadir widget",
	oppDetail_addWidgetSoon: "Widgets personalizados próximamente",
	oppDetail_documents: "Documentos",
	oppDetail_noDocuments: "Sin documentos",
	oppDetail_addSection: "+ Añadir sección",
	oppDetail_addSectionSoon: "Secciones personalizadas próximamente",
	oppDetail_copyTitle: "Título copiado",
	oppDetail_copiedTitle: "Título copiado al portapapeles",
	oppDetail_shareRecord: "Compartir registro",
	oppDetail_expandView: "Expandir vista",
	oppDetail_expandViewSoon: "Vista expandida próximamente",
	oppDetail_companyDomains: "Dominios",
	oppDetail_companyCategories: "Categorías",
	oppDetail_companyICP: "ICP",
	oppDetail_billingAdmin: "Admin de facturación",
	oppDetail_workspace: "Workspace",
	oppDetail_keyContact: "Contacto clave",
	oppDetail_partner: "Partner",
	oppDetail_noRecordAssociated: "Ningún {{type}} asociado",
	oppDetail_associate: "+ Asociar",
	oppDetail_commentsTab: "Comentarios",
	oppDetail_addComment: "Escribir un comentario...",
	oppDetail_postComment: "Publicar",
	oppDetail_reply: "Responder",
	oppDetail_deleteComment: "Eliminar",
	oppDetail_deleteCommentConfirm: "¿Eliminar este comentario?",
	oppDetail_editComment: "Editar",
	oppDetail_repliesCount: "{{count}} respuestas",
	oppDetail_mentionSearch: "Buscar miembros...",
	oppDetail_commentPosted: "Comentario publicado",
	oppDetail_commentDeleted: "Comentario eliminado",
	companyTypeProspect: "Prospecto",
	companyTypeClient: "Cliente",
	companyTypePartner: "Socio",
	companyTypeCompetitor: "Competidor",
	companyTypeVendor: "Proveedor",
	companyTypeUnknown: "Desconocido",
	actionScheduleMeeting: "Programar reunión",
	actionResearch: "Investigar",
	insightQuickSummary: "Resumen rápido para decidir:",
	tempAutoClassification: "Clasificación automática basada en la intención",
	sidebarViews: "Vistas",
	sidebarFavorites: "Favoritos",
	sidebarRecords: "Registros",
	sidebarLists: "Listas",
	sidebarCreateView: "Crear nueva vista",
	sidebarAllLists: "Todas las listas",
	sidebarSearchViews: "Buscar vistas...",
	sidebarDealsOverview: "Resumen de negocios",
	sidebarAllDeals: "Todos los negocios",
	sidebarNoFavorites: "Sin favoritos aún",
	sidebarToggleFavorite: "Marcar como favorito",
	sidebarViewSettings: "Ajustes de vista",
	sidebarCompanies: "Empresas",
	sidebarPeople: "Personas",
	sidebarDeals: "Negocios",
	sidebarInvoices: "Facturas",
	sidebarDeleteView: "Eliminar vista",
	sidebarEditView: "Editar vista",
	sidebarSetDefault: "Establecer como predeterminada",
	sidebarDuplicate: "Duplicar",
	sidebarRenameView: "Renombrar",
	sidebarAddToFavorites: "Añadir a favoritos",
	sidebarRemoveFavorite: "Quitar de favoritos",
	sidebarNoLists: "Sin listas aún",
	filterPillAdd: "Añadir filtro",
	filterPillRemove: "Eliminar filtro",
	sortedBy: "Ordenado por",
	viewSettings: "Ajustes de vista",
	viewSettingsRename: "Renombrar",
	exportExcel: "Exportar Excel",
	tableRowCount: "registros",
	addColumn: "+ Añadir columna",
	addCalculation: "+ Añadir cálculo",
	sidebarNotifications: "Notificaciones",
	sidebarNotes: "Notas",
	sidebarEmails: "Emails",
	sidebarCalls: "Llamadas",
	sidebarReports: "Informes",
	sidebarAutomations: "Automatizaciones",
	sidebarSequences: "Secuencias",
	sidebarWorkflows: "Workflows",
	quickActions: "Acciones rápidas",
	inviteTeamMembers: "Invitar miembros",
	sidebarUsers: "Usuarios",
	sidebarWorkspaces: "Workspaces",
	sidebarPartners: "Socios",
	commandPaletteSearch: "Buscar o escribir comando...",
	navigation: "Navegación",
	oppLayout_configureLayout: "Configurar diseño",
	oppLayout_highlights: "Destacados",
	oppLayout_sidebar: "Barra lateral",
	oppLayout_resetDefaults: "Restablecer valores",
	oppLayout_saved: "Diseño guardado",
	oppLayout_save: "Guardar",
	oppLayout_dealStage: "Etapa del negocio",
	oppLayout_dealOwner: "Propietario",
	oppLayout_associatedCompany: "Empresa Asociada",
	oppLayout_documents: "Documentos",
	oppLayout_dealValue: "Valor del negocio",
	oppLayout_dragToReorder: "Arrastrar para reordenar secciones y alternar visibilidad",
	oppLayout_intelligence: "Inteligencia",
	col_whatsapp: "WhatsApp",
	col_hasWhatsapp: "Tiene WhatsApp",
	col_commercialName: "Nombre Comercial",
	col_leadSource: "Fuente del Lead",
	col_primaryContact: "Contacto Principal",
	col_fiscalAddress: "Dirección Fiscal",
	col_lastPurchase: "Última Compra",
	col_activityStart: "Inicio Actividad",
	col_clientSince: "Cliente Desde",
	col_clientTypes: "Tipo Cliente",
	col_entityType: "Tipo Entidad",
	col_leadStatus: "Estado Lifecycle",
	col_icpFit: "ICP Fit",
	col_icpFitDesc: "Score 0-100",
	col_engagement: "Engagement",
	col_engagementDesc: "Score 0-100",
	col_pare: "PARE",
	col_pareDesc: "Score 0-100",
	col_nextFollowup: "Próximo Follow-up",
	col_marketingOptIn: "Opt-in Marketing",
	col_fiscalRegime: "Régimen Fiscal",
	col_businessArea: "Área de Negocio",
	col_caeCode: "Código CAE",
	col_creditActive: "Crédito Activo",
	col_creditLimit: "Límite Crédito €",
	col_paymentConditions: "Condiciones Pago",
	col_paymentMethod: "Método Pago",
	col_averageTicket: "Ticket Medio €",
	col_totalRevenue: "Ingresos Total €",
	col_sales2023: "Ventas 2023 €",
	col_sales2024: "Ventas 2024 €",
	col_sales2025: "Ventas 2025 €",
	col_sales2026: "Ventas 2026 €",
	filterChurned: "Perdidos",
	filterCategoryABC: "Categoría ABC",
	filterCatA: "A - Alto valor",
	filterCatB: "B - Valor medio",
	filterCatC: "C - Bajo valor",
	tabContacts: "Contactos",
	sortCompanyDesc: "Empresa (Z-A)",
	noLinkedInUrlContacts: "Ningún contacto seleccionado tiene URL LinkedIn",
	duplicates: "Duplicados",
	revenueIntelligence: "Revenue Intelligence",
	analyzingRevenueIntelligence: "Analizando revenue intelligence...",
	revenueAnalyzed: "{{count}} empresa(s) analizadas con Revenue Intelligence",
	errorRevenueAnalysis: "Error al analizar revenue",
	bulkEditTypeDecisionMaker: "Decisor",
	bulkEditTypeInfluencer: "Influenciador",
	bulkEditTypeChampion: "Champion",
	bulkEditTypeBlocker: "Blocker",
	bulkEditTypeEndUser: "Usuario Final",
	bulkEditTypeUnknown: "Desconocido",
	bulkEditTypeNurture: "Nutrir",
	bulkEditPayTransfer: "Transferencia",
	bulkEditPayCard: "Tarjeta",
	bulkEditPayCheck: "Cheque",
	bulkEditPayCash: "Efectivo",
	smartListFieldCompany: "Empresa",
	smartListFieldState: "Estado",
	smartListFieldEstimatedValue: "Valor Estimado",
	smartListFieldLastContact: "Último contacto",
	viewLifecycle: "Ver Ciclo de Vida",
	addressNumber: "Número",
	addressFloor: "Piso",
	region: "Región",
	birthDate: "Fecha de nacimiento"
};
var settings_default$1 = {
	title: "Ajustes",
	workspace: "Workspace",
	general: "General",
	channels: "Canales",
	crm: "CRM",
	templates: "Plantillas",
	automation: "Automatización",
	experience: "Experiencia",
	security: "Seguridad",
	integrations: "Integraciones",
	billing: "Facturación",
	workspaceName: "Nombre del Workspace",
	workspaceLogo: "Logo del Workspace",
	timezone: "Zona Horaria",
	language: "Idioma",
	languageDescription: "Elige el idioma de la interfaz",
	currency: "Moneda",
	dateFormat: "Formato de Fecha",
	notifications: "Notificaciones",
	emailNotifications: "Notificaciones por Email",
	pushNotifications: "Notificaciones Push",
	roles: "Roles",
	members: "Miembros",
	inviteMember: "Invitar Miembro",
	removeMember: "Eliminar Miembro",
	dangerZone: "Zona de Peligro",
	deleteWorkspace: "Eliminar Workspace",
	exportData: "Exportar Datos",
	apiKeys: "Claves API",
	webhooks: "Webhooks",
	savedSuccessfully: "Guardado correctamente",
	saveFailed: "Error al guardar",
	personal: "Personal",
	advanced: "Avanzado",
	nav_profile: "Perfil",
	nav_appearance: "Apariencia",
	nav_notifications: "Notificaciones",
	nav_general: "General",
	nav_membersTeams: "Miembros & Equipos",
	nav_channels: "Canales & Fuentes",
	nav_crmData: "CRM & Datos",
	nav_templates: "Plantillas",
	nav_automationAI: "Automatización & IA",
	nav_security: "Seguridad",
	nav_integrations: "Integraciones & API",
	nav_billing: "Plan & Facturación",
	nav_extensions: "Extensiones",
	nav_developer: "Developer",
	nav_callIntelligence: "Call Intelligence",
	profile_title: "Perfil",
	profile_description: "Gestiona tus datos personales",
	profile_infoBanner: "Los cambios se aplican a todos tus workspaces",
	profile_picture: "Foto de Perfil",
	profile_pictureHint: "PNGs, JPEGs y GIFs de menos de 10MB",
	profile_uploadNew: "Subir nueva imagen",
	profile_remove: "Eliminar",
	profile_firstName: "Nombre",
	profile_lastName: "Apellido",
	profile_email: "Dirección de Email Principal",
	profile_editEmail: "Editar",
	profile_timePreferences: "Preferencias de Tiempo",
	profile_timePreferencesDesc: "Gestiona tus preferencias de tiempo",
	profile_timezone: "Zona Horaria Preferida",
	profile_weekStart: "La semana empieza el",
	profile_monday: "Lunes",
	profile_sunday: "Domingo",
	profile_saturday: "Sábado",
	profile_save: "Guardar Cambios",
	profile_saving: "Guardando...",
	profile_saved: "Perfil actualizado correctamente",
	profile_error: "Error al actualizar perfil",
	profile_logout: "Cerrar Sesión",
	profile_logoutDesc: "Cerrar sesión en este dispositivo",
	appearance_title: "Apariencia",
	appearance_description: "Personalizar la interfaz y preferencias visuales",
	appearance_theme: "Tema",
	appearance_themeDesc: "Elige entre claro, oscuro o automático",
	appearance_light: "Claro",
	appearance_dark: "Oscuro",
	appearance_system: "Sistema",
	appearance_language: "Idioma",
	appearance_languageDesc: "Elige el idioma de la interfaz",
	appearance_dateFormat: "Formato de Fecha",
	appearance_dateFormatDesc: "Cómo se muestran las fechas",
	appearance_currency: "Moneda",
	appearance_currencyDesc: "Moneda predeterminada para valores monetarios",
	notifications_title: "Notificaciones",
	notifications_description: "Configurar cómo recibes notificaciones",
	notifications_email: "Notificaciones por Email",
	notifications_emailDesc: "Recibir notificaciones importantes por email",
	notifications_push: "Notificaciones Push",
	notifications_pushDesc: "Recibir notificaciones push en el navegador",
	notifications_inApp: "Notificaciones en la App",
	notifications_inAppDesc: "Mostrar notificaciones dentro de la aplicación",
	notifications_newLeads: "Nuevos Leads",
	notifications_newLeadsDesc: "Notificar cuando se capturan nuevos leads",
	notifications_dealUpdates: "Actualizaciones de Negocios",
	notifications_dealUpdatesDesc: "Notificar cuando los negocios cambian de etapa",
	notifications_mentions: "Menciones",
	notifications_mentionsDesc: "Notificar cuando te mencionan en comentarios",
	nav_emailCalendar: "Email & Calendario",
	emailCalendar_title: "Cuentas de Email & Calendario",
	emailCalendar_description: "Gestionar y sincronizar tus cuentas de email y calendario",
	emailCalendar_connectedAccounts: "Cuentas conectadas",
	emailCalendar_privacyNotice: "Nos tomamos tu privacidad muy en serio. Lee nuestra Política de Privacidad.",
	emailCalendar_connectGoogle: "Conectar Google",
	emailCalendar_connectMicrosoft: "Conectar Microsoft",
	emailCalendar_connectIMAP: "Conectar IMAP",
	emailCalendar_connectHostinger: "Conectar Hostinger",
	emailCalendar_default: "Predeterminado",
	emailCalendar_inSync: "Sincronizado",
	emailCalendar_error: "Error",
	emailCalendar_pending: "Pendiente",
	emailCalendar_syncing: "Sincronizando",
	emailCalendar_setDefault: "Establecer como predeterminado",
	emailCalendar_disconnect: "Desconectar",
	emailCalendar_settings: "Configuración",
	emailCalendar_emailCalendar: "Email, Calendario",
	emailCalendar_emailOnly: "Email",
	emailCalendar_signature: "Firma de email",
	emailCalendar_signatureDesc: "Configura tu firma de email predeterminada",
	emailCalendar_watermark: "Marca de agua FastCRM",
	emailCalendar_watermarkDesc: "Añadir \"Enviado con FastCRM\" al final de los emails enviados",
	emailCalendar_defaultAccount: "Cuenta de envío predeterminada",
	emailCalendar_defaultAccountDesc: "Elige qué cuenta se usa al redactar nuevos emails",
	emailCalendar_noAccounts: "No hay cuentas conectadas",
	emailCalendar_noAccountsDesc: "Conecta una cuenta de email para empezar a enviar y recibir emails",
	searchPlaceholder: "Buscar ajustes...",
	noResults: "No se encontraron resultados",
	resultsFound: "{{count}} resultado encontrado",
	resultsFound_plural: "{{count}} resultados encontrados",
	noMatchingCategories: "Sin categorías coincidentes",
	callIntel_title: "Call Intelligence",
	callIntel_description: "Gestionar la grabación de llamadas y análisis con IA",
	callIntel_autoRecord: "Grabar reuniones automáticamente",
	callIntel_autoRecordDesc: "Gestionar qué reuniones deben grabarse automáticamente.",
	callIntel_external: "Reuniones externas",
	callIntel_externalDesc: "Solo reuniones con participantes externos",
	callIntel_recommended: "Recomendado",
	callIntel_allMeetings: "Todas las reuniones",
	callIntel_allMeetingsDesc: "Todas las reuniones serán grabadas",
	callIntel_none: "Ninguna",
	callIntel_noneDesc: "Ninguna reunión será grabada",
	callIntel_transcription: "Transcripción & Resumen con IA",
	callIntel_transcriptionToggle: "Transcripción automática",
	callIntel_transcriptionLang: "Idioma de transcripción",
	callIntel_aiSummary: "Resumen con IA",
	callIntel_aiSummaryToggle: "Resumen automático de reuniones",
	callIntel_aiSummaryDesc: "Generar automáticamente resúmenes con temas clave y acciones después de cada llamada.",
	callIntel_privacy: "Privacidad & CRM",
	callIntel_consent: "Notificación de consentimiento",
	callIntel_consentDesc: "Notificar a los participantes que la llamada está siendo grabada",
	callIntel_crmAutoLink: "Vincular al CRM automáticamente",
	callIntel_crmAutoLinkDesc: "Asociar grabaciones con contactos y negocios",
	callIntel_retention: "Retención de grabaciones",
	callIntel_retentionDays: "días",
	callIntel_insightsTemplate: "Template de insights predeterminado",
	callIntel_insightsTemplateDesc: "El template seleccionado se aplicará automáticamente a sus reuniones.",
	callIntel_saved: "Configuración de Call Intelligence guardada",
	nav_profilePermissions: "Permisos por Perfil",
	nav_profilePermissions_desc: "Defina qué menús puede ver cada función comercial."
};
var landing_default$1 = {
	nav: {
		"features": "Funcionalidades",
		"intelligence": "Inteligencia",
		"pricing": "Precios",
		"faq": "FAQ",
		"fastclub": "FastClub",
		"signIn": "Iniciar Sesión",
		"careers": "Empleo"
	},
	hero: {
		"badge": "Plataforma para Emprendedores",
		"title1": "Construye tu CRM.",
		"title2": "Haz crecer tus ingresos.",
		"title3": "Antes de que ocurran",
		"subtitle": "Ve tus ingresos antes de que ocurran. Health scores, inteligencia de negocios y automatizaciones inteligentes — integrados en cada objeto.",
		"startFree": "Empezar Gratis",
		"seeHow": "Ver cómo funciona",
		"namePlaceholder": "Tu nombre",
		"emailPlaceholder": "Tu email profesional",
		"freeNote": "Gratis para siempre hasta 2 usuarios · Sin tarjeta de crédito"
	},
	problem: {
		"badge": "El Problema",
		"title": "¿Te suena familiar?",
		"subtitle": "La mayoría de los CRM almacenan contactos. FastCRM te dice qué hacer con ellos.",
		"q1": "\"No sé qué negocios van a cerrar realmente.\"",
		"q2": "\"Mi pronóstico es una suposición — no una estrategia.\"",
		"q3": "\"Paso más tiempo actualizando el CRM que vendiendo.\"",
		"q4": "\"Necesito propuestas y facturación, pero no quiero otra herramienta.\""
	},
	solution: {
		"badge": "Plataforma",
		"title": "Todo lo que necesitas para",
		"titleHighlight": "cerrar más negocios.",
		"subtitle": "Cuatro pilares. Una plataforma. Hecha para equipos de ingresos que quieren estructura sin complejidad.",
		"learnMore": "Saber más →",
		"pillar1Headline": "Tus datos, tu estructura.",
		"pillar1Name": "CRM Flexible Basado en Objetos",
		"pillar1Desc": "Contactos, Empresas, Negocios como objetos flexibles. Campos personalizados, vistas y pipelines que se adaptan a cómo vendes.",
		"pillar1F1": "Objetos y campos personalizados que coinciden con tu proceso",
		"pillar1F2": "Vistas y filtros guardados para cada miembro del equipo",
		"pillar1F3": "Múltiples pipelines para diferentes productos o segmentos",
		"pillar2Headline": "Sabe qué hacer a continuación.",
		"pillar2Name": "Revenue Intelligence Integrada",
		"pillar2Desc": "Health scores, stage benchmarks y deal insights — no solo dashboards.",
		"pillar2F1": "Health scoring en cada oportunidad",
		"pillar2F2": "Stage benchmarks que señalan negocios estancados",
		"pillar2F3": "Análisis win/loss con tus propios datos",
		"pillar3Headline": "De follow-up a workflow completo.",
		"pillar3Name": "Automatizaciones que Escalan",
		"pillar3Desc": "Empieza con recordatorios simples. Escala a automatizaciones complejas a medida que tu equipo crece.",
		"pillar3F1": "Trigger, condición, acción — builder visual",
		"pillar3F2": "Templates preconfigurados para workflows comunes",
		"pillar3F3": "Sugerencias inteligentes basadas en patrones de negocios",
		"pillar4Headline": "Activa lo que necesitas.",
		"pillar4Name": "Extensiones via Marketplace",
		"pillar4Desc": "Extensiones oficiales para propuestas, facturación y revenue B2B. Un clic para activar, cero fricción.",
		"pillar4F1": "Packs de extensiones curados y bundles",
		"pillar4F2": "Activación con un clic y provisionamiento instantáneo",
		"pillar4F3": "Las extensiones siguen el diseño del CRM — sin sensación de \"addon\""
	},
	comparison: {
		"badge": "Inteligencia",
		"title": "¿Por qué",
		"titleHighlight": "FastCRM?",
		"subtitle": "Inteligencia de ingresos, no adivinanzas.",
		"vsSpreadsheets": "vs Hojas de Cálculo",
		"vsSpreadsheetsP": "Sin health scores. Sin automatización. Sin inteligencia.",
		"vsSpreadsheetsS": "FastCRM da a cada negocio un score y a cada etapa un benchmark.",
		"vsTraditional": "vs CRMs Tradicionales",
		"vsTraditionalP": "Almacenan contactos. No te dicen qué hacer.",
		"vsTraditionalS": "FastCRM muestra insights — no solo dashboards.",
		"vsEnterprise": "vs Plataformas Enterprise",
		"vsEnterpriseP": "6 meses de onboarding. Módulos que nunca usarás. Bloat.",
		"vsEnterpriseS": "FastCRM: setup en minutos, extiende solo lo que necesitas."
	},
	architecture: {
		"badge": "Para Quién",
		"title": "Hecho para",
		"titleHighlight": "equipos SaaS que venden.",
		"subtitle": "Del primer negocio a las operaciones de ingresos. FastCRM se adapta a tu etapa.",
		"founder": "Fundador SaaS",
		"founderSub": "Construyendo tu primer proceso de ventas estructurado",
		"founderB1": "Configura tu pipeline en minutos — no días",
		"founderB2": "Health scores en cada negocio desde el día uno",
		"founderB3": "Follow-ups automatizados para que nada se escape",
		"founderB4": "Empieza gratis. Haz upgrade cuando crezcan los ingresos.",
		"team": "Equipo de Ventas",
		"teamSub": "5-15 personas, listos para visibilidad real del pipeline",
		"teamB1": "Multi-pipeline para diferentes productos o segmentos",
		"teamB2": "Stage benchmarks que señalan negocios estancados",
		"teamB3": "Inbox compartida con cronología unificada del cliente",
		"teamB4": "Propuestas y facturación sin cambiar de herramienta",
		"growing": "SaaS en Crecimiento",
		"growingSub": "Operaciones de ingresos que necesitan inteligencia a escala",
		"growingB1": "Forecasting basado en tus datos reales",
		"growingB2": "Automatizaciones personalizadas con audit trail completo",
		"growingB3": "Acceso API para integraciones del tech stack",
		"growingB4": "Roles avanzados y control de workspaces"
	},
	positioning: {
		"badge": "Para Quién",
		"title": "No es para todos.",
		"subtitle": "FastCRM es para equipos SaaS que valoran claridad de ingresos — no almacenamiento de contactos.",
		"founders": "Fundadores SaaS",
		"foundersDesc": "Construyendo la primera operación de ventas estructurada con inteligencia real",
		"teams": "Equipos de Ventas en Crecimiento",
		"teamsDesc": "Avanzando de hojas de cálculo a visibilidad de pipeline e insights de negocios",
		"leaders": "Líderes de Ingresos",
		"leadersDesc": "Escalando operaciones de ingresos con forecasting, automatizaciones y datos"
	},
	pricing: {
		"badge": "Precios",
		"title": "Precios simples y transparentes.",
		"subtitle": "Empieza gratis. Escala a medida que creces. Sin sorpresas.",
		"startFree": "Empezar Gratis",
		"startFreeUpgrade": "Empezar Gratis, Upgrade Después",
		"mostPopular": "Más popular",
		"extendBundles": "Extender con bundles",
		"extendBundlesSub": "Packs de extensiones preconfigurados. Ahorra vs comprar individualmente.",
		"starter": "Starter",
		"starterSub": "Para empezar",
		"growth": "Growth",
		"growthSub": "Para equipos en crecimiento",
		"scale": "Scale",
		"scaleSub": "Para empresas en escalamiento",
		"enterprise": "Enterprise",
		"perMonth": "/mes",
		"save": "Ahorra {{percent}}%",
		"f_users_1_3": "1-3 usuarios",
		"f_crm_core": "CRM core (Objetos + Inbox)",
		"f_basic_health": "Health score básico",
		"f_1_pipeline": "1 pipeline",
		"f_3_automations": "3 automatizaciones",
		"f_500_emails": "500 emails/mes",
		"f_10_users": "Hasta 10 usuarios",
		"f_multi_pipeline": "Multi-pipeline",
		"f_stage_benchmarks": "Stage benchmarks",
		"f_adv_automation": "Templates de automatización avanzados",
		"f_marketplace": "Marketplace activo",
		"f_ai_suggestions": "Sugerencias e insights IA",
		"f_500_ai": "500 llamadas IA/mes",
		"f_5000_emails": "5.000 emails/mes",
		"f_unlimited_users": "Usuarios ilimitados",
		"f_adv_intelligence": "Inteligencia Avanzada",
		"f_adv_automations": "Automatizaciones avanzadas",
		"f_api_access": "Acceso API",
		"f_adv_roles": "Roles avanzados",
		"f_priority_support": "Soporte prioritario",
		"f_white_label": "Branding white-label",
		"f_5000_ai": "5.000 llamadas IA/mes"
	},
	fastclub: {
		"badge": "Private Capital Circle",
		"title": "El círculo privado del",
		"titleHighlight": "ecosistema FastCRM.",
		"subtitle": "Un ambiente restringido donde empresarios, inversores y decisores estratégicos alinean oportunidades con método, control y métricas reales.",
		"validatedAccess": "Acceso Validado",
		"validatedAccessDesc": "Entrada sujeta a evaluación estratégica y limitación por sector.",
		"objectiveMatching": "Matching Objetivo",
		"objectiveMatchingDesc": "Conexiones basadas en criterios reales, no en volumen.",
		"totalConfidentiality": "Confidencialidad Total",
		"totalConfidentialityDesc": "Datos protegidos, interacciones rastreables, sin exposición pública.",
		"cta": "Conocer el Private Capital Circle",
		"ctaNote": "Acceso exclusivamente por invitación o candidatura validada."
	},
	finalCta: {
		"title": "Ve tus ingresos con claridad.",
		"subtitle": "Empieza gratis. Sin tarjeta de crédito. Tu primer insight de negocio en menos de 2 minutos.",
		"cta": "Empezar Gratis",
		"emailPlaceholder": "Tu email profesional"
	},
	faq: {
		"badge": "FAQ",
		"title": "Preguntas Frecuentes",
		"subtitle": "Todo lo que necesitas saber antes de empezar.",
		"q1": "¿Qué incluye el plan gratuito?",
		"a1": "El plan Starter incluye CRM core con objetos, contactos, empresas y negocios. Obtienes 1 pipeline, health scores básicos, 3 automatizaciones e inbox compartida. Hasta 3 usuarios — perfecto para empezar.",
		"q2": "¿Cómo funcionan las extensiones?",
		"a2": "Las extensiones son add-ons oficiales que expanden las capacidades de FastCRM. Cosas como Propuestas, Facturación, Portal de Cliente B2B. Puedes activarlas individualmente o en bundles (con descuento). Todas incluyen trial gratuito de 14 días.",
		"q3": "¿Cuál es la diferencia entre extensiones y bundles?",
		"a3": "Las extensiones son packs de funcionalidades individuales (ej: Pack de Propuestas a €19/mes). Los bundles agrupan extensiones relacionadas con descuento.",
		"q4": "¿Puedo cambiar de plan en cualquier momento?",
		"a4": "Sí. Upgrade instantáneo, downgrade al final del período de facturación. Sin contratos de permanencia.",
		"q5": "¿Cómo es FastCRM diferente de los CRMs tradicionales?",
		"a5": "Los CRMs tradicionales almacenan contactos. FastCRM te dice qué hacer con ellos. Cada negocio tiene un health score, cada etapa tiene benchmarks, y el sistema muestra insights accionables.",
		"q6": "¿Necesito conocimientos técnicos para usar FastCRM?",
		"a6": "No. FastCRM fue diseñado para equipos de ventas y fundadores, no para developers. La interfaz es intuitiva y la inteligencia está integrada.",
		"q7": "¿Mis datos están seguros?",
		"a7": "Sí. Implementamos seguridad a nivel de fila en cada tabla, aislamiento de workspace, datos sensibles encriptados y autenticación robusta.",
		"q8": "¿Puedo integrar con herramientas que ya uso?",
		"a8": "FastCRM integra nativamente con Stripe, WhatsApp Business, Instagram, proveedores de email (SMTP/Zoho) y más. El plan Scale incluye acceso API para integraciones personalizadas."
	},
	testimonials: {
		"badge": "Prueba Social",
		"title": "Equipos que ya aceleran ingresos",
		"subtitle": "Descubre cómo empresas como la tuya transformaron su pipeline con FastCRM.",
		"t1Quote": "FastCRM cambió completamente la forma en que gestionamos nuestro pipeline. En 2 semanas, teníamos visibilidad total.",
		"t1Name": "Ana Rodrigues",
		"t1Title": "Head of Sales",
		"t1Company": "TechFlow",
		"t2Quote": "Por fin un CRM que nos dice qué hacer, no solo dónde guardar contactos. Los health scores son un game-changer.",
		"t2Name": "Miguel Santos",
		"t2Title": "Co-Founder",
		"t2Company": "ScaleUp.io",
		"t3Quote": "Pasamos de hojas de cálculo a revenue intelligence en menos de una hora. El equipo lo adoptó inmediatamente.",
		"t3Name": "Sofia Costa",
		"t3Title": "Revenue Operations",
		"t3Company": "DataBridge",
		"trustedBy": "Empresas que confían en FastCRM"
	},
	footer: {
		"tagline": "Plataforma de Inteligencia de Ingresos",
		"privacy": "Privacidad",
		"terms": "Términos",
		"gdpr": "RGPD",
		"allRightsReserved": "Todos los derechos reservados."
	},
	integrations: {
		"badge": "INTEGRACIONES",
		"title": "Conéctate a todo",
		"subtitle": "FastCRM se integra nativamente con las herramientas que ya usas. Pagos, comunicación, marketing y productividad — todo en un solo lugar."
	}
};
var inbox_default$1 = {
	title: "Bandeja de Entrada",
	compose: "Redactar",
	reply: "Responder",
	forward: "Reenviar",
	archive: "Archivar",
	markAsRead: "Marcar como leído",
	markAsUnread: "Marcar como no leído",
	"delete": "Eliminar",
	subject: "Asunto",
	to: "Para",
	from: "De",
	cc: "Cc",
	bcc: "Cco",
	send: "Enviar",
	draft: "Borrador",
	drafts: "Borradores",
	sent: "Enviados",
	trash: "Papelera",
	noMessages: "Sin mensajes",
	attachment: "Adjunto",
	attachments: "Adjuntos"
};
var automations_default$1 = {
	title: "Automatizaciones",
	createRule: "Crear Regla",
	editRule: "Editar Regla",
	trigger: "Disparador",
	condition: "Condición",
	action: "Acción",
	active: "Activa",
	inactive: "Inactiva",
	noRules: "Sin reglas de automatización",
	suggestions: "Sugerencias",
	templates: "Plantillas",
	testRule: "Probar Regla",
	runHistory: "Historial de Ejecución",
	lastRun: "Última Ejecución",
	runsToday: "Ejecuciones Hoy",
	successRate: "Tasa de Éxito"
};
var intelligence_default$1 = {
	title: "Inteligencia",
	healthScore: "Score de Salud",
	forecast: "Pronóstico",
	forecastConfidence: "Confianza del Pronóstico",
	dealHealth: "Salud del Negocio",
	stageAnalysis: "Análisis por Etapa",
	benchmarks: "Benchmarks",
	atRisk: "En Riesgo",
	healthy: "Saludable",
	watch: "Monitorizar",
	critical: "Crítico",
	pipelineHealth: "Salud del Pipeline",
	revenueIntelligence: "Inteligencia de Ingresos",
	multiPipeline: "Multi-Pipeline",
	comparison: "Comparación",
	insights: "Insights",
	noInsights: "Sin insights disponibles"
};
var invoices_default$1 = {
	title: "Facturas",
	createInvoice: "Crear Factura",
	editInvoice: "Editar Factura",
	invoiceNumber: "Número de Factura",
	issueDate: "Fecha de Emisión",
	dueDate: "Fecha de Vencimiento",
	paid: "Pagada",
	unpaid: "Pendiente",
	overdue: "Vencida",
	draft: "Borrador",
	sent: "Enviada",
	total: "Total",
	subtotal: "Subtotal",
	tax: "Impuesto",
	vat: "IVA",
	vatIncluded: "con IVA",
	vatExcluded: "+ IVA ({{rate}}%)",
	discount: "Descuento",
	items: "Artículos",
	addItem: "Añadir Artículo",
	sendInvoice: "Enviar Factura",
	downloadPdf: "Descargar PDF",
	markAsPaid: "Marcar como Pagada",
	statusDraft: "Borrador",
	statusSent: "Enviada",
	statusPaid: "Pagada",
	statusPartiallyPaid: "Parcialmente Pagada",
	statusOverdue: "Vencida",
	statusCancelled: "Cancelada",
	tabInvoices: "Facturas",
	tabRecurring: "Recurrentes",
	tabFiscal: "Fiscalidad",
	tabSaft: "SAF-T",
	tabSettings: "Configuración",
	sortNewest: "Más recientes",
	sortOldest: "Más antiguas",
	sortHighestValue: "Mayor valor",
	sortLowestValue: "Menor valor",
	sortDueSoon: "Vencimiento próximo",
	sortNumberAsc: "Número (A-Z)",
	filterStatus: "Estado",
	filterValue: "Valor",
	filterPeriod: "Período",
	filterSmart: "Filtros Inteligentes",
	valueHigh: "Alto (>5.000€)",
	valueMedium: "Medio (1.000-5.000€)",
	valueLow: "Bajo (<1.000€)",
	timingToday: "Hoy",
	timingWeek: "Esta semana",
	timingMonth: "Este mes",
	timingQuarter: "Este trimestre",
	dueSoon7: "Vence en 7 días",
	highValuePending: "Alto valor pendiente",
	recurringClients: "Clientes recurrentes",
	colNumber: "Número",
	colClient: "Cliente",
	colIssueDate: "Fecha Emisión",
	colDueDate: "Vencimiento",
	colTotal: "Total",
	colPending: "Pendiente",
	colStatus: "Estado",
	viewDetails: "Ver detalles",
	markAsSent: "Marcar como enviada",
	deleteInvoice: "Eliminar",
	confirmDelete: "¿Está seguro de que desea eliminar esta factura?",
	noInvoices: "Sin facturas",
	noInvoicesDesc: "Cree su primera factura para empezar a gestionar cobros.",
	createFirstInvoice: "Crear Factura",
	selectedCount_one: "{{count}} seleccionada",
	selectedCount_other: "{{count}} seleccionadas",
	"export": "Exportar",
	show: "Mostrar",
	perPage: "por página",
	pageOf: "Página {{current}} de {{total}}",
	searchInvoices: "Buscar facturas...",
	newInvoice: "Nueva Factura",
	kpiDraft: "Borrador",
	kpiSent: "Enviadas",
	kpiPaid: "Pagadas",
	kpiOverdue: "Vencidas",
	kpiPartiallyPaid: "Parcialmente Pagadas",
	invoicesExported: "{{count}} facturas exportadas",
	csvNumber: "Número",
	csvClient: "Cliente",
	csvEmail: "Email",
	csvIssueDate: "Fecha Emisión",
	csvDueDate: "Vencimiento",
	csvTotal: "Total",
	csvStatus: "Estado",
	bulkSend: "Enviar",
	bulkMarkPaid: "Marcar como pagada",
	bulkSent: "{{count}} facturas enviadas",
	bulkPaid: "{{count}} facturas marcadas como pagadas",
	noDraftToSend: "Ninguna factura en borrador seleccionada",
	noInvoicesToPay: "Ninguna factura enviada/vencida seleccionada",
	registerPayment: "Registrar Pago",
	remainingAmount: "Saldo pendiente",
	paymentAmount: "Importe",
	fullPayment: "Pago Total",
	paymentDate: "Fecha de Pago",
	paymentMethod: "Método de Pago",
	selectMethod: "Seleccionar método...",
	methodTransfer: "Transferencia Bancaria",
	methodMBWay: "MB WAY",
	methodMultibanco: "Multibanco",
	methodCash: "Efectivo",
	methodCheck: "Cheque",
	methodCard: "Tarjeta",
	methodOther: "Otro",
	paymentReference: "Referencia",
	referencePlaceholder: "Nº comprobante...",
	paymentNotes: "Notas",
	notesPlaceholder: "Notas opcionales...",
	cancel: "Cancelar",
	confirmPayment: "Confirmar Pago",
	paymentRegistered: "Pago registrado con éxito",
	paymentError: "Error al registrar pago",
	paymentsHistory: "Historial de Pagos",
	paymentProgress: "Progreso de Pago",
	totalPaidLabel: "Pagado",
	remainingLabel: "Pendiente",
	noPayments: "Sin pagos registrados"
};
var products_default$1 = {
	title: "Productos",
	addProduct: "Añadir Producto",
	editProduct: "Editar Producto",
	productName: "Nombre del Producto",
	category: "Categoría",
	categories: "Categorías",
	sku: "SKU",
	stock: "Stock",
	price: "Precio",
	cost: "Coste",
	margin: "Margen",
	active: "Activo",
	inactive: "Inactivo",
	noProducts: "Sin productos",
	variants: "Variantes",
	images: "Imágenes"
};
var auth_default$1 = {
	welcomeBack: "Bienvenido de nuevo",
	signInSubtitle: "Inicia sesión en tu cuenta para continuar",
	email: "Dirección de email",
	emailPlaceholder: "tu@empresa.com",
	password: "Contraseña",
	forgotPassword: "¿Olvidaste la contraseña?",
	signIn: "Entrar",
	noAccount: "¿No tienes cuenta?",
	createAccount: "Crear cuenta",
	invalidCredentials: "Email o contraseña inválidos",
	welcomeBackSuccess: "¡Bienvenido de nuevo!",
	signUp: "Crear Cuenta",
	signUpSubtitle: "Crea tu cuenta para empezar",
	fullName: "Nombre completo",
	confirmPassword: "Confirmar contraseña",
	alreadyHaveAccount: "¿Ya tienes cuenta?",
	authHeroTitle: "Convierte leads en clientes",
	authHeroSubtitle: "con el CRM más inteligente",
	benefit1: "Gestión de contactos simplificada",
	benefit2: "Automatización de ventas con IA",
	benefit3: "Informes en tiempo real",
	benefit4: "Integraciones con WhatsApp y Email",
	socialProof: "Más de 500 empresas ya confían en FastCRM",
	testimonial: "\"Aumentamos las ventas un 40% en el primer trimestre. FastCRM revolucionó nuestra operación comercial.\"",
	testimonialAuthor: "— João Silva, CEO de TechStart",
	privacy: "Privacidad",
	terms: "Términos"
};
var reports_default$1 = {
	sales_performance: "Rendimiento de Ventas",
	sales_subtitle: "Análisis completo del pipeline, conversiones e ingresos",
	period: "Período",
	this_week: "Esta semana",
	this_month: "Este mes",
	this_quarter: "Trimestre",
	this_year: "Este año",
	refresh: "Actualizar",
	"export": "Exportar",
	pipeline_value: "Pipeline Total",
	won_revenue: "Ingresos Ganados",
	win_rate: "Tasa de Conversión",
	avg_cycle: "Ciclo Medio",
	proposal_conversion: "Conversión Propuestas",
	mql_to_sql: "MQL → SQL",
	weekly_lead_flow: "Flujo Semanal de Leads",
	by_source: "por fuente",
	won_revenue_by_month: "Ingresos por Mes",
	last_12_months: "Últimos 12 meses",
	arr_trend: "Tendencia de Ingresos",
	cumulative: "Acumulada",
	conversion_funnel: "Embudo de Conversión",
	this_quarter_label: "Este Trimestre",
	last_quarter_label: "Trimestre Anterior",
	vs_last_quarter: "vs trimestre anterior",
	sales_velocity: "Velocidad de Ventas",
	velocity_formula: "negocios × valor medio × win rate ÷ ciclo medio",
	deals: "Negocios",
	avg_value: "Valor Medio",
	cycle_days: "Ciclo (días)",
	velocity_per_day: "por día",
	top_performers: "Top Performers",
	deals_won: "negocios ganados",
	no_data: "Sin datos",
	source_analysis: "Análisis por Fuente",
	lead_sources: "Fuentes de leads",
	active_deals: "negocios activos",
	no_leads: "Sin leads en este período",
	no_opportunities: "Sin oportunidades",
	loading: "Cargando...",
	stage_duration_heatmap: "Mapa de Duración por Etapa",
	stage_duration_subtitle: "Tiempo promedio de los negocios en cada etapa del pipeline",
	stage_avg_days: "prom",
	stage_deals_count: "negocios",
	stage_expected: "Esperado",
	stage_under_expected: "Bajo lo esperado",
	stage_on_track: "En plazo",
	stage_over_expected: "Sobre lo esperado",
	deal_forecast_chart: "Previsión de Negocios por Etapa",
	deal_forecast_subtitle: "Ingresos proyectados según la probabilidad del pipeline",
	deal_forecast_total: "Valor Total",
	deal_forecast_weighted: "Valor Ponderado",
	deal_forecast_probability: "Probabilidad",
	deal_forecast_total_weighted: "Pipeline Ponderado Total",
	deal_forecast_deals: "negocios"
};
var meetings_default$1 = {
	transcript_title: "Transcripción de la Reunión",
	transcript_duration: "Duración",
	transcript_speakers: "participantes",
	transcript_sentiment: "Sentimiento",
	transcript_sentimentPositive: "Positivo",
	transcript_sentimentNegative: "Negativo",
	transcript_sentimentNeutral: "Neutro",
	transcript_sentimentMixed: "Mixto",
	transcript_aiSummary: "Resumen IA",
	transcript_keyMoments: "Momentos clave",
	transcript_topics: "Temas",
	transcript_actionItems: "Acciones",
	transcript_search: "Buscar en la transcripción...",
	transcript_filterAll: "Todos",
	transcript_filterSpeaker: "Orador",
	transcript_showKeyOnly: "Solo momentos clave",
	transcript_decision: "Decisión",
	transcript_action_item: "Acción",
	transcript_question: "Pregunta",
	transcript_objection: "Objeción",
	transcript_insight: "Insight",
	transcript_commitment: "Compromiso",
	transcript_processing: "Procesando",
	transcript_completed: "Completada",
	transcript_failed: "Fallida",
	transcript_pending: "Pendiente",
	transcript_analyze: "Analizar con IA",
	transcript_reanalyze: "Re-analizar",
	transcript_noTranscript: "No se encontró grabación para esta reunión.",
	transcript_noSegments: "No se encontraron segmentos.",
	transcript_assignee: "Responsable",
	transcript_dueDate: "Fecha límite",
	transcript_confidence: "Confianza",
	transcript_host: "Anfitrión",
	transcript_client: "Cliente",
	transcript_attendee: "Participante",
	transcript_exportPdf: "Exportar PDF",
	transcript_copyText: "Copiar texto",
	transcript_backToMeeting: "Volver a la reunión",
	transcript_statusLabel: "Estado",
	transcript_keyMoment: "Momento clave",
	transcript_viewTranscript: "Ver Transcripción",
	recording_upload: "Subir Grabación",
	recording_dropzone: "Arrastra tu archivo de audio o video aquí",
	recording_dropzoneHint: "MP3, WAV, WebM, OGG, MP4, QuickTime",
	recording_uploading: "Subiendo grabación...",
	recording_uploadSuccess: "Grabación subida con éxito",
	recording_uploadFailed: "Error al subir",
	recording_maxSize: "Tamaño máximo: 500MB",
	recording_invalidType: "Tipo de archivo inválido",
	recording_crmLinks: "Entidades CRM Vinculadas",
	recording_linkedContact: "Contacto",
	recording_linkedDeal: "Negocio",
	recording_linkedCompany: "Empresa",
	recording_autoLinked: "Vinculado automáticamente",
	recording_manualLink: "Vinculación manual",
	recording_confirmUpload: "Confirmar Subida"
};
var ask_default$1 = {
	title: "Ask FastCRM",
	subtitle: "Inteligencia de ingresos a tu disposición.",
	emptyTitle: "Pregunta sobre tus ingresos",
	emptyDescription: "Consulta tu pipeline, previsiones y negocios — y actúa sobre los resultados.",
	placeholder: "Pregunta sobre tus ingresos...",
	recent: "Recientes",
	suggested: "Sugeridos",
	chipsDealsAtRisk: "Negocios en riesgo",
	chipsNoActivity: "Sin actividad en 14 días",
	chipsNoNextStep: "Sin próximo paso",
	chipsClosingThisMonth: "Cierran este mes",
	chipsStuckInStage: "Estancados en fase",
	chipsHighValue: "Negocios de alto valor",
	autoRisk: "¿Qué negocios están en riesgo?",
	autoClose: "¿Qué cierra este mes?",
	autoStuck: "¿Qué negocios están estancados en fase?",
	autoNoActivity: "Negocios sin actividad en 14 días",
	autoNextStep: "Negocios sin próximo paso",
	autoHighValue: "Mostrar negocios de mayor valor",
	autoPipeline: "¿Cómo está mi pipeline?",
	autoForecast: "¿Qué bloquea mi previsión?",
	autoRemind: "Recordarme si sin actividad en 7 días",
	autoAlert: "Alertarme cuando negocios estén en riesgo",
	autoFollowUp: "Crear seguimiento cuando negocio entre en Propuesta",
	autoNotify: "Notificarme si fecha de cierre es en 3 días",
	autoInvoice: "Alertarme cuando factura esté vencida",
	autoAutoAssign: "Asignar automáticamente negocios de alto valor",
	autoContactReply: "Notificarme si contacto no respondió en 14 días",
	autoNewContact: "Crear tarea cuando nuevo contacto es creado",
	autoAssignContact: "Asignar nuevos contactos al equipo SDR",
	autoDueDate: "Notificarme 3 días antes del vencimiento de factura",
	resultHealthRisk: "Riesgo",
	resultHealthWatch: "Atención",
	resultHealthOk: "Ok",
	resultEmpty: "No se encontró nada para esa consulta.",
	resultTry: "Prueba:",
	resultTryOneOf: "Prueba una de estas:",
	resultViewAll: "Ver todos ({{count}})",
	resultMore: "Más…",
	resultAffect: "Esto afectará {{count}} elementos",
	resultAndMore: "…y {{count}} más",
	resultConfirmProceed: "{{label}} — confirma para continuar.",
	resultConfirm: "Confirmar",
	resultCancel: "Cancelar",
	emptyChip7d: "Sin actividad 7d",
	emptyChip14d: "Sin actividad 14d",
	emptyChip30d: "Sin actividad 30d",
	emptyChipQuery7d: "Negocios sin actividad en 7 días",
	emptyChipQuery14d: "Negocios sin actividad en 14 días",
	emptyChipQuery30d: "Negocios sin actividad en 30 días",
	autoNewRule: "Nueva regla de automatización",
	autoWhen: "Cuando",
	autoIf: "Si",
	autoThen: "Entonces",
	autoNoActivityFor: "Sin actividad durante",
	autoDays: "días",
	autoDealEntersStage: "Negocio entra en fase",
	autoStageName: "Nombre de fase",
	autoOverdueBy: "Vencida hace más de",
	autoDueDateIn: "Fecha de vencimiento en",
	autoStatusChangesTo: "Estado cambia a",
	autoStatusPaid: "Pagada",
	autoStatusOverdue: "Vencida",
	autoStatusCancelled: "Cancelada",
	autoStatusDraft: "Borrador",
	autoCreateTask: "Crear tarea:",
	autoTaskTitle: "Título de tarea",
	autoDueIn: "Vence en",
	autoPriorityHigh: "Alta",
	autoPriorityMedium: "Media",
	autoPriorityLow: "Baja",
	autoAlertLabel: "Alerta:",
	autoNotifyLabel: "Notificar:",
	autoMessage: "Mensaje",
	autoMoveToStage: "Mover a fase:",
	autoAssign: "Asignar:",
	autoAssignRule: "Regla de asignación",
	autoMarkAtRisk: "Marcar como en riesgo",
	autoQuota: "{{count}} de {{max}} automatizaciones usadas",
	autoUpgradeUnlimited: "Upgrade para ilimitado",
	autoDoneEditing: "Finalizar edición",
	autoEdit: "Editar",
	autoConfirmActivate: "Confirmar y Activar",
	autoActivating: "Activando…",
	autoLimitReached: "Límite alcanzado — Upgrade",
	autoObjDeal: "Negocio",
	autoObjContact: "Contacto",
	autoObjInvoice: "Factura",
	nudgeAskButton: "Ask FastCRM"
};
var procurement_default$1 = {
	title: "Compras",
	dashboard: "Dashboard Compras",
	suppliers: "Proveedores",
	requests: "Solicitudes",
	orders: "Órdenes de Compra",
	receipts: "Recepción",
	invoices: "Facturas Proveedor",
	addSupplier: "Añadir Proveedor",
	editSupplier: "Editar Proveedor",
	supplierName: "Nombre del Proveedor",
	vatNumber: "NIF/CIF",
	paymentTerms: "Condiciones de Pago",
	category: "Categoría",
	address: "Dirección",
	iban: "IBAN",
	status: "Estado",
	active: "Activo",
	inactive: "Inactivo",
	newRequest: "Nueva Solicitud",
	urgency: "Urgencia",
	costCenter: "Centro de Costes",
	totalEstimated: "Total Estimado",
	approve: "Aprobar",
	reject: "Rechazar",
	approved: "Aprobada",
	rejected: "Rechazada",
	pending: "Pendiente",
	draft: "Borrador",
	newOrder: "Nueva Orden de Compra",
	poNumber: "Nº OC",
	expectedDelivery: "Entrega Prevista",
	totalAmount: "Importe Total",
	generatePO: "Generar Orden de Compra",
	sent: "Enviada",
	confirmed: "Confirmada",
	partial: "Parcial",
	received: "Recibida",
	closed: "Cerrada",
	cancelled: "Cancelada",
	awaiting_receipt: "Esperando Recepción",
	newReceipt: "Nueva Recepción",
	quantityReceived: "Ctd. Recibida",
	quantityOrdered: "Ctd. Pedida",
	newInvoice: "Nueva Factura",
	invoiceNumber: "Nº Factura",
	invoiceDate: "Fecha Factura",
	dueDate: "Fecha Vencimiento",
	paid: "Pagada",
	overdue: "Vencida",
	totalPurchasesMonth: "Compras este Mes",
	pendingRequests: "Solicitudes Pendientes",
	unpaidInvoices: "Facturas Pendientes",
	activeOrders: "Pedidos Activos",
	description: "Descripción",
	quantity: "Cantidad",
	unitPrice: "Precio Unitario",
	estimatedPrice: "Precio Estimado",
	addItem: "Añadir Artículo",
	items: "Artículos",
	notes: "Notas",
	noSuppliers: "Sin proveedores",
	noSuppliersHint: "Añada proveedores para gestionar el catálogo y crear solicitudes de compra.",
	noRequests: "Sin solicitudes",
	noRequestsHint: "Cree una solicitud de compra para iniciar el proceso de adquisición.",
	noOrders: "Sin órdenes",
	noOrdersHint: "Las órdenes de compra se crean a partir de solicitudes aprobadas o RFQs adjudicadas.",
	noReceipts: "Sin recepciones",
	noReceiptsHint: "Registre recepciones de mercancías asociadas a órdenes de compra.",
	noInvoices: "Sin facturas",
	noInvoicesHint: "Registre facturas de proveedor asociadas a órdenes recibidas.",
	noCatalogEntriesHint: "Añada productos al catálogo para comparar precios y proveedores.",
	low: "Baja",
	medium: "Media",
	high: "Alta",
	critical: "Crítica",
	supplier: "Proveedor",
	selectSupplier: "Seleccionar proveedor",
	selectPO: "Seleccionar orden de compra",
	general: "General",
	services: "Servicios",
	materials: "Materiales",
	technology: "Tecnología",
	other: "Otro",
	supplierProducts: "Catálogo Proveedores",
	addCatalogEntry: "Añadir al Catálogo",
	editCatalogEntry: "Editar Catálogo",
	noCatalogEntries: "Sin entradas de catálogo",
	catalogPrice: "Precio Catálogo",
	leadTime: "Plazo Entrega",
	preferred: "Preferido",
	qualityScore: "Calidad",
	reliabilityScore: "Fiabilidad",
	recommended: "Recomendado",
	chooseThis: "Elegir",
	setAsDefault: "Establecer por defecto",
	suggestSupplier: "Sugerir Proveedor",
	suggesting: "Sugiriendo...",
	noSuggestionsAvailable: "Sin sugerencias — añada proveedores al catálogo primero",
	product: "Producto",
	selectProduct: "Seleccionar producto",
	searchProduct: "Buscar producto...",
	save: "Guardar",
	score: "Puntuación",
	converted: "Convertida",
	importPrices: "Importar Precios",
	priceImport: "Importación de Precios",
	uploadPriceTable: "Subir Tabla de Precios",
	columnMapping: "Mapeo de Columnas",
	preview: "Vista Previa",
	confirm: "Confirmar",
	pricingMode: "Tipo de Precio",
	netPriceOnly: "Precio Neto (coste)",
	rrpOnly: "PVP / Precio Recomendado",
	netAndRrp: "Neto + PVP",
	discountGlobal: "Descuento Global %",
	discountByCategory: "Descuento por Categoría",
	marginRule: "Regla de Margen",
	matched: "Asociado",
	unmatched: "Sin asociar",
	needsReview: "Revisión",
	commitImport: "Confirmar Importación",
	importCompleted: "Importación Completada",
	created: "Creados",
	updated: "Actualizados",
	errors: "Errores",
	newImport: "Nueva Importación",
	projects: "Proyectos",
	procurementProjects: "Proyectos de Compras",
	rfq: "Solicitud de Cotización",
	rfqs: "Solicitudes de Cotización",
	createRFQ: "Crear RFQ",
	sendRFQ: "Enviar RFQ",
	quotes: "Cotizaciones",
	award: "Adjudicar",
	comparison: "Comparación",
	qtyToBuy: "A Comprar",
	qtyInStock: "En Stock",
	qtySold: "Ctd. Vendida",
	selectWinner: "Seleccionar Ganador",
	procurementNeeds: "Necesidades de Compra",
	projectItems: "Items del Proyecto",
	createProject: "Crear Proyecto",
	proposalWon: "Propuesta Aceptada",
	noProjects: "Sin proyectos de compras",
	noRFQs: "Sin solicitudes de cotización",
	registerQuote: "Registrar Cotización",
	awardAndGeneratePO: "Adjudicar y Generar OC",
	waitingProcurement: "Esperando Compras",
	delivered: "Entregado",
	generatePDF: "Generar PDF",
	exportPDF: "Exportar PDF",
	buyerInfo: "Info Comprador",
	deliveryLocation: "Lugar de Entrega",
	quoteValidity: "Validez de la Cotización",
	incoterm: "Incoterm",
	currency: "Moneda",
	rfqNumber: "Nº RFQ",
	buyerName: "Nombre del Comprador",
	buyerEmail: "Email del Comprador",
	unit: "Unidad",
	lineNumber: "Línea",
	discountPercent: "Descuento %",
	vatPercent: "IVA %",
	portalToken: "Token Portal",
	respondedAt: "Respondido el",
	submittedViaPortal: "Vía Portal",
	supplierPortal: "Portal Proveedor",
	submitQuote: "Enviar Cotización",
	quoteSubmitted: "Cotización Enviada",
	invalidToken: "Token inválido o expirado",
	packSize: "Tamaño Pack",
	loading: "Cargando...",
	date: "Fecha",
	topSuppliers: "Top Proveedores",
	ordersByStatus: "Pedidos por Estado",
	noData: "Sin datos",
	importPriceTable: "Importar Tabla de Precios",
	importPriceTableDesc: "Importe ficheros Excel o CSV con precios de proveedores y actualice el catálogo automáticamente.",
	noProjectsHint: "Acepte una propuesta con productos para crear uno.",
	name: "Nombre",
	origin: "Origen",
	view: "Ver",
	projectNotFound: "Proyecto no encontrado.",
	stockAtCreation: "Stock (creación)",
	purchaseNeeds: "Necesidades de Compra",
	needed: "Necesario",
	available: "Disponible",
	rfqsTitle: "Solicitudes de Cotización (RFQs)",
	titleLabel: "Título",
	deadline: "Fecha Límite",
	selectDate: "Seleccionar fecha...",
	itemsCount: "Artículos ({{count}} necesidades abiertas)",
	suppliersToInvite: "Proveedores a invitar",
	cancel: "Cancelar",
	createRFQTitle: "Crear Solicitud de Cotización (RFQ)",
	titleOptional: "Título (opcional)",
	sourceProposal: "Propuesta de origen",
	responseDeadline: "Fecha Límite de Respuesta",
	searchByTitleNumberProject: "Buscar por título, nº RFQ o proyecto...",
	allStatuses: "Todos los estados",
	statusDraft: "Borrador",
	statusSent: "Enviado",
	statusReceivingQuotes: "Recibiendo cotizaciones",
	statusEvaluated: "Evaluado",
	statusAwarded: "Adjudicado",
	statusClosed: "Cerrado",
	noRFQsFound: "No se encontraron RFQs con los filtros aplicados.",
	noRFQsHint: "Sin RFQs. Cree uno desde un Proyecto de Compras.",
	project: "Proyecto",
	createdDate: "Fecha Creación",
	sortCreatedDesc: "Creación ↓",
	sortCreatedAsc: "Creación ↑",
	sortDueDesc: "Fecha Límite ↓",
	sortDueAsc: "Fecha Límite ↑",
	rfqsDashboard: "Dashboard RFQs",
	rfqsDashboardSubtitle: "Resumen de solicitudes de cotización y plazos",
	viewAll: "Ver Todos",
	activeRFQs: "RFQs Activas",
	totalRFQs: "Total RFQs",
	expired: "Expiradas",
	expiringSoon: "Por Expirar (7 días)",
	statusDistribution: "Distribución por Estado",
	deadlineTimeline: "Timeline de Plazos",
	noDeadlineRFQs: "Sin RFQs con plazo definido",
	daysLate: "{{count}}d atrasado",
	today: "Hoy",
	daysRemaining: "{{count}}d restantes",
	urgentRFQs: "RFQs Urgentes",
	urgencyExpired: "Expirado",
	urgency3days: "≤3 días",
	urgency7days: "≤7 días",
	urgencySafe: ">7 días",
	rfqNotFound: "RFQ no encontrado.",
	invitedSuppliers: "Proveedores Invitados",
	addSupplierToRFQ: "Añadir Proveedor al RFQ",
	noSuppliersAdded: "Ningún proveedor añadido.",
	email: "Email",
	sentAt: "Enviado el",
	rfqItems: "Artículos del RFQ",
	noItemsInRFQ: "Ningún artículo en este RFQ.",
	sku: "SKU",
	specNotes: "Notas",
	quotesTab: "Cotizaciones",
	analysisTab: "Análisis & Sugerencia",
	historyTab: "Historial",
	registerQuoteTable: "Registrar Cotización (Tabla)",
	importQuoteOCR: "Importar Cotización (PDF/OCR)",
	individualQuote: "Cotización Individual",
	awardAndGeneratePOCount: "Adjudicar y Generar OC ({{count}})",
	readOnly: "Solo lectura",
	deadlineLabel: "Plazo",
	companyLabel: "Empresa",
	buyerLabel: "Comprador",
	setDeadline: "Definir...",
	days: "días",
	generatedPOs: "Órdenes de Compra Generadas",
	value: "Valor",
	registerQuoteTitle: "Registrar Cotización",
	item: "Artículo",
	selectItem: "Seleccionar artículo",
	unitPriceEur: "Precio Unitario (€)",
	leadTimeDays: "Plazo (días)",
	add: "Añadir",
	requestForQuotation: "Solicitud de Cotización",
	quoteSubmittedSuccess: "¡Cotización enviada con éxito!",
	quoteSubmittedMessage: "Su propuesta ha sido registrada con éxito. Será contactado después del análisis de las cotizaciones.",
	errorLabel: "Error",
	fillAtLeastOnePrice: "Rellene al menos un precio unitario.",
	itemsProposal: "Artículos — Rellene su Propuesta",
	unitPriceRequired: "Precio Unitario *",
	personalLink: "Este enlace es personal y no debe ser compartido.",
	noSupplierWarningTitle: "Artículos sin proveedor recomendado",
	noSupplierWarningDesc: "{{missing}} de los {{total}} artículos seleccionados no tienen proveedor recomendado. El RFQ se creará sin proveedores preseleccionados. ¿Continuar?",
	"continue": "Continuar",
	csvProduct: "Producto",
	csvSKU: "SKU",
	csvStockAvailable: "Stock Disponible",
	csvDemand: "Demanda",
	csvShortage: "Faltante",
	csvUrgentDate: "Fecha Urgente",
	csvSupplier: "Proveedor",
	csvStatus: "Estado",
	supplierCreated: "Proveedor creado",
	supplierUpdated: "Proveedor actualizado",
	supplierRemoved: "Proveedor eliminado",
	errorCreatingSupplier: "Error al crear proveedor",
	errorUpdatingSupplier: "Error al actualizar proveedor",
	errorRemovingSupplier: "Error al eliminar proveedor",
	requestCreated: "Solicitud creada",
	errorCreatingRequest: "Error al crear solicitud",
	requestApproved: "Solicitud aprobada",
	requestRejected: "Solicitud rechazada",
	errorApprovingRequest: "Error al aprobar solicitud",
	errorRejectingRequest: "Error al rechazar solicitud",
	orderCreated: "Orden de compra creada",
	errorCreatingOrder: "Error al crear orden de compra",
	statusUpdated: "Estado actualizado",
	errorUpdatingStatus: "Error al actualizar estado",
	receiptRegistered: "Recepción registrada",
	errorRegisteringReceipt: "Error al registrar recepción",
	invoiceRegistered: "Factura registrada",
	errorRegisteringInvoice: "Error al registrar factura",
	invoiceStatusUpdated: "Estado de factura actualizado",
	errorUpdatingInvoiceStatus: "Error al actualizar estado de factura",
	catalogEntryCreated: "Entrada de catálogo creada",
	errorCreatingCatalogEntry: "Error al crear entrada de catálogo",
	catalogEntryUpdated: "Entrada de catálogo actualizada",
	errorUpdatingCatalogEntry: "Error al actualizar entrada de catálogo",
	catalogEntryRemoved: "Entrada de catálogo eliminada",
	errorRemovingCatalogEntry: "Error al eliminar entrada de catálogo",
	ordersCreatedCount: "{{count}} orden(es) de compra creada(s)",
	errorConvertingRequest: "Error al convertir solicitud en orden de compra",
	posCreatedSuccess: "¡{{count}} Orden(es) de Compra creada(s)!",
	viewPurchaseOrders: "Ver Órdenes de Compra",
	pdfGeneratedSuccess: "¡PDF generado con éxito!",
	errorGeneratingPDF: "Error al generar PDF",
	convertToInvoice: "Convertir en Factura",
	invoiceCreatedFromPO: "Factura creada desde orden de compra",
	errorConvertingToInvoice: "Error al convertir en factura",
	importSuppliers: "Importar Proveedores",
	importSuppliersDesc: "Importe proveedores desde un fichero CSV o Excel.",
	importCatalogPrices: "Importar Precios",
	importCatalogPricesDesc: "Actualice precios en lote desde un fichero CSV o Excel.",
	uploadFile: "Subir Fichero",
	selectFile: "Seleccionar fichero",
	dragDropHint: "Arrastre un fichero o haga clic para seleccionar",
	supportedFormats: "Formatos soportados: CSV, XLSX, XLS",
	parsing: "Procesando...",
	validating: "Validando...",
	importing: "Importando...",
	importComplete: "Importación completa",
	importError: "Error en la importación",
	rowsFound: "{{count}} filas encontradas",
	validRows: "{{count}} válidas",
	invalidRows: "{{count}} inválidas",
	nameRequired: "Nombre obligatorio",
	invalidEmail: "Email inválido",
	suppliersImported: "{{count}} proveedor(es) importado(s)",
	catalogPricesImported: "{{count}} precio(s) actualizado(s)",
	exportCSV: "Exportar CSV",
	dashboardEmptyTitle: "Bienvenido al módulo de Compras",
	dashboardEmptyDesc: "Comience añadiendo proveedores y luego cree solicitudes de compra para iniciar el flujo.",
	getStartedStep1: "1. Añada proveedores al sistema",
	getStartedStep2: "2. Cree solicitudes de compra",
	getStartedStep3: "3. Apruebe y convierta en órdenes de compra",
	nif: "CIF",
	proposalLabel: "Propuesta",
	moq: "MOQ",
	phone: "Teléfono"
};
var performance_default$1 = {
	title: "Sales Performance Engine",
	description: "Rendimiento de ventas alineado con ingresos",
	recalculate: "Recalcular",
	closedRevenue: "Ingresos Cerrados",
	pipelineGenerated: "Pipeline Generado",
	meetingsHeld: "Reuniones Realizadas",
	activePerformers: "Performers Activos",
	weeklyLeaderboard: "Leaderboard Semanal",
	viewAll: "Ver todo",
	noPerformanceData: "Sin datos de rendimiento.",
	noPerformanceDataHint: "Haz clic en \"Recalcular\" para generar scores.",
	revenue: "ingresos",
	meetings: "reuniones",
	points: "puntos",
	activeChallenges: "Desafíos Activos",
	createChallenge: "Crear Desafío",
	noChallenges: "Ningún desafío activo",
	daysRemaining: "{{count}}d restantes",
	activeGoals: "Metas Activas",
	manage: "Gestionar",
	noGoals: "Ninguna meta definida",
	recognitions: "Reconocimientos",
	noRecognitions: "Sin reconocimientos aún"
};
var marketplace_default$1 = {
	title: "Marketplace",
	sell: "Vender",
	searchPlaceholder: "Buscar productos, marcas, categorías...",
	searchInMarketplace: "Buscar en el marketplace...",
	search: "Buscar",
	filters: "Filtros",
	allCategories: "Todas",
	clear: "Limpiar",
	clearFilters: "Limpiar filtros",
	results: "resultado",
	resultsPlural: "resultados",
	noResults: "Sin resultados",
	adjustFilters: "Intenta ajustar los filtros",
	emptyMarketplace: "El marketplace está vacío",
	beFirstToPublish: "¡Sé el primero en publicar un anuncio!",
	createListing: "Crear Anuncio",
	seeMore: "ver más",
	featured: "Destacados",
	mostRecent: "Más Recientes",
	promoBanner: "¡Compra y vende de forma segura entre usuarios!",
	"new": "Nuevo",
	trustSafePurchase: "Compra Segura",
	trustSafePurchaseDesc: "Transacciones protegidas",
	trustNationalShipping: "Envío Nacional",
	trustNationalShippingDesc: "A todo el país",
	trustVerifiedSellers: "Vendedores Verificados",
	trustVerifiedSellersDesc: "Perfiles certificados",
	trustDirectChat: "Chat Directo",
	trustDirectChatDesc: "Habla con el vendedor",
	condition: "Condición",
	conditionAny: "Cualquiera",
	conditionNew: "Nuevo",
	conditionLikeNew: "Como nuevo",
	conditionUsed: "Usado",
	conditionForParts: "Para piezas",
	minPrice: "Precio mín.",
	maxPrice: "Precio máx.",
	location: "Ubicación",
	locationPlaceholder: "Ciudad...",
	listingNotFound: "Anuncio no encontrado",
	loading: "Cargando...",
	noPhoto: "Sin foto",
	photos: "Fotos",
	video: "Vídeo",
	dragToRotate: "Arrastra para rotar",
	views: "visualizaciones",
	description: "Descripción",
	seller: "Vendedor",
	memberSince: "Miembro desde",
	viewProfile: "Ver perfil",
	contact: "Contactar",
	buyNow: "Comprar ahora",
	makeOffer: "Hacer Oferta",
	sendOffer: "Enviar Oferta",
	sendMessage: "Enviar Mensaje",
	messagePlaceholder: "Enviar mensaje al vendedor...",
	reportListing: "Denunciar anuncio",
	reportTitle: "Denunciar Anuncio",
	reportReasonPlaceholder: "Motivo de la denuncia",
	reportDetailsPlaceholder: "Detalles adicionales (opcional)",
	sendReport: "Enviar Denuncia",
	reportSpam: "Spam",
	reportFake: "Anuncio falso",
	reportInappropriate: "Contenido inapropiado",
	reportScam: "Fraude/Estafa",
	reportOther: "Otro",
	relatedProducts: "Productos similares",
	protectedPayment: "Pago Protegido",
	protectedPaymentDesc: "Compra segura",
	nationalShipping: "Envío Nacional",
	nationalShippingDesc: "Portugal continental",
	returns14Days: "Devoluciones 14 días",
	returns14DaysDesc: "Garantía de satisfacción",
	secureCheckout: "Checkout Seguro",
	secureCheckoutDesc: "Datos encriptados",
	manageMy: "Gestionar Mis Anuncios",
	sponsored: "Patrocinado",
	highlight: "Destacado",
	information: "Información",
	howItWorks: "Cómo funciona",
	feesAndCommissions: "Tarifas y comisiones",
	premiumProgram: "Programa Premium",
	legal: "Legal",
	termsAndConditions: "Términos y Condiciones",
	privacyPolicy: "Política de Privacidad",
	footerDescription: "Compra y vende de forma segura. Comisión transparente del 5% (3% para vendedores Premium).",
	allRightsReserved: "Todos los derechos reservados.",
	myListings: "Mis Anuncios",
	boost: "Impulsar",
	newListing: "Nuevo Anuncio",
	active: "Activos",
	activeCount: "Activos",
	paused: "Pausados",
	sold: "Vendidos",
	all: "Todos",
	noListingsStatus: "Ningún anuncio con este estado.",
	startSelling: "¡Empieza a vender hoy!",
	startSellingDesc: "Publica tu primer anuncio y llega a miles de compradores interesados.",
	instantPublishing: "Publicación instantánea",
	thousandsBuyers: "Miles de compradores",
	safeTransactions: "Transacciones seguras",
	createFirstListing: "Crear Primer Anuncio",
	shareMarketplace: "Compartir Marketplace",
	statusActive: "Activo",
	statusPaused: "Pausado",
	statusSold: "Vendido",
	statusFlagged: "En revisión",
	statusRemoved: "Eliminado",
	edit: "Editar",
	pause: "Pausar",
	reactivate: "Reactivar",
	remove: "Eliminar",
	favorites: "Favoritos",
	noFavorites: "Aún no tienes favoritos.",
	activity: "Actividad",
	markAllRead: "Marcar todas como leídas",
	noNotifications: "Sin notificaciones por ahora.",
	conversations: "Conversaciones",
	chat: "Chat",
	product: "Producto",
	makeProposal: "Hacer propuesta",
	advertisedPrice: "Precio anunciado",
	yourProposal: "Tu propuesta",
	sendProposal: "Enviar propuesta",
	createListingTitle: "Crear Anuncio",
	aiAssistant: "Asistente IA",
	listingCompleteness: "Completitud del anuncio",
	media: "Media",
	analysingPhoto: "Analizando tu foto con IA...",
	fillAllAI: "Rellenar todo con IA",
	generatePhotosAI: "Generar fotos con IA",
	searchWeb: "Buscar en internet",
	generatingImages: "Generando imágenes con IA (puede tardar ~30s)...",
	searchingImages: "Buscando imágenes en internet...",
	generate360AI: "Generar 360° con IA",
	generating360: "Generando 8 vistas 360° con IA (puede tardar ~60s)...",
	generate360Desc: "Genera automáticamente vistas 360° desde una foto o sube manualmente.",
	addVideoDesc: "Añade un vídeo corto del producto (máx 50MB).",
	addVideo: "Añadir vídeo",
	manual: "Manual",
	titleField: "Título",
	generateAI: "Generar con IA",
	titlePlaceholder: "Ej: iPhone 14 Pro Max 256GB",
	descriptionField: "Descripción",
	descriptionPlaceholder: "Describe el producto en detalle...",
	priceField: "Precio (€)",
	suggest: "Sugerir",
	belowMarket: "Por debajo del mercado",
	competitive: "Competitivo",
	aboveMarket: "Por encima del mercado",
	market: "Mercado",
	suggested: "Sugerido",
	category: "Categoría",
	auto: "Auto",
	select: "Seleccionar",
	locationField: "Ubicación",
	locationFieldPlaceholder: "Ej: Lisboa",
	boostListing: "Impulsar Anuncio",
	cpcSystem: "Sistema de subasta CPC – paga por clic",
	bidPerClick: "Puja por clic (€)",
	dailyBudget: "Presupuesto diario (€)",
	estimatedClicks: "Con {{bid}}€/clic y {{budget}}€/día, se estiman ~{{clicks}} clics/día",
	publishing: "Publicando...",
	publishListing: "Publicar Anuncio",
	back: "Volver",
	errorUploadPhotos: "Error al cargar fotos",
	errorUploadPhotos360: "Error al cargar fotos 360°",
	errorUploadVideo: "Error al cargar vídeo",
	videoTooLarge: "Vídeo demasiado grande (máx 50MB)",
	fillRequired: "Rellena título, descripción y precio.",
	listingFilledAI: "¡Anuncio rellenado con IA!",
	titleGenerated: "¡Título generado!",
	descriptionGenerated: "¡Descripción generada!",
	priceGenerated: "¡Precio sugerido!",
	categoryGenerated: "¡Categoría sugerida!",
	needTitleFirst: "Introduce un título primero para generar imágenes.",
	needTitleSearch: "Introduce un título primero para buscar.",
	imagesGenerated: "¡{{count}} imagen(es) generada(s) con IA!",
	imagesFound: "¡{{count}} imagen(es) encontrada(s) en internet!",
	noImagesFound: "No se encontraron imágenes en internet para este producto.",
	views360Generated: "¡{{count}} vistas 360° generadas con IA!",
	needPhotoFirst: "Sube al menos una foto primero.",
	basedOnAI: "Basado en análisis IA del producto",
	boostSales: "Impulsar Ventas",
	boostDesc: "Destaca tus anuncios y suscríbete al plan Premium",
	premiumSeller: "Vendedor Premium",
	premiumPrice: "9,99€/mes · Cancela cuando quieras",
	premiumBadge: "Badge Premium en el perfil",
	premiumCommission: "Comisión reducida: 3% (vs 5%)",
	premiumExtraListings: "+5 anuncios extra",
	premiumSupport: "Soporte prioritario",
	premiumPriority: "Prioridad en los resultados",
	subscribePremium: "Suscribir Premium",
	activeSince: "Activo desde {{date}}",
	highlightListings: "Destacar Anuncios",
	highlightDesc: "Dale visibilidad extra a un anuncio con destaque pago. Aparece arriba con badge \"Patrocinado\".",
	noActiveListings: "No tienes anuncios activos para destacar.",
	highlighted: "Destacado",
	highlightAction: "Destacar",
	highlightTitle: "Destacar \"{{title}}\"",
	"7days": "7 días",
	"14days": "14 días",
	"30days": "30 días",
	"7daysDesc": "Ideal para probar",
	"14daysDesc": "Más visibilidad",
	"30daysDesc": "Máxima exposición",
	boostHistory: "Historial de Destacados",
	boostActive: "Activo",
	boostExpired: "Expirado",
	impressions: "impresiones",
	clicks: "clics",
	restrictedAccess: "Acceso restringido",
	needApprovedSeller: "Necesitas ser un vendedor aprobado para acceder a esta página.",
	becomeSeller: "Convertirse en Vendedor",
	needAccount: "Necesitas una cuenta",
	needAccountDesc: "Para registrarte como vendedor, crea una cuenta o inicia sesión.",
	login: "Entrar",
	createAccount: "Crear Cuenta",
	applicationStatus: "Estado de la Candidatura",
	statusPending: "En Análisis",
	statusPendingDesc: "Tu candidatura está siendo analizada por el equipo.",
	statusApproved: "Aprobado",
	statusApprovedDesc: "¡Felicidades! Ya puedes publicar anuncios en el marketplace.",
	statusRejected: "Rechazado",
	statusSuspended: "Suspendido",
	statusSuspendedDesc: "Tu cuenta de vendedor está suspendida.",
	goToMarketplace: "Ir al Marketplace",
	personalInfo: "Información Personal",
	personalInfoDesc: "Cómo quieres aparecer en el marketplace",
	sellerName: "Nombre de vendedor",
	sellerNamePlaceholder: "El nombre que los compradores verán",
	aboutYou: "Sobre ti",
	aboutYouPlaceholder: "Cuenta un poco sobre ti y lo que vendes...",
	phone: "Teléfono",
	bankDetails: "Datos Bancarios",
	bankDetailsDesc: "Para recibir los pagos de tus ventas (95%)",
	bank: "Banco",
	bankPlaceholder: "Ej: Millennium BCP",
	accountHolder: "Titular de la Cuenta",
	accountHolderPlaceholder: "Nombre completo",
	fiscalData: "Datos Fiscales",
	fiscalDataDesc: "Opcional — necesario para facturación",
	taxNumber: "NIF",
	taxNumberPlaceholder: "Número de contribuyente",
	cancel: "Cancelar",
	submitting: "Enviando...",
	submitApplication: "Enviar Candidatura",
	fastPublishing: "Publicación rápida",
	onlyCommission: "Solo 5% comisión",
	safePayment: "Pago seguro",
	boostAvailable: "Destaque disponible",
	sellerArea: "Área del Vendedor",
	startSellingMarketplace: "Empieza a vender en el Marketplace",
	startSellingMarketplaceDesc: "Regístrate como vendedor para publicar anuncios, recibir ofertas y gestionar tus ventas.",
	registerAsSeller: "Registrarse como Vendedor",
	verified: "Verificado",
	viewPublicProfile: "Ver Perfil Público",
	activeListings: "Anuncios Activos",
	totalSales: "Total Ventas",
	netRevenue: "Ingresos Netos",
	rating: "Rating",
	reviews: "reseñas",
	quickActions: "Acciones Rápidas",
	messages: "Mensajes",
	analytics: "Analytics",
	publicProfileLink: "Link del Perfil Público",
	publicProfileLinkDesc: "Comparte este link en redes sociales para atraer compradores a tu perfil.",
	copy: "Copiar",
	linkCopied: "¡Link copiado!",
	offerTitle: "Hacer una Oferta",
	currentPrice: "Precio actual",
	yourOffer: "Tu oferta",
	belowAskedPrice: "{{percent}}% por debajo del precio pedido",
	offerMessage: "Mensaje (opcional)",
	offerMessagePlaceholder: "Añade un mensaje al vendedor...",
	sendOfferAmount: "Enviar Oferta — {{amount}} {{currency}}",
	recentSearches: "Búsquedas recientes",
	clearAll: "Limpiar todo",
	trending: "En tendencia",
	selectImage: "Por favor seleccione una imagen",
	imageTooLarge: "Imagen demasiado grande (máx. 5MB)",
	visualSearchDone: "¡Búsqueda visual completada!",
	visualSearchError: "No fue posible analizar la imagen",
	visualSearchFailed: "Error en la búsqueda visual",
	searchWithImage: "Buscar con imagen",
	downloadQR: "Descargar QR",
	marketplaceURL: "URL del Marketplace",
	quickShare: "Compartir rápido",
	openMarketplace: "Abrir Marketplace",
	seeOurMarketplace: "¡Ve nuestro Marketplace!",
	copyError: "No fue posible copiar el link",
	kpiViews: "Visualizaciones",
	kpiFavorites: "Favoritos",
	kpiMessages: "Mensajes",
	sortRecent: "Más recientes",
	sortPriceAsc: "Más baratos",
	sortPriceDesc: "Más caros",
	sortPopular: "Más populares",
	sortRecommended: "Recomendados",
	deliveryMode: "Entrega",
	deliveryAny: "Cualquier",
	deliveryShipping: "Envío",
	deliveryInPerson: "En mano",
	deliveryBoth: "Ambos",
	savedSearches: "Búsquedas guardadas",
	saveCurrentSearch: "Guardar búsqueda actual",
	noSavedSearches: "Sin búsquedas guardadas.",
	savedSearchDefault: "Búsqueda sin nombre",
	autocompleteSuggestions: "Sugerencias",
	reviewsTitle: "Valoraciones",
	writeReview: "Valorar",
	yourRating: "Tu valoración",
	reviewCommentPlaceholder: "Escribe un comentario sobre tu experiencia...",
	submitReview: "Enviar Valoración",
	noReviewsYet: "Sin valoraciones todavía.",
	ratingExcellent: "Excelente",
	ratingVeryGood: "Muy Bueno",
	ratingGood: "Bueno",
	ratingFair: "Regular",
	badgeVerified: "Verificado",
	badgeVerifiedDesc: "Identidad verificada por el equipo",
	badgeSuperSeller: "Super Vendedor",
	badgeSuperSellerDesc: "20+ ventas, rating ≥ 4.5 y 10+ valoraciones",
	badgeTopRated: "Mejor Valorado",
	badgeTopRatedDesc: "Rating medio ≥ 4.0 con 5+ valoraciones",
	badgeTrusted: "De Confianza",
	badgeTrustedDesc: "Más de 5 ventas completadas",
	badgeRookie: "Novato",
	badgeRookieDesc: "Nuevo en el marketplace",
	shippingMethod: "Método de entrega",
	shippingTabShip: "Envío postal",
	shippingTabMeetup: "Entrega en mano",
	loadingShipping: "Calculando opciones de envío...",
	meetupDesc: "Acuerda un lugar y hora con el vendedor para la entrega presencial.",
	meetupLocationPlaceholder: "Punto de encuentro (ej: Madrid, Centro comercial)",
	freeDelivery: "Gratis — sin costes de envío",
	ordersTitle: "Pedidos",
	ordersPurchases: "Compras",
	ordersSales: "Ventas",
	ordersNoPurchases: "Aún no has realizado compras.",
	ordersNoSales: "Aún no tienes ventas.",
	orderUnknownProduct: "Producto desconocido",
	orderStatusPending: "Pendiente",
	orderStatusPaid: "Pagado",
	orderStatusShipped: "Enviado",
	orderStatusDelivered: "Entregado",
	orderStatusCancelled: "Cancelado",
	orderTrackingCode: "Código de rastreo",
	orderCarrier: "Transportista",
	orderTrackingUrl: "URL de rastreo",
	orderMarkShipped: "Marcar como enviado",
	orderAddTracking: "Añadir rastreo",
	orderConfirmDelivery: "Confirmar entrega",
	orderViewListing: "Ver anuncio",
	orderMeetup: "Entrega en mano",
	chooseShipping: "Elige un método de entrega antes de comprar.",
	modTitle: "Moderación de Contenido",
	modDesc: "Gestiona denuncias y modera anuncios del marketplace",
	modPending: "pendientes",
	modReports: "Denuncias",
	modQueue: "Cola de Moderación",
	modNoReports: "Sin denuncias pendientes.",
	modNoQueue: "Ningún anuncio para moderar.",
	modSearchListings: "Buscar anuncios...",
	modRemove: "Eliminar",
	modDismiss: "Descartar",
	modApprove: "Aprobar",
	modReject: "Rechazar",
	loyaltyTitle: "Programa de Fidelidad",
	loyaltyDesc: "Gana puntos con tus compras y sube de nivel",
	loyaltyCurrentTier: "Nivel actual",
	loyaltyPoints: "puntos disponibles",
	loyaltyNextTier: "Próximo nivel",
	loyaltyPointsToGo: "puntos restantes",
	loyaltyHowToEarn: "Cómo ganar puntos",
	loyaltyEarnPurchase: "Compra en el marketplace",
	loyaltyEarnReview: "Escribe una valoración",
	loyaltyEarnReferral: "Invita a un amigo",
	loyaltyEarnMilestone: "Alcanza hitos de ventas",
	loyaltyHistory: "Historial de Puntos",
	loyaltyNoTransactions: "Sin transacciones de puntos.",
	loyaltyTierBronze: "Bronce",
	loyaltyTierSilver: "Plata",
	loyaltyTierGold: "Oro",
	loyaltyTierPlatinum: "Platino"
};
var security_default$1 = {
	moduleTitle: "Security Ops",
	dashboard: "Dashboard",
	partnerRequests: "Solicitudes de Socio",
	securityLeads: "Leads de Seguridad",
	proposals: "Propuestas",
	contracts: "Contratos",
	sites: "Sitios de Instalación",
	systems: "Sistemas",
	equipment: "Equipos",
	documents: "Documentos",
	maintenance: "Mantenimiento",
	occurrences: "Incidencias",
	renewals: "Renovaciones",
	management: "Dirección",
	catalog: "Catálogo Técnico",
	partners: "Socios",
	newPartnerRequest: "Nueva Solicitud",
	extractData: "Extraer Datos",
	extracting: "Extrayendo...",
	validate: "Validar",
	convert: "Convertir",
	convertToLead: "Convertir en Lead",
	convertToOpportunity: "Convertir en Oportunidad",
	createDraft: "Crear Borrador",
	rawMessage: "Mensaje Original",
	extractedFields: "Campos Extraídos",
	missingFields: "Campos Faltantes",
	warnings: "Avisos",
	quickActions: "Acciones Rápidas",
	attachments: "Adjuntos",
	partner: "Socio",
	selectPartner: "Seleccionar socio",
	sourceChannel: "Canal de Origen",
	pasteMessage: "Pegue aquí el mensaje del socio (WhatsApp, Telegram, Email...)",
	confidence: "Confianza",
	confidenceHigh: "Alta",
	confidenceMedium: "Media",
	confidenceLow: "Baja",
	extractionStatus: "Estado de Extracción",
	statusPending: "Pendiente",
	statusProcessing: "Procesando",
	statusExtracted: "Extraído",
	statusNeedsReview: "Necesita Revisión",
	statusValidated: "Validado",
	statusRejected: "Rechazado",
	requestType: "Tipo de Solicitud",
	typeCertification: "Certificación",
	typeInstallation: "Instalación",
	typeMaintenance: "Mantenimiento",
	typeExpansion: "Ampliación",
	typeRegularization: "Regularización",
	systemType: "Tipo de Sistema",
	typeCctv: "CCTV / Videovigilancia",
	typeIntrusion: "Detección de Intrusión",
	typeSadi: "Detección de Incendio (SADI)",
	typeAccessControl: "Control de Acceso",
	typeMixed: "Mixto",
	clientName: "Nombre del Cliente",
	clientType: "Tipo de Cliente",
	clientTypeParticular: "Particular",
	clientTypeCompany: "Empresa",
	clientTypeCondominium: "Condominio",
	installationAddress: "Dirección de Instalación",
	responsiblePerson: "Responsable en Sitio",
	phone: "Teléfono",
	email: "Email",
	installationDate: "Fecha de Instalación",
	observations: "Observaciones",
	zones: "Zonas",
	devices: "Dispositivos",
	cameras: "Cámaras",
	noPartnerRequests: "No hay solicitudes registradas",
	noPartnerRequestsDesc: "Cree la primera solicitud para comenzar a procesar trabajos de seguridad electrónica.",
	save: "Guardar",
	cancel: "Cancelar",
	"delete": "Eliminar",
	edit: "Editar",
	view: "Ver",
	close: "Cerrar",
	confirm: "Confirmar",
	back: "Volver",
	filter: "Filtrar",
	search: "Buscar",
	addNew: "Añadir",
	status: "Estado",
	type: "Tipo",
	date: "Fecha",
	actions: "Acciones",
	details: "Detalles",
	notes: "Notas",
	all: "Todos",
	brand: "Marca",
	model: "Modelo",
	reference: "Referencia",
	serialNumber: "Número de Serie",
	quantity: "Cantidad",
	category: "Categoría",
	active: "Activo",
	inactive: "Inactivo",
	siteName: "Nombre del Sitio",
	postalCode: "Código Postal",
	locality: "Localidad",
	county: "Municipio",
	district: "Distrito",
	country: "País",
	criticalTasks: "Tareas Críticas",
	pendingValidation: "Pendientes de Validación",
	contractsToRenew: "Contratos a Renovar",
	kpiOpenOccurrences: "Incidencias Abiertas",
	kpiCompletedInstallations: "Instalaciones Completadas",
	kpiPendingValidation: "Pendientes de Validación",
	kpiDocBacklog: "Backlog Documental",
	kpiMaintenanceOverdue: "Mantenimientos Atrasados",
	total: "Total",
	generateDocument: "Generar Documento",
	documentPreview: "Vista Previa",
	markForValidation: "Marcar Por Validar",
	emitDocument: "Emitir Documento",
	confirmEmission: "Confirmar Emisión",
	emissionWarning: "Tras la emisión, el documento estará disponible oficialmente. Para cambios será necesario crear una nueva versión.",
	createNewVersion: "Crear Nueva Versión",
	versionHistory: "Historial de Versiones",
	version: "Versión",
	emittedAt: "Emitido el",
	sourceData: "Datos Fuente",
	ownerName: "Propietario",
	installerCompany: "Empresa Instaladora",
	maintenanceCompany: "Empresa de Mantenimiento",
	selectSystem: "Seleccionar sistema",
	selectDocType: "Tipo de documento",
	specialNotes: "Notas Especiales",
	competentPerson: "Persona Competente",
	technicalInstaller: "Técnico Instalador",
	technicalResponsible: "Técnico Responsable",
	signatureOwner: "Propietario",
	signatureInstaller: "Instalador",
	equipmentInstalled: "Equipos Instalados"
};
var booking_default$1 = {
	chooseDay: "Elige un día",
	noSlotsTitle: "Sin horarios disponibles",
	noSlotsHint: "Prueba otro día",
	"continue": "Continuar",
	changeTime: "Cambiar horario",
	yourDetails: "Tus datos",
	confirmBooking: "Confirmar Reserva",
	confirming: "Confirmando...",
	trustSecure: "Datos seguros",
	trustReschedule: "Reprogramación fácil",
	trustNoCommitment: "Sin compromiso",
	fullName: "Nombre completo",
	namePlaceholder: "Tu nombre",
	email: "Correo electrónico",
	emailPlaceholder: "email@ejemplo.com",
	phone: "Teléfono",
	phonePlaceholder: "+34 612 345 678",
	messagePlaceholder: "Comparte contexto para preparar mejor la reunión...",
	selectPlaceholder: "Seleccionar...",
	minutes: "minutos",
	min: "min",
	at: "a las",
	stepSchedule: "Horario",
	stepDetails: "Datos",
	stepConfirmed: "Confirmado",
	meetingConfirmed: "¡Reunión Confirmada!",
	confirmationMessage: "Todo listo, {{name}}. Recibirás un correo de confirmación.",
	rescheduleHint: "¿Necesitas reprogramar? Usa el enlace en el correo de confirmación.",
	questionsHint: "¿Dudas? Responde al correo de confirmación.",
	whatToExpect: "Qué esperar",
	expectAnalysis: "Análisis de tu proceso actual y oportunidades",
	expectStrategies: "Estrategias personalizadas para tu negocio",
	expectNextSteps: "Próximos pasos claros y accionables",
	noCommitment: "Reunión sin compromiso",
	canReschedule: "Puedes reprogramar en cualquier momento",
	dataPrivacy: "Tus datos se usan solo para esta reserva",
	loading: "Cargando...",
	notFound: "Enlace de reserva no encontrado o inactivo.",
	mobileTrust: "Sin compromiso · Reprogramación fácil",
	mobileDataNote: "Tus datos se usan solo para esta reserva"
};
var common_default = {
	save: "Enregistrer",
	cancel: "Annuler",
	"delete": "Supprimer",
	edit: "Modifier",
	add: "Ajouter",
	create: "Créer",
	close: "Fermer",
	back: "Retour",
	next: "Suivant",
	previous: "Précédent",
	search: "Rechercher",
	filter: "Filtrer",
	"export": "Exporter",
	"import": "Importer",
	loading: "Chargement...",
	noResults: "Aucun résultat",
	confirm: "Confirmer",
	actions: "Actions",
	status: "Statut",
	name: "Nom",
	email: "Email",
	phone: "Téléphone",
	date: "Date",
	value: "Valeur",
	type: "Type",
	description: "Description",
	notes: "Notes",
	active: "Actif",
	inactive: "Inactif",
	all: "Tous",
	none: "Aucun",
	yes: "Oui",
	no: "Non",
	or: "ou",
	and: "et",
	from: "De",
	to: "À",
	total: "Total",
	subtotal: "Sous-total",
	discount: "Remise",
	quantity: "Quantité",
	price: "Prix",
	amount: "Montant",
	currency: "Devise",
	percentage: "Pourcentage",
	priority: "Priorité",
	high: "Haute",
	medium: "Moyenne",
	low: "Basse",
	urgent: "Urgent",
	pending: "En attente",
	completed: "Terminé",
	open: "Ouvert",
	closed: "Fermé",
	"new": "Nouveau",
	updated: "Mis à jour",
	created: "Créé",
	modified: "Modifié",
	owner: "Propriétaire",
	assignedTo: "Assigné à",
	createdAt: "Créé le",
	updatedAt: "Mis à jour le",
	viewAll: "Voir tout",
	viewMore: "Voir plus",
	showMore: "Afficher plus",
	showLess: "Afficher moins",
	selectAll: "Tout sélectionner",
	deselectAll: "Tout désélectionner",
	noData: "Aucune donnée",
	error: "Erreur",
	success: "Succès",
	warning: "Avertissement",
	info: "Information",
	copy: "Copier",
	copied: "Copié !",
	download: "Télécharger",
	upload: "Téléverser",
	refresh: "Actualiser",
	retry: "Réessayer",
	required: "Obligatoire",
	optional: "Facultatif",
	enabled: "Activé",
	disabled: "Désactivé",
	language: "Langue",
	extensions: "Extensions",
	yourRole: "Votre rôle",
	profile: "Profil",
	settings: "Paramètres",
	fieldUpdated: "Champ mis à jour",
	errorUpdatingField: "Erreur lors de la mise à jour",
	dataAutoFilled: "Données remplies automatiquement !",
	errorAutoFill: "Erreur lors du remplissage",
	contactDeleted: "Contact supprimé",
	errorDeletingContact: "Erreur lors de la suppression",
	contactNotFound: "Contact introuvable",
	sectionInDevelopment: "Section en développement",
	updatedAgo: "Mis à jour il y a {{time}}",
	yourAccessLevel: "Votre niveau d'accès",
	sendEmail: "Envoyer Email",
	inviteB2B: "Inviter B2B",
	newInvoice: "Nouvelle Facture",
	analyzeWithAI: "Analyser avec IA",
	analyzing: "Analyse en cours...",
	confirmDeleteTitle: "Supprimer Contact",
	confirmDeleteDescription: "Êtes-vous sûr ? Cette action est irréversible.",
	inheritedFromCompany: "hérité de l'entreprise",
	timeNow: "à l'instant",
	timeMinutes: "{{count}} min",
	timeHours: "{{count}} heures",
	timeDays: "{{count}} jours",
	roleOwner: "Propriétaire",
	roleAdmin: "Administrateur",
	roleAgency: "Agence",
	roleAgent: "Ventes",
	roleViewer: "Support",
	observations: "Observations",
	file: "Fichier",
	selectFile: "Sélectionner fichier",
	uploading: "Téléversement...",
	noDocuments: "Aucun document",
	clickToAdd: "Cliquez sur Ajouter pour téléverser.",
	deleteDocument: "Supprimer Document",
	confirmDeleteDocument: "Êtes-vous sûr ? Le fichier sera supprimé définitivement.",
	restrictedAccess: "Accès réservé à l'équipe financière",
	creditActive: "Crédit Actif"
};
var nav_default = {
	home: "Accueil",
	objects: "Objets",
	inbox: "Boîte de réception",
	ask: "Demander",
	automations: "Automatisations",
	intelligence: "Intelligence",
	revenue: "Revenus",
	reports: "Rapports",
	marketplace: "Marketplace",
	settings: "Paramètres",
	profile: "Profil",
	signOut: "Déconnexion",
	signIn: "Connexion",
	startFree: "Commencer Gratuitement",
	features: "Fonctionnalités",
	pricing: "Tarifs",
	faq: "FAQ",
	fastclub: "FastClub",
	askFastcrm: "Demandez à FastCRM à propos de vos revenus",
	helpSupport: "Aide et Support",
	helpResources: "Ressources et assistance",
	knowledgeBase: "Base de Connaissances",
	videoTutorials: "Tutoriels Vidéo",
	documentation: "Documentation",
	keyboardShortcuts: "Raccourcis Clavier",
	tipsAndTricks: "Astuces",
	supportChat: "Chat de Support",
	reportBug: "Signaler un Problème",
	knowledgeBaseWip: "Base de connaissances en développement",
	supportChatWip: "Chat de support en développement",
	tutorialsWip: "Tutoriels vidéo en développement",
	bugReportWip: "Formulaire de signalement en développement",
	shortcutsInfo: "Raccourcis clavier : Ctrl+K pour recherche globale",
	tipsEnabled: "Astuces activées !",
	saasManagement: "Gestion SaaS",
	backToFastcrm: "Retour à FastCRM",
	quickActions: "Actions Rapides",
	favorites: "Favoris",
	commandCenter: "Command Center",
	executiveBrief: "Rapport Exécutif",
	aiCeoCopilot: "AI CEO Copilot",
	contextOs: "Context OS",
	impactMap: "Carte d'Impact",
	revenueFlightControl: "Revenue Flight Control",
	groupReports: "Rapports",
	reportsOverview: "Vue d'Ensemble",
	reportsKpis: "KPIs",
	reportsGoalsResults: "Objectifs vs Résultats",
	reportsForecasts: "Prévisions",
	reportsConsumption: "Consommation",
	groupCrm: "CRM",
	leads: "Leads",
	contacts: "Contacts",
	companies: "Entreprises",
	pipeline: "Pipeline",
	lifecycle: "Cycle de Vie",
	fastmatch: "FastMatch",
	scheduling: "Agenda",
	groupCommunication: "Communication",
	whatsapp: "WhatsApp",
	email: "Email",
	internalFeed: "Fil Interne",
	templates: "Modèles",
	groupPerformance: "Performance",
	performanceDashboard: "Tableau de bord",
	performanceGoals: "Objectifs",
	leaderboard: "Classement",
	challenges: "Défis",
	recognitions: "Reconnaissances",
	tvMode: "Mode TV",
	performanceSettings: "Paramètres",
	groupSales: "Ventes",
	proposals: "Propositions",
	invoices: "Factures",
	products: "Produits",
	orderNotes: "Bons de Commande",
	packagesBundles: "Forfaits & Packs",
	groupMarketing: "Marketing",
	emailCampaigns: "Campagnes Email",
	landingPages: "Landing Pages",
	bioOs: "Bio OS",
	prospecting: "Prospection",
	funnels: "Entonnoirs",
	leadEnricher: "Lead Enricher",
	googleLocal: "Google Local",
	professionalProspecting: "Prospection Professionnelle",
	groupProcurement: "Achats",
	procurementDashboard: "Tableau de bord Achats",
	procurementNeeds: "Besoins",
	procurementSuppliers: "Fournisseurs",
	procurementRequests: "Réquisitions",
	procurementOrders: "Bons de Commande",
	procurementReceipts: "Réception",
	procurementInvoices: "Factures Fournisseur",
	procurementCatalog: "Catalogue",
	procurementPriceImport: "Importer les Prix",
	procurementProjects: "Projets",
	procurementRfqs: "RFQs",
	procurementRfqsDashboard: "Tableau de bord RFQs",
	groupB2b: "Portail B2B",
	b2bOrders: "Bons de Commande",
	b2bApprovals: "Approbations",
	b2bClients: "Clients B2B",
	b2bProducts: "Produits B2B",
	b2bStock: "Stock",
	b2bConfig: "Configuration",
	groupOnlineStore: "Boutique en Ligne",
	storeProducts: "Produits",
	storeOrders: "Commandes",
	storeCategories: "Catégories",
	storeCoupons: "Coupons",
	storeAnalytics: "Analytics",
	storeTemplates: "Modèles de boutique",
	storeSettings: "Paramètres",
	groupC2c: "Marketplace C2C",
	c2cMarketplace: "Marketplace",
	c2cSellerArea: "Espace Vendeur",
	c2cMyListings: "Mes Annonces",
	c2cMessages: "Messages C2C",
	c2cAnalytics: "Analytics",
	c2cBoost: "Booster",
	c2cSponsors: "Sponsors",
	c2cSellers: "Vendeurs",
	c2cAffiliates: "Affiliés",
	c2cReferrals: "Parrainages",
	c2cAffiliateAdmin: "Admin Affiliés",
	groupFastclub: "FastClub",
	fastclubOpen: "Ouvrir FastClub",
	fastclubApplications: "Candidatures",
	groupTools: "Outils",
	aiAssistants: "Assistants IA",
	aiEmployees: "AI Employees",
	knowledgeBaseNav: "Base de Connaissances",
	integrations: "Intégrations",
	seoGrowth: "SEO & Growth",
	conversationalEngine: "Moteur Conversationnel",
	systemHealth: "Santé Système",
	eventMap: "Carte d'Événements",
	toolsSettings: "Paramètres",
	groupStudentJourney: "Parcours Étudiant",
	studentPanel: "Tableau de bord",
	studentProfiles: "Profils",
	studentCourses: "Cours",
	studentCohorts: "Cohortes",
	groupInstagramLooter: "Instagram Looter",
	igGlobalSearch: "Recherche Globale",
	igHashtags: "Hashtags",
	igLocation: "Localisation",
	igExplore: "Explorer",
	igCollections: "Collections",
	igLeads: "Leads",
	igSettings: "Paramètres",
	searchMenu: "Rechercher...",
	noResults: "Aucun résultat",
	addFavorite: "Ajouter aux favoris",
	removeFavorite: "Retirer des favoris",
	groupSecurity: "Sécurité",
	securityDashboard: "Tableau de Bord",
	securityPartnerRequests: "Demandes Partenaires",
	securityLeads: "Leads Sécurité",
	securityProposals: "Propositions",
	securityClients: "Clients",
	securitySites: "Sites d'Installation",
	securitySystems: "Systèmes",
	securityEquipment: "Équipements",
	securityContracts: "Contrats",
	securityDocuments: "Documents",
	securityMaintenance: "Maintenance",
	securityOccurrences: "Incidents",
	securityRenewals: "Renouvellements",
	securityManagement: "Direction",
	groupAiStrategy: "AI Strategy"
};
var dashboard_default = {
	welcome: "Bienvenue",
	goodMorning: "Bonjour, {{name}}",
	goodAfternoon: "Bon après-midi, {{name}}",
	goodEvening: "Bonsoir, {{name}}",
	dayStatus: "Voici le résumé de votre journée.",
	revenue: "Revenus",
	activeDeals: "Affaires Actives",
	newLeads: "Nouveaux Leads",
	conversionRate: "Taux de Conversion",
	pipeline: "Pipeline",
	forecast: "Prévision",
	forecastConfidence: "Confiance de la Prévision",
	healthScore: "Score de Santé",
	dealsAtRisk: "Affaires à Risque",
	aiInsights: "Insights IA",
	aiSuggestions: "Suggestions IA",
	automationSuggestions: "Suggestions d'Automatisation",
	recentActivity: "Activité Récente",
	quickActions: "Actions Rapides",
	pipelineSnapshot: "Aperçu du Pipeline",
	salesProgress: "Progression des Ventes",
	weeklyChart: "Graphique Hebdomadaire",
	myTasks: "Mes Tâches",
	smartAlerts: "Alertes Intelligentes",
	nextActions: "Prochaines Actions",
	efficiency: "Efficacité",
	revenueOverview: "Vue d'Ensemble des Revenus",
	pipelineComparison: "Comparaison des Pipelines",
	viewFullComparison: "Voir la comparaison complète",
	healthIndex: "Indice de Santé",
	riskRatio: "Ratio de Risque",
	velocityIndex: "Indice de Vélocité",
	revenueShare: "Part de Revenus",
	deals: "affaires",
	executiveInsights: "Insights Exécutifs",
	noPipelinesData: "Données insuffisantes pour la comparaison des pipelines.",
	minDealsRequired: "Minimum de 5 affaires actives par pipeline.",
	home: "Accueil",
	buildCRM: "Construisez votre CRM. Développez vos revenus.",
	"new": "Nouveau",
	newLead: "Nouveau Lead",
	newOpportunity: "Nouvelle Opportunité",
	newContact: "Nouveau Contact",
	newCompany: "Nouvelle Entreprise",
	newTask: "Nouvelle Tâche",
	revenueForecast: "Prévision de Revenus",
	highConfidence: "Haute confiance",
	mediumConfidence: "Confiance moyenne",
	lowConfidence: "Faible confiance",
	insufficientData: "Données insuffisantes",
	expectedCase: "Cas attendu",
	opportunities: "opportunités",
	riskAdjusted: "Ajusté au risque",
	stageWeighted: "Pondéré par étape",
	gross: "Brut",
	noForecastAvailable: "Prévision de revenus pas encore disponible.",
	pipelineHealth: "Santé du Pipeline",
	healthy: "Sain",
	watch: "Attention",
	atRisk: "À Risque",
	critical: "Critique",
	dataQuality: "Qualité des Données",
	completeness: "Complétude",
	missingValue: "Valeur manquante",
	missingCloseDate: "Date de clôture manquante",
	momentum: "Momentum",
	active7d: "Actifs (7j)",
	stale: "Inactifs",
	noDataAvailable: "Données non disponibles",
	isMyForecastRealistic: "Ma Prévision Est-elle Réaliste ?",
	forecastWellSupported: "Votre prévision est bien étayée par les données.",
	forecastModerateConfidence: "Certaines affaires manquent de données — prévision à confiance modérée.",
	forecastUnreliable: "Beaucoup d'affaires sans données ou à risque — la prévision peut être peu fiable.",
	revenueByHealth: "Revenus par Santé",
	risk: "Risque",
	forecastBlockers: "Bloqueurs de Prévision",
	dealsWithoutValue: "affaires sans valeur",
	dealsWithoutCloseDate: "affaires sans date de clôture",
	dealsAtRiskLabel: "affaires à risque",
	slowStages: "Étapes Lentes",
	dExpected: "{{avg}}j / {{expected}}j prévu",
	noDealsAtRisk: "Aucune affaire à risque en ce moment 🎉",
	revenueBrain: "Revenue Brain",
	productSignals: "Signaux Produit",
	live: "En direct",
	signups: "inscriptions",
	activated: "activés",
	qualified: "qualifiés",
	pipelineFunnel: "pipeline",
	noProductSignals: "Aucun signal produit",
	configureWebhook: "Configurez l'intégration webhook pour recevoir les événements d'inscription, activation et upgrade.",
	viewAllSignals: "Voir tous les signaux →",
	active: "actif(s)",
	welcomeStartupTitle: "Votre CRM SaaS est prêt !",
	welcomeStartupTip: "Commencez par créer votre premier deal pour voir le pipeline en action.",
	welcomeStartupAction: "Créer premier deal",
	welcomeSMBTitle: "Votre CRM est configuré !",
	welcomeSMBTip: "Importez vos contacts existants pour commencer à gérer le pipeline.",
	welcomeSMBAction: "Importer contacts",
	welcomeB2BTitle: "Pipeline B2B actif !",
	welcomeB2BTip: "Commencez par ajouter les entreprises cibles pour construire votre pipeline B2B.",
	welcomeB2BAction: "Ajouter entreprise",
	welcomeGenericTitle: "Tout est prêt !",
	welcomeGenericTip: "Explorez le tableau de bord et commencez à ajouter des leads à votre pipeline.",
	welcomeGenericAction: "Explorer",
	activeBundle: "Bundle actif",
	forecastTrend: "Tendance de la Prévision",
	expected: "Attendu",
	stageWtd: "Pond. Étape",
	best: "Meilleur",
	worst: "Pire",
	riskAdj: "Aj. Risque",
	bestCase: "Meilleur Cas",
	worstCase: "Pire Cas",
	leads: "Leads",
	thisWeek: "{{count}} cette semaine",
	activeOpportunities: "Opportunités Actives",
	proposalsSent: "Propositions Envoyées",
	proposalsPending: "Propositions en Attente",
	revenueForecastKPI: "Prévision de Revenus",
	leadsTooltip: "Nouveaux leads captés aujourd'hui et au cours des 7 derniers jours. Une augmentation indique un intérêt accru.",
	opportunitiesTooltip: "Opportunités en cours dans le pipeline. La valeur représente le potentiel total de revenus.",
	proposalsSentTooltip: "Total des propositions envoyées ce mois. Comparez avec les mois précédents pour évaluer l'activité commerciale.",
	proposalsPendingTooltip: "Propositions en attente de réponse client. Les anciennes propositions peuvent nécessiter un suivi.",
	revenueForecastTooltip: "Revenus prévus basés sur les opportunités pondérées par la probabilité de clôture.",
	quickNav: "Navigation Rapide",
	crm: "CRM",
	crmDesc: "Pipeline et gestion",
	leadsNav: "Leads",
	leadsDesc: "Nouveaux contacts",
	opportunitiesNav: "Opportunités",
	opportunitiesDesc: "Affaires actives",
	inbox: "Inbox",
	inboxDesc: "Messages",
	proposals: "Propositions",
	proposalsDesc: "Devis",
	automations: "Automatisations",
	automationsDesc: "Workflows",
	contacts: "Contacts",
	contactsDesc: "Base de données",
	companies: "Entreprises",
	companiesDesc: "Organisations",
	formStudio: "Form Studio",
	settings: "Paramètres",
	smartAlertsTitle: "Alertes Intelligentes",
	allCaughtUp: "Tout est à jour !",
	noAlertsNeeded: "Aucune alerte nécessitant une action",
	criticalCount: "{{count}} critique(s)",
	nextActionsTitle: "Prochaines Actions",
	mostImportantToday: "Tâches les plus importantes pour aujourd'hui",
	allDone: "Tout est à jour !",
	noPendingTasks: "Aucune tâche en attente.",
	overdue: "En retard",
	today: "Aujourd'hui",
	overdueCount: "{{count}} en retard",
	viewAllTasks: "Voir toutes les tâches ({{count}})",
	followUp: "Suivi",
	call: "Appel",
	email: "Email",
	meeting: "Réunion",
	task: "Tâche",
	totalValue: "Valeur totale : {{value}}",
	stalledStages: "{{count}} étape(s) bloquée(s)",
	stalledCount: "{{count}} bloqué(s)",
	noOpportunities: "Aucune opportunité",
	createFirstOpportunity: "Créez la première opportunité pour voir le pipeline.",
	viewFullPipeline: "Voir le pipeline complet",
	opportunityCount: "{{count}} opportunité",
	opportunityCount_plural: "{{count}} opportunités",
	valueLabel: "Valeur : {{value}}",
	noMovement7d: "⚠️ {{count}} sans mouvement depuis +7 jours",
	automationSuggestionsTitle: "Suggestions d'Automatisation",
	newCount: "{{count}} nouvelle(s)",
	viewAllSuggestions: "Voir toutes les suggestions",
	warRoom: "War Room",
	warRoomSubtitle: "Semaine {{week}} · Tableau de bord décisionnel",
	refresh: "Rafraîchir",
	weeklyRemainingTitle: "Ce qu'il reste cette semaine",
	revenueGapLabel: "Écart de {{value}} → estimation basée sur la conversion",
	targetGoalBanner: "🎯 Pour atteindre l'objectif cette semaine, il nous faut :",
	leadsLabel: "Leads",
	meetingsLabel: "Réunions",
	proposalsLabel: "Propositions",
	dealsLabel: "Affaires Conclues",
	newDealsLabel: "Affaires Créées",
	qualifiedLeads: "Leads Qualifiés",
	completed: "Terminé",
	remaining: "restant ({{actual}}/{{target}})",
	gapEstimate: "+{{count}} estimés par l'écart",
	todayActionPlan: "Plan d'Action — Aujourd'hui",
	noActionsToday: "Aucune action urgente recommandée pour aujourd'hui.",
	noActionsTodayHint: "Le pipeline est stable. Profitez-en pour revoir les métriques ou planifier la semaine prochaine.",
	todayRecommends: "Aujourd'hui le système recommande {{count}} actions prioritaires :",
	callLead: "Appeler {{name}}",
	leadScoreLabel: "Lead score {{score}}",
	followUpProposal: "Relancer proposition {{title}}",
	viewsCount: "{{count}} vues",
	reactivateDeal: "Réactiver {{title}}",
	noValue: "Sans valeur",
	viewAll: "Voir tout",
	executiveDailyBrief: "Executive Daily Brief",
	noBriefGenerated: "Aucun brief quotidien généré.",
	noBriefHint: "Générez le brief pour obtenir un résumé exécutif de la journée avec les risques et actions.",
	generating: "Génération...",
	generateBrief: "Générer le Brief",
	summary: "Résumé",
	weeklyStatus: "Statut Hebdomadaire",
	mainRisk: "Risque Principal",
	opportunity: "Opportunité",
	todayActions: "Actions pour Aujourd'hui",
	viewFull: "Voir complet",
	pipelineHealthAt: "Santé du pipeline à {{score}}%",
	noIndividualDealsButLowHealth: "Aucune affaire individuelle signalée, mais la santé globale est basse. Vérifiez la qualité des données ou la vélocité par étape.",
	noDealsAtRiskHint: "Aucun risque identifié. Vérifiez les métriques du pipeline ou créez de nouvelles opportunités.",
	coverageLabel: "Couverture",
	stagnationLabel: "Stagnation",
	dataLabel: "Données",
	revenueImpact: "Impact Revenus",
	valueAtRisk: "Valeur à risque",
	weeklyTargetPct: "% de l'objectif hebdomadaire",
	healthyPipeline: "Pipeline sain avec couverture de {{coverage}}x. La plupart des affaires progressent normalement.",
	healthyAction: "Maintenir la cadence de relances et se concentrer sur la clôture des affaires mûres.",
	riskPipeline: "Pipeline à risque — {{reasons}}.",
	riskPipelineFallback: "plusieurs indicateurs en dessous de l'idéal",
	riskReasonStalled: "{{pct}}% des affaires sont bloquées",
	riskReasonMissing: "{{pct}}% sans date de clôture",
	riskReasonCoverage: "couverture de pipeline faible ({{ratio}}x)",
	riskAction: "Prioriser le contact avec les affaires bloquées et compléter les données manquantes.",
	criticalPipeline: "Pipeline critique — forte stagnation ({{pct}}%), données incomplètes et couverture insuffisante.",
	criticalAction: "Requalifier le pipeline : supprimer les affaires mortes et se concentrer sur les viables.",
	healthScoreTooltip: "Score = 100 − (Stagnation×40) − (Données manquantes×30) + (Couverture×30). Valeurs de 0 à 100.",
	warRoomSituation: "Objectif - Situation Hebdomadaire",
	reachable: "Atteignable",
	atRiskStatus: "À Risque",
	criticalStatus: "Critique",
	weeklyTargetCard: "Objectif Hebdomadaire",
	closedRevenue: "Revenus Conclus",
	likelyPipeline: "Pipeline Probable",
	remainingGap: "Écart Restant",
	ofTarget: "d'atteindre l'objectif",
	progressToTarget: "Progression vers l'objectif",
	closedLabel: "Conclu",
	likelyLabel: "Probable",
	gapLabelBar: "Écart",
	ofTargetPct: "{{pct}}% de l'objectif",
	probabilityLabel: "{{pct}}% probabilité",
	priorityDeals: "Affaires Prioritaires",
	noPriorityDeals: "Aucune affaire prioritaire pour le moment.",
	noPriorityDealsHint: "Créez des opportunités ou mettez à jour les affaires existantes.",
	daysInactive: "{{days}}j inactif",
	noCloseDate: "Sans date de clôture",
	hotDealClose: "Affaire chaude — conclure maintenant",
	highValueFocus: "Haute valeur — rester concentré",
	openDeal: "Ouvrir l'affaire",
	callActionTitle: "Appeler",
	followUpActionTitle: "Relancer",
	aiWeeklyStrategy: "Stratégie Hebdomadaire IA",
	loadingStrategy: "Chargement de la stratégie...",
	weekPriorities: "Priorités de la Semaine",
	actionsForToday: "Actions pour Aujourd'hui",
	gapAnalysisTitle: "Analyse d'Écart",
	mainRiskTitle: "Risque Principal",
	hiddenOpportunity: "Opportunité Cachée",
	callHotLeads: "Appeler Leads Chauds",
	scheduleMeeting: "Planifier Réunion",
	sendFollowUp: "Envoyer Relance",
	reactivateDealsAction: "Réactiver Affaires",
	targets: "Objectifs",
	weeklyTargetsTitle: "Objectifs Hebdomadaires",
	revenueMetricLabel: "Revenus (€)",
	dealsClosedLabel: "Affaires Conclues",
	saveTargets: "Enregistrer Objectifs",
	targetsUpdated: "Objectifs hebdomadaires mis à jour",
	conversionRatiosTitle: "Taux de Conversion",
	leadToMeeting: "Lead → Réunion (%)",
	meetingToProposal: "Réunion → Proposition (%)",
	proposalToDeal: "Proposition → Affaire (%)",
	healthWeightsTitle: "Poids Santé du Pipeline",
	stalledWeightLabel: "Poids Stagnation",
	missingDataWeightLabel: "Poids Données Manquantes",
	coverageWeightLabel: "Poids Couverture",
	exportCsv: "CSV",
	exportPdf: "PDF"
};
var crm_default = {
	leads: "Leads",
	contacts: "Contacts",
	companies: "Entreprises",
	opportunities: "Opportunités",
	deals: "Affaires",
	addLead: "Ajouter Lead",
	addContact: "Ajouter Contact",
	addCompany: "Ajouter Entreprise",
	addDeal: "Ajouter Affaire",
	editLead: "Modifier Lead",
	editContact: "Modifier Contact",
	editCompany: "Modifier Entreprise",
	editDeal: "Modifier Affaire",
	deleteLead: "Supprimer Lead",
	deleteContact: "Supprimer Contact",
	deleteCompany: "Supprimer Entreprise",
	deleteDeal: "Supprimer Affaire",
	leadName: "Nom du Lead",
	contactName: "Nom du Contact",
	companyName: "Nom de l'Entreprise",
	dealName: "Nom de l'Affaire",
	dealValue: "Valeur de l'Affaire",
	stage: "Étape",
	pipeline: "Pipeline",
	probability: "Probabilité",
	expectedCloseDate: "Date de Clôture Prévue",
	source: "Source",
	industry: "Secteur",
	website: "Site Web",
	address: "Adresse",
	city: "Ville",
	country: "Pays",
	tags: "Tags",
	assignedTo: "Assigné à",
	lastActivity: "Dernière Activité",
	timeline: "Chronologie",
	activities: "Activités",
	tasks: "Tâches",
	proposals: "Propositions",
	invoices: "Factures",
	files: "Fichiers",
	customFields: "Champs Personnalisés",
	kanbanView: "Vue Kanban",
	tableView: "Vue Tableau",
	listView: "Vue Liste",
	filters: "Filtres",
	sortBy: "Trier par",
	groupBy: "Grouper par",
	noLeads: "Aucun lead",
	noContacts: "Aucun contact",
	noCompanies: "Aucune entreprise",
	noDeals: "Aucune affaire",
	convertToContact: "Convertir en Contact",
	convertToDeal: "Convertir en Affaire",
	won: "Gagné",
	lost: "Perdu",
	qualification: "Qualification",
	negotiation: "Négociation",
	proposal: "Proposition",
	closing: "Clôture",
	identification: "Identification",
	identificationDesc: "Données personnelles et fiscales du client.",
	entityType: "Type d'Entité",
	fullName: "Nom Complet",
	clientNumber: "N° Client",
	nif: "N° Fiscal",
	enterNif: "Entrez le numéro fiscal...",
	commercialName: "Nom Commercial",
	commercialNamePlaceholder: "Nom commercial ou marque",
	mainEmail: "Email Principal",
	mobile: "Mobile",
	hasWhatsapp: "A WhatsApp",
	whatsappNumber: "Numéro WhatsApp",
	addressSection: "Adresse",
	addressDesc: "Adresse et localisation du client.",
	streetAddress: "Adresse",
	streetAddressPlaceholder: "Rue, numéro, étage...",
	locality: "Ville",
	localityPlaceholder: "Ville ou village",
	postalCode: "Code Postal",
	postalCodePlaceholder: "00000",
	fiscalAddress: "Adresse Fiscale",
	notesObservations: "Notes & Observations",
	notesDesc: "Notes internes et contexte du client.",
	notesPlaceholder: "Ajoutez des notes, contexte ou observations importantes sur ce client...",
	professionalProfile: "Profil Professionnel (ENI)",
	professionalProfileDesc: "Informations professionnelles liées à l'activité ENI.",
	caeCode: "Code CAE",
	caePlaceholder: "Code d'activité économique",
	caeDescription: "Description CAE",
	caeDescPlaceholder: "Description de l'activité",
	businessArea: "Domaine d'Activité",
	fiscalRegime: "Régime Fiscal",
	activityStart: "Début d'Activité",
	clientTypes: "Types de Clients",
	commercialProfile: "Profil Commercial",
	commercialProfileDesc: "Données commerciales et statut du client.",
	clientLabel: "Client",
	clientStatus: "Statut du Client",
	clientSince: "Client Depuis",
	priceTier: "Niveau de Prix",
	noPriceTier: "Aucun niveau",
	leadSource: "Source du Lead",
	financial: "Financier & Paiements",
	financialDesc: "Conditions de paiement et crédit.",
	paymentConditions: "Conditions de Paiement",
	paymentMethod: "Mode de Paiement",
	creditLimit: "Plafond de Crédit",
	creditActiveLabel: "Crédit Actif",
	documents: "Documents",
	documentsDesc: "Contrats, accords et justificatifs.",
	addDocument: "Ajouter Document",
	documentType: "Type de Document",
	selectType: "Sélectionnez le type",
	notesAboutDoc: "Notes sur le document...",
	aiInsights: "IA & Insights",
	aiInsightsDesc: "Analyse automatique et suggestions intelligentes.",
	generateInsights: "Générer Insights",
	generatingInsights: "Analyse en cours...",
	aiSummary: "Résumé IA",
	nextSuggestedAction: "Prochaine Action Suggérée",
	identifiedType: "Type identifié :",
	lastAnalysis: "Dernière analyse :",
	clickGenerateInsights: "Cliquez sur \"Générer Insights\" pour obtenir une analyse et des suggestions IA.",
	conversion: "conversion",
	temperatureHot: "Chaud",
	temperatureWarm: "Tiède",
	temperatureCold: "Froid",
	entityConsumidorFinal: "Consommateur Final",
	entityEni: "Entrepreneur Individuel (ENI)",
	entityEmpresa: "Entreprise (SARL/SA)",
	statusAtivo: "Actif",
	statusInativo: "Inactif",
	statusSemCompras: "Pas d'achats récents",
	col_lead: "Lead",
	col_email: "Email",
	col_phone: "Téléphone",
	col_externalEmail: "Email Externe",
	col_fax: "Fax",
	col_source: "Source",
	col_status: "Statut",
	col_tags: "Tags",
	col_company: "Entreprise",
	col_companyStatus: "Statut Entreprise",
	col_address: "Adresse",
	col_city: "Ville",
	col_county: "Commune",
	col_parish: "Paroisse",
	col_region: "Région",
	col_postalCode: "Code Postal",
	col_latitude: "Latitude",
	col_longitude: "Longitude",
	col_temperature: "Température",
	col_temperatureDesc: "Classification IA",
	col_score: "Score",
	col_scoreDesc: "Score 0-100",
	col_aiLeadType: "Type Lead IA",
	col_nextAction: "Prochaine Action",
	col_insight: "Insight IA",
	col_lastAnalysis: "Dernière Analyse",
	col_sla: "SLA",
	col_slaDesc: "Temps depuis le dernier contact",
	col_estimatedValue: "Potentiel €",
	col_conversionProb: "Prob. %",
	col_automation: "Automatisation",
	col_assignedTo: "Responsable",
	col_lastContact: "Dernier Contact",
	col_businessCategory: "Catégorie Business",
	col_services: "Services",
	col_taxId: "N° Fiscal",
	col_foundingDate: "Date Fondation",
	col_capitalSocial: "Capital Social",
	col_legalNature: "Forme Juridique",
	col_caeCodes: "Codes CAE",
	col_caeDescription: "Description CAE",
	col_website: "Site Web",
	col_linkedin: "LinkedIn",
	col_facebook: "Facebook",
	col_instagram: "Instagram",
	col_twitter: "Twitter/X",
	col_googlePlaceId: "Google Place ID",
	col_rating: "Note",
	col_reviewsCount: "Nb Avis",
	col_priceLevel: "Niveau Prix",
	col_instagramId: "Instagram ID",
	col_whatsappId: "WhatsApp ID",
	col_externalUsername: "Username Externe",
	col_createdAt: "Créé le",
	col_updatedAt: "Mis à jour",
	col_contact: "Contact",
	col_clientNumber: "N° Client",
	col_jobTitle: "Fonction",
	col_type: "Type",
	col_typeDesc: "Décideur/Influenceur/etc",
	col_notes: "Notes",
	col_abcCategory: "Catégorie ABC",
	col_clientStatus: "Statut Client",
	col_industry: "Industrie",
	col_size: "Taille",
	col_employeeCount: "Employés",
	col_annualRevenue: "Chiffre d'Affaires",
	col_googleRating: "Note Google",
	col_contactsCount: "Contacts",
	col_contactsCountDesc: "Contacts associés",
	col_opportunitiesCount: "Opportunités",
	col_opportunitiesCountDesc: "Opportunités associées",
	col_socialPresence: "Réseaux Sociaux",
	filterTemperature: "Température",
	filterStatus: "Statut",
	filterActivity: "Activité",
	filterSmartFilters: "Filtres Intelligents",
	filterHot: "Chaud",
	filterWarm: "Tiède",
	filterCold: "Froid",
	filterNew: "Nouveaux",
	filterContacted: "Contactés",
	filterQualified: "Qualifiés",
	filterInProposal: "En proposition",
	filterLost: "Perdus",
	filterWaitingReply: "En attente de réponse",
	filterNoReply48h: "Sans réponse +48h",
	filterActiveConversation: "Conversation active",
	filterMaxPriority: "🔥 Priorité maximale",
	filterReadyToConvert: "✅ Prêts à convertir",
	filterNurture: "🌱 À nourrir",
	filterAtRisk: "⚠️ En risque",
	filterActiveClients: "Clients Actifs",
	filterProspects: "Prospects",
	filterLeads: "Leads",
	filterInactive: "Inactifs",
	filterSizeMicro: "Micro (1-9)",
	filterSizeSmall: "Petite (10-49)",
	filterSizeMedium: "Moyenne (50-249)",
	filterSizeLarge: "Grande (250+)",
	filterIndTech: "Technologie",
	filterIndServices: "Services",
	filterIndRetail: "Commerce",
	filterIndManufacturing: "Industrie",
	filterIndOther: "Autres",
	filterRecentContact: "Contactées récemment",
	filterNoContact30d: "Sans contact +30 jours",
	filterNeverContacted: "Jamais contactées",
	filterSize: "Taille",
	filterIndustry: "Industrie",
	tabLeads: "Leads",
	tabSmartLists: "Listes Intelligentes",
	tabAutomations: "Automatisations",
	tabImport: "Importer",
	tabCompanies: "Entreprises",
	tabBulkActions: "Actions Groupées",
	sortNewest: "Plus récents",
	sortOldest: "Plus anciens",
	sortOldestFem: "Plus anciennes",
	sortHighestScore: "Meilleur score",
	sortLowestScore: "Score le plus bas",
	sortHighestValue: "Potentiel le plus élevé",
	sortLastContact: "Dernier contact",
	sortNameAsc: "Nom (A-Z)",
	sortNameDesc: "Nom (Z-A)",
	sortCompanyAsc: "Entreprise (A-Z)",
	sortHotFirst: "Plus chauds",
	sortColdFirst: "Plus froids",
	sortHighestRevenue: "Plus gros CA",
	"import": "Importer",
	newLead: "Nouveau Lead",
	refresh: "Actualiser",
	searchLeads: "Rechercher des leads...",
	searchCompanies: "Rechercher des entreprises...",
	searchContacts: "Rechercher des contacts...",
	searchOpportunities: "Rechercher des opportunités...",
	selected: "sélectionné(s)",
	selectedFem: "sélectionnée(s)",
	analyzeAI: "Analyser avec l'IA",
	analyzeLinkedIn: "Analyser LinkedIn",
	"export": "Exporter",
	"delete": "Supprimer",
	sendMessage: "Envoyer message",
	createOpportunity: "Créer opportunité",
	activateAutomation: "Activer automatisation",
	archive: "Archiver",
	newCompany: "Nouvelle Entreprise",
	newContact: "Nouveau contact",
	newOpportunity: "Nouvelle Opportunité",
	noLeadsYet: "Pas encore de leads",
	noLeadsDesc: "Quand des leads arriveront, l'IA les organisera pour vous",
	noCompaniesYet: "Pas encore d'entreprises",
	noCompaniesDesc: "Quand des entreprises arriveront, l'IA les organisera pour vous",
	noContactsYet: "Pas encore de contacts",
	noContactsDesc: "Quand des contacts arriveront, l'IA les organisera pour vous",
	noOpportunitiesFound: "Aucune opportunité trouvée",
	show: "Afficher",
	perPage: "par page",
	totalLeads: "{{count}} lead au total",
	totalLeads_plural: "{{count}} leads au total",
	totalCompanies: "{{count}} entreprise au total",
	totalCompanies_plural: "{{count}} entreprises au total",
	totalContactsLabel: "contacts",
	pageOf: "Page {{current}} sur {{total}}",
	leadsDeleted: "{{count}} lead(s) supprimés",
	errorDeletingLeads: "Erreur lors de la suppression des leads",
	leadAnalyzed: "Lead analysé avec succès",
	rateLimitReached: "Limite de requêtes atteinte. Réessayez dans quelques minutes.",
	aiCreditsExhausted: "Crédits IA épuisés. Ajoutez des crédits pour continuer.",
	errorAnalyzing: "Erreur lors de l'analyse du lead",
	analyzingLeads: "Analyse de {{count}} leads...",
	leadsAnalyzed: "{{successful}} leads analysés avec succès",
	leadsAnalyzedWithFailures: "{{successful}} leads analysés, {{failed}} échoués",
	errorBulkAnalyze: "Erreur lors de l'analyse en masse",
	noLinkedInUrl: "Aucun lead sélectionné n'a d'URL LinkedIn",
	analyzingLinkedIn: "Analyse LinkedIn de {{count}} leads...",
	linkedInAnalyzed: "{{successful}} leads analysés",
	linkedInAnalyzedWithFailures: "{{successful}} leads analysés, {{failed}} échoués",
	errorLinkedInBulk: "Erreur lors de l'analyse LinkedIn en masse",
	exportComplete: "Exportation terminée",
	companyAnalyzed: "Entreprise analysée",
	errorAnalyzingCompany: "Erreur lors de l'analyse",
	analyzingCompanies: "Analyse de {{count}}...",
	companiesAnalyzed: "{{successful}} analysées",
	companiesDeleting: "Suppression de {{count}} entreprises...",
	companiesDeleted: "{{count}} entreprise(s) supprimée(s)",
	errorDeletingCompanies: "Erreur lors de la suppression des entreprises",
	noLinkedInUrlCompanies: "Aucune entreprise sélectionnée n'a d'URL LinkedIn",
	contactAnalyzed: "Contact analysé",
	errorAnalyzingContact: "Erreur lors de l'analyse",
	contactsUpdated: "{{count}} contacts mis à jour",
	importContacts: "Importer des contacts",
	importCSV: "Importer CSV",
	exportCSV: "Exporter CSV",
	kpiLeadsToday: "Leads Aujourd'hui",
	kpiLeadsTodayDesc: "Nouveaux leads reçus",
	kpiHotLeads: "Leads Chauds",
	kpiHotLeadsDesc: "Prêts à convertir",
	kpiNoResponse24h: "Sans Réponse >24h",
	kpiNoResponse24hDesc: "Besoin d'attention",
	kpiAvgTime: "Temps Moyen",
	kpiAvgTimeDesc: "Réponse moyenne",
	kpiConversions: "Conversions",
	kpiConversionsDesc: "Cette semaine",
	kpiPipeline: "Pipeline",
	kpiPipelineDesc: "Valeur totale",
	kpiTotalContacts: "Total Contacts",
	kpiTotalContactsDesc: "Base de contacts",
	kpiHotContacts: "Contacts Chauds",
	kpiHotContactsDesc: "Prêts à l'action",
	kpiNoResponseContacts: "Sans Réponse >24h",
	kpiNoResponseContactsDesc: "Besoin d'attention",
	kpiAvgScore: "Score Moyen",
	kpiAvgScoreDesc: "Qualité de la base",
	kpiDecisionMakers: "Décideurs",
	kpiDecisionMakersDesc: "Contacts clés",
	kpiContactsPipeline: "Pipeline",
	kpiContactsPipelineDesc: "Valeur estimée",
	kpiTotalCompanies: "Total Entreprises",
	kpiTotalCompaniesDesc: "Base d'entreprises",
	kpiHotCompanies: "Entreprises Chaudes",
	kpiHotCompaniesDesc: "Prêtes à l'action",
	kpiNoResponseCompanies: "Sans Réponse >24h",
	kpiNoResponseCompaniesDesc: "Besoin d'attention",
	kpiClients: "Clients",
	kpiClientsDesc: "Entreprises actives",
	kpiProspects: "Prospects",
	kpiProspectsDesc: "Opportunités",
	kpiCompaniesPipeline: "Pipeline",
	kpiCompaniesPipelineDesc: "Valeur estimée",
	contactsTitle: "Contacts",
	contactsTooltip: "Base de données de contacts avec analyse IA intégrée",
	smartFilterHotLeads: "Leads Chauds",
	smartFilterNoResponse: "Sans Réponse",
	smartFilterHighIntent: "Haute Intention",
	smartFilterAutomation: "Avec Automatisation",
	smartFilterToday: "Aujourd'hui",
	smartFilterThisWeek: "Cette Semaine",
	smartFiltersLabel: "Filtres rapides :",
	allStatus: "Tous les Statuts",
	statusNew: "Nouveau",
	statusInProgress: "En contact",
	statusQualified: "Qualifié",
	allTemperatures: "Toutes",
	allChannels: "Tous les Canaux",
	channelEmail: "Email",
	channelWhatsapp: "WhatsApp",
	channelInstagram: "Instagram",
	channelForm: "Formulaire",
	advancedColumns: "Colonnes Avancées",
	clearFilters: "Effacer ({{count}})",
	statusNewLabel: "Nouveau",
	statusInProgressLabel: "En contact",
	statusQualifiedLabel: "Qualifié",
	tempTooltip: "Classification automatique basée sur l'intention du lead",
	scoreTooltip: "Score calculé automatiquement (0-100)",
	nextActionTooltip: "Ce qui fait le plus de sens maintenant :",
	insightTooltip: "Résumé rapide pour décider sans ouvrir le lead :",
	actionReplyManual: "Répondre manuellement",
	actionSendTemplate: "Envoyer un modèle",
	actionCreateOpportunity: "Créer opportunité",
	actionActivateAutomation: "Activer automatisation",
	actionArchive: "Archiver",
	actionFollowUp: "Relance",
	automationActive: "Active",
	now: "Maintenant",
	analyzeWithAI: "Analyser avec l'IA",
	importLeads: "Importer des leads",
	smartListsTitle: "Listes Intelligentes",
	smartListsWIP: "Fonctionnalité en développement",
	importLeadsTitle: "Importer des Leads",
	importLeadsWIP: "Fonctionnalité en développement",
	deleteLeadsTitle: "Supprimer {{count}} lead(s) ?",
	deleteLeadsDesc: "Cette action est irréversible. Les leads sélectionnés et toutes leurs conversations associées seront définitivement supprimés.",
	cancel: "Annuler",
	deleting: "Suppression...",
	deleteCompaniesTitle: "Supprimer {{count}} entreprise(s) ?",
	deleteCompaniesDesc: "Cette action est irréversible.",
	importCompanies: "Importer des entreprises",
	opportunitiesTitle: "Opportunités",
	opportunitiesDesc: "Gérez votre pipeline de ventes",
	pipelineSettings: "Pipeline",
	loadingOpportunities: "Chargement des opportunités...",
	noPipelineStages: "Aucune étape de pipeline",
	noPipelineStagesDesc: "Configurez les étapes du pipeline pour commencer à suivre les opportunités.",
	configurePipeline: "Configurer le Pipeline",
	opportunityMoved: "Opportunité déplacée",
	errorMovingOpportunity: "Erreur lors du déplacement de l'opportunité",
	opportunityWon: "Opportunité marquée comme gagnée ! 🎉",
	opportunityLost: "Opportunité marquée comme perdue",
	errorUpdatingOpportunity: "Erreur lors de la mise à jour de l'opportunité",
	opportunityDeleted: "Opportunité supprimée",
	errorDeletingOpportunity: "Erreur lors de la suppression de l'opportunité",
	createInvoiceTitle: "Créer une Facture ?",
	createInvoiceDesc: "L'opportunité \"{{title}}\" a été marquée comme gagnée !",
	createInvoiceValue: "Valeur :",
	createInvoicePrompt: "Souhaitez-vous créer une facture pour cette affaire ?",
	laterButton: "Plus tard",
	createInvoice: "Créer Facture",
	hotDeals: "Hot Deals",
	score: "Score",
	kanban: "Kanban",
	list: "Liste",
	allStatusFilter: "Toutes",
	openFilter: "Ouvertes",
	wonFilter: "Gagnées",
	lostFilter: "Perdues",
	oppKpiPipelineValue: "Valeur en Pipeline",
	oppKpiPipelineValueDesc: "Total des opportunités ouvertes",
	oppKpiWeightedValue: "Valeur Pondérée",
	oppKpiWeightedValueDesc: "Basée sur la probabilité",
	oppKpiOpenOpps: "Opportunités Ouvertes",
	oppKpiOpenOppsDesc: "En cours",
	oppKpiConversionRate: "Taux de Conversion",
	oppKpiConversionRateDesc: "Gagnées / (Gagnées + Perdues)",
	oppKpiWon: "Gagnées",
	oppKpiWonDesc: "Opportunités gagnées",
	oppKpiLost: "Perdues",
	oppKpiLostDesc: "Opportunités perdues",
	oppKpiAvgDealSize: "Valeur Moyenne",
	oppKpiAvgDealSizeDesc: "Par affaire gagnée",
	oppKpiAvgCloseTime: "Temps Moyen de Clôture",
	oppKpiAvgCloseTimeDesc: "Jours jusqu'à la clôture",
	pipelineActiveDeals: "Affaires Actives",
	pipelineTotalValue: "Valeur en Pipeline",
	pipelineWeightedValue: "Valeur Pondérée",
	pipelineWeightedSublabel: "par probabilité",
	pipelineAvgCycle: "Cycle Moyen",
	pipelineAvgCycleDays: "{{days}} jours",
	pipelineConversionRate: "Taux de Conversion",
	pipelineWonCount: "{{count}} gagnées",
	oppTableOpportunity: "Opportunité",
	oppTableContact: "Contact",
	oppTableCompany: "Entreprise",
	oppTableStage: "Étape",
	oppTableValue: "Valeur",
	oppTableProb: "Prob.",
	oppTableScore: "Score",
	oppTableCloseDate: "Date Clôture",
	oppTableHealth: "Santé",
	oppTableStatus: "Statut",
	oppTableViewDetails: "Voir détails",
	oppTableMarkWon: "Marquer comme gagné",
	oppTableMarkLost: "Marquer comme perdu",
	oppStatusWon: "Gagné",
	oppStatusLost: "Perdu",
	oppStatusOpen: "Ouvert",
	bulkEditSourceWebsite: "Site Web",
	bulkEditSourceReferral: "Recommandation",
	bulkEditSourceLinkedIn: "LinkedIn",
	bulkEditSourceColdCall: "Appel à froid",
	bulkEditSourceEvent: "Événement",
	bulkEditSourceOther: "Autre",
	bulkEditStatusProspect: "Prospect",
	bulkEditStatusLead: "Lead",
	bulkEditStatusActive: "Actif",
	bulkEditStatusChurned: "Perdu",
	bulkEditStatusInactive: "Inactif",
	bulkEditClientStatus: "Statut du Client",
	smartListFieldName: "Nom",
	smartListFieldEmail: "Email",
	smartListFieldIndustry: "Industrie",
	smartListFieldPhone: "Téléphone",
	smartListFieldCity: "Ville",
	smartListFieldSource: "Source",
	smartListFieldTemperature: "Température",
	smartListFieldScore: "Score",
	smartListFieldRevenue: "Chiffre d'Affaires",
	smartListFieldEmployees: "Employés",
	smartListFieldCreatedAt: "Créé le",
	importExport: "Importer / Exporter",
	kanbanAddOpportunity: "Ajouter opportunité",
	kanbanTotalValue: "Valeur Totale",
	kanbanWeighted: "Pondéré",
	kanbanAvgDays: "Moy: {{days}} jours",
	kanbanScore: "Score :",
	kanbanDragHere: "Glissez les opportunités ici",
	kanbanNewDeal: "Nouvelle Affaire",
	kanbanNextAction: "Prochaine Action :",
	kanbanSource: "Source",
	kanbanOwner: "Responsable",
	kanbanDaysAgo: "{{days}}j",
	kanbanAddCalculation: "+ Ajouter un calcul",
	kanbanCalcSum: "Somme",
	kanbanCalcAvg: "Moyenne",
	kanbanCalcMin: "Min",
	kanbanCalcMax: "Max",
	kanbanCalcCount: "Nombre",
	kanbanStageProgress: "Progression",
	sourceWebsite: "Site web",
	sourceReferral: "Recommandation",
	sourceEmail: "Email",
	sourceSocial: "Réseaux sociaux",
	sourcePhone: "Téléphone",
	sourceEvent: "Événement",
	sourceAdvertising: "Publicité",
	sourcePartner: "Partenaire",
	sourceOther: "Autre",
	oppDetailTitle: "Détails de l'Opportunité",
	oppDetailNotFound: "Opportunité non trouvée",
	oppDetailBackToList: "Retour aux opportunités",
	oppDetailTabOverview: "Vue d'ensemble",
	oppDetailTabInsights: "Insights IA",
	oppDetailTabTasks: "Tâches",
	oppDetailTabNotes: "Notes",
	oppDetailAdvancedTo: "Avancé à : {{stage}}",
	oppDetailAdvanceError: "Erreur lors de l'avancement de l'étape",
	oppDetailTasksComingSoon: "Gestion des tâches bientôt...",
	oppDetailNotesComingSoon: "Notes bientôt...",
	oppDetailActivity: "Activité",
	oppDetailAction: "Action : {{action}}",
	oppDetail_highlights: "Points clés",
	oppDetail_dealStage: "Étape",
	oppDetail_dealOwner: "Responsable",
	oppDetail_dealValue: "Valeur",
	oppDetail_associatedCompany: "Entreprise",
	oppDetail_ofRecords: "de",
	oppDetail_inStage: "dans",
	oppDetail_communication: "Communication",
	oppDetail_noCommunication: "Aucune communication enregistrée",
	oppDetail_lastContact: "Dernier Contact",
	oppDetail_dealInfo: "Info de l'Affaire",
	oppDetail_companyInfo: "Info de l'Entreprise",
	oppDetail_associations: "Associations",
	oppDetail_details: "Détails",
	oppDetail_comments: "Commentaires",
	oppDetail_noComments: "Aucun commentaire",
	oppDetail_noNotes: "Aucune note enregistrée",
	oppDetail_addNote: "Ajouter une note",
	oppDetail_saveNote: "Enregistrer",
	oppDetail_noteSaved: "Note enregistrée",
	oppDetail_noTasks: "Aucune tâche",
	oppDetail_addTask: "Ajouter une tâche",
	oppDetail_createTask: "Créer",
	oppDetail_taskCreated: "Tâche créée",
	oppDetail_taskTitlePlaceholder: "Titre de la tâche...",
	oppDetail_overdue: "En retard",
	oppDetail_completedTasks: "Terminées",
	oppDetail_copyUrl: "Copier l'URL",
	oppDetail_copyId: "Copier l'ID",
	oppDetail_copiedUrl: "URL copiée",
	oppDetail_copiedId: "ID copié",
	oppDetail_fieldUpdated: "Champ mis à jour",
	oppDetail_composeEmail: "Rédiger un email",
	oppDetail_favorite: "Favori",
	oppDetail_unfavorite: "Retirer des favoris",
	oppDetail_associatedCompanyTab: "Entreprise",
	oppDetail_associatedPeopleTab: "Contacts",
	oppDetail_callsTab: "Appels",
	oppDetail_showAllValues: "Afficher toutes les valeurs >",
	oppDetail_hideValues: "< Masquer les valeurs",
	oppDetail_priorityLevel: "Niveau de Priorité",
	oppDetail_listsSection: "Listes",
	oppDetail_addToList: "Ajouter à une liste",
	oppDetail_addToListSoon: "Fonctionnalité bientôt disponible",
	oppDetail_noLists: "Cet enregistrement n'a été ajouté à aucune liste",
	oppDetail_noDealValue: "Aucune valeur attribuée",
	oppDetail_viewAll: "Tout voir",
	oppDetail_allActivity: "Toute l'activité",
	oppDetail_noActivity: "Aucune activité enregistrée",
	oppDetail_noAssociatedCompany: "Aucune entreprise associée",
	oppDetail_noAssociatedPeople: "Aucun contact associé",
	oppDetail_noCalls: "Aucun appel enregistré",
	oppDetail_logCall: "Enregistrer un appel",
	oppDetail_logCallSoon: "Fonctionnalité bientôt disponible",
	oppDetail_currency: "Devise",
	oppDetail_addTab: "+ Ajouter un onglet",
	oppDetail_addTabSoon: "Onglets personnalisés bientôt",
	oppDetail_addWidget: "+ Ajouter un widget",
	oppDetail_addWidgetSoon: "Widgets personnalisés bientôt",
	oppDetail_documents: "Documents",
	oppDetail_noDocuments: "Aucun document",
	oppDetail_addSection: "+ Ajouter une section",
	oppDetail_addSectionSoon: "Sections personnalisées bientôt",
	oppDetail_copyTitle: "Titre copié",
	oppDetail_copiedTitle: "Titre copié dans le presse-papiers",
	oppDetail_shareRecord: "Partager l'enregistrement",
	oppDetail_expandView: "Agrandir la vue",
	oppDetail_expandViewSoon: "Vue agrandie bientôt disponible",
	oppDetail_companyDomains: "Domaines",
	oppDetail_companyCategories: "Catégories",
	oppDetail_companyICP: "ICP",
	oppDetail_billingAdmin: "Admin facturation",
	oppDetail_workspace: "Espace de travail",
	oppDetail_keyContact: "Contact clé",
	oppDetail_partner: "Partenaire",
	oppDetail_noRecordAssociated: "Aucun {{type}} associé",
	oppDetail_associate: "+ Associer",
	oppDetail_commentsTab: "Commentaires",
	oppDetail_addComment: "Écrire un commentaire...",
	oppDetail_postComment: "Publier",
	oppDetail_reply: "Répondre",
	oppDetail_deleteComment: "Supprimer",
	oppDetail_deleteCommentConfirm: "Supprimer ce commentaire ?",
	oppDetail_editComment: "Modifier",
	oppDetail_repliesCount: "{{count}} réponses",
	oppDetail_mentionSearch: "Rechercher des membres...",
	oppDetail_commentPosted: "Commentaire publié",
	oppDetail_commentDeleted: "Commentaire supprimé",
	companyTypeProspect: "Prospect",
	companyTypeClient: "Client",
	companyTypePartner: "Partenaire",
	companyTypeCompetitor: "Concurrent",
	companyTypeVendor: "Fournisseur",
	companyTypeUnknown: "Inconnu",
	actionScheduleMeeting: "Planifier réunion",
	actionResearch: "Rechercher",
	insightQuickSummary: "Résumé rapide pour décider :",
	tempAutoClassification: "Classification automatique basée sur l'intention",
	sidebarViews: "Vues",
	sidebarFavorites: "Favoris",
	sidebarRecords: "Enregistrements",
	sidebarLists: "Listes",
	sidebarCreateView: "Créer une nouvelle vue",
	sidebarAllLists: "Toutes les listes",
	sidebarSearchViews: "Rechercher des vues...",
	sidebarDealsOverview: "Vue d'ensemble",
	sidebarAllDeals: "Toutes les affaires",
	sidebarNoFavorites: "Pas encore de favoris",
	sidebarToggleFavorite: "Basculer en favori",
	sidebarViewSettings: "Paramètres de vue",
	sidebarCompanies: "Entreprises",
	sidebarPeople: "Personnes",
	sidebarDeals: "Affaires",
	sidebarInvoices: "Factures",
	sidebarDeleteView: "Supprimer la vue",
	sidebarEditView: "Modifier la vue",
	sidebarSetDefault: "Définir par défaut",
	sidebarDuplicate: "Dupliquer",
	sidebarRenameView: "Renommer",
	sidebarAddToFavorites: "Ajouter aux favoris",
	sidebarRemoveFavorite: "Retirer des favoris",
	sidebarNoLists: "Pas encore de listes",
	filterPillAdd: "Ajouter un filtre",
	filterPillRemove: "Supprimer le filtre",
	sortedBy: "Trié par",
	viewSettings: "Paramètres de vue",
	viewSettingsRename: "Renommer",
	exportExcel: "Exporter Excel",
	tableRowCount: "enregistrements",
	addColumn: "+ Ajouter une colonne",
	addCalculation: "+ Ajouter un calcul",
	sidebarNotifications: "Notifications",
	sidebarNotes: "Notes",
	sidebarEmails: "Emails",
	sidebarCalls: "Appels",
	sidebarReports: "Rapports",
	sidebarAutomations: "Automatisations",
	sidebarSequences: "Séquences",
	sidebarWorkflows: "Workflows",
	quickActions: "Actions rapides",
	inviteTeamMembers: "Inviter des membres",
	sidebarUsers: "Utilisateurs",
	sidebarWorkspaces: "Espaces de travail",
	sidebarPartners: "Partenaires",
	commandPaletteSearch: "Rechercher ou taper une commande...",
	navigation: "Navigation",
	oppLayout_configureLayout: "Configurer la mise en page",
	oppLayout_highlights: "Points clés",
	oppLayout_sidebar: "Barre latérale",
	oppLayout_resetDefaults: "Réinitialiser",
	oppLayout_saved: "Mise en page enregistrée",
	oppLayout_save: "Enregistrer",
	oppLayout_dealStage: "Étape du deal",
	oppLayout_dealOwner: "Responsable",
	oppLayout_associatedCompany: "Entreprise Associée",
	oppLayout_documents: "Documents",
	oppLayout_dealValue: "Valeur du deal",
	oppLayout_dragToReorder: "Glisser pour réorganiser les sections et basculer la visibilité",
	oppLayout_intelligence: "Intelligence",
	col_whatsapp: "WhatsApp",
	col_hasWhatsapp: "A WhatsApp",
	col_commercialName: "Nom Commercial",
	col_leadSource: "Source du Lead",
	col_primaryContact: "Contact Principal",
	col_fiscalAddress: "Adresse Fiscale",
	col_lastPurchase: "Dernier Achat",
	col_activityStart: "Début Activité",
	col_clientSince: "Client Depuis",
	col_clientTypes: "Type Client",
	col_entityType: "Type Entité",
	col_leadStatus: "Statut Lifecycle",
	col_icpFit: "ICP Fit",
	col_icpFitDesc: "Score 0-100",
	col_engagement: "Engagement",
	col_engagementDesc: "Score 0-100",
	col_pare: "PARE",
	col_pareDesc: "Score 0-100",
	col_nextFollowup: "Prochain Follow-up",
	col_marketingOptIn: "Opt-in Marketing",
	col_fiscalRegime: "Régime Fiscal",
	col_businessArea: "Domaine d'Activité",
	col_caeCode: "Code CAE",
	col_creditActive: "Crédit Actif",
	col_creditLimit: "Plafond Crédit €",
	col_paymentConditions: "Conditions Paiement",
	col_paymentMethod: "Mode Paiement",
	col_averageTicket: "Ticket Moyen €",
	col_totalRevenue: "Revenu Total €",
	col_sales2023: "Ventes 2023 €",
	col_sales2024: "Ventes 2024 €",
	col_sales2025: "Ventes 2025 €",
	col_sales2026: "Ventes 2026 €",
	filterChurned: "Perdus",
	filterCategoryABC: "Catégorie ABC",
	filterCatA: "A - Haute valeur",
	filterCatB: "B - Valeur moyenne",
	filterCatC: "C - Faible valeur",
	tabContacts: "Contacts",
	sortCompanyDesc: "Entreprise (Z-A)",
	noLinkedInUrlContacts: "Aucun contact sélectionné n'a d'URL LinkedIn",
	duplicates: "Doublons",
	revenueIntelligence: "Revenue Intelligence",
	analyzingRevenueIntelligence: "Analyse de revenue intelligence...",
	revenueAnalyzed: "{{count}} entreprise(s) analysées avec Revenue Intelligence",
	errorRevenueAnalysis: "Erreur lors de l'analyse de revenue",
	bulkEditTypeDecisionMaker: "Décideur",
	bulkEditTypeInfluencer: "Influenceur",
	bulkEditTypeChampion: "Champion",
	bulkEditTypeBlocker: "Bloqueur",
	bulkEditTypeEndUser: "Utilisateur Final",
	bulkEditTypeUnknown: "Inconnu",
	bulkEditTypeNurture: "Nourrir",
	bulkEditPayTransfer: "Virement",
	bulkEditPayCard: "Carte",
	bulkEditPayCheck: "Chèque",
	bulkEditPayCash: "Espèces",
	smartListFieldCompany: "Entreprise",
	smartListFieldState: "Statut",
	smartListFieldEstimatedValue: "Valeur Estimée",
	smartListFieldLastContact: "Dernier contact",
	viewLifecycle: "Voir Cycle de Vie",
	addressNumber: "Numéro",
	addressFloor: "Étage",
	region: "Région",
	birthDate: "Date de naissance"
};
var settings_default = {
	title: "Paramètres",
	workspace: "Workspace",
	general: "Général",
	channels: "Canaux",
	crm: "CRM",
	templates: "Modèles",
	automation: "Automatisation",
	experience: "Expérience",
	security: "Sécurité",
	integrations: "Intégrations",
	billing: "Facturation",
	workspaceName: "Nom du Workspace",
	workspaceLogo: "Logo du Workspace",
	timezone: "Fuseau Horaire",
	language: "Langue",
	languageDescription: "Choisissez la langue de l'interface",
	currency: "Devise",
	dateFormat: "Format de Date",
	notifications: "Notifications",
	emailNotifications: "Notifications par Email",
	pushNotifications: "Notifications Push",
	roles: "Rôles",
	members: "Membres",
	inviteMember: "Inviter un Membre",
	removeMember: "Retirer un Membre",
	dangerZone: "Zone de Danger",
	deleteWorkspace: "Supprimer le Workspace",
	exportData: "Exporter les Données",
	apiKeys: "Clés API",
	webhooks: "Webhooks",
	savedSuccessfully: "Enregistré avec succès",
	saveFailed: "Erreur lors de l'enregistrement",
	personal: "Personnel",
	advanced: "Avancé",
	nav_profile: "Profil",
	nav_appearance: "Apparence",
	nav_notifications: "Notifications",
	nav_general: "Général",
	nav_membersTeams: "Membres & Équipes",
	nav_channels: "Canaux & Sources",
	nav_crmData: "CRM & Données",
	nav_templates: "Modèles",
	nav_automationAI: "Automatisation & IA",
	nav_security: "Sécurité",
	nav_integrations: "Intégrations & API",
	nav_billing: "Plan & Facturation",
	nav_extensions: "Extensions",
	nav_developer: "Développeur",
	nav_callIntelligence: "Call Intelligence",
	profile_title: "Profil",
	profile_description: "Gérer vos informations personnelles",
	profile_infoBanner: "Les modifications s'appliquent à tous vos workspaces",
	profile_picture: "Photo de Profil",
	profile_pictureHint: "PNGs, JPEGs et GIFs de moins de 10Mo",
	profile_uploadNew: "Charger une nouvelle image",
	profile_remove: "Supprimer",
	profile_firstName: "Prénom",
	profile_lastName: "Nom",
	profile_email: "Adresse Email Principale",
	profile_editEmail: "Modifier",
	profile_timePreferences: "Préférences de temps",
	profile_timePreferencesDesc: "Gérer vos préférences de temps",
	profile_timezone: "Fuseau Horaire Préféré",
	profile_weekStart: "La semaine commence le",
	profile_monday: "Lundi",
	profile_sunday: "Dimanche",
	profile_saturday: "Samedi",
	profile_save: "Enregistrer",
	profile_saving: "Enregistrement...",
	profile_saved: "Profil mis à jour avec succès",
	profile_error: "Erreur lors de la mise à jour du profil",
	profile_logout: "Déconnexion",
	profile_logoutDesc: "Se déconnecter de votre compte sur cet appareil",
	appearance_title: "Apparence",
	appearance_description: "Personnaliser l'interface et les préférences visuelles",
	appearance_theme: "Thème",
	appearance_themeDesc: "Choisissez entre clair, sombre ou automatique",
	appearance_light: "Clair",
	appearance_dark: "Sombre",
	appearance_system: "Système",
	appearance_language: "Langue",
	appearance_languageDesc: "Choisissez la langue de l'interface",
	appearance_dateFormat: "Format de Date",
	appearance_dateFormatDesc: "Comment les dates sont affichées",
	appearance_currency: "Devise",
	appearance_currencyDesc: "Devise par défaut pour les valeurs monétaires",
	notifications_title: "Notifications",
	notifications_description: "Configurer comment vous recevez les notifications",
	notifications_email: "Notifications par Email",
	notifications_emailDesc: "Recevoir les notifications importantes par email",
	notifications_push: "Notifications Push",
	notifications_pushDesc: "Recevoir les notifications push dans le navigateur",
	notifications_inApp: "Notifications In-App",
	notifications_inAppDesc: "Afficher les notifications dans l'application",
	notifications_newLeads: "Nouveaux Leads",
	notifications_newLeadsDesc: "Notifier quand de nouveaux leads sont capturés",
	notifications_dealUpdates: "Mises à jour des Deals",
	notifications_dealUpdatesDesc: "Notifier quand les deals changent d'étape",
	notifications_mentions: "Mentions",
	notifications_mentionsDesc: "Notifier quand vous êtes mentionné dans les commentaires",
	nav_emailCalendar: "Email & Calendrier",
	emailCalendar_title: "Comptes Email & Calendrier",
	emailCalendar_description: "Gérer et synchroniser vos comptes email et calendrier",
	emailCalendar_connectedAccounts: "Comptes connectés",
	emailCalendar_privacyNotice: "Nous prenons votre vie privée très au sérieux. Lisez notre Politique de Confidentialité.",
	emailCalendar_connectGoogle: "Connecter Google",
	emailCalendar_connectMicrosoft: "Connecter Microsoft",
	emailCalendar_connectIMAP: "Connecter IMAP",
	emailCalendar_connectHostinger: "Connecter Hostinger",
	emailCalendar_default: "Par défaut",
	emailCalendar_inSync: "Synchronisé",
	emailCalendar_error: "Erreur",
	emailCalendar_pending: "En attente",
	emailCalendar_syncing: "Synchronisation",
	emailCalendar_setDefault: "Définir par défaut",
	emailCalendar_disconnect: "Déconnecter",
	emailCalendar_settings: "Paramètres",
	emailCalendar_emailCalendar: "Email, Calendrier",
	emailCalendar_emailOnly: "Email",
	emailCalendar_signature: "Signature email",
	emailCalendar_signatureDesc: "Configurez votre signature email par défaut",
	emailCalendar_watermark: "Filigrane FastCRM",
	emailCalendar_watermarkDesc: "Ajouter \"Envoyé avec FastCRM\" à la fin des emails envoyés",
	emailCalendar_defaultAccount: "Compte d'envoi par défaut",
	emailCalendar_defaultAccountDesc: "Choisissez quel compte est utilisé pour rédiger de nouveaux emails",
	emailCalendar_noAccounts: "Aucun compte connecté",
	emailCalendar_noAccountsDesc: "Connectez un compte email pour commencer à envoyer et recevoir des emails",
	searchPlaceholder: "Rechercher dans les paramètres...",
	noResults: "Aucun résultat trouvé",
	resultsFound: "{{count}} résultat trouvé",
	resultsFound_plural: "{{count}} résultats trouvés",
	noMatchingCategories: "Aucune catégorie correspondante",
	callIntel_title: "Call Intelligence",
	callIntel_description: "Gérer les paramètres d'enregistrement d'appels et d'analyse IA",
	callIntel_autoRecord: "Enregistrer les réunions automatiquement",
	callIntel_autoRecordDesc: "Gérer quelles réunions doivent être enregistrées automatiquement.",
	callIntel_external: "Réunions externes",
	callIntel_externalDesc: "Uniquement les réunions avec des participants externes",
	callIntel_recommended: "Recommandé",
	callIntel_allMeetings: "Toutes les réunions",
	callIntel_allMeetingsDesc: "Toutes les réunions seront enregistrées",
	callIntel_none: "Aucune",
	callIntel_noneDesc: "Aucune réunion ne sera enregistrée",
	callIntel_transcription: "Transcription & Résumé IA",
	callIntel_transcriptionToggle: "Transcription automatique",
	callIntel_transcriptionLang: "Langue de transcription",
	callIntel_aiSummary: "Résumé IA",
	callIntel_aiSummaryToggle: "Résumé automatique des réunions",
	callIntel_aiSummaryDesc: "Générer automatiquement des résumés avec les sujets clés et les actions après chaque appel.",
	callIntel_privacy: "Confidentialité & CRM",
	callIntel_consent: "Notification de consentement",
	callIntel_consentDesc: "Notifier les participants que l'appel est enregistré",
	callIntel_crmAutoLink: "Lier au CRM automatiquement",
	callIntel_crmAutoLinkDesc: "Associer les enregistrements aux contacts et affaires",
	callIntel_retention: "Rétention des enregistrements",
	callIntel_retentionDays: "jours",
	callIntel_insightsTemplate: "Modèle d'insights par défaut",
	callIntel_insightsTemplateDesc: "Le modèle sélectionné sera automatiquement appliqué à vos réunions.",
	callIntel_saved: "Paramètres Call Intelligence enregistrés",
	nav_profilePermissions: "Permissions par profil",
	nav_profilePermissions_desc: "Définissez les menus visibles pour chaque fonction commerciale."
};
var landing_default = {
	nav: {
		"features": "Fonctionnalités",
		"intelligence": "Intelligence",
		"pricing": "Tarifs",
		"faq": "FAQ",
		"fastclub": "FastClub",
		"signIn": "Se Connecter",
		"careers": "Carrières"
	},
	hero: {
		"badge": "Plateforme pour Entrepreneurs",
		"title1": "Construisez votre CRM.",
		"title2": "Développez vos revenus.",
		"title3": "Avant qu'ils n'arrivent",
		"subtitle": "Voyez vos revenus avant qu'ils n'arrivent. Health scores, intelligence des affaires et automatisations intelligentes — intégrés dans chaque objet.",
		"startFree": "Commencer Gratuitement",
		"seeHow": "Voir comment ça marche",
		"namePlaceholder": "Votre nom",
		"emailPlaceholder": "Votre email professionnel",
		"freeNote": "Gratuit pour toujours jusqu'à 2 utilisateurs · Sans carte de crédit"
	},
	problem: {
		"badge": "Le Problème",
		"title": "Ça vous dit quelque chose ?",
		"subtitle": "La plupart des CRM stockent des contacts. FastCRM vous dit quoi en faire.",
		"q1": "\"Je ne sais pas quelles affaires vont vraiment se conclure.\"",
		"q2": "\"Ma prévision est une supposition — pas une stratégie.\"",
		"q3": "\"Je passe plus de temps à mettre à jour mon CRM qu'à vendre.\"",
		"q4": "\"J'ai besoin de devis et de facturation, mais je ne veux pas d'un autre outil.\""
	},
	solution: {
		"badge": "Plateforme",
		"title": "Tout ce dont vous avez besoin pour",
		"titleHighlight": "conclure plus d'affaires.",
		"subtitle": "Quatre piliers. Une plateforme. Conçue pour les équipes de revenus qui veulent de la structure sans complexité.",
		"learnMore": "En savoir plus →",
		"pillar1Headline": "Vos données, votre structure.",
		"pillar1Name": "CRM Flexible Basé sur les Objets",
		"pillar1Desc": "Contacts, Entreprises, Affaires comme objets flexibles. Champs personnalisés, vues et pipelines qui s'adaptent à votre façon de vendre.",
		"pillar1F1": "Objets et champs personnalisés qui correspondent à votre processus",
		"pillar1F2": "Vues et filtres enregistrés pour chaque membre de l'équipe",
		"pillar1F3": "Multiples pipelines pour différents produits ou segments",
		"pillar2Headline": "Sachez quoi faire ensuite.",
		"pillar2Name": "Revenue Intelligence Intégrée",
		"pillar2Desc": "Health scores, stage benchmarks et deal insights — pas seulement des dashboards.",
		"pillar2F1": "Health scoring sur chaque opportunité",
		"pillar2F2": "Stage benchmarks qui signalent les affaires bloquées",
		"pillar2F3": "Analyse win/loss avec vos propres données",
		"pillar3Headline": "Du follow-up au workflow complet.",
		"pillar3Name": "Automatisations qui Passent à l'Échelle",
		"pillar3Desc": "Commencez avec des rappels simples. Évoluez vers des automatisations complexes à mesure que votre équipe grandit.",
		"pillar3F1": "Trigger, condition, action — builder visuel",
		"pillar3F2": "Templates préconfigurés pour les workflows courants",
		"pillar3F3": "Suggestions intelligentes basées sur les patterns d'affaires",
		"pillar4Headline": "Activez ce dont vous avez besoin.",
		"pillar4Name": "Extensions via Marketplace",
		"pillar4Desc": "Extensions officielles pour devis, facturation et revenus B2B. Un clic pour activer, zéro friction.",
		"pillar4F1": "Packs d'extensions curatés et bundles",
		"pillar4F2": "Activation en un clic avec provisionnement instantané",
		"pillar4F3": "Les extensions suivent le design du CRM — pas de sensation \"ajouté\""
	},
	comparison: {
		"badge": "Intelligence",
		"title": "Pourquoi",
		"titleHighlight": "FastCRM ?",
		"subtitle": "Intelligence des revenus, pas des devinettes.",
		"vsSpreadsheets": "vs Tableurs",
		"vsSpreadsheetsP": "Pas de health scores. Pas d'automatisation. Pas d'intelligence.",
		"vsSpreadsheetsS": "FastCRM donne à chaque affaire un score et à chaque étape un benchmark.",
		"vsTraditional": "vs CRMs Traditionnels",
		"vsTraditionalP": "Ils stockent des contacts. Ils ne vous disent pas quoi faire.",
		"vsTraditionalS": "FastCRM fait remonter des insights — pas seulement des dashboards.",
		"vsEnterprise": "vs Plateformes Enterprise",
		"vsEnterpriseP": "6 mois d'onboarding. Des modules que vous n'utiliserez jamais.",
		"vsEnterpriseS": "FastCRM : setup en minutes, étendez uniquement ce dont vous avez besoin."
	},
	architecture: {
		"badge": "Pour Qui",
		"title": "Conçu pour les",
		"titleHighlight": "équipes SaaS qui vendent.",
		"subtitle": "De la première affaire aux opérations de revenus. FastCRM s'adapte à votre stade.",
		"founder": "Fondateur SaaS",
		"founderSub": "Construire votre premier processus de vente structuré",
		"founderB1": "Configurez votre pipeline en minutes — pas en jours",
		"founderB2": "Health scores sur chaque affaire dès le premier jour",
		"founderB3": "Follow-ups automatisés pour que rien ne passe entre les mailles",
		"founderB4": "Commencez gratuitement. Upgrade quand les revenus augmentent.",
		"team": "Équipe de Vente",
		"teamSub": "5-15 personnes, prêtes pour une vraie visibilité pipeline",
		"teamB1": "Multi-pipeline pour différents produits ou segments",
		"teamB2": "Stage benchmarks qui signalent les affaires bloquées",
		"teamB3": "Inbox partagée avec chronologie client unifiée",
		"teamB4": "Devis et facturation sans changer d'outil",
		"growing": "SaaS en Croissance",
		"growingSub": "Opérations de revenus nécessitant de l'intelligence à grande échelle",
		"growingB1": "Forecasting basé sur vos données réelles",
		"growingB2": "Automatisations personnalisées avec audit trail complet",
		"growingB3": "Accès API pour les intégrations de votre tech stack",
		"growingB4": "Rôles avancés et contrôle des workspaces"
	},
	positioning: {
		"badge": "Pour Qui",
		"title": "Pas pour tout le monde.",
		"subtitle": "FastCRM est pour les équipes SaaS qui valorisent la clarté des revenus — pas le stockage de contacts.",
		"founders": "Fondateurs SaaS",
		"foundersDesc": "Construire la première opération de vente structurée avec une vraie intelligence",
		"teams": "Équipes de Vente en Croissance",
		"teamsDesc": "Passer des tableurs à la visibilité pipeline et aux insights d'affaires",
		"leaders": "Leaders de Revenus",
		"leadersDesc": "Scaler les opérations de revenus avec forecasting, automatisations et données"
	},
	pricing: {
		"badge": "Tarifs",
		"title": "Tarifs simples et transparents.",
		"subtitle": "Commencez gratuitement. Évoluez au fur et à mesure. Sans surprises.",
		"startFree": "Commencer Gratuitement",
		"startFreeUpgrade": "Commencer Gratuitement, Upgrade Plus Tard",
		"mostPopular": "Le plus populaire",
		"extendBundles": "Étendre avec des bundles",
		"extendBundlesSub": "Packs d'extensions préconfigurés. Économisez vs achat individuel.",
		"starter": "Starter",
		"starterSub": "Pour commencer",
		"growth": "Growth",
		"growthSub": "Pour les équipes en croissance",
		"scale": "Scale",
		"scaleSub": "Pour les entreprises en expansion",
		"enterprise": "Enterprise",
		"perMonth": "/mois",
		"save": "Économisez {{percent}}%",
		"f_users_1_3": "1-3 utilisateurs",
		"f_crm_core": "CRM core (Objets + Inbox)",
		"f_basic_health": "Health score basique",
		"f_1_pipeline": "1 pipeline",
		"f_3_automations": "3 automatisations",
		"f_500_emails": "500 emails/mois",
		"f_10_users": "Jusqu'à 10 utilisateurs",
		"f_multi_pipeline": "Multi-pipeline",
		"f_stage_benchmarks": "Stage benchmarks",
		"f_adv_automation": "Templates d'automatisation avancés",
		"f_marketplace": "Marketplace actif",
		"f_ai_suggestions": "Suggestions et insights IA",
		"f_500_ai": "500 appels IA/mois",
		"f_5000_emails": "5 000 emails/mois",
		"f_unlimited_users": "Utilisateurs illimités",
		"f_adv_intelligence": "Intelligence Avancée",
		"f_adv_automations": "Automatisations avancées",
		"f_api_access": "Accès API",
		"f_adv_roles": "Rôles avancés",
		"f_priority_support": "Support prioritaire",
		"f_white_label": "Branding white-label",
		"f_5000_ai": "5 000 appels IA/mois"
	},
	fastclub: {
		"badge": "Private Capital Circle",
		"title": "Le cercle privé de l'",
		"titleHighlight": "écosystème FastCRM.",
		"subtitle": "Un environnement restreint où entrepreneurs, investisseurs et décideurs stratégiques alignent les opportunités avec méthode, contrôle et métriques réelles.",
		"validatedAccess": "Accès Validé",
		"validatedAccessDesc": "Entrée soumise à évaluation stratégique et limitation par secteur.",
		"objectiveMatching": "Matching Objectif",
		"objectiveMatchingDesc": "Connexions basées sur des critères réels, pas sur le volume.",
		"totalConfidentiality": "Confidentialité Totale",
		"totalConfidentialityDesc": "Données protégées, interactions traçables, sans exposition publique.",
		"cta": "Découvrir le Private Capital Circle",
		"ctaNote": "Accès exclusivement sur invitation ou candidature validée."
	},
	finalCta: {
		"title": "Voyez vos revenus clairement.",
		"subtitle": "Commencez gratuitement. Sans carte de crédit. Votre premier insight en moins de 2 minutes.",
		"cta": "Commencer Gratuitement",
		"emailPlaceholder": "Votre email professionnel"
	},
	faq: {
		"badge": "FAQ",
		"title": "Questions Fréquentes",
		"subtitle": "Tout ce que vous devez savoir avant de commencer.",
		"q1": "Qu'est-ce qui est inclus dans le plan gratuit ?",
		"a1": "Le plan Starter inclut le CRM core avec objets, contacts, entreprises et affaires. Vous obtenez 1 pipeline, des health scores basiques, 3 automatisations et une inbox partagée. Jusqu'à 3 utilisateurs.",
		"q2": "Comment fonctionnent les extensions ?",
		"a2": "Les extensions sont des add-ons officiels qui étendent les capacités de FastCRM. Vous pouvez les activer individuellement ou en bundles (avec réduction). Toutes incluent un essai gratuit de 14 jours.",
		"q3": "Quelle est la différence entre extensions et bundles ?",
		"a3": "Les extensions sont des packs de fonctionnalités individuels. Les bundles regroupent des extensions liées avec une réduction.",
		"q4": "Puis-je changer de plan à tout moment ?",
		"a4": "Oui. Upgrade instantané, downgrade à la fin de la période de facturation. Sans engagement.",
		"q5": "En quoi FastCRM est différent des CRMs traditionnels ?",
		"a5": "Les CRMs traditionnels stockent des contacts. FastCRM vous dit quoi en faire. Chaque affaire a un health score, chaque étape a des benchmarks.",
		"q6": "Ai-je besoin de connaissances techniques ?",
		"a6": "Non. FastCRM est conçu pour les équipes de vente et les fondateurs. L'interface est intuitive et l'intelligence est intégrée.",
		"q7": "Mes données sont-elles sécurisées ?",
		"a7": "Oui. Sécurité au niveau des lignes, isolation des workspaces, données sensibles chiffrées et authentification robuste.",
		"q8": "Puis-je intégrer mes outils existants ?",
		"a8": "FastCRM s'intègre nativement avec Stripe, WhatsApp Business, Instagram, fournisseurs d'email et plus. Le plan Scale inclut l'accès API."
	},
	testimonials: {
		"badge": "Preuve Sociale",
		"title": "Des équipes qui accélèrent déjà leurs revenus",
		"subtitle": "Découvrez comment des entreprises comme la vôtre ont transformé leur pipeline avec FastCRM.",
		"t1Quote": "FastCRM a complètement changé la façon dont nous gérons notre pipeline. En 2 semaines, nous avions une visibilité totale.",
		"t1Name": "Ana Rodrigues",
		"t1Title": "Head of Sales",
		"t1Company": "TechFlow",
		"t2Quote": "Enfin un CRM qui nous dit quoi faire, pas seulement où stocker les contacts. Les health scores sont un game-changer.",
		"t2Name": "Miguel Santos",
		"t2Title": "Co-Founder",
		"t2Company": "ScaleUp.io",
		"t3Quote": "Nous sommes passés des feuilles de calcul à la revenue intelligence en moins d'une heure. L'équipe l'a adopté immédiatement.",
		"t3Name": "Sofia Costa",
		"t3Title": "Revenue Operations",
		"t3Company": "DataBridge",
		"trustedBy": "Des entreprises qui font confiance à FastCRM"
	},
	footer: {
		"tagline": "Plateforme d'Intelligence des Revenus",
		"privacy": "Confidentialité",
		"terms": "Conditions",
		"gdpr": "RGPD",
		"allRightsReserved": "Tous droits réservés."
	},
	integrations: {
		"badge": "INTÉGRATIONS",
		"title": "Connectez-vous à tout",
		"subtitle": "FastCRM s'intègre nativement avec les outils que vous utilisez déjà. Paiements, communication, marketing et productivité — tout en un seul endroit."
	}
};
var inbox_default = {
	title: "Boîte de Réception",
	compose: "Rédiger",
	reply: "Répondre",
	forward: "Transférer",
	archive: "Archiver",
	markAsRead: "Marquer comme lu",
	markAsUnread: "Marquer comme non lu",
	"delete": "Supprimer",
	subject: "Objet",
	to: "À",
	from: "De",
	cc: "Cc",
	bcc: "Cci",
	send: "Envoyer",
	draft: "Brouillon",
	drafts: "Brouillons",
	sent: "Envoyés",
	trash: "Corbeille",
	noMessages: "Aucun message",
	attachment: "Pièce jointe",
	attachments: "Pièces jointes"
};
var automations_default = {
	title: "Automatisations",
	createRule: "Créer une Règle",
	editRule: "Modifier la Règle",
	trigger: "Déclencheur",
	condition: "Condition",
	action: "Action",
	active: "Active",
	inactive: "Inactive",
	noRules: "Aucune règle d'automatisation",
	suggestions: "Suggestions",
	templates: "Modèles",
	testRule: "Tester la Règle",
	runHistory: "Historique d'Exécution",
	lastRun: "Dernière Exécution",
	runsToday: "Exécutions Aujourd'hui",
	successRate: "Taux de Réussite"
};
var intelligence_default = {
	title: "Intelligence",
	healthScore: "Score de Santé",
	forecast: "Prévision",
	forecastConfidence: "Confiance de la Prévision",
	dealHealth: "Santé de l'Affaire",
	stageAnalysis: "Analyse par Étape",
	benchmarks: "Benchmarks",
	atRisk: "À Risque",
	healthy: "Sain",
	watch: "Surveiller",
	critical: "Critique",
	pipelineHealth: "Santé du Pipeline",
	revenueIntelligence: "Intelligence des Revenus",
	multiPipeline: "Multi-Pipeline",
	comparison: "Comparaison",
	insights: "Insights",
	noInsights: "Aucun insight disponible"
};
var invoices_default = {
	title: "Factures",
	createInvoice: "Créer une Facture",
	editInvoice: "Modifier la Facture",
	invoiceNumber: "Numéro de Facture",
	issueDate: "Date d'Émission",
	dueDate: "Date d'Échéance",
	paid: "Payée",
	unpaid: "Impayée",
	overdue: "En Retard",
	draft: "Brouillon",
	sent: "Envoyée",
	total: "Total",
	subtotal: "Sous-total",
	tax: "Taxe",
	vat: "TVA",
	vatIncluded: "TTC",
	vatExcluded: "+ TVA ({{rate}}%)",
	discount: "Remise",
	items: "Articles",
	addItem: "Ajouter un Article",
	sendInvoice: "Envoyer la Facture",
	downloadPdf: "Télécharger le PDF",
	markAsPaid: "Marquer comme Payée",
	statusDraft: "Brouillon",
	statusSent: "Envoyée",
	statusPaid: "Payée",
	statusPartiallyPaid: "Partiellement Payée",
	statusOverdue: "En retard",
	statusCancelled: "Annulée",
	tabInvoices: "Factures",
	tabRecurring: "Récurrentes",
	tabFiscal: "Fiscalité",
	tabSaft: "SAF-T",
	tabSettings: "Paramètres",
	sortNewest: "Plus récentes",
	sortOldest: "Plus anciennes",
	sortHighestValue: "Valeur la plus élevée",
	sortLowestValue: "Valeur la plus basse",
	sortDueSoon: "Échéance proche",
	sortNumberAsc: "Numéro (A-Z)",
	filterStatus: "Statut",
	filterValue: "Valeur",
	filterPeriod: "Période",
	filterSmart: "Filtres Intelligents",
	valueHigh: "Élevé (>5 000€)",
	valueMedium: "Moyen (1 000-5 000€)",
	valueLow: "Bas (<1 000€)",
	timingToday: "Aujourd'hui",
	timingWeek: "Cette semaine",
	timingMonth: "Ce mois",
	timingQuarter: "Ce trimestre",
	dueSoon7: "Échéance dans 7 jours",
	highValuePending: "Haute valeur en attente",
	recurringClients: "Clients récurrents",
	colNumber: "Numéro",
	colClient: "Client",
	colIssueDate: "Date d'Émission",
	colDueDate: "Échéance",
	colTotal: "Total",
	colPending: "En attente",
	colStatus: "Statut",
	viewDetails: "Voir les détails",
	markAsSent: "Marquer comme envoyée",
	deleteInvoice: "Supprimer",
	confirmDelete: "Êtes-vous sûr de vouloir supprimer cette facture ?",
	noInvoices: "Aucune facture",
	noInvoicesDesc: "Créez votre première facture pour commencer à gérer les paiements.",
	createFirstInvoice: "Créer une Facture",
	selectedCount_one: "{{count}} sélectionnée",
	selectedCount_other: "{{count}} sélectionnées",
	"export": "Exporter",
	show: "Afficher",
	perPage: "par page",
	pageOf: "Page {{current}} sur {{total}}",
	searchInvoices: "Rechercher des factures...",
	newInvoice: "Nouvelle Facture",
	kpiDraft: "Brouillon",
	kpiSent: "Envoyées",
	kpiPaid: "Payées",
	kpiOverdue: "En retard",
	kpiPartiallyPaid: "Partiellement Payées",
	invoicesExported: "{{count}} factures exportées",
	csvNumber: "Numéro",
	csvClient: "Client",
	csvEmail: "Email",
	csvIssueDate: "Date Émission",
	csvDueDate: "Échéance",
	csvTotal: "Total",
	csvStatus: "Statut",
	bulkSend: "Envoyer",
	bulkMarkPaid: "Marquer comme payée",
	bulkSent: "{{count}} factures envoyées",
	bulkPaid: "{{count}} factures marquées comme payées",
	noDraftToSend: "Aucune facture brouillon sélectionnée",
	noInvoicesToPay: "Aucune facture envoyée/échue sélectionnée",
	registerPayment: "Enregistrer un Paiement",
	remainingAmount: "Solde restant",
	paymentAmount: "Montant",
	fullPayment: "Paiement Total",
	paymentDate: "Date du Paiement",
	paymentMethod: "Mode de Paiement",
	selectMethod: "Sélectionner un mode...",
	methodTransfer: "Virement Bancaire",
	methodMBWay: "MB WAY",
	methodMultibanco: "Multibanco",
	methodCash: "Espèces",
	methodCheck: "Chèque",
	methodCard: "Carte",
	methodOther: "Autre",
	paymentReference: "Référence",
	referencePlaceholder: "Nº justificatif...",
	paymentNotes: "Notes",
	notesPlaceholder: "Notes optionnelles...",
	cancel: "Annuler",
	confirmPayment: "Confirmer le Paiement",
	paymentRegistered: "Paiement enregistré avec succès",
	paymentError: "Erreur lors de l'enregistrement du paiement",
	paymentsHistory: "Historique des Paiements",
	paymentProgress: "Progression du Paiement",
	totalPaidLabel: "Payé",
	remainingLabel: "Restant",
	noPayments: "Aucun paiement enregistré"
};
var products_default = {
	title: "Produits",
	addProduct: "Ajouter un Produit",
	editProduct: "Modifier le Produit",
	productName: "Nom du Produit",
	category: "Catégorie",
	categories: "Catégories",
	sku: "SKU",
	stock: "Stock",
	price: "Prix",
	cost: "Coût",
	margin: "Marge",
	active: "Actif",
	inactive: "Inactif",
	noProducts: "Aucun produit",
	variants: "Variantes",
	images: "Images"
};
var auth_default = {
	welcomeBack: "Bon retour",
	signInSubtitle: "Connectez-vous à votre compte pour continuer",
	email: "Adresse email",
	emailPlaceholder: "vous@entreprise.com",
	password: "Mot de passe",
	forgotPassword: "Mot de passe oublié ?",
	signIn: "Se Connecter",
	noAccount: "Pas de compte ?",
	createAccount: "Créer un compte",
	invalidCredentials: "Email ou mot de passe invalide",
	welcomeBackSuccess: "Bon retour !",
	signUp: "Créer un Compte",
	signUpSubtitle: "Créez votre compte pour commencer",
	fullName: "Nom complet",
	confirmPassword: "Confirmer le mot de passe",
	alreadyHaveAccount: "Vous avez déjà un compte ?",
	authHeroTitle: "Transformez les leads en clients",
	authHeroSubtitle: "avec le CRM le plus intelligent",
	benefit1: "Gestion des contacts simplifiée",
	benefit2: "Automatisation des ventes avec IA",
	benefit3: "Rapports en temps réel",
	benefit4: "Intégrations WhatsApp et Email",
	socialProof: "Plus de 500 entreprises font déjà confiance à FastCRM",
	testimonial: "\"Nous avons augmenté les ventes de 40% au premier trimestre. FastCRM a révolutionné notre opération commerciale.\"",
	testimonialAuthor: "— João Silva, PDG de TechStart",
	privacy: "Confidentialité",
	terms: "Conditions"
};
var reports_default = {
	sales_performance: "Performance Commerciale",
	sales_subtitle: "Analyse complète du pipeline, conversions et revenus",
	period: "Période",
	this_week: "Cette semaine",
	this_month: "Ce mois",
	this_quarter: "Trimestre",
	this_year: "Cette année",
	refresh: "Actualiser",
	"export": "Exporter",
	pipeline_value: "Pipeline Total",
	won_revenue: "Revenus Gagnés",
	win_rate: "Taux de Conversion",
	avg_cycle: "Cycle Moyen",
	proposal_conversion: "Conversion Propositions",
	mql_to_sql: "MQL → SQL",
	weekly_lead_flow: "Flux Hebdo de Leads",
	by_source: "par source",
	won_revenue_by_month: "Revenus par Mois",
	last_12_months: "12 derniers mois",
	arr_trend: "Tendance Revenus",
	cumulative: "Cumulée",
	conversion_funnel: "Entonnoir de Conversion",
	this_quarter_label: "Ce Trimestre",
	last_quarter_label: "Trimestre Précédent",
	vs_last_quarter: "vs trimestre précédent",
	sales_velocity: "Vélocité Commerciale",
	velocity_formula: "deals × valeur moy. × taux × cycle moy.",
	deals: "Deals",
	avg_value: "Valeur Moy.",
	cycle_days: "Cycle (jours)",
	velocity_per_day: "par jour",
	top_performers: "Top Performers",
	deals_won: "deals gagnés",
	no_data: "Aucune donnée",
	source_analysis: "Analyse par Source",
	lead_sources: "Sources de leads",
	active_deals: "deals actifs",
	no_leads: "Aucun lead sur cette période",
	no_opportunities: "Aucune opportunité",
	loading: "Chargement...",
	stage_duration_heatmap: "Heatmap de Durée par Étape",
	stage_duration_subtitle: "Temps moyen des deals dans chaque étape du pipeline",
	stage_avg_days: "moy",
	stage_deals_count: "deals",
	stage_expected: "Attendu",
	stage_under_expected: "Sous l'attendu",
	stage_on_track: "Dans les temps",
	stage_over_expected: "Au-dessus de l'attendu",
	deal_forecast_chart: "Prévision des Deals par Étape",
	deal_forecast_subtitle: "Revenu projeté basé sur la probabilité du pipeline",
	deal_forecast_total: "Valeur Totale",
	deal_forecast_weighted: "Valeur Pondérée",
	deal_forecast_probability: "Probabilité",
	deal_forecast_total_weighted: "Pipeline Pondéré Total",
	deal_forecast_deals: "deals"
};
var meetings_default = {
	transcript_title: "Transcription de la Réunion",
	transcript_duration: "Durée",
	transcript_speakers: "participants",
	transcript_sentiment: "Sentiment",
	transcript_sentimentPositive: "Positif",
	transcript_sentimentNegative: "Négatif",
	transcript_sentimentNeutral: "Neutre",
	transcript_sentimentMixed: "Mixte",
	transcript_aiSummary: "Résumé IA",
	transcript_keyMoments: "Moments clés",
	transcript_topics: "Sujets",
	transcript_actionItems: "Actions",
	transcript_search: "Rechercher dans la transcription...",
	transcript_filterAll: "Tous",
	transcript_filterSpeaker: "Intervenant",
	transcript_showKeyOnly: "Moments clés uniquement",
	transcript_decision: "Décision",
	transcript_action_item: "Action",
	transcript_question: "Question",
	transcript_objection: "Objection",
	transcript_insight: "Insight",
	transcript_commitment: "Engagement",
	transcript_processing: "En cours",
	transcript_completed: "Terminée",
	transcript_failed: "Échouée",
	transcript_pending: "En attente",
	transcript_analyze: "Analyser avec l'IA",
	transcript_reanalyze: "Ré-analyser",
	transcript_noTranscript: "Aucun enregistrement trouvé pour cette réunion.",
	transcript_noSegments: "Aucun segment trouvé.",
	transcript_assignee: "Responsable",
	transcript_dueDate: "Date limite",
	transcript_confidence: "Confiance",
	transcript_host: "Hôte",
	transcript_client: "Client",
	transcript_attendee: "Participant",
	transcript_exportPdf: "Exporter PDF",
	transcript_copyText: "Copier le texte",
	transcript_backToMeeting: "Retour à la réunion",
	transcript_statusLabel: "Statut",
	transcript_keyMoment: "Moment clé",
	transcript_viewTranscript: "Voir la Transcription",
	recording_upload: "Télécharger l'Enregistrement",
	recording_dropzone: "Déposez votre fichier audio ou vidéo ici",
	recording_dropzoneHint: "MP3, WAV, WebM, OGG, MP4, QuickTime",
	recording_uploading: "Téléchargement en cours...",
	recording_uploadSuccess: "Enregistrement téléchargé avec succès",
	recording_uploadFailed: "Échec du téléchargement",
	recording_maxSize: "Taille max : 500 Mo",
	recording_invalidType: "Type de fichier invalide",
	recording_crmLinks: "Entités CRM Liées",
	recording_linkedContact: "Contact",
	recording_linkedDeal: "Affaire",
	recording_linkedCompany: "Entreprise",
	recording_autoLinked: "Lié automatiquement",
	recording_manualLink: "Lien manuel",
	recording_confirmUpload: "Confirmer le Téléchargement"
};
var ask_default = {
	title: "Ask FastCRM",
	subtitle: "Intelligence commerciale à votre service.",
	emptyTitle: "Interrogez vos revenus",
	emptyDescription: "Consultez votre pipeline, prévisions et affaires — puis agissez sur les résultats.",
	placeholder: "Interrogez vos revenus...",
	recent: "Récents",
	suggested: "Suggérés",
	chipsDealsAtRisk: "Affaires à risque",
	chipsNoActivity: "Aucune activité depuis 14 jours",
	chipsNoNextStep: "Sans prochaine étape",
	chipsClosingThisMonth: "Clôture ce mois",
	chipsStuckInStage: "Bloquées en phase",
	chipsHighValue: "Affaires de grande valeur",
	autoRisk: "Quelles affaires sont à risque ?",
	autoClose: "Que clôture ce mois ?",
	autoStuck: "Quelles affaires sont bloquées en phase ?",
	autoNoActivity: "Affaires sans activité depuis 14 jours",
	autoNextStep: "Affaires sans prochaine étape",
	autoHighValue: "Afficher les affaires de plus grande valeur",
	autoPipeline: "Comment va mon pipeline ?",
	autoForecast: "Qu'est-ce qui bloque ma prévision ?",
	autoRemind: "Me rappeler si aucune activité depuis 7 jours",
	autoAlert: "M'alerter quand des affaires sont à risque",
	autoFollowUp: "Créer un suivi quand une affaire entre en Proposition",
	autoNotify: "Me notifier si la date de clôture est dans 3 jours",
	autoInvoice: "M'alerter quand une facture est en retard",
	autoAutoAssign: "Assigner automatiquement les affaires de grande valeur",
	autoContactReply: "Me notifier si le contact n'a pas répondu depuis 14 jours",
	autoNewContact: "Créer une tâche quand un nouveau contact est créé",
	autoAssignContact: "Assigner les nouveaux contacts à l'équipe SDR",
	autoDueDate: "Me notifier 3 jours avant l'échéance de la facture",
	resultHealthRisk: "Risque",
	resultHealthWatch: "Attention",
	resultHealthOk: "Ok",
	resultEmpty: "Rien trouvé pour cette requête.",
	resultTry: "Essayez :",
	resultTryOneOf: "Essayez une de ces options :",
	resultViewAll: "Voir tout ({{count}})",
	resultMore: "Plus…",
	resultAffect: "Cela affectera {{count}} éléments",
	resultAndMore: "…et {{count}} de plus",
	resultConfirmProceed: "{{label}} — confirmez pour continuer.",
	resultConfirm: "Confirmer",
	resultCancel: "Annuler",
	emptyChip7d: "Sans activité 7j",
	emptyChip14d: "Sans activité 14j",
	emptyChip30d: "Sans activité 30j",
	emptyChipQuery7d: "Affaires sans activité depuis 7 jours",
	emptyChipQuery14d: "Affaires sans activité depuis 14 jours",
	emptyChipQuery30d: "Affaires sans activité depuis 30 jours",
	autoNewRule: "Nouvelle règle d'automatisation",
	autoWhen: "Quand",
	autoIf: "Si",
	autoThen: "Alors",
	autoNoActivityFor: "Aucune activité depuis",
	autoDays: "jours",
	autoDealEntersStage: "Affaire entre en phase",
	autoStageName: "Nom de la phase",
	autoOverdueBy: "En retard de plus de",
	autoDueDateIn: "Date d'échéance dans",
	autoStatusChangesTo: "Statut change en",
	autoStatusPaid: "Payée",
	autoStatusOverdue: "En retard",
	autoStatusCancelled: "Annulée",
	autoStatusDraft: "Brouillon",
	autoCreateTask: "Créer tâche :",
	autoTaskTitle: "Titre de la tâche",
	autoDueIn: "Échéance dans",
	autoPriorityHigh: "Haute",
	autoPriorityMedium: "Moyenne",
	autoPriorityLow: "Basse",
	autoAlertLabel: "Alerte :",
	autoNotifyLabel: "Notifier :",
	autoMessage: "Message",
	autoMoveToStage: "Déplacer vers phase :",
	autoAssign: "Assigner :",
	autoAssignRule: "Règle d'assignation",
	autoMarkAtRisk: "Marquer comme à risque",
	autoQuota: "{{count}} sur {{max}} automatisations utilisées",
	autoUpgradeUnlimited: "Upgrade pour illimité",
	autoDoneEditing: "Terminer l'édition",
	autoEdit: "Modifier",
	autoConfirmActivate: "Confirmer et Activer",
	autoActivating: "Activation…",
	autoLimitReached: "Limite atteinte — Upgrade",
	autoObjDeal: "Affaire",
	autoObjContact: "Contact",
	autoObjInvoice: "Facture",
	nudgeAskButton: "Ask FastCRM"
};
var procurement_default = {
	title: "Achats",
	dashboard: "Tableau de bord Achats",
	suppliers: "Fournisseurs",
	requests: "Demandes",
	orders: "Bons de Commande",
	receipts: "Réceptions",
	invoices: "Factures Fournisseur",
	addSupplier: "Ajouter Fournisseur",
	editSupplier: "Modifier Fournisseur",
	supplierName: "Nom du Fournisseur",
	vatNumber: "Numéro TVA",
	paymentTerms: "Conditions de Paiement",
	category: "Catégorie",
	address: "Adresse",
	iban: "IBAN",
	status: "Statut",
	active: "Actif",
	inactive: "Inactif",
	newRequest: "Nouvelle Demande",
	urgency: "Urgence",
	costCenter: "Centre de Coûts",
	totalEstimated: "Total Estimé",
	approve: "Approuver",
	reject: "Rejeter",
	approved: "Approuvée",
	rejected: "Rejetée",
	pending: "En attente",
	draft: "Brouillon",
	newOrder: "Nouveau Bon de Commande",
	poNumber: "Nº BC",
	expectedDelivery: "Livraison Prévue",
	totalAmount: "Montant Total",
	generatePO: "Générer Bon de Commande",
	sent: "Envoyé",
	confirmed: "Confirmé",
	partial: "Partiel",
	received: "Reçu",
	closed: "Fermé",
	cancelled: "Annulé",
	awaiting_receipt: "En attente de réception",
	newReceipt: "Nouvelle Réception",
	quantityReceived: "Qté Reçue",
	quantityOrdered: "Qté Commandée",
	newInvoice: "Nouvelle Facture",
	invoiceNumber: "Nº Facture",
	invoiceDate: "Date Facture",
	dueDate: "Date d'Échéance",
	paid: "Payée",
	overdue: "En Retard",
	totalPurchasesMonth: "Achats ce Mois",
	pendingRequests: "Demandes en Attente",
	unpaidInvoices: "Factures Impayées",
	activeOrders: "Commandes Actives",
	description: "Description",
	quantity: "Quantité",
	unitPrice: "Prix Unitaire",
	estimatedPrice: "Prix Estimé",
	addItem: "Ajouter Article",
	items: "Articles",
	notes: "Notes",
	noSuppliers: "Aucun fournisseur",
	noSuppliersHint: "Ajoutez des fournisseurs pour gérer le catalogue et créer des demandes d'achat.",
	noRequests: "Aucune demande",
	noRequestsHint: "Créez une demande d'achat pour démarrer le processus d'approvisionnement.",
	noOrders: "Aucun bon de commande",
	noOrdersHint: "Les bons de commande sont créés à partir de demandes approuvées ou de RFQs attribuées.",
	noReceipts: "Aucune réception",
	noReceiptsHint: "Enregistrez les réceptions de marchandises associées aux bons de commande.",
	noInvoices: "Aucune facture",
	noInvoicesHint: "Enregistrez les factures fournisseur associées aux bons de commande reçus.",
	noCatalogEntriesHint: "Ajoutez des produits au catalogue pour comparer les prix et fournisseurs.",
	low: "Faible",
	medium: "Moyenne",
	high: "Haute",
	critical: "Critique",
	supplier: "Fournisseur",
	selectSupplier: "Sélectionner fournisseur",
	selectPO: "Sélectionner bon de commande",
	general: "Général",
	services: "Services",
	materials: "Matériaux",
	technology: "Technologie",
	other: "Autre",
	supplierProducts: "Catalogue Fournisseurs",
	addCatalogEntry: "Ajouter au Catalogue",
	editCatalogEntry: "Modifier Catalogue",
	noCatalogEntries: "Aucune entrée catalogue",
	catalogPrice: "Prix Catalogue",
	leadTime: "Délai",
	preferred: "Préféré",
	qualityScore: "Qualité",
	reliabilityScore: "Fiabilité",
	recommended: "Recommandé",
	chooseThis: "Choisir",
	setAsDefault: "Définir par défaut",
	suggestSupplier: "Suggérer Fournisseur",
	suggesting: "Suggestion...",
	noSuggestionsAvailable: "Aucune suggestion — ajoutez des fournisseurs au catalogue",
	product: "Produit",
	selectProduct: "Sélectionner produit",
	searchProduct: "Rechercher produit...",
	save: "Enregistrer",
	score: "Score",
	converted: "Convertie",
	importPrices: "Importer Prix",
	priceImport: "Importation de Prix",
	uploadPriceTable: "Télécharger Table de Prix",
	columnMapping: "Mapping Colonnes",
	preview: "Aperçu",
	confirm: "Confirmer",
	pricingMode: "Type de Prix",
	netPriceOnly: "Prix Net (coût)",
	rrpOnly: "PVC / Prix Recommandé",
	netAndRrp: "Net + PVC",
	discountGlobal: "Remise Globale %",
	discountByCategory: "Remise par Catégorie",
	marginRule: "Règle de Marge",
	matched: "Associé",
	unmatched: "Non associé",
	needsReview: "Révision",
	commitImport: "Confirmer Importation",
	importCompleted: "Importation Terminée",
	created: "Créés",
	updated: "Mis à jour",
	errors: "Erreurs",
	newImport: "Nouvelle Importation",
	projects: "Projets",
	procurementProjects: "Projets d'Achats",
	rfq: "Demande de Devis",
	rfqs: "Demandes de Devis",
	createRFQ: "Créer RFQ",
	sendRFQ: "Envoyer RFQ",
	quotes: "Devis",
	award: "Attribuer",
	comparison: "Comparaison",
	qtyToBuy: "À Acheter",
	qtyInStock: "En Stock",
	qtySold: "Qté Vendue",
	selectWinner: "Sélectionner Gagnant",
	procurementNeeds: "Besoins d'Achats",
	projectItems: "Articles du Projet",
	createProject: "Créer Projet",
	proposalWon: "Proposition Acceptée",
	noProjects: "Aucun projet d'achats",
	noRFQs: "Aucune demande de devis",
	registerQuote: "Enregistrer Devis",
	awardAndGeneratePO: "Attribuer et Générer BC",
	waitingProcurement: "En attente Achats",
	delivered: "Livré",
	generatePDF: "Générer PDF",
	exportPDF: "Exporter PDF",
	buyerInfo: "Info Acheteur",
	deliveryLocation: "Lieu de Livraison",
	quoteValidity: "Validité du Devis",
	incoterm: "Incoterm",
	currency: "Devise",
	rfqNumber: "Nº RFQ",
	buyerName: "Nom de l'Acheteur",
	buyerEmail: "Email de l'Acheteur",
	unit: "Unité",
	lineNumber: "Ligne",
	discountPercent: "Remise %",
	vatPercent: "TVA %",
	portalToken: "Token Portail",
	respondedAt: "Répondu le",
	submittedViaPortal: "Via Portail",
	supplierPortal: "Portail Fournisseur",
	submitQuote: "Envoyer Devis",
	quoteSubmitted: "Devis Envoyé",
	invalidToken: "Token invalide ou expiré",
	packSize: "Taille du Pack",
	loading: "Chargement...",
	date: "Date",
	topSuppliers: "Top Fournisseurs",
	ordersByStatus: "Commandes par Statut",
	noData: "Aucune donnée",
	importPriceTable: "Importer Table de Prix",
	importPriceTableDesc: "Importez des fichiers Excel ou CSV avec les prix fournisseurs et mettez à jour le catalogue automatiquement.",
	noProjectsHint: "Acceptez une proposition avec des produits pour en créer un.",
	name: "Nom",
	origin: "Origine",
	view: "Voir",
	projectNotFound: "Projet non trouvé.",
	stockAtCreation: "Stock (création)",
	purchaseNeeds: "Besoins d'Achats",
	needed: "Nécessaire",
	available: "Disponible",
	rfqsTitle: "Demandes de Devis (RFQs)",
	titleLabel: "Titre",
	deadline: "Date Limite",
	selectDate: "Sélectionner date...",
	itemsCount: "Articles ({{count}} besoins ouverts)",
	suppliersToInvite: "Fournisseurs à inviter",
	cancel: "Annuler",
	createRFQTitle: "Créer Demande de Devis (RFQ)",
	titleOptional: "Titre (optionnel)",
	sourceProposal: "Proposition d'origine",
	responseDeadline: "Date Limite de Réponse",
	searchByTitleNumberProject: "Rechercher par titre, nº RFQ ou projet...",
	allStatuses: "Tous les statuts",
	statusDraft: "Brouillon",
	statusSent: "Envoyé",
	statusReceivingQuotes: "Réception de devis",
	statusEvaluated: "Évalué",
	statusAwarded: "Attribué",
	statusClosed: "Fermé",
	noRFQsFound: "Aucun RFQ trouvé avec les filtres appliqués.",
	noRFQsHint: "Aucun RFQ. Créez-en un à partir d'un Projet d'Achats.",
	project: "Projet",
	createdDate: "Date de Création",
	sortCreatedDesc: "Création ↓",
	sortCreatedAsc: "Création ↑",
	sortDueDesc: "Date Limite ↓",
	sortDueAsc: "Date Limite ↑",
	rfqsDashboard: "Dashboard RFQs",
	rfqsDashboardSubtitle: "Résumé des demandes de devis et échéances",
	viewAll: "Voir Tout",
	activeRFQs: "RFQs Actives",
	totalRFQs: "Total RFQs",
	expired: "Expirées",
	expiringSoon: "Expiration (7 jours)",
	statusDistribution: "Distribution par Statut",
	deadlineTimeline: "Timeline des Échéances",
	noDeadlineRFQs: "Aucun RFQ avec échéance définie",
	daysLate: "{{count}}j en retard",
	today: "Aujourd'hui",
	daysRemaining: "{{count}}j restants",
	urgentRFQs: "RFQs Urgentes",
	urgencyExpired: "Expiré",
	urgency3days: "≤3 jours",
	urgency7days: "≤7 jours",
	urgencySafe: ">7 jours",
	rfqNotFound: "RFQ non trouvé.",
	invitedSuppliers: "Fournisseurs Invités",
	addSupplierToRFQ: "Ajouter Fournisseur au RFQ",
	noSuppliersAdded: "Aucun fournisseur ajouté.",
	email: "Email",
	sentAt: "Envoyé le",
	rfqItems: "Articles du RFQ",
	noItemsInRFQ: "Aucun article dans ce RFQ.",
	sku: "SKU",
	specNotes: "Notes",
	quotesTab: "Devis",
	analysisTab: "Analyse & Suggestion",
	historyTab: "Historique",
	registerQuoteTable: "Enregistrer Devis (Tableau)",
	importQuoteOCR: "Importer Devis (PDF/OCR)",
	individualQuote: "Devis Individuel",
	awardAndGeneratePOCount: "Attribuer et Générer BC ({{count}})",
	readOnly: "Lecture seule",
	deadlineLabel: "Échéance",
	companyLabel: "Entreprise",
	buyerLabel: "Acheteur",
	setDeadline: "Définir...",
	days: "jours",
	generatedPOs: "Bons de Commande Générés",
	value: "Valeur",
	registerQuoteTitle: "Enregistrer Devis",
	item: "Article",
	selectItem: "Sélectionner article",
	unitPriceEur: "Prix Unitaire (€)",
	leadTimeDays: "Délai (jours)",
	add: "Ajouter",
	requestForQuotation: "Demande de Devis",
	quoteSubmittedSuccess: "Devis envoyé avec succès !",
	quoteSubmittedMessage: "Votre proposition a été enregistrée avec succès. Vous serez contacté après l'analyse des devis.",
	errorLabel: "Error",
	fillAtLeastOnePrice: "Remplissez au moins un prix unitaire.",
	itemsProposal: "Articles — Remplissez votre Proposition",
	unitPriceRequired: "Prix Unitaire *",
	personalLink: "Ce lien est personnel et ne doit pas être partagé.",
	noSupplierWarningTitle: "Articles sans fournisseur recommandé",
	noSupplierWarningDesc: "{{missing}} des {{total}} articles sélectionnés n'ont pas de fournisseur recommandé. Le RFQ sera créé sans fournisseurs pré-sélectionnés. Continuer ?",
	"continue": "Continuer",
	csvProduct: "Produit",
	csvSKU: "SKU",
	csvStockAvailable: "Stock Disponible",
	csvDemand: "Demande",
	csvShortage: "Rupture",
	csvUrgentDate: "Date Urgente",
	csvSupplier: "Fournisseur",
	csvStatus: "Statut",
	supplierCreated: "Fournisseur créé",
	supplierUpdated: "Fournisseur mis à jour",
	supplierRemoved: "Fournisseur supprimé",
	errorCreatingSupplier: "Erreur lors de la création du fournisseur",
	errorUpdatingSupplier: "Erreur lors de la mise à jour du fournisseur",
	errorRemovingSupplier: "Erreur lors de la suppression du fournisseur",
	requestCreated: "Demande créée",
	errorCreatingRequest: "Erreur lors de la création de la demande",
	requestApproved: "Demande approuvée",
	requestRejected: "Demande rejetée",
	errorApprovingRequest: "Erreur lors de l'approbation",
	errorRejectingRequest: "Erreur lors du rejet",
	orderCreated: "Bon de commande créé",
	errorCreatingOrder: "Erreur lors de la création du bon de commande",
	statusUpdated: "Statut mis à jour",
	errorUpdatingStatus: "Erreur lors de la mise à jour du statut",
	receiptRegistered: "Réception enregistrée",
	errorRegisteringReceipt: "Erreur lors de l'enregistrement de la réception",
	invoiceRegistered: "Facture enregistrée",
	errorRegisteringInvoice: "Erreur lors de l'enregistrement de la facture",
	invoiceStatusUpdated: "Statut de la facture mis à jour",
	errorUpdatingInvoiceStatus: "Erreur lors de la mise à jour du statut de la facture",
	catalogEntryCreated: "Entrée catalogue créée",
	errorCreatingCatalogEntry: "Erreur lors de la création de l'entrée catalogue",
	catalogEntryUpdated: "Entrée catalogue mise à jour",
	errorUpdatingCatalogEntry: "Erreur lors de la mise à jour de l'entrée catalogue",
	catalogEntryRemoved: "Entrée catalogue supprimée",
	errorRemovingCatalogEntry: "Erreur lors de la suppression de l'entrée catalogue",
	ordersCreatedCount: "{{count}} bon(s) de commande créé(s)",
	errorConvertingRequest: "Erreur lors de la conversion de la demande",
	posCreatedSuccess: "{{count}} Bon(s) de Commande créé(s) !",
	viewPurchaseOrders: "Voir Bons de Commande",
	pdfGeneratedSuccess: "PDF généré avec succès !",
	errorGeneratingPDF: "Erreur lors de la génération du PDF",
	convertToInvoice: "Convertir en Facture",
	invoiceCreatedFromPO: "Facture créée depuis le bon de commande",
	errorConvertingToInvoice: "Erreur lors de la conversion en facture",
	importSuppliers: "Importer Fournisseurs",
	importSuppliersDesc: "Importez des fournisseurs à partir d'un fichier CSV ou Excel.",
	importCatalogPrices: "Importer Prix",
	importCatalogPricesDesc: "Mettez à jour les prix en lot à partir d'un fichier CSV ou Excel.",
	uploadFile: "Télécharger Fichier",
	selectFile: "Sélectionner fichier",
	dragDropHint: "Glissez un fichier ou cliquez pour sélectionner",
	supportedFormats: "Formats supportés : CSV, XLSX, XLS",
	parsing: "Traitement...",
	validating: "Validation...",
	importing: "Importation...",
	importComplete: "Importation terminée",
	importError: "Erreur d'importation",
	rowsFound: "{{count}} lignes trouvées",
	validRows: "{{count}} valides",
	invalidRows: "{{count}} invalides",
	nameRequired: "Nom obligatoire",
	invalidEmail: "Email invalide",
	suppliersImported: "{{count}} fournisseur(s) importé(s)",
	catalogPricesImported: "{{count}} prix mis à jour",
	exportCSV: "Exporter CSV",
	dashboardEmptyTitle: "Bienvenue dans le module Achats",
	dashboardEmptyDesc: "Commencez par ajouter des fournisseurs, puis créez des demandes d'achat pour démarrer le flux.",
	getStartedStep1: "1. Ajoutez des fournisseurs au système",
	getStartedStep2: "2. Créez des demandes d'achat",
	getStartedStep3: "3. Approuvez et convertissez en bons de commande",
	nif: "SIRET",
	proposalLabel: "Proposition",
	moq: "MOQ",
	phone: "Téléphone"
};
var performance_default = {
	title: "Sales Performance Engine",
	description: "Performance commerciale alignée sur le chiffre d'affaires",
	recalculate: "Recalculer",
	closedRevenue: "Chiffre d'Affaires",
	pipelineGenerated: "Pipeline Généré",
	meetingsHeld: "Réunions Tenues",
	activePerformers: "Performers Actifs",
	weeklyLeaderboard: "Classement Hebdomadaire",
	viewAll: "Voir tout",
	noPerformanceData: "Aucune donnée de performance.",
	noPerformanceDataHint: "Cliquez sur \"Recalculer\" pour générer les scores.",
	revenue: "chiffre d'affaires",
	meetings: "réunions",
	points: "points",
	activeChallenges: "Défis Actifs",
	createChallenge: "Créer un Défi",
	noChallenges: "Aucun défi actif",
	daysRemaining: "{{count}}j restants",
	activeGoals: "Objectifs Actifs",
	manage: "Gérer",
	noGoals: "Aucun objectif défini",
	recognitions: "Reconnaissances",
	noRecognitions: "Aucune reconnaissance pour le moment"
};
var marketplace_default = {
	title: "Marketplace",
	sell: "Vendre",
	searchPlaceholder: "Rechercher produits, marques, catégories...",
	searchInMarketplace: "Rechercher dans le marketplace...",
	search: "Rechercher",
	filters: "Filtres",
	allCategories: "Toutes",
	clear: "Effacer",
	clearFilters: "Effacer les filtres",
	results: "résultat",
	resultsPlural: "résultats",
	noResults: "Aucun résultat trouvé",
	adjustFilters: "Essayez d'ajuster les filtres",
	emptyMarketplace: "Le marketplace est vide",
	beFirstToPublish: "Soyez le premier à publier une annonce !",
	createListing: "Créer une Annonce",
	seeMore: "voir plus",
	featured: "En vedette",
	mostRecent: "Plus Récents",
	promoBanner: "Achetez et vendez en toute sécurité entre utilisateurs !",
	"new": "Nouveau",
	trustSafePurchase: "Achat Sécurisé",
	trustSafePurchaseDesc: "Transactions protégées",
	trustNationalShipping: "Expédition Nationale",
	trustNationalShippingDesc: "Dans tout le pays",
	trustVerifiedSellers: "Vendeurs Vérifiés",
	trustVerifiedSellersDesc: "Profils certifiés",
	trustDirectChat: "Chat Direct",
	trustDirectChatDesc: "Parlez au vendeur",
	condition: "Condition",
	conditionAny: "Toute",
	conditionNew: "Neuf",
	conditionLikeNew: "Comme neuf",
	conditionUsed: "Utilisé",
	conditionForParts: "Pour pièces",
	minPrice: "Prix min.",
	maxPrice: "Prix max.",
	location: "Localisation",
	locationPlaceholder: "Ville...",
	listingNotFound: "Annonce non trouvée",
	loading: "Chargement...",
	noPhoto: "Pas de photo",
	photos: "Photos",
	video: "Vidéo",
	dragToRotate: "Glissez pour tourner",
	views: "vues",
	description: "Description",
	seller: "Vendeur",
	memberSince: "Membre depuis",
	viewProfile: "Voir le profil",
	contact: "Contacter",
	buyNow: "Acheter maintenant",
	makeOffer: "Faire une Offre",
	sendOffer: "Envoyer l'Offre",
	sendMessage: "Envoyer Message",
	messagePlaceholder: "Envoyer un message au vendeur...",
	reportListing: "Signaler l'annonce",
	reportTitle: "Signaler l'Annonce",
	reportReasonPlaceholder: "Raison du signalement",
	reportDetailsPlaceholder: "Détails supplémentaires (optionnel)",
	sendReport: "Envoyer le Signalement",
	reportSpam: "Spam",
	reportFake: "Fausse annonce",
	reportInappropriate: "Contenu inapproprié",
	reportScam: "Arnaque/Fraude",
	reportOther: "Autre",
	relatedProducts: "Produits similaires",
	protectedPayment: "Paiement Protégé",
	protectedPaymentDesc: "Achat sécurisé",
	nationalShipping: "Expédition Nationale",
	nationalShippingDesc: "Portugal continental",
	returns14Days: "Retours 14 jours",
	returns14DaysDesc: "Garantie de satisfaction",
	secureCheckout: "Paiement Sécurisé",
	secureCheckoutDesc: "Données chiffrées",
	manageMy: "Gérer Mes Annonces",
	sponsored: "Sponsorisé",
	highlight: "En vedette",
	information: "Informations",
	howItWorks: "Comment ça marche",
	feesAndCommissions: "Tarifs et commissions",
	premiumProgram: "Programme Premium",
	legal: "Légal",
	termsAndConditions: "Conditions Générales",
	privacyPolicy: "Politique de Confidentialité",
	footerDescription: "Achetez et vendez en toute sécurité. Commission transparente de 5% (3% pour les vendeurs Premium).",
	allRightsReserved: "Tous droits réservés.",
	myListings: "Mes Annonces",
	boost: "Booster",
	newListing: "Nouvelle Annonce",
	active: "Actives",
	activeCount: "Actives",
	paused: "En pause",
	sold: "Vendues",
	all: "Toutes",
	noListingsStatus: "Aucune annonce avec ce statut.",
	startSelling: "Commencez à vendre aujourd'hui !",
	startSellingDesc: "Publiez votre première annonce et touchez des milliers d'acheteurs intéressés.",
	instantPublishing: "Publication instantanée",
	thousandsBuyers: "Des milliers d'acheteurs",
	safeTransactions: "Transactions sécurisées",
	createFirstListing: "Créer la Première Annonce",
	shareMarketplace: "Partager le Marketplace",
	statusActive: "Actif",
	statusPaused: "En pause",
	statusSold: "Vendu",
	statusFlagged: "En révision",
	statusRemoved: "Supprimé",
	edit: "Modifier",
	pause: "Mettre en pause",
	reactivate: "Réactiver",
	remove: "Supprimer",
	favorites: "Favoris",
	noFavorites: "Vous n'avez pas encore de favoris.",
	activity: "Activité",
	markAllRead: "Tout marquer comme lu",
	noNotifications: "Pas de notifications pour l'instant.",
	conversations: "Conversations",
	chat: "Chat",
	product: "Produit",
	makeProposal: "Faire une proposition",
	advertisedPrice: "Prix annoncé",
	yourProposal: "Votre proposition",
	sendProposal: "Envoyer la proposition",
	createListingTitle: "Créer une Annonce",
	aiAssistant: "Assistant IA",
	listingCompleteness: "Complétude de l'annonce",
	media: "Média",
	analysingPhoto: "Analyse de votre photo avec l'IA...",
	fillAllAI: "Remplir tout avec l'IA",
	generatePhotosAI: "Générer des photos avec l'IA",
	searchWeb: "Chercher sur internet",
	generatingImages: "Génération d'images avec l'IA (~30s)...",
	searchingImages: "Recherche d'images sur internet...",
	generate360AI: "Générer 360° avec l'IA",
	generating360: "Génération de 8 vues 360° avec l'IA (~60s)...",
	generate360Desc: "Générez automatiquement des vues 360° depuis une photo ou téléchargez manuellement.",
	addVideoDesc: "Ajoutez une courte vidéo du produit (max 50 Mo).",
	addVideo: "Ajouter vidéo",
	manual: "Manuel",
	titleField: "Titre",
	generateAI: "Générer avec l'IA",
	titlePlaceholder: "Ex : iPhone 14 Pro Max 256 Go",
	descriptionField: "Description",
	descriptionPlaceholder: "Décrivez le produit en détail...",
	priceField: "Prix (€)",
	suggest: "Suggérer",
	belowMarket: "En dessous du marché",
	competitive: "Compétitif",
	aboveMarket: "Au-dessus du marché",
	market: "Marché",
	suggested: "Suggéré",
	category: "Catégorie",
	auto: "Auto",
	select: "Sélectionner",
	locationField: "Localisation",
	locationFieldPlaceholder: "Ex : Lisbonne",
	boostListing: "Booster l'Annonce",
	cpcSystem: "Système d'enchères CPC – payez par clic",
	bidPerClick: "Enchère par clic (€)",
	dailyBudget: "Budget quotidien (€)",
	estimatedClicks: "Avec {{bid}}€/clic et {{budget}}€/jour, ~{{clicks}} clics/jour estimés",
	publishing: "Publication...",
	publishListing: "Publier l'Annonce",
	back: "Retour",
	errorUploadPhotos: "Erreur lors du téléchargement des photos",
	errorUploadPhotos360: "Erreur lors du téléchargement des photos 360°",
	errorUploadVideo: "Erreur lors du téléchargement de la vidéo",
	videoTooLarge: "Vidéo trop grande (max 50 Mo)",
	fillRequired: "Remplissez le titre, la description et le prix.",
	listingFilledAI: "Annonce remplie avec l'IA !",
	titleGenerated: "Titre généré !",
	descriptionGenerated: "Description générée !",
	priceGenerated: "Prix suggéré !",
	categoryGenerated: "Catégorie suggérée !",
	needTitleFirst: "Entrez un titre d'abord pour générer des images.",
	needTitleSearch: "Entrez un titre d'abord pour rechercher.",
	imagesGenerated: "{{count}} image(s) générée(s) avec l'IA !",
	imagesFound: "{{count}} image(s) trouvée(s) sur internet !",
	noImagesFound: "Aucune image trouvée sur internet pour ce produit.",
	views360Generated: "{{count}} vues 360° générées avec l'IA !",
	needPhotoFirst: "Téléchargez au moins une photo d'abord.",
	basedOnAI: "Basé sur l'analyse IA du produit",
	boostSales: "Booster les Ventes",
	boostDesc: "Mettez en avant vos annonces et abonnez-vous au plan Premium",
	premiumSeller: "Vendeur Premium",
	premiumPrice: "9,99€/mois · Annulez quand vous voulez",
	premiumBadge: "Badge Premium sur le profil",
	premiumCommission: "Commission réduite : 3% (vs 5%)",
	premiumExtraListings: "+5 annonces supplémentaires",
	premiumSupport: "Support prioritaire",
	premiumPriority: "Priorité dans les résultats",
	subscribePremium: "S'abonner Premium",
	activeSince: "Actif depuis {{date}}",
	highlightListings: "Mettre en Avant des Annonces",
	highlightDesc: "Donnez une visibilité supplémentaire avec une mise en avant payante. Apparaît en haut avec le badge \"Sponsorisé\".",
	noActiveListings: "Vous n'avez aucune annonce active à mettre en avant.",
	highlighted: "En vedette",
	highlightAction: "Mettre en avant",
	highlightTitle: "Mettre en avant \"{{title}}\"",
	"7days": "7 jours",
	"14days": "14 jours",
	"30days": "30 jours",
	"7daysDesc": "Idéal pour tester",
	"14daysDesc": "Plus de visibilité",
	"30daysDesc": "Exposition maximale",
	boostHistory: "Historique des Mises en Avant",
	boostActive: "Actif",
	boostExpired: "Expiré",
	impressions: "impressions",
	clicks: "clics",
	restrictedAccess: "Accès restreint",
	needApprovedSeller: "Vous devez être un vendeur approuvé pour accéder à cette page.",
	becomeSeller: "Devenir Vendeur",
	needAccount: "Vous avez besoin d'un compte",
	needAccountDesc: "Pour vous inscrire en tant que vendeur, créez un compte ou connectez-vous.",
	login: "Se connecter",
	createAccount: "Créer un Compte",
	applicationStatus: "Statut de la Candidature",
	statusPending: "En Analyse",
	statusPendingDesc: "Votre candidature est en cours d'analyse par l'équipe.",
	statusApproved: "Approuvé",
	statusApprovedDesc: "Félicitations ! Vous pouvez maintenant publier des annonces sur le marketplace.",
	statusRejected: "Rejeté",
	statusSuspended: "Suspendu",
	statusSuspendedDesc: "Votre compte vendeur est suspendu.",
	goToMarketplace: "Aller au Marketplace",
	personalInfo: "Informations Personnelles",
	personalInfoDesc: "Comment vous souhaitez apparaître sur le marketplace",
	sellerName: "Nom de vendeur",
	sellerNamePlaceholder: "Le nom que les acheteurs verront",
	aboutYou: "À propos de vous",
	aboutYouPlaceholder: "Parlez un peu de vous et de ce que vous vendez...",
	phone: "Téléphone",
	bankDetails: "Coordonnées Bancaires",
	bankDetailsDesc: "Pour recevoir les paiements de vos ventes (95%)",
	bank: "Banque",
	bankPlaceholder: "Ex : Millennium BCP",
	accountHolder: "Titulaire du Compte",
	accountHolderPlaceholder: "Nom complet",
	fiscalData: "Données Fiscales",
	fiscalDataDesc: "Optionnel — nécessaire pour la facturation",
	taxNumber: "NIF",
	taxNumberPlaceholder: "Numéro d'identification fiscale",
	cancel: "Annuler",
	submitting: "Envoi...",
	submitApplication: "Soumettre la Candidature",
	fastPublishing: "Publication rapide",
	onlyCommission: "Seulement 5% de commission",
	safePayment: "Paiement sécurisé",
	boostAvailable: "Boost disponible",
	sellerArea: "Espace Vendeur",
	startSellingMarketplace: "Commencez à vendre sur le Marketplace",
	startSellingMarketplaceDesc: "Inscrivez-vous comme vendeur pour publier des annonces, recevoir des offres et gérer vos ventes.",
	registerAsSeller: "S'inscrire comme Vendeur",
	verified: "Vérifié",
	viewPublicProfile: "Voir le Profil Public",
	activeListings: "Annonces Actives",
	totalSales: "Total Ventes",
	netRevenue: "Revenus Nets",
	rating: "Note",
	reviews: "avis",
	quickActions: "Actions Rapides",
	messages: "Messages",
	analytics: "Analytics",
	publicProfileLink: "Lien du Profil Public",
	publicProfileLinkDesc: "Partagez ce lien sur les réseaux sociaux pour attirer des acheteurs vers votre profil.",
	copy: "Copier",
	linkCopied: "Lien copié !",
	offerTitle: "Faire une Offre",
	currentPrice: "Prix actuel",
	yourOffer: "Votre offre",
	belowAskedPrice: "{{percent}}% en dessous du prix demandé",
	offerMessage: "Message (optionnel)",
	offerMessagePlaceholder: "Ajoutez un message au vendeur...",
	sendOfferAmount: "Envoyer l'Offre — {{amount}} {{currency}}",
	recentSearches: "Recherches récentes",
	clearAll: "Tout effacer",
	trending: "Tendances",
	selectImage: "Veuillez sélectionner une image",
	imageTooLarge: "Image trop grande (max 5 Mo)",
	visualSearchDone: "Recherche visuelle terminée !",
	visualSearchError: "Impossible d'analyser l'image",
	visualSearchFailed: "Erreur de recherche visuelle",
	searchWithImage: "Rechercher avec image",
	downloadQR: "Télécharger QR",
	marketplaceURL: "URL du Marketplace",
	quickShare: "Partage rapide",
	openMarketplace: "Ouvrir le Marketplace",
	seeOurMarketplace: "Découvrez notre Marketplace !",
	copyError: "Impossible de copier le lien",
	kpiViews: "Vues",
	kpiFavorites: "Favoris",
	kpiMessages: "Messages",
	sortRecent: "Plus récents",
	sortPriceAsc: "Moins chers",
	sortPriceDesc: "Plus chers",
	sortPopular: "Plus populaires",
	sortRecommended: "Recommandés",
	deliveryMode: "Livraison",
	deliveryAny: "Tout",
	deliveryShipping: "Expédition",
	deliveryInPerson: "En main propre",
	deliveryBoth: "Les deux",
	savedSearches: "Recherches sauvegardées",
	saveCurrentSearch: "Sauvegarder la recherche",
	noSavedSearches: "Aucune recherche sauvegardée.",
	savedSearchDefault: "Recherche sans nom",
	autocompleteSuggestions: "Suggestions",
	reviewsTitle: "Avis",
	writeReview: "Écrire un avis",
	yourRating: "Votre note",
	reviewCommentPlaceholder: "Écrivez un commentaire sur votre expérience...",
	submitReview: "Soumettre l'avis",
	noReviewsYet: "Aucun avis pour le moment.",
	ratingExcellent: "Excellent",
	ratingVeryGood: "Très bien",
	ratingGood: "Bien",
	ratingFair: "Correct",
	badgeVerified: "Vérifié",
	badgeVerifiedDesc: "Identité vérifiée par l'équipe",
	badgeSuperSeller: "Super Vendeur",
	badgeSuperSellerDesc: "20+ ventes, note ≥ 4.5 et 10+ avis",
	badgeTopRated: "Mieux Noté",
	badgeTopRatedDesc: "Note moyenne ≥ 4.0 avec 5+ avis",
	badgeTrusted: "De Confiance",
	badgeTrustedDesc: "Plus de 5 ventes réalisées",
	badgeRookie: "Débutant",
	badgeRookieDesc: "Nouveau sur le marketplace",
	shippingMethod: "Mode de livraison",
	shippingTabShip: "Envoi postal",
	shippingTabMeetup: "Remise en main propre",
	loadingShipping: "Calcul des options d'envoi...",
	meetupDesc: "Convenez d'un lieu et d'une heure avec le vendeur pour la remise en main propre.",
	meetupLocationPlaceholder: "Point de rencontre (ex : Paris, Centre commercial)",
	freeDelivery: "Gratuit — pas de frais d'envoi",
	ordersTitle: "Commandes",
	ordersPurchases: "Achats",
	ordersSales: "Ventes",
	ordersNoPurchases: "Vous n'avez pas encore effectué d'achats.",
	ordersNoSales: "Vous n'avez pas encore de ventes.",
	orderUnknownProduct: "Produit inconnu",
	orderStatusPending: "En attente",
	orderStatusPaid: "Payé",
	orderStatusShipped: "Expédié",
	orderStatusDelivered: "Livré",
	orderStatusCancelled: "Annulé",
	orderTrackingCode: "Code de suivi",
	orderCarrier: "Transporteur",
	orderTrackingUrl: "URL de suivi",
	orderMarkShipped: "Marquer comme expédié",
	orderAddTracking: "Ajouter le suivi",
	orderConfirmDelivery: "Confirmer la livraison",
	orderViewListing: "Voir l'annonce",
	orderMeetup: "Remise en main propre",
	chooseShipping: "Choisissez un mode de livraison avant d'acheter.",
	modTitle: "Modération de Contenu",
	modDesc: "Gérez les signalements et modérez les annonces",
	modPending: "en attente",
	modReports: "Signalements",
	modQueue: "File de Modération",
	modNoReports: "Aucun signalement en attente.",
	modNoQueue: "Aucune annonce à modérer.",
	modSearchListings: "Rechercher des annonces...",
	modRemove: "Supprimer",
	modDismiss: "Ignorer",
	modApprove: "Approuver",
	modReject: "Rejeter",
	loyaltyTitle: "Programme de Fidélité",
	loyaltyDesc: "Gagnez des points avec vos achats et montez en niveau",
	loyaltyCurrentTier: "Niveau actuel",
	loyaltyPoints: "points disponibles",
	loyaltyNextTier: "Prochain niveau",
	loyaltyPointsToGo: "points restants",
	loyaltyHowToEarn: "Comment gagner des points",
	loyaltyEarnPurchase: "Achetez sur le marketplace",
	loyaltyEarnReview: "Rédigez un avis",
	loyaltyEarnReferral: "Parrainez un ami",
	loyaltyEarnMilestone: "Atteignez des jalons de ventes",
	loyaltyHistory: "Historique des Points",
	loyaltyNoTransactions: "Aucune transaction de points.",
	loyaltyTierBronze: "Bronze",
	loyaltyTierSilver: "Argent",
	loyaltyTierGold: "Or",
	loyaltyTierPlatinum: "Platine"
};
var security_default = {
	moduleTitle: "Security Ops",
	dashboard: "Tableau de Bord",
	partnerRequests: "Demandes Partenaires",
	securityLeads: "Leads Sécurité",
	proposals: "Propositions",
	contracts: "Contrats",
	sites: "Sites d'Installation",
	systems: "Systèmes",
	equipment: "Équipements",
	documents: "Documents",
	maintenance: "Maintenance",
	occurrences: "Incidents",
	renewals: "Renouvellements",
	management: "Direction",
	catalog: "Catalogue Technique",
	partners: "Partenaires",
	newPartnerRequest: "Nouvelle Demande",
	extractData: "Extraire Données",
	extracting: "Extraction...",
	validate: "Valider",
	convert: "Convertir",
	convertToLead: "Convertir en Lead",
	convertToOpportunity: "Convertir en Opportunité",
	createDraft: "Créer Brouillon",
	rawMessage: "Message Original",
	extractedFields: "Champs Extraits",
	missingFields: "Champs Manquants",
	warnings: "Avertissements",
	quickActions: "Actions Rapides",
	attachments: "Pièces Jointes",
	partner: "Partenaire",
	selectPartner: "Sélectionner partenaire",
	sourceChannel: "Canal Source",
	pasteMessage: "Collez ici le message du partenaire (WhatsApp, Telegram, Email...)",
	confidence: "Confiance",
	confidenceHigh: "Élevée",
	confidenceMedium: "Moyenne",
	confidenceLow: "Faible",
	extractionStatus: "État d'Extraction",
	statusPending: "En Attente",
	statusProcessing: "En Cours",
	statusExtracted: "Extrait",
	statusNeedsReview: "À Revoir",
	statusValidated: "Validé",
	statusRejected: "Rejeté",
	requestType: "Type de Demande",
	typeCertification: "Certification",
	typeInstallation: "Installation",
	typeMaintenance: "Maintenance",
	typeExpansion: "Extension",
	typeRegularization: "Régularisation",
	systemType: "Type de Système",
	typeCctv: "CCTV / Vidéosurveillance",
	typeIntrusion: "Détection d'Intrusion",
	typeSadi: "Détection Incendie (SADI)",
	typeAccessControl: "Contrôle d'Accès",
	typeMixed: "Mixte",
	clientName: "Nom du Client",
	clientType: "Type de Client",
	clientTypeParticular: "Particulier",
	clientTypeCompany: "Entreprise",
	clientTypeCondominium: "Copropriété",
	installationAddress: "Adresse d'Installation",
	responsiblePerson: "Responsable sur Site",
	phone: "Téléphone",
	email: "Email",
	installationDate: "Date d'Installation",
	observations: "Observations",
	zones: "Zones",
	devices: "Appareils",
	cameras: "Caméras",
	noPartnerRequests: "Aucune demande enregistrée",
	noPartnerRequestsDesc: "Créez la première demande pour commencer à traiter les travaux de sécurité électronique.",
	save: "Enregistrer",
	cancel: "Annuler",
	"delete": "Supprimer",
	edit: "Modifier",
	view: "Voir",
	close: "Fermer",
	confirm: "Confirmer",
	back: "Retour",
	filter: "Filtrer",
	search: "Rechercher",
	addNew: "Ajouter",
	status: "État",
	type: "Type",
	date: "Date",
	actions: "Actions",
	details: "Détails",
	notes: "Notes",
	all: "Tous",
	brand: "Marque",
	model: "Modèle",
	reference: "Référence",
	serialNumber: "Numéro de Série",
	quantity: "Quantité",
	category: "Catégorie",
	active: "Actif",
	inactive: "Inactif",
	siteName: "Nom du Site",
	postalCode: "Code Postal",
	locality: "Localité",
	county: "Commune",
	district: "District",
	country: "Pays",
	criticalTasks: "Tâches Critiques",
	pendingValidation: "En Attente de Validation",
	contractsToRenew: "Contrats à Renouveler",
	kpiOpenOccurrences: "Incidents Ouverts",
	kpiCompletedInstallations: "Installations Terminées",
	kpiPendingValidation: "En Attente de Validation",
	kpiDocBacklog: "Arriéré Documentaire",
	kpiMaintenanceOverdue: "Maintenances en Retard",
	total: "Total",
	generateDocument: "Générer Document",
	documentPreview: "Aperçu",
	markForValidation: "Marquer À Valider",
	emitDocument: "Émettre Document",
	confirmEmission: "Confirmer l'Émission",
	emissionWarning: "Après émission, le document sera officiellement disponible. Pour des modifications, une nouvelle version devra être créée.",
	createNewVersion: "Créer Nouvelle Version",
	versionHistory: "Historique des Versions",
	version: "Version",
	emittedAt: "Émis le",
	sourceData: "Données Source",
	ownerName: "Propriétaire",
	installerCompany: "Entreprise Installatrice",
	maintenanceCompany: "Entreprise de Maintenance",
	selectSystem: "Sélectionner système",
	selectDocType: "Type de document",
	specialNotes: "Notes Spéciales",
	competentPerson: "Personne Compétente",
	technicalInstaller: "Technicien Installateur",
	technicalResponsible: "Technicien Responsable",
	signatureOwner: "Propriétaire",
	signatureInstaller: "Installateur",
	equipmentInstalled: "Équipements Installés"
};
var booking_default = {
	chooseDay: "Choisissez un jour",
	noSlotsTitle: "Aucun créneau disponible",
	noSlotsHint: "Essayez un autre jour",
	"continue": "Continuer",
	changeTime: "Modifier l'horaire",
	yourDetails: "Vos coordonnées",
	confirmBooking: "Confirmer la Réservation",
	confirming: "Confirmation en cours...",
	trustSecure: "Données sécurisées",
	trustReschedule: "Reprogrammation facile",
	trustNoCommitment: "Sans engagement",
	fullName: "Nom complet",
	namePlaceholder: "Votre nom",
	email: "E-mail",
	emailPlaceholder: "email@exemple.com",
	phone: "Téléphone",
	phonePlaceholder: "+33 6 12 34 56 78",
	messagePlaceholder: "Partagez du contexte pour préparer la réunion...",
	selectPlaceholder: "Sélectionner...",
	minutes: "minutes",
	min: "min",
	at: "à",
	stepSchedule: "Horaire",
	stepDetails: "Coordonnées",
	stepConfirmed: "Confirmé",
	meetingConfirmed: "Réunion Confirmée !",
	confirmationMessage: "C'est prêt, {{name}}. Vous recevrez un e-mail de confirmation.",
	rescheduleHint: "Besoin de reprogrammer ? Utilisez le lien dans l'e-mail de confirmation.",
	questionsHint: "Des questions ? Répondez à l'e-mail de confirmation.",
	whatToExpect: "À quoi s'attendre",
	expectAnalysis: "Analyse de votre processus actuel et opportunités",
	expectStrategies: "Stratégies personnalisées pour votre entreprise",
	expectNextSteps: "Prochaines étapes claires et actionnables",
	noCommitment: "Réunion sans engagement",
	canReschedule: "Reprogrammable à tout moment",
	dataPrivacy: "Vos données ne sont utilisées que pour cette réservation",
	loading: "Chargement...",
	notFound: "Lien de réservation introuvable ou inactif.",
	mobileTrust: "Sans engagement · Reprogrammation facile",
	mobileDataNote: "Vos données ne sont utilisées que pour cette réservation"
};
var supportedLanguages = [
	{
		code: "pt",
		label: "Português",
		flag: "🇵🇹"
	},
	{
		code: "en",
		label: "English",
		flag: "🇬🇧"
	},
	{
		code: "es",
		label: "Español",
		flag: "🇪🇸"
	},
	{
		code: "fr",
		label: "Français",
		flag: "🇫🇷"
	}
];
instance.use(Browser).use(initReactI18next).init({
	fallbackLng: "pt",
	supportedLngs: [
		"pt",
		"en",
		"es",
		"fr"
	],
	detection: {
		order: ["localStorage", "navigator"],
		caches: ["localStorage"],
		lookupLocalStorage: "i18nextLng"
	},
	ns: [
		"common",
		"nav",
		"dashboard",
		"crm",
		"settings",
		"landing",
		"inbox",
		"automations",
		"intelligence",
		"invoices",
		"products",
		"auth",
		"reports",
		"meetings",
		"ask",
		"procurement",
		"performance",
		"marketplace",
		"security",
		"booking"
	],
	defaultNS: "common",
	interpolation: { escapeValue: false },
	resources: {
		pt: {
			common: common_default$3,
			nav: nav_default$3,
			dashboard: dashboard_default$3,
			crm: crm_default$3,
			settings: settings_default$3,
			landing: landing_default$3,
			inbox: inbox_default$3,
			automations: automations_default$3,
			intelligence: intelligence_default$3,
			invoices: invoices_default$3,
			products: products_default$3,
			auth: auth_default$3,
			reports: reports_default$3,
			meetings: meetings_default$3,
			ask: ask_default$3,
			procurement: procurement_default$3,
			performance: performance_default$3,
			marketplace: marketplace_default$3,
			security: security_default$3,
			booking: booking_default$3
		},
		en: {
			common: common_default$2,
			nav: nav_default$2,
			dashboard: dashboard_default$2,
			crm: crm_default$2,
			settings: settings_default$2,
			landing: landing_default$2,
			inbox: inbox_default$2,
			automations: automations_default$2,
			intelligence: intelligence_default$2,
			invoices: invoices_default$2,
			products: products_default$2,
			auth: auth_default$2,
			reports: reports_default$2,
			meetings: meetings_default$2,
			ask: ask_default$2,
			procurement: procurement_default$2,
			performance: performance_default$2,
			marketplace: marketplace_default$2,
			security: security_default$2,
			booking: booking_default$2
		},
		es: {
			common: common_default$1,
			nav: nav_default$1,
			dashboard: dashboard_default$1,
			crm: crm_default$1,
			settings: settings_default$1,
			landing: landing_default$1,
			inbox: inbox_default$1,
			automations: automations_default$1,
			intelligence: intelligence_default$1,
			invoices: invoices_default$1,
			products: products_default$1,
			auth: auth_default$1,
			reports: reports_default$1,
			meetings: meetings_default$1,
			ask: ask_default$1,
			procurement: procurement_default$1,
			performance: performance_default$1,
			marketplace: marketplace_default$1,
			security: security_default$1,
			booking: booking_default$1
		},
		fr: {
			common: common_default,
			nav: nav_default,
			dashboard: dashboard_default,
			crm: crm_default,
			settings: settings_default,
			landing: landing_default,
			inbox: inbox_default,
			automations: automations_default,
			intelligence: intelligence_default,
			invoices: invoices_default,
			products: products_default,
			auth: auth_default,
			reports: reports_default,
			meetings: meetings_default,
			ask: ask_default,
			procurement: procurement_default,
			performance: performance_default,
			marketplace: marketplace_default,
			security: security_default,
			booking: booking_default
		}
	}
});
var OVERRIDE_KEY = "salesFunctionOverride";
var layoutDefaults = {
	young: {
		textSizeClass: "text-base",
		showGamification: true,
		compactMode: false
	},
	standard: {
		textSizeClass: "text-base",
		showGamification: false,
		compactMode: false
	},
	senior: {
		textSizeClass: "text-lg",
		showGamification: false,
		compactMode: true
	}
};
var functionDefaults = {
	vendedor: {
		metricsColumns: 4,
		showBenchmarks: true,
		showProjections: true,
		maxAlerts: 3
	},
	gestor: {
		metricsColumns: 4,
		showBenchmarks: true,
		showProjections: true,
		maxAlerts: 5
	},
	diretor: {
		metricsColumns: 3,
		showBenchmarks: true,
		showProjections: true,
		maxAlerts: 3
	},
	ceo: {
		metricsColumns: 3,
		showBenchmarks: false,
		showProjections: true,
		maxAlerts: 2
	}
};
function calculateAgeGroup(birthDate) {
	if (!birthDate) return "standard";
	const today = /* @__PURE__ */ new Date();
	const birth = new Date(birthDate);
	let age = today.getFullYear() - birth.getFullYear();
	const m = today.getMonth() - birth.getMonth();
	if (m < 0 || m === 0 && today.getDate() < birth.getDate()) age--;
	if (age < 30) return "young";
	if (age > 50) return "senior";
	return "standard";
}
var AdaptiveDashboardContext = (0, import_react.createContext)(null);
function AdaptiveDashboardProvider({ children }) {
	const { user } = useAuth();
	const { data: profile, isLoading } = useQuery({
		queryKey: ["adaptive-profile", user?.id],
		queryFn: async () => {
			if (!user?.id) return null;
			const { data } = await supabase$1.from("profiles").select("birth_date, sales_function").eq("user_id", user.id).maybeSingle();
			return data;
		},
		enabled: !!user?.id
	});
	const ageGroup = (0, import_react.useMemo)(() => calculateAgeGroup(profile?.birth_date ?? null), [profile?.birth_date]);
	const realSalesFunction = profile?.sales_function ?? "gestor";
	const [overrideFunction, setOverrideFunctionState] = (0, import_react.useState)(() => {
		const stored = localStorage.getItem(OVERRIDE_KEY);
		return stored ? stored : null;
	});
	const setSalesFunctionOverride = (0, import_react.useCallback)((fn) => {
		localStorage.setItem(OVERRIDE_KEY, fn);
		setOverrideFunctionState(fn);
	}, []);
	const clearOverride = (0, import_react.useCallback)(() => {
		localStorage.removeItem(OVERRIDE_KEY);
		setOverrideFunctionState(null);
	}, []);
	const salesFunction = overrideFunction ?? realSalesFunction;
	const isOverridden = overrideFunction !== null;
	const needsSetup = !isLoading && profile != null && !profile.birth_date && !profile.sales_function;
	const layoutConfig = (0, import_react.useMemo)(() => ({
		textSizeClass: "text-base",
		showGamification: false,
		metricsColumns: 4,
		showBenchmarks: true,
		showProjections: true,
		maxAlerts: 5,
		compactMode: false,
		...layoutDefaults[ageGroup],
		...functionDefaults[salesFunction]
	}), [ageGroup, salesFunction]);
	const value = (0, import_react.useMemo)(() => ({
		ageGroup,
		salesFunction,
		realSalesFunction,
		layoutConfig,
		needsSetup,
		isLoading,
		profile: profile ?? null,
		isOverridden,
		setSalesFunctionOverride,
		clearOverride
	}), [
		ageGroup,
		salesFunction,
		realSalesFunction,
		layoutConfig,
		needsSetup,
		isLoading,
		profile,
		isOverridden,
		setSalesFunctionOverride,
		clearOverride
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdaptiveDashboardContext.Provider, {
		value,
		children
	});
}
var defaultValue = {
	ageGroup: "standard",
	salesFunction: "gestor",
	realSalesFunction: "gestor",
	layoutConfig: {
		textSizeClass: "text-base",
		showGamification: false,
		metricsColumns: 4,
		showBenchmarks: true,
		showProjections: true,
		maxAlerts: 5,
		compactMode: false
	},
	needsSetup: false,
	isLoading: true,
	profile: null,
	isOverridden: false,
	setSalesFunctionOverride: () => {},
	clearOverride: () => {}
};
function useAdaptiveDashboard() {
	return (0, import_react.useContext)(AdaptiveDashboardContext) ?? defaultValue;
}
var SHORTCUTS_HELP_EVENT = "fastcrm:open-shortcuts";
function isTypingTarget(target) {
	const el = target;
	if (!el || !el.tagName) return false;
	const tag = el.tagName.toLowerCase();
	if (tag === "input" || tag === "textarea" || tag === "select") return true;
	if (el.isContentEditable) return true;
	return !!el.closest?.("[contenteditable=\"true\"]");
}
/**
* Atalho global de ajuda: `?` (Shift+/) abre o modal de atalhos de teclado.
* Ignorado quando o foco está num campo de texto ou quando já existe um
* diálogo/popover modal aberto (evita conflitos com formulários).
*/
function useGlobalShortcutsHelp() {
	const [open, setOpen] = (0, import_react.useState)(false);
	const openHelp = (0, import_react.useCallback)(() => setOpen(true), []);
	(0, import_react.useEffect)(() => {
		const handler = (e) => {
			if (e.key !== "?" && !(e.key === "/" && e.shiftKey)) return;
			if (e.metaKey || e.ctrlKey || e.altKey) return;
			if (isTypingTarget(e.target)) return;
			if (open) return;
			if (document.querySelector("[role=\"dialog\"][data-state=\"open\"]")) return;
			e.preventDefault();
			setOpen(true);
		};
		const openEvent = () => setOpen(true);
		window.addEventListener("keydown", handler);
		window.addEventListener(SHORTCUTS_HELP_EVENT, openEvent);
		return () => {
			window.removeEventListener("keydown", handler);
			window.removeEventListener(SHORTCUTS_HELP_EVENT, openEvent);
		};
	}, [open]);
	return {
		open,
		setOpen,
		openHelp
	};
}
function openShortcutsHelp() {
	window.dispatchEvent(new CustomEvent(SHORTCUTS_HELP_EVENT));
}
var STORAGE_KEY$2 = "sidebar-collapsed";
var EVENT$2 = "sidebar-collapsed-change";
function read$2() {
	try {
		return localStorage.getItem(STORAGE_KEY$2) === "true";
	} catch {
		return false;
	}
}
function useSidebarCollapse() {
	const [collapsed, setCollapsed] = (0, import_react.useState)(read$2);
	(0, import_react.useEffect)(() => {
		const onSync = () => setCollapsed(read$2());
		window.addEventListener(EVENT$2, onSync);
		window.addEventListener("storage", onSync);
		return () => {
			window.removeEventListener(EVENT$2, onSync);
			window.removeEventListener("storage", onSync);
		};
	}, []);
	return {
		collapsed,
		toggleCollapse: (0, import_react.useCallback)(() => {
			setCollapsed((prev) => {
				const next = !prev;
				try {
					localStorage.setItem(STORAGE_KEY$2, String(next));
				} catch {}
				window.dispatchEvent(new Event(EVENT$2));
				return next;
			});
		}, [])
	};
}
/** Disparado quando chega uma lead ou uma lead é aberta, para atualizar contadores. */
var LEADS_CHANGED_EVENT = "fastcrm:leads-changed";
function emitLeadsChanged() {
	try {
		window.dispatchEvent(new Event(LEADS_CHANGED_EVENT));
	} catch {}
}
var audioContext = null;
/** Dois toques curtos gerados no browser (sem ficheiro de som). Falha em silêncio. */
function playArrivalChime() {
	try {
		const Ctx = window.AudioContext ?? window.webkitAudioContext;
		if (!Ctx) return;
		audioContext ??= new Ctx();
		const ctx = audioContext;
		if (ctx.state === "suspended") ctx.resume();
		[0, .18].forEach((offset, index) => {
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = "sine";
			osc.frequency.value = index === 0 ? 880 : 1175;
			const start = ctx.currentTime + offset;
			gain.gain.setValueAtTime(1e-4, start);
			gain.gain.exponentialRampToValueAtTime(.18, start + .02);
			gain.gain.exponentialRampToValueAtTime(1e-4, start + .16);
			osc.connect(gain).connect(ctx.destination);
			osc.start(start);
			osc.stop(start + .18);
		});
	} catch {}
}
function desktopAlertsState() {
	if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
	return Notification.permission;
}
async function enableDesktopAlerts() {
	if (desktopAlertsState() === "unsupported") return "unsupported";
	try {
		return await Notification.requestPermission();
	} catch {
		return desktopAlertsState();
	}
}
/** Notificação do sistema quando o separador não está visível e a pessoa autorizou. */
function showDesktopAlert(title, body, onClick) {
	if (desktopAlertsState() !== "granted" || document.visibilityState === "visible") return;
	try {
		const notification = new Notification(title, {
			body,
			tag: `lead-${title}`,
			icon: "/favicon.ico"
		});
		notification.onclick = () => {
			window.focus();
			onClick();
			notification.close();
		};
	} catch {}
}
function useSidebarBadges() {
	const { currentWorkspace } = useWorkspace();
	const [badges, setBadges] = (0, import_react.useState)({
		pendingLeads: 0,
		overdueInvoices: 0,
		activitiesToday: 0,
		pendingDecisions: 0,
		overdueFollowups: 0
	});
	(0, import_react.useEffect)(() => {
		if (!currentWorkspace?.id) return;
		const fetchBadges = async () => {
			const today = /* @__PURE__ */ new Date();
			const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
			const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString();
			const [leadsRes, invoicesRes, activitiesRes, proposalsRes] = await Promise.all([
				supabase$1.rpc("unseen_inbound_leads_count", { p_workspace_id: currentWorkspace.id }),
				supabase$1.from("invoices").select("*", {
					count: "exact",
					head: true
				}).eq("workspace_id", currentWorkspace.id).eq("status", "overdue"),
				supabase$1.from("crm_activities").select("*", {
					count: "exact",
					head: true
				}).eq("workspace_id", currentWorkspace.id).gte("created_at", startOfDay).lt("created_at", endOfDay),
				supabase$1.from("proposals").select("*", {
					count: "exact",
					head: true
				}).eq("workspace_id", currentWorkspace.id).eq("status", "pending")
			]);
			setBadges({
				pendingLeads: typeof leadsRes.data === "number" ? leadsRes.data : 0,
				overdueInvoices: invoicesRes.count ?? 0,
				activitiesToday: activitiesRes.count ?? 0,
				pendingDecisions: proposalsRes.count ?? 0,
				overdueFollowups: invoicesRes.count ?? 0
			});
		};
		fetchBadges();
		const interval = setInterval(fetchBadges, 6e4);
		window.addEventListener(LEADS_CHANGED_EVENT, fetchBadges);
		return () => {
			clearInterval(interval);
			window.removeEventListener(LEADS_CHANGED_EVENT, fetchBadges);
		};
	}, [currentWorkspace?.id]);
	return badges;
}
function useMenuPermissions() {
	const { currentWorkspace, workspaces } = useWorkspace();
	const { salesFunction } = useAdaptiveDashboard();
	const currentUserRole = currentWorkspace ? workspaces.find((w) => w.id === currentWorkspace.id)?.role : null;
	const { data: permissions, isLoading, error } = useQuery({
		queryKey: ["menu-permissions"],
		queryFn: async () => {
			const { data, error } = await supabase$1.from("menu_permissions").select("*");
			if (error) throw error;
			return data;
		},
		staleTime: 6e5
	});
	const { data: profilePerms, isLoading: profileLoading } = useQuery({
		queryKey: ["profile-menu-permissions", currentWorkspace?.id],
		queryFn: async () => {
			if (!currentWorkspace?.id) return [];
			const { data, error } = await supabase$1.from("profile_menu_permissions").select("sales_function, menu_key, visible").eq("workspace_id", currentWorkspace.id);
			if (error) throw error;
			return data;
		},
		enabled: !!currentWorkspace?.id,
		staleTime: 3e4
	});
	const canAccessMenu = (menuKey) => {
		let roleAllowed = true;
		if (currentUserRole && permissions) if (currentUserRole === "owner") roleAllowed = true;
		else {
			const permission = permissions.find((p) => p.role === currentUserRole && p.menu_key === menuKey);
			if (permission !== void 0) roleAllowed = permission.can_access;
		}
		let profileAllowed = true;
		if (profilePerms && salesFunction) {
			const profilePerm = profilePerms.find((p) => p.sales_function === salesFunction && p.menu_key === menuKey);
			if (profilePerm !== void 0) profileAllowed = profilePerm.visible;
		}
		return roleAllowed && profileAllowed;
	};
	const canEditMenu = (menuKey) => {
		if (!currentUserRole || !permissions) return true;
		if (currentUserRole === "owner") return true;
		return permissions.find((p) => p.role === currentUserRole && p.menu_key === menuKey)?.can_edit ?? false;
	};
	const getPermissionsForRole = (role) => {
		return permissions?.filter((p) => p.role === role) || [];
	};
	const getAllPermissions = () => {
		return permissions || [];
	};
	return {
		permissions,
		isLoading,
		profileLoading: !!currentWorkspace?.id && profileLoading,
		error,
		currentUserRole,
		canAccessMenu,
		canEditMenu,
		getPermissionsForRole,
		getAllPermissions
	};
}
/**
* Modo de interface activo. Após a remoção do LeadChef, é sempre `fastcrm`.
*/
function useAppMode() {
	return {
		mode: "fastcrm",
		isLeadChefOnly: false,
		isLoading: false
	};
}
var NAV_GROUPS = [
	{
		key: "inicio",
		label: "Início",
		icon: LayoutDashboard,
		order: 1,
		collapsible: false
	},
	{
		key: "ai-strategy",
		label: "Estratégia IA",
		icon: Crown,
		order: 2,
		collapsible: false
	},
	{
		key: "comercial-crm",
		label: "CRM",
		icon: Users,
		order: 3,
		collapsible: true
	},
	{
		key: "comercial-pipeline",
		label: "Pipeline & Contas",
		icon: TrendingUp,
		order: 31,
		collapsible: true
	},
	{
		key: "comercial-prospecting",
		label: "Prospeção",
		icon: UserPlus,
		order: 32,
		collapsible: true
	},
	{
		key: "agenda",
		label: "Agenda",
		icon: Calendar,
		order: 35,
		collapsible: true
	},
	{
		key: "comunicacao",
		label: "Comunicação",
		icon: Radio,
		order: 4,
		collapsible: true
	},
	{
		key: "performance",
		label: "Performance",
		icon: Trophy,
		order: 5,
		collapsible: true
	},
	{
		key: "marketing",
		label: "Marketing",
		icon: Megaphone,
		order: 6,
		collapsible: true
	},
	{
		key: "vendas",
		label: "Vendas",
		icon: TrendingUp,
		order: 7,
		collapsible: true
	},
	{
		key: "compras",
		label: "Compras",
		icon: ShoppingCart,
		order: 8,
		collapsible: true
	},
	{
		key: "suporte",
		label: "Suporte",
		icon: Headphones,
		order: 9,
		collapsible: true
	},
	{
		key: "rh",
		label: "People Operations",
		icon: Clock,
		order: 10,
		collapsible: true
	},
	{
		key: "loja-online",
		label: "Loja Online",
		icon: ShoppingBag,
		order: 11,
		collapsible: true
	},
	{
		key: "marketplace-c2c",
		label: "Marketplace C2C",
		icon: Store,
		order: 12,
		collapsible: true
	},
	{
		key: "portal-b2b",
		label: "Portal B2B",
		icon: Building2,
		order: 13,
		collapsible: true
	},
	{
		key: "seguranca",
		label: "Segurança",
		icon: Shield,
		order: 14,
		collapsible: true
	},
	{
		key: "operacoes",
		label: "Operações",
		icon: ClipboardList,
		order: 15,
		collapsible: true
	},
	{
		key: "inteligencia",
		label: "Inteligência",
		icon: Brain,
		order: 16,
		collapsible: true
	},
	{
		key: "administracao",
		label: "Administração",
		icon: Settings,
		order: 17,
		collapsible: true
	}
];
NAV_GROUPS.map((g) => g.key);
var e = (key, label, href, icon, group, opts) => ({
	key,
	label,
	href,
	icon,
	group,
	status: "active",
	visibleInSidebar: true,
	visibleInSearch: true,
	...opts
});
var ROUTE_MANIFEST = [
	e("dashboard", "Dashboard", "/dashboard", LayoutDashboard, "inicio", {
		end: true,
		menuKey: "dashboard"
	}),
	e("daily-brief", "Briefing Diário", "/dashboard/daily-brief", Newspaper, "ai-strategy"),
	e("revenue-flight-control", "Controlo de Receita", "/dashboard/revenue-flight-control", Gauge, "ai-strategy"),
	e("alerts", "Alertas", "/dashboard/alerts", Bell, "inicio"),
	e("feed", "Feed", "/dashboard/feed", Newspaper, "inicio", { menuKey: "feed" }),
	e("productivity", "Produtividade", "/dashboard/productivity", Target, "inicio", { menuKey: "productivity" }),
	e("leads", "Leads", "/dashboard/leads", Users, "comercial-crm", {
		badgeKey: "new_leads",
		menuKey: "leads"
	}),
	e("contacts", "Contactos", "/dashboard/contacts", UserCheck, "comercial-crm", { menuKey: "contacts" }),
	e("companies", "Empresas", "/dashboard/companies", Building2, "comercial-crm", { menuKey: "companies" }),
	e("gestores", "Gestores", "/dashboard/gestores", UsersRound, "comercial-crm"),
	e("cliente-360", "Cliente 360º", "/dashboard/360", Gauge, "comercial-crm", { moduleSlug: "cliente-360" }),
	e("opportunities", "Pipeline", "/dashboard/opportunities", TrendingUp, "comercial-pipeline", { menuKey: "pipeline" }),
	e("renewals", "Renovações", "/dashboard/renewals", ArrowUpDown, "comercial-pipeline"),
	e("lifecycle", "Ciclo de Vida", "/dashboard/lifecycle", GitBranch, "comercial-pipeline"),
	e("sequences", "Sequências", "/dashboard/sequences", MessageSquare, "comercial-pipeline"),
	e("account-brief", "Briefing Conta", "/dashboard/account-brief", Briefcase, "comercial-pipeline", {
		moduleSlug: "account-brief",
		isPro: true
	}),
	e("prospecting", "Visão geral", "/dashboard/prospecting", UserPlus, "comercial-prospecting", { end: true }),
	e("prospecting-instagram", "Extrator Instagram", "/dashboard/prospecting/instagram", Instagram, "comercial-prospecting", { end: true }),
	e("prospecting-followups", "Cadências e seguimentos", "/dashboard/prospecting/instagram#followups", Clock, "comercial-prospecting"),
	e("outreach-activity", "Atividade de Outreach", "/dashboard/outreach/activity", Activity, "comercial-prospecting"),
	e("sdr", "Campanhas SDR", "/dashboard/sdr", Target, "comercial-prospecting"),
	e("lead-enricher", "Enriquecimento de Leads", "/dashboard/lead-enricher", Search, "comercial-prospecting", {
		moduleSlug: "lead-enricher",
		isPro: true
	}),
	e("fastmatch", "FastMatch", "/dashboard/fastmatch", Zap, "comercial-prospecting"),
	e("google-local", "Google Local", "/dashboard/prospecting/google-local", MapPin, "comercial-prospecting", { moduleSlug: "google-local-services" }),
	e("crm-hub", "CRM", "/dashboard/crm", Users, "comercial-crm", { visibleInSidebar: false }),
	e("web-search-prosp", "Pesquisa Web", "/dashboard/prospecting/web-search", Search, "comercial-prospecting"),
	e("professional-prosp", "Profissionais", "/dashboard/prospecting/professionals", Users, "comercial-prospecting", { moduleSlug: "prospecting-pro" }),
	e("calendar", "Calendário", "/dashboard/scheduling", Calendar, "agenda", {
		badgeKey: "activities_today",
		menuKey: "calendar"
	}),
	e("followups", "Seguimentos", "/dashboard/scheduling?view=followups", Phone, "agenda"),
	e("whatsapp-scheduled", "Mensagens Agendadas", "/dashboard/whatsapp-pro/scheduled", Calendar, "agenda", { moduleSlug: "whatsapp-business" }),
	e("whatsapp-recurring", "Campanhas Recorrentes", "/dashboard/whatsapp-pro/recurring", Repeat, "agenda", { moduleSlug: "whatsapp-business" }),
	e("inbox", "Caixa de Entrada", "/dashboard/inbox", Inbox, "comunicacao", { menuKey: "inbox" }),
	e("whatsapp-pro", "WhatsApp", "/dashboard/whatsapp-pro", MessageSquare, "comunicacao", { moduleSlug: "whatsapp-business" }),
	e("telegram", "Telegram", "/dashboard/telegram", Send, "comunicacao"),
	e("voicehub", "VoiceHub", "/dashboard/voicehub", Headphones, "comunicacao"),
	e("groups", "Grupos", "/dashboard/groups", Users, "comunicacao"),
	e("templates", "Modelos", "/dashboard/communication/templates", FileText, "comunicacao"),
	e("whatsapp-inbox", "Inbox WhatsApp", "/dashboard/whatsapp-pro/inbox", Inbox, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-campaigns", "Campanhas WhatsApp", "/dashboard/whatsapp-pro/campaigns", Send, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-sequences", "Sequências WhatsApp", "/dashboard/whatsapp-pro/sequences", Workflow, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-bot-rules", "Bot WhatsApp", "/dashboard/whatsapp-pro/bot-rules", Bot, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-templates", "Templates WhatsApp", "/dashboard/whatsapp-pro/templates", FileText, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-quick-templates", "Templates Rápidos WhatsApp", "/dashboard/whatsapp-pro/quick-templates", Sparkles, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-quick-replies", "Quick Replies WhatsApp", "/dashboard/whatsapp-pro/quick-replies", Zap, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-segments", "Segmentos WhatsApp", "/dashboard/whatsapp-pro/segments", Target, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-contacts-import", "Importar Contactos WhatsApp", "/dashboard/whatsapp-pro/contacts-import", Upload, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-catalog", "Catálogo WhatsApp", "/dashboard/whatsapp-pro/catalog", Package, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-analytics", "Métricas WhatsApp", "/dashboard/whatsapp-pro/analytics", ChartColumn, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-consent", "Consentimento WhatsApp", "/dashboard/whatsapp-pro/consent", ShieldCheck, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-throttle", "Anti-spam & Throttling", "/dashboard/whatsapp-pro/throttle", Gauge, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("whatsapp-groups", "Grupos WhatsApp", "/dashboard/whatsapp-pro/groups", Users, "comunicacao", {
		moduleSlug: "whatsapp-business",
		visibleInSidebar: false
	}),
	e("exec-command", "Dashboard Executivo", "/dashboard/communication/executive", ChartColumn, "ai-strategy"),
	e("plan-mgmt", "Plan Management", "/admin/plan-management", Crown, "administracao"),
	e("workspace-plan", "Plano Atual", "/dashboard/settings/workspace-plan", CreditCard, "administracao"),
	e("onboarding-projects", "Onboarding", "/dashboard/onboarding", Briefcase, "operacoes"),
	e("delivery-projects", "Implementação", "/dashboard/delivery/projects", Rocket, "operacoes"),
	e("service-retainers", "Avenças & Horas", "/dashboard/retainers", Timer, "operacoes"),
	e("customer-success", "Sucesso do Cliente", "/dashboard/customer-success", Heart, "operacoes"),
	e("perf-dashboard", "Dashboard", "/dashboard/performance", ChartColumn, "performance"),
	e("perf-metrics", "Métricas & Metas", "/dashboard/performance/metrics", ChartColumn, "performance"),
	e("perf-leaderboard", "Leaderboard", "/dashboard/performance/leaderboard", Trophy, "performance"),
	e("perf-challenges", "Desafios", "/dashboard/performance/challenges", Flame, "performance"),
	e("perf-recognition", "Reconhecimentos", "/dashboard/performance/recognition", Star, "performance"),
	e("perf-tv-mode", "TV Mode", "/dashboard/performance/tv-mode", Tv, "performance"),
	e("perf-settings", "Configurações", "/dashboard/performance/settings", Settings, "performance"),
	e("email-campaigns", "Campanhas Email", "/dashboard/email-campaigns", Mail, "marketing", {
		moduleSlug: "email-campaigns",
		menuKey: "marketing"
	}),
	e("marketing-hub", "Marketing", "/dashboard/marketing", Megaphone, "marketing", { visibleInSidebar: false }),
	e("conversion-hub", "Funis & Landing Pages", "/dashboard/conversion", Workflow, "marketing"),
	e("builder", "HTML Builder", "/dashboard/builder", WandSparkles, "marketing"),
	e("funnels", "Funis", "/dashboard/funnels", Workflow, "marketing"),
	e("landing-pages", "Landing Pages", "/dashboard/landing-pages", Globe, "marketing"),
	e("ebooks", "eBooks", "/dashboard/ebooks", BookOpen, "marketing"),
	e("ebook-templates", "Templates eBooks", "/dashboard/ebooks/templates", LayoutGrid, "marketing"),
	e("ebook-templates-admin", "Gerir Templates", "/dashboard/ebooks/templates/admin", LayoutGrid, "marketing"),
	e("form-studio", "Formulários", "/dashboard/form-studio", PenTool, "marketing"),
	e("seo", "SEO", "/dashboard/seo", Globe, "marketing", { moduleSlug: "seo-growth" }),
	e("bio-os", "Bio OS", "/dashboard/bio", Link2, "marketing", { moduleSlug: "bio-os" }),
	e("instagram-looter", "Instagram Looter", "/dashboard/instagram-looter", Instagram, "comercial-prospecting", { moduleSlug: "instagram-looter" }),
	e("meta-module", "Meta", "/dashboard/meta", Facebook, "marketing", { moduleSlug: "meta-module" }),
	e("sponsors", "Sponsors / Parceiros", "/dashboard/sponsors", Award, "marketing"),
	e("proposals", "Propostas", "/dashboard/proposals", FileText, "vendas", {
		moduleSlug: "proposals",
		menuKey: "proposals"
	}),
	e("pitch", "Apresentação", "/dashboard/pitch", Presentation, "vendas"),
	e("invoices", "Faturas", "/dashboard/invoices", Receipt, "vendas", {
		moduleSlug: "invoices",
		menuKey: "invoices"
	}),
	e("imports-saft", "Importar SAF-T PT", "/dashboard/imports/saft", Upload, "vendas", { menuKey: "invoices" }),
	e("collections", "Cobranças", "/dashboard/collections", HandCoins, "vendas"),
	e("collections-sequences", "Sequências de cobrança", "/dashboard/collections/sequences", HandCoins, "vendas"),
	e("collection-detail", "Detalhe de cobrança", "/dashboard/collections/:id", HandCoins, "vendas", { visibleInSidebar: false }),
	e("rentals", "Contratos de Renting", "/dashboard/rentals", Landmark, "vendas", { menuKey: "invoices" }),
	e("rentals-new", "Novo contrato", "/dashboard/rentals/new", Landmark, "vendas", { visibleInSidebar: false }),
	e("rentals-equipment", "Parque instalado", "/dashboard/rentals/equipment", Wrench, "vendas", { menuKey: "invoices" }),
	e("rentals-financiers", "Financiadoras", "/dashboard/rentals/financiers", Landmark, "vendas", { menuKey: "invoices" }),
	e("rentals-equipment-detail", "Equipamento", "/dashboard/rentals/equipment/:id", Wrench, "vendas", { visibleInSidebar: false }),
	e("rentals-detail", "Detalhe de contrato", "/dashboard/rentals/:id", Landmark, "vendas", { visibleInSidebar: false }),
	e("products", "Produtos", "/dashboard/products", Package, "vendas", { menuKey: "products" }),
	e("products-ocr", "Criar por OCR", "/dashboard/products/ocr-create", ScanText, "vendas", { menuKey: "products" }),
	e("products-ocr-drafts", "Rascunhos OCR", "/dashboard/products/ocr-drafts", ScanText, "vendas", { menuKey: "products" }),
	e("order-notes", "Notas Encomenda", "/dashboard/order-notes", ClipboardList, "vendas"),
	e("bundles", "Pacotes", "/dashboard/bundles", Layers, "vendas"),
	e("composite-products", "Produtos Compostos", "/dashboard/composite-products", Boxes, "vendas", { menuKey: "products" }),
	e("stock-valuation", "Stock Valorizado", "/dashboard/stock-valuation", Coins, "vendas", { menuKey: "products" }),
	e("stock-counts", "Contagens de stock", "/dashboard/stock-counts", ClipboardList, "vendas", { menuKey: "products" }),
	e("stock-count-detail", "Detalhe da contagem", "/dashboard/stock-counts/:id", ClipboardList, "vendas", { visibleInSidebar: false }),
	e("stock-count-mode", "Modo contagem", "/dashboard/stock-counts/:id/count", ClipboardList, "vendas", { visibleInSidebar: false }),
	e("payments", "Pagamentos", "/dashboard/payments", CreditCard, "vendas"),
	e("packages", "Pacotes", "/dashboard/packages", Package, "vendas", { visibleInSidebar: false }),
	e("kpis", "KPIs", "/dashboard/kpis", Gauge, "vendas"),
	e("reports", "Relatórios", "/dashboard/reports", ChartColumn, "vendas", { menuKey: "reports" }),
	e("reports-financial", "Financeiro", "/dashboard/reports/financial", Euro, "vendas", { menuKey: "reports" }),
	e("reports-group", "Visão de grupo", "/dashboard/reports/group", Building2, "vendas", { menuKey: "reports" }),
	e("strategy", "Estratégia", "/dashboard/strategy", Brain, "vendas"),
	e("checkout-admin", "Funis de Checkout", "/dashboard/checkout", ShoppingCart, "vendas"),
	e("store-orders", "Encomendas", "/dashboard/store-orders", ShoppingBag, "loja-online", { moduleSlug: "online-store" }),
	e("store-products", "Produtos", "/dashboard/store-products", Package, "loja-online", { moduleSlug: "online-store" }),
	e("store-categories", "Categorias", "/dashboard/store-categories", Layers, "loja-online", { moduleSlug: "online-store" }),
	e("store-coupons", "Cupões", "/dashboard/store-coupons", CreditCard, "loja-online", { moduleSlug: "online-store" }),
	e("store-reviews", "Avaliações", "/dashboard/store-reviews", MessageSquare, "loja-online", { moduleSlug: "online-store" }),
	e("store-returns", "Devoluções", "/dashboard/store-returns", RotateCcw, "loja-online", { moduleSlug: "online-store" }),
	e("store-analytics", "Analíticas", "/dashboard/store-analytics", ChartColumn, "loja-online", { moduleSlug: "online-store" }),
	e("store-templates", "Templates da loja", "/dashboard/store-templates", LayoutTemplate, "loja-online", { moduleSlug: "online-store" }),
	e("store-settings", "Definições", "/dashboard/store-settings", Settings, "loja-online", { moduleSlug: "online-store" }),
	e("ai-commerce", "AI Commerce", "/dashboard/ai-commerce", Sparkles, "loja-online", { moduleSlug: "ai-commerce" }),
	e("c2c", "Marketplace C2C", "/dashboard/c2c", Store, "marketplace-c2c", { moduleSlug: "marketplace-c2c" }),
	e("c2c-seller-area", "Área Vendedor", "/dashboard/c2c/seller-area", UserCog, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-lives", "Lives", "/dashboard/marketplace/lives", Video, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-my-listings", "Meus Anúncios", "/dashboard/c2c/my-listings", Package, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-messages", "Mensagens", "/dashboard/c2c/messages", MessageSquare, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-analytics", "Analíticas", "/dashboard/c2c/analytics", ChartColumn, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-boost", "Boost", "/dashboard/c2c/boost", Rocket, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-sponsors", "Sponsors", "/dashboard/c2c/sponsors", Award, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-sellers", "Vendedores", "/dashboard/c2c/sellers", Users, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-affiliates", "Afiliados", "/dashboard/c2c/affiliates", Link2, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-orders", "Encomendas", "/dashboard/c2c/orders", ShoppingBasket, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-moderation", "Moderação", "/dashboard/c2c/moderation", Eye, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("c2c-config", "Configuração", "/dashboard/c2c/config", Settings, "marketplace-c2c", {
		moduleSlug: "marketplace-c2c",
		visibleInSidebar: false
	}),
	e("b2b-portal", "Portal B2B", "/dashboard/b2b-portal", Building2, "portal-b2b", { moduleSlug: "b2b-portal" }),
	e("b2b-approvals", "Aprovações", "/dashboard/b2b/approvals", SquareCheckBig, "portal-b2b", { moduleSlug: "b2b-portal" }),
	e("b2b-clients", "Clientes", "/dashboard/b2b/clients", Users, "portal-b2b", { moduleSlug: "b2b-portal" }),
	e("b2b-users", "Utilizadores", "/dashboard/b2b/users", UserCheck, "portal-b2b", { moduleSlug: "b2b-portal" }),
	e("b2b-plans", "Planos", "/dashboard/b2b/plans", Package, "portal-b2b", { moduleSlug: "b2b-portal" }),
	e("order-approvals", "Aprovações Encomenda", "/dashboard/order-approvals", SquareCheckBig, "portal-b2b"),
	e("client-users", "Utilizadores Cliente", "/dashboard/client-users", Users, "portal-b2b"),
	e("helpdesk", "Dashboard Suporte", "/dashboard/helpdesk", Headphones, "suporte", { moduleSlug: "helpdesk" }),
	e("helpdesk-tickets", "Tickets", "/dashboard/helpdesk/tickets", Headphones, "suporte", { moduleSlug: "helpdesk" }),
	e("helpdesk-canned", "Respostas Rápidas", "/dashboard/helpdesk/canned-responses", Zap, "suporte", { moduleSlug: "helpdesk" }),
	e("helpdesk-sla", "Políticas SLA", "/dashboard/helpdesk/sla-policies", Clock, "suporte", { moduleSlug: "helpdesk" }),
	e("helpdesk-automations", "Automações", "/dashboard/helpdesk/automations", Zap, "suporte", { moduleSlug: "helpdesk" }),
	e("helpdesk-kb", "Base de Conhecimento", "/dashboard/helpdesk/knowledge-base", BookOpen, "suporte", { moduleSlug: "helpdesk" }),
	e("helpdesk-csat", "Satisfação (CSAT)", "/dashboard/helpdesk/csat", Award, "suporte", { moduleSlug: "helpdesk" }),
	e("client-tickets", "Tickets Clientes", "/dashboard/tickets", Headphones, "portal-b2b"),
	e("client-tickets-dashboard", "Dashboard Tickets", "/dashboard/tickets/dashboard", Gauge, "portal-b2b"),
	e("client-tickets-settings", "Config. Tickets", "/dashboard/tickets/settings", Settings, "portal-b2b"),
	e("hr-dashboard", "Visão Geral", "/dashboard/hr", LayoutDashboard, "rh", { moduleSlug: "hr-management" }),
	e("hr-employees", "Funcionários", "/dashboard/hr/employees", Users, "rh", { moduleSlug: "hr-management" }),
	e("hr-departments", "Departamentos", "/dashboard/hr/departments", Building2, "rh", { moduleSlug: "hr-management" }),
	e("hr-positions", "Cargos", "/dashboard/hr/positions", Briefcase, "rh", { moduleSlug: "hr-management" }),
	e("hr-time-tracking", "Controlo de Ponto", "/dashboard/hr/time-tracking", Clock, "rh", { moduleSlug: "hr-management" }),
	e("hr-schedules", "Gestão de Turnos", "/dashboard/hr/schedules", Calendar, "rh", { moduleSlug: "hr-management" }),
	e("hr-absences", "Férias & Ausências", "/dashboard/hr/absences", CalendarDays, "rh", { moduleSlug: "hr-management" }),
	e("hr-kiosk", "Terminal QR", "/dashboard/hr/kiosk", Activity, "rh", { moduleSlug: "hr-management" }),
	e("hr-settings", "Configurações RH", "/dashboard/hr/settings", Settings, "rh", { moduleSlug: "hr-management" }),
	e("hr-onboarding", "Onboarding", "/dashboard/hr/onboarding", UserCheck, "rh", { moduleSlug: "hr-management" }),
	e("hr-recruitment", "Recrutamento", "/dashboard/hr/recruitment", UserSearch, "rh", { moduleSlug: "hr-management" }),
	e("hr-recruitment-jobs", "Vagas", "/dashboard/hr/recruitment/jobs", Briefcase, "rh", { moduleSlug: "hr-management" }),
	e("hr-recruitment-job-detail", "Detalhe da Vaga", "/dashboard/hr/recruitment/jobs/:id", Briefcase, "rh", {
		moduleSlug: "hr-management",
		visibleInSidebar: false
	}),
	e("hr-recruitment-candidates", "Candidatos", "/dashboard/hr/recruitment/candidates", Users, "rh", { moduleSlug: "hr-management" }),
	e("hr-recruitment-candidate", "Ficha do Candidato", "/dashboard/hr/recruitment/candidates/:id", Users, "rh", {
		moduleSlug: "hr-management",
		visibleInSidebar: false
	}),
	e("hr-recruitment-interviews", "Entrevistas", "/dashboard/hr/recruitment/interviews", Video, "rh", { moduleSlug: "hr-management" }),
	e("hr-okrs", "OKRs", "/dashboard/hr/okrs", Target, "rh", { moduleSlug: "hr-management" }),
	e("hr-feedback", "Feedback", "/dashboard/hr/feedback", MessageSquare, "rh", { moduleSlug: "hr-management" }),
	e("hr-checkins", "Check-ins", "/dashboard/hr/checkins", CalendarCheck, "rh", { moduleSlug: "hr-management" }),
	e("hr-reviews", "Avaliações", "/dashboard/hr/reviews", ClipboardCheck, "rh", { moduleSlug: "hr-management" }),
	e("tasks", "Tarefas", "/dashboard/tasks", SquareCheckBig, "operacoes"),
	e("events", "Eventos", "/dashboard/events", CalendarDays, "operacoes"),
	e("imports", "Importações", "/dashboard/imports", Upload, "operacoes"),
	e("procurement", "Dashboard Compras", "/dashboard/procurement", ShoppingCart, "compras", { moduleSlug: "procurement" }),
	e("procurement-suppliers", "Fornecedores", "/dashboard/procurement/suppliers", Truck, "compras", { moduleSlug: "procurement" }),
	e("procurement-needs", "Quadro Necessidades", "/dashboard/procurement/needs", ListChecks, "compras", { moduleSlug: "procurement" }),
	e("procurement-requests", "Pedidos", "/dashboard/procurement/requests", ClipboardList, "compras", { moduleSlug: "procurement" }),
	e("procurement-orders", "Ordens de Compra", "/dashboard/procurement/orders", FileText, "compras", { moduleSlug: "procurement" }),
	e("procurement-receipts", "Receções", "/dashboard/procurement/receipts", Warehouse, "compras", { moduleSlug: "procurement" }),
	e("procurement-rfqs", "RFQs", "/dashboard/procurement/rfqs", FileQuestionMark, "compras", { moduleSlug: "procurement" }),
	e("procurement-rfqs-dash", "Dashboard RFQs", "/dashboard/procurement/rfqs-dashboard", ChartColumn, "compras", { moduleSlug: "procurement" }),
	e("procurement-price-import", "Import. Preços", "/dashboard/procurement/price-import", Upload, "compras", { moduleSlug: "procurement" }),
	e("procurement-supplier-import", "Import. Fornecedores", "/dashboard/procurement/supplier-import", Upload, "compras", { moduleSlug: "procurement" }),
	e("growth-intelligence", "Crescimento", "/dashboard/growth", TrendingUp, "operacoes"),
	e("student-journey", "Jornada do Aluno", "/dashboard/student-journey", Briefcase, "operacoes", { moduleSlug: "student-journey" }),
	e("automations", "Automações", "/dashboard/automations", Zap, "operacoes"),
	e("metodo-vision", "Método Vision", "/dashboard/metodo-vision", Target, "operacoes", { moduleSlug: "metodo-vision" }),
	e("credit", "Crédito", "/dashboard/credit", Landmark, "operacoes", { moduleSlug: "credit-intermediation" }),
	e("community", "Comunidade", "/dashboard/community", Users, "operacoes", { moduleSlug: "fastclub" }),
	e("security", "Dashboard", "/dashboard/security", Shield, "seguranca", { moduleSlug: "security-ops" }),
	e("security-partner-req", "Pedidos Parceiros", "/dashboard/security/partner-requests", UserPlus, "seguranca", { moduleSlug: "security-ops" }),
	e("security-leads", "Leads", "/dashboard/security/leads", Users, "seguranca", { moduleSlug: "security-ops" }),
	e("security-proposals", "Propostas", "/dashboard/security/proposals", FileText, "seguranca", { moduleSlug: "security-ops" }),
	e("security-clients", "Clientes", "/dashboard/security/clients", UserCheck, "seguranca", { moduleSlug: "security-ops" }),
	e("security-sites", "Locais", "/dashboard/security/sites", MapPin, "seguranca", { moduleSlug: "security-ops" }),
	e("security-systems", "Sistemas", "/dashboard/security/systems", Cpu, "seguranca", { moduleSlug: "security-ops" }),
	e("security-equipment", "Equipamentos", "/dashboard/security/equipment", Wrench, "seguranca", { moduleSlug: "security-ops" }),
	e("security-contracts", "Contratos", "/dashboard/security/contracts", FileCheck, "seguranca", { moduleSlug: "security-ops" }),
	e("security-documents", "Documentos", "/dashboard/security/documents", FileText, "seguranca", { moduleSlug: "security-ops" }),
	e("security-maintenance", "Manutenção", "/dashboard/security/maintenance", Wrench, "seguranca", { moduleSlug: "security-ops" }),
	e("security-occurrences", "Ocorrências", "/dashboard/security/occurrences", TriangleAlert, "seguranca", { moduleSlug: "security-ops" }),
	e("security-renewals", "Renovações", "/dashboard/security/renewals", RotateCcw, "seguranca", { moduleSlug: "security-ops" }),
	e("security-management", "Gestão", "/dashboard/security/management", ChartColumn, "seguranca", { moduleSlug: "security-ops" }),
	e("knowledge-base", "Base de Conhecimento", "/dashboard/knowledge", BookOpen, "inteligencia"),
	e("ai-assistants", "Assistentes IA", "/dashboard/ai-assistants", Bot, "inteligencia"),
	e("ai-employees", "Colaboradores IA", "/dashboard/ai-employees", Users, "inteligencia"),
	e("conversational-engine", "Motor Conversacional", "/dashboard/conversational-engine", MessageSquare, "inteligencia"),
	e("ai-suggestions", "Sugestões IA", "/dashboard/ai-suggestions", Sparkles, "inteligencia"),
	e("ai-sales-coach", "Coach de Vendas IA", "/dashboard/ai-sales-coach", Brain, "ai-strategy"),
	e("ai-agents", "Agentes IA", "/dashboard/ai-agents", Cpu, "inteligencia"),
	e("ai-document-ocr", "OCR Documentos", "/dashboard/ai-document-ocr", ScanText, "inteligencia"),
	e("ceo-copilot", "Copiloto CEO", "/dashboard/ceo-copilot", Crown, "ai-strategy"),
	e("context-os", "Context OS", "/dashboard/context-os", Brain, "ai-strategy"),
	e("impact-map", "Mapa de Impacto", "/dashboard/impact-map", Activity, "inteligencia"),
	e("kernel", "FastCRM Kernel", "/dashboard/kernel", Cpu, "inteligencia"),
	e("ai-operations", "Operações IA", "/dashboard/ai-operations", Activity, "inteligencia"),
	e("ai-settings", "Definições IA", "/dashboard/ai-settings", Settings, "inteligencia"),
	e("ai-usage", "Utilização IA", "/dashboard/ai-usage", ChartColumn, "inteligencia"),
	e("imo-ai", "IMO AI", "/dashboard/imo-ai", House, "inteligencia", { moduleSlug: "imo-ai" }),
	e("settings-team", "Equipa", "/settings/team", UsersRound, "administracao", { menuKey: "team" }),
	e("settings-permissions", "Permissões", "/settings/permissions", KeyRound, "administracao"),
	e("settings-billing", "Faturação", "/settings/billing", CreditCard, "administracao"),
	e("credits-history", "Histórico de Créditos", "/dashboard/credits", Coins, "administracao"),
	e("settings-integrations", "Integrações & API", "/settings/integrations", Plug, "administracao", { menuKey: "integrations" }),
	e("settings-billing-integrations", "Programas de Faturação", "/settings/billing-integrations", Receipt, "administracao", { menuKey: "integrations" }),
	e("settings-receipt-permissions", "Permissões de recibos", "/settings/receipt-permissions", ShieldCheck, "administracao", { menuKey: "settings" }),
	e("settings-payment-gateways", "Gateways de Pagamento", "/settings/payment-gateways", CreditCard, "administracao", { menuKey: "integrations" }),
	e("settings-workspace", "Workspace", "/settings/workspace", FolderCog, "administracao"),
	e("settings-roles", "Papéis", "/settings/roles", ShieldCheck, "administracao"),
	e("marketplace", "Marketplace", "/dashboard/marketplace", Puzzle, "administracao"),
	e("diagnostics", "Diagnósticos", "/dashboard/diagnostics", Stethoscope, "administracao", {
		status: "hidden",
		visibleInSidebar: false,
		visibleInSearch: false
	}),
	e("system-health", "Saúde do Sistema", "/dashboard/system/health", HeartPulse, "administracao"),
	e("super-admin", "Super Admin", "/super-admin", Shield, "administracao"),
	e("kernel-admin", "FastCRM Kernel", "/admin/kernel", Cpu, "administracao"),
	e("product-audit", "Product Audit", "/admin/product-audit", Stethoscope, "administracao"),
	e("settings-main", "Definições", "/settings", Settings, "administracao", {
		visibleInSidebar: false,
		menuKey: "settings"
	}),
	e("profile", "Perfil", "/dashboard/profile", UserCheck, "administracao", { visibleInSidebar: false }),
	e("member-panel", "Painel Membro", "/dashboard/member", Users, "administracao", { visibleInSidebar: false }),
	e("notifications", "Notificações", "/dashboard/notifications", Bell, "administracao", { visibleInSidebar: false })
];
/** Filtro de modo (apenas fastcrm está disponível). */
function passesModeFilter(_r, _mode) {
	return true;
}
/** Get sidebar-visible entries for a specific group, filtered by installed modules & permissions */
function getSidebarItems(group, installedModuleSlugs, canAccess, mode = "fastcrm") {
	const installed = new Set(installedModuleSlugs);
	return ROUTE_MANIFEST.filter((r) => {
		if (r.group !== group) return false;
		if (!r.visibleInSidebar) return false;
		if (r.status !== "active") return false;
		if (!passesModeFilter(r, mode)) return false;
		if (r.moduleSlug && !installed.has(r.moduleSlug)) return false;
		if (r.menuKey && !canAccess(r.menuKey)) return false;
		if (!canAccess(r.key)) return false;
		return true;
	});
}
/** Get all searchable routes (for GlobalSearch / command palette) */
function getSearchableRoutes(installedModuleSlugs, canAccess, mode = "fastcrm") {
	const installed = new Set(installedModuleSlugs);
	return ROUTE_MANIFEST.filter((r) => {
		if (!r.visibleInSearch) return false;
		if (r.status !== "active") return false;
		if (!passesModeFilter(r, mode)) return false;
		if (r.moduleSlug && !installed.has(r.moduleSlug)) return false;
		if (r.menuKey && !canAccess(r.menuKey)) return false;
		if (!canAccess(r.key)) return false;
		return true;
	});
}
/** Build sidebar sections with group metadata, hiding empty groups */
function buildSidebarSections(installedModuleSlugs, canAccess, mode = "fastcrm") {
	return NAV_GROUPS.map((g) => ({
		...g,
		items: getSidebarItems(g.key, installedModuleSlugs, canAccess, mode)
	})).filter((g) => g.items.length > 0);
}
var MEGA_GROUPS = [
	{
		key: "inicio",
		label: "Início",
		icon: LayoutDashboard,
		navGroups: ["inicio"],
		description: "Visão geral, alertas e produtividade diária."
	},
	{
		key: "comercial",
		label: "Comercial",
		icon: Users,
		navGroups: [
			"comercial-crm",
			"comercial-pipeline",
			"comercial-prospecting",
			"performance"
		],
		description: "Leads, contactos, pipeline, propostas e gestão de equipa comercial."
	},
	{
		key: "marketing",
		label: "Marketing",
		icon: Megaphone,
		navGroups: ["marketing"],
		description: "Campanhas, funis, landing pages, SEO e geração de procura."
	},
	{
		key: "comunicacao",
		label: "Comunicação",
		icon: Radio,
		navGroups: ["comunicacao", "agenda"],
		description: "Inbox unificada, WhatsApp, voz, agenda e seguimentos."
	},
	{
		key: "vendas-financeiro",
		label: "Vendas & Financeiro",
		icon: Receipt,
		navGroups: ["vendas"],
		description: "Faturação, pagamentos, cobranças, produtos e relatórios financeiros."
	},
	{
		key: "compras-logistica",
		label: "Compras & Logística",
		icon: ShoppingCart,
		navGroups: ["compras", "operacoes"],
		description: "Fornecedores, ordens de compra, receção, stock e operações internas."
	},
	{
		key: "loja-marketplace",
		label: "Loja & Marketplace",
		icon: Store,
		navGroups: [
			"loja-online",
			"marketplace-c2c",
			"portal-b2b"
		],
		description: "Loja online B2C, marketplace C2C, lives e portal B2B."
	},
	{
		key: "suporte",
		label: "Suporte",
		icon: Headphones,
		navGroups: ["suporte"],
		description: "Helpdesk, tickets, SLAs e base de conhecimento."
	},
	{
		key: "rh",
		label: "Recursos Humanos",
		icon: UserCheck,
		navGroups: ["rh"],
		description: "Funcionários, recrutamento, ponto, ausências e desempenho."
	},
	{
		key: "seguranca",
		label: "Segurança",
		icon: Shield,
		navGroups: ["seguranca"],
		description: "Operações de segurança, contratos, equipamentos e manutenção."
	},
	{
		key: "inteligencia",
		label: "Inteligência & IA",
		icon: Brain,
		navGroups: ["ai-strategy", "inteligencia"],
		description: "Copilotos, agentes IA, briefings executivos e analítica avançada."
	},
	{
		key: "administracao",
		label: "Administração",
		icon: Settings,
		navGroups: ["administracao"],
		description: "Workspace, equipa, permissões, integrações, faturação e super-admin."
	}
];
/** Build mega-group sidebar sections */
function buildMegaGroupSections(installedModuleSlugs, canAccess) {
	const allSections = buildSidebarSections(installedModuleSlugs, canAccess);
	return MEGA_GROUPS.map((mg) => ({
		...mg,
		sections: allSections.filter((s) => mg.navGroups.includes(s.key))
	})).filter((mg) => mg.sections.some((s) => s.items.length > 0));
}
var PRODUTOS_KEYS = [
	"products",
	"products-ocr",
	"products-ocr-drafts",
	"ai-commerce",
	"bundles",
	"composite-products",
	"stock-valuation",
	"stock-counts"
];
var RELATORIOS_KEYS = [
	"reports",
	"reports-financial",
	"reports-group",
	"kpis",
	"daily-brief",
	"revenue-flight-control",
	"exec-command"
];
var VERTICAIS_KEYS = [
	"imo-ai",
	"student-journey",
	"growth-intelligence",
	"metodo-vision",
	"credit",
	"community"
];
var TOP_LEVEL_GROUPS = [
	{
		key: "inicio",
		label: "Início",
		icon: LayoutDashboard,
		order: 1,
		navGroups: ["inicio"]
	},
	{
		key: "clientes",
		label: "Clientes",
		icon: Users,
		order: 2,
		navGroups: ["comercial-crm", "comercial-pipeline"]
	},
	{
		key: "prospeccao",
		label: "Prospeção",
		icon: UserPlus,
		order: 2.5,
		navGroups: ["comercial-prospecting"]
	},
	{
		key: "vendas",
		label: "Vendas",
		icon: Receipt,
		order: 3,
		navGroups: ["vendas"],
		excludeRouteKeys: [
			...PRODUTOS_KEYS,
			...RELATORIOS_KEYS,
			"strategy"
		]
	},
	{
		key: "produtos",
		label: "Produtos",
		icon: Package,
		order: 4,
		navGroups: [],
		includeRouteKeys: PRODUTOS_KEYS
	},
	{
		key: "comunicacao",
		label: "Comunicação",
		icon: Radio,
		order: 5,
		navGroups: [
			"comunicacao",
			"agenda",
			"marketing"
		]
	},
	{
		key: "operacoes",
		label: "Operações",
		icon: ClipboardList,
		order: 6,
		navGroups: [
			"operacoes",
			"suporte",
			"compras",
			"rh",
			"performance"
		],
		excludeRouteKeys: VERTICAIS_KEYS
	},
	{
		key: "relatorios",
		label: "Relatórios",
		icon: ChartColumn,
		order: 7,
		navGroups: [],
		includeRouteKeys: RELATORIOS_KEYS
	},
	{
		key: "aplicacoes",
		label: "Aplicações",
		icon: Puzzle,
		order: 8,
		navGroups: [
			"loja-online",
			"marketplace-c2c",
			"portal-b2b",
			"seguranca",
			"inteligencia",
			"ai-strategy"
		],
		includeRouteKeys: VERTICAIS_KEYS,
		excludeRouteKeys: [
			"daily-brief",
			"revenue-flight-control",
			"exec-command"
		]
	},
	{
		key: "definicoes",
		label: "Definições",
		icon: Settings,
		order: 9,
		navGroups: ["administracao"]
	}
];
/**
* Constrói secções top-level (9 grupos IX) para a sidebar.
* Cada grupo devolve os seus itens já filtrados por permissões, módulos e modo,
* e opcionalmente as sub-secções internas (para renderizar sub-headers quando útil).
*/
function buildTopLevelSections(installedModuleSlugs, canAccess, mode = "fastcrm") {
	const allSections = buildSidebarSections(installedModuleSlugs, canAccess, mode);
	const byGroup = new Map(allSections.map((s) => [s.key, s]));
	const installed = new Set(installedModuleSlugs);
	const passes = (r) => {
		if (!r.visibleInSidebar) return false;
		if (r.status !== "active") return false;
		if (r.moduleSlug && !installed.has(r.moduleSlug)) return false;
		if (r.menuKey && !canAccess(r.menuKey)) return false;
		if (!canAccess(r.key)) return false;
		return true;
	};
	const byKey = new Map(ROUTE_MANIFEST.map((r) => [r.key, r]));
	return TOP_LEVEL_GROUPS.map((tg) => {
		const exclude = new Set(tg.excludeRouteKeys ?? []);
		const subSections = tg.navGroups.map((ng) => byGroup.get(ng)).filter((s) => !!s).map((s) => ({
			...s,
			items: s.items.filter((i) => !exclude.has(i.key))
		})).filter((s) => s.items.length > 0);
		const extraItems = (tg.includeRouteKeys ?? []).map((k) => byKey.get(k)).filter((r) => !!r && passes(r) && !exclude.has(r.key));
		const items = [...subSections.flatMap((s) => s.items), ...extraItems];
		const seen = /* @__PURE__ */ new Set();
		const deduped = items.filter((i) => {
			if (seen.has(i.key)) return false;
			seen.add(i.key);
			return true;
		});
		return {
			...tg,
			items: deduped,
			subSections
		};
	}).filter((tg) => tg.items.length > 0);
}
/**
* Devolve o grupo top-level (dos 9) ao qual pertence uma RouteEntry.
* Respeita `includeRouteKeys` (prioridade), `navGroups` e `excludeRouteKeys`.
* Devolve `null` se a rota não pertencer a nenhum grupo top-level.
*/
function getTopLevelGroupForRoute(route) {
	for (const tg of TOP_LEVEL_GROUPS) if (tg.includeRouteKeys?.includes(route.key) && !tg.excludeRouteKeys?.includes(route.key)) return tg.key;
	for (const tg of TOP_LEVEL_GROUPS) {
		if (tg.excludeRouteKeys?.includes(route.key)) continue;
		if (tg.navGroups.includes(route.group)) return tg.key;
	}
	return null;
}
/** Match real page/section destinations, including query parameters and anchors. */
function isNavigationRouteActive(href, pathname, search = "", hash = "", end = false) {
	const destination = new URL(href, "https://navigation.local");
	if (!(pathname === destination.pathname || !end && destination.pathname !== "/dashboard" && pathname.startsWith(destination.pathname + "/"))) return false;
	if (destination.hash) return hash === destination.hash;
	if (destination.search) {
		const actual = new URLSearchParams(search);
		return Array.from(destination.searchParams).every(([key, value]) => actual.get(key) === value);
	}
	if (hash && ROUTE_MANIFEST.some((route) => route.href === pathname + hash)) return false;
	return true;
}
var TooltipProvider = TooltipProvider$1;
var Tooltip = Tooltip$1;
var TooltipTrigger = TooltipTrigger$1;
var TooltipContent = import_react.forwardRef(({ className, sideOffset = 4, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent$1, {
	ref,
	sideOffset,
	className: cn("z-50 overflow-hidden rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2", className),
	...props
}));
TooltipContent.displayName = TooltipContent$1.displayName;
var Avatar = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar$1, {
	ref,
	className: cn("relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full", className),
	...props
}));
Avatar.displayName = Avatar$1.displayName;
var AvatarImage = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarImage$1, {
	ref,
	className: cn("aspect-square h-full w-full", className),
	...props
}));
AvatarImage.displayName = AvatarImage$1.displayName;
var AvatarFallback = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarFallback$1, {
	ref,
	className: cn("flex h-full w-full items-center justify-center rounded-full bg-muted", className),
	...props
}));
AvatarFallback.displayName = AvatarFallback$1.displayName;
var DropdownMenu = DropdownMenu$1;
var DropdownMenuTrigger = DropdownMenuTrigger$1;
var DropdownMenuSubTrigger = import_react.forwardRef(({ className, inset, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuSubTrigger$1, {
	ref,
	className: cn("flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-hidden data-[state=open]:bg-accent focus:bg-accent", inset && "pl-8", className),
	...props,
	children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "ml-auto h-4 w-4" })]
}));
DropdownMenuSubTrigger.displayName = DropdownMenuSubTrigger$1.displayName;
var DropdownMenuSubContent = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSubContent$1, {
	ref,
	className: cn("z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2", className),
	...props
}));
DropdownMenuSubContent.displayName = DropdownMenuSubContent$1.displayName;
var DropdownMenuContent = import_react.forwardRef(({ className, sideOffset = 4, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuPortal, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuContent$1, {
	ref,
	sideOffset,
	className: cn("z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2", className),
	...props
}) }));
DropdownMenuContent.displayName = DropdownMenuContent$1.displayName;
var DropdownMenuItem = import_react.forwardRef(({ className, inset, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem$1, {
	ref,
	className: cn("relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-hidden transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-50 focus:bg-accent focus:text-accent-foreground", inset && "pl-8", className),
	...props
}));
DropdownMenuItem.displayName = DropdownMenuItem$1.displayName;
var DropdownMenuCheckboxItem = import_react.forwardRef(({ className, children, checked, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuCheckboxItem$1, {
	ref,
	className: cn("relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-hidden transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-50 focus:bg-accent focus:text-accent-foreground", className),
	checked,
	...props,
	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItemIndicator, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4" }) })
	}), children]
}));
DropdownMenuCheckboxItem.displayName = DropdownMenuCheckboxItem$1.displayName;
var DropdownMenuRadioItem = import_react.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuRadioItem$1, {
	ref,
	className: cn("relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-hidden transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-50 focus:bg-accent focus:text-accent-foreground", className),
	...props,
	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItemIndicator, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, { className: "h-2 w-2 fill-current" }) })
	}), children]
}));
DropdownMenuRadioItem.displayName = DropdownMenuRadioItem$1.displayName;
var DropdownMenuLabel = import_react.forwardRef(({ className, inset, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel$1, {
	ref,
	className: cn("px-2 py-1.5 text-sm font-semibold", inset && "pl-8", className),
	...props
}));
DropdownMenuLabel.displayName = DropdownMenuLabel$1.displayName;
var DropdownMenuSeparator = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator$1, {
	ref,
	className: cn("-mx-1 my-1 h-px bg-muted", className),
	...props
}));
DropdownMenuSeparator.displayName = DropdownMenuSeparator$1.displayName;
var DropdownMenuShortcut = ({ className, ...props }) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("ml-auto text-xs tracking-widest opacity-60", className),
		...props
	});
};
DropdownMenuShortcut.displayName = "DropdownMenuShortcut";
function WorkspaceSwitcher({ collapsed }) {
	const { currentWorkspace, setCurrentWorkspace, createWorkspace, isSuperAdmin, ownWorkspaces, managedWorkspaces } = useWorkspace();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [dialogOpen, setDialogOpen] = (0, import_react.useState)(false);
	const [newWorkspaceName, setNewWorkspaceName] = (0, import_react.useState)("");
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [createError, setCreateError] = (0, import_react.useState)(null);
	const [search, setSearch] = (0, import_react.useState)("");
	const matches = (w) => w.name?.toLowerCase().includes(search.trim().toLowerCase());
	const filteredOwn = ownWorkspaces.filter(matches);
	const filteredManaged = managedWorkspaces.filter(matches);
	const handleCreateWorkspace = async () => {
		const name = newWorkspaceName.trim();
		if (!name) {
			setCreateError("Indica o nome do workspace.");
			return;
		}
		setCreateError(null);
		setCreating(true);
		const { error } = await createWorkspace(name);
		setCreating(false);
		if (error) {
			setCreateError(error.message);
			toast.error(error.message);
			return;
		}
		toast.success("Workspace criado!");
		setDialogOpen(false);
		setNewWorkspaceName("");
	};
	const handleSelectWorkspace = (workspace) => {
		setCurrentWorkspace(workspace);
		setOpen(false);
	};
	const renderWorkspaceItem = (workspace) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
		onClick: () => handleSelectWorkspace(workspace),
		className: "flex items-center justify-between",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-3 min-w-0",
			children: [workspace.isAgencyManaged ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-4 h-4 text-amber-500" })
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceLogo, {
				logoUrl: workspace.logo_url,
				workspaceName: workspace.name,
				size: "md"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium truncate",
					children: workspace.name
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground capitalize",
					children: workspace.isAgencyManaged ? "Gestão" : workspace.role
				})]
			})]
		}), currentWorkspace?.id === workspace.id && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4 text-primary shrink-0" })]
	}, workspace.id);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
			asChild: true,
			children: collapsed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				className: "w-full justify-center h-auto py-2 px-0 hover:bg-muted",
				children: currentWorkspace?.isAgencyManaged ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-4 h-4 text-amber-500" })
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceLogo, {
					logoUrl: currentWorkspace?.logo_url,
					workspaceName: currentWorkspace?.name,
					size: "md",
					variant: "sidebar"
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				className: "w-full justify-between h-auto py-2 px-3 hover:bg-muted",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 min-w-0",
					children: [currentWorkspace?.isAgencyManaged ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-4 h-4 text-amber-500" })
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceLogo, {
						logoUrl: currentWorkspace?.logo_url,
						workspaceName: currentWorkspace?.name,
						size: "md",
						variant: "sidebar"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-left min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-foreground truncate max-w-[150px]",
								children: currentWorkspace?.name || "Select workspace"
							}), currentWorkspace?.isAgencyManaged && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: "outline",
								className: "text-[10px] px-1.5 py-0 h-4 bg-amber-500/10 text-amber-600 border-amber-500/30",
								children: "Gestão"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground capitalize",
							children: currentWorkspace?.isAgencyManaged ? "Modo agência" : currentWorkspace?.role || "No role"
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4 text-muted-foreground shrink-0" })]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
			className: "w-72 max-h-[80vh] p-0 flex flex-col",
			align: "start",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-2 border-b border-border",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: search,
							onChange: (e) => setSearch(e.target.value),
							onKeyDown: (e) => e.stopPropagation(),
							placeholder: "Pesquisar workspace...",
							className: "h-8 pl-8 text-sm",
							"aria-label": "Pesquisar workspace"
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto max-h-[50vh] py-1",
					children: [
						filteredOwn.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel, {
							className: "text-xs text-muted-foreground font-normal",
							children: isSuperAdmin ? "Meus Workspaces" : "Workspaces"
						}), filteredOwn.map(renderWorkspaceItem)] }),
						isSuperAdmin && filteredManaged.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuLabel, {
								className: "text-xs text-muted-foreground font-normal flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3 h-3 text-amber-500" }), "Clientes (Gestão)"]
							}),
							filteredManaged.map(renderWorkspaceItem)
						] }),
						filteredOwn.length === 0 && filteredManaged.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "px-3 py-6 text-sm text-muted-foreground text-center",
							children: [
								"Sem resultados para \"",
								search,
								"\""
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-t border-border p-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
						onClick: () => setDialogOpen(true),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4 mr-2" }), "Criar workspace"]
					})
				})
			]
		})]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open: dialogOpen,
		onOpenChange: (next) => {
			setDialogOpen(next);
			if (!next) setCreateError(null);
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Criar workspace" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: "Cria um novo workspace para a tua equipa ou organização." })] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-4 py-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
							htmlFor: "workspaceName",
							children: "Nome do workspace"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							id: "workspaceName",
							placeholder: "Acme Lda.",
							value: newWorkspaceName,
							onChange: (e) => {
								setNewWorkspaceName(e.target.value);
								if (createError) setCreateError(null);
							},
							"aria-invalid": !!createError,
							"aria-describedby": createError ? "workspaceNameError" : void 0,
							onKeyDown: (e) => {
								if (e.key === "Enter" && newWorkspaceName.trim() && !creating) handleCreateWorkspace();
							}
						}),
						createError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							id: "workspaceNameError",
							className: "text-sm text-destructive",
							children: createError
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "outline",
				onClick: () => setDialogOpen(false),
				children: "Cancelar"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				onClick: handleCreateWorkspace,
				disabled: creating || !newWorkspaceName.trim(),
				children: [creating && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "mr-2 h-4 w-4 animate-spin" }), "Criar"]
			})] })
		] })
	})] });
}
var BASE_FULL = "relative flex items-center gap-3 px-3 py-2 rounded-full text-[13.5px] font-semibold transition-colors duration-150 ease-out";
var BASE_ICON = "relative flex items-center justify-center p-2 rounded-lg transition-colors";
var ACTIVE = "bg-[hsl(var(--sidebar-active-bg))] text-[hsl(var(--sidebar-active-fg))] shadow-xs";
var IDLE_SIDEBAR = "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground";
var IDLE_FOREGROUND = "text-foreground/80 hover:bg-accent hover:text-foreground";
var ICON_IDLE_SIDEBAR = "text-sidebar-foreground/70";
var ICON_IDLE_FOREGROUND = "text-foreground/70";
function SidebarNavItem({ icon: Icon, label, active = false, variant = "full", indent = false, trailing, badge, className, iconClassName, palette = "sidebar", to, onClick, style, "aria-label": ariaLabel }) {
	const idle = palette === "foreground" ? IDLE_FOREGROUND : IDLE_SIDEBAR;
	const iconIdle = palette === "foreground" ? ICON_IDLE_FOREGROUND : ICON_IDLE_SIDEBAR;
	const root = cn(variant === "icon" ? BASE_ICON : BASE_FULL, variant === "full" && indent && "pl-10", active ? ACTIVE : idle, className);
	const iconCls = cn("w-[18px] h-[18px] shrink-0 transition-colors", active ? "text-[hsl(var(--sidebar-active-fg))]" : iconIdle, iconClassName);
	const content = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
		className: iconCls,
		strokeWidth: 1.75,
		"aria-hidden": "true"
	}), variant === "full" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "flex-1 truncate text-left",
			children: label
		}),
		trailing,
		badge
	] }) : badge] });
	const a11yLabel = ariaLabel ?? (variant === "icon" ? label : void 0);
	if (to) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
		to,
		onClick,
		"aria-current": active ? "page" : void 0,
		"aria-label": a11yLabel,
		className: root,
		style,
		children: content
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick,
		"aria-current": active ? "page" : void 0,
		"aria-label": a11yLabel,
		className: cn(root, "w-full"),
		style,
		children: content
	});
}
function SidebarSectionLabel({ children, className, palette = "sidebar" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("text-[11px] font-bold uppercase tracking-[0.14em]", palette === "foreground" ? "text-muted-foreground/60" : "text-sidebar-foreground/40", className),
		children
	});
}
/**
* Menu Overrides — personalização de menus por workspace (Super Admin).
*
* Cada item da navegação (grupo top-level, sub-grupo ou rota) pode ser
* marcado como:
*   - "visible" → comportamento normal
*   - "locked"  → aparece com cadeado, sem navegação
*   - "hidden"  → não aparece na sidebar nem na pesquisa global
*
* Herança: rota > sub-grupo (NavGroup) > grupo top-level > predefinido.
*/
/** Definições indispensáveis para quem administra o workspace ativo. */
var WORKSPACE_SETTINGS_ROUTE_KEYS = /* @__PURE__ */ new Set(["settings-main", "settings-workspace"]);
function canAccessHiddenWorkspaceSettings(routeKey, canManageWorkspace) {
	return canManageWorkspace && WORKSPACE_SETTINGS_ROUTE_KEYS.has(routeKey);
}
var composite = (type, key) => `${type}:${key}`;
function buildOverrideMap(overrides) {
	const map = {};
	for (const o of overrides) map[composite(o.item_type, o.item_key)] = o.visibility;
	return map;
}
function getOverride(map, type, key) {
	return map[composite(type, key)];
}
var routeByKey = new Map(ROUTE_MANIFEST.map((r) => [r.key, r]));
/**
* Resolve a visibilidade efectiva de uma rota, aplicando a herança
* rota → sub-grupo → grupo top-level.
*/
function resolveRouteVisibility(map, route) {
	const entry = typeof route === "string" ? routeByKey.get(route) : route;
	if (!entry) return "visible";
	const own = getOverride(map, "route", entry.key);
	if (own) return own;
	const navGroup = getOverride(map, "nav_group", entry.group);
	if (navGroup) return navGroup;
	const top = getTopLevelGroupForRoute(entry);
	if (top) {
		const topState = getOverride(map, "top_group", top);
		if (topState) return topState;
	}
	return "visible";
}
/** Estado efectivo de um sub-grupo (NavGroup), herdando do grupo top-level. */
function resolveNavGroupVisibility(map, navGroup) {
	const own = getOverride(map, "nav_group", navGroup);
	if (own) return own;
	const top = TOP_LEVEL_GROUPS.find((tg) => tg.navGroups.includes(navGroup));
	if (top) {
		const topState = getOverride(map, "top_group", top.key);
		if (topState) return topState;
	}
	return "visible";
}
function resolveTopGroupVisibility(map, topGroup) {
	return getOverride(map, "top_group", topGroup) ?? "visible";
}
/**
* Rotas de administração global (backoffice do FastCRM). Um super admin nunca
* pode perder o acesso a estas rotas por causa de overrides de menu de uma
* workspace específica.
*/
var GLOBAL_ADMIN_ROUTE_KEYS = /* @__PURE__ */ new Set(["n"]);
function isGlobalAdminRoute(route) {
	if (!route) return false;
	if (typeof route === "string") {
		if (GLOBAL_ADMIN_ROUTE_KEYS.has(route)) return true;
		return isGlobalAdminPath(route);
	}
	return GLOBAL_ADMIN_ROUTE_KEYS.has(route.key) || isGlobalAdminPath(route.href);
}
function isGlobalAdminPath(pathname) {
	if (!pathname) return false;
	const base = pathname.split("?")[0];
	return base === "/n" || base === "/n-v2" || base.startsWith("/n/") || base.startsWith("/n-v2/");
}
var KEY$1 = "workspace-menu-overrides";
async function fetchOverrides(workspaceId) {
	const { data, error } = await supabase$1.from("workspace_menu_overrides").select("item_type, item_key, visibility").eq("workspace_id", workspaceId);
	if (error) throw error;
	return data ?? [];
}
/** Overrides da workspace activa — consumido pelas sidebars e pesquisa global. */
function useMenuOverrideMap() {
	const { currentWorkspace } = useWorkspace();
	const wsId = currentWorkspace?.id;
	const queryClient = useQueryClient();
	const { data = [], isLoading, isError, error } = useQuery({
		queryKey: [KEY$1, wsId],
		enabled: !!wsId,
		staleTime: 5e3,
		refetchOnWindowFocus: true,
		queryFn: () => {
			if (!wsId) throw new Error("Workspace não selecionada");
			return fetchOverrides(wsId);
		}
	});
	(0, import_react.useEffect)(() => {
		if (!wsId) return;
		const channel = supabase$1.channel(`workspace-menu-overrides-${wsId}`).on("postgres_changes", {
			event: "*",
			schema: "public",
			table: "workspace_menu_overrides",
			filter: `workspace_id=eq.${wsId}`
		}, () => {
			queryClient.invalidateQueries({ queryKey: [KEY$1, wsId] });
		}).subscribe();
		return () => {
			supabase$1.removeChannel(channel);
		};
	}, [wsId, queryClient]);
	return {
		map: (0, import_react.useMemo)(() => buildOverrideMap(data), [data]),
		isLoading,
		isReady: !!wsId && !isLoading && !isError,
		error: error instanceof Error ? error : null
	};
}
function IXThemeSwitcher() {
	const { theme, setTheme } = j();
	const [mounted, setMounted] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setMounted(true), []);
	const current = theme ?? "system";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex items-center gap-1 p-1 rounded-full bg-sidebar-accent/60 border border-sidebar-border",
		children: [
			{
				key: "light",
				icon: Sun,
				label: "Tema claro"
			},
			{
				key: "system",
				icon: Monitor,
				label: "Tema do sistema"
			},
			{
				key: "dark",
				icon: Moon,
				label: "Tema escuro"
			}
		].map((opt) => {
			const Icon = opt.icon;
			const active = mounted && current === opt.key;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"aria-label": opt.label,
				"aria-pressed": active,
				onClick: () => setTheme(opt.key),
				className: cn("flex-1 flex items-center justify-center h-7 rounded-full transition-colors", active ? "bg-background text-sidebar-foreground shadow-xs" : "text-sidebar-foreground/55 hover:text-sidebar-foreground"),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
					className: "w-3.5 h-3.5",
					strokeWidth: 1.75
				})
			}, opt.key);
		})
	});
}
var ageStyles = {
	young: {
		iconSize: "w-4 h-4",
		textSize: "text-sm",
		itemHeight: "py-2",
		animationsEnabled: true,
		collapsibleGroups: true
	},
	standard: {
		iconSize: "w-4 h-4",
		textSize: "text-sm",
		itemHeight: "py-2",
		animationsEnabled: true,
		collapsibleGroups: true
	},
	senior: {
		iconSize: "w-5 h-5",
		textSize: "text-base",
		itemHeight: "py-2.5",
		animationsEnabled: false,
		collapsibleGroups: false
	}
};
function SidebarBadge({ count, animate }) {
	if (count <= 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold", "bg-sidebar-primary text-sidebar-primary-foreground", animate && count > 5 && "animate-pulse"),
		children: count > 99 ? "99+" : count
	});
}
function ItemTag$1({ isPro, isBeta }) {
	if (isPro) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
		variant: "outline",
		className: "ml-auto h-4 px-1.5 text-[10px] font-semibold border-amber-500/40 text-amber-500",
		children: "Pro"
	});
	if (isBeta) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
		variant: "outline",
		className: "ml-auto h-4 px-1.5 text-[10px] font-semibold border-blue-400/40 text-blue-400",
		children: "Beta"
	});
	return null;
}
function AdaptiveSidebar({ open, onClose, onOpen }) {
	const location = useLocation$1();
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const { collapsed, toggleCollapse } = useSidebarCollapse();
	const { ageGroup, salesFunction, realSalesFunction, isOverridden, setSalesFunctionOverride, clearOverride } = useAdaptiveDashboard();
	const badges = useSidebarBadges();
	const { installedModuleIds } = useWorkspaceModules();
	const { data: storeSettings } = useStoreSettings();
	const { canAccessMenu } = useMenuPermissions();
	const canManageWorkspace = useCapability("workspace.manage");
	const { mode } = useAppMode();
	const sidebarRef = (0, import_react.useRef)(null);
	const [menuFilter, setMenuFilter] = (0, import_react.useState)("");
	const style = ageStyles[ageGroup];
	const isSenior = ageGroup === "senior";
	const isCollapsed = !isSenior && collapsed && !open;
	const rawTopSections = (0, import_react.useMemo)(() => buildTopLevelSections(installedModuleIds, (key) => canAccessMenu(key) || canAccessHiddenWorkspaceSettings(key, canManageWorkspace), mode), [
		installedModuleIds,
		canAccessMenu,
		canManageWorkspace,
		salesFunction,
		mode
	]);
	const { map: menuOverrideMap, isReady: menuOverridesReady } = useMenuOverrideMap();
	const { isSuperAdmin } = useUserRole();
	const isForcedVisible = (item) => isSuperAdmin && isGlobalAdminRoute(item) || canAccessHiddenWorkspaceSettings(item.key, canManageWorkspace);
	const lockedKeys = (0, import_react.useMemo)(() => {
		const s = /* @__PURE__ */ new Set();
		for (const tg of rawTopSections) for (const item of tg.items) if (resolveRouteVisibility(menuOverrideMap, item) === "locked") s.add(item.key);
		return s;
	}, [rawTopSections, menuOverrideMap]);
	const topSections = (0, import_react.useMemo)(() => {
		if (!menuOverridesReady) return [];
		const keep = (item) => isForcedVisible(item) || resolveRouteVisibility(menuOverrideMap, item) !== "hidden";
		const hasForced = (items) => items.some(isForcedVisible);
		return rawTopSections.filter((tg) => resolveTopGroupVisibility(menuOverrideMap, tg.key) !== "hidden" || hasForced(tg.items) || tg.subSections.some((s) => hasForced(s.items))).map((tg) => ({
			...tg,
			items: tg.items.filter(keep),
			subSections: tg.subSections.filter((s) => resolveNavGroupVisibility(menuOverrideMap, s.key) !== "hidden" || hasForced(s.items)).map((s) => ({
				...s,
				items: s.items.filter(keep)
			})).filter((s) => s.items.length > 0)
		})).filter((tg) => tg.items.length > 0 || tg.subSections.length > 0);
	}, [
		rawTopSections,
		menuOverrideMap,
		menuOverridesReady,
		isSuperAdmin
	]);
	const filteredTopSections = (0, import_react.useMemo)(() => {
		if (!menuFilter.trim()) return topSections;
		const q = menuFilter.toLowerCase();
		return topSections.map((tg) => {
			const items = tg.items.filter((i) => i.label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(q)));
			const subSections = tg.subSections.map((s) => ({
				...s,
				items: s.items.filter((i) => i.label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(q)))
			})).filter((s) => s.items.length > 0);
			return {
				...tg,
				items,
				subSections
			};
		}).filter((tg) => tg.items.length > 0 || tg.subSections.length > 0);
	}, [topSections, menuFilter]);
	const [openGroups, setOpenGroups] = (0, import_react.useState)({});
	const isActive = (0, import_react.useCallback)((href, end) => {
		return isNavigationRouteActive(href, location.pathname, location.search, location.hash, end);
	}, [
		location.pathname,
		location.search,
		location.hash
	]);
	const activeTopSectionKey = topSections.find((section) => section.items.some((item) => isActive(item.href, item.end)))?.key;
	(0, import_react.useEffect)(() => {
		if (activeTopSectionKey) setOpenGroups((previous) => previous[activeTopSectionKey] ? previous : {
			...previous,
			[activeTopSectionKey]: true
		});
	}, [
		location.pathname,
		location.search,
		location.hash,
		activeTopSectionKey
	]);
	const sectionHasActive = (0, import_react.useCallback)((items) => items.some((i) => isActive(i.href, i.end)), [isActive]);
	(0, import_react.useCallback)((key, _items) => {
		if (!style.collapsibleGroups) return true;
		if (openGroups[key] !== void 0) return openGroups[key];
		return true;
	}, [openGroups, style.collapsibleGroups]);
	const toggleGroup = (0, import_react.useCallback)((name) => {
		setOpenGroups((prev) => ({
			...prev,
			[name]: !prev[name]
		}));
	}, []);
	const getBadge = (0, import_react.useCallback)((badgeKey) => {
		if (!badgeKey) return 0;
		if (badgeKey === "new_leads") return badges.pendingLeads;
		if (badgeKey === "pending_decisions") return badges.pendingDecisions;
		if (badgeKey === "activities_today") return badges.activitiesToday;
		if (badgeKey === "overdue_followups") return badges.overdueFollowups;
		return 0;
	}, [badges]);
	(0, import_react.useEffect)(() => {
		const el = sidebarRef.current;
		if (!el) return;
		let startX = 0;
		const onStart = (e) => {
			startX = e.touches[0].clientX;
		};
		const onEnd = (e) => {
			const delta = e.changedTouches[0].clientX - startX;
			if (open && delta < -50) onClose();
		};
		el.addEventListener("touchstart", onStart, { passive: true });
		el.addEventListener("touchend", onEnd, { passive: true });
		return () => {
			el.removeEventListener("touchstart", onStart);
			el.removeEventListener("touchend", onEnd);
		};
	}, [open, onClose]);
	(0, import_react.useEffect)(() => {
		let edgeX = -1;
		const onStart = (e) => {
			edgeX = !open && e.touches[0].clientX < 20 ? e.touches[0].clientX : -1;
		};
		const onEnd = (e) => {
			if (edgeX >= 0 && e.changedTouches[0].clientX - edgeX > 50 && onOpen) onOpen();
		};
		document.addEventListener("touchstart", onStart, { passive: true });
		document.addEventListener("touchend", onEnd, { passive: true });
		return () => {
			document.removeEventListener("touchstart", onStart);
			document.removeEventListener("touchend", onEnd);
		};
	}, [open, onOpen]);
	(0, import_react.useEffect)(() => {
		if (isSenior) return;
		const handler = (e) => {
			if ((e.metaKey || e.ctrlKey) && e.key === "b") {
				e.preventDefault();
				toggleCollapse();
			}
		};
		document.addEventListener("keydown", handler);
		return () => document.removeEventListener("keydown", handler);
	}, [toggleCollapse, isSenior]);
	const userName = user?.user_metadata?.["full_name"] || user?.email?.split("@")[0] || "Utilizador";
	const userInitials = userName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
	const roleLabelMap = {
		vendedor: "Vendedor",
		gestor: "Gestor de Vendas",
		diretor: "Diretor Comercial",
		ceo: "CEO / Founder"
	};
	const workspaceName = storeSettings?.store_name || currentWorkspace?.name || "Workspace";
	const logoUrl = storeSettings?.logo_url;
	const renderLink = (item, indent = false) => {
		const active = isActive(item.href, item.end);
		const badgeCount = getBadge(item.badgeKey);
		const hasTag = item.isPro || item.isBeta;
		if (lockedKeys.has(item.key)) {
			const ItemIcon = item.icon;
			const lockedNode = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"aria-disabled": "true",
				title: `${item.label} — indisponível nesta workspace`,
				className: cn("flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] text-sidebar-foreground/40 cursor-not-allowed select-none", indent && !isCollapsed && "ml-3", isCollapsed && "justify-center px-0"),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItemIcon, {
						className: "w-[18px] h-[18px] shrink-0",
						strokeWidth: 1.75
					}),
					!isCollapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "flex-1 truncate",
						children: item.label
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5 shrink-0" })
				]
			}, item.key);
			if (!isCollapsed) return lockedNode;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
				asChild: true,
				children: lockedNode
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TooltipContent, {
				side: "right",
				children: [item.label, " — indisponível"]
			})] }, item.key);
		}
		if (isCollapsed) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarNavItem, {
				to: item.href,
				onClick: onClose,
				active,
				icon: item.icon,
				label: item.label,
				variant: "icon",
				badge: badgeCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sidebar-primary px-1 text-[10px] font-bold text-sidebar-primary-foreground",
					children: badgeCount > 99 ? "99+" : badgeCount
				}) : void 0
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TooltipContent, {
			side: "right",
			children: [
				item.label,
				item.isPro && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ml-1 text-amber-400 text-[10px]",
					children: "Pro"
				}),
				item.isBeta && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ml-1 text-blue-400 text-[10px]",
					children: "Beta"
				})
			]
		})] }, item.key);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarNavItem, {
			to: item.href,
			onClick: onClose,
			active,
			icon: item.icon,
			label: item.label,
			indent,
			trailing: hasTag && !badgeCount ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItemTag$1, {
				isPro: item.isPro,
				isBeta: item.isBeta
			}) : null,
			badge: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarBadge, {
				count: badgeCount,
				animate: style.animationsEnabled
			})
		}, item.key);
	};
	const renderTopSection = (section, idx) => {
		const hasActive = sectionHasActive(section.items);
		const SectionIcon = section.icon;
		if (isCollapsed) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [idx > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "my-2 mx-2 border-t border-sidebar-border" }), section.items.map((item) => renderLink(item))] }, section.key);
		const showSubHeaders = section.subSections.length > 1;
		const groupOpen = style.collapsibleGroups ? openGroups[section.key] !== void 0 ? openGroups[section.key] : hasActive || section.key === "inicio" : true;
		const subKeys = new Set(section.subSections.flatMap((s) => s.items.map((i) => i.key)));
		const looseItems = section.items.filter((i) => !subKeys.has(i.key));
		const bodyContent = showSubHeaders ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2 mt-0.5",
			children: [section.subSections.map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "group",
				"aria-label": sub.label,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "px-3 pt-1.5 pb-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarSectionLabel, { children: sub.label })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-1",
					children: sub.items.map((item) => renderLink(item, true))
				})]
			}, sub.key)), looseItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "group",
				"aria-label": "Outras aplicações",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "px-3 pt-1.5 pb-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarSectionLabel, { children: "Outras" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-1",
					children: looseItems.map((item) => renderLink(item, true))
				})]
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-1 mt-0.5",
			children: section.items.map((item) => renderLink(item, true))
		});
		if (!style.collapsibleGroups) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: cn(idx > 0 && "mt-3"),
			role: "group",
			"aria-label": section.label,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-3 pb-1 pt-1 flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionIcon, {
					className: "w-[16px] h-[16px] shrink-0 text-sidebar-foreground/60",
					strokeWidth: 1.75
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarSectionLabel, { children: section.label })]
			}), bodyContent]
		}, section.key);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Collapsible, {
			open: groupOpen,
			onOpenChange: () => toggleGroup(section.key),
			className: cn(idx > 0 && "mt-1"),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "group",
				"aria-label": section.label,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CollapsibleTrigger, {
					className: "w-full",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: cn("flex items-center gap-3 px-3 py-2 rounded-lg text-[13.5px] font-semibold cursor-pointer transition-colors", hasActive ? "bg-sidebar-accent text-sidebar-primary" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionIcon, {
								className: cn("w-[18px] h-[18px] shrink-0", hasActive && "text-sidebar-primary"),
								strokeWidth: 1.75
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex-1 text-left truncate",
								children: section.label
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: cn("w-3.5 h-3.5 text-sidebar-foreground/30 transition-transform duration-200", groupOpen && "rotate-90") })
						]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CollapsibleContent, { children: bodyContent })]
			})
		}, section.key);
	};
	const createActions = [
		{
			label: "Lead",
			group: "Comercial",
			routeKey: "leads"
		},
		{
			label: "Contacto",
			group: "Comercial",
			routeKey: "contacts"
		},
		{
			label: "Empresa",
			group: "Comercial",
			routeKey: "companies"
		},
		{
			label: "Oportunidade",
			group: "Comercial",
			routeKey: "opportunities"
		},
		{
			label: "Proposta",
			group: "Venda",
			routeKey: "proposals"
		},
		{
			label: "Nota de encomenda",
			group: "Venda",
			routeKey: "order-notes"
		},
		{
			label: "Fatura",
			group: "Venda",
			routeKey: "invoices"
		},
		{
			label: "Pagamento",
			group: "Venda",
			routeKey: "payments"
		},
		{
			label: "Processo de cobrança",
			group: "Venda",
			routeKey: "collections"
		},
		{
			label: "Mensagem",
			group: "Comunicação",
			routeKey: "inbox"
		},
		{
			label: "Campanha email",
			group: "Comunicação",
			routeKey: "email-campaigns"
		},
		{
			label: "Sequência",
			group: "Comunicação",
			routeKey: "sequences"
		},
		{
			label: "Tarefa",
			group: "Operação",
			routeKey: "tasks"
		},
		{
			label: "Reunião",
			group: "Operação",
			routeKey: "calendar"
		},
		{
			label: "Evento",
			group: "Operação",
			routeKey: "events"
		},
		{
			label: "Ticket",
			group: "Operação",
			routeKey: "helpdesk-tickets"
		},
		{
			label: "Produto",
			group: "Produto",
			routeKey: "products"
		},
		{
			label: "Pacote",
			group: "Produto",
			routeKey: "bundles"
		},
		{
			label: "Fornecedor",
			group: "Compras",
			routeKey: "procurement-suppliers"
		},
		{
			label: "Ordem de compra",
			group: "Compras",
			routeKey: "procurement-orders"
		},
		{
			label: "RFQ",
			group: "Compras",
			routeKey: "procurement-rfqs"
		}
	];
	const availableCreateActions = (0, import_react.useMemo)(() => {
		if (!menuOverridesReady) return [];
		const byKey = new Map(ROUTE_MANIFEST.map((r) => [r.key, r]));
		const installed = new Set(installedModuleIds);
		return createActions.map((a) => {
			const r = byKey.get(a.routeKey);
			if (!r) return null;
			if (r.status !== "active") return null;
			if (r.moduleSlug && !installed.has(r.moduleSlug)) return null;
			if (r.menuKey && !canAccessMenu(r.menuKey)) return null;
			if (!canAccessMenu(r.key)) return null;
			if (resolveRouteVisibility(menuOverrideMap, r) !== "visible") return null;
			return {
				...a,
				href: r.href
			};
		}).filter((a) => !!a);
	}, [
		installedModuleIds,
		canAccessMenu,
		menuOverrideMap,
		menuOverridesReady
	]);
	const groupedCreateActions = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		availableCreateActions.forEach((a) => {
			const arr = map.get(a.group) ?? [];
			arr.push(a);
			map.set(a.group, arr);
		});
		return Array.from(map.entries());
	}, [availableCreateActions]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipProvider, {
		delayDuration: 0,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden",
			onClick: onClose
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
			ref: sidebarRef,
			role: "navigation",
			"aria-label": "Menu principal",
			className: cn("fixed inset-y-0 left-0 z-50 transform transition-all duration-200 ease-out lg:translate-x-0", "bg-sidebar border-r border-sidebar-border", isSenior ? "w-[280px]" : isCollapsed ? "w-16" : "w-[280px]", open ? "translate-x-0 w-[280px]" : "-translate-x-full", isSenior && "[&_*]:!transition-none"),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col h-full",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: cn("border-b border-sidebar-border", isCollapsed ? "px-2 py-3" : "px-4 py-4"),
						children: isCollapsed ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
							asChild: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-center",
								children: logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: logoUrl,
									alt: workspaceName,
									className: "w-8 h-8 rounded-lg object-contain"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-8 h-8 rounded-lg bg-sidebar-primary/20 flex items-center justify-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sidebar-primary font-bold text-xs",
										children: workspaceName.slice(0, 2).toUpperCase()
									})
								})
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TooltipContent, {
							side: "right",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold",
								children: workspaceName
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted-foreground",
								children: [
									userName,
									" · ",
									roleLabelMap[salesFunction]
								]
							})]
						})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [
									logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: logoUrl,
										alt: workspaceName,
										className: "w-9 h-9 rounded-lg object-contain"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-9 h-9 rounded-lg bg-sidebar-primary/20 flex items-center justify-center shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sidebar-primary font-bold text-sm",
											children: workspaceName.slice(0, 2).toUpperCase()
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-bold text-sidebar-foreground truncate",
											children: workspaceName
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceSwitcher, { collapsed: false })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: onClose,
										className: "lg:hidden p-1 rounded-xs hover:bg-sidebar-accent text-sidebar-foreground/50",
										"aria-label": "Fechar menu",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Avatar, {
									className: "h-7 w-7 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarImage, { src: user?.user_metadata?.["avatar_url"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarFallback, {
										className: "bg-sidebar-primary/20 text-sidebar-primary text-[10px] font-bold",
										children: userInitials
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-sidebar-foreground/80 truncate",
										children: userName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
										asChild: true,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											className: "flex items-center gap-1 text-xs text-sidebar-foreground/40 hover:text-sidebar-foreground/70 transition-colors group",
											children: [
												isOverridden && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-2.5 h-2.5 text-amber-400 shrink-0" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "truncate",
													children: roleLabelMap[salesFunction]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-2.5 h-2.5 shrink-0 opacity-50 group-hover:opacity-100" })
											]
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
										align: "start",
										className: "w-48",
										children: [[
											"vendedor",
											"gestor",
											"diretor",
											"ceo"
										].map((fn) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
											onClick: () => setSalesFunctionOverride(fn),
											className: cn(salesFunction === fn && "bg-primary/10 text-primary font-medium"),
											children: [roleLabelMap[fn], fn === realSalesFunction && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "ml-auto text-[10px] text-muted-foreground",
												children: "atual"
											})]
										}, fn)), isOverridden && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
											onClick: clearOverride,
											className: "text-muted-foreground",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5 mr-2" }), " Voltar ao perfil real"]
										})] })]
									})] })]
								})]
							})]
						})
					}),
					isOverridden && !isCollapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-4 py-1.5 border-b border-sidebar-border bg-amber-500/10",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-amber-400",
									children: "Preview"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: clearOverride,
								className: "text-[10px] font-medium text-amber-400/70 hover:text-amber-300 underline",
								children: "Sair"
							})]
						})
					}),
					!isCollapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-3 py-2 border-b border-sidebar-border",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-sidebar-foreground/30" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: menuFilter,
								onChange: (e) => setMenuFilter(e.target.value),
								placeholder: "Filtrar menu...",
								className: "w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-sidebar-accent/50 border border-sidebar-border text-sidebar-foreground placeholder:text-sidebar-foreground/30 focus:outline-hidden focus:ring-1 focus:ring-sidebar-primary/50"
							})]
						})
					}),
					!isCollapsed && availableCreateActions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-3 pt-2 pb-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
							asChild: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sidebar-primary text-sidebar-primary-foreground px-3 py-2 text-sm font-medium hover:opacity-90 transition-opacity",
								"aria-label": "Criar novo",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
									className: "w-4 h-4",
									strokeWidth: 2
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Criar" })]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuContent, {
							align: "start",
							side: "bottom",
							className: "w-64 max-h-[70vh] overflow-y-auto",
							children: groupedCreateActions.map(([group, actions], gi) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								gi > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel, {
									className: "text-[11px] uppercase tracking-wide text-muted-foreground",
									children: group
								}),
								actions.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
									asChild: true,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
										to: a.href,
										className: "cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5 mr-2 opacity-60" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: a.label })]
									})
								}, a.routeKey))
							] }, group))
						})] })
					}),
					isCollapsed && availableCreateActions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-1 pt-2 pb-1 flex justify-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
							asChild: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "inline-flex items-center justify-center w-10 h-10 rounded-lg bg-sidebar-primary text-sidebar-primary-foreground hover:opacity-90 transition-opacity",
								"aria-label": "Criar novo",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
									className: "w-4 h-4",
									strokeWidth: 2
								})
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuContent, {
							align: "start",
							side: "right",
							className: "w-64 max-h-[70vh] overflow-y-auto",
							children: groupedCreateActions.map(([group, actions], gi) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								gi > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel, {
									className: "text-[11px] uppercase tracking-wide text-muted-foreground",
									children: group
								}),
								actions.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
									asChild: true,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
										to: a.href,
										className: "cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5 mr-2 opacity-60" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: a.label })]
									})
								}, a.routeKey))
							] }, group))
						})] })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: cn("flex-1 overflow-y-auto scrollbar-thin", isCollapsed ? "px-1 py-2" : "px-2 py-2"),
						"aria-label": "Navegação principal",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-0.5",
							children: filteredTopSections.map((section, idx) => renderTopSection(section, idx))
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: cn("border-t border-sidebar-border", isCollapsed ? "px-1 py-2" : "px-2 py-2"),
						children: [!isSenior && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hidden lg:block",
							children: isCollapsed ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
								asChild: true,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: toggleCollapse,
									className: "flex items-center justify-center w-full p-2 rounded-lg text-sidebar-foreground/40 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors",
									"aria-label": "Expandir menu",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PanelLeftOpen, { className: "w-4 h-4" })
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, {
								side: "right",
								children: "Expandir"
							})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: toggleCollapse,
								className: cn("flex items-center gap-3 w-full px-3 rounded-lg font-medium text-sidebar-foreground/40 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors", style.itemHeight, style.textSize),
								"aria-label": "Recolher menu",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PanelLeftClose, { className: cn(style.iconSize, "shrink-0") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Recolher" })]
							})
						}), !isCollapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 pt-2 border-t border-sidebar-border/60 space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openShortcutsHelp(),
									className: "w-full flex items-center justify-center gap-1.5 text-[11px] text-sidebar-foreground/55 hover:text-sidebar-foreground transition-colors rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Prima" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
											className: "inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-xs border border-sidebar-border bg-sidebar-accent text-[10px] font-semibold text-sidebar-foreground/70",
											children: "?"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "para ver os atalhos" })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IXThemeSwitcher, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[10px] leading-snug text-sidebar-foreground/40 text-center",
									children: [
										"© ",
										(/* @__PURE__ */ new Date()).getFullYear(),
										" FastCRM — Todos os direitos reservados"
									]
								})
							]
						})]
					})
				]
			})
		})] })
	});
}
var STORAGE_KEY$1 = "watidy_sidebar_favorites";
var EVENT$1 = "watidy-favorites-change";
var MAX_FAVORITES = 6;
function read$1() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY$1);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
	} catch {
		return [];
	}
}
function write$1(keys) {
	try {
		localStorage.setItem(STORAGE_KEY$1, JSON.stringify(keys));
	} catch {}
	window.dispatchEvent(new Event(EVENT$1));
}
function useSidebarFavorites() {
	const [favorites, setFavorites] = (0, import_react.useState)(read$1);
	(0, import_react.useEffect)(() => {
		const sync = () => setFavorites(read$1());
		window.addEventListener(EVENT$1, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(EVENT$1, sync);
			window.removeEventListener("storage", sync);
		};
	}, []);
	return {
		favorites,
		isFavorite: (0, import_react.useCallback)((key) => favorites.includes(key), [favorites]),
		toggleFavorite: (0, import_react.useCallback)((key) => {
			const current = read$1();
			let next;
			if (current.includes(key)) next = current.filter((k) => k !== key);
			else next = [key, ...current.filter((k) => k !== key)].slice(0, MAX_FAVORITES);
			write$1(next);
			setFavorites(next);
		}, []),
		max: MAX_FAVORITES
	};
}
var STORAGE_KEY = "watidy_sidebar_recents";
var EVENT = "watidy-recents-change";
var MAX_RECENTS = 5;
function read() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
	} catch {
		return [];
	}
}
function write(keys) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
	} catch {}
	window.dispatchEvent(new Event(EVENT));
}
/** Tracks the last MAX_RECENTS routes visited, identified by RouteEntry.key */
function useSidebarRecents() {
	const location = useLocation$1();
	const [recents, setRecents] = (0, import_react.useState)(read);
	(0, import_react.useEffect)(() => {
		const path = location.pathname;
		const search = location.search;
		const match = ROUTE_MANIFEST.find((r) => {
			const [base, qs] = r.href.split("?");
			if (qs) return path === base && search === `?${qs}`;
			if (r.end || base === "/dashboard") return path === base;
			return path === base || path.startsWith(base + "/");
		});
		if (!match) return;
		const current = read();
		const next = [match.key, ...current.filter((k) => k !== match.key)].slice(0, MAX_RECENTS);
		if (JSON.stringify(next) !== JSON.stringify(current)) {
			write(next);
			setRecents(next);
		}
	}, [location.pathname, location.search]);
	(0, import_react.useEffect)(() => {
		const sync = () => setRecents(read());
		window.addEventListener(EVENT, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(EVENT, sync);
			window.removeEventListener("storage", sync);
		};
	}, []);
	return {
		recents,
		max: MAX_RECENTS
	};
}
/**
* Rotas exclusivas do workspace dono do produto (METODOPARE).
* Estas rotas/keys ficam ocultas da sidebar/pesquisa e bloqueadas por guarda
* em qualquer outro workspace.
*/
var OWNER_WORKSPACE_SLUG = "metodopare";
var OWNER_ONLY_ROUTE_KEYS = /* @__PURE__ */ new Set(["pitch"]);
function isOwnerWorkspace(slug) {
	return (slug ?? "").toLowerCase() === OWNER_WORKSPACE_SLUG;
}
/**
* Per-department (mega-group) accent color tokens.
* HSL strings without the `hsl()` wrapper, ready for `style={{ color: `hsl(${COLOR.crm.fg})` }}`.
*
* Scoped to the sidebar — não polui o tema global.
*/
var MEGA_GROUP_COLORS = {
	inicio: {
		fg: "210 90% 45%",
		bg: "210 90% 45% / 0.10",
		border: "210 90% 45% / 0.30"
	},
	comercial: {
		fg: "260 70% 50%",
		bg: "260 70% 50% / 0.10",
		border: "260 70% 50% / 0.30"
	},
	marketing: {
		fg: "330 75% 45%",
		bg: "330 75% 45% / 0.10",
		border: "330 75% 45% / 0.30"
	},
	comunicacao: {
		fg: "190 85% 38%",
		bg: "190 85% 38% / 0.10",
		border: "190 85% 38% / 0.30"
	},
	"vendas-financeiro": {
		fg: "20 85% 48%",
		bg: "20 85% 48% / 0.10",
		border: "20 85% 48% / 0.30"
	},
	"compras-logistica": {
		fg: "35 90% 42%",
		bg: "35 90% 42% / 0.10",
		border: "35 90% 42% / 0.30"
	},
	"loja-marketplace": {
		fg: "150 70% 35%",
		bg: "150 70% 35% / 0.10",
		border: "150 70% 35% / 0.30"
	},
	suporte: {
		fg: "175 80% 32%",
		bg: "175 80% 32% / 0.10",
		border: "175 80% 32% / 0.30"
	},
	rh: {
		fg: "280 65% 50%",
		bg: "280 65% 50% / 0.10",
		border: "280 65% 50% / 0.30"
	},
	seguranca: {
		fg: "0 75% 48%",
		bg: "0 75% 48% / 0.10",
		border: "0 75% 48% / 0.30"
	},
	inteligencia: {
		fg: "240 75% 55%",
		bg: "240 75% 55% / 0.10",
		border: "240 75% 55% / 0.30"
	},
	administracao: {
		fg: "220 15% 40%",
		bg: "220 15% 40% / 0.10",
		border: "220 15% 40% / 0.30"
	}
};
function megaGroupColor(key) {
	return MEGA_GROUP_COLORS[key] || MEGA_GROUP_COLORS.inicio;
}
/** Departamentos sempre disponíveis em qualquer plano (incl. starter). */
var ALWAYS_AVAILABLE_DEPARTMENTS = ["inicio", "administracao"];
/**
* Mapping plano → departamentos incluídos.
* Cada plano herda os do tier inferior + adiciona novos.
*/
var PLAN_DEPARTMENTS = {
	starter: [
		...ALWAYS_AVAILABLE_DEPARTMENTS,
		"comercial",
		"comunicacao"
	],
	growth: [
		...ALWAYS_AVAILABLE_DEPARTMENTS,
		"comercial",
		"comunicacao",
		"marketing",
		"vendas-financeiro",
		"suporte",
		"inteligencia"
	],
	scale: [
		...ALWAYS_AVAILABLE_DEPARTMENTS,
		"comercial",
		"comunicacao",
		"marketing",
		"vendas-financeiro",
		"compras-logistica",
		"loja-marketplace",
		"suporte",
		"rh",
		"seguranca",
		"inteligencia"
	]
};
/**
* Computa o estado de visibilidade para um departamento.
* Super admin = bypass (vê tudo).
*/
function computeDepartmentVisibility(department, plan, overrides, isSuperAdmin = false) {
	const includedInPlan = PLAN_DEPARTMENTS[plan].includes(department);
	const override = overrides.find((o) => o.department_slug === department);
	if (isSuperAdmin) return {
		visible: override?.enabled !== false,
		lockedByPlan: false,
		disabledByAdmin: override?.enabled === false,
		includedInPlan: true
	};
	const lockedByPlan = !includedInPlan && override?.enabled !== true;
	const disabledByAdmin = override?.enabled === false;
	return {
		visible: includedInPlan && !disabledByAdmin,
		lockedByPlan,
		disabledByAdmin,
		includedInPlan
	};
}
/** Helper: lista de departamentos visíveis dado um plano + overrides. */
function getVisibleDepartments(plan, overrides, isSuperAdmin = false) {
	const allDepartments = [
		"inicio",
		"comercial",
		"marketing",
		"comunicacao",
		"vendas-financeiro",
		"compras-logistica",
		"loja-marketplace",
		"suporte",
		"rh",
		"seguranca",
		"inteligencia",
		"administracao"
	];
	const visible = /* @__PURE__ */ new Set();
	for (const d of allDepartments) if (computeDepartmentVisibility(d, plan, overrides, isSuperAdmin).visible) visible.add(d);
	return visible;
}
var KEY = "workspace-department-overrides";
/**
* Hook que devolve a visibilidade de cada departamento para a workspace activa,
* cruzando plano de subscrição + overrides manuais + status super admin.
*/
function useDepartmentVisibility() {
	const { currentWorkspace, isSuperAdmin } = useWorkspace();
	const { plan } = useSubscription();
	const wsId = currentWorkspace?.id;
	const { data: overrides = [], isLoading } = useQuery({
		queryKey: [KEY, wsId],
		enabled: !!wsId,
		staleTime: 6e4,
		queryFn: async () => {
			const { data, error } = await supabase$1.from("workspace_department_overrides").select("department_slug, enabled, locked_by_plan").eq("workspace_id", wsId);
			if (error) {
				console.warn("[useDepartmentVisibility] fallback to plan defaults:", error.message);
				return [];
			}
			return data ?? [];
		}
	});
	const visibleSet = (0, import_react.useMemo)(() => getVisibleDepartments(plan, overrides, isSuperAdmin), [
		plan,
		overrides,
		isSuperAdmin
	]);
	const getState = (department) => computeDepartmentVisibility(department, plan, overrides, isSuperAdmin);
	const isVisible = (department) => visibleSet.has(department);
	return {
		isLoading,
		plan,
		isSuperAdmin,
		overrides,
		visibleSet,
		isVisible,
		getState
	};
}
var STORAGE_KEY_GROUPS = "watidy.sidebar.expandedGroups";
function NavBadge({ count }) {
	if (count <= 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-sidebar-primary px-1.5 text-[10px] font-bold text-sidebar-primary-foreground",
		children: count > 99 ? "99+" : count
	});
}
function ItemTag({ isPro, isBeta }) {
	if (isPro) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
		variant: "outline",
		className: "ml-1 h-4 px-1.5 text-[10px] font-semibold border-amber-500/40 text-amber-500",
		children: "Pro"
	});
	if (isBeta) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
		variant: "outline",
		className: "ml-1 h-4 px-1.5 text-[10px] font-semibold border-blue-400/40 text-blue-400",
		children: "Beta"
	});
	return null;
}
function SidebarFooter() {
	const { theme, setTheme } = j();
	const [mounted, setMounted] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setMounted(true), []);
	const current = theme ?? "system";
	const year = (/* @__PURE__ */ new Date()).getFullYear();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "border-t border-sidebar-border px-3 pt-3 pb-3 space-y-2.5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => openShortcutsHelp(),
				className: "w-full flex items-center justify-center gap-1.5 text-[11px] text-sidebar-foreground/55 hover:text-sidebar-foreground transition-colors rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Prima" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
						className: "inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-xs border border-sidebar-border bg-sidebar-accent text-[10px] font-semibold text-sidebar-foreground/70",
						children: "?"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "para ver os atalhos" })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center gap-1 p-1 rounded-full bg-sidebar-accent/60 border border-sidebar-border",
				children: [
					{
						key: "light",
						icon: Sun,
						label: "Tema claro"
					},
					{
						key: "system",
						icon: Monitor,
						label: "Tema do sistema"
					},
					{
						key: "dark",
						icon: Moon,
						label: "Tema escuro"
					}
				].map((opt) => {
					const Icon = opt.icon;
					const active = mounted && current === opt.key;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": opt.label,
						"aria-pressed": active,
						onClick: () => setTheme(opt.key),
						className: cn("flex-1 flex items-center justify-center h-7 rounded-full transition-colors", active ? "bg-background text-sidebar-foreground shadow-xs" : "text-sidebar-foreground/55 hover:text-sidebar-foreground"),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
							className: "w-3.5 h-3.5",
							strokeWidth: 1.75
						})
					}, opt.key);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-[10px] leading-snug text-sidebar-foreground/40 text-center",
				children: [
					"© ",
					year,
					" FastCRM — Todos os direitos reservados"
				]
			})
		]
	});
}
function WatidySidebar({ open, onClose }) {
	const location = useLocation$1();
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const badges = useSidebarBadges();
	const { installedModuleIds } = useWorkspaceModules();
	const { data: storeSettings } = useStoreSettings();
	const { canAccessMenu } = useMenuPermissions();
	const { favorites, isFavorite, toggleFavorite, max: maxFav } = useSidebarFavorites();
	const { recents } = useSidebarRecents();
	const { getState: getDepartmentState } = useDepartmentVisibility();
	const { map: menuOverrideMap, isReady: menuOverridesReady } = useMenuOverrideMap();
	const megaGroupsAll = (0, import_react.useMemo)(() => buildMegaGroupSections(installedModuleIds, canAccessMenu), [installedModuleIds, canAccessMenu]);
	const isOwner = isOwnerWorkspace(currentWorkspace?.slug);
	const megaGroups = (0, import_react.useMemo)(() => {
		if (!menuOverridesReady) return [];
		return megaGroupsAll.map((mg) => ({
			...mg,
			sections: mg.sections.filter((s) => resolveNavGroupVisibility(menuOverrideMap, s.key) !== "hidden").map((s) => ({
				...s,
				items: (isOwner ? s.items : s.items.filter((it) => !OWNER_ONLY_ROUTE_KEYS.has(it.key))).filter((it) => resolveRouteVisibility(menuOverrideMap, it) !== "hidden")
			})).filter((s) => s.items.length > 0),
			_visibility: getDepartmentState(mg.key)
		})).filter((mg) => mg.sections.length > 0).filter((mg) => mg._visibility.visible || mg._visibility.lockedByPlan);
	}, [
		megaGroupsAll,
		getDepartmentState,
		isOwner,
		menuOverrideMap,
		menuOverridesReady
	]);
	const itemByKey = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const mg of megaGroups) for (const s of mg.sections) for (const i of s.items) map.set(i.key, i);
		for (const r of ROUTE_MANIFEST) if (!map.has(r.key) && menuOverridesReady && resolveRouteVisibility(menuOverrideMap, r) !== "hidden") map.set(r.key, r);
		return map;
	}, [
		megaGroups,
		menuOverrideMap,
		menuOverridesReady
	]);
	const isActive = (0, import_react.useCallback)((href, end) => {
		return isNavigationRouteActive(href, location.pathname, location.search, location.hash, end);
	}, [
		location.pathname,
		location.search,
		location.hash
	]);
	const activeMegaFromRoute = (0, import_react.useMemo)(() => {
		for (const mg of megaGroups) for (const sec of mg.sections) if (sec.items.some((i) => isActive(i.href, i.end))) return mg.key;
		return null;
	}, [megaGroups, isActive]);
	const [filter, setFilter] = (0, import_react.useState)("");
	const [expandedGroups, setExpandedGroups] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return {};
		try {
			const raw = localStorage.getItem(STORAGE_KEY_GROUPS);
			return raw ? JSON.parse(raw) : {};
		} catch {
			return {};
		}
	});
	(0, import_react.useEffect)(() => {
		localStorage.setItem(STORAGE_KEY_GROUPS, JSON.stringify(expandedGroups));
	}, [expandedGroups]);
	(0, import_react.useEffect)(() => {
		if (!activeMegaFromRoute) return;
		setExpandedGroups((p) => {
			if (activeMegaFromRoute === "inicio") return p["inicio"] ? p : {
				...p,
				inicio: true
			};
			const next = { ...p };
			for (const key of Object.keys(next)) if (key !== "inicio" && key !== activeMegaFromRoute) next[key] = false;
			next[activeMegaFromRoute] = true;
			return next;
		});
	}, [activeMegaFromRoute]);
	const toggleMega = (0, import_react.useCallback)((k) => setExpandedGroups((p) => {
		const currentlyOpen = !!p[k];
		if (k === "inicio") return {
			...p,
			[k]: !currentlyOpen
		};
		if (currentlyOpen) return {
			...p,
			[k]: false
		};
		const next = { ...p };
		for (const key of Object.keys(next)) if (key !== "inicio" && key !== k) next[key] = false;
		next[k] = true;
		return next;
	}), []);
	const isMegaOpen = (0, import_react.useCallback)((k) => {
		if (filter.trim()) return true;
		if (expandedGroups[k] !== void 0) return expandedGroups[k];
		return true;
	}, [
		expandedGroups,
		filter,
		activeMegaFromRoute
	]);
	const [openSections, setOpenSections] = (0, import_react.useState)({});
	(0, import_react.useCallback)((k) => setOpenSections((p) => ({
		...p,
		[k]: !p[k]
	})), []);
	(0, import_react.useCallback)((key, _items) => {
		if (openSections[key] !== void 0) return openSections[key];
		return true;
	}, [openSections]);
	const getBadge = (0, import_react.useCallback)((badgeKey) => {
		if (!badgeKey) return 0;
		if (badgeKey === "new_leads") return badges.pendingLeads;
		if (badgeKey === "pending_decisions") return badges.pendingDecisions;
		if (badgeKey === "activities_today") return badges.activitiesToday;
		if (badgeKey === "overdue_followups") return badges.overdueFollowups;
		return 0;
	}, [badges]);
	const megaBadge = (0, import_react.useCallback)((mgKey) => {
		const mg = megaGroups.find((m) => m.key === mgKey);
		if (!mg) return 0;
		let total = 0;
		for (const s of mg.sections) for (const i of s.items) total += getBadge(i.badgeKey);
		return total;
	}, [megaGroups, getBadge]);
	(user?.user_metadata?.["full_name"] || user?.email?.split("@")[0] || "Utilizador").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
	storeSettings?.store_name || currentWorkspace?.name;
	storeSettings?.logo_url;
	const favoriteItems = favorites.map((k) => itemByKey.get(k)).filter(Boolean);
	const recentItems = recents.map((k) => itemByKey.get(k)).filter(Boolean);
	const filterSections = (0, import_react.useCallback)((sections) => {
		if (!filter.trim()) return sections;
		const q = filter.toLowerCase();
		return sections.map((s) => ({
			...s,
			items: s.items.filter((i) => i.label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(q)))
		})).filter((s) => s.items.length > 0);
	}, [filter]);
	const renderItem = (item) => {
		const active = isActive(item.href, item.end);
		const badgeCount = getBadge(item.badgeKey);
		const hasTag = item.isPro || item.isBeta;
		const fav = isFavorite(item.key);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "group relative",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarNavItem, {
				to: item.href,
				onClick: onClose,
				active,
				icon: item.icon,
				label: item.label,
				className: "pr-8",
				trailing: hasTag && !badgeCount ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItemTag, {
					isPro: item.isPro,
					isBeta: item.isBeta
				}) : null,
				badge: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavBadge, { count: badgeCount })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: (e) => {
					e.preventDefault();
					e.stopPropagation();
					toggleFavorite(item.key);
				},
				"aria-label": fav ? "Desafixar dos favoritos" : "Fixar nos favoritos",
				className: cn("absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-xs transition-opacity", fav ? "opacity-100 text-amber-400 hover:text-amber-300" : "opacity-0 group-hover:opacity-100 text-sidebar-foreground/40 hover:text-sidebar-foreground"),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: cn("w-3 h-3", fav && "fill-current") })
			})]
		}, item.key);
	};
	const renderCompactLink = (item) => {
		const active = isActive(item.href, item.end);
		const badgeCount = getBadge(item.badgeKey);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarNavItem, {
			to: item.href,
			onClick: onClose,
			active,
			icon: item.icon,
			label: item.label,
			badge: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavBadge, { count: badgeCount })
		}, item.key);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden",
		onClick: onClose
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		role: "navigation",
		"aria-label": "Menu principal",
		className: cn("fixed inset-y-0 left-0 z-50 flex flex-col w-[288px] transform transition-transform duration-200 ease-out lg:translate-x-0", "bg-sidebar border-r border-sidebar-border", open ? "translate-x-0" : "-translate-x-full"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-3 py-3 border-b border-sidebar-border flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 min-w-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceSwitcher, { collapsed: false })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: onClose,
					className: "lg:hidden p-1 rounded-xs hover:bg-sidebar-accent text-sidebar-foreground/50",
					"aria-label": "Fechar",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-3 py-2 border-b border-sidebar-border",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-sidebar-foreground/30" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: filter,
						onChange: (e) => setFilter(e.target.value),
						placeholder: "Pesquisar...",
						className: "w-full pl-8 pr-3 py-1.5 text-xs rounded-md bg-sidebar-accent/50 border border-sidebar-border text-sidebar-foreground placeholder:text-sidebar-foreground/30 focus:outline-hidden focus:ring-1 focus:ring-sidebar-primary/50"
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				className: "flex-1 overflow-y-auto scrollbar-thin px-2 py-2 space-y-1",
				"aria-label": "Navegação",
				children: [
					favoriteItems.length > 0 && !filter && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pb-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-2.5 pb-1 flex items-center gap-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "w-3 h-3 text-amber-400 fill-current" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-bold uppercase tracking-[0.14em] text-sidebar-foreground/40",
									children: "Favoritos"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "ml-auto text-[10px] text-sidebar-foreground/30",
									children: [
										favoriteItems.length,
										"/",
										maxFav
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-0.5",
							children: favoriteItems.map((it) => renderCompactLink(it))
						})]
					}),
					megaGroups.map((mg) => {
						const color = megaGroupColor(mg.key);
						const HeaderIcon = mg.icon;
						const count = megaBadge(mg.key);
						const locked = mg._visibility?.lockedByPlan ?? false;
						const sections = filterSections(mg.sections);
						const open = isMegaOpen(mg.key);
						const isActiveRoute = activeMegaFromRoute === mg.key;
						if (filter.trim() && sections.length === 0) return null;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Collapsible, {
							open,
							onOpenChange: () => toggleMega(mg.key),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CollapsibleTrigger, {
								className: "w-full group",
								disabled: locked,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: cn("flex items-center gap-2 px-3 py-2 rounded-lg transition-colors", isActiveRoute ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/50", locked && "opacity-60 cursor-not-allowed"),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeaderIcon, {
											className: "w-[18px] h-[18px] shrink-0",
											strokeWidth: 1.75,
											style: { color: `hsl(${color.fg})` }
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "flex-1 text-left text-[13.5px] font-semibold text-sidebar-foreground truncate",
											children: mg.label
										}),
										locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3 h-3 text-sidebar-foreground/50" }) : count > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "flex h-5 min-w-5 items-center justify-center rounded-full bg-sidebar-primary px-1.5 text-[10px] font-bold text-sidebar-primary-foreground",
											children: count > 99 ? "99+" : count
										}) : null,
										!locked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: cn("w-3.5 h-3.5 text-sidebar-foreground/40 transition-transform duration-200", open && "rotate-90") })
									]
								})
							}), locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CollapsibleContent, {
								className: "overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-3 py-3 mx-2 my-1 rounded-md bg-sidebar-accent/30 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-sidebar-foreground/70",
										children: mg.description || "Departamento não incluído no seu plano actual."
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
										to: "/settings/billing",
										onClick: onClose,
										className: "block w-full text-center px-3 py-1.5 text-xs font-semibold rounded-md bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 transition-colors",
										children: "Fazer upgrade do plano"
									})]
								})
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CollapsibleContent, {
								className: "overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up",
								style: { ["--mega-fg"]: `hsl(${color.fg})` },
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "pl-2 pr-1 pb-1 pt-0.5 space-y-1",
									children: sections.map((section) => {
										const singleSection = sections.length === 1;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: singleSection ? "pt-1" : "pt-2",
											children: [!singleSection && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "px-3 pb-1",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] font-bold uppercase tracking-[0.14em] text-sidebar-foreground/35",
													children: section.label
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "space-y-0.5",
												children: section.items.map(renderItem)
											})]
										}, section.key);
									})
								})
							})]
						}, mg.key);
					}),
					recentItems.length > 0 && !filter && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-2.5 pb-1 flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3 text-sidebar-foreground/40" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-bold uppercase tracking-[0.14em] text-sidebar-foreground/40",
								children: "Recentes"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-0.5",
							children: recentItems.slice(0, 5).map((it) => renderCompactLink(it))
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidebarFooter, {})
		]
	})] });
}
function useInstalledModules() {
	const { currentWorkspace } = useWorkspace();
	const workspaceId = currentWorkspace?.id;
	const query = useQuery({
		queryKey: ["installed-modules", workspaceId],
		queryFn: async () => {
			if (!workspaceId) return {
				installations: [],
				summary: null
			};
			const { data, error } = await supabase$1.functions.invoke("module-usage-stats", { body: { workspaceId } });
			if (error) throw error;
			return data;
		},
		enabled: !!workspaceId,
		staleTime: 6e4
	});
	const installedSlugs = (query.data?.installations || []).filter((i) => i.status === "active" || i.status === "trial").map((i) => i.module?.slug).filter(Boolean);
	return {
		installations: query.data?.installations || [],
		summary: query.data?.summary || null,
		installedSlugs,
		isLoading: query.isLoading,
		isError: query.isError,
		refetch: query.refetch
	};
}
var IX_NAV_SECTIONS = [
	{
		key: "trabalho",
		label: "Trabalho",
		groups: [
			{
				key: "overview",
				label: "Visão Global",
				icon: LayoutGrid,
				href: "/dashboard",
				primaryKey: "dashboard",
				children: [
					{ key: "daily-brief" },
					{ key: "alerts" },
					{ key: "feed" },
					{ key: "productivity" }
				]
			},
			{
				key: "inbox",
				label: "Inbox",
				icon: Inbox,
				href: "/dashboard/inbox",
				primaryKey: "inbox",
				children: [
					{ key: "whatsapp-pro" },
					{ key: "telegram" },
					{ key: "voicehub" },
					{ key: "groups" },
					{ key: "templates" }
				]
			},
			{
				key: "agenda",
				label: "Agenda",
				icon: Calendar,
				href: "/dashboard/scheduling",
				primaryKey: "calendar",
				children: [
					{ key: "followups" },
					{ key: "whatsapp-scheduled" },
					{ key: "whatsapp-recurring" }
				]
			}
		]
	},
	{
		key: "vendas",
		label: "Vendas",
		groups: [
			{
				key: "pipeline",
				label: "Pipeline",
				icon: TrendingUp,
				href: "/dashboard/opportunities",
				primaryKey: "opportunities",
				children: [
					{ key: "leads" },
					{ key: "contacts" },
					{ key: "companies" },
					{ key: "gestores" },
					{ key: "renewals" },
					{ key: "lifecycle" },
					{ key: "sequences" },
					{ key: "account-brief" }
				]
			},
			{
				key: "prospeccao",
				label: "Prospeção",
				icon: UserPlus,
				href: "/dashboard/prospecting",
				children: [
					{ key: "prospecting" },
					{ key: "prospecting-instagram" },
					{ key: "prospecting-followups" },
					{ key: "professional-prosp" },
					{ key: "web-search-prosp" },
					{ key: "google-local" },
					{ key: "outreach-activity" },
					{ key: "sdr" },
					{ key: "lead-enricher" },
					{ key: "fastmatch" },
					{ key: "instagram-looter" }
				]
			},
			{
				key: "faturacao",
				label: "Faturação",
				icon: Receipt,
				href: "/dashboard/invoices",
				primaryKey: "invoices",
				children: [
					{ key: "proposals" },
					{ key: "order-notes" },
					{ key: "collections" },
					{ key: "collections-sequences" },
					{ key: "rentals" },
					{ key: "payments" },
					{ key: "imports-saft" },
					{ key: "checkout-admin" }
				]
			},
			{
				key: "catalogo",
				label: "Catálogo",
				icon: Package,
				href: "/dashboard/products",
				primaryKey: "products",
				children: [
					{ key: "products-ocr" },
					{ key: "products-ocr-drafts" },
					{ key: "ai-commerce" },
					{ key: "bundles" },
					{ key: "composite-products" },
					{ key: "stock-valuation" },
					{ key: "stock-counts" }
				]
			}
		]
	},
	{
		key: "aplicacoes",
		label: "Aplicações",
		groups: [{
			key: "loja-online",
			label: "Loja Online",
			icon: ShoppingBag,
			href: "/dashboard/store-orders",
			primaryKey: "store-orders",
			children: [
				{ key: "store-products" },
				{ key: "store-categories" },
				{ key: "store-coupons" },
				{ key: "store-reviews" },
				{ key: "store-returns" },
				{ key: "store-analytics" },
				{ key: "store-templates" },
				{ key: "store-settings" }
			]
		}, {
			key: "marketplace",
			label: "Marketplace C2C",
			icon: Store,
			href: "/dashboard/c2c",
			primaryKey: "c2c"
		}]
	},
	{
		key: "operacoes",
		label: "Operações",
		groups: [{
			key: "modulos",
			label: "Módulos",
			icon: Boxes,
			href: "/dashboard",
			children: [
				{ key: "email-campaigns" },
				{ key: "conversion-hub" },
				{ key: "funnels" },
				{ key: "landing-pages" },
				{ key: "form-studio" },
				{ key: "builder" },
				{ key: "ebooks" },
				{ key: "seo" },
				{ key: "bio-os" },
				{ key: "meta-module" },
				{ key: "sponsors" },
				{ key: "onboarding-projects" },
				{ key: "delivery-projects" },
				{ key: "service-retainers" },
				{ key: "customer-success" }
			]
		}, {
			key: "relatorios",
			label: "Relatórios",
			icon: ChartColumn,
			href: "/dashboard/reports",
			primaryKey: "reports",
			children: [
				{ key: "reports-financial" },
				{ key: "reports-group" },
				{ key: "kpis" },
				{ key: "perf-dashboard" },
				{ key: "perf-metrics" },
				{ key: "perf-leaderboard" },
				{ key: "exec-command" },
				{ key: "revenue-flight-control" }
			]
		}]
	},
	{
		key: "conta",
		label: "Conta",
		groups: [{
			key: "configuracoes",
			label: "Configurações",
			icon: Settings,
			href: "/settings",
			children: [{ key: "workspace-plan" }, { key: "plan-mgmt" }]
		}]
	}
];
var ROUTE_INDEX = ROUTE_MANIFEST.reduce((acc, r) => {
	acc[r.key] = r;
	return acc;
}, {});
function ThemeSwitcher() {
	const { theme, setTheme } = j();
	const [mounted, setMounted] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setMounted(true), []);
	const current = theme ?? "system";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "group",
		"aria-label": "Aparência",
		className: "flex items-center gap-1 p-1 rounded-full bg-sidebar-accent/60 border border-sidebar-border",
		children: [
			{
				key: "light",
				icon: Sun,
				label: "Tema claro"
			},
			{
				key: "system",
				icon: Monitor,
				label: "Tema do sistema"
			},
			{
				key: "dark",
				icon: Moon,
				label: "Tema escuro"
			}
		].map((opt) => {
			const Icon = opt.icon;
			const active = mounted && current === opt.key;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				title: opt.label,
				"aria-label": opt.label,
				"aria-pressed": active,
				onClick: () => setTheme(opt.key),
				className: cn("flex-1 flex items-center justify-center h-7 rounded-full transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring", active ? "bg-background text-sidebar-foreground shadow-xs" : "text-sidebar-foreground/55 hover:text-sidebar-foreground"),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
					className: "w-3.5 h-3.5",
					strokeWidth: 1.75
				})
			}, opt.key);
		})
	});
}
function InvoiceXpressSidebar({ open, onClose }) {
	const { pathname, search, hash } = useLocation$1();
	const navigate = useNavigate$1();
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const { data: storeSettings } = useStoreSettings();
	const { canAccessMenu } = useMenuPermissions();
	const { installedSlugs, isLoading: modulesLoading, isError: modulesError } = useInstalledModules();
	const isModuleInstalled = (slug) => modulesError || modulesLoading ? true : installedSlugs.includes(slug);
	const workspaceName = storeSettings?.store_name || currentWorkspace?.name || "Workspace";
	const logoUrl = storeSettings?.logo_url;
	const year = (/* @__PURE__ */ new Date()).getFullYear();
	const handleLogout = async () => {
		await supabase$1.auth.signOut();
		navigate("/login", { replace: true });
	};
	const { map: menuOverrideMap, isReady: menuOverridesReady } = useMenuOverrideMap();
	const canShow = (routeKey) => {
		if (!menuOverridesReady) return false;
		if (!routeKey) return true;
		const entry = ROUTE_INDEX[routeKey];
		if (!entry) return true;
		if (resolveRouteVisibility(menuOverrideMap, entry) === "hidden") return false;
		if (entry.status !== "active") return false;
		if (entry.moduleSlug && !isModuleInstalled(entry.moduleSlug)) return false;
		if (entry.menuKey && !canAccessMenu(entry.menuKey)) return false;
		return true;
	};
	const isActive = (href) => {
		if (!href) return false;
		const entry = ROUTE_MANIFEST.find((route) => route.href === href);
		return isNavigationRouteActive(href, pathname, search, hash, entry?.end);
	};
	const activeGroupKey = (0, import_react.useMemo)(() => {
		for (const section of IX_NAV_SECTIONS) for (const g of section.groups) {
			if (isActive(g.href)) return g.key;
			if (g.children?.find((c) => {
				const entry = ROUTE_INDEX[c.key];
				return entry && isActive(entry.href);
			})) return g.key;
		}
		return "overview";
	}, [
		pathname,
		search,
		hash
	]);
	const [expanded, setExpanded] = (0, import_react.useState)({});
	(0, import_react.useEffect)(() => {
		setExpanded((prev) => ({
			...prev,
			[activeGroupKey]: true
		}));
	}, [activeGroupKey]);
	const toggleGroup = (key) => setExpanded((prev) => ({
		...prev,
		[key]: !prev[key]
	}));
	const renderGroup = (group) => {
		if (!canShow(group.primaryKey)) return null;
		const Icon = group.icon;
		const primaryActive = activeGroupKey === group.key;
		const isOpen = expanded[group.key] ?? primaryActive;
		const children = (group.children ?? []).map((c) => ({
			...c,
			entry: ROUTE_INDEX[c.key]
		})).filter((c) => c.entry && canShow(c.key));
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-0.5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-stretch",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
					to: group.href,
					onClick: onClose,
					"aria-current": primaryActive ? "page" : void 0,
					className: cn("flex-1 flex items-center gap-3 pl-3 pr-2 py-2 rounded-full text-[13.5px] font-semibold transition-colors", primaryActive ? "bg-[hsl(var(--sidebar-active-bg))] text-[hsl(var(--sidebar-active-fg))] shadow-xs" : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-foreground"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
						className: cn("w-[18px] h-[18px] shrink-0", primaryActive ? "text-[hsl(var(--sidebar-active-fg))]" : "text-sidebar-foreground/70"),
						strokeWidth: 1.75
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "flex-1 truncate text-left",
						children: group.label
					})]
				}), children.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": isOpen ? "Colapsar" : "Expandir",
					"aria-expanded": isOpen,
					onClick: () => toggleGroup(group.key),
					className: "ml-1 w-7 flex items-center justify-center rounded-full text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground",
					children: isOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
						className: "w-4 h-4",
						strokeWidth: 2
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
						className: "w-4 h-4",
						strokeWidth: 2
					})
				})]
			}), isOpen && children.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ml-4 pl-4 border-l border-sidebar-border/60 space-y-0.5 py-1",
				children: children.map((c) => {
					const entry = c.entry;
					if (!entry) return null;
					const active = isActive(entry.href);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
						to: entry.href,
						onClick: onClose,
						"aria-current": active ? "page" : void 0,
						className: cn("block px-3 py-1.5 rounded-md text-[12.5px] font-medium transition-colors truncate", active ? "text-[hsl(var(--sidebar-active-fg))] bg-sidebar-accent" : "text-sidebar-foreground/65 hover:text-sidebar-foreground hover:bg-sidebar-accent/60"),
						children: c.label ?? entry.label
					}, c.key);
				})
			})]
		}, group.key);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden",
		onClick: onClose
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
		role: "navigation",
		"aria-label": "Menu principal",
		className: cn("fixed inset-y-0 left-0 z-50 w-[280px] bg-sidebar border-r border-sidebar-border transform transition-transform duration-200 ease-out lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col h-full",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-4 py-4 border-b border-sidebar-border flex items-center gap-3",
					children: [
						logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: logoUrl,
							alt: workspaceName,
							className: "w-9 h-9 rounded-lg object-contain"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-9 h-9 rounded-lg bg-sidebar-primary/15 flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sidebar-primary font-bold text-sm",
								children: workspaceName.slice(0, 2).toUpperCase()
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-bold text-sidebar-foreground truncate flex-1",
							children: workspaceName
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: onClose,
							className: "lg:hidden p-1 rounded-xs hover:bg-sidebar-accent text-sidebar-foreground/50",
							"aria-label": "Fechar menu",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "px-3 py-2 border-b border-sidebar-border",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceSwitcher, { collapsed: false })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
					className: "flex-1 overflow-y-auto px-3 py-3 space-y-5",
					"aria-label": "Navegação",
					children: [IX_NAV_SECTIONS.map((section) => {
						const renderedGroups = section.groups.map((g) => renderGroup(g)).filter(Boolean);
						if (renderedGroups.length === 0) return null;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "px-3 pb-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-bold uppercase tracking-[0.14em] text-sidebar-foreground/40",
								children: section.label
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-1",
							children: renderedGroups
						})] }, section.key);
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleLogout,
							className: "w-full flex items-center gap-3 pl-3 pr-4 py-2 rounded-full text-[13.5px] font-semibold text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
								className: "w-[18px] h-[18px] shrink-0 text-sidebar-foreground/70",
								strokeWidth: 1.75
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex-1 text-left",
								children: "Terminar sessão"
							})]
						})
					}) })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-t border-sidebar-border px-3 pt-3 pb-3 space-y-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => openShortcutsHelp(),
							className: "w-full flex items-center justify-center gap-1.5 text-[11px] text-sidebar-foreground/55 hover:text-sidebar-foreground transition-colors rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Prima" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
									className: "inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-xs border border-sidebar-border bg-sidebar-accent text-[10px] font-semibold text-sidebar-foreground/70",
									children: "?"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "para ver os atalhos" })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThemeSwitcher, {}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[10px] leading-snug text-sidebar-foreground/40 text-center",
							children: [
								"© ",
								year,
								" FastCRM — Todos os direitos reservados"
							]
						})
					]
				})
			]
		})
	})] });
}
function matchesGlobalSearch(rawQuery, fields) {
	const q = normalizeSearchTerm(rawQuery);
	if (!q) return true;
	if ((fields.text ?? []).some((t) => t && normalizeSearchTerm(t).includes(q))) return true;
	const qd = phoneQueryDigits(q);
	if (!qd) return false;
	if (matchesPhoneDigits(fields.phones ?? [], qd)) return true;
	if ((fields.taxIds ?? []).some((t) => t && onlyDigits(t).includes(onlyDigits(q)))) return true;
	return false;
}
function useDebounce$1(value, delay) {
	const [debouncedValue, setDebouncedValue] = (0, import_react.useState)(value);
	(0, import_react.useEffect)(() => {
		const handler = setTimeout(() => {
			setDebouncedValue(value);
		}, delay);
		return () => {
			clearTimeout(handler);
		};
	}, [value, delay]);
	return debouncedValue;
}
/** Lê todas as linhas em blocos (a API devolve no máximo 1000 por pedido). */
var PAGE_SIZE = 1e3;
var MAX_ROWS = 1e4;
async function fetchAllPaged(fetchPage, max = MAX_ROWS) {
	const rows = [];
	let count = null;
	for (let from = 0; from < max; from += PAGE_SIZE) {
		const to = Math.min(from + PAGE_SIZE, max) - 1;
		const { data, error, count: c } = await fetchPage(from, to);
		if (error) throw error;
		if (c != null) count = c;
		const page = data ?? [];
		rows.push(...page);
		if (page.length < to - from + 1) break;
	}
	return {
		rows,
		count
	};
}
function useContacts(options) {
	const archiveState = options?.archiveState ?? "active";
	const { currentWorkspace } = useWorkspace();
	const { workspaceClient } = useWorkspaceInstance();
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const contactsQuery = useQuery({
		queryKey: [
			"contacts",
			currentWorkspace?.id,
			archiveState
		],
		queryFn: async () => {
			if (!currentWorkspace) return [];
			const build = () => {
				let request = workspaceClient.from("contacts").select("*").eq("workspace_id", currentWorkspace.id).is("deleted_at", null).order("created_at", { ascending: false }).order("id", { ascending: true });
				if (archiveState === "active") request = request.is("archived_at", null);
				else if (archiveState === "archived") request = request.not("archived_at", "is", null);
				return request;
			};
			const { rows } = await fetchAllPaged((f, t) => build().range(f, t));
			return rows;
		},
		enabled: !!currentWorkspace
	});
	const linkedContactsQuery = useQuery({
		queryKey: ["sj-linked-contacts", currentWorkspace?.id],
		queryFn: async () => {
			if (!currentWorkspace) return /* @__PURE__ */ new Set();
			const { data, error } = await workspaceClient.from("sj_profiles").select("contact_id").eq("workspace_id", currentWorkspace.id).not("contact_id", "is", null);
			if (error) throw error;
			return new Set(data.map((p) => p.contact_id));
		},
		enabled: !!currentWorkspace
	});
	const createContact = useMutation({
		mutationFn: async (data) => {
			if (!currentWorkspace || !user) throw new Error("Not authenticated");
			let resolvedCompanyId = data.company_id || null;
			let resolvedCompanyName = data.company || null;
			if (!resolvedCompanyId && data.email) {
				const emailDomain = data.email.split("@")[1]?.toLowerCase();
				if (emailDomain) {
					const { data: matchedCompany } = await workspaceClient.from("companies").select("id, name").eq("workspace_id", currentWorkspace.id).ilike("domain", emailDomain).is("deleted_at", null).limit(1).maybeSingle();
					if (matchedCompany) {
						resolvedCompanyId = matchedCompany.id;
						resolvedCompanyName = resolvedCompanyName || matchedCompany.name;
					}
				}
			}
			const { data: contact, error } = await workspaceClient.from("contacts").insert({
				workspace_id: currentWorkspace.id,
				created_by: user.id,
				name: data.name,
				email: data.email || null,
				phone: data.phone || null,
				company: resolvedCompanyName,
				company_id: resolvedCompanyId,
				is_primary_contact: data.is_primary_contact || false,
				job_title: data.job_title || null,
				notes: data.notes || null,
				tags: data.tags || [],
				tax_id: data.tax_id || null,
				linkedin_url: data.linkedin_url || null,
				facebook_url: data.facebook_url || null,
				instagram_url: data.instagram_url || null,
				twitter_url: data.twitter_url || null
			}).select().single();
			if (error) {
				if (error.code === "23505") {
					const msg = error.message || "";
					if (msg.includes("email")) throw new Error("DUPLICATE_EMAIL");
					if (msg.includes("tax_id")) throw new Error("DUPLICATE_TAX_ID");
					throw new Error("DUPLICATE_FIELD");
				}
				throw error;
			}
			return contact;
		},
		onSuccess: (data, variables) => {
			queryClient.invalidateQueries({ queryKey: ["contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["contacts-kpis", currentWorkspace?.id] });
			console.log(`[CONTACTS] Contact created: ${data.id}`);
			if (currentWorkspace) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "CONTACT.CREATED",
				entity_kind: "contact",
				entity_id: data.id,
				source_module: "crm-contacts",
				payload: {
					has_email: !!variables.email,
					has_company: !!variables.company_id,
					has_tax_id: !!variables.tax_id,
					auto_linked_company: !variables.company_id && !!data.company_id
				}
			});
			supabase$1.functions.invoke("ai-entity-tags", { body: {
				entity_type: "contact",
				entity_id: data.id,
				workspace_id: currentWorkspace?.id
			} }).catch(() => {});
			toast.success("Contacto criado com sucesso");
		},
		onError: (error) => {
			console.warn("[CONTACTS] CREATE_FAILED", error.message);
			if (error.message === "DUPLICATE_EMAIL") toast.error("Já existe um contacto com este email neste workspace.");
			else if (error.message === "DUPLICATE_TAX_ID") toast.error("Já existe um contacto com este NIF neste workspace.");
			else if (error.message === "DUPLICATE_FIELD") toast.error("Já existe um contacto com estes dados neste workspace.");
			else toast.error("Erro ao criar contacto");
		}
	});
	const updateContact = useMutation({
		mutationFn: async (input) => {
			const { id, ...data } = input;
			const updateData = { updated_by: null };
			Object.keys(data).forEach((key) => {
				const value = data[key];
				updateData[key] = value === void 0 ? null : value;
			});
			const { data: contact, error } = await workspaceClient.from("contacts").update(updateData).eq("id", id).select().single();
			if (error) {
				if (error.code === "23505") {
					const msg = error.message || "";
					if (msg.includes("email")) throw new Error("DUPLICATE_EMAIL");
					if (msg.includes("tax_id")) throw new Error("DUPLICATE_TAX_ID");
					throw new Error("DUPLICATE_FIELD");
				}
				throw error;
			}
			return contact;
		},
		onSuccess: (data, variables) => {
			queryClient.invalidateQueries({ queryKey: ["contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["contacts-kpis", currentWorkspace?.id] });
			const { id, ...changedFields } = variables;
			console.log(`[CONTACTS] Contact updated: ${id}, fields: ${Object.keys(changedFields).join(", ")}`);
			if (currentWorkspace) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "CONTACT.UPDATED",
				entity_kind: "contact",
				entity_id: id,
				source_module: "crm-contacts",
				payload: { fields_changed: Object.keys(changedFields) }
			});
			toast.success("Contacto atualizado com sucesso");
		},
		onError: (error) => {
			console.warn("[CONTACTS] UPDATE_FAILED", error.message);
			if (error.message === "DUPLICATE_EMAIL") toast.error("Já existe um contacto com este email neste workspace.");
			else if (error.message === "DUPLICATE_TAX_ID") toast.error("Já existe um contacto com este NIF neste workspace.");
			else if (error.message === "DUPLICATE_FIELD") toast.error("Já existe um contacto com estes dados neste workspace.");
			else toast.error("Erro ao atualizar contacto");
		}
	});
	const deleteContact = useMutation({
		mutationFn: async (id) => {
			const { error } = await workspaceClient.from("contacts").update({
				deleted_at: (/* @__PURE__ */ new Date()).toISOString(),
				updated_by: user?.id
			}).eq("id", id);
			if (error) throw error;
		},
		onSuccess: (_, id) => {
			queryClient.invalidateQueries({ queryKey: ["contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["contacts-kpis", currentWorkspace?.id] });
			console.log(`[CONTACTS] Contact soft-deleted: ${id}`);
			if (currentWorkspace) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "CONTACT.DELETED",
				entity_kind: "contact",
				entity_id: id,
				source_module: "crm-contacts"
			});
		},
		onError: (error) => {
			console.warn("[CONTACTS] DELETE_FAILED", error.message);
			toast.error("Erro ao eliminar contacto");
		}
	});
	const restoreContact = useMutation({
		mutationFn: async (id) => {
			const { error } = await workspaceClient.from("contacts").update({
				deleted_at: null,
				updated_by: user?.id
			}).eq("id", id);
			if (error) throw error;
		},
		onSuccess: (_, id) => {
			queryClient.invalidateQueries({ queryKey: ["contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["contacts-kpis", currentWorkspace?.id] });
			console.log(`[CONTACTS] Contact restored: ${id}`);
			if (currentWorkspace) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "CONTACT.RESTORED",
				entity_kind: "contact",
				entity_id: id,
				source_module: "crm-contacts"
			});
			toast.success("Contacto restaurado");
		},
		onError: (error) => {
			console.warn("[CONTACTS] RESTORE_FAILED", error.message);
			toast.error("Erro ao restaurar contacto");
		}
	});
	const deleteContacts = useMutation({
		mutationFn: async (ids) => {
			const { error } = await workspaceClient.from("contacts").update({
				deleted_at: (/* @__PURE__ */ new Date()).toISOString(),
				updated_by: user?.id
			}).in("id", ids);
			if (error) throw error;
		},
		onSuccess: (_, ids) => {
			queryClient.invalidateQueries({ queryKey: ["contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["contacts-kpis", currentWorkspace?.id] });
			console.log(`[CONTACTS] Bulk deleted: ${ids.length} contacts`);
			if (currentWorkspace) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "CONTACT.BULK_DELETED",
				entity_kind: "contact",
				entity_id: ids[0],
				source_module: "crm-contacts",
				payload: { count: ids.length }
			});
		},
		onError: (error) => {
			console.warn("[CONTACTS] BULK_DELETE_FAILED", error.message);
			toast.error("Erro ao eliminar contactos");
		}
	});
	const addTagsToContacts = useMutation({
		mutationFn: async ({ ids, tags }) => {
			const { data: existingContacts, error: fetchError } = await workspaceClient.from("contacts").select("id, tags").in("id", ids);
			if (fetchError) throw fetchError;
			const updates = existingContacts?.map((contact) => {
				const currentTags = contact.tags || [];
				const mergedTags = [.../* @__PURE__ */ new Set([...currentTags, ...tags])];
				return workspaceClient.from("contacts").update({ tags: mergedTags }).eq("id", contact.id);
			}) || [];
			await Promise.all(updates);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["contacts-kpis", currentWorkspace?.id] });
		},
		onError: (error) => {
			console.error("Error adding tags:", error);
			toast.error("Erro ao adicionar etiquetas");
		}
	});
	const bulkUpdateContacts = useMutation({
		mutationFn: async ({ ids, changes }) => {
			const { error } = await workspaceClient.from("contacts").update(changes).in("id", ids);
			if (error) throw error;
		},
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({ queryKey: ["contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-contacts", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["contacts-kpis", currentWorkspace?.id] });
			console.log(`[CONTACTS] Bulk updated: ${variables.ids.length} contacts, fields: ${Object.keys(variables.changes).join(", ")}`);
			if (currentWorkspace) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "CONTACT.BULK_UPDATED",
				entity_kind: "contact",
				entity_id: variables.ids[0],
				source_module: "crm-contacts",
				payload: {
					count: variables.ids.length,
					fields_changed: Object.keys(variables.changes)
				}
			});
		},
		onError: (error) => {
			console.warn("[CONTACTS] BULK_UPDATE_FAILED", error.message);
			toast.error("Erro ao atualizar contactos em massa");
		}
	});
	return {
		contacts: contactsQuery.data || [],
		linkedContactIds: linkedContactsQuery.data,
		isLoading: contactsQuery.isLoading,
		error: contactsQuery.error,
		createContact,
		updateContact,
		deleteContact,
		restoreContact,
		deleteContacts,
		addTagsToContacts,
		bulkUpdateContacts
	};
}
function useCompanies(options) {
	const archiveState = options?.archiveState ?? "active";
	const { currentWorkspace } = useWorkspace();
	const { workspaceClient } = useWorkspaceInstance();
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const companiesQuery = useQuery({
		queryKey: [
			"companies",
			currentWorkspace?.id,
			archiveState
		],
		queryFn: async () => {
			if (!currentWorkspace) return [];
			const build = () => {
				let request = workspaceClient.from("companies").select("*").eq("workspace_id", currentWorkspace.id).is("deleted_at", null).order("created_at", { ascending: false }).order("id", { ascending: true });
				if (archiveState === "active") request = request.is("archived_at", null);
				else if (archiveState === "archived") request = request.not("archived_at", "is", null);
				return request;
			};
			const { rows } = await fetchAllPaged((f, t) => build().range(f, t));
			return rows;
		},
		enabled: !!currentWorkspace
	});
	const createCompany = useMutation({
		mutationFn: async (data) => {
			if (!currentWorkspace || !user) throw new Error("Not authenticated");
			const domainFromWebsite = data.website ? data.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "").toLowerCase() : null;
			const { data: company, error } = await workspaceClient.from("companies").insert({
				workspace_id: currentWorkspace.id,
				created_by: user.id,
				updated_by: user.id,
				name: data.name,
				tax_id: data.tax_id || null,
				client_number: data.client_number || null,
				website: data.website || null,
				domain: domainFromWebsite || null,
				industry: data.industry || null,
				size: data.size || null,
				phone: data.phone || null,
				email: data.email || null,
				address: data.address || null,
				notes: data.notes || null,
				tags: data.tags || [],
				linkedin_url: data.linkedin_url || null,
				facebook_url: data.facebook_url || null,
				instagram_url: data.instagram_url || null,
				twitter_url: data.twitter_url || null,
				entity_type: data.entity_type || "company"
			}).select().single();
			if (error) {
				if (error.code === "23505") {
					const msg = error.message || "";
					if (msg.includes("email")) throw new Error("DUPLICATE_EMAIL");
					if (msg.includes("tax_id")) throw new Error("DUPLICATE_TAX_ID");
					throw new Error("DUPLICATE_FIELD");
				}
				throw error;
			}
			return company;
		},
		onSuccess: (company, variables) => {
			queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["companies-kpis", currentWorkspace?.id] });
			toast.success("Empresa criada com sucesso");
			console.log(`[COMPANIES] Company created: ${company.id}`);
			if (currentWorkspace) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "COMPANY.CREATED",
				entity_kind: "company",
				entity_id: company.id,
				source_module: "crm-companies",
				payload: {
					has_email: !!variables.email,
					has_tax_id: !!variables.tax_id,
					has_website: !!variables.website,
					entity_type: variables.entity_type || "company"
				}
			});
			supabase$1.functions.invoke("ai-entity-tags", { body: {
				entity_type: "company",
				entity_id: company.id,
				workspace_id: currentWorkspace?.id
			} }).catch(() => {});
		},
		onError: (error) => {
			console.warn("[COMPANIES] CREATE_FAILED", error.message);
			if (error.message === "DUPLICATE_EMAIL") toast.error("Já existe uma empresa com este email neste workspace.");
			else if (error.message === "DUPLICATE_TAX_ID") toast.error("Já existe uma empresa com este NIF neste workspace.");
			else if (error.message === "DUPLICATE_FIELD") toast.error("Já existe uma empresa com estes dados neste workspace.");
			else toast.error("Erro ao criar empresa");
		}
	});
	const updateCompany = useMutation({
		mutationFn: async ({ id, ...data }) => {
			const updateData = { updated_by: user?.id };
			if (data.name !== void 0) updateData["name"] = data.name;
			if (data.tax_id !== void 0) updateData["tax_id"] = data.tax_id;
			if (data.client_number !== void 0) updateData["client_number"] = data.client_number;
			if (data.website !== void 0) updateData["website"] = data.website;
			if (data.industry !== void 0) updateData["industry"] = data.industry;
			if (data.size !== void 0) updateData["size"] = data.size;
			if (data.phone !== void 0) updateData["phone"] = data.phone;
			if (data.email !== void 0) updateData["email"] = data.email;
			if (data.address !== void 0) updateData["address"] = data.address;
			if (data.notes !== void 0) updateData["notes"] = data.notes;
			if (data.tags !== void 0) updateData["tags"] = data.tags;
			if (data.linkedin_url !== void 0) updateData["linkedin_url"] = data.linkedin_url;
			if (data.facebook_url !== void 0) updateData["facebook_url"] = data.facebook_url;
			if (data.instagram_url !== void 0) updateData["instagram_url"] = data.instagram_url;
			if (data.twitter_url !== void 0) updateData["twitter_url"] = data.twitter_url;
			if (data.entity_type !== void 0) updateData["entity_type"] = data.entity_type;
			if (data.payment_conditions !== void 0) updateData["payment_conditions"] = data.payment_conditions;
			if (data.credit_limit !== void 0) updateData["credit_limit"] = data.credit_limit;
			if (data.preferred_payment_method !== void 0) updateData["preferred_payment_method"] = data.preferred_payment_method;
			if (data.credit_active !== void 0) updateData["credit_active"] = data.credit_active;
			if (data.sales_2023 !== void 0) updateData["sales_2023"] = data.sales_2023;
			if (data.sales_2024 !== void 0) updateData["sales_2024"] = data.sales_2024;
			if (data.sales_2025 !== void 0) updateData["sales_2025"] = data.sales_2025;
			if (data.sales_2026 !== void 0) updateData["sales_2026"] = data.sales_2026;
			if (data.total_revenue !== void 0) updateData["total_revenue"] = data.total_revenue;
			if (data.average_ticket !== void 0) updateData["average_ticket"] = data.average_ticket;
			if (data.last_purchase_date !== void 0) updateData["last_purchase_date"] = data.last_purchase_date;
			if (data.abc_category !== void 0) updateData["abc_category"] = data.abc_category;
			for (const f of [
				"legal_name",
				"domain",
				"description",
				"categories",
				"founded_year",
				"annual_revenue_range",
				"funding_amount",
				"business_model",
				"country",
				"timezone",
				"connection_strength",
				"icp_fit_score",
				"pare_score",
				"account_value_estimate",
				"estimated_ltv",
				"primary_use_case",
				"decision_maker_role",
				"priority_level",
				"ai_summary",
				"ai_tags",
				"ai_pain_points",
				"ai_opportunities",
				"ai_risk_flags",
				"custom_fields",
				"company_status",
				"postal_code",
				"city",
				"region",
				"county",
				"parish",
				"cae_codes",
				"cae_description",
				"capital_social",
				"legal_nature",
				"founding_date",
				"fax",
				"about",
				"activity_description",
				"racius_url",
				"avatar_url"
			]) if (data[f] !== void 0) updateData[f] = data[f];
			const { data: company, error } = await workspaceClient.from("companies").update(updateData).eq("id", id).select().single();
			if (error) {
				if (error.code === "23505") {
					const msg = error.message || "";
					if (msg.includes("email")) throw new Error("DUPLICATE_EMAIL");
					if (msg.includes("tax_id")) throw new Error("DUPLICATE_TAX_ID");
					throw new Error("DUPLICATE_FIELD");
				}
				throw error;
			}
			return company;
		},
		onSuccess: (company, variables) => {
			queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["companies-kpis", currentWorkspace?.id] });
			const { id, ...changed } = variables;
			const fieldsChanged = Object.keys(changed);
			console.log(`[COMPANIES] Company updated: ${id}, fields: ${fieldsChanged.join(", ")}`);
			if (currentWorkspace) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "COMPANY.UPDATED",
				entity_kind: "company",
				entity_id: id,
				source_module: "crm-companies",
				payload: { fields_changed: fieldsChanged }
			});
		},
		onError: (error) => {
			console.warn("[COMPANIES] UPDATE_FAILED", error.message);
			if (error.message === "DUPLICATE_EMAIL") toast.error("Já existe uma empresa com este email neste workspace.");
			else if (error.message === "DUPLICATE_TAX_ID") toast.error("Já existe uma empresa com este NIF neste workspace.");
			else if (error.message === "DUPLICATE_FIELD") toast.error("Já existe uma empresa com estes dados neste workspace.");
			else toast.error("Erro ao atualizar empresa");
		}
	});
	const deleteCompany = useMutation({
		mutationFn: async (id) => {
			const { error } = await workspaceClient.from("companies").update({
				deleted_at: (/* @__PURE__ */ new Date()).toISOString(),
				updated_by: user?.id
			}).eq("id", id);
			if (error) throw error;
		},
		onSuccess: (_, id) => {
			queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["companies-kpis", currentWorkspace?.id] });
			toast.success("Empresa arquivada com sucesso");
			console.log(`[COMPANIES] Company deleted (soft): ${id}`);
			if (currentWorkspace) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "COMPANY.DELETED",
				entity_kind: "company",
				entity_id: id,
				source_module: "crm-companies",
				payload: { soft_delete: true }
			});
		},
		onError: (error) => {
			console.warn("[COMPANIES] DELETE_FAILED", error.message);
			toast.error("Erro ao arquivar empresa");
		}
	});
	const restoreCompany = useMutation({
		mutationFn: async (id) => {
			const { error } = await workspaceClient.from("companies").update({
				deleted_at: null,
				updated_by: user?.id
			}).eq("id", id);
			if (error) throw error;
		},
		onSuccess: (_, id) => {
			queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["companies-kpis", currentWorkspace?.id] });
			toast.success("Empresa restaurada com sucesso");
			console.log(`[COMPANIES] Company restored: ${id}`);
			if (currentWorkspace) emitKernelEvent({
				workspace_id: currentWorkspace.id,
				type: "COMPANY.RESTORED",
				entity_kind: "company",
				entity_id: id,
				source_module: "crm-companies"
			});
		},
		onError: (error) => {
			console.warn("[COMPANIES] RESTORE_FAILED", error.message);
			toast.error("Erro ao restaurar empresa");
		}
	});
	const addTagsToCompanies = useMutation({
		mutationFn: async ({ ids, tags }) => {
			for (const id of ids) {
				const { data: current } = await workspaceClient.from("companies").select("tags").eq("id", id).single();
				const existing = current?.tags || [];
				const merged = [.../* @__PURE__ */ new Set([...existing, ...tags])];
				await workspaceClient.from("companies").update({
					tags: merged,
					updated_by: user?.id
				}).eq("id", id);
			}
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
			toast.success("Tags aplicadas com sucesso");
		},
		onError: () => toast.error("Erro ao aplicar tags")
	});
	const bulkUpdateCompanies = useMutation({
		mutationFn: async ({ ids, changes }) => {
			const { error } = await workspaceClient.from("companies").update({
				...changes,
				updated_by: user?.id
			}).in("id", ids);
			if (error) throw error;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
			queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
		},
		onError: () => toast.error("Erro ao atualizar empresas")
	});
	return {
		companies: companiesQuery.data || [],
		isLoading: companiesQuery.isLoading,
		error: companiesQuery.error,
		createCompany,
		updateCompany,
		deleteCompany,
		restoreCompany,
		addTagsToCompanies,
		bulkUpdateCompanies
	};
}
function useOpportunities() {
	const { currentWorkspace } = useWorkspace();
	const { workspaceClient } = useWorkspaceInstance();
	return useQuery({
		queryKey: ["opportunities", currentWorkspace?.id],
		queryFn: async () => {
			if (!currentWorkspace) return [];
			const { data, error } = await workspaceClient.from("opportunities").select(`
          *,
          lead:leads(id, name, email)
        `).eq("workspace_id", currentWorkspace.id).order("created_at", { ascending: false });
			if (error) throw error;
			return data;
		},
		enabled: !!currentWorkspace
	});
}
var Command$1 = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(_e, {
	ref,
	className: cn("flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground", className),
	...props
}));
Command$1.displayName = _e.displayName;
var CommandDialog = ({ children, shouldFilter, ...props }) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		...props,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
			className: "overflow-hidden p-0 shadow-lg",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Command$1, {
				shouldFilter,
				className: "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-group]]:px-2 [&_[cmdk-input-wrapper]_svg]:h-5 [&_[cmdk-input-wrapper]_svg]:w-5 [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3 [&_[cmdk-item]_svg]:h-5 [&_[cmdk-item]_svg]:w-5",
				children
			})
		})
	});
};
var CommandInput = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
	className: "flex items-center border-b px-3",
	"cmdk-input-wrapper": "",
	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "mr-2 h-4 w-4 shrink-0 opacity-50" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(_e.Input, {
		ref,
		className: cn("flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50", className),
		...props
	})]
}));
CommandInput.displayName = _e.Input.displayName;
var CommandList = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(_e.List, {
	ref,
	className: cn("max-h-[300px] overflow-y-auto overflow-x-hidden", className),
	...props
}));
CommandList.displayName = _e.List.displayName;
var CommandEmpty = import_react.forwardRef((props, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(_e.Empty, {
	ref,
	className: "py-6 text-center text-sm",
	...props
}));
CommandEmpty.displayName = _e.Empty.displayName;
var CommandGroup = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(_e.Group, {
	ref,
	className: cn("overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground", className),
	...props
}));
CommandGroup.displayName = _e.Group.displayName;
var CommandSeparator = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(_e.Separator, {
	ref,
	className: cn("-mx-1 h-px bg-border", className),
	...props
}));
CommandSeparator.displayName = _e.Separator.displayName;
var CommandItem = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(_e.Item, {
	ref,
	className: cn("relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-hidden data-[disabled=true]:pointer-events-none data-[selected='true']:bg-accent data-[selected=true]:text-accent-foreground data-[disabled=true]:opacity-50", className),
	...props
}));
CommandItem.displayName = _e.Item.displayName;
var CommandShortcut = ({ className, ...props }) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("ml-auto text-xs tracking-widest text-muted-foreground", className),
		...props
	});
};
CommandShortcut.displayName = "CommandShortcut";
var DEFAULT_GROUPS = [
	"inicio",
	"clientes",
	"vendas",
	"comunicacao"
];
var DEFAULT_PER_GROUP = 2;
var DEFAULT_MAX = 8;
function isTypingContext() {
	const el = document.activeElement;
	if (!el) return false;
	const tag = el.tagName?.toLowerCase();
	if (tag === "input" || tag === "textarea" || tag === "select") return true;
	if (el.isContentEditable) return true;
	return false;
}
/**
* Corpo do diálogo de pesquisa. Só é montado com o diálogo aberto, para que
* leads, contactos, empresas e oportunidades não sejam carregados em todas as
* páginas (o GlobalSearch está no cabeçalho da aplicação).
*/
function GlobalSearchDialog({ open, setOpen }) {
	const [search, setSearch] = (0, import_react.useState)("");
	const navigate = useNavigate$1();
	const { data: leads = [] } = useLeads();
	const serverTerm = useDebounce$1(search.trim(), 300);
	const searchServer = serverTerm.length >= 3;
	const { data: serverLeads = [] } = useLeads(searchServer ? { search: serverTerm } : void 0);
	const { contacts = [] } = useContacts();
	const { companies = [] } = useCompanies();
	const { data: opportunities = [] } = useOpportunities();
	const { installedModuleIds } = useWorkspaceModules();
	const { canAccessMenu } = useMenuPermissions();
	const canManageWorkspace = useCapability("workspace.manage");
	const { mode } = useAppMode();
	const { map: menuOverrideMap, isReady: menuOverridesReady } = useMenuOverrideMap();
	const { isSuperAdmin } = useUserRole();
	const searchableRoutes = (0, import_react.useMemo)(() => {
		if (!menuOverridesReady) return [];
		return getSearchableRoutes(installedModuleIds, (key) => canAccessMenu(key) || canAccessHiddenWorkspaceSettings(key, canManageWorkspace), mode).filter((r) => !!r.href && !r.href.includes(":") && (isSuperAdmin && isGlobalAdminRoute(r) || canAccessHiddenWorkspaceSettings(r.key, canManageWorkspace) || resolveRouteVisibility(menuOverrideMap, r) === "visible"));
	}, [
		installedModuleIds,
		canAccessMenu,
		canManageWorkspace,
		mode,
		menuOverrideMap,
		menuOverridesReady,
		isSuperAdmin
	]);
	const groupLabelByKey = (0, import_react.useMemo)(() => {
		const m = /* @__PURE__ */ new Map();
		TOP_LEVEL_GROUPS.forEach((tg) => m.set(tg.key, tg.label));
		return m;
	}, []);
	const filteredLeads = (0, import_react.useMemo)(() => {
		if (!search) return leads.slice(0, 5);
		const local = leads.filter((lead) => matchesGlobalSearch(search, {
			text: [
				lead.name,
				lead.email,
				lead.company_name,
				lead.external_email
			],
			phones: [lead.phone],
			taxIds: [lead.tax_id]
		}));
		const seen = new Set(local.map((lead) => lead.id));
		const extra = searchServer && serverTerm === search.trim() ? serverLeads.filter((lead) => !seen.has(lead.id)) : [];
		return [...local, ...extra].slice(0, 5);
	}, [
		leads,
		search,
		serverLeads,
		serverTerm,
		searchServer
	]);
	const filteredContacts = (0, import_react.useMemo)(() => {
		if (!search) return contacts.slice(0, 5);
		return contacts.filter((contact) => matchesGlobalSearch(search, {
			text: [
				contact.name,
				contact.email,
				contact.company
			],
			phones: [contact.phone, contact.mobile],
			taxIds: [contact.tax_id, contact.nif]
		})).slice(0, 5);
	}, [contacts, search]);
	const filteredCompanies = (0, import_react.useMemo)(() => {
		if (!search) return companies.slice(0, 5);
		return companies.filter((company) => matchesGlobalSearch(search, {
			text: [
				company.name,
				company.industry,
				company.email
			],
			phones: [company.phone],
			taxIds: [company.tax_id, company.nif]
		})).slice(0, 5);
	}, [companies, search]);
	const filteredOpportunities = (0, import_react.useMemo)(() => {
		if (!search) return opportunities.slice(0, 5);
		const query = search.toLowerCase();
		return opportunities.filter((opp) => opp.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query)) || opp.lead?.name?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query))).slice(0, 5);
	}, [opportunities, search]);
	const groupedPages = (0, import_react.useMemo)(() => {
		const query = search.trim().toLowerCase();
		if (!query) {
			const seen = /* @__PURE__ */ new Set();
			const groups = [];
			let total = 0;
			for (const gk of DEFAULT_GROUPS) {
				if (total >= DEFAULT_MAX) break;
				const items = [];
				for (const r of searchableRoutes) {
					if (items.length >= DEFAULT_PER_GROUP) break;
					if (seen.has(r.key)) continue;
					if (getTopLevelGroupForRoute(r) !== gk) continue;
					items.push(r);
					seen.add(r.key);
					total++;
					if (total >= DEFAULT_MAX) break;
				}
				if (items.length > 0) groups.push({
					group: gk,
					label: groupLabelByKey.get(gk) ?? gk,
					items
				});
			}
			return groups;
		}
		const matches = searchableRoutes.filter((r) => {
			const gk = getTopLevelGroupForRoute(r);
			const groupLabel = gk ? groupLabelByKey.get(gk) ?? "" : "";
			return r.label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query)) || groupLabel.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query));
		});
		const bucket = /* @__PURE__ */ new Map();
		for (const r of matches) {
			const gk = getTopLevelGroupForRoute(r);
			if (!gk) continue;
			const arr = bucket.get(gk) ?? [];
			arr.push(r);
			bucket.set(gk, arr);
		}
		const out = [];
		let total = 0;
		for (const tg of TOP_LEVEL_GROUPS) {
			const items = bucket.get(tg.key);
			if (!items || items.length === 0) continue;
			const capped = items.slice(0, 5);
			out.push({
				group: tg.key,
				label: tg.label,
				items: capped
			});
			total += capped.length;
			if (total >= 15) break;
		}
		return out;
	}, [
		search,
		searchableRoutes,
		groupLabelByKey
	]);
	const anyPage = groupedPages.some((g) => g.items.length > 0);
	const hasResults = anyPage || filteredLeads.length > 0 || filteredContacts.length > 0 || filteredCompanies.length > 0 || filteredOpportunities.length > 0;
	const handleSelect = (path) => {
		setOpen(false);
		setSearch("");
		navigate(path);
	};
	const formatCurrency = (value) => {
		if (!value) return "";
		return new Intl.NumberFormat("pt-PT", {
			style: "currency",
			currency: "EUR",
			minimumFractionDigits: 0
		}).format(value);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandDialog, {
		open,
		onOpenChange: setOpen,
		shouldFilter: false,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommandInput, {
			placeholder: "Pesquisar páginas, leads, contactos, empresas...",
			value: search,
			onValueChange: setSearch
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandList, { children: [
			!hasResults && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommandEmpty, { children: "Nenhum resultado encontrado." }),
			groupedPages.map((g, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [idx > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommandSeparator, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommandGroup, {
				heading: g.label,
				children: g.items.map((page) => {
					const Icon = page.icon || FileText;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandItem, {
						value: `page-${g.group}-${page.key}`,
						onSelect: () => handleSelect(page.href),
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: page.label })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-3 w-3 text-muted-foreground" })]
					}, page.key);
				})
			})] }, g.group)),
			anyPage && filteredLeads.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommandSeparator, {}),
			filteredLeads.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandGroup, {
				heading: "Leads",
				children: [filteredLeads.map((lead) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandItem, {
					value: `lead-${lead.id}`,
					onSelect: () => handleSelect(`/dashboard/leads/${lead.id}`),
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium",
							children: lead.name
						}), (lead.phone || lead.email) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-2 text-xs text-muted-foreground",
							children: lead.phone || lead.email
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
							variant: "outline",
							className: "text-xs",
							children: lead.status === "new" ? "Novo" : lead.status === "in_progress" ? "Em Progresso" : "Concluído"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-3 w-3 text-muted-foreground" })]
					})]
				}, lead.id)), leads.length > 5 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandItem, {
					onSelect: () => handleSelect("/dashboard/leads"),
					className: "justify-center text-primary",
					children: [
						"Ver todos os leads (",
						leads.length,
						")"
					]
				})]
			}),
			filteredLeads.length > 0 && filteredContacts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommandSeparator, {}),
			filteredContacts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandGroup, {
				heading: "Contactos",
				children: [filteredContacts.map((contact) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandItem, {
					value: `contact-${contact.id}`,
					onSelect: () => handleSelect(`/dashboard/contacts/${contact.id}`),
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium",
							children: contact.name
						}), (contact.phone || contact.company) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-2 text-xs text-muted-foreground",
							children: contact.phone || `@ ${contact.company}`
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-3 w-3 text-muted-foreground" })]
				}, contact.id)), contacts.length > 5 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandItem, {
					onSelect: () => handleSelect("/dashboard/contacts"),
					className: "justify-center text-primary",
					children: [
						"Ver todos os contactos (",
						contacts.length,
						")"
					]
				})]
			}),
			filteredContacts.length > 0 && filteredCompanies.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommandSeparator, {}),
			filteredCompanies.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandGroup, {
				heading: "Empresas",
				children: [filteredCompanies.map((company) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandItem, {
					value: `company-${company.id}`,
					onSelect: () => handleSelect(`/dashboard/companies/${company.id}`),
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium",
							children: company.name
						}), (company.phone || company.tax_id || company.industry) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-2 text-xs text-muted-foreground",
							children: company.phone || (company.tax_id ? `NIF ${company.tax_id}` : company.industry)
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-3 w-3 text-muted-foreground" })]
				}, company.id)), companies.length > 5 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandItem, {
					onSelect: () => handleSelect("/dashboard/companies"),
					className: "justify-center text-primary",
					children: [
						"Ver todas as empresas (",
						companies.length,
						")"
					]
				})]
			}),
			filteredCompanies.length > 0 && filteredOpportunities.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommandSeparator, {}),
			filteredOpportunities.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandGroup, {
				heading: "Oportunidades",
				children: [filteredOpportunities.map((opp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandItem, {
					value: `opportunity-${opp.id}`,
					onSelect: () => handleSelect(`/dashboard/opportunities`),
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Kanban, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium",
							children: opp.title
						}), opp.lead?.name && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-2 text-xs text-muted-foreground",
							children: opp.lead.name
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [opp.value && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
							variant: "secondary",
							className: "text-xs",
							children: formatCurrency(opp.value)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-3 w-3 text-muted-foreground" })]
					})]
				}, opp.id)), opportunities.length > 5 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CommandItem, {
					onSelect: () => handleSelect("/dashboard/opportunities"),
					className: "justify-center text-primary",
					children: [
						"Ver todas as oportunidades (",
						opportunities.length,
						")"
					]
				})]
			})
		] })]
	}) });
}
function GlobalSearch({ trigger }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const down = (e) => {
			const isCmdSlash = (e.metaKey || e.ctrlKey) && e.key === "/";
			const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
			if (!isCmdSlash && !isCmdK) return;
			if (!open && isTypingContext()) return;
			e.preventDefault();
			setOpen((o) => !o);
		};
		document.addEventListener("keydown", down);
		return () => document.removeEventListener("keydown", down);
	}, [open]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [trigger ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		onClick: () => setOpen(true),
		children: trigger
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
		variant: "outline",
		className: "relative h-9 w-full justify-start text-sm text-muted-foreground sm:pr-12 md:w-64",
		onClick: () => setOpen(true),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "mr-2 h-4 w-4" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "hidden lg:inline-flex",
				children: "Pesquisar..."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "inline-flex lg:hidden",
				children: "Pesquisar..."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("kbd", {
				className: "pointer-events-none absolute right-1.5 top-1.5 hidden h-6 select-none items-center gap-1 rounded-xs border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs",
					children: "⌘"
				}), "K"]
			})
		]
	}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GlobalSearchDialog, {
		open,
		setOpen
	})] });
}
function useKBHelp() {
	const queryClient = useQueryClient();
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [selectedCategory, setSelectedCategory] = (0, import_react.useState)(null);
	const [selectedArticle, setSelectedArticle] = (0, import_react.useState)(null);
	const [aiAnswer, setAiAnswer] = (0, import_react.useState)(null);
	const [isAiLoading, setIsAiLoading] = (0, import_react.useState)(false);
	const [userId, setUserId] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		supabase$1.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
	}, []);
	const { data: categories = [] } = useQuery({
		queryKey: ["kb_help_categories"],
		queryFn: async () => {
			const { data, error } = await supabase$1.from("kb_categories").select("*").order("sort_order");
			if (error) throw error;
			return data;
		},
		staleTime: 3e5
	});
	const { data: articles = [], isLoading: isLoadingArticles } = useQuery({
		queryKey: [
			"kb_help_articles",
			selectedCategory,
			searchQuery
		],
		queryFn: async () => {
			let query = supabase$1.from("kb_articles").select("id, slug, title, summary, article_type, category_slug, tags, view_count, updated_at, related_slugs, content_md").eq("is_published", true);
			if (selectedCategory) query = query.eq("category_slug", selectedCategory);
			if (searchQuery.trim().length > 1) query = query.or(`title.ilike.%${sanitizeIlikeTerm(searchQuery.trim())}%,summary.ilike.%${sanitizeIlikeTerm(searchQuery.trim())}%`);
			else query = query.order("sort_order").order("view_count", { ascending: false });
			const { data, error } = await query.limit(50);
			if (error) throw error;
			return data;
		},
		placeholderData: (prev) => prev
	});
	const { data: userFeedback } = useQuery({
		queryKey: [
			"kb_help_feedback",
			selectedArticle?.id,
			userId
		],
		queryFn: async () => {
			if (!selectedArticle || !userId) return null;
			const { data } = await supabase$1.from("kb_feedback").select("is_helpful").eq("article_id", selectedArticle.id).eq("user_id", userId).maybeSingle();
			return data;
		},
		enabled: !!selectedArticle && !!userId
	});
	const openArticle = (0, import_react.useCallback)(async (article) => {
		setSelectedArticle(article);
		setAiAnswer(null);
		if (userId) supabase$1.from("kb_article_views").insert({
			article_id: article.id,
			user_id: userId
		}).then(() => {
			supabase$1.rpc("increment_kb_article_views", { p_article_id: article.id });
		});
	}, [userId]);
	const submitFeedback = useMutation({
		mutationFn: async ({ articleId, isHelpful }) => {
			if (!userId) return;
			await supabase$1.from("kb_feedback").upsert({
				article_id: articleId,
				user_id: userId,
				is_helpful: isHelpful
			}, { onConflict: "article_id,user_id" });
		},
		onSuccess: (_, vars) => {
			queryClient.invalidateQueries({ queryKey: [
				"kb_help_feedback",
				vars.articleId,
				userId
			] });
		}
	});
	const askAI = (0, import_react.useCallback)(async (query) => {
		if (!query.trim()) return;
		setIsAiLoading(true);
		setAiAnswer(null);
		try {
			const { data, error } = await supabase$1.functions.invoke("kb-ai-search", { body: {
				query,
				user_id: userId
			} });
			if (error) throw error;
			setAiAnswer(data.answer);
		} catch {
			setAiAnswer("Não foi possível obter uma resposta de momento. Por favor contacta o suporte.");
		} finally {
			setIsAiLoading(false);
		}
	}, [userId]);
	(0, import_react.useEffect)(() => {
		setAiAnswer(null);
	}, [searchQuery]);
	const relatedArticles = selectedArticle?.related_slugs?.length ? articles.filter((a) => selectedArticle.related_slugs.includes(a.slug) && a.id !== selectedArticle.id).slice(0, 3) : articles.filter((a) => a.category_slug === selectedArticle?.category_slug && a.id !== selectedArticle?.id).slice(0, 3);
	const hasResults = articles.length > 0;
	return {
		categories,
		articles,
		selectedCategory,
		selectedArticle,
		searchQuery,
		relatedArticles,
		userFeedback,
		aiAnswer,
		isAiLoading,
		isLoadingArticles,
		hasResults,
		showAiOption: !isLoadingArticles && !hasResults && searchQuery.trim().length > 2,
		setSearchQuery,
		setSelectedCategory,
		openArticle,
		closeArticle: () => setSelectedArticle(null),
		submitFeedback,
		askAI
	};
}
var TYPE_LABELS = {
	guide: {
		label: "Guia",
		color: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800"
	},
	"how-to": {
		label: "Como fazer",
		color: "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800"
	},
	reference: {
		label: "Referência",
		color: "bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800/50 dark:text-gray-400 dark:border-gray-700"
	},
	faq: {
		label: "FAQ",
		color: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800"
	},
	video: {
		label: "Vídeo",
		color: "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800"
	}
};
var POPULAR_SLUGS = [
	"bem-vindo-ao-fastcrm",
	"configurar-workspace",
	"introducao-crm",
	"primeira-campanha-email",
	"introducao-security-ops",
	"introducao-automacoes"
];
function getKBCategoryFromRoute(pathname) {
	if (pathname.includes("/email-campaigns")) return "email-marketing";
	if (pathname.includes("/contacts") || pathname.includes("/leads")) return "crm";
	if (pathname.includes("/security")) return "security-ops";
	if (pathname.includes("/funnels") || pathname.includes("/landing")) return "marketing";
	if (pathname.includes("/proposals") || pathname.includes("/products")) return "vendas";
	if (pathname.includes("/automations")) return "automacoes";
	if (pathname.includes("/b2b") || pathname.includes("/client-portal")) return "portal-b2b";
	if (pathname.includes("/store")) return "loja";
	if (pathname.includes("/settings") || pathname.includes("/integrations")) return "admin";
	return null;
}
function useDebounce(value, delay) {
	const [debouncedValue, setDebouncedValue] = (0, import_react.useState)(value);
	(0, import_react.useEffect)(() => {
		const handler = setTimeout(() => setDebouncedValue(value), delay);
		return () => clearTimeout(handler);
	}, [value, delay]);
	return debouncedValue;
}
function KnowledgeBaseHelpModal({ open, onOpenChange }) {
	const location = useLocation$1();
	const [localSearch, setLocalSearch] = (0, import_react.useState)("");
	const debouncedSearch = useDebounce(localSearch, 300);
	const { categories, articles, selectedCategory, selectedArticle, searchQuery, relatedArticles, userFeedback, aiAnswer, isAiLoading, isLoadingArticles, hasResults, showAiOption, setSearchQuery, setSelectedCategory, openArticle, closeArticle, submitFeedback, askAI } = useKBHelp();
	(0, import_react.useEffect)(() => {
		setSearchQuery(debouncedSearch);
	}, [debouncedSearch, setSearchQuery]);
	(0, import_react.useEffect)(() => {
		if (open) {
			const cat = getKBCategoryFromRoute(location.pathname);
			if (cat) setSelectedCategory(cat);
		}
	}, [
		open,
		location.pathname,
		setSelectedCategory
	]);
	(0, import_react.useEffect)(() => {
		const handler = (e) => {
			if ((e.metaKey || e.ctrlKey) && e.key === "h") {
				e.preventDefault();
				onOpenChange(!open);
			}
		};
		document.addEventListener("keydown", handler);
		return () => document.removeEventListener("keydown", handler);
	}, [open, onOpenChange]);
	(0, import_react.useEffect)(() => {
		if (open) document.body.style.overflow = "hidden";
		else document.body.style.overflow = "";
		return () => {
			document.body.style.overflow = "";
		};
	}, [open]);
	const categoryTitle = categories.find((c) => c.slug === selectedCategory)?.title;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
			className: "max-w-[90vw] w-[1100px] max-h-[85vh] p-0 gap-0 overflow-hidden",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex h-[80vh]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-[260px] border-r flex-col bg-muted/30 shrink-0 hidden md:flex",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 border-b",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-semibold flex items-center gap-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "h-4 w-4 text-primary" }), "Base de Conhecimento"]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									placeholder: "Pesquisar artigos...",
									value: localSearch,
									onChange: (e) => {
										setLocalSearch(e.target.value);
										setSelectedCategory(null);
									},
									className: "pl-8 h-8 text-xs"
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
							className: "flex-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-2 pb-3 space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => {
										setSelectedCategory(null);
										closeArticle();
									},
									className: `w-full text-left rounded-md px-3 py-2 text-xs font-medium transition-colors ${!selectedCategory ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"}`,
									children: "📋 Todos os artigos"
								}), categories.map((cat) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => {
										setSelectedCategory(cat.slug);
										closeArticle();
										setLocalSearch("");
									},
									className: `w-full text-left rounded-md px-3 py-2 text-xs transition-colors ${selectedCategory === cat.slug ? "bg-primary/10 text-primary font-medium" : "text-foreground hover:bg-muted"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mr-1.5",
										children: cat.icon
									}), cat.title]
								}, cat.slug))]
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 flex flex-col min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "md:hidden p-3 border-b",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								placeholder: "Pesquisar artigos...",
								value: localSearch,
								onChange: (e) => {
									setLocalSearch(e.target.value);
									setSelectedCategory(null);
								},
								className: "pl-8 h-8 text-xs"
							})]
						})
					}), selectedArticle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArticleView, {
						article: selectedArticle,
						relatedArticles,
						userFeedback,
						categoryTitle,
						onBack: closeArticle,
						onOpenArticle: openArticle,
						onSubmitFeedback: (isHelpful) => submitFeedback.mutate({
							articleId: selectedArticle.id,
							isHelpful
						}),
						categories
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 flex flex-col min-h-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 border-b",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold",
								children: searchQuery ? `Resultados para "${searchQuery}"` : categoryTitle || "Todos os artigos"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted-foreground mt-0.5",
								children: [
									articles.length,
									" artigo",
									articles.length !== 1 ? "s" : "",
									" encontrado",
									articles.length !== 1 ? "s" : ""
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
							className: "flex-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 space-y-2",
								children: [
									isLoadingArticles && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center justify-center py-12",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-5 w-5 animate-spin text-muted-foreground" })
									}),
									!isLoadingArticles && !searchQuery && !selectedCategory && articles.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mb-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
											className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3 w-3" }), "Tópicos populares"]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
											children: POPULAR_SLUGS.map((slug) => articles.find((a) => a.slug === slug)).filter(Boolean).slice(0, 6).map((article) => {
												const cat = categories.find((c) => c.slug === article.category_slug);
												const typeInfo = TYPE_LABELS[article.article_type] || TYPE_LABELS["guide"];
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => openArticle(article),
													className: "text-left rounded-lg border bg-card p-3 hover:bg-secondary cursor-pointer transition-all group",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-1.5 mb-1",
														children: [cat && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-sm",
															children: cat.icon
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
															variant: "outline",
															className: `text-[9px] h-3.5 px-1 ${typeInfo.color}`,
															children: typeInfo.label
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h5", {
														className: "text-xs font-medium line-clamp-2 group-hover:text-primary transition-colors",
														children: article.title
													})]
												}, article.id);
											})
										})]
									}),
									!isLoadingArticles && (searchQuery || selectedCategory) && articles.map((article) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArticleCard, {
										article,
										category: categories.find((c) => c.slug === article.category_slug),
										onClick: () => openArticle(article)
									}, article.id)),
									!isLoadingArticles && !searchQuery && !selectedCategory && articles.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-2 mb-2",
										children: "Todos os artigos"
									}), articles.map((article) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArticleCard, {
										article,
										category: categories.find((c) => c.slug === article.category_slug),
										onClick: () => openArticle(article)
									}, article.id))] }),
									showAiOption && !aiAnswer && !isAiLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-center py-8 space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm text-muted-foreground",
											children: [
												"Não encontrámos artigos para \"",
												searchQuery,
												"\""
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											onClick: () => askAI(searchQuery),
											className: "gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), "Perguntar à IA"]
										})]
									}),
									isAiLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col items-center justify-center py-12 gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 rounded-full bg-primary/20 animate-ping" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "relative h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-5 w-5 animate-spin text-primary" })
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm text-muted-foreground animate-pulse",
											children: "A consultar o assistente..."
										})]
									}),
									aiAnswer && !isAiLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 via-primary/3 to-transparent p-5 space-y-3 shadow-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "h-6 w-6 rounded-md bg-primary/15 flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3.5 w-3.5 text-primary" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-semibold text-primary tracking-wide uppercase",
													children: "Resposta do Assistente IA"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "kb-prose text-sm leading-relaxed",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Markdown, { children: aiAnswer })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "pt-2 border-t border-primary/10",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[10px] text-muted-foreground",
													children: "Resposta gerada por IA — pode conter imprecisões. Contacta o suporte para dúvidas específicas."
												})
											})
										]
									})
								]
							})
						})]
					})]
				})]
			})
		})
	});
}
function ArticleCard({ article, category, onClick }) {
	const typeInfo = TYPE_LABELS[article.article_type] || TYPE_LABELS["guide"];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		onClick,
		className: "w-full text-left rounded-lg border p-3 hover:bg-secondary hover:border-primary/40 cursor-pointer transition-all group",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start justify-between gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 min-w-0",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 mb-1",
						children: [category && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs",
							title: category.title,
							children: category.icon
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
							className: "text-sm font-medium truncate group-hover:text-primary transition-colors",
							children: article.title
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground line-clamp-2",
						children: article.summary
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 mt-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: "outline",
								className: `text-[10px] h-4 px-1.5 ${typeInfo.color}`,
								children: typeInfo.label
							}),
							article.tags.slice(0, 2).map((tag) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: "secondary",
								className: "text-[10px] h-4 px-1.5",
								children: tag
							}, tag)),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[10px] text-muted-foreground flex items-center gap-0.5 ml-auto",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-2.5 w-2.5" }), article.view_count]
							})
						]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" })]
		})
	});
}
function ArticleView({ article, relatedArticles, userFeedback, categoryTitle, onBack, onOpenArticle, onSubmitFeedback, categories }) {
	const typeInfo = TYPE_LABELS[article.article_type] || TYPE_LABELS["guide"];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex-1 flex flex-col min-h-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 border-b flex items-center gap-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "ghost",
					size: "sm",
					className: "md:hidden gap-1.5 h-7 shrink-0",
					onClick: onBack,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs",
						children: "Voltar"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden md:flex items-center gap-1.5 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: onBack,
							className: "text-xs text-muted-foreground hover:text-primary transition-colors shrink-0",
							children: categoryTitle || "Artigos"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-3 w-3 text-muted-foreground shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-medium truncate",
							children: article.title
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 ml-auto shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
						variant: "outline",
						className: `text-[10px] h-4 px-1.5 ${typeInfo.color}`,
						children: typeInfo.label
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[10px] text-muted-foreground",
						children: new Date(article.updated_at).toLocaleDateString("pt-PT")
					})]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
			className: "flex-1",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-6 max-w-[700px]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-lg font-bold mb-4 md:hidden",
						children: article.title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "kb-prose",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Markdown, {
							components: {
								h1: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "text-xl font-bold mt-6 mb-3 text-foreground",
									children
								}),
								h2: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold mt-5 mb-2 text-foreground",
									children
								}),
								h3: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold mt-4 mb-1.5 text-foreground",
									children
								}),
								p: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm leading-relaxed mb-3 text-foreground/90",
									children
								}),
								strong: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "font-semibold text-foreground",
									children
								}),
								em: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", {
									className: "italic",
									children
								}),
								ul: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "list-disc list-inside space-y-1 mb-3 text-sm text-foreground/90",
									children
								}),
								ol: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
									className: "list-decimal list-inside space-y-1 mb-3 text-sm text-foreground/90",
									children
								}),
								li: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
									className: "text-sm leading-relaxed",
									children
								}),
								a: ({ href, children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href,
									target: "_blank",
									rel: "noopener noreferrer",
									className: "text-primary hover:underline",
									children
								}),
								blockquote: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("blockquote", {
									className: "border-l-2 border-amber-400 dark:border-amber-600 pl-4 py-1 my-3 italic text-muted-foreground text-sm",
									children
								}),
								code: ({ className, children }) => {
									if (className?.includes("language-")) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
										className: "bg-secondary border border-border rounded-md p-3 my-3 overflow-x-auto border-l-2 border-l-primary/40",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
											className: "text-xs font-mono text-foreground",
											children
										})
									});
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
										className: "bg-secondary text-foreground font-mono text-xs px-1.5 py-0.5 rounded-xs",
										children
									});
								},
								pre: ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children }),
								hr: () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("hr", { className: "my-4 border-border" })
							},
							children: article.content_md
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-8 pt-6 border-t",
						children: userFeedback != null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-sm text-green-600 dark:text-green-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }), "Obrigado pelo teu feedback! ✓"]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium mb-3",
							children: "Este artigo foi útil?"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								size: "sm",
								className: "gap-1.5",
								onClick: () => onSubmitFeedback(true),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThumbsUp, { className: "h-3.5 w-3.5" }), "Sim, ajudou"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								size: "sm",
								className: "gap-1.5",
								onClick: () => onSubmitFeedback(false),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThumbsDown, { className: "h-3.5 w-3.5" }), "Precisa de melhorias"]
							})]
						})] })
					}),
					relatedArticles.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 pt-6 border-t",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium mb-3",
							children: "Artigos relacionados"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
							children: relatedArticles.map((ra) => {
								const raCat = categories.find((c) => c.slug === ra.category_slug);
								const raType = TYPE_LABELS[ra.article_type] || TYPE_LABELS["guide"];
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => onOpenArticle(ra),
									className: "text-left rounded-lg border p-3 hover:bg-secondary transition-colors group",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 mb-1.5",
										children: [raCat && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs",
											children: raCat.icon
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
											variant: "outline",
											className: `text-[9px] h-3.5 px-1 ${raType.color}`,
											children: raType.label
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-medium line-clamp-2 group-hover:text-primary transition-colors",
										children: ra.title
									})]
								}, ra.id);
							})
						})]
					})
				]
			})
		})]
	});
}
var MODIFIERS = [
	"⌘",
	"Ctrl",
	"Alt",
	"⌥",
	"Shift",
	"⇧"
];
function KbdKey({ children, size = "md" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
		className: `inline-flex items-center justify-center ${size === "sm" ? "h-5 min-w-[20px] text-[11px] px-1" : "h-6 min-w-[24px] text-xs px-1.5"} rounded-xs border border-border bg-muted font-mono font-medium text-foreground shadow-[0_1px_0_0_hsl(var(--border))] select-none whitespace-nowrap`,
		children
	});
}
function ShortcutCombo({ keys, size = "md" }) {
	const isSequential = keys.length === 2 && !MODIFIERS.includes(keys[0]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "inline-flex items-center gap-0.5",
		children: keys.map((key, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KbdKey, {
			size,
			children: key
		}), i < keys.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-[10px] text-muted-foreground mx-0.5 select-none",
			children: isSequential ? "→" : "+"
		})] }, i))
	});
}
var SHORTCUT_GROUPS = [
	{
		id: "global",
		title: "Global",
		icon: "🌐",
		shortcuts: [
			{
				id: "search",
				label: "Pesquisa global",
				keys: {
					mac: ["⌘", "K"],
					win: ["Ctrl", "K"]
				},
				description: "Pesquisa contactos, leads, campanhas e mais"
			},
			{
				id: "help",
				label: "Abrir atalhos de teclado",
				keys: {
					mac: ["?"],
					win: ["?"]
				}
			},
			{
				id: "kb",
				label: "Abrir base de conhecimento",
				keys: {
					mac: ["⌘", "H"],
					win: ["Ctrl", "H"]
				}
			},
			{
				id: "onboarding-guide",
				label: "Abrir guia de onboarding do módulo actual",
				keys: {
					mac: ["Shift", "G"],
					win: ["Shift", "G"]
				},
				description: "Reabre a apresentação do módulo onde estás"
			},
			{
				id: "escape",
				label: "Fechar modal / painel",
				keys: {
					mac: ["Esc"],
					win: ["Esc"]
				}
			},
			{
				id: "save",
				label: "Guardar formulário",
				keys: {
					mac: ["⌘", "S"],
					win: ["Ctrl", "S"]
				}
			},
			{
				id: "new",
				label: "Novo item (contexto actual)",
				keys: {
					mac: ["⌘", "N"],
					win: ["Ctrl", "N"]
				}
			},
			{
				id: "focus-search",
				label: "Focar barra de pesquisa",
				keys: {
					mac: ["/"],
					win: ["/"]
				}
			}
		]
	},
	{
		id: "navigation",
		title: "Navegação",
		icon: "🧭",
		shortcuts: [
			{
				id: "go-dashboard",
				label: "Ir para Dashboard",
				keys: {
					mac: ["G", "D"],
					win: ["G", "D"]
				},
				description: "Pressiona G depois D"
			},
			{
				id: "go-contacts",
				label: "Ir para Contactos",
				keys: {
					mac: ["G", "C"],
					win: ["G", "C"]
				}
			},
			{
				id: "go-leads",
				label: "Ir para Leads",
				keys: {
					mac: ["G", "L"],
					win: ["G", "L"]
				}
			},
			{
				id: "go-pipeline",
				label: "Ir para Pipeline",
				keys: {
					mac: ["G", "P"],
					win: ["G", "P"]
				}
			},
			{
				id: "go-email",
				label: "Ir para Email Marketing",
				keys: {
					mac: ["G", "E"],
					win: ["G", "E"]
				}
			},
			{
				id: "go-inbox",
				label: "Ir para Inbox",
				keys: {
					mac: ["G", "I"],
					win: ["G", "I"]
				}
			},
			{
				id: "go-tasks",
				label: "Ir para Tarefas",
				keys: {
					mac: ["G", "T"],
					win: ["G", "T"]
				}
			},
			{
				id: "go-calendar",
				label: "Ir para Calendário",
				keys: {
					mac: ["G", "A"],
					win: ["G", "A"]
				}
			},
			{
				id: "go-security",
				label: "Ir para Security Ops",
				keys: {
					mac: ["G", "S"],
					win: ["G", "S"]
				}
			},
			{
				id: "record-prev",
				label: "Registo anterior (fichas)",
				keys: {
					mac: ["Alt", "←"],
					win: ["Alt", "←"]
				},
				description: "Navega na lista sem sair da ficha"
			},
			{
				id: "record-next",
				label: "Registo seguinte (fichas)",
				keys: {
					mac: ["Alt", "→"],
					win: ["Alt", "→"]
				}
			}
		]
	},
	{
		id: "crm",
		title: "CRM",
		icon: "👥",
		shortcuts: [
			{
				id: "new-contact",
				label: "Novo contacto",
				keys: {
					mac: [
						"⌘",
						"Shift",
						"C"
					],
					win: [
						"Ctrl",
						"Shift",
						"C"
					]
				}
			},
			{
				id: "new-lead",
				label: "Novo lead",
				keys: {
					mac: [
						"⌘",
						"Shift",
						"L"
					],
					win: [
						"Ctrl",
						"Shift",
						"L"
					]
				}
			},
			{
				id: "new-opportunity",
				label: "Nova oportunidade",
				keys: {
					mac: [
						"⌘",
						"Shift",
						"O"
					],
					win: [
						"Ctrl",
						"Shift",
						"O"
					]
				}
			},
			{
				id: "new-task",
				label: "Nova tarefa",
				keys: {
					mac: [
						"⌘",
						"Shift",
						"T"
					],
					win: [
						"Ctrl",
						"Shift",
						"T"
					]
				}
			}
		]
	},
	{
		id: "email",
		title: "Email Marketing",
		icon: "📧",
		shortcuts: [
			{
				id: "new-campaign",
				label: "Nova campanha",
				keys: {
					mac: [
						"⌘",
						"Shift",
						"M"
					],
					win: [
						"Ctrl",
						"Shift",
						"M"
					]
				}
			},
			{
				id: "send-campaign",
				label: "Enviar campanha (editor)",
				keys: {
					mac: ["⌘", "Return"],
					win: ["Ctrl", "Enter"]
				}
			},
			{
				id: "preview-mobile",
				label: "Pré-visualizar mobile (editor)",
				keys: {
					mac: [
						"⌘",
						"Shift",
						"P"
					],
					win: [
						"Ctrl",
						"Shift",
						"P"
					]
				}
			},
			{
				id: "save-draft",
				label: "Guardar rascunho (editor)",
				keys: {
					mac: ["⌘", "S"],
					win: ["Ctrl", "S"]
				}
			}
		]
	},
	{
		id: "inbox",
		title: "Inbox",
		icon: "💬",
		shortcuts: [
			{
				id: "compose",
				label: "Compor nova mensagem",
				keys: {
					mac: ["C"],
					win: ["C"]
				},
				description: "Quando o inbox está em foco"
			},
			{
				id: "reply",
				label: "Responder à conversa",
				keys: {
					mac: ["R"],
					win: ["R"]
				}
			},
			{
				id: "archive",
				label: "Arquivar conversa",
				keys: {
					mac: ["E"],
					win: ["E"]
				}
			},
			{
				id: "next-conv",
				label: "Próxima conversa",
				keys: {
					mac: ["J"],
					win: ["J"]
				}
			},
			{
				id: "prev-conv",
				label: "Conversa anterior",
				keys: {
					mac: ["K"],
					win: ["K"]
				}
			}
		]
	},
	{
		id: "editor",
		title: "Editor de texto",
		icon: "✏️",
		shortcuts: [
			{
				id: "bold",
				label: "Negrito",
				keys: {
					mac: ["⌘", "B"],
					win: ["Ctrl", "B"]
				}
			},
			{
				id: "italic",
				label: "Itálico",
				keys: {
					mac: ["⌘", "I"],
					win: ["Ctrl", "I"]
				}
			},
			{
				id: "underline",
				label: "Sublinhado",
				keys: {
					mac: ["⌘", "U"],
					win: ["Ctrl", "U"]
				}
			},
			{
				id: "undo",
				label: "Desfazer",
				keys: {
					mac: ["⌘", "Z"],
					win: ["Ctrl", "Z"]
				}
			},
			{
				id: "redo",
				label: "Refazer",
				keys: {
					mac: [
						"⌘",
						"Shift",
						"Z"
					],
					win: ["Ctrl", "Y"]
				}
			}
		]
	}
];
var ALL_SHORTCUTS = SHORTCUT_GROUPS.flatMap((g) => g.shortcuts.map((s) => ({
	...s,
	groupTitle: g.title,
	groupIcon: g.icon
})));
function useIsMac() {
	if (typeof navigator === "undefined") return false;
	return /Mac|iPhone|iPad|iPod/.test(navigator.platform);
}
function formatKeys(keys, isMac) {
	return isMac ? keys.mac : keys.win;
}
function KeyboardShortcutsModal({ open, onOpenChange }) {
	const isMac = useIsMac();
	const [search, setSearch] = (0, import_react.useState)("");
	const [activeGroup, setActiveGroup] = (0, import_react.useState)(null);
	const searchRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (open) {
			setTimeout(() => searchRef.current?.focus(), 50);
			setSearch("");
			setActiveGroup(null);
		}
	}, [open]);
	const filtered = (0, import_react.useMemo)(() => {
		if (search.trim().length === 0) return null;
		const q = search.toLowerCase();
		return ALL_SHORTCUTS.filter((s) => s.label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(q)) || s.description?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(q)) || s.groupTitle.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(q)));
	}, [search]);
	const groupsToShow = filtered ? null : activeGroup ? SHORTCUT_GROUPS.filter((g) => g.id === activeGroup) : SHORTCUT_GROUPS;
	const totalShortcuts = SHORTCUT_GROUPS.reduce((acc, g) => acc + g.shortcuts.length, 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-w-[680px] max-h-[80vh] p-0 gap-0 overflow-hidden",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 px-4 py-3 border-b",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-base",
							children: "⌨️"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								ref: searchRef,
								placeholder: "Pesquisar atalhos...",
								value: search,
								onChange: (e) => {
									setSearch(e.target.value);
									setActiveGroup(null);
								},
								className: "pl-8 h-8 text-xs"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] text-muted-foreground bg-muted px-2 py-1 rounded-xs shrink-0",
							children: isMac ? "🍎 macOS" : "🪟 Windows"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => onOpenChange(false),
							className: "flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors shrink-0",
							children: ["Fechar ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutCombo, {
								keys: ["Esc"],
								size: "sm"
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-h-0",
					style: { height: "calc(80vh - 110px)" },
					children: [!filtered && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-[160px] border-r bg-muted/20 p-2 shrink-0 overflow-y-auto",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setActiveGroup(null),
							className: `w-full text-left rounded-md px-2.5 py-1.5 text-xs mb-0.5 transition-colors ${activeGroup === null ? "bg-secondary font-medium text-foreground" : "text-muted-foreground hover:bg-muted"}`,
							children: "✦ Todos"
						}), SHORTCUT_GROUPS.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setActiveGroup(group.id),
							className: `w-full text-left rounded-md px-2.5 py-1.5 text-xs mb-0.5 transition-colors ${activeGroup === group.id ? "bg-secondary font-medium text-foreground" : "text-muted-foreground hover:bg-muted"}`,
							children: [
								group.icon,
								" ",
								group.title
							]
						}, group.id))]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
						className: "flex-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 space-y-4",
							children: [filtered && (filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-center text-sm text-muted-foreground py-8",
								children: [
									"Nenhum atalho encontrado para \"",
									search,
									"\""
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[10px] text-muted-foreground uppercase tracking-wider",
								children: [
									filtered.length,
									" resultado",
									filtered.length !== 1 ? "s" : ""
								]
							}), filtered.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutRow, {
								label: s.label,
								description: s.description,
								keys: formatKeys(s.keys, isMac),
								groupLabel: s.groupTitle,
								searchQuery: search
							}, s.id))] })), !filtered && groupsToShow?.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: group.icon }), group.title]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-0",
								children: group.shortcuts.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutRow, {
									label: s.label,
									description: s.description,
									keys: formatKeys(s.keys, isMac)
								}, s.id))
							})] }, group.id))]
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between px-4 py-2 border-t bg-muted/20",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[10px] text-muted-foreground",
						children: [
							"Pressiona ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutCombo, {
								keys: ["?"],
								size: "sm"
							}),
							" em qualquer momento para ver esta lista"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[10px] text-muted-foreground",
						children: [totalShortcuts, " atalhos disponíveis"]
					})]
				})
			]
		})
	});
}
function ShortcutRow({ label, description, keys, groupLabel, searchQuery }) {
	const highlight = (text) => {
		if (!searchQuery) return text;
		const idx = text.toLowerCase().indexOf(searchQuery.toLowerCase());
		if (idx === -1) return text;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
			text.slice(0, idx),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "bg-primary/20 text-primary font-medium rounded-xs px-0.5",
				children: text.slice(idx, idx + searchQuery.length)
			}),
			text.slice(idx + searchQuery.length)
		] });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center justify-between py-1.5 px-2 rounded-xs hover:bg-secondary/50 transition-colors",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2 min-w-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-foreground truncate",
					children: highlight(label)
				}),
				description && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-[10px] text-muted-foreground truncate hidden sm:inline",
					children: ["— ", description]
				}),
				groupLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[9px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-xs shrink-0",
					children: groupLabel
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutCombo, {
			keys,
			size: "sm"
		})]
	});
}
function parseBrowser(ua) {
	for (const b of [
		{
			name: "Edge",
			regex: /Edg\/(\d+)/
		},
		{
			name: "Opera",
			regex: /OPR\/(\d+)/
		},
		{
			name: "Chrome",
			regex: /Chrome\/(\d+)/
		},
		{
			name: "Firefox",
			regex: /Firefox\/(\d+)/
		},
		{
			name: "Safari",
			regex: /Version\/(\d+).*Safari/
		}
	]) {
		const m = ua.match(b.regex);
		if (m) return {
			name: b.name,
			version: m[1]
		};
	}
	return {
		name: "Unknown",
		version: ""
	};
}
function parseOS(ua, platform) {
	if (/Mac/i.test(platform)) {
		const m = ua.match(/Mac OS X ([\d_]+)/);
		return {
			name: "macOS",
			version: m ? m[1].replace(/_/g, ".") : ""
		};
	}
	if (/Win/i.test(platform)) {
		const m = ua.match(/Windows NT ([\d.]+)/);
		return {
			name: "Windows",
			version: m ? {
				"10.0": "10/11",
				"6.3": "8.1",
				"6.2": "8",
				"6.1": "7"
			}[m[1]] ?? m[1] : ""
		};
	}
	if (/Linux/i.test(platform)) return {
		name: "Linux",
		version: ""
	};
	if (/Android/i.test(ua)) {
		const m = ua.match(/Android ([\d.]+)/);
		return {
			name: "Android",
			version: m ? m[1] : ""
		};
	}
	if (/iPhone|iPad/i.test(ua)) {
		const m = ua.match(/OS ([\d_]+)/);
		return {
			name: "iOS",
			version: m ? m[1].replace(/_/g, ".") : ""
		};
	}
	return {
		name: "Unknown",
		version: ""
	};
}
function collectBugReportContext(pathname) {
	const ua = navigator.userAgent;
	const platform = navigator.platform ?? "";
	const browser = parseBrowser(ua);
	const os = parseOS(ua, platform);
	return {
		route: pathname,
		browserName: browser.name,
		browserVersion: browser.version,
		osName: os.name,
		osVersion: os.version,
		screenWidth: window.screen.width,
		screenHeight: window.screen.height,
		viewportWidth: window.innerWidth,
		viewportHeight: window.innerHeight,
		userAgent: ua,
		appVersion: "1.0.0"
	};
}
async function captureScreenshot() {
	try {
		const html2canvas = (await import("../_libs/html2canvas.mjs").then((n) => n.t)).default;
		const dataUrl = (await html2canvas(document.body, {
			allowTaint: true,
			useCORS: true,
			scale: Math.min(window.devicePixelRatio, 2),
			logging: false,
			ignoreElements: (el) => {
				return el.hasAttribute("data-bug-report-modal");
			}
		})).toDataURL("image/png");
		return {
			success: true,
			dataUrl,
			blob: await (await fetch(dataUrl)).blob()
		};
	} catch (err) {
		return {
			success: false,
			error: err instanceof Error ? err.message : "Erro ao capturar ecrã"
		};
	}
}
function blobToFile(blob, filename) {
	return new File([blob], filename, { type: "image/png" });
}
function useBugReport() {
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const location = useLocation$1();
	const queryClient = useQueryClient();
	const [screenshotDataUrl, setScreenshotDataUrl] = (0, import_react.useState)(null);
	const [screenshotBlob, setScreenshotBlob] = (0, import_react.useState)(null);
	const [isCapturing, setIsCapturing] = (0, import_react.useState)(false);
	const [captureError, setCaptureError] = (0, import_react.useState)(null);
	const [attachmentFile, setAttachmentFile] = (0, import_react.useState)(null);
	const captureScreen = async () => {
		setIsCapturing(true);
		setCaptureError(null);
		const result = await captureScreenshot();
		if (result.success === true) {
			setScreenshotDataUrl(result.dataUrl);
			setScreenshotBlob(result.blob);
		} else setCaptureError(result.error);
		setIsCapturing(false);
	};
	const clearScreenshot = () => {
		setScreenshotDataUrl(null);
		setScreenshotBlob(null);
	};
	const clearAttachment = () => setAttachmentFile(null);
	const setAttachment = (file) => {
		if (!file) {
			setAttachmentFile(null);
			return null;
		}
		if (file.size > 5242880) return "Ficheiro demasiado grande (máx 5MB)";
		setAttachmentFile(file);
		return null;
	};
	const submit = useMutation({
		mutationFn: async (form) => {
			const ctx = collectBugReportContext(location.pathname);
			let screenshotUrl = null;
			let attachmentUrl = null;
			let attachmentName = null;
			let attachmentSize = null;
			const timestamp = Date.now();
			const userId = user?.id ?? "anon";
			if (screenshotBlob) try {
				const file = blobToFile(screenshotBlob, `screenshot-${timestamp}.png`);
				const path = `${userId}/screenshots/${timestamp}.png`;
				const { error } = await supabase$1.storage.from("bug-report-assets").upload(path, file, {
					cacheControl: "3600",
					upsert: false
				});
				if (!error) {
					const { data } = supabase$1.storage.from("bug-report-assets").getPublicUrl(path);
					screenshotUrl = data.publicUrl;
				} else console.warn("Screenshot upload failed:", error);
			} catch (e) {
				console.warn("Screenshot upload error:", e);
			}
			if (attachmentFile) try {
				const path = `${userId}/attachments/${timestamp}.${attachmentFile.name.split(".").pop()}`;
				const { error } = await supabase$1.storage.from("bug-report-assets").upload(path, attachmentFile, {
					cacheControl: "3600",
					upsert: false
				});
				if (!error) {
					const { data } = supabase$1.storage.from("bug-report-assets").getPublicUrl(path);
					attachmentUrl = data.publicUrl;
					attachmentName = attachmentFile.name;
					attachmentSize = attachmentFile.size;
				} else console.warn("Attachment upload failed:", error);
			} catch (e) {
				console.warn("Attachment upload error:", e);
			}
			const { data, error } = await supabase$1.from("bug_reports").insert({
				workspace_id: currentWorkspace?.id ?? null,
				user_id: user?.id ?? null,
				user_email: user?.email ?? null,
				user_name: user?.user_metadata?.full_name ?? null,
				title: form.title.trim(),
				description: form.description.trim(),
				category: form.category,
				priority: form.priority,
				route: ctx.route,
				browser_name: ctx.browserName,
				browser_version: ctx.browserVersion,
				os_name: ctx.osName,
				os_version: ctx.osVersion,
				screen_width: ctx.screenWidth,
				screen_height: ctx.screenHeight,
				viewport_width: ctx.viewportWidth,
				viewport_height: ctx.viewportHeight,
				user_agent: ctx.userAgent,
				app_version: ctx.appVersion,
				screenshot_url: screenshotUrl,
				attachment_url: attachmentUrl,
				attachment_name: attachmentName,
				attachment_size: attachmentSize
			}).select("ticket_number").single();
			if (error) throw error;
			return data.ticket_number;
		},
		onSuccess: () => {
			clearScreenshot();
			setAttachmentFile(null);
			queryClient.invalidateQueries({ queryKey: ["bug_reports"] });
		}
	});
	return {
		screenshotDataUrl,
		isCapturing,
		captureError,
		captureScreen,
		clearScreenshot,
		attachmentFile,
		setAttachment,
		clearAttachment,
		submit,
		isSubmitting: submit.isPending,
		ticketNumber: submit.data,
		submitError: submit.error,
		reset: () => {
			submit.reset();
			clearScreenshot();
			setAttachmentFile(null);
		}
	};
}
var CATEGORIES = [
	{
		value: "bug",
		label: "Bug / Erro",
		icon: "🐛",
		desc: "Algo não funciona como esperado"
	},
	{
		value: "question",
		label: "Dúvida",
		icon: "❓",
		desc: "Preciso de ajuda com uma funcionalidade"
	},
	{
		value: "suggestion",
		label: "Sugestão",
		icon: "💡",
		desc: "Ideia para melhorar o FastCRM"
	},
	{
		value: "performance",
		label: "Lentidão",
		icon: "🐢",
		desc: "A plataforma está lenta ou a bloquear"
	},
	{
		value: "other",
		label: "Outro",
		icon: "📌",
		desc: "Qualquer outra situação"
	}
];
var PRIORITIES = [
	{
		value: "low",
		label: "Baixa",
		className: "text-emerald-500 border-emerald-500/40 bg-emerald-500/5"
	},
	{
		value: "normal",
		label: "Normal",
		className: "text-muted-foreground border-border bg-secondary/30"
	},
	{
		value: "high",
		label: "Alta",
		className: "text-amber-500 border-amber-500/40 bg-amber-500/5"
	},
	{
		value: "critical",
		label: "Crítica",
		className: "text-destructive border-destructive/40 bg-destructive/5"
	}
];
function BugReportModal({ open, onClose }) {
	const ctx = collectBugReportContext(useLocation$1().pathname);
	const [title, setTitle] = (0, import_react.useState)("");
	const [description, setDescription] = (0, import_react.useState)("");
	const [category, setCategory] = (0, import_react.useState)("bug");
	const [priority, setPriority] = (0, import_react.useState)("normal");
	const [showContext, setShowContext] = (0, import_react.useState)(false);
	const [attachmentError, setAttachmentError] = (0, import_react.useState)(null);
	const fileRef = (0, import_react.useRef)(null);
	const { screenshotDataUrl, isCapturing, captureError, captureScreen, clearScreenshot, attachmentFile, setAttachment, clearAttachment, submit, isSubmitting, ticketNumber, reset } = useBugReport();
	const handleClose = () => {
		if (isSubmitting) return;
		reset();
		setTitle("");
		setDescription("");
		setCategory("bug");
		setPriority("normal");
		setAttachmentError(null);
		onClose();
	};
	const handleSubmit = async () => {
		if (!title.trim() || !description.trim()) return;
		await submit.mutateAsync({
			title,
			description,
			category,
			priority
		});
	};
	const handleFileChange = (e) => {
		const file = e.target.files?.[0] ?? null;
		const err = setAttachment(file);
		setAttachmentError(err);
		e.target.value = "";
	};
	const isFormValid = title.trim().length >= 5 && description.trim().length >= 10;
	if (ticketNumber) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (v) => !v && handleClose(),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
			className: "max-w-md p-0 gap-0",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col items-center py-12 px-8 text-center",
				"data-bug-report-modal": true,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheckBig, { className: "w-8 h-8 text-emerald-500" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-lg font-semibold text-foreground mb-2",
						children: "Problema reportado com sucesso"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground mb-6",
						children: "A equipa FastCRM foi notificada e irá analisar o teu reporte."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-secondary rounded-lg px-6 py-4 mb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground mb-1",
							children: "Número de ticket"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-2xl font-mono font-bold text-foreground",
							children: ticketNumber
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground mb-6",
						children: "Guarda este número para referência futura."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: handleClose,
						className: "px-6 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors",
						children: "Fechar"
					})
				]
			})
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (v) => !v && handleClose(),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
			className: "max-w-lg p-0 gap-0 max-h-[90vh] flex flex-col",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col h-full relative",
				"data-bug-report-modal": true,
				children: [
					isSubmitting && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "absolute inset-0 bg-background/80 backdrop-blur-xs z-50 flex flex-col items-center justify-center gap-3 rounded-lg",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-8 h-8 animate-spin text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "A enviar o teu reporte..."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between px-5 py-4 border-b border-border shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-lg",
								children: "🐛"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-foreground",
								children: "Reportar Problema"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: handleClose,
							className: "text-muted-foreground hover:text-foreground transition-colors",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 overflow-y-auto px-5 py-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground block mb-2",
									children: "Tipo de problema"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-5 gap-2",
									children: CATEGORIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => setCategory(c.value),
										title: c.desc,
										className: `flex flex-col items-center gap-1 py-2 px-1 rounded-md border text-center transition-colors ${category === c.value ? "border-primary bg-primary/5" : "border-border hover:bg-secondary/50"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-lg",
											children: c.icon
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] leading-tight",
											children: c.label
										})]
									}, c.value))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-xs font-medium text-muted-foreground block mb-1.5",
										children: "Título *"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: title,
										onChange: (e) => setTitle(e.target.value),
										placeholder: "Resume o problema em poucas palavras",
										maxLength: 120,
										className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex justify-end mt-1",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[10px] text-muted-foreground",
											children: [title.length, "/120"]
										})
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-xs font-medium text-muted-foreground block mb-1.5",
										children: "Descrição *"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										value: description,
										onChange: (e) => setDescription(e.target.value),
										placeholder: "Descreve o que aconteceu, o que estavas a fazer e o que esperavas que acontecesse...",
										rows: 4,
										maxLength: 2e3,
										className: "w-full px-3 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary resize-y min-h-[96px]"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex justify-end mt-1",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[10px] text-muted-foreground",
											children: [description.length, "/2000"]
										})
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-medium text-muted-foreground block mb-2",
									children: "Prioridade percebida"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex gap-2 flex-wrap",
									children: PRIORITIES.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setPriority(p.value),
										className: `px-3.5 py-1 rounded-full border text-xs transition-colors ${priority === p.value ? p.className + " font-medium" : "border-border text-muted-foreground hover:bg-secondary/50"}`,
										children: p.label
									}, p.value))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-xs font-medium text-muted-foreground block mb-2",
										children: "Captura de ecrã"
									}),
									screenshotDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "border border-border rounded-lg overflow-hidden relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: screenshotDataUrl,
											alt: "Captura de ecrã",
											className: "w-full max-h-40 object-cover"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: clearScreenshot,
											className: "absolute top-1.5 right-1.5 bg-black/60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-black/80",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3 h-3" })
										})]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: captureScreen,
										disabled: isCapturing,
										className: "w-full py-3 border border-dashed border-border rounded-lg bg-secondary/30 text-muted-foreground text-xs flex items-center justify-center gap-2 hover:bg-secondary/60 disabled:opacity-50 transition-colors",
										children: isCapturing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }), "A capturar..."] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5" }), "Capturar ecrã actual"] })
									}),
									captureError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-destructive mt-1",
										children: captureError
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-xs font-medium text-muted-foreground block mb-2",
										children: ["Ficheiro adicional", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-normal ml-1.5 text-muted-foreground/60",
											children: "(opcional, máx 5MB)"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: fileRef,
										type: "file",
										onChange: handleFileChange,
										accept: ".png,.jpg,.jpeg,.pdf,.txt,.csv,.xlsx,.zip",
										className: "hidden"
									}),
									attachmentFile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 px-3 py-2.5 border border-border rounded-md bg-secondary/30",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Paperclip, { className: "w-4 h-4 text-muted-foreground shrink-0" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex-1 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-medium text-foreground truncate",
													children: attachmentFile.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[10px] text-muted-foreground",
													children: [(attachmentFile.size / 1024).toFixed(0), " KB"]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: clearAttachment,
												className: "text-muted-foreground hover:text-foreground",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" })
											})
										]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										onClick: () => fileRef.current?.click(),
										className: "w-full py-2.5 border border-dashed border-border rounded-md text-muted-foreground/60 text-xs flex items-center justify-center gap-2 hover:bg-secondary/30 transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Paperclip, { className: "w-3.5 h-3.5" }), "Adicionar ficheiro (imagem, PDF, CSV...)"]
									}),
									attachmentError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-destructive mt-1",
										children: attachmentError
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border border-border rounded-md overflow-hidden mb-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setShowContext(!showContext),
									className: "w-full flex items-center justify-between px-3.5 py-2.5 bg-secondary/40 hover:bg-secondary/60 transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sm",
											children: "🔍"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-medium text-muted-foreground",
											children: "Contexto automático incluído"
										})]
									}), showContext ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3.5 h-3.5 text-muted-foreground" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5 text-muted-foreground" })]
								}), showContext && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "px-3.5 py-3 space-y-1",
									children: [
										["Página", ctx.route],
										["Browser", `${ctx.browserName} ${ctx.browserVersion}`],
										["Sistema", `${ctx.osName} ${ctx.osVersion}`],
										["Resolução", `${ctx.viewportWidth}×${ctx.viewportHeight}px`],
										["Versão", ctx.appVersion]
									].map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-muted-foreground w-16 shrink-0",
											children: k
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-foreground/80 font-mono",
											children: v
										})]
									}, k))
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2.5 px-5 py-3.5 border-t border-border shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: handleClose,
							className: "flex-1 py-2 border border-border rounded-md text-sm text-muted-foreground hover:bg-secondary/50 transition-colors",
							children: "Cancelar"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: handleSubmit,
							disabled: !isFormValid || isSubmitting,
							className: `flex-[2] py-2 rounded-md text-sm font-medium transition-colors ${isFormValid ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-secondary text-muted-foreground cursor-not-allowed"}`,
							children: "Enviar reporte"
						})]
					})
				]
			})
		})
	});
}
function HelpSupportDropdown() {
	const { t } = useTranslation("nav");
	const [kbOpen, setKbOpen] = (0, import_react.useState)(false);
	const [shortcutsOpen, setShortcutsOpen] = (0, import_react.useState)(false);
	const [bugReportOpen, setBugReportOpen] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const handler = (e) => {
			const tag = e.target?.tagName?.toLowerCase();
			const isTyping = [
				"input",
				"textarea",
				"select"
			].includes(tag) || e.target?.isContentEditable;
			if (e.key === "?" && !isTyping && !e.metaKey && !e.ctrlKey && !e.altKey) {
				e.preventDefault();
				setShortcutsOpen((v) => !v);
			}
		};
		document.addEventListener("keydown", handler);
		return () => document.removeEventListener("keydown", handler);
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				size: "icon",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleQuestionMark, { className: "h-5 w-5" })
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
			align: "end",
			className: "w-56",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-2 py-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium",
						children: t("helpSupport")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: t("helpResources")
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
					onClick: () => setKbOpen(true),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "mr-2 h-4 w-4" }), t("knowledgeBase")]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
					onClick: () => toast.info(t("tutorialsWip")),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "mr-2 h-4 w-4" }), t("videoTutorials")]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
					onClick: () => window.open("https://docs.lovable.dev", "_blank"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "mr-2 h-4 w-4" }),
						t("documentation"),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "ml-auto h-3 w-3 text-muted-foreground" })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
					onClick: () => setShortcutsOpen(true),
					className: "flex items-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Keyboard, { className: "mr-2 h-4 w-4" }),
						t("keyboardShortcuts"),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutCombo, {
								keys: ["?"],
								size: "sm"
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
					onClick: () => toast.info(t("tipsEnabled")),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lightbulb, { className: "mr-2 h-4 w-4" }), t("tipsAndTricks")]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
					onClick: () => toast.info(t("supportChatWip")),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "mr-2 h-4 w-4" }), t("supportChat")]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
					onClick: () => setBugReportOpen(true),
					className: "text-destructive",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bug, { className: "mr-2 h-4 w-4" }), t("reportBug")]
				})
			]
		})] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KnowledgeBaseHelpModal, {
			open: kbOpen,
			onOpenChange: setKbOpen
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyboardShortcutsModal, {
			open: shortcutsOpen,
			onOpenChange: setShortcutsOpen
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BugReportModal, {
			open: bugReportOpen,
			onClose: () => setBugReportOpen(false)
		})
	] });
}
var BLOCK_DEFINITIONS = [
	{
		key: "strategy",
		title: "Estratégia",
		icon: "🎯",
		description: "Visão, missão, posicionamento e vantagem competitiva",
		fields: [
			"business_model",
			"business_description",
			"active_strategies"
		]
	},
	{
		key: "offers",
		title: "Ofertas & Produtos",
		icon: "💼",
		description: "O que vendes, para quem, a que preço e com que diferencial",
		fields: [
			"offers",
			"pricing_model",
			"average_ticket"
		]
	},
	{
		key: "team",
		title: "Equipa",
		icon: "👥",
		description: "Quem faz o quê, competências e responsabilidades",
		fields: ["team_size", "team_roles"]
	},
	{
		key: "goals",
		title: "Metas & OKRs",
		icon: "🏆",
		description: "Objectivos do trimestre, métricas e targets",
		fields: [
			"monthly_revenue_target",
			"quarterly_revenue_target",
			"annual_revenue_target",
			"deals_target_monthly"
		]
	},
	{
		key: "icp",
		title: "Cliente Ideal (ICP)",
		icon: "🎯",
		description: "Perfil do cliente ideal, dores, motivações e onde encontrá-lo",
		fields: [
			"icp_description",
			"icp_industries",
			"icp_company_size",
			"icp_decision_maker",
			"icp_pain_points"
		]
	},
	{
		key: "process",
		title: "Processos",
		icon: "⚙️",
		description: "Fluxos de trabalho, automações e como opera o negócio",
		fields: [
			"sales_process_steps",
			"sales_cycle_days",
			"follow_up_sla_hours"
		]
	},
	{
		key: "business_model",
		title: "Modelo de Negócio",
		icon: "💰",
		description: "Como gera receita, estrutura de preços e margens",
		fields: [
			"business_model",
			"pricing_model",
			"average_ticket"
		]
	},
	{
		key: "scripts",
		title: "Scripts & Objeções",
		icon: "🛡️",
		description: "Objeções comuns, scripts de vendas e estratégias de resposta",
		fields: ["objections_common", "scripts"]
	}
];
function isFieldFilled(value) {
	if (value === null || value === void 0) return false;
	if (typeof value === "string") return value.trim().length > 0;
	if (Array.isArray(value)) return value.length > 0;
	if (typeof value === "number") return value > 0;
	return !!value;
}
function useContextScore(data) {
	const blocks = (0, import_react.useMemo)(() => {
		if (!data) return BLOCK_DEFINITIONS.map((def) => ({
			key: def.key,
			title: def.title,
			icon: def.icon,
			description: def.description,
			fillPercent: 0,
			updatedAt: null,
			staleDays: 999,
			state: "empty"
		}));
		const updatedAt = data.updated_at;
		const staleDays = updatedAt ? Math.floor((Date.now() - new Date(updatedAt).getTime()) / 864e5) : 999;
		return BLOCK_DEFINITIONS.map((def) => {
			const filled = def.fields.filter((f) => isFieldFilled(data[f])).length;
			const fillPercent = Math.round(filled / def.fields.length * 100);
			let state = "empty";
			if (fillPercent === 0) state = "empty";
			else if (staleDays > 30) state = "stale";
			else if (staleDays > 14) state = "aging";
			else state = "filled";
			return {
				key: def.key,
				title: def.title,
				icon: def.icon,
				description: def.description,
				fillPercent,
				updatedAt,
				staleDays,
				state
			};
		});
	}, [data]);
	return {
		blocks,
		globalScore: (0, import_react.useMemo)(() => {
			if (blocks.length === 0) return 0;
			return Math.round(blocks.reduce((sum, b) => sum + b.fillPercent, 0) / blocks.length);
		}, [blocks]),
		emptyCount: blocks.filter((b) => b.state === "empty").length,
		totalBlocks: blocks.length
	};
}
function ContextScoreIndicator() {
	const { data } = useBusinessContext();
	const { globalScore } = useContextScore(data);
	const navigate = useNavigate$1();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
		asChild: true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			onClick: () => navigate("/dashboard/context-os"),
			className: cn("flex items-center gap-1 h-9 px-2 rounded-md text-xs font-semibold transition-colors hover:bg-muted", globalScore >= 80 ? "text-emerald-500" : globalScore >= 50 ? "text-amber-500" : "text-destructive"),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Brain, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [globalScore, "%"] })]
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-xs",
		children: "Context Score — quanto mais completo, mais inteligente fica a IA"
	}) })] });
}
var Popover = Popover$1;
var PopoverTrigger = PopoverTrigger$1;
var PopoverContent = import_react.forwardRef(({ className, align = "center", sideOffset = 4, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverPortal, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverContent$1, {
	ref,
	align,
	sideOffset,
	className: cn("z-50 w-72 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2", className),
	...props
}) }));
PopoverContent.displayName = PopoverContent$1.displayName;
function useAdminNotifications() {
	const { currentWorkspace } = useWorkspace();
	const qc = useQueryClient();
	const wsId = currentWorkspace?.id;
	const { user } = useAuth();
	const uid = user?.id;
	const query = useQuery({
		queryKey: [
			"admin-notifications",
			wsId,
			uid
		],
		queryFn: async () => {
			let q = supabase$1.from("admin_notifications").select("*").eq("workspace_id", wsId);
			if (uid) q = q.or(`user_id.is.null,user_id.eq.${uid}`);
			const { data, error } = await q.order("created_at", { ascending: false }).limit(50);
			if (error) throw error;
			return data;
		},
		enabled: !!wsId,
		refetchInterval: 3e4
	});
	(0, import_react.useEffect)(() => {
		if (!wsId) return;
		const channel = supabase$1.channel(`admin-notifications-${wsId}`).on("postgres_changes", {
			event: "INSERT",
			schema: "public",
			table: "admin_notifications",
			filter: `workspace_id=eq.${wsId}`
		}, () => {
			qc.invalidateQueries({ queryKey: ["admin-notifications", wsId] });
		}).subscribe();
		return () => {
			supabase$1.removeChannel(channel);
		};
	}, [wsId, qc]);
	const markAsRead = useMutation({
		mutationFn: async (id) => {
			const { error } = await supabase$1.from("admin_notifications").update({ is_read: true }).eq("id", id);
			if (error) throw error;
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["admin-notifications", wsId] });
		}
	});
	const markAllAsRead = useMutation({
		mutationFn: async () => {
			let q = supabase$1.from("admin_notifications").update({ is_read: true }).eq("workspace_id", wsId).eq("is_read", false);
			if (uid) q = q.or(`user_id.is.null,user_id.eq.${uid}`);
			const { error } = await q;
			if (error) throw error;
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["admin-notifications", wsId] });
		}
	});
	const unreadCount = (query.data || []).filter((n) => !n.is_read).length;
	return {
		notifications: query.data || [],
		isLoading: query.isLoading,
		unreadCount,
		markAsRead,
		markAllAsRead
	};
}
var DEFAULTS = {
	channel_email: true,
	channel_push: true,
	channel_in_app: true,
	type_new_leads: true,
	type_deal_updates: true,
	type_mentions: true
};
function useUserNotificationPreferences() {
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const qc = useQueryClient();
	const userId = user?.id;
	const wsId = currentWorkspace?.id;
	const queryKey = [
		"user-notification-preferences",
		userId,
		wsId
	];
	const query = useQuery({
		queryKey,
		queryFn: async () => {
			const { data, error } = await supabase$1.from("user_notification_preferences").select("*").eq("user_id", userId).eq("workspace_id", wsId).maybeSingle();
			if (error) throw error;
			return data;
		},
		enabled: !!userId && !!wsId
	});
	const upsert = useMutation({
		mutationFn: async (updates) => {
			const payload = {
				user_id: userId,
				workspace_id: wsId,
				...DEFAULTS,
				...query.data || {},
				...updates,
				updated_at: (/* @__PURE__ */ new Date()).toISOString()
			};
			delete payload.id;
			const { data, error } = await supabase$1.from("user_notification_preferences").upsert(payload, { onConflict: "user_id,workspace_id" }).select().single();
			if (error) throw error;
			return data;
		},
		onSuccess: () => {
			qc.invalidateQueries({ queryKey });
		}
	});
	return {
		preferences: query.data ? query.data : { ...DEFAULTS },
		isLoading: query.isLoading,
		updatePreferences: upsert.mutate,
		saving: upsert.isPending
	};
}
/**
* Ordem das tarefas: primeiro o dia (Europe/Lisbon, ver taskDue.ts), dentro do mesmo dia a
* importância (Alta → Média → Baixa) e depois a hora (dia inteiro primeiro). Sem data no fim.
* Lógica pura, usada pela Lista, pelo Foco de hoje e pela Agenda.
*/
var RANK = {
	high: 0,
	medium: 1,
	low: 2
};
/** Prioridade normalizada: valores antigos («urgent») contam como Alta; vazio conta como Média. */
function normalizeTaskPriority(value) {
	if (value === "high" || value === "urgent") return "high";
	if (value === "low") return "low";
	return "medium";
}
function compareTasksByDayAndPriority(a, b) {
	const dayA = taskDueYmd(a.due_at);
	const dayB = taskDueYmd(b.due_at);
	if (dayA !== dayB) {
		if (!dayA) return 1;
		if (!dayB) return -1;
		return dayA < dayB ? -1 : 1;
	}
	const rank = RANK[normalizeTaskPriority(a.priority)] - RANK[normalizeTaskPriority(b.priority)];
	if (rank !== 0) return rank;
	const timedA = taskDueHasTime(a.due_at);
	if (timedA !== taskDueHasTime(b.due_at)) return timedA ? 1 : -1;
	return new Date(a.due_at ?? 0).getTime() - new Date(b.due_at ?? 0).getTime();
}
/**
* Tarefas da pessoa: atribuídas a ela, ou sem responsável (de toda a equipa — muitas tarefas
* são criadas sem responsável e sem autor gravado, e não podem ficar sem aviso).
*/
function isMyTask(task, userId) {
	return task.assigned_to ? task.assigned_to === userId : true;
}
function myTaskSummary(tasks, userId, now = /* @__PURE__ */ new Date()) {
	const mine = tasks.filter((t) => (t.status ?? "pending") === "pending" && isMyTask(t, userId));
	const overdue = mine.filter((t) => taskDueBucket(t, now) === "overdue").sort(compareTasksByDayAndPriority);
	const today = mine.filter((t) => taskDueBucket(t, now) === "today").sort(compareTasksByDayAndPriority);
	return {
		overdue,
		today,
		total: overdue.length + today.length
	};
}
/** Tarefas com hora marcada que vencem nos próximos `minutes` minutos (ainda não atrasadas). */
function dueSoonTasks(tasks, now = /* @__PURE__ */ new Date(), minutes = 15) {
	const limit = now.getTime() + minutes * 6e4;
	return tasks.filter((t) => {
		if (!t.due_at || !taskDueHasTime(t.due_at)) return false;
		const at = new Date(t.due_at).getTime();
		return at > now.getTime() && at <= limit;
	});
}
var plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** «3 tarefas para hoje · 1 atrasada» */
function summaryText(summary) {
	const parts = [];
	if (summary.today.length) parts.push(`${plural(summary.today.length, "tarefa", "tarefas")} para hoje`);
	if (summary.overdue.length) parts.push(plural(summary.overdue.length, "atrasada", "atrasadas"));
	return parts.join(" · ");
}
/**
* Tarefas pendentes da pessoa com prazo até amanhã (atrasadas incluídas), para o sino e os avisos.
* Consulta leve (só colunas necessárias, só prazos próximos) para não pesar em todas as páginas;
* a chave fica debaixo de ["tasks", workspace] para qualquer criação/edição de tarefa a atualizar.
*/
function useTaskReminders() {
	const { currentWorkspace } = useWorkspace();
	const workspaceClient = useOptionalWorkspaceInstance()?.workspaceClient ?? supabase$1;
	const { user } = useAuth();
	const wsId = currentWorkspace?.id;
	const uid = user?.id;
	const [now, setNow] = (0, import_react.useState)(() => /* @__PURE__ */ new Date());
	(0, import_react.useEffect)(() => {
		const t = window.setInterval(() => setNow(/* @__PURE__ */ new Date()), 6e4);
		return () => window.clearInterval(t);
	}, []);
	const query = useQuery({
		queryKey: [
			"tasks",
			wsId,
			"reminders",
			uid
		],
		enabled: !!wsId && !!uid,
		refetchInterval: 3e5,
		staleTime: 6e4,
		queryFn: async () => {
			const until = new Date(Date.now() + 1728e5).toISOString();
			const { data, error } = await workspaceClient.from("tasks").select("id, title, due_at, status, assigned_to, priority, related_type, related_id").eq("workspace_id", wsId).eq("status", "pending").not("due_at", "is", null).lte("due_at", until).or(`assigned_to.eq.${uid},assigned_to.is.null`).order("due_at", { ascending: true }).limit(300);
			if (error) return [];
			return data ?? [];
		}
	});
	const tasks = (0, import_react.useMemo)(() => query.data ?? [], [query.data]);
	return {
		tasks,
		summary: (0, import_react.useMemo)(() => uid ? myTaskSummary(tasks, uid, now) : {
			overdue: [],
			today: [],
			total: 0
		}, [
			tasks,
			uid,
			now
		]),
		now,
		userId: uid,
		workspaceId: wsId,
		isLoading: query.isLoading
	};
}
var typeIcons = {
	lead: UserPlus,
	new_order: ShoppingBag,
	low_stock: TriangleAlert,
	team_note: StickyNote,
	team_mention: AtSign,
	rfq_deadline: Timer,
	trial_expiring: Timer,
	alert: TriangleAlert,
	task_due: ListTodo
};
var typeColors = {
	lead: "text-primary bg-primary/10",
	new_order: "text-success bg-success/10",
	low_stock: "text-warning bg-warning/10",
	team_note: "text-blue-500 bg-blue-500/10",
	team_mention: "text-orange-500 bg-orange-500/10",
	rfq_deadline: "text-red-500 bg-red-500/10",
	trial_expiring: "text-amber-600 bg-amber-500/10",
	alert: "text-red-500 bg-red-500/10",
	task_due: "text-emerald-600 bg-emerald-500/10"
};
function NotificationBell() {
	const { notifications, unreadCount, markAsRead, markAllAsRead, isLoading } = useAdminNotifications();
	const { preferences } = useUserNotificationPreferences();
	const [open, setOpen] = (0, import_react.useState)(false);
	const navigate = useNavigate$1();
	const inAppEnabled = preferences.channel_in_app ?? true;
	const { summary: taskSummary, now } = useTaskReminders();
	const badgeCount = unreadCount + taskSummary.total;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Popover, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				size: "icon",
				className: "relative",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "h-5 w-5" }), inAppEnabled && badgeCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "absolute -top-0.5 -right-0.5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full h-5 min-w-[20px] flex items-center justify-center px-1",
					children: badgeCount > 99 ? "99+" : badgeCount
				})]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PopoverContent, {
			className: "w-[380px] p-0",
			align: "end",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between px-4 py-3 border-b",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
						className: "font-semibold text-sm",
						children: "Notificações"
					}), unreadCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "ghost",
						size: "sm",
						className: "text-xs h-7 gap-1",
						onClick: () => markAllAsRead.mutate(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, { className: "h-3.5 w-3.5" }), "Marcar tudo como lido"]
					})]
				}),
				inAppEnabled && taskSummary.total > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "flex w-full items-center gap-3 border-b px-4 py-3 text-left hover:bg-muted/50 transition-colors",
					onClick: () => {
						setOpen(false);
						navigate(`/dashboard/tasks?vista=agenda&dia=${lisbonTodayYmd(now)}`);
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: cn("h-8 w-8 rounded-full flex items-center justify-center shrink-0", taskSummary.overdue.length ? "text-red-500 bg-red-500/10" : "text-emerald-500 bg-emerald-500/10"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListTodo, { className: "h-4 w-4" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium",
									children: "Tarefas"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground truncate",
									children: summaryText(taskSummary)
								}),
								[...taskSummary.overdue, ...taskSummary.today][0] && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] text-muted-foreground truncate mt-0.5",
									children: ["Primeira: ", [...taskSummary.overdue, ...taskSummary.today][0].title]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4 text-muted-foreground" })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
					className: "max-h-[400px]",
					children: !inAppEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-8 text-center text-sm text-muted-foreground",
						children: "Notificações na app desativadas"
					}) : isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-8 text-center text-sm text-muted-foreground",
						children: "A carregar..."
					}) : notifications.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-8 text-center text-sm text-muted-foreground",
						children: "Sem notificações"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y",
						children: notifications.map((n) => {
							const Icon = typeIcons[n.type] || Info;
							const colorClass = typeColors[n.type] || "text-muted-foreground bg-muted";
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: cn("flex gap-3 px-4 py-3 hover:bg-muted/50 transition-colors cursor-pointer", !n.is_read && "bg-primary/5"),
								onClick: () => {
									if (!n.is_read) markAsRead.mutate(n.id);
									const meta = n.metadata ?? null;
									const leadId = meta?.lead_id;
									if (n.type === "lead") {
										setOpen(false);
										navigate(leadId ? `/dashboard/leads/${leadId}` : "/dashboard/leads");
									} else if (typeof meta?.link === "string" && meta.link.startsWith("/")) {
										setOpen(false);
										navigate(meta.link);
									}
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: cn("h-8 w-8 rounded-full flex items-center justify-center shrink-0", colorClass),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex-1 min-w-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: cn("text-sm font-medium truncate", !n.is_read && "text-foreground"),
												children: n.title
											}), !n.is_read && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2 w-2 rounded-full bg-primary shrink-0" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-muted-foreground line-clamp-2 mt-0.5",
											children: n.message
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-muted-foreground mt-1",
											children: formatDistanceToNow(new Date(n.created_at), {
												addSuffix: true,
												locale: pt
											})
										})
									]
								})]
							}, n.id);
						})
					})
				})
			]
		})]
	});
}
/**
* Aviso de lead nova: fica no ecrã até ser fechado, toca um som curto e, com o separador
* em segundo plano, mostra uma notificação do sistema (se a pessoa autorizou).
* Também avisa das leads paradas há mais de 15 minutos.
*/
function NewLeadToastListener() {
	const { currentWorkspace } = useWorkspace();
	const { user } = useAuth();
	const navigate = useNavigate$1();
	const wsId = currentWorkspace?.id;
	const uid = user?.id;
	const recent = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	(0, import_react.useEffect)(() => {
		if (!wsId) return;
		const channel = supabase$1.channel(`new-lead-toast-${wsId}-${Math.random().toString(36).slice(2)}`).on("postgres_changes", {
			event: "INSERT",
			schema: "public",
			table: "admin_notifications",
			filter: `workspace_id=eq.${wsId}`
		}, (payload) => {
			const n = payload.new;
			if (n.type !== "lead" && n.type !== "lead_stale") return;
			if (n.user_id && n.user_id !== uid) return;
			const leadId = n.metadata?.lead_id ?? null;
			const key = `${n.type}:${leadId ?? n.title}`;
			const now = Date.now();
			const last = recent.current.get(key);
			if (last && now - last < 6e4) return;
			recent.current.set(key, now);
			const open = () => navigate(leadId ? `/dashboard/leads/${leadId}` : "/dashboard/leads");
			const stale = n.type === "lead_stale";
			const title = n.title || (stale ? "Lead à espera de contacto" : "Nova lead");
			(stale ? toast.warning : toast.success)(title, {
				id: key,
				description: n.message ?? void 0,
				duration: Infinity,
				closeButton: true,
				action: {
					label: "Abrir lead",
					onClick: open
				},
				cancel: !stale && desktopAlertsState() === "default" ? {
					label: "Avisar no computador",
					onClick: () => void enableDesktopAlerts()
				} : void 0
			});
			if (!stale) playArrivalChime();
			showDesktopAlert(title, n.message ?? void 0, open);
			emitLeadsChanged();
		}).subscribe();
		return () => {
			supabase$1.removeChannel(channel);
		};
	}, [
		wsId,
		uid,
		navigate
	]);
	return null;
}
function taskLink(task) {
	if (task.related_id) {
		if (task.related_type === "lead") return `/dashboard/leads/${task.related_id}`;
		if (task.related_type === "contact") return `/dashboard/contacts/${task.related_id}`;
		if (task.related_type === "company") return `/dashboard/companies/${task.related_id}`;
	}
	return "/dashboard/tasks";
}
/**
* Avisos de tarefas: um resumo das tarefas do dia na primeira abertura de cada dia e um aviso
* 15 minutos antes de cada tarefa com hora marcada (com notificação do sistema se autorizada).
* Funciona enquanto o FastCRM está aberto num separador.
*/
function TaskReminderListener() {
	const navigate = useNavigate$1();
	const { summary, now, userId, workspaceId, isLoading } = useTaskReminders();
	const today = lisbonTodayYmd(now);
	(0, import_react.useEffect)(() => {
		if (isLoading || !userId || !workspaceId || summary.total === 0) return;
		const key = `fastcrm:task-digest:${workspaceId}:${userId}`;
		if (safeStorageGet("local", key) === today) return;
		safeStorageSet("local", key, today);
		const text = summaryText(summary);
		const open = () => navigate(`/dashboard/tasks?vista=agenda&dia=${today}`);
		(summary.overdue.length ? toast.warning : toast.info)("Tarefas de hoje", {
			id: `task-digest-${today}`,
			description: text,
			duration: 2e4,
			closeButton: true,
			action: {
				label: "Ver tarefas",
				onClick: open
			},
			cancel: desktopAlertsState() === "default" ? {
				label: "Avisar no computador",
				onClick: () => void enableDesktopAlerts()
			} : void 0
		});
		showDesktopAlert("Tarefas de hoje", text, open);
	}, [
		isLoading,
		userId,
		workspaceId,
		summary,
		today,
		navigate
	]);
	(0, import_react.useEffect)(() => {
		if (!userId || !workspaceId) return;
		const soon = dueSoonTasks(summary.today, now);
		if (soon.length === 0) return;
		const key = `fastcrm:task-soon:${workspaceId}:${userId}:${today}`;
		let notified = [];
		try {
			notified = JSON.parse(safeStorageGet("local", key) ?? "[]");
		} catch {
			notified = [];
		}
		const fresh = soon.filter((t) => !notified.includes(t.id));
		if (fresh.length === 0) return;
		safeStorageSet("local", key, JSON.stringify([...notified, ...fresh.map((t) => t.id)].slice(-200)));
		for (const task of fresh) {
			const time = taskDueTimeLabel(task.due_at);
			const open = () => navigate(taskLink(task));
			const description = time ? `Às ${time}` : void 0;
			toast.warning(task.title, {
				id: `task-soon-${task.id}`,
				description: description ? `${description} · daqui a poucos minutos` : void 0,
				duration: Infinity,
				closeButton: true,
				action: {
					label: "Abrir",
					onClick: open
				}
			});
			showDesktopAlert(`Tarefa: ${task.title}`, description, open);
		}
	}, [
		summary,
		now,
		userId,
		workspaceId,
		today,
		navigate
	]);
	return null;
}
function useUnreadCount() {
	const { user } = useAuth();
	return useQuery({
		queryKey: [
			"dm",
			"unread",
			user?.id
		],
		enabled: !!user?.id,
		refetchInterval: 3e4,
		queryFn: async () => {
			const { data, error } = await supabase$1.rpc("dm_unread_count");
			if (error) throw error;
			return data ?? 0;
		}
	});
}
function MessagesTopBarButton() {
	const navigate = useNavigate$1();
	const { data: unread = 0 } = useUnreadCount();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
		asChild: true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "ghost",
			size: "icon",
			className: "relative h-9 w-9",
			onClick: () => navigate("/messages"),
			"aria-label": "Mensagens",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-4 w-4" }), unread > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
				className: "absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 text-[10px] flex items-center justify-center rounded-full",
				variant: "destructive",
				children: unread > 99 ? "99+" : unread
			})]
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-xs",
		children: "Mensagens internas"
	}) })] });
}
function LanguageSelector({ variant = "ghost", showLabel = false, className }) {
	const { i18n } = useTranslation();
	const currentLang = supportedLanguages.find((l) => l.code === i18n.language) || supportedLanguages[0];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
		asChild: true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant,
			size: showLabel ? "sm" : "icon",
			className,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-base leading-none",
					children: currentLang.flag
				}),
				showLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ml-1.5 text-xs",
					children: currentLang.code.toUpperCase()
				}),
				!showLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-4 w-4 sr-only" })
			]
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuContent, {
		align: "end",
		className: "min-w-[140px]",
		children: supportedLanguages.map((lang) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
			onClick: () => i18n.changeLanguage(lang.code),
			className: i18n.language === lang.code ? "bg-accent" : "",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-base mr-2",
				children: lang.flag
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: lang.label
			})]
		}, lang.code))
	})] });
}
var _open = false;
var _payload = {};
var _listeners = [];
function notify() {
	_listeners.forEach((l) => l());
}
function triggerNoCreditsDialog(payload) {
	_payload = payload || {};
	_open = true;
	notify();
}
function useNoCreditsDialog() {
	const [, forceRender] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		const listener = () => forceRender((n) => n + 1);
		_listeners.push(listener);
		return () => {
			_listeners = _listeners.filter((l) => l !== listener);
		};
	}, []);
	const setOpen = (0, import_react.useCallback)((open) => {
		_open = open;
		if (!open) _payload = {};
		notify();
	}, []);
	return {
		open: _open,
		actionLabel: _payload.actionLabel,
		creditsNeeded: _payload.creditsNeeded,
		setOpen
	};
}
var supabase = supabase$1;
function useCreditWallet() {
	const { currentWorkspace } = useWorkspace();
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const workspaceId = currentWorkspace?.id;
	const { data: wallet, isLoading: walletLoading } = useQuery({
		queryKey: ["credit-wallet", workspaceId],
		queryFn: async () => {
			if (!workspaceId) return null;
			const { data, error } = await supabase.from("credit_wallets").select("*").eq("workspace_id", workspaceId).maybeSingle();
			if (error) throw error;
			return data;
		},
		enabled: !!workspaceId,
		staleTime: 3e4
	});
	const { data: pricingRules = [] } = useQuery({
		queryKey: ["credit-pricing-rules"],
		queryFn: async () => {
			const { data, error } = await supabase.from("credit_pricing_rules").select("*").eq("is_active", true).order("credits_cost", { ascending: true });
			if (error) throw error;
			return data;
		},
		staleTime: 3e5
	});
	const { data: ledger = [], isLoading: ledgerLoading } = useQuery({
		queryKey: ["credit-ledger", workspaceId],
		queryFn: async () => {
			if (!workspaceId) return [];
			const { data, error } = await supabase.from("credit_ledger").select("*").eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(50);
			if (error) throw error;
			return data;
		},
		enabled: !!workspaceId,
		staleTime: 3e4
	});
	const getCost = (actionKey) => {
		return pricingRules.find((r) => r.action_key === actionKey)?.credits_cost ?? 0;
	};
	const getRule = (actionKey) => {
		return pricingRules.find((r) => r.action_key === actionKey);
	};
	const canAfford = (actionKey) => {
		const cost = getCost(actionKey);
		return (wallet?.balance ?? 0) >= cost;
	};
	const consumeCredits = useMutation({
		mutationFn: async ({ actionKey, idempotencyKey, referenceType, referenceId, metadata }) => {
			if (!workspaceId || !user) throw new Error("Não autenticado");
			const { data, error } = await supabase.rpc("consume_funnel_credits", {
				p_workspace_id: workspaceId,
				p_user_id: user.id,
				p_action_key: actionKey,
				p_idempotency_key: idempotencyKey || null,
				p_reference_type: referenceType || null,
				p_reference_id: referenceId || null,
				p_metadata: metadata || {}
			});
			if (error) throw error;
			const result = data?.[0];
			if (!result?.success) throw new Error(result?.message || "Erro ao consumir créditos");
			return result;
		},
		onSuccess: (result) => {
			queryClient.invalidateQueries({ queryKey: ["credit-wallet", workspaceId] });
			queryClient.invalidateQueries({ queryKey: ["credit-ledger", workspaceId] });
			if (result.credits_consumed > 0) toast.success(`${result.credits_consumed} crédito${result.credits_consumed > 1 ? "s" : ""} consumido${result.credits_consumed > 1 ? "s" : ""}`);
		},
		onError: (err) => {
			const msg = err instanceof Error ? err.message : "Erro ao consumir créditos";
			if (msg.includes("Saldo insuficiente") || msg.includes("créditos") || msg.includes("Insufficient")) triggerNoCreditsDialog({ actionLabel: "Ação IA" });
			else toast.error(msg);
		}
	});
	return {
		wallet,
		walletLoading,
		balance: wallet?.balance ?? 0,
		pricingRules,
		ledger,
		ledgerLoading,
		getCost,
		getRule,
		canAfford,
		consumeCredits
	};
}
function useCreditPurchase() {
	const { currentWorkspace } = useWorkspace();
	const queryClient = useQueryClient();
	const [searchParams, setSearchParams] = useSearchParams();
	const workspaceId = currentWorkspace?.id;
	const { data: packages = [], isLoading: packagesLoading } = useQuery({
		queryKey: ["credit-packages"],
		queryFn: async () => {
			const { data, error } = await supabase$1.from("credit_packages").select("*").eq("is_active", true).order("credits_amount", { ascending: true });
			if (error) throw error;
			return data;
		},
		staleTime: 3e5
	});
	const purchaseCredits = useMutation({
		mutationFn: async (packageId) => {
			if (!workspaceId) throw new Error("Workspace não encontrado");
			const { data, error } = await supabase$1.functions.invoke("module-purchase-credits", { body: {
				workspaceId,
				packageId
			} });
			if (error) throw error;
			if (data?.error || data?.fallback) throw new Error(data?.error || "Não foi possível iniciar a compra");
			if (!data?.url) throw new Error("Sessão de pagamento inválida");
			return data;
		},
		onSuccess: (data) => {
			if (data?.url) window.location.href = data.url;
		},
		onError: (err) => {
			toast.error(err instanceof Error ? err.message : "Erro ao iniciar compra");
		}
	});
	const verifyPurchase = useMutation({
		mutationFn: async (sessionId) => {
			const { data, error } = await supabase$1.functions.invoke("verify-credit-purchase", { body: { sessionId } });
			if (error) throw error;
			if (data?.error) throw new Error(data.error);
			return data;
		},
		onSuccess: (data) => {
			queryClient.invalidateQueries({ queryKey: ["credit-wallet"] });
			queryClient.invalidateQueries({ queryKey: ["credit-ledger"] });
			if (data.success && !data.already_processed) toast.success(`${data.credits} créditos adicionados à sua carteira!`);
			else if (data.already_processed) toast.info("Esta compra já foi processada.");
		},
		onError: (err) => {
			toast.error(err instanceof Error ? err.message : "Erro ao verificar compra");
		}
	});
	(0, import_react.useEffect)(() => {
		const purchase = searchParams.get("purchase");
		const sessionId = searchParams.get("session_id");
		if (purchase === "success" && sessionId) {
			verifyPurchase.mutate(sessionId);
			const newParams = new URLSearchParams(searchParams);
			newParams.delete("purchase");
			newParams.delete("session_id");
			newParams.delete("credits");
			setSearchParams(newParams, { replace: true });
		}
	}, [searchParams]);
	return {
		packages,
		packagesLoading,
		purchaseCredits,
		verifyPurchase
	};
}
function TopBarCreditsBadge() {
	const { balance, walletLoading } = useCreditWallet();
	const { packages, packagesLoading, purchaseCredits } = useCreditPurchase();
	const isLow = balance <= 10;
	if (walletLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
		variant: "outline",
		className: "gap-1.5 animate-pulse h-8 px-2.5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Coins, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs",
			children: "..."
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Popover, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
		asChild: true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
				variant: "outline",
				className: cn("gap-1.5 cursor-pointer transition-colors h-8 px-2.5 hover:bg-accent", isLow ? "border-destructive/50 text-destructive" : "border-primary/30 text-primary"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Coins, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs font-semibold",
					children: balance
				})]
			})
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TooltipContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [balance, " créditos disponíveis"] }), isLow && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-destructive text-xs",
		children: "Saldo baixo"
	})] })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PopoverContent, {
		className: "w-72 p-0",
		align: "end",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 border-b border-border",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 mb-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Coins, { className: cn("h-5 w-5", isLow ? "text-destructive" : "text-primary") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-2xl font-bold",
					children: balance
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: "Créditos IA disponíveis"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-3 space-y-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium text-muted-foreground uppercase tracking-wider",
				children: "Comprar créditos"
			}), packagesLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex justify-center py-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin text-muted-foreground" })
			}) : packages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground text-center py-3",
				children: "Nenhum pacote disponível"
			}) : packages.map((pkg) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				onClick: () => purchaseCredits.mutate(pkg.id),
				disabled: purchaseCredits.isPending,
				className: "w-full flex items-center justify-between p-2.5 rounded-lg border border-border hover:bg-accent hover:border-primary/30 transition-colors text-left disabled:opacity-50",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm font-medium",
					children: [pkg.credits_amount, " créditos"]
				}), pkg.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: pkg.description
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-sm font-semibold text-primary",
						children: ["€", pkg.price.toFixed(2)]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-3.5 w-3.5 text-primary" })]
				})]
			}, pkg.id))]
		})]
	})] });
}
function useOnlinePresence() {
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const [onlineUsers, setOnlineUsers] = (0, import_react.useState)([]);
	const [channel, setChannel] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!user || !currentWorkspace?.id) return;
		const ch = supabase$1.channel(`presence:workspace:${currentWorkspace.id}`, { config: { presence: { key: user.id } } });
		ch.on("presence", { event: "sync" }, () => {
			const state = ch.presenceState();
			const users = [];
			const seen = /* @__PURE__ */ new Set();
			for (const presences of Object.values(state)) for (const p of presences) if (!seen.has(p.user_id)) {
				seen.add(p.user_id);
				users.push({
					user_id: p.user_id,
					full_name: p.full_name,
					avatar_url: p.avatar_url,
					online_at: p.online_at
				});
			}
			setOnlineUsers(users);
		});
		ch.subscribe(async (status) => {
			if (status === "SUBSCRIBED") await ch.track({
				user_id: user.id,
				full_name: user.user_metadata?.["full_name"] || null,
				avatar_url: user.user_metadata?.["avatar_url"] || null,
				online_at: (/* @__PURE__ */ new Date()).toISOString()
			});
		});
		setChannel(ch);
		return () => {
			ch.untrack();
			supabase$1.removeChannel(ch);
		};
	}, [user?.id, currentWorkspace?.id]);
	return {
		onlineUsers,
		onlineCount: onlineUsers.length
	};
}
function getInitials(name) {
	if (!name) return "?";
	return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}
var NAME_PARTICLES = /* @__PURE__ */ new Set([
	"da",
	"de",
	"do",
	"das",
	"dos",
	"e"
]);
/** "Eugénia dos Anjos Lopes Preto" → "Eugénia Preto" */
function formatShortName(name) {
	const parts = (name || "").trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return "Utilizador";
	if (parts.length <= 2) return parts.join(" ");
	const last = [...parts].reverse().find((p) => !NAME_PARTICLES.has(p.toLowerCase())) ?? parts[parts.length - 1];
	return `${parts[0]} ${last}`;
}
var OnlineUserRow = (0, import_react.memo)(function OnlineUserRow({ user }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center gap-2.5 py-1.5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Avatar, {
				className: "h-7 w-7",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarImage, { src: user.avatar_url ?? void 0 }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarFallback, {
					className: "text-[10px] font-medium bg-muted",
					children: getInitials(user.full_name)
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-background" })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-sm truncate",
			title: user.full_name ?? void 0,
			children: formatShortName(user.full_name)
		})]
	});
});
var OnlineUsersIndicator = (0, import_react.memo)(function OnlineUsersIndicator() {
	const { onlineUsers, onlineCount } = useOnlinePresence();
	const { t } = useTranslation("common");
	if (onlineCount === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Popover, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverTrigger, {
		asChild: true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "ghost",
			size: "sm",
			className: "h-9 gap-1.5 text-xs text-muted-foreground hover:text-foreground",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-emerald-500 animate-pulse" })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "hidden sm:inline tabular-nums",
				children: onlineCount
			})]
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PopoverContent, {
		align: "end",
		className: "w-56 p-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "text-xs font-medium text-muted-foreground mb-2",
			children: [
				"Online agora (",
				onlineCount,
				")"
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-0.5 max-h-60 overflow-y-auto",
			children: onlineUsers.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OnlineUserRow, { user: u }, u.user_id))
		})]
	})] });
});
function TopBar({ onMenuClick }) {
	const { user, signOut } = useAuth();
	const navigate = useNavigate$1();
	const { isSuperAdmin } = useUserRole();
	const { t } = useTranslation("nav");
	const { t: tc } = useTranslation("common");
	const handleSignOut = async () => {
		await signOut();
		navigate("/login");
	};
	const initials = user?.user_metadata?.["full_name"]?.split(" ").map((n) => n[0]).join("").toUpperCase() || user?.email?.[0].toUpperCase() || "U";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
		className: "sticky top-0 z-30 h-14 bg-background border-b border-border/50 flex items-center justify-between px-4 lg:px-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				size: "icon",
				onClick: onMenuClick,
				"aria-label": "Abrir menu principal",
				className: "lg:hidden h-9 w-9",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "h-5 w-5" })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hidden md:flex",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GlobalSearch, {})
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-1 sm:gap-1.5 overflow-hidden",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
					asChild: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "ghost",
						size: "sm",
						onClick: () => navigate("/dashboard/ask"),
						className: "hidden sm:flex gap-1.5 h-9 text-xs text-muted-foreground hover:text-primary",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hidden md:inline",
							children: t("ask")
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs",
					children: t("askFastcrm")
				}) })] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "md:hidden",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GlobalSearch, { trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						size: "icon",
						className: "h-9 w-9",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "h-4 w-4" })
					}) })
				}),
				isSuperAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
					asChild: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						size: "icon",
						onClick: () => navigate("/super-admin-v2"),
						className: "h-9 w-9 text-amber-500 hover:text-amber-600 hover:bg-amber-500/10",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-4 w-4" })
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs",
					children: t("saasManagement")
				}) })] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden sm:block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageSelector, {})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden md:block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OnlineUsersIndicator, {})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden sm:block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBarCreditsBadge, {})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden lg:block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ContextScoreIndicator, {})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden sm:block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HelpSupportDropdown, {})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessagesTopBarButton, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationBell, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NewLeadToastListener, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskReminderListener, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
					asChild: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						className: "relative h-9 w-9 rounded-full ring-2 ring-transparent hover:ring-primary/20 transition-all",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Avatar, {
							className: "h-8 w-8",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarImage, { src: user?.user_metadata?.["avatar_url"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarFallback, {
								className: "gradient-gold text-gold-foreground text-xs font-medium",
								children: initials
							})]
						})
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
					className: "w-56",
					align: "end",
					forceMount: true,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 p-3 bg-muted/30 rounded-lg mx-1 mt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Avatar, {
								className: "h-10 w-10 ring-2 ring-primary/20",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarImage, { src: user?.user_metadata?.["avatar_url"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarFallback, {
									className: "gradient-gold text-gold-foreground text-sm font-medium",
									children: initials
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col space-y-0.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold truncate",
									children: user?.user_metadata?.["full_name"] || "User"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground truncate",
									children: user?.email
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, { className: "my-1" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
							onClick: () => navigate("/dashboard/profile"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "mr-2 h-4 w-4" }), tc("profile")]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
							onClick: () => navigate("/settings"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, { className: "mr-2 h-4 w-4" }), tc("settings")]
						}),
						isSuperAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
							onClick: () => navigate("/super-admin-v2"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "mr-2 h-4 w-4 text-amber-500" }), t("saasManagement")]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
							onClick: handleSignOut,
							className: "text-destructive",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "mr-2 h-4 w-4" }), t("signOut")]
						})
					]
				})] })
			]
		})]
	});
}
var statusConfig = {
	suspended: {
		icon: Clock,
		title: "Workspace Suspenso",
		description: "Este workspace foi temporariamente suspenso. Por favor contacte o administrador para mais informações.",
		color: "text-yellow-500"
	},
	inactive: {
		icon: CircleX,
		title: "Workspace Inativo",
		description: "Este workspace está inativo. Por favor contacte o suporte para reativar a sua conta.",
		color: "text-red-500"
	}
};
function WorkspaceStatusGuard({ children }) {
	const { workspaceStatus, isLoading, error } = useWorkspaceInstance();
	const hasEverResolved = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		if (!isLoading && workspaceStatus !== null) hasEverResolved.current = true;
	}, [isLoading, workspaceStatus]);
	if (isLoading && !hasEverResolved.current) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex h-screen items-center justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-8 w-8 animate-spin text-primary mx-auto mb-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted-foreground",
				children: "A carregar workspace..."
			})]
		})
	});
	if (error) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex h-screen items-center justify-center p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "max-w-md",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-6 w-6 text-destructive" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, { children: "Erro de Configuração" })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardDescription, { children: error })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				onClick: () => window.location.reload(),
				variant: "outline",
				children: "Tentar novamente"
			}) })]
		})
	});
	if (workspaceStatus === "suspended" || workspaceStatus === "inactive") {
		const config = statusConfig[workspaceStatus];
		const Icon = config.icon;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex h-screen items-center justify-center p-4 bg-background",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "max-w-lg",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, {
					className: "text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mx-auto mb-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: `h-16 w-16 ${config.color}` })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
							className: "text-2xl",
							children: config.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardDescription, {
							className: "text-base mt-2",
							children: config.description
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "flex flex-col gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => window.location.reload(),
						className: "w-full",
						children: "Verificar estado"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						onClick: () => window.location.href = "/",
						className: "w-full",
						children: "Voltar ao início"
					})]
				})]
			})
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
var MOBILE_BREAKPOINT = 768;
function useIsMobile() {
	const [isMobile, setIsMobile] = import_react.useState(void 0);
	import_react.useEffect(() => {
		const mql = window.matchMedia(`(max-width: 767px)`);
		const onChange = () => {
			setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
		};
		mql.addEventListener("change", onChange);
		setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
		return () => mql.removeEventListener("change", onChange);
	}, []);
	return !!isMobile;
}
/**
* Privacy-First Analytics Helpers
* 
* Pure functions for bucketizing, sanitizing, and pushing events
* to the dataLayer (GTM/Clarity) without any personal data.
*/
var BLOCKED_FIELDS = /* @__PURE__ */ new Set([
	"content",
	"body",
	"subject",
	"name",
	"email",
	"phone",
	"message",
	"text",
	"address",
	"first_name",
	"last_name",
	"full_name",
	"password",
	"token",
	"secret"
]);
var EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
var PHONE_REGEX = /(\+?\d{1,4}[\s-]?)?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/;
function bucketizeValue(value) {
	if (value <= 0) return "0";
	if (value <= 500) return "0-500";
	if (value <= 2e3) return "500-2000";
	return "2000+";
}
function bucketizeTime(minutes) {
	if (minutes < 5) return "<5min";
	if (minutes <= 30) return "5-30";
	if (minutes <= 120) return "30-120";
	return "120+";
}
function bucketizeScore(score) {
	if (score <= 0) return "0";
	if (score <= 40) return "0-40";
	if (score <= 70) return "40-70";
	return "70+";
}
function bucketizeCount(count) {
	if (count <= 2) return "1-2";
	if (count <= 5) return "3-5";
	return "5+";
}
function bucketizeDays(days) {
	if (days <= 1) return "0-1";
	if (days <= 3) return "2-3";
	if (days <= 7) return "4-7";
	if (days <= 14) return "8-14";
	return "14+";
}
function containsPII(value) {
	return EMAIL_REGEX.test(value) || PHONE_REGEX.test(value);
}
function sanitizeEventData(data) {
	const clean = {};
	for (const [key, value] of Object.entries(data)) {
		if (BLOCKED_FIELDS.has(key.toLowerCase())) continue;
		if (typeof value === "string" && containsPII(value)) continue;
		if (typeof value === "number" || typeof value === "boolean" || value === null || value === void 0) clean[key] = value;
		else if (typeof value === "string") clean[key] = value;
	}
	return clean;
}
function safePush(eventName, data, options) {
	if (!options.consentAnalytics) return;
	if (options.isProd === false) return;
	const sanitized = sanitizeEventData(data);
	if (typeof window !== "undefined") {
		window.dataLayer = window.dataLayer || [];
		window.dataLayer.push({
			event: eventName,
			...sanitized,
			event_timestamp: (/* @__PURE__ */ new Date()).toISOString()
		});
	}
}
function getDeviceType() {
	return window.innerWidth < 768 ? "mobile" : "desktop";
}
function getEnvironment() {
	const hostname = window.location.hostname;
	if (hostname.includes("lovable.app") || hostname.includes("lovableproject.com") || hostname === "localhost") return "staging";
	return "prod";
}
function isProdEnvironment() {
	return getEnvironment() === "prod";
}
var APP_VERSION = "3.0.0";
function useSafePush() {
	const { consent } = useConsent();
	const isProd = isProdEnvironment();
	return (0, import_react.useCallback)((event, data) => {
		safePush(event, data, {
			consentAnalytics: consent.analytics,
			isProd
		});
	}, [consent.analytics, isProd]);
}
function useCRMAnalytics() {
	const push = useSafePush();
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const { plan } = useSubscription();
	(0, import_react.useEffect)(() => {
		if (!currentWorkspace?.id || !user?.id) return;
		if (sessionStorage.getItem("crm_ctx_sent")) return;
		push("crm.session_start", {
			workspace_id: currentWorkspace.id,
			user_id: user.id,
			role: currentWorkspace.role,
			plan,
			env: getEnvironment(),
			app_version: APP_VERSION,
			device_type: getDeviceType(),
			locale: navigator.language
		});
		sessionStorage.setItem("crm_ctx_sent", "1");
	}, [
		currentWorkspace?.id,
		user?.id,
		currentWorkspace?.role,
		plan,
		push
	]);
	return {
		trackInboxOpened: (0, import_react.useCallback)((data) => {
			push("inbox.opened", data);
		}, [push]),
		trackConversationOpened: (0, import_react.useCallback)((data) => {
			push("conversation.opened", {
				priority_score: data.priority_score,
				sla_risk: data.sla_risk,
				pipeline_stage: data.pipeline_stage,
				potential_value_bucket: bucketizeValue(data.potential_value || 0),
				conversion_probability_bucket: bucketizeScore(data.conversion_probability || 0),
				channel: data.channel
			});
		}, [push]),
		trackConversationReplied: (0, import_react.useCallback)((data) => {
			push("conversation.replied", {
				response_time_bucket: bucketizeTime(data.response_time_minutes),
				ai_used: data.ai_used,
				template_used: data.template_used,
				follow_up_scheduled: data.follow_up_scheduled
			});
		}, [push]),
		trackConversationConverted: (0, import_react.useCallback)((data) => {
			push("conversation.converted", {
				days_to_convert: bucketizeDays(data.days_to_convert),
				used_ai_in_thread: data.used_ai_in_thread,
				used_template: data.used_template,
				priority_score_at_start: data.priority_score_at_start
			});
		}, [push]),
		trackTemplateCreated: (0, import_react.useCallback)((data) => {
			push("template.created", data);
		}, [push]),
		trackTemplateUsed: (0, import_react.useCallback)((data) => {
			push("template.used", {
				structure_type: data.structure_type,
				dynamic: data.dynamic,
				ai_adapted: data.ai_adapted,
				pipeline_stage_when_used: data.pipeline_stage_when_used,
				lead_score_bucket: bucketizeScore(data.lead_score || 0)
			});
		}, [push]),
		trackTemplateConversion: (0, import_react.useCallback)((data) => {
			push("template.conversion", {
				days_to_conversion: bucketizeDays(data.days_to_conversion),
				structure_type: data.structure_type,
				dynamic: data.dynamic,
				channel: data.channel
			});
		}, [push]),
		trackLeadCreated: (0, import_react.useCallback)((data) => {
			push("lead.created", {
				source_type: data.source_type,
				industry_segment: data.industry_segment,
				lead_score_bucket: bucketizeScore(data.lead_score || 0)
			});
		}, [push]),
		trackLeadMovedPipeline: (0, import_react.useCallback)((data) => {
			push("lead.moved_pipeline", {
				from_stage: data.from_stage,
				to_stage: data.to_stage,
				days_in_previous_stage: bucketizeDays(data.days_in_previous_stage)
			});
		}, [push]),
		trackOpportunityCreated: (0, import_react.useCallback)((data) => {
			push("opportunity.created", {
				value_bucket: bucketizeValue(data.value || 0),
				industry_segment: data.industry_segment,
				origin: data.origin
			});
		}, [push]),
		trackAISuggestionGenerated: (0, import_react.useCallback)((data) => {
			push("ai.suggestion.generated", data);
		}, [push]),
		trackAISuggestionAccepted: (0, import_react.useCallback)((data) => {
			push("ai.suggestion.accepted", data);
		}, [push]),
		trackAISuggestionRejected: (0, import_react.useCallback)((data) => {
			push("ai.suggestion.rejected", data);
		}, [push]),
		trackAutomationCreated: (0, import_react.useCallback)((data) => {
			push("automation.created", {
				trigger_type: data.trigger_type,
				actions_count: data.actions_count,
				complexity_bucket: bucketizeCount(data.actions_count)
			});
		}, [push]),
		trackAutomationTriggered: (0, import_react.useCallback)((data) => {
			push("automation.triggered", data);
		}, [push]),
		trackCheckoutStarted: (0, import_react.useCallback)((data) => {
			push("checkout.started", data);
		}, [push]),
		trackCheckoutCompleted: (0, import_react.useCallback)((data) => {
			push("checkout.completed", data);
		}, [push]),
		trackMQPCOpen: (0, import_react.useCallback)(() => {
			push("mqpc.open", { device_type: getDeviceType() });
		}, [push]),
		trackMQPCImageUploadSuccess: (0, import_react.useCallback)((data) => {
			push("mqpc.image_upload_success", { images_count: data.images_count });
		}, [push]),
		trackMQPCCreatedDraft: (0, import_react.useCallback)((data) => {
			push("mqpc.created_draft", data);
		}, [push]),
		trackMQPCCreatedActive: (0, import_react.useCallback)((data) => {
			push("mqpc.created_active", data);
		}, [push]),
		trackMQPCAIImproveClicked: (0, import_react.useCallback)(() => {
			push("mqpc.ai_improve_clicked", { device_type: getDeviceType() });
		}, [push]),
		trackMQPCAIImproveSuccess: (0, import_react.useCallback)(() => {
			push("mqpc.ai_improve_success", { device_type: getDeviceType() });
		}, [push]),
		trackMQPCPublishClicked: (0, import_react.useCallback)((data) => {
			push("mqpc.publish_clicked", { product_id: data.product_id });
		}, [push]),
		trackPackViewed: (0, import_react.useCallback)((data) => {
			push("pack.viewed", data);
		}, [push]),
		trackPackInstallStarted: (0, import_react.useCallback)((data) => {
			push("pack.install_started", data);
		}, [push]),
		trackPackInstallCompleted: (0, import_react.useCallback)((data) => {
			push("pack.install_completed", data);
		}, [push]),
		trackPackUpgradePrompted: (0, import_react.useCallback)((data) => {
			push("pack.upgrade_prompted", data);
		}, [push]),
		trackIntelligencePanelOpened: (0, import_react.useCallback)((data) => {
			push("intelligence.panel_opened", {
				health_label: data.health_label,
				health_score_bucket: bucketizeScore(data.health_score),
				device_type: getDeviceType()
			});
		}, [push]),
		trackNBAClicked: (0, import_react.useCallback)((data) => {
			push("intelligence.nba_clicked", data);
		}, [push]),
		trackTaskCreatedFromIntelligence: (0, import_react.useCallback)((data) => {
			push("intelligence.task_created", {
				nba_type: data.nba_type,
				health_label: data.health_label,
				suggested_due_days_bucket: bucketizeDays(data.suggested_due_days)
			});
		}, [push]),
		trackOnboardingStepCompleted: (0, import_react.useCallback)((data) => {
			push("onboarding.step_completed", {
				step: data.step,
				duration_ms_bucket: bucketizeTime(data.duration_ms / 6e4)
			});
		}, [push]),
		trackOnboardingCompleted: (0, import_react.useCallback)((data) => {
			push("onboarding.completed", {
				segment: data.segment,
				duration_ms: data.duration_ms,
				bundle_activated: data.bundle_activated
			});
		}, [push]),
		trackOnboardingSkipped: (0, import_react.useCallback)((data) => {
			push("onboarding.skipped", data);
		}, [push]),
		trackBundleActivated: (0, import_react.useCallback)((data) => {
			push("onboarding.bundle_activated", data);
		}, [push])
	};
}
function MQPCFloatingButton() {
	const isMobile = useIsMobile();
	const navigate = useNavigate$1();
	const { trackMQPCOpen } = useCRMAnalytics();
	if (!isMobile) return null;
	const go = (path) => {
		try {
			trackMQPCOpen();
		} catch {}
		navigate(path);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
		asChild: true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			className: "fixed right-4 z-50 flex items-center gap-2 bg-primary text-primary-foreground shadow-lg rounded-full px-4 py-3 hover:bg-primary/90 active:scale-95 transition-all bottom-[calc(env(safe-area-inset-bottom,0px)+5rem)]",
			"aria-label": "Criar produto",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-5 w-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm font-medium",
				children: "Produto"
			})]
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
		align: "end",
		side: "top",
		sideOffset: 8,
		className: "w-56",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
			onClick: () => go("/dashboard/products/quick-create"),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "mr-2 h-4 w-4" }), "Criação rápida"]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
			onClick: () => go("/dashboard/products/ocr-create"),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScanText, { className: "mr-2 h-4 w-4" }), "Criar por documento (OCR)"]
		})]
	})] });
}
function useFeatureFlags() {
	const { currentWorkspace } = useWorkspace();
	const workspaceId = currentWorkspace?.id;
	return useQuery({
		queryKey: ["feature-flags", workspaceId],
		queryFn: async () => {
			if (!workspaceId) return [];
			const { data, error } = await supabase$1.from("workspace_feature_flags").select("id, flag_key, enabled").eq("workspace_id", workspaceId);
			if (error) throw error;
			return data || [];
		},
		enabled: !!workspaceId,
		staleTime: 3e5
	});
}
function useFeatureFlag(key) {
	const { data: flags, isLoading } = useFeatureFlags();
	return {
		enabled: (flags?.find((f) => f.flag_key === key))?.enabled ?? false,
		isLoading
	};
}
function useAIUsage() {
	const { currentWorkspace } = useWorkspace();
	const workspaceId = currentWorkspace?.id;
	const { data, isLoading } = useQuery({
		queryKey: ["ai-usage", workspaceId],
		queryFn: async () => {
			const { data, error } = await supabase$1.functions.invoke("ai-usage-stats", { body: { workspaceId } });
			if (error) throw error;
			return data;
		},
		enabled: !!workspaceId,
		refetchInterval: 6e4,
		staleTime: 3e4
	});
	return {
		plan: data?.plan ?? "free",
		callsUsed: data?.calls_used ?? 0,
		callsIncluded: data?.calls_included ?? 0,
		callsPct: data?.calls_pct ?? 0,
		pendingOverage: data?.pending_overage_eur ?? 0,
		cycleEnd: data?.cycle_end ? new Date(data.cycle_end) : null,
		usageByTier: data?.usage_by_tier ?? {},
		isNearLimit: (data?.calls_pct ?? 0) >= 80,
		isAtLimit: (data?.calls_pct ?? 0) >= 100,
		isLoading
	};
}
var alertVariants = cva("relative w-full rounded-lg border p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground", {
	variants: { variant: {
		default: "bg-background text-foreground",
		destructive: "border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive"
	} },
	defaultVariants: { variant: "default" }
});
var Alert = import_react.forwardRef(({ className, variant, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	ref,
	role: "alert",
	className: cn(alertVariants({ variant }), className),
	...props
}));
Alert.displayName = "Alert";
var AlertTitle = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h5", {
	ref,
	className: cn("mb-1 font-medium leading-none tracking-tight", className),
	...props
}));
AlertTitle.displayName = "AlertTitle";
var AlertDescription = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	ref,
	className: cn("text-sm [&_p]:leading-relaxed", className),
	...props
}));
AlertDescription.displayName = "AlertDescription";
function AIUsageBanner() {
	const { callsPct, callsUsed, callsIncluded, pendingOverage, isNearLimit, isAtLimit, plan } = useAIUsage();
	const navigate = useNavigate$1();
	if (plan === "free" || !isNearLimit && pendingOverage === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "px-4 py-2 border-b border-border",
		children: isAtLimit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
			variant: "destructive",
			className: "py-2",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDescription, {
				className: "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-xs sm:text-sm",
					children: [
						"Atingiste o limite de chamadas IA este mês (",
						callsIncluded,
						" chamadas)."
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "outline",
					className: "shrink-0",
					onClick: () => navigate("/dashboard/settings/billing"),
					children: "Fazer upgrade"
				})]
			})
		}) : isNearLimit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
			className: "py-2 border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDescription, {
				className: "flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-amber-800 dark:text-amber-200 text-xs sm:text-sm",
						children: [
							"IA: ",
							callsUsed,
							"/",
							callsIncluded,
							" chamadas (",
							callsPct,
							"%)"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						value: callsPct,
						className: "w-full sm:w-32 h-2"
					}),
					pendingOverage > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-amber-700 dark:text-amber-300 text-xs shrink-0",
						children: [
							"+€",
							pendingOverage.toFixed(2),
							" overage"
						]
					})
				]
			})
		}) : pendingOverage > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "text-xs text-muted-foreground text-right px-2",
			children: ["IA extra este mês: €", pendingOverage.toFixed(2)]
		}) : null
	});
}
var TRANSITIONAL = [
	"creating_instance",
	"qr_pending",
	"waiting_for_scan",
	"authenticating",
	"reconnecting"
];
function useWhatsAppZapiConnection() {
	const { currentWorkspace } = useWorkspace();
	return useQuery({
		queryKey: ["whatsapp-zapi-connection", currentWorkspace?.id],
		queryFn: async () => {
			if (!currentWorkspace) return null;
			const { data, error } = await supabase$1.from("whatsapp_zapi_connections").select("id, workspace_id, instance_id, instance_name, account_mode, status, phone_number, qr_code, qr_updated_at, connected_at, disconnected_at, last_seen_at, last_sync_at, last_error, webhook_configured, webhook_last_received_at, webhook_last_error, ai_auto_analyze, metadata_json, created_at, updated_at").eq("workspace_id", currentWorkspace.id).maybeSingle();
			if (error) throw error;
			return data;
		},
		enabled: !!currentWorkspace,
		refetchInterval: (query) => {
			const status = query.state.data?.status;
			if (status && TRANSITIONAL.includes(status)) return 5e3;
			if (status === "connected") return 6e4;
			return false;
		}
	});
}
function useStatusWhatsAppZapi() {
	const queryClient = useQueryClient();
	const { currentWorkspace } = useWorkspace();
	return useMutation({
		mutationFn: async () => {
			if (!currentWorkspace?.id) throw new Error("No workspace");
			const { data, error } = await supabase$1.functions.invoke("whatsapp-zapi-status", { body: { workspaceId: currentWorkspace.id } });
			if (error) throw error;
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["whatsapp-zapi-connection", currentWorkspace?.id] });
		}
	});
}
/**
* Dispensa o banner de saúde por N horas (default 4h).
* Atualiza `health_alert_dismissed_until` na ligação.
*/
function useDismissWhatsAppHealthAlert() {
	const queryClient = useQueryClient();
	const { currentWorkspace } = useWorkspace();
	return useMutation({
		mutationFn: async (hours = 4) => {
			if (!currentWorkspace?.id) throw new Error("No workspace");
			const until = new Date(Date.now() + hours * 36e5).toISOString();
			const { error } = await supabase$1.from("whatsapp_zapi_connections").update({ health_alert_dismissed_until: until }).eq("workspace_id", currentWorkspace.id);
			if (error) throw error;
			return until;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["whatsapp-zapi-connection", currentWorkspace?.id] });
		}
	});
}
var ALERT_STATUSES = [
	"qr_expired",
	"error",
	"reconnecting"
];
var COPY = {
	disconnected: {
		title: "WhatsApp desconectado",
		sub: "A linha está offline. As mensagens não estão a ser enviadas nem recebidas.",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "h-4 w-4" }),
		tone: "bg-destructive/10 border-destructive/30 text-destructive-foreground",
		cta: "Reconectar"
	},
	qr_expired: {
		title: "QR Code expirado",
		sub: "Volte a ler o código QR para retomar a sessão do WhatsApp.",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "h-4 w-4" }),
		tone: "bg-orange-500/10 border-orange-400/40 text-orange-900 dark:text-orange-200",
		cta: "Reabrir QR"
	},
	error: {
		title: "Erro de ligação WhatsApp",
		sub: "A monitorização detectou falhas consecutivas no provedor.",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "h-4 w-4" }),
		tone: "bg-destructive/10 border-destructive/30 text-destructive-foreground",
		cta: "Diagnosticar"
	},
	reconnecting: {
		title: "WhatsApp a reconectar",
		sub: "A tentar restabelecer a sessão automaticamente.",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }),
		tone: "bg-blue-500/10 border-blue-400/40 text-blue-900 dark:text-blue-200",
		cta: "Verificar agora"
	}
};
/**
* Banner global de saúde do WhatsApp Pro.
* - Mostra quando a ligação está em estado degradado e não foi dispensada.
* - Permite refresh imediato do status ou ir para a página de configuração.
*/
function WhatsAppHealthBanner() {
	const { data: conn } = useWhatsAppZapiConnection();
	const refresh = useStatusWhatsAppZapi();
	const dismiss = useDismissWhatsAppHealthAlert();
	const [hidden, setHidden] = (0, import_react.useState)(false);
	if (!(0, import_react.useMemo)(() => {
		if (hidden || !conn) return false;
		const status = conn.status;
		if (!ALERT_STATUSES.includes(status)) return false;
		const dismissedUntil = conn.health_alert_dismissed_until;
		if (dismissedUntil && new Date(dismissedUntil).getTime() > Date.now()) return false;
		return true;
	}, [conn, hidden]) || !conn) return null;
	const copy = COPY[conn.status] ?? COPY["error"];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `border-b ${copy.tone}`,
		role: "alert",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-4 py-2 flex items-center gap-3 text-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0 flex-1",
					children: [
						copy.icon,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium truncate",
							children: copy.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "hidden md:inline text-xs opacity-80 truncate",
							children: ["— ", copy.sub]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							className: "h-7",
							onClick: () => refresh.mutate(),
							disabled: refresh.isPending,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `h-3 w-3 mr-1 ${refresh.isPending ? "animate-spin" : ""}` }), "Verificar"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							asChild: true,
							size: "sm",
							className: "h-7",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
								to: "/settings/integrations",
								children: copy.cta
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "icon",
							variant: "ghost",
							className: "h-7 w-7",
							onClick: () => {
								dismiss.mutate(4);
								setHidden(true);
							},
							"aria-label": "Dispensar por 4 horas",
							title: "Dispensar por 4 horas",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
						})
					]
				})
			]
		})
	});
}
function useVoiceSettings() {
	const { currentWorkspace } = useWorkspace();
	return useQuery({
		queryKey: ["voice-settings", currentWorkspace?.id],
		queryFn: async () => {
			const { data } = await supabase$1.from("voice_settings").select("*").eq("workspace_id", currentWorkspace.id).single();
			return data ?? null;
		},
		enabled: !!currentWorkspace?.id,
		staleTime: 3e5
	});
}
function VoiceConversationWidget() {
	const { data: settings } = useVoiceSettings();
	const { currentWorkspace } = useWorkspace();
	const [isOpen, setIsOpen] = (0, import_react.useState)(false);
	const [isMuted, setIsMuted] = (0, import_react.useState)(false);
	const conversation = m({
		onConnect: () => console.log("Voice conversation connected"),
		onDisconnect: () => console.log("Voice conversation disconnected"),
		onMessage: (message) => console.log("Message:", message),
		onError: (error) => {
			console.error("Voice error:", error);
			toast.error("Erro na conversa de voz");
		}
	});
	const startConversation = (0, import_react.useCallback)(async () => {
		if (!settings?.agent_id) {
			toast.error("Agent ID não configurado nas definições de voz");
			return;
		}
		try {
			await navigator.mediaDevices.getUserMedia({ audio: true });
			const { data: tokenData, error: tokenError } = await supabase$1.functions.invoke("elevenlabs-proposal-token", { body: { agentId: settings.agent_id } });
			if (tokenError || !tokenData?.token) {
				await conversation.startSession({ agentId: settings.agent_id });
				return;
			}
			await conversation.startSession({ conversationToken: tokenData.token });
		} catch (error) {
			console.error("Failed to start voice conversation:", error);
			toast.error("Não foi possível iniciar a conversa de voz. Verifique as permissões do microfone.");
		}
	}, [
		conversation,
		settings?.agent_id,
		currentWorkspace?.id
	]);
	const endConversation = (0, import_react.useCallback)(async () => {
		await conversation.endSession();
	}, [conversation]);
	const toggleMute = (0, import_react.useCallback)(() => {
		conversation.setVolume({ volume: isMuted ? 1 : 0 });
		setIsMuted(!isMuted);
	}, [conversation, isMuted]);
	if (!settings?.voice_widget_enabled || !settings?.agent_id) return null;
	const isConnected = conversation.status === "connected";
	const isConnecting = conversation.status === "connecting";
	const isSpeaking = conversation.isSpeaking;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [!isOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		onClick: () => setIsOpen(true),
		className: "fixed bottom-24 right-4 sm:right-6 z-50 h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-primary shadow-lg flex items-center justify-center hover:bg-primary/90 transition-all hover:scale-110",
		"aria-label": "Activar assistente de voz",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "h-6 w-6 text-primary-foreground" })
	}), isOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100%-2rem)] sm:w-72 max-w-sm rounded-2xl bg-card border shadow-xl overflow-hidden",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between p-4 border-b bg-muted/50",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("h-2 w-2 rounded-full", isConnected ? "bg-green-500 animate-pulse" : isConnecting ? "bg-amber-500 animate-pulse" : "bg-muted-foreground") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm font-medium",
						children: isConnected ? "Assistente activo" : isConnecting ? "A ligar..." : "Assistente de voz"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					size: "icon",
					className: "h-7 w-7",
					onClick: () => {
						endConversation();
						setIsOpen(false);
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col items-center gap-4 p-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: cn("relative h-20 w-20 rounded-full border-4 flex items-center justify-center transition-all duration-300", isConnected && isSpeaking ? "border-primary bg-primary/10 scale-110" : isConnected ? "border-green-500 bg-green-500/10" : "border-muted"),
					children: isSpeaking ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-end gap-0.5 h-8",
						children: [
							1,
							2,
							3,
							4,
							5
						].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-1.5 bg-primary rounded-full animate-bounce",
							style: {
								height: `${Math.random() * 24 + 8}px`,
								animationDelay: `${i * 100}ms`,
								animationDuration: "600ms"
							}
						}, i))
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: cn("h-8 w-8", isConnected ? "text-green-600" : "text-muted-foreground") })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground text-center",
					children: isConnected && isSpeaking ? "Assistente a falar..." : isConnected ? "Fala agora..." : isConnecting ? "A ligar ao assistente..." : "Clica para iniciar conversa"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center justify-center gap-3 p-4 border-t",
				children: isConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					size: "icon",
					className: "h-9 w-9",
					onClick: toggleMute,
					children: isMuted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "h-4 w-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { className: "h-4 w-4" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "destructive",
					size: "sm",
					onClick: endConversation,
					className: "gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, { className: "h-4 w-4" }), "Terminar"]
				})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					onClick: startConversation,
					disabled: isConnecting,
					className: "gap-2 w-full",
					children: [isConnecting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "h-4 w-4" }), isConnecting ? "A ligar..." : "Iniciar conversa"]
				})
			})
		]
	})] });
}
function NoCreditsPurchaseDialog({ open, onOpenChange, actionLabel, creditsNeeded }) {
	const { packages, packagesLoading, purchaseCredits } = useCreditPurchase();
	const { balance } = useCreditWallet();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, {
					className: "text-center space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Coins, { className: "h-7 w-7 text-amber-600 dark:text-amber-400" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
							className: "text-xl",
							children: "Créditos insuficientes"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
							className: "text-sm text-muted-foreground",
							children: actionLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								"A ação ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-medium text-foreground",
									children: [
										"\"",
										actionLabel,
										"\""
									]
								}),
								" requer",
								" ",
								creditsNeeded ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-semibold text-foreground",
									children: [
										creditsNeeded,
										" crédito",
										creditsNeeded > 1 ? "s" : ""
									]
								}) : "créditos",
								". O seu saldo atual é de",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: cn("font-semibold", balance === 0 ? "text-destructive" : "text-foreground"),
									children: balance
								}),
								"."
							] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								"O seu saldo de créditos é",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-destructive",
									children: balance
								}),
								". Adquira créditos para continuar a utilizar funcionalidades de IA."
							] })
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3 w-3" }), "Pacotes disponíveis"]
					}), packagesLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-center py-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-5 w-5 animate-spin text-muted-foreground" })
					}) : packages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground text-center py-4",
						children: "Nenhum pacote disponível de momento."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: packages.map((pkg, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => {
								purchaseCredits.mutate(pkg.id);
								onOpenChange(false);
							},
							disabled: purchaseCredits.isPending,
							className: cn("w-full flex items-center justify-between p-3 rounded-lg border transition-all text-left disabled:opacity-50", i === 0 ? "border-primary/40 bg-primary/5 hover:bg-primary/10 hover:border-primary/60 ring-1 ring-primary/20" : "border-border hover:bg-accent hover:border-primary/30"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm font-semibold",
									children: [pkg.credits_amount, " créditos"]
								}), i === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-medium uppercase tracking-wider bg-primary/10 text-primary px-1.5 py-0.5 rounded-xs",
									children: "Popular"
								})]
							}), pkg.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground mt-0.5",
								children: pkg.description
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-sm font-bold text-primary",
									children: ["€", pkg.price.toFixed(2)]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-3.5 w-3.5 text-primary" })]
							})]
						}, pkg.id))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pt-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						className: "w-full text-xs text-muted-foreground",
						onClick: () => onOpenChange(false),
						children: "Agora não"
					})
				})
			]
		})
	});
}
function GlobalNoCreditsDialog() {
	const { open, actionLabel, creditsNeeded, setOpen } = useNoCreditsDialog();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NoCreditsPurchaseDialog, {
		open,
		onOpenChange: setOpen,
		actionLabel,
		creditsNeeded
	});
}
var RE = /\[\[acao\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\]/g;
function waNumber(raw) {
	let d = raw.replace(/\D/g, "");
	if (d.startsWith("00")) d = d.slice(2);
	if (d.length === 9) d = "351" + d;
	return d.length >= 11 ? d : "";
}
function CopilotActionContent({ content }) {
	const parts = [];
	let last = 0;
	for (const m of content.matchAll(RE)) {
		parts.push(content.slice(last, m.index));
		parts.push({
			id: m[1].trim(),
			name: m[2].trim(),
			phone: m[3].trim(),
			text: m[4].trim()
		});
		last = (m.index ?? 0) + m[0].length;
	}
	parts.push(content.slice(last));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "whitespace-pre-wrap",
		children: parts.map((p, i) => {
			if (typeof p === "string") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: p.replace(/\n{3,}/g, "\n\n") }, i);
			const wa = waNumber(p.phone);
			const copy = async (openingWhatsApp = false) => {
				try {
					if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
					await navigator.clipboard.writeText(p.text);
					navigator.vibrate?.(20);
					toast.success(openingWhatsApp ? "Mensagem copiada! A abrir o WhatsApp…" : "Mensagem copiada");
				} catch {
					toast.error(openingWhatsApp ? "Não foi possível copiar. Se o WhatsApp abrir sem texto, volte e copie a mensagem manualmente." : "Não foi possível copiar. Selecione a mensagem e copie manualmente.");
				}
			};
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "my-2 block rounded-lg border border-border bg-card p-2 whitespace-normal",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-xs font-semibold text-foreground",
						children: p.name
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mt-1 block text-xs text-muted-foreground",
						children: p.text
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "mt-2 flex flex-wrap gap-1.5",
						children: [
							wa ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								asChild: true,
								size: "sm",
								className: "h-8 gap-1 px-2.5 text-xs",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: `https://wa.me/${wa}?text=${encodeURIComponent(p.text)}`,
									target: "_blank",
									rel: "noopener noreferrer",
									onClick: () => {
										copy(true);
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), " Enviar por WhatsApp"]
								})
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "inline-flex h-8 items-center text-xs text-muted-foreground",
								children: "Sem telefone"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								variant: "outline",
								size: "sm",
								onClick: () => {
									copy();
								},
								"aria-label": "Copiar mensagem",
								className: "h-8 gap-1 px-2.5 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), " Copiar"]
							}),
							(() => {
								const m = p.id.match(/^(?:(lead|contact|contacto):)?([0-9a-f-]{36})$/i);
								if (!m) return null;
								const base = m[1] && m[1].toLowerCase() !== "lead" ? "contacts" : "leads";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
									to: `/dashboard/${base}/${m[2]}`,
									className: "inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3.5 w-3.5" }), " Ficha"]
								});
							})()
						]
					})
				]
			}, i);
		})
	});
}
var SUGGESTIONS = [
	"Resumo das vendas desta semana",
	"Quais leads estão parados há mais de 7 dias?",
	"Cria um follow-up para o pipeline ativo",
	"Qual é o meu forecast para este mês?"
];
function CopilotDrawer() {
	const [isOpen, setIsOpen] = (0, import_react.useState)(false);
	const [isExpanded, setIsExpanded] = (0, import_react.useState)(false);
	const [messages, setMessages] = (0, import_react.useState)([]);
	const [input, setInput] = (0, import_react.useState)("");
	const [isLoading, setIsLoading] = (0, import_react.useState)(false);
	const messagesEndRef = (0, import_react.useRef)(null);
	const inputRef = (0, import_react.useRef)(null);
	const { currentWorkspace } = useWorkspace();
	const scrollToBottom = (0, import_react.useCallback)(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, []);
	(0, import_react.useEffect)(() => {
		scrollToBottom();
	}, [messages, scrollToBottom]);
	(0, import_react.useEffect)(() => {
		if (isOpen) inputRef.current?.focus();
	}, [isOpen]);
	(0, import_react.useEffect)(() => {
		const handler = (e) => {
			if ((e.metaKey || e.ctrlKey) && e.key === "j") {
				e.preventDefault();
				setIsOpen((prev) => !prev);
			}
		};
		window.addEventListener("keydown", handler);
		return () => window.removeEventListener("keydown", handler);
	}, []);
	const sendMessage = async (text) => {
		if (!text.trim() || isLoading) return;
		const userMsg = {
			id: crypto.randomUUID(),
			role: "user",
			content: text.trim(),
			timestamp: /* @__PURE__ */ new Date()
		};
		setMessages((prev) => [...prev, userMsg]);
		setInput("");
		setIsLoading(true);
		try {
			if (!currentWorkspace?.id) throw new Error("no-ws");
			const { data, error } = await supabase$1.functions.invoke("fastcrm-copilot-chat", { body: {
				question: text.trim(),
				workspace_id: currentWorkspace.id,
				history: messages.slice(-6).map((m) => ({
					role: m.role,
					content: m.content.slice(0, 4e3)
				}))
			} });
			const assistantContent = error ? "Desculpe, não consegui processar o pedido. Tente novamente." : data?.error || data?.answer || "Sem resposta disponível.";
			const assistantMsg = {
				id: crypto.randomUUID(),
				role: "assistant",
				content: assistantContent,
				timestamp: /* @__PURE__ */ new Date()
			};
			setMessages((prev) => [...prev, assistantMsg]);
		} catch {
			setMessages((prev) => [...prev, {
				id: crypto.randomUUID(),
				role: "assistant",
				content: "Erro de rede. Verifique a conexão e tente novamente.",
				timestamp: /* @__PURE__ */ new Date()
			}]);
		} finally {
			setIsLoading(false);
		}
	};
	const [fabHidden, setFabHidden] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		let last = window.scrollY;
		const onScroll = (e) => {
			const t = e.target;
			const y = t && t !== document && typeof t.scrollTop === "number" ? t.scrollTop : window.scrollY;
			if (Math.abs(y - last) < 8) return;
			setFabHidden(y > last && y > 80);
			last = y;
		};
		document.addEventListener("scroll", onScroll, {
			capture: true,
			passive: true
		});
		return () => document.removeEventListener("scroll", onScroll, { capture: true });
	}, []);
	const handleKeyDown = (e) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			sendMessage(input);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AnimatePresence, { children: !isOpen && !fabHidden && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(motion.div, {
			initial: {
				scale: 0,
				opacity: 0
			},
			animate: {
				scale: 1,
				opacity: 1
			},
			exit: {
				scale: 0,
				opacity: 0
			},
			className: "fixed bottom-[5.5rem] right-2 opacity-90 sm:opacity-100 sm:bottom-6 sm:right-6 z-50",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "lg",
				onClick: () => setIsOpen(true),
				"aria-label": "Abrir Copilot",
				className: "h-10 w-10 sm:h-14 sm:w-14 rounded-full shadow-lg bg-gradient-to-br from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-6 w-6" })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "absolute -top-1 -right-1 flex h-3 w-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "relative inline-flex rounded-full h-3 w-3 bg-amber-500" })]
			})]
		}) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AnimatePresence, { children: isOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(motion.div, {
			initial: {
				x: "100%",
				opacity: 0
			},
			animate: {
				x: 0,
				opacity: 1
			},
			exit: {
				x: "100%",
				opacity: 0
			},
			transition: {
				type: "spring",
				damping: 25,
				stiffness: 300
			},
			className: cn("fixed right-0 top-0 z-50 h-full border-l border-border bg-card shadow-2xl flex flex-col", isExpanded ? "w-full md:w-[560px]" : "w-full md:w-[400px]"),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between px-4 py-3 border-b border-border bg-gradient-to-r from-card to-muted/30",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center justify-center h-8 w-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4 text-black" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-semibold text-foreground",
							children: "FastCRM Copilot"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] text-muted-foreground",
							children: "⌘J para abrir/fechar"
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "icon",
							className: "h-7 w-7",
							onClick: () => setIsExpanded(!isExpanded),
							children: isExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minimize2, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "h-3.5 w-3.5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "icon",
							className: "h-7 w-7",
							onClick: () => setIsOpen(false),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto p-4 space-y-3",
					children: [
						messages.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center justify-center h-full text-center space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 flex items-center justify-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-8 w-8 text-amber-500" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									className: "text-sm font-semibold text-foreground",
									children: "Como posso ajudar?"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground mt-1",
									children: "Pergunte sobre vendas, leads, pipeline ou qualquer métrica do seu CRM."
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-1 gap-2 w-full max-w-xs",
									children: SUGGESTIONS.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => sendMessage(s),
										className: "text-left text-xs px-3 py-2 rounded-lg border border-border bg-muted/30 hover:bg-muted/60 text-foreground transition-colors",
										children: s
									}, s))
								})
							]
						}),
						messages.map((msg) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: cn("flex", msg.role === "user" ? "justify-end" : "justify-start"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: cn("max-w-[85%] rounded-xl px-3 py-2 text-sm", msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted/50 border border-border text-foreground"),
								children: [msg.role === "assistant" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "inline h-3 w-3 text-amber-500 mr-1" }), msg.role === "assistant" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CopilotActionContent, { content: msg.content }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "whitespace-pre-wrap",
									children: msg.content
								})]
							})
						}, msg.id)),
						isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-start",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-muted/50 border border-border rounded-xl px-4 py-2 flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-3 w-3 animate-spin text-amber-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-muted-foreground",
									children: "A pensar..."
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: messagesEndRef })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-3 border-t border-border bg-card",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-end gap-2 bg-muted/30 rounded-xl border border-border p-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							ref: inputRef,
							value: input,
							onChange: (e) => setInput(e.target.value),
							onKeyDown: handleKeyDown,
							placeholder: "Escreva a sua pergunta...",
							rows: 1,
							className: "flex-1 bg-transparent border-0 resize-none text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden min-h-[36px] max-h-[120px]"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "icon",
							className: "h-8 w-8 shrink-0 rounded-lg",
							onClick: () => sendMessage(input),
							disabled: !input.trim() || isLoading,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" })
						})]
					})
				})
			]
		}) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AnimatePresence, { children: isOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(motion.div, {
			initial: { opacity: 0 },
			animate: { opacity: 1 },
			exit: { opacity: 0 },
			className: "fixed inset-0 z-40 bg-black/50 md:hidden",
			onClick: () => setIsOpen(false)
		}) })
	] });
}
var SYNC_INTERVAL_MS = 3e5;
var IDLE_THRESHOLD_MS = 3e4;
function useSessionTracker() {
	const { user } = useAuth();
	const { currentWorkspace } = useWorkspace();
	const lastActivityRef = (0, import_react.useRef)(Date.now());
	const activeSecondsRef = (0, import_react.useRef)(0);
	const idleSecondsRef = (0, import_react.useRef)(0);
	const pageViewsRef = (0, import_react.useRef)(0);
	const intervalRef = (0, import_react.useRef)(void 0);
	const tickRef = (0, import_react.useRef)(void 0);
	(0, import_react.useEffect)(() => {
		if (!user?.id || !currentWorkspace?.id) return;
		const markActive = () => {
			lastActivityRef.current = Date.now();
		};
		const events = [
			"mousemove",
			"keydown",
			"scroll",
			"click",
			"touchstart"
		];
		events.forEach((e) => window.addEventListener(e, markActive, { passive: true }));
		const countPageView = () => {
			pageViewsRef.current += 1;
		};
		window.addEventListener("popstate", countPageView);
		pageViewsRef.current = 1;
		tickRef.current = setInterval(() => {
			if (Date.now() - lastActivityRef.current > IDLE_THRESHOLD_MS) idleSecondsRef.current += 1;
			else activeSecondsRef.current += 1;
		}, 1e3);
		const syncToDB = async () => {
			const active = activeSecondsRef.current;
			const idle = idleSecondsRef.current;
			const pv = pageViewsRef.current;
			if (active === 0 && idle === 0) return;
			const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
			try {
				const { data: existing } = await supabase$1.from("session_time_logs").select("id, active_seconds, idle_seconds, total_seconds, page_views").eq("workspace_id", currentWorkspace.id).eq("user_id", user.id).eq("date", today).maybeSingle();
				if (existing) await supabase$1.from("session_time_logs").update({
					active_seconds: existing.active_seconds + active,
					idle_seconds: existing.idle_seconds + idle,
					total_seconds: existing.total_seconds + active + idle,
					page_views: existing.page_views + pv,
					last_activity_at: (/* @__PURE__ */ new Date()).toISOString()
				}).eq("id", existing.id);
				else await supabase$1.from("session_time_logs").insert({
					workspace_id: currentWorkspace.id,
					user_id: user.id,
					date: today,
					active_seconds: active,
					idle_seconds: idle,
					total_seconds: active + idle,
					page_views: pv,
					last_activity_at: (/* @__PURE__ */ new Date()).toISOString()
				});
				activeSecondsRef.current = 0;
				idleSecondsRef.current = 0;
				pageViewsRef.current = 0;
			} catch {}
		};
		intervalRef.current = setInterval(syncToDB, SYNC_INTERVAL_MS);
		return () => {
			events.forEach((e) => window.removeEventListener(e, markActive));
			window.removeEventListener("popstate", countPageView);
			if (tickRef.current) clearInterval(tickRef.current);
			if (intervalRef.current) clearInterval(intervalRef.current);
			syncToDB();
		};
	}, [user?.id, currentWorkspace?.id]);
}
var PATTERNS = {
	tap: 10,
	selection: 5,
	success: [
		10,
		30,
		10
	],
	warning: [
		20,
		40,
		20
	],
	error: [
		40,
		30,
		40,
		30,
		40
	]
};
function vibrate(pattern) {
	if (typeof navigator === "undefined") return;
	try {
		if ("vibrate" in navigator) navigator.vibrate(pattern);
	} catch {}
}
var haptics = {
	tap: () => vibrate(PATTERNS.tap),
	selection: () => vibrate(PATTERNS.selection),
	success: () => vibrate(PATTERNS.success),
	warning: () => vibrate(PATTERNS.warning),
	error: () => vibrate(PATTERNS.error)
};
var PRIORITY = [
	"inicio",
	"clientes",
	"vendas",
	"comunicacao"
];
var FALLBACK = [
	"produtos",
	"operacoes",
	"relatorios",
	"aplicacoes"
];
var MAX_TABS = 4;
/** Página de destino de cada botão (por ordem de preferência); senão usa o 1.º item do grupo. */
var PREFERRED_ROUTE = {
	clientes: [
		"contacts",
		"companies",
		"leads"
	],
	vendas: ["invoices", "proposals"],
	comunicacao: ["inbox", "whatsapp-pro"]
};
/**
* Native-app-style bottom navigation (mobile only).
* Deriva os tabs dinamicamente a partir de `buildTopLevelSections`, respeitando
* permissões, módulos e modo. Máximo 4 tabs + "Mais" (abre a AdaptiveSidebar).
*/
var MobileBottomNav = import_react.forwardRef(function MobileBottomNav({ onMenuClick }, _ref) {
	const location = useLocation$1();
	const { installedModuleIds } = useWorkspaceModules();
	const { canAccessMenu } = useMenuPermissions();
	const { mode } = useAppMode();
	const { map: menuOverrideMap, isReady: menuOverridesReady } = useMenuOverrideMap();
	const sections = import_react.useMemo(() => {
		if (!menuOverridesReady) return [];
		const keep = (item) => resolveRouteVisibility(menuOverrideMap, item.key) === "visible";
		return buildTopLevelSections(installedModuleIds, canAccessMenu, mode).filter((tg) => resolveTopGroupVisibility(menuOverrideMap, tg.key) === "visible").map((tg) => ({
			...tg,
			items: tg.items.filter(keep),
			subSections: tg.subSections.filter((s) => resolveNavGroupVisibility(menuOverrideMap, s.key) === "visible").map((s) => ({
				...s,
				items: s.items.filter(keep)
			}))
		}));
	}, [
		installedModuleIds,
		canAccessMenu,
		mode,
		menuOverrideMap,
		menuOverridesReady
	]);
	const byKey = import_react.useMemo(() => {
		const m = /* @__PURE__ */ new Map();
		sections.forEach((s) => m.set(s.key, s));
		return m;
	}, [sections]);
	const tabs = import_react.useMemo(() => {
		const chosen = [];
		for (const key of PRIORITY) {
			const s = byKey.get(key);
			if (s && s.items.length > 0) chosen.push(key);
		}
		for (const key of FALLBACK) {
			if (chosen.length >= MAX_TABS) break;
			const s = byKey.get(key);
			if (s && s.items.length > 0 && !chosen.includes(key)) chosen.push(key);
		}
		return chosen.slice(0, MAX_TABS).map((k) => {
			const s = byKey.get(k);
			const preferred = PREFERRED_ROUTE[k]?.map((rk) => s.items.find((i) => i.key === rk)).find(Boolean);
			return {
				key: k,
				label: s.label,
				icon: s.icon,
				to: (preferred ?? s.items[0]).href
			};
		});
	}, [byKey]);
	const activeGroup = import_react.useMemo(() => {
		const path = location.pathname;
		let best = {
			len: -1,
			group: null
		};
		for (const r of ROUTE_MANIFEST) {
			if (!r.href) continue;
			if (!(path === r.href || path.startsWith(r.href + "/"))) continue;
			if (r.href.length > best.len) best = {
				len: r.href.length,
				group: getTopLevelGroupForRoute(r)
			};
		}
		return best.group;
	}, [location.pathname]);
	const colCount = tabs.length + 1;
	const gridColsClass = colCount === 5 ? "grid-cols-5" : colCount === 4 ? "grid-cols-4" : colCount === 3 ? "grid-cols-3" : colCount === 2 ? "grid-cols-2" : "grid-cols-1";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
		"aria-label": "Navegação principal",
		className: cn("fixed bottom-0 left-0 right-0 z-40 md:hidden", "bg-background/95 backdrop-blur-xl border-t border-border", "safe-area-pb mobile-tap-highlight-none"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
			className: cn("grid h-16", gridColsClass),
			children: [tabs.map((tab) => {
				const Icon = tab.icon;
				const active = activeGroup === tab.key;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "flex",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(NavLink, {
						to: tab.to,
						onClick: () => haptics.selection(),
						className: cn("flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors", "active:scale-95 transition-transform", active ? "text-primary" : "text-muted-foreground"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: cn("h-5 w-5", active && "fill-primary/10") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-medium leading-none",
							children: tab.label
						})]
					})
				}, tab.key);
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
				className: "flex",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						haptics.tap();
						onMenuClick();
					},
					className: "flex-1 flex flex-col items-center justify-center gap-0.5 text-muted-foreground active:scale-95 transition-transform",
					"aria-label": "Abrir menu completo",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "h-5 w-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[10px] font-medium leading-none",
						children: "Mais"
					})]
				})
			})]
		})
	});
});
/**
* Páginas de configuração de pagamentos que o owner/admin do workspace tem de
* conseguir abrir por link direto, mesmo que o menu as oculte (o menu continua
* oculto). Os dados continuam protegidos pelas regras de acesso da base.
*/
var OWNER_ESSENTIAL_ROUTE_KEYS = /* @__PURE__ */ new Set(["settings-integrations", "settings-payment-gateways"]);
/**
* Impede o acesso directo (por URL) a páginas que o Super Admin marcou como
* "Oculto" ou "Com cadeado" para a workspace activa.
*
* Nota: é apenas uma barreira de navegação/UI — a protecção dos dados continua
* garantida pelas políticas RLS na base de dados.
*/
function matchRoute(pathname) {
	let best;
	for (const r of ROUTE_MANIFEST) {
		if (!r.href) continue;
		const base = r.href.split(/[?#]/)[0];
		if (pathname === base || pathname.startsWith(base + "/")) {
			if (!best || base.length > best.href.split(/[?#]/)[0].length) best = r;
		}
	}
	return best;
}
function MenuVisibilityGuard({ children }) {
	const location = useLocation$1();
	const { map, isReady, error } = useMenuOverrideMap();
	const { isSuperAdmin, isLoading: roleLoading } = useUserRole();
	const canManageIntegrations = useCapability("integrations.manage");
	const canManageWorkspace = useCapability("workspace.manage");
	const { canAccessMenu, profileLoading } = useMenuPermissions();
	const state = (0, import_react.useMemo)(() => {
		if (isGlobalAdminPath(location.pathname)) {
			if (roleLoading) return "pending";
			if (isSuperAdmin) return "visible";
		}
		if (!isReady) return "pending";
		const entry = matchRoute(location.pathname);
		if (!entry) return "visible";
		if (canAccessHiddenWorkspaceSettings(entry.key, canManageWorkspace)) return "visible";
		const resolved = resolveRouteVisibility(map, entry);
		if (resolved !== "visible" && canManageIntegrations && OWNER_ESSENTIAL_ROUTE_KEYS.has(entry.key)) return "visible";
		if (resolved !== "visible") return resolved;
		if (OWNER_ESSENTIAL_ROUTE_KEYS.has(entry.key) && canManageIntegrations) return "visible";
		if (profileLoading) return "pending";
		const keyAllowed = canAccessMenu(entry.key);
		const menuKeyAllowed = entry.menuKey ? canAccessMenu(entry.menuKey) : true;
		if (!keyAllowed || !menuKeyAllowed) return "hidden";
		return "visible";
	}, [
		isReady,
		location.pathname,
		map,
		isSuperAdmin,
		roleLoading,
		canManageIntegrations,
		canManageWorkspace,
		canAccessMenu,
		profileLoading
	]);
	if (state === "pending") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center",
		role: "status",
		children: error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "max-w-md text-sm text-destructive",
			children: "Não foi possível validar os acessos desta workspace. Tente atualizar a página."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
			className: "h-5 w-5 animate-spin text-muted-foreground",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-sm text-muted-foreground",
			children: "A validar acessos…"
		})] })
	});
	if (state === "hidden") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: "/dashboard",
		replace: true
	});
	if (state === "locked") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex h-14 w-14 items-center justify-center rounded-full bg-muted",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
					className: "h-6 w-6 text-muted-foreground",
					"aria-hidden": "true"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-lg font-semibold",
					children: "Secção bloqueada"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "max-w-md text-sm text-muted-foreground",
					children: "Esta área não está disponível na sua workspace. Contacte o administrador para pedir acesso."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				asChild: true,
				variant: "outline",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					href: "/dashboard",
					children: "Voltar ao painel"
				})
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
var DirectMessagesCtx = (0, import_react.createContext)({
	broadcastModal: null,
	dismissBroadcast: () => {}
});
function DirectMessagesProvider({ children }) {
	const { user } = useAuth();
	const qc = useQueryClient();
	const navigate = useNavigate$1();
	const [broadcastModal, setBroadcastModal] = (0, import_react.useState)(null);
	const seenMessageIds = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	(0, import_react.useEffect)(() => {
		if (!user?.id) return;
		const channel = supabase$1.channel(`dm-inbox-${user.id}`).on("postgres_changes", {
			event: "INSERT",
			schema: "public",
			table: "dm_messages"
		}, async (payload) => {
			const msg = payload.new;
			if (!msg?.id || seenMessageIds.current.has(msg.id)) return;
			seenMessageIds.current.add(msg.id);
			if (msg.sender_id === user.id) {
				qc.invalidateQueries({ queryKey: [
					"dm",
					"messages",
					msg.conversation_id
				] });
				qc.invalidateQueries({ queryKey: ["dm", "conversations"] });
				return;
			}
			const { data: conv } = await supabase$1.from("dm_conversations").select("id, conv_type, title").eq("id", msg.conversation_id).maybeSingle();
			const { data: membership } = await supabase$1.from("dm_members").select("id").eq("conversation_id", msg.conversation_id).eq("user_id", user.id).maybeSingle();
			if (!membership && conv?.conv_type !== "broadcast") return;
			const { data: senderProfile } = await supabase$1.from("profiles").select("full_name").eq("user_id", msg.sender_id).maybeSingle();
			const senderName = senderProfile?.full_name ?? "Alguém";
			qc.invalidateQueries({ queryKey: [
				"dm",
				"messages",
				msg.conversation_id
			] });
			qc.invalidateQueries({ queryKey: ["dm", "conversations"] });
			qc.invalidateQueries({ queryKey: ["dm", "unread"] });
			if (conv?.conv_type === "broadcast") setBroadcastModal({
				title: conv.title || "📢 Anúncio do administrador",
				body: msg.body,
				conversationId: conv.id
			});
			else {
				const preview = msg.body.length > 90 ? msg.body.slice(0, 90) + "…" : msg.body;
				const title = conv?.conv_type === "group" ? `${senderName} em ${conv.title || "grupo"}` : senderName;
				toast.message(title, {
					description: preview,
					action: {
						label: "Abrir",
						onClick: () => navigate(`/messages?c=${msg.conversation_id}`)
					},
					duration: 6e3
				});
			}
		}).on("postgres_changes", {
			event: "INSERT",
			schema: "public",
			table: "dm_members",
			filter: `user_id=eq.${user.id}`
		}, () => {
			qc.invalidateQueries({ queryKey: ["dm", "conversations"] });
		}).subscribe();
		return () => {
			supabase$1.removeChannel(channel);
		};
	}, [
		user?.id,
		qc,
		navigate
	]);
	const dismissBroadcast = () => {
		if (broadcastModal) supabase$1.rpc("dm_mark_read", { _conv_id: broadcastModal.conversationId }).then(() => {
			qc.invalidateQueries({ queryKey: ["dm", "unread"] });
		});
		setBroadcastModal(null);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DirectMessagesCtx.Provider, {
		value: {
			broadcastModal,
			dismissBroadcast
		},
		children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: !!broadcastModal,
			onOpenChange: (o) => !o && dismissBroadcast(),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				className: "max-w-lg",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-10 w-10 rounded-full bg-amber-500/15 flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "h-5 w-5 text-amber-500" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: broadcastModal?.title }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: "Anúncio do Super Admin" })] })]
					}) }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "py-2 text-sm whitespace-pre-wrap leading-relaxed",
						children: broadcastModal?.body
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogFooter, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: dismissBroadcast,
						children: "Compreendi"
					}) })
				]
			})
		})]
	});
}
/**
* Guard simplificado: apenas mantém o título FastCRM.
* O modo LeadChef foi removido.
*/
function AppModeGuard({ children }) {
	(0, import_react.useEffect)(() => {
		if (!document.title.startsWith("FastCRM")) document.title = "FastCRM";
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-app-mode": "fastcrm",
		className: "contents",
		children
	});
}
/**
* Mantém o ecrã atualizado sem refresh: escuta alterações (via RLS) no catálogo,
* CRM e sincronização e invalida as queries correspondentes, com debounce para
* não sobrecarregar durante operações em massa.
*/
var TABLES = [
	{
		table: "products",
		scoped: true,
		keys: [
			"products",
			"product",
			"store-products"
		]
	},
	{
		table: "product_tags",
		scoped: true,
		keys: [
			"product-tags",
			"workspace-tags",
			"products"
		]
	},
	{
		table: "product_ai_commerce",
		scoped: false,
		keys: ["product-ai-commerce"]
	},
	{
		table: "product_spec_attributes",
		scoped: false,
		keys: ["product"]
	},
	{
		table: "product_relations",
		scoped: false,
		keys: ["product-relations"]
	},
	{
		table: "product_bundles",
		scoped: false,
		keys: ["product-bundles"]
	},
	{
		table: "leads",
		scoped: true,
		keys: [
			"leads",
			"smart-leads",
			"lead"
		]
	},
	{
		table: "contacts",
		scoped: true,
		keys: ["contacts", "contact"]
	},
	{
		table: "companies",
		scoped: true,
		keys: ["companies", "company"]
	},
	{
		table: "mymia_crm_sync_runs",
		scoped: true,
		keys: [
			"mymia-crm-sync-runs",
			"mymia-crm-sync-settings",
			"mymia-crm-state-counts",
			"mymia-crm-linked-count"
		]
	},
	{
		table: "mymia_crm_sync_logs",
		scoped: true,
		keys: ["mymia-crm-sync-logs"]
	}
];
function useLiveDataSync() {
	const { currentWorkspace } = useWorkspace();
	const qc = useQueryClient();
	const workspaceId = currentWorkspace?.id;
	(0, import_react.useEffect)(() => {
		if (!workspaceId) return;
		const pending = /* @__PURE__ */ new Set();
		let timer = null;
		const flush = () => {
			timer = null;
			pending.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
			pending.clear();
		};
		let channel = supabase$1.channel(`live-sync-${workspaceId}`);
		for (const t of TABLES) channel = channel.on("postgres_changes", {
			event: "*",
			schema: "public",
			table: t.table,
			...t.scoped ? { filter: `workspace_id=eq.${workspaceId}` } : {}
		}, () => {
			t.keys.forEach((k) => pending.add(k));
			if (!timer) timer = setTimeout(flush, 2e3);
		});
		channel.subscribe();
		return () => {
			if (timer) clearTimeout(timer);
			supabase$1.removeChannel(channel);
		};
	}, [workspaceId, qc]);
}
var hadWorkspacesEver = false;
function DashboardLayout({ children }) {
	const { user, loading: authLoading } = useAuth();
	const { loading: workspaceLoading, workspaces } = useWorkspace();
	const [sidebarOpen, setSidebarOpen] = (0, import_react.useState)(false);
	const { open: shortcutsOpen, setOpen: setShortcutsOpen } = useGlobalShortcutsHelp();
	const location = useLocation$1();
	useLiveDataSync();
	useFeatureFlag("ui.adaptive_sidebar_enabled");
	useFeatureFlag("ui.watidy_sidebar_enabled");
	const navParam = new URLSearchParams(location.search).get("nav");
	const VALID_NAV = [
		"adaptive",
		"watidy",
		"ix"
	];
	if (navParam && VALID_NAV.includes(navParam)) try {
		localStorage.setItem("fastcrm.sidebar", navParam);
	} catch {}
	else if (navParam === "legacy") try {
		localStorage.removeItem("fastcrm.sidebar");
	} catch {}
	const storedChoice = (() => {
		try {
			const v = localStorage.getItem("fastcrm.sidebar");
			return v && VALID_NAV.includes(v) ? v : null;
		} catch {
			return null;
		}
	})();
	const activeNav = navParam && VALID_NAV.includes(navParam) ? navParam : storedChoice ?? "adaptive";
	const useIX = activeNav === "ix";
	const useWatidy = activeNav === "watidy";
	const { collapsed } = useSidebarCollapse();
	const showFAB = location.pathname.includes("store-products") || location.pathname.includes("products");
	const isMobile = useIsMobile();
	useSessionTracker();
	(0, import_react.useEffect)(() => {
		if (workspaces.length > 0) hadWorkspacesEver = true;
	}, [workspaces.length]);
	if (authLoading || workspaceLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen flex items-center justify-center bg-background",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-8 w-8 animate-spin text-primary" })
	});
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: "/login",
		replace: true
	});
	if (workspaces.length === 0 && !hadWorkspacesEver) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: "/onboarding",
		replace: true
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdaptiveDashboardProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceStatusGuard, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DirectMessagesProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppModeGuard, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "h-screen flex bg-background overflow-hidden",
		children: [useIX ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceXpressSidebar, {
			open: sidebarOpen,
			onClose: () => setSidebarOpen(false),
			onOpen: () => setSidebarOpen(true)
		}) : useWatidy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WatidySidebar, {
			open: sidebarOpen,
			onClose: () => setSidebarOpen(false),
			onOpen: () => setSidebarOpen(true)
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdaptiveSidebar, {
			open: sidebarOpen,
			onClose: () => setSidebarOpen(false),
			onOpen: () => setSidebarOpen(true)
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `flex-1 flex flex-col min-w-0 h-screen overflow-hidden transition-all duration-200 ${useIX ? "lg:pl-[280px]" : useWatidy ? collapsed ? "lg:pl-14" : "lg:pl-[304px]" : collapsed ? "lg:pl-16" : "lg:pl-[280px]"}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, { onMenuClick: () => setSidebarOpen(true) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AIUsageBanner, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
					className: `flex-1 min-w-0 animate-fade-in p-3 sm:p-4 md:p-6 overflow-y-auto overflow-x-hidden bg-background mobile-scroll-momentum ${isMobile ? "with-mobile-nav-pb" : ""}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppHealthBanner, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuVisibilityGuard, { children })]
				}),
				showFAB && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MQPCFloatingButton, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VoiceConversationWidget, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GlobalNoCreditsDialog, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CopilotDrawer, {}),
				isMobile && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileBottomNav, { onMenuClick: () => setSidebarOpen(true) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyboardShortcutsModal, {
					open: shortcutsOpen,
					onOpenChange: setShortcutsOpen
				})
			]
		})]
	}) }) }) }) });
}
//#endregion
export { DashboardLayout as t };
