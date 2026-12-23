// Form Builder Types

export type FormType = 'lead' | 'contact' | 'opportunity' | 'custom';
export type FormStatus = 'draft' | 'active' | 'archived';
export type TargetEntity = 'contact' | 'company' | 'lead' | 'opportunity';
export type FieldWidth = 'full' | 'half' | 'third';

export type FormFieldType = 
  | 'text' 
  | 'email' 
  | 'phone' 
  | 'number' 
  | 'currency'
  | 'date' 
  | 'datetime'
  | 'textarea' 
  | 'select' 
  | 'multi_select'
  | 'checkbox'
  | 'radio'
  | 'file'
  | 'hidden'
  | 'heading'
  | 'paragraph';

export interface FormSection {
  id: string;
  title: string;
  description?: string | undefined;
  position: number;
  isCollapsible?: boolean | undefined;
}

export interface ConditionalRule {
  id: string;
  fieldKey: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'not_empty' | 'empty' | 'greater' | 'less';
  value: string;
  action: 'show' | 'hide' | 'require' | 'change_label';
  targetFieldKey: string;
  newValue?: string | undefined;
}

export interface ValidationRule {
  type: 'required' | 'email' | 'phone' | 'nif' | 'min_length' | 'max_length' | 'pattern' | 'min' | 'max';
  value?: string | number | undefined;
  message?: string | undefined;
}

export interface FormattingConfig {
  autoFormat?: boolean | undefined;
  normalizePhone?: boolean | undefined;
  phonePrefix?: string | undefined;
  validateNif?: boolean | undefined;
  validateEmail?: boolean | undefined;
}

export interface FormFieldConfig {
  id: string;
  key: string;
  label: string;
  type: FormFieldType;
  placeholder?: string | undefined;
  helpText?: string | undefined;
  isRequired: boolean;
  isVisible: boolean;
  section: string;
  position: number;
  options?: string[] | undefined;
  validationRules?: ValidationRule[] | undefined;
  formattingConfig?: FormattingConfig | undefined;
  conditionalVisibility?: ConditionalRule | undefined;
  width: FieldWidth;
  defaultValue?: string | undefined;
  customFieldId?: string | undefined;
}

export interface FormSchema {
  sections: FormSection[];
  fields: FormFieldConfig[];
  settings: {
    showProgressBar?: boolean | undefined;
    submitButtonText?: string | undefined;
    layout?: 'single' | 'multi-step' | undefined;
  };
}

export interface SubmissionActions {
  createContact: boolean;
  createOpportunity: boolean;
  createLead: boolean;
  tags: string[];
  assignTo?: string | undefined;
  redirectUrl?: string | undefined;
  successMessage?: string | undefined;
  webhooks: string[];
  sendEmail?: {
    enabled: boolean;
    templateId?: string | undefined;
  } | undefined;
}

export interface FormStyling {
  theme: 'default' | 'minimal' | 'modern' | 'custom';
  primaryColor?: string | undefined;
  backgroundColor?: string | undefined;
  fontFamily?: string | undefined;
  borderRadius?: string | undefined;
}

export interface FormDefinition {
  id: string;
  workspace_id: string;
  name: string;
  description?: string | undefined;
  slug?: string | undefined;
  form_type: FormType;
  target_entity: TargetEntity;
  industry_type: string;
  status: FormStatus;
  schema: FormSchema;
  conditional_logic: ConditionalRule[];
  submission_actions: SubmissionActions;
  success_message: string;
  styling: FormStyling;
  is_public: boolean;
  submissions_count: number;
  last_submission_at?: string | undefined;
  created_by?: string | undefined;
  created_at: string;
  updated_at: string;
}

export interface FormField {
  id: string;
  form_id: string;
  custom_field_id?: string | undefined;
  field_key: string;
  label: string;
  field_type: FormFieldType;
  placeholder?: string | undefined;
  help_text?: string | undefined;
  is_required: boolean;
  is_visible: boolean;
  section: string;
  position: number;
  options?: string[] | undefined;
  validation_rules: ValidationRule[];
  formatting_config: FormattingConfig;
  conditional_visibility?: ConditionalRule | undefined;
  width: FieldWidth;
  created_at: string;
  updated_at: string;
}

export interface FormSubmission {
  id: string;
  form_id: string;
  workspace_id: string;
  raw_data: Record<string, unknown>;
  processed_data?: Record<string, unknown> | undefined;
  created_contact_id?: string | undefined;
  created_company_id?: string | undefined;
  created_opportunity_id?: string | undefined;
  created_lead_id?: string | undefined;
  ip_address?: string | undefined;
  user_agent?: string | undefined;
  utm_source?: string | undefined;
  utm_medium?: string | undefined;
  utm_campaign?: string | undefined;
  processing_status: 'pending' | 'processing' | 'completed' | 'failed';
  processing_errors?: Array<{ field: string; error: string }> | undefined;
  ai_summary?: string | undefined;
  ai_score?: number | undefined;
  submitted_at: string;
  processed_at?: string | undefined;
}

export interface FormTemplate {
  id: string;
  workspace_id?: string | undefined;
  name: string;
  description?: string | undefined;
  form_type: FormType;
  industry_type?: string | undefined;
  schema: FormSchema;
  is_system: boolean;
  is_public: boolean;
  usage_count: number;
  created_by?: string | undefined;
  created_at: string;
}

export interface CreateFormInput {
  name: string;
  description?: string | undefined;
  form_type: FormType;
  target_entity: TargetEntity;
  industry_type?: string | undefined;
  schema?: FormSchema | undefined;
  template_id?: string | undefined;
}

export interface UpdateFormInput {
  id: string;
  name?: string | undefined;
  description?: string | undefined;
  slug?: string | undefined;
  status?: FormStatus | undefined;
  schema?: FormSchema | undefined;
  conditional_logic?: ConditionalRule[] | undefined;
  submission_actions?: SubmissionActions | undefined;
  success_message?: string | undefined;
  styling?: FormStyling | undefined;
  is_public?: boolean | undefined;
}

// UI Labels
export const FORM_TYPE_LABELS: Record<FormType, string> = {
  lead: 'Lead / Pedido de Contacto',
  contact: 'Contacto',
  opportunity: 'Oportunidade',
  custom: 'Personalizado',
};

export const FORM_STATUS_LABELS: Record<FormStatus, string> = {
  draft: 'Rascunho',
  active: 'Ativo',
  archived: 'Arquivado',
};

export const TARGET_ENTITY_LABELS: Record<TargetEntity, string> = {
  contact: 'Contacto',
  company: 'Empresa',
  lead: 'Lead',
  opportunity: 'Oportunidade',
};

export const FIELD_TYPE_LABELS: Record<FormFieldType, string> = {
  text: 'Texto',
  email: 'Email',
  phone: 'Telefone',
  number: 'Número',
  currency: 'Moeda',
  date: 'Data',
  datetime: 'Data e Hora',
  textarea: 'Texto Longo',
  select: 'Seleção',
  multi_select: 'Seleção Múltipla',
  checkbox: 'Checkbox',
  radio: 'Opções',
  file: 'Ficheiro',
  hidden: 'Oculto',
  heading: 'Título',
  paragraph: 'Parágrafo',
};

export const INDUSTRY_TEMPLATES: Record<string, { name: string; description: string }> = {
  default: { name: 'Padrão', description: 'Formulário genérico' },
  formacao: { name: 'Formação', description: 'Inscrições e matrículas' },
  saude: { name: 'Saúde', description: 'Consultas e pacientes' },
  servicos: { name: 'Serviços', description: 'Orçamentos e projetos' },
  agencia: { name: 'Agência', description: 'Briefings e campanhas' },
};

// Default empty form schema
export const DEFAULT_FORM_SCHEMA: FormSchema = {
  sections: [
    { id: 'main', title: 'Informações', position: 0 }
  ],
  fields: [],
  settings: {
    showProgressBar: false,
    submitButtonText: 'Enviar',
    layout: 'single',
  },
};

// System fields available for forms
export const SYSTEM_FIELDS: Omit<FormFieldConfig, 'id' | 'position'>[] = [
  { key: 'name', label: 'Nome', type: 'text', isRequired: true, isVisible: true, section: 'main', width: 'full' },
  { key: 'email', label: 'Email', type: 'email', isRequired: false, isVisible: true, section: 'main', width: 'half' },
  { key: 'phone', label: 'Telefone', type: 'phone', isRequired: false, isVisible: true, section: 'main', width: 'half' },
  { key: 'company', label: 'Empresa', type: 'text', isRequired: false, isVisible: true, section: 'main', width: 'full' },
  { key: 'message', label: 'Mensagem', type: 'textarea', isRequired: false, isVisible: true, section: 'main', width: 'full' },
  { key: 'source', label: 'Como conheceu', type: 'select', isRequired: false, isVisible: true, section: 'main', width: 'full', options: ['Website', 'Google', 'Redes Sociais', 'Indicação', 'Outro'] },
];
