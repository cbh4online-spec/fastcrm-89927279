// Prompt versionado da análise de crescimento (bgi-insights).
// Mudar o texto ou a ferramenta obriga a subir `version`: a versão fica em cada registo de
// ai_usage_logs e entra no input_hash, para se saber que prompt gerou cada análise.

import type { LLMTaskSpec } from "../_shared/llm-gateway.ts";

export interface BgiInsightsInput {
  period: string;
  start: string;
  end: string;
  indicators: Array<{ id: string; name: string; unit: string; current: number | null; previous: number | null; yoy: number | null }>;
  objectives: Array<{ indicator_id: string; target: number; direction: string }>;
}

const item = { $ref: "#/$defs/item" };

export const BGI_INSIGHTS_PROMPT: LLMTaskSpec<BgiInsightsInput> = {
  id: "bgi-insights",
  version: "2026-12-10.1",
  system:
    "És um analista de crescimento para PME portuguesas. Responde em português de Portugal. Usa APENAS os números fornecidos; nunca inventes valores nem indicadores. Cada item tem de indicar o indicator_id em que se baseia (um dos ids fornecidos). 'previous' é o período anterior e 'yoy' o mesmo período do ano anterior. Objetivos com direction 'gte' são mínimos e 'lte' máximos. Dá no máximo 5 ações concretas e realistas.",
  buildUserMessage: (input) => JSON.stringify(input),
  tool: {
    name: "report_growth_insights",
    description: "Análise executiva baseada apenas nos indicadores fornecidos.",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["summary", "highlights", "alerts", "objectives_at_risk", "actions"],
      properties: {
        summary: { type: "string", description: "3 a 5 frases em português de Portugal." },
        highlights: { type: "array", items: item },
        alerts: { type: "array", items: item },
        objectives_at_risk: { type: "array", items: item },
        actions: { type: "array", maxItems: 5, items: item },
      },
      $defs: {
        item: { type: "object", additionalProperties: false, required: ["text", "indicator_id"], properties: { text: { type: "string" }, indicator_id: { type: "string" } } },
      },
    },
  },
  // Mesmo modelo de antes; o segundo só é usado se o primeiro estiver indisponível.
  models: ["google/gemini-3-flash-preview", "google/gemini-2.5-flash"],
  tier: "medium",
  maxTokens: 2048,
  temperature: 0.2,
};
