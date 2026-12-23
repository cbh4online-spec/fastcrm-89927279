/**
 * Build merge variables for abandoned cart recovery templates.
 * Used both client-side (preview) and server-side (edge function).
 */

export interface CartForVariables {
  customer_name?: string | null | undefined;
  customer_email?: string | null | undefined;
  subtotal?: number | null | undefined;
  items?: Array<{ name?: string | undefined; quantity?: number | undefined; price?: number | undefined }> | null | undefined;
  abandoned_at?: string | null | undefined;
  recovery_token?: string | null | undefined;
}

export interface StoreForVariables {
  store_name?: string | null | undefined;
  store_slug?: string | null | undefined;
  workspace_id?: string | undefined;
}

export function buildRecoveryTemplateVariables(
  cart: CartForVariables,
  store: StoreForVariables,
  baseUrl?: string,
): Record<string, string> {
  const items = (cart.items || []) as Array<{ name?: string | undefined; quantity?: number | undefined; price?: number | undefined }>;

  const cartItemsSummary = items
    .map((i) => `${i.name || "Produto"} ×${i.quantity || 1}`)
    .join(", ");

  const recoveryLink =
    cart.recovery_token && store.store_slug
      ? `${baseUrl || ""}/store/${store.store_slug}/recover/${cart.recovery_token}`
      : "";

  return {
    contact_name: cart.customer_name || cart.customer_email || "Cliente",
    store_name: store.store_name || "Loja",
    cart_total: `€${(cart.subtotal || 0).toFixed(2)}`,
    cart_items_summary: cartItemsSummary || "artigos no carrinho",
    recovery_link: recoveryLink,
    abandoned_at: cart.abandoned_at
      ? new Date(cart.abandoned_at).toLocaleString("pt-PT")
      : "",
    workspace_name: store.store_name || "",
  };
}

/**
 * Replace {{variable}} placeholders in a string with values from the map.
 */
export function resolveTemplateVariables(
  template: string,
  variables: Record<string, string>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => variables[key] ?? match);
}
