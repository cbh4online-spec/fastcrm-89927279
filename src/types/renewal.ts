// Renewal Contracts Module Types

export type RenewalSourceType = 'proposal' | 'order' | 'opportunity' | 'manual';
export type RenewalContractStatus =
  "active" | "paused" | "cancelled" | "expired";
export type RenewalRiskLevel = 'low' | 'medium' | 'high';
export type RenewalBillingType = 'invoice' | 'stripe' | 'external';
export type RenewalIntervalType = 'monthly' | 'quarterly' | 'semi_annual' | 'yearly' | 'custom';
export type RenewalItemType = 'domain' | 'software_license' | 'hours_pack' | 'retainer' | 'subscription';
export type RenewalPricingModel = 'fixed' | 'per_seat' | 'per_unit' | 'usage' | 'hybrid';
export type RenewalItemStatus = 'active' | 'pending_renewal' | 'overdue' | 'cancelled' | 'expired';
export type RenewalUsageType = 'hours' | 'credits' | 'seats_addon';
export type RenewalEventType = 'created' | 'renewal_due' | 'renewed' | 'invoice_sent' | 'payment_received' | 'overdue' | 'consumption_logged' | 'paused' | 'cancelled';

// --- Main interfaces ---

export interface RenewalStripeState {
  status: string;
  last_sync_at: string;
  cancel_at: string | null;
  ended_at?: string | null | undefined;
  open_invoice: {
    id: string;
    number: string | null;
    amount: number;
    currency: string;
    status: string;
    attempts: number;
    due_date: string | null;
    url: string | null;
    count: number;
  } | null;
  price_mismatch: { stripe: number; crm: number } | null;
  interval_mismatch: {
    stripe: RenewalIntervalType;
    crm: RenewalIntervalType;
  } | null;
}

export interface RenewalAlertPreferences {
  thresholds?: number[] | undefined;
  notify_user?: boolean | undefined;
  notify_client?: boolean | undefined;
  stripe_cancel_at?: string | undefined;
}

export interface RenewalContract {
  id: string;
  workspace_id: string;
  company_id: string | null;
  contact_id: string | null;
  source_type: RenewalSourceType;
  source_id: string | null;
  status: RenewalContractStatus;
  billing_type: RenewalBillingType;
  currency: string;
  payment_terms_days: number | null;
  start_date: string;
  next_renewal_date: string | null;
  renewal_interval: RenewalIntervalType;
  auto_renew: boolean;
  owner_user_id: string | null;
  notes: string | null;
  health_score: number;
  total_mrr: number;
  risk_level: RenewalRiskLevel;
  reasons_json: {
    reasons?: string[] | undefined;
    suggested_action?: string | undefined;
    updated_at?: string | undefined;
  } | null;
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
  dunning_attempts: number;
  /** Último estado lido no Stripe. Só o servidor escreve. */
  stripe_state?: RenewalStripeState | null | undefined;
  alert_settings?: RenewalAlertPreferences | null | undefined;
  created_at: string;
  updated_at: string;
  // Relations (populated on queries)
  company?: { id: string; name: string } | null | undefined;
  contact?: { id: string; name: string } | null | undefined;
  items?: RenewalItem[] | undefined;
}

export interface RenewalItem {
  id: string;
  workspace_id: string;
  contract_id: string;
  item_type: RenewalItemType;
  product_id: string | null;
  name: string;
  qty: number;
  unit_price: number;
  pricing_model: RenewalPricingModel;
  renewal_interval: RenewalIntervalType;
  next_renewal_date: string | null;
  end_date: string | null;
  grace_period_days: number;
  status: RenewalItemStatus;
  meta_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface RenewalUsageEntry {
  id: string;
  workspace_id: string;
  contract_id: string;
  renewal_item_id: string;
  usage_type: RenewalUsageType;
  amount: number;
  unit: string;
  source_type: string | null;
  source_id: string | null;
  description: string | null;
  created_by: string | null;
  created_at: string;
}

export interface RenewalEvent {
  id: string;
  workspace_id: string;
  contract_id: string;
  event_type: RenewalEventType;
  payload_json: Record<string, unknown>;
  created_at: string;
}

// --- Input types ---

export interface CreateRenewalContractInput {
  company_id?: string | undefined;
  contact_id?: string | undefined;
  source_type?: RenewalSourceType | undefined;
  source_id?: string | undefined;
  status?: RenewalContractStatus | undefined;
  billing_type?: RenewalBillingType | undefined;
  currency?: string | undefined;
  payment_terms_days?: number | undefined;
  start_date?: string | undefined;
  next_renewal_date?: string | undefined;
  renewal_interval?: RenewalIntervalType | undefined;
  auto_renew?: boolean | undefined;
  owner_user_id?: string | undefined;
  notes?: string | undefined;
}

export interface CreateRenewalItemInput {
  contract_id: string;
  item_type: RenewalItemType;
  product_id?: string | undefined;
  name: string;
  qty?: number | undefined;
  unit_price: number;
  pricing_model?: RenewalPricingModel | undefined;
  renewal_interval?: RenewalIntervalType | undefined;
  next_renewal_date?: string | undefined;
  end_date?: string | undefined;
  grace_period_days?: number | undefined;
  meta_json?: Record<string, unknown> | undefined;
}

// --- Discount types ---

export type RenewalDiscountType = 'percentage' | 'fixed_amount';

export interface RenewalDiscount {
  id: string;
  workspace_id: string;
  contract_id: string;
  renewal_item_id: string | null;
  name: string;
  discount_type: RenewalDiscountType;
  discount_value: number;
  start_date: string;
  end_date: string | null;
  max_cycles: number | null;
  cycles_used: number;
  is_active: boolean;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateRenewalDiscountInput {
  contract_id: string;
  renewal_item_id?: string | null | undefined;
  name: string;
  discount_type?: RenewalDiscountType | undefined;
  discount_value: number;
  start_date: string;
  end_date?: string | null | undefined;
  max_cycles?: number | null | undefined;
  notes?: string | null | undefined;
}

export interface LogUsageInput {
  contract_id: string;
  renewal_item_id: string;
  usage_type?: RenewalUsageType | undefined;
  amount: number;
  unit?: string | undefined;
  source_type?: string | undefined;
  source_id?: string | undefined;
  description?: string | undefined;
}

// --- Display helpers ---

export const RENEWAL_INTERVAL_LABELS: Record<RenewalIntervalType, string> = {
  monthly: 'Mensal',
  quarterly: 'Trimestral',
  semi_annual: 'Semestral',
  yearly: 'Anual',
  custom: 'Personalizado',
};

export const RENEWAL_ITEM_TYPE_LABELS: Record<RenewalItemType, string> = {
  domain: 'Domínio',
  software_license: 'Licença Software',
  hours_pack: 'Pack de Horas',
  retainer: 'Retainer/Manutenção',
  subscription: 'Subscrição',
};

export const RENEWAL_ITEM_TYPE_ICONS: Record<RenewalItemType, string> = {
  domain: 'Globe',
  software_license: 'Monitor',
  hours_pack: 'Clock',
  retainer: 'Shield',
  subscription: 'RefreshCw',
};

export const RENEWAL_STATUS_CONFIG: Record<RenewalContractStatus, { label: string; color: string; bgColor: string }> = {
  active: { label: 'Ativo', color: 'text-green-600', bgColor: 'bg-green-50' },
  paused: { label: 'Pausado', color: 'text-yellow-600', bgColor: 'bg-yellow-50' },
  cancelled: { label: 'Cancelado', color: 'text-red-600', bgColor: 'bg-red-50' },
  expired: { label: 'Expirado', color: 'text-muted-foreground', bgColor: 'bg-muted' },
};

export const RENEWAL_ITEM_STATUS_CONFIG: Record<RenewalItemStatus, { label: string; color: string }> = {
  active: { label: 'Ativo', color: 'text-green-600' },
  pending_renewal: { label: 'Renovação Pendente', color: 'text-yellow-600' },
  overdue: { label: 'Em Atraso', color: 'text-red-600' },
  cancelled: { label: 'Cancelado', color: 'text-red-600' },
  expired: { label: 'Expirado', color: 'text-muted-foreground' },
};

export const RENEWAL_BILLING_LABELS: Record<RenewalBillingType, string> = {
  invoice: 'Fatura',
  stripe: 'Stripe',
  external: 'Externo',
};

export const RENEWAL_EVENT_LABELS: Record<RenewalEventType, string> = {
  created: 'Contrato Criado',
  renewal_due: 'Renovação Próxima',
  renewed: 'Renovado',
  invoice_sent: 'Fatura Enviada',
  payment_received: 'Pagamento Recebido',
  overdue: 'Em Atraso',
  consumption_logged: 'Consumo Registado',
  paused: 'Pausado',
  cancelled: 'Cancelado',
};

export const PRICING_MODEL_LABELS: Record<RenewalPricingModel, string> = {
  fixed: 'Fixo',
  per_seat: 'Por Seat',
  per_unit: 'Por Unidade',
  usage: 'Por Uso',
  hybrid: 'Híbrido',
};

// Interval months mapping for MRR calculation
export const RENEWAL_INTERVAL_MONTHS: Record<RenewalIntervalType, number> = {
  monthly: 1,
  quarterly: 3,
  semi_annual: 6,
  yearly: 12,
  custom: 1, // fallback — use getEffectiveIntervalMonths for custom
};

/**
 * Calculate the effective interval in months from actual dates.
 * For standard intervals, returns the fixed value.
 * For custom, calculates from start_date → next_renewal_date.
 */
export function getEffectiveIntervalMonths(
  interval: RenewalIntervalType,
  startDate: string,
  nextRenewalDate: string | null
): number {
  if (interval !== 'custom') return RENEWAL_INTERVAL_MONTHS[interval];
  if (!nextRenewalDate) return 1;
  const start = new Date(startDate);
  const next = new Date(nextRenewalDate);
  const diffDays = Math.max(1, Math.round((next.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  return Math.max(1, diffDays / 30.44); // average days per month
}

/**
 * Calculate real MRR from total contract value and renewal interval.
 * total_mrr in DB is the contract periodic value, not necessarily monthly.
 */
export function calculateRealMRR(
  contractValue: number,
  interval: RenewalIntervalType,
  startDate?: string,
  nextRenewalDate?: string | null
): number {
  const months = interval === 'custom' && startDate
    ? getEffectiveIntervalMonths(interval, startDate, nextRenewalDate ?? null)
    : RENEWAL_INTERVAL_MONTHS[interval];
  return contractValue / months;
}

/**
 * Get the interval label suffix for display (e.g., "/mês", "/ano").
 * For custom, shows the period in months.
 */
export function getIntervalSuffix(
  interval: RenewalIntervalType,
  startDate?: string,
  nextRenewalDate?: string | null
): string {
  switch (interval) {
    case 'monthly': return '/mês';
    case 'quarterly': return '/trim.';
    case 'semi_annual': return '/sem.';
    case 'yearly': return '/ano';
    case 'custom': {
      if (!startDate || !nextRenewalDate) return '';
      const months = getEffectiveIntervalMonths(interval, startDate, nextRenewalDate);
      const rounded = Math.round(months);
      return `/${rounded} ${rounded === 1 ? 'mês' : 'meses'}`;
    }
  }
}

// Health score color helper
export function getHealthScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-yellow-600';
  if (score >= 40) return 'text-orange-600';
  return 'text-red-600';
}

export function getHealthScoreBg(score: number): string {
  if (score >= 80) return 'bg-green-500';
  if (score >= 60) return 'bg-yellow-500';
  if (score >= 40) return 'bg-orange-500';
  return 'bg-red-500';
}
