import type { SupabaseClient } from "@supabase/supabase-js";
import type { StarterPack } from "@/config/businessModelStarterPacks";

export interface ApplyStarterPackResult {
  pipeline: boolean;
  stages: number;
  customFields: number;
  forms: number;
  automationSuggestions: number;
  errors: string[];
}

const ENTITY_KEYS = [
  ["lead", "leads"],
  ["contact", "contacts"],
  ["company", "companies"],
  ["opportunity", "opportunities"],
] as const;

/**
 * Monta o pacote de arranque numa organização acabada de criar: funil e etapas,
 * campos personalizados, formulário de entrada e automações SUGERIDAS (ficam
 * `pending` para a pessoa aprovar; nada é ativado nem enviado sozinho).
 *
 * Nunca lança: a organização já existe e um passo falhado não deve bloquear a
 * entrada no CRM. Os erros vêm em `errors` para registo.
 */
export async function applyStarterPack(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db: SupabaseClient<any>,
  workspaceId: string,
  userId: string,
  pack: StarterPack,
): Promise<ApplyStarterPackResult> {
  const result: ApplyStarterPackResult = {
    pipeline: false,
    stages: 0,
    customFields: 0,
    forms: 0,
    automationSuggestions: 0,
    errors: [],
  };
  const { config } = pack;

  // 1. Funil: só fica por defeito se a organização ainda não tiver um.
  try {
    const { data: existingDefault } = await db
      .from("pipelines")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("is_default", true)
      .limit(1);
    const hasDefault = (existingDefault ?? []).length > 0;

    const { data: pipeline, error } = await db
      .from("pipelines")
      .insert({
        workspace_id: workspaceId,
        name: config.pipeline.name,
        type: "sales",
        description: `Criado pelo pacote de arranque «${pack.label}»`,
        is_default: !hasDefault,
      })
      .select("id")
      .single();
    if (error) throw error;
    result.pipeline = true;

    const total = config.pipeline.stages.length;
    const { error: stagesError } = await db.from("pipeline_stages").insert(
      config.pipeline.stages.map((s) => ({
        workspace_id: workspaceId,
        pipeline_id: pipeline.id,
        name: s.name,
        position: s.position,
        color: s.color,
        probability: Math.round((s.position / total) * 100),
        description: s.description,
      })),
    );
    if (stagesError) throw stagesError;
    result.stages = total;
  } catch (e) {
    result.errors.push(`pipeline: ${errorMessage(e)}`);
  }

  // 2. Campos personalizados (sem duplicar campos com o mesmo nome).
  const fields = ENTITY_KEYS.flatMap(([entityType, key]) =>
    config.customFields[key].map((f, i) => ({
      workspace_id: workspaceId,
      entity_type: entityType,
      name: f.name,
      field_type: f.field_type,
      required: f.required,
      options: f.options ? { choices: f.options } : null,
      position: i + 1,
    })),
  );
  if (fields.length > 0) {
    const { error } = await db
      .from("custom_fields")
      .upsert(fields, { onConflict: "workspace_id,entity_type,name", ignoreDuplicates: true });
    if (error) result.errors.push(`custom_fields: ${errorMessage(error)}`);
    else result.customFields = fields.length;
  }

  // 3. Formulários de entrada.
  for (const form of config.forms) {
    const { error } = await db.from("forms").insert({
      workspace_id: workspaceId,
      created_by: userId,
      name: form.name,
      description: form.description,
      form_type: "lead",
      schema: {
        fields: form.fields.map((f, idx) => ({
          id: `field_${idx}`,
          name: f.name,
          type: f.type,
          required: f.required,
          options: f.options,
        })),
      },
      is_active: true,
    });
    if (error) result.errors.push(`forms: ${errorMessage(error)}`);
    else result.forms += 1;
  }

  // 4. Automações sugeridas (pendentes de aprovação).
  if (config.automations.length > 0) {
    const { error } = await db.from("automation_suggestions").insert(
      config.automations.map((a) => ({
        workspace_id: workspaceId,
        title: a.name,
        description: a.description,
        trigger_type: a.trigger,
        trigger_config: { source: "starter_pack", pack: pack.id },
        conditions: {},
        actions: { steps: a.actions.map((label) => ({ type: "action", label })) },
        confidence: 0.8,
        explanation: `Sugerida pelo pacote de arranque «${pack.label}».`,
        status: "pending",
      })),
    );
    if (error) result.errors.push(`automation_suggestions: ${errorMessage(error)}`);
    else result.automationSuggestions = config.automations.length;
  }

  return result;
}

function errorMessage(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return String(e);
}
