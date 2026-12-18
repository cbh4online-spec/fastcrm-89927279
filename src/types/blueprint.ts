import { FormSchema } from './formSchema';

export interface BlueprintCustomField {
  name: string;
  type: 'text' | 'textarea' | 'number' | 'currency' | 'date' | 'datetime' | 'boolean' | 'select' | 'multiselect' | 'email' | 'phone' | 'url';
  required: boolean;
  options?: { label: string; value: string }[] | undefined;
  sourceFieldId?: string | undefined;
  mappingRule?: string | undefined;
}

export interface BlueprintSection {
  id: string;
  name: string;
  description?: string | undefined;
  fields: string[];
  collapsed?: boolean | undefined;
}

export interface BlueprintPipelineStage {
  name: string;
  color: string;
  position: number;
  description?: string | undefined;
}

export interface BlueprintAutomation {
  name: string;
  description: string;
  trigger: string;
  conditions: { field: string; operator: string; value: string }[];
  actions: { type: string; config: Record<string, unknown> }[];
}

export interface BlueprintDedupeRule {
  field: string;
  priority: number;
  matchType: 'exact' | 'fuzzy' | 'normalized';
}

export interface CrmBlueprint {
  id: string;
  version: number;
  name: string;
  description?: string | undefined;
  entityType: 'lead' | 'contact' | 'opportunity';
  customFields: BlueprintCustomField[];
  sections: BlueprintSection[];
  pipelineStages?: BlueprintPipelineStage[] | undefined;
  automations: BlueprintAutomation[];
  dedupeRules: BlueprintDedupeRule[];
  mappingRules: { sourceField: string; targetField: string; transform?: string | undefined }[];
  sourceFormSchema?: FormSchema | undefined;
  metadata: {
    createdAt: string;
    updatedAt: string;
    createdBy?: string | undefined;
    status: 'draft' | 'active' | 'archived';
  };
}

export interface BlueprintClarifyingQuestion {
  id: string;
  question: string;
  type: 'single' | 'multiple' | 'text';
  options?: { label: string; value: string }[] | undefined;
  answer?: string | string[] | undefined;
}

export interface BlueprintGenerationRequest {
  formSchema?: FormSchema | undefined;
  naturalLanguageDescription?: string | undefined;
  clarifyingAnswers?: Record<string, string | string[]> | undefined;
}

export interface BlueprintGenerationResponse {
  needsClarification: boolean;
  questions?: BlueprintClarifyingQuestion[] | undefined;
  blueprint?: CrmBlueprint | undefined;
  confidence?: number | undefined;
  explanation?: string | undefined;
}
