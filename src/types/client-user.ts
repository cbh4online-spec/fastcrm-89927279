// Types for Client Users (B2B Professional Clients)

export type ClientUserStatus = 'active' | 'suspended' | 'pending';

export interface ClientUser {
  id: string;
  auth_user_id: string | null; // NULL for pending invitations
  workspace_id: string;
  contact_id: string | null;
  company_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  tax_id: string | null;
  billing_address: AddressData;
  shipping_address: AddressData;
  credit_limit: number;
  payment_terms: string;
  status: ClientUserStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Relations
  contact?: {
    id: string;
    name: string;
    email: string | null;
  } | undefined;
  company?: {
    id: string;
    name: string;
  } | undefined;
}

export interface AddressData {
  street?: string | undefined;
  city?: string | undefined;
  postal_code?: string | undefined;
  country?: string | undefined;
  additional_info?: string | undefined;
}

export interface CreateClientUserData {
  workspace_id: string;
  name: string;
  email: string;
  phone?: string | undefined;
  tax_id?: string | undefined;
  billing_address?: AddressData | undefined;
  shipping_address?: AddressData | undefined;
  credit_limit?: number | undefined;
  payment_terms?: string | undefined;
  contact_id?: string | undefined;
  company_id?: string | undefined;
  notes?: string | undefined;
}

export interface UpdateClientUserData {
  name?: string | undefined;
  email?: string | null | undefined;
  phone?: string | undefined;
  tax_id?: string | undefined;
  billing_address?: AddressData | undefined;
  shipping_address?: AddressData | undefined;
  credit_limit?: number | undefined;
  payment_terms?: string | undefined;
  status?: ClientUserStatus | undefined;
  notes?: string | undefined;
}

// Status display helpers
export const clientUserStatusConfig: Record<ClientUserStatus, {
  label: string;
  labelPT: string;
  color: string;
  bgColor: string;
}> = {
  active: {
    label: 'Active',
    labelPT: 'Activo',
    color: 'text-green-700',
    bgColor: 'bg-green-100'
  },
  suspended: {
    label: 'Suspended',
    labelPT: 'Suspenso',
    color: 'text-red-700',
    bgColor: 'bg-red-100'
  },
  pending: {
    label: 'Pending',
    labelPT: 'Pendente',
    color: 'text-amber-700',
    bgColor: 'bg-amber-100'
  }
};
