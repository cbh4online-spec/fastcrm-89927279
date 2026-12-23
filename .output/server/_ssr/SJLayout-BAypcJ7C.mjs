import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1, r as Navigate, t as Link$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { a as ClipboardCheck, i as Mail, n as Send, o as Bot, r as MessageSquare, t as Upload } from "../_libs/lucide-react6.mjs";
import { t as ChevronLeft } from "../_libs/lucide-react14.mjs";
import { t as ClipboardList } from "../_libs/lucide-react21.mjs";
import { t as Copy } from "../_libs/lucide-react23.mjs";
import { n as TrendingDown, r as GraduationCap, t as Wallet } from "../_libs/lucide-react28.mjs";
import { t as LayoutDashboard } from "../_libs/lucide-react30.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react32.mjs";
import { t as Lock } from "../_libs/lucide-react33.mjs";
import { t as Menu } from "../_libs/lucide-react34.mjs";
import { t as RefreshCw } from "../_libs/lucide-react36.mjs";
import { t as Sparkles } from "../_libs/lucide-react43.mjs";
import { t as TrendingUp } from "../_libs/lucide-react45.mjs";
import { t as Users } from "../_libs/lucide-react47.mjs";
import { t as Zap } from "../_libs/lucide-react49.mjs";
import { t as Button } from "./button-BWWUDsO-.mjs";
import { a as CardTitle, i as CardHeader, n as CardContent, t as Card } from "./card-Duu4acoD.mjs";
import { t as Badge } from "./badge-DNW3ANd3.mjs";
import { n as useWorkspace } from "./WorkspaceContext-BihcQClV.mjs";
import { t as toast } from "../_libs/sonner.mjs";
import { n as useWorkspaceModules, t as ScrollArea } from "./scroll-area-CRQTb85L.mjs";
import { a as SheetTitle, i as SheetHeader, n as SheetContent, o as SheetTrigger, t as Sheet } from "./sheet-Bg3Y5Bcs.mjs";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-au6wjjTE.mjs";
import { t as Textarea } from "./textarea-Bxp5LtUN.mjs";
import { i as TabsTrigger, n as TabsContent, r as TabsList, t as Tabs } from "./tabs-VKUZHKp0.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/SJLayout-BAypcJ7C.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var menuItems = [
	{
		id: "dashboard",
		label: "Painel",
		icon: LayoutDashboard,
		path: "/dashboard/student-journey"
	},
	{
		id: "activation",
		label: "Ativação",
		icon: Zap,
		path: "/dashboard/student-journey/activation",
		highlight: true
	},
	{
		id: "profiles",
		label: "Perfis",
		icon: Users,
		path: "/dashboard/student-journey/profiles"
	},
	{
		id: "admissions",
		label: "Admissões",
		icon: TrendingUp,
		path: "/dashboard/student-journey/admissions"
	},
	{
		id: "courses",
		label: "Cursos",
		icon: GraduationCap,
		path: "/dashboard/student-journey/courses"
	},
	{
		id: "cohorts",
		label: "Turmas",
		icon: ClipboardList,
		path: "/dashboard/student-journey/cohorts"
	},
	{
		id: "finance",
		label: "Financeiro",
		icon: Wallet,
		path: "/dashboard/student-journey/finance"
	},
	{
		id: "import",
		label: "Importar histórico",
		icon: Upload,
		path: "/dashboard/student-journey/import"
	}
];
function SJSidebar({ onOpenAssistant, onNavigate, className }) {
	const currentPath = useLocation$1().pathname;
	const isActive = (path) => {
		if (path === "/dashboard/student-journey") return currentPath === path;
		return currentPath.startsWith(path);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("w-64 border-r border-border bg-muted/30 flex flex-col h-full", className),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 border-b border-border",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-2 mb-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link$1, {
						to: "/dashboard",
						className: "flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-4 w-4" }), "CRM"]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-10 w-10 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, { className: "h-5 w-5 text-white" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-semibold text-foreground",
						children: "Student Journey"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "Módulo de Formação"
					})] })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
				className: "flex-1 p-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-1",
					children: menuItems.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
						to: item.path,
						onClick: onNavigate,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "ghost",
							className: cn("w-full justify-start gap-3 h-10", isActive(item.path) && "bg-primary/10 text-primary hover:bg-primary/15"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, { className: "h-4 w-4" }), item.label]
						})
					}, item.id))
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-3 border-t border-border",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					onClick: onOpenAssistant,
					className: "w-full gap-2 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), "SJ Copilot"]
				})
			})
		]
	});
}
function useSJCopilot({ studentId, cohortId, enrollmentId } = {}) {
	const { currentWorkspace } = useWorkspace();
	const [messages, setMessages] = (0, import_react.useState)([]);
	const [isLoading, setIsLoading] = (0, import_react.useState)(false);
	const callCopilot = (0, import_react.useCallback)(async (action, userMessage, additionalParams) => {
		if (!currentWorkspace?.id) {
			toast.error("Workspace não selecionado");
			return null;
		}
		setIsLoading(true);
		if (userMessage && action === "chat") setMessages((prev) => [...prev, {
			role: "user",
			content: userMessage
		}]);
		try {
			const { data, error } = await supabase.functions.invoke("sj-copilot", { body: {
				workspaceId: currentWorkspace.id,
				action,
				studentId,
				cohortId,
				enrollmentId,
				userMessage,
				...additionalParams
			} });
			if (error) throw error;
			const assistantMessage = data?.response || "Sem resposta do assistente.";
			setMessages((prev) => [...prev, {
				role: "assistant",
				content: assistantMessage,
				parsed: data?.parsed,
				action
			}]);
			return {
				response: assistantMessage,
				parsed: data?.parsed
			};
		} catch (error) {
			console.error("SJ Copilot error:", error);
			const errorMessage = error instanceof Error ? error.message : "Erro desconhecido";
			if (errorMessage.includes("429") || errorMessage.includes("Rate limit")) toast.error("Limite de pedidos atingido. Aguarde alguns segundos.");
			else if (errorMessage.includes("402") || errorMessage.includes("créditos")) toast.error("Créditos de IA esgotados. Adicione mais créditos.");
			else toast.error("Erro ao contactar o assistente");
			setMessages((prev) => [...prev, {
				role: "assistant",
				content: "Desculpe, ocorreu um erro ao processar o seu pedido. Por favor, tente novamente."
			}]);
			return null;
		} finally {
			setIsLoading(false);
		}
	}, [
		currentWorkspace?.id,
		studentId,
		cohortId,
		enrollmentId
	]);
	return {
		messages,
		isLoading,
		diagnose: (0, import_react.useCallback)(() => callCopilot("diagnose"), [callCopilot]),
		validateStudent: (0, import_react.useCallback)(() => callCopilot("validate"), [callCopilot]),
		analyzeChurn: (0, import_react.useCallback)(() => callCopilot("analyze_churn"), [callCopilot]),
		askQuestion: (0, import_react.useCallback)((question) => callCopilot("chat", question), [callCopilot]),
		normalizeInterests: (0, import_react.useCallback)(async (interests) => {
			return (await callCopilot("normalize_interests", void 0, { interests }))?.parsed;
		}, [callCopilot]),
		suggestMessage: (0, import_react.useCallback)(async (context) => {
			return (await callCopilot("suggest_message", void 0, { messageContext: context }))?.parsed;
		}, [callCopilot]),
		generateAutomation: (0, import_react.useCallback)(async (description) => {
			return (await callCopilot("generate_automation", void 0, { automationDescription: description }))?.parsed;
		}, [callCopilot]),
		generateRecommendations: (0, import_react.useCallback)(async () => {
			return (await callCopilot("generate_recommendations"))?.parsed;
		}, [callCopilot]),
		explainRecommendation: (0, import_react.useCallback)(async (courseId, matchScore, matchReasons) => {
			return (await callCopilot("explain_recommendation", void 0, {
				courseId,
				matchScore,
				matchReasons
			}))?.parsed;
		}, [callCopilot]),
		generateInvitation: (0, import_react.useCallback)(async (courseId, channel, matchScore, matchReasons) => {
			return (await callCopilot("generate_invitation", void 0, {
				courseId,
				messageContext: {
					channel,
					purpose: "course_invitation"
				},
				matchScore,
				matchReasons
			}))?.parsed;
		}, [callCopilot]),
		clearMessages: (0, import_react.useCallback)(() => {
			setMessages([]);
		}, [])
	};
}
function SJCopilotDrawer({ open, onOpenChange, studentId, cohortId, enrollmentId, onAutomationGenerated }) {
	const [activeTab, setActiveTab] = (0, import_react.useState)("diagnostico");
	const [userMessage, setUserMessage] = (0, import_react.useState)("");
	const [automationPrompt, setAutomationPrompt] = (0, import_react.useState)("");
	const [generatedAutomation, setGeneratedAutomation] = (0, import_react.useState)(null);
	const [suggestedMessage, setSuggestedMessage] = (0, import_react.useState)(null);
	const [messageChannel, setMessageChannel] = (0, import_react.useState)("whatsapp");
	const [messagePurpose, setMessagePurpose] = (0, import_react.useState)("followup");
	const messagesEndRef = (0, import_react.useRef)(null);
	const { messages, isLoading, diagnose, validateStudent, analyzeChurn, askQuestion, suggestMessage, generateAutomation, clearMessages } = useSJCopilot({
		studentId,
		cohortId,
		enrollmentId
	});
	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	};
	(0, import_react.useEffect)(() => {
		scrollToBottom();
	}, [messages]);
	const handleSendMessage = async () => {
		if (!userMessage.trim() || isLoading) return;
		const msg = userMessage;
		setUserMessage("");
		await askQuestion(msg);
	};
	const handleGenerateMessage = async () => {
		if (isLoading) return;
		const result = await suggestMessage({
			channel: messageChannel,
			purpose: messagePurpose
		});
		if (result) setSuggestedMessage(result);
	};
	const handleGenerateAutomation = async () => {
		if (!automationPrompt.trim() || isLoading) return;
		const result = await generateAutomation(automationPrompt);
		if (result) setGeneratedAutomation(result);
	};
	const handleCopyMessage = () => {
		if (suggestedMessage) {
			navigator.clipboard.writeText(suggestedMessage.message);
			toast.success("Mensagem copiada!");
		}
	};
	const handleUseAutomation = () => {
		if (generatedAutomation && onAutomationGenerated) {
			onAutomationGenerated(generatedAutomation);
			toast.success("Automação adicionada ao builder!");
			setGeneratedAutomation(null);
			setAutomationPrompt("");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-[500px] sm:max-w-[500px] p-0 flex flex-col",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, {
					className: "p-4 border-b border-border",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-8 w-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4 text-white" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-base",
							children: "SJ Copilot"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs text-muted-foreground font-normal",
							children: "Assistente de Student Journey"
						})] })]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tabs, {
					value: activeTab,
					onValueChange: setActiveTab,
					className: "flex-1 flex flex-col overflow-hidden",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsList, {
							className: "mx-4 mt-2 grid grid-cols-4 h-9",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
									value: "diagnostico",
									className: "text-xs",
									children: "Diagnóstico"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
									value: "mensagens",
									className: "text-xs",
									children: "Mensagens"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
									value: "automacoes",
									className: "text-xs",
									children: "Automações"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
									value: "perguntar",
									className: "text-xs",
									children: "Perguntar"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
							value: "diagnostico",
							className: "flex-1 flex flex-col m-0 overflow-hidden",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
								className: "flex-1 p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid gap-2",
										children: [
											{
												id: "validate",
												label: "Validar Inscrição",
												icon: ClipboardCheck,
												action: validateStudent,
												disabled: !studentId,
												description: "Verifica se o perfil está pronto"
											},
											{
												id: "churn",
												label: "Analisar Risco",
												icon: TrendingDown,
												action: analyzeChurn,
												disabled: !studentId,
												description: "Avalia risco de desistência"
											},
											{
												id: "diagnose",
												label: "Diagnóstico Completo",
												icon: RefreshCw,
												action: diagnose,
												description: "Análise completa do perfil"
											}
										].map((action) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											variant: "outline",
											className: "w-full justify-start gap-3 h-14",
											onClick: action.action,
											disabled: action.disabled || isLoading,
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "h-9 w-9 rounded-lg bg-muted flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(action.icon, { className: "h-4 w-4" })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-left flex-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-medium text-sm",
														children: action.label
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-xs text-muted-foreground",
														children: action.disabled ? "Selecione um aluno" : action.description
													})]
												}),
												isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" })
											]
										}, action.id))
									}), messages.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-3 pt-4 border-t",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
											className: "font-medium text-sm flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bot, { className: "h-4 w-4" }), "Resultados"]
										}), messages.filter((m) => m.role === "assistant").slice(-3).map((msg, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
											className: "p-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm whitespace-pre-wrap",
												children: msg.content
											})
										}) }, idx))]
									})]
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
							value: "mensagens",
							className: "flex-1 flex flex-col m-0 overflow-hidden",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
								className: "flex-1 p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-xs font-medium mb-1.5 block",
												children: "Canal"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
												value: messageChannel,
												onValueChange: (v) => setMessageChannel(v),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
													value: "whatsapp",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "flex items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-4 w-4" }), "WhatsApp"]
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
													value: "email",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "flex items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-4 w-4" }), "Email"]
													})
												})] })]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-xs font-medium mb-1.5 block",
												children: "Objetivo"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
												value: messagePurpose,
												onValueChange: (v) => setMessagePurpose(v),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: Object.entries({
													followup: "Follow-up",
													welcome: "Boas-vindas",
													reminder: "Lembrete",
													congratulations: "Parabéns"
												}).map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
													value,
													children: label
												}, value)) })]
											})] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											onClick: handleGenerateMessage,
											disabled: isLoading || !studentId,
											className: "w-full gap-2",
											children: [isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), "Gerar Mensagem"]
										}),
										!studentId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-muted-foreground text-center",
											children: "Selecione um aluno para gerar mensagens personalizadas"
										}),
										suggestedMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, {
											className: "py-3 px-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
													className: "text-sm",
													children: "Mensagem Sugerida"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
													variant: "secondary",
													className: "text-xs",
													children: suggestedMessage.tone
												})]
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
											className: "px-4 pb-4 space-y-3",
											children: [
												suggestedMessage.subject && messageChannel === "email" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-xs font-medium text-muted-foreground",
													children: "Assunto"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-medium",
													children: suggestedMessage.subject
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "text-xs font-medium text-muted-foreground",
													children: "Mensagem"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm whitespace-pre-wrap bg-muted p-3 rounded-lg mt-1",
													children: suggestedMessage.message
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between pt-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs text-muted-foreground",
														children: ["CTA: ", suggestedMessage.callToAction]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
														size: "sm",
														variant: "outline",
														onClick: handleCopyMessage,
														className: "gap-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3 w-3" }), "Copiar"]
													})]
												})
											]
										})] })
									]
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
							value: "automacoes",
							className: "flex-1 flex flex-col m-0 overflow-hidden",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
								className: "flex-1 p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "text-xs font-medium mb-1.5 block",
											children: "Descreva a automação que pretende criar"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
											placeholder: "Ex: Quando um aluno ficar 7 dias sem atividade, criar uma tarefa de follow-up e enviar um email de reengajamento...",
											value: automationPrompt,
											onChange: (e) => setAutomationPrompt(e.target.value),
											className: "min-h-[100px] resize-none"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											onClick: handleGenerateAutomation,
											disabled: isLoading || !automationPrompt.trim(),
											className: "w-full gap-2",
											children: [isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-4 w-4" }), "Gerar Automação"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-xs text-muted-foreground space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-medium",
												children: "Exemplos:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
												className: "list-disc list-inside space-y-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Se aluno não responder em 3 dias, criar tarefa urgente" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Quando inscrição for concluída, enviar parabéns" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Se risco de desistência for alto, notificar gestor" })
												]
											})]
										}),
										generatedAutomation && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, {
											className: "py-3 px-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
													className: "text-sm",
													children: generatedAutomation.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
													variant: "outline",
													className: "text-xs",
													children: generatedAutomation.trigger
												})]
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
											className: "px-4 pb-4 space-y-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm text-muted-foreground",
													children: generatedAutomation.description
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "text-xs font-medium",
														children: "Condições"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "flex flex-wrap gap-1 mt-1",
														children: generatedAutomation.conditions.map((c, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
															variant: "secondary",
															className: "text-xs",
															children: [
																c.field,
																" ",
																c.operator,
																" ",
																c.value
															]
														}, i))
													})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "text-xs font-medium",
														children: "Ações"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "flex flex-wrap gap-1 mt-1",
														children: generatedAutomation.actions.map((a, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
															variant: "outline",
															className: "text-xs",
															children: a.type
														}, i))
													})] })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-muted-foreground italic",
													children: generatedAutomation.explanation
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
													onClick: handleUseAutomation,
													className: "w-full gap-2",
													disabled: !onAutomationGenerated,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-4 w-4" }), "Usar esta Automação"]
												})
											]
										})] })
									]
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsContent, {
							value: "perguntar",
							className: "flex-1 flex flex-col m-0 overflow-hidden",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
								className: "flex-1 p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3",
									children: [messages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-center py-8",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-12 w-12 mx-auto text-muted-foreground mb-4" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-medium mb-2",
												children: "Pergunte ao Copilot"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm text-muted-foreground",
												children: "Faça perguntas sobre alunos, turmas, progresso ou peça recomendações de ações."
											})
										]
									}) : messages.map((msg, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: cn("p-3 rounded-lg", msg.role === "assistant" ? "bg-muted" : "bg-primary/10 ml-4"),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm whitespace-pre-wrap",
											children: msg.content
										})
									}, idx)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: messagesEndRef })]
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-4 border-t border-border",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
										placeholder: "Pergunte algo...",
										value: userMessage,
										onChange: (e) => setUserMessage(e.target.value),
										onKeyDown: (e) => {
											if (e.key === "Enter" && !e.shiftKey) {
												e.preventDefault();
												handleSendMessage();
											}
										},
										className: "min-h-[60px] resize-none"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										onClick: handleSendMessage,
										disabled: !userMessage.trim() || isLoading,
										size: "icon",
										className: "h-auto",
										children: isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" })
									})]
								})
							})]
						})
					]
				}),
				messages.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-2 border-t border-border",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						size: "sm",
						className: "w-full text-muted-foreground",
						onClick: clearMessages,
						children: "Limpar conversa"
					})
				})
			]
		})
	});
}
function SJLayout({ children }) {
	const { currentWorkspace } = useWorkspace();
	const { installedModuleIds, isLoading } = useWorkspaceModules();
	const [copilotOpen, setCopilotOpen] = (0, import_react.useState)(false);
	const [menuOpen, setMenuOpen] = (0, import_react.useState)(false);
	if (!currentWorkspace) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: "/dashboard",
		replace: true
	});
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen flex items-center justify-center bg-background",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-8 w-8 animate-spin text-primary" })
	});
	if (!installedModuleIds.includes("student-journey")) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen flex items-center justify-center bg-background p-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "max-w-md w-full",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, {
				className: "text-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto mb-4 h-16 w-16 rounded-full bg-muted flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-8 w-8 text-muted-foreground" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
					className: "text-xl",
					children: "Módulo Não Instalado"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "text-center space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-muted-foreground",
					children: [
						"O módulo ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Student Journey" }),
						" não está instalado neste workspace. Instale-o através do Marketplace para aceder a esta funcionalidade."
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
						to: "/dashboard",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							children: "Voltar ao Dashboard"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
						to: "/dashboard/marketplace",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							className: "gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, { className: "h-4 w-4" }), "Ir ao Marketplace"]
						})
					})]
				})]
			})]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen flex flex-col md:flex-row bg-background",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SJSidebar, {
				className: "hidden md:flex sticky top-0 h-screen",
				onOpenAssistant: () => setCopilotOpen(true)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "md:hidden sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background px-3 py-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
						open: menuOpen,
						onOpenChange: setMenuOpen,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTrigger, {
							asChild: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								size: "icon",
								"aria-label": "Abrir menu Student Journey",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "h-5 w-5" })
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
							side: "left",
							className: "p-0 w-72 max-w-[85vw]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, {
								className: "sr-only",
								children: "Menu Student Journey"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SJSidebar, {
								className: "w-full border-r-0",
								onNavigate: () => setMenuOpen(false),
								onOpenAssistant: () => {
									setMenuOpen(false);
									setCopilotOpen(true);
								}
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "flex-1 truncate font-semibold text-foreground",
						children: "Student Journey"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						className: "gap-1",
						onClick: () => setCopilotOpen(true),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), "Copilot"]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex-1 min-w-0 p-4 md:p-6 overflow-x-hidden",
				children
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SJCopilotDrawer, {
				open: copilotOpen,
				onOpenChange: setCopilotOpen
			})
		]
	});
}
//#endregion
export { SJLayout as t };
