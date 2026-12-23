// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface GetTodayInput {
  workspaceId: string;
}
export interface GetTodayOutput {
  tasks: {
    id: string;
    title: string;
    dueAt: string | null;
    due: "overdue" | "today" | "tomorrow" | "week" | "later" | "none" | "__unknown__";
    timeLabel: string | null;
    priority: string | null;
    relatedType: string | null;
  }[];
  upcomingCount: number;
  newLeadsCount: number;
  newLeads: {
    id: string;
    name: string;
    companyName: string | null;
    phone: string | null;
    email: string | null;
    status: string | null;
    source: string | null;
    isNew: boolean;
    createdAt: string;
  }[];
}
/** O que há para tratar agora: tarefas atrasadas e de hoje, e leads novas. */
export function getToday(input: GetTodayInput): Promise<GetTodayOutput> {
  return api.get<GetTodayOutput>(`/api/public/mobile/today` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"tasks":{"items":{"props":{"due":{"enum":["overdue","today","tomorrow","week","later","none"]}}}}}}) as GetTodayOutput);
}

export interface ListLeadsInput {
  workspaceId: string;
  search?: string;
  offset?: number;
}
export interface ListLeadsOutput {
  leads: {
    id: string;
    name: string;
    companyName: string | null;
    phone: string | null;
    email: string | null;
    status: string | null;
    source: string | null;
    isNew: boolean;
    createdAt: string;
  }[];
  nextOffset: number | null;
}
/** Leads ativas do espaço de trabalho, mais recentes primeiro, por páginas. */
export function listLeads(input: ListLeadsInput): Promise<ListLeadsOutput> {
  return api.get<ListLeadsOutput>(`/api/public/mobile/leads` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListMyTasksInput {
  workspaceId: string;
}
export interface ListMyTasksOutput {
  tasks: {
    id: string;
    title: string;
    dueAt: string | null;
    due: "overdue" | "today" | "tomorrow" | "week" | "later" | "none" | "__unknown__";
    timeLabel: string | null;
    priority: string | null;
    relatedType: string | null;
  }[];
}
/** Tarefas pendentes do utilizador, por prazo. */
export function listMyTasks(input: ListMyTasksInput): Promise<ListMyTasksOutput> {
  return api.get<ListMyTasksOutput>(`/api/public/mobile/tasks` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"tasks":{"items":{"props":{"due":{"enum":["overdue","today","tomorrow","week","later","none"]}}}}}}) as ListMyTasksOutput);
}

export interface ListWorkspacesOutput {
  workspaces: {
    id: string;
    name: string;
    role: string;
  }[];
}
/** Espaços de trabalho a que o utilizador pertence. */
export function listWorkspaces(): Promise<ListWorkspacesOutput> {
  return api.get<ListWorkspacesOutput>(`/api/public/mobile/workspaces`);
}
