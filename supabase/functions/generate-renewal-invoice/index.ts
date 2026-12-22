import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { itemsDue, nextPeriodDate } from "../_shared/renewalPeriod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Recusas esperadas: 200 com `error`, para o ecrã mostrar a mensagem em vez de um erro genérico.
const refuse = (error: string) =>
  new Response(JSON.stringify({ error }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const db = createClient(supabaseUrl, supabaseServiceKey, { auth: { persistSession: false } });

  try {
    // Validate JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await db.auth.getUser(token);
    if (userError || !userData.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const { contract_id, workspace_id, next_renewal_date } = await req.json();
    if (!contract_id || !workspace_id) {
      return new Response(JSON.stringify({ error: "contract_id and workspace_id required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify workspace membership
    const { data: membership } = await db.from("workspace_members")
      .select("id").eq("workspace_id", workspace_id).eq("user_id", userId).maybeSingle();
    if (!membership) {
      return new Response(JSON.stringify({ error: "Not a member of this workspace" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Load contract
    const { data: contract, error: contractErr } = await db.from("renewal_contracts")
      .select("id, workspace_id, company_id, contact_id, total_mrr, currency, owner_user_id, status, renewal_interval, next_renewal_date, payment_terms_days, stripe_subscription_id")
      .eq("id", contract_id)
      .eq("workspace_id", workspace_id)
      .maybeSingle();

    if (contractErr || !contract) {
      return new Response(JSON.stringify({ error: "Contract not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (contract.stripe_subscription_id) {
      return refuse("Este contrato é cobrado pelo Stripe. A renovação e a fatura chegam com a sincronização.");
    }
    if (contract.status !== "active") return refuse("Só é possível confirmar a renovação de um contrato ativo.");
    if (next_renewal_date && !/^\d{4}-\d{2}-\d{2}$/.test(String(next_renewal_date))) return refuse("Data de renovação inválida.");

    const dueDay = contract.next_renewal_date ?? new Date().toISOString().split("T")[0];
    const nextDate = nextPeriodDate(contract.renewal_interval, dueDay, next_renewal_date);
    if (!nextDate) {
      return refuse(next_renewal_date
        ? "A próxima renovação tem de ser depois da data atual."
        : "Este contrato tem periodicidade personalizada. Indique a data da próxima renovação.");
    }

    // Itens a faturar neste período, incluindo os que estão em atraso
    const { data: allItems, error: itemsErr } = await db.from("renewal_items")
      .select("id, name, qty, unit_price, product_id, renewal_interval, next_renewal_date")
      .eq("contract_id", contract_id)
      .in("status", ["active", "pending_renewal", "overdue"]);
    if (itemsErr) throw itemsErr;
    const due = itemsDue(allItems || [], contract.renewal_interval, dueDay, nextDate);
    const items = due.map((d) => d.item);
    const itemsTotal = items.reduce((sum: number, i: any) => sum + (Number(i.qty) || 1) * (Number(i.unit_price) || 0), 0);
    if (itemsTotal <= 0) {
      return refuse("Este contrato não tem valor. Adicione ou corrija os itens antes de confirmar.");
    }

    // Reservar o período: se outro clique já o confirmou, a data mudou e não se cria uma segunda fatura.
    let claim = db.from("renewal_contracts").update({ next_renewal_date: nextDate }).eq("id", contract_id);
    claim = contract.next_renewal_date ? claim.eq("next_renewal_date", contract.next_renewal_date) : claim.is("next_renewal_date", null);
    const { data: claimed, error: claimErr } = await claim.select("id");
    if (claimErr) throw claimErr;
    if (!claimed?.length) return refuse("Esta renovação já foi confirmada. Atualize a página.");
    const release = () => db.from("renewal_contracts").update({ next_renewal_date: contract.next_renewal_date }).eq("id", contract_id);

    // Generate invoice number
    const now = new Date().toISOString();
    const issueDate = now.split("T")[0];
    const dueDate = new Date(`${issueDate}T00:00:00.000Z`);
    dueDate.setUTCDate(dueDate.getUTCDate() + Math.max(0, Number(contract.payment_terms_days || 0)));
    const { data: renNumber, error: renNumErr } = await db.rpc("generate_renewal_invoice_number", { p_workspace_id: workspace_id });
    if (renNumErr || !renNumber) {
      await release();
      throw renNumErr ?? new Error("invoice_number_failed");
    }
    const invoiceNumber = renNumber as string;

    // Get company/contact names
    let clientName = "—";
    let clientEmail = "";
    if (contract.company_id) {
      const { data: company } = await db.from("companies")
        .select("name").eq("id", contract.company_id).maybeSingle();
      if (company) clientName = company.name;
    }
    if (contract.contact_id) {
      const { data: contact } = await db.from("contacts")
        .select("email").eq("id", contract.contact_id).maybeSingle();
      if (contact) clientEmail = contact.email || "";
    }

    // Insert invoice
    const { data: newInvoice, error: invoiceErr } = await db.from("invoices").insert({
      workspace_id,
      invoice_number: invoiceNumber,
      document_type: "invoice",
      client_name: clientName,
      client_email: clientEmail || null,
      company_id: contract.company_id,
      contact_id: contract.contact_id,
      renewal_contract_id: contract_id,
      created_by: userId,
      status: "sent",
      sent_at: now,
      paid_at: null,
      issue_date: issueDate,
      due_date: dueDate.toISOString().split("T")[0],
      subtotal: itemsTotal,
      tax_rate: 23,
      tax_amount: 0,
      discount_amount: 0,
      total: itemsTotal,
      amount_paid: 0,
      currency: contract.currency || "EUR",
      notes: "Renovação confirmada manualmente por utilizador. A aguardar pagamento.",
    }).select("id").maybeSingle();

    if (invoiceErr || !newInvoice) {
      await release();
      console.error("[GENERATE-RENEWAL-INVOICE] Invoice insert failed:", JSON.stringify(invoiceErr));
      return new Response(JSON.stringify({ error: "Failed to create invoice", detail: invoiceErr?.message }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: linesErr } = await db.from("invoice_items").insert(items.map((item: any, idx: number) => ({
      invoice_id: newInvoice.id,
      description: item.name,
      quantity: Number(item.qty) || 1,
      unit_price: Number(item.unit_price) || 0,
      discount_percent: 0,
      tax_rate: 23,
      total: (Number(item.qty) || 1) * (Number(item.unit_price) || 0),
      product_id: item.product_id,
      position: idx + 1,
    })));
    if (linesErr) {
      // Uma fatura sem linhas não serve: desfaz-se a que acabou de ser criada
      await db.from("invoices").delete().eq("id", newInvoice.id);
      await release();
      throw linesErr;
    }

    // O total é recalculado com o IVA das linhas: ler o valor final para o mostrar e avisar
    const { data: finalInvoice } = await db.from("invoices").select("total").eq("id", newInvoice.id).maybeSingle();
    const invoiceTotal = Number(finalInvoice?.total ?? itemsTotal);

    for (const { item, next } of due) {
      const { error } = await db.from("renewal_items").update({ status: "active", next_renewal_date: next }).eq("id", item.id);
      if (error) console.error("[GENERATE-RENEWAL-INVOICE] item date", item.id, error.message);
    }

    // Create renewal event
    await db.from("renewal_events").insert({
      workspace_id,
      contract_id,
      event_type: "renewed",
      payload_json: { invoice_id: newInvoice.id, invoice_number: invoiceNumber, confirmed_by: userId },
    });

    // Create notification for owner
    const notifyUserId = contract.owner_user_id || userId;
    await db.from("notifications").insert({
      workspace_id,
      user_id: notifyUserId,
      type: "renewal",
      title: `Renovação confirmada: ${clientName}`,
      message: `Fatura ${invoiceNumber} criada — ${new Intl.NumberFormat("pt-PT", { style: "currency", currency: contract.currency || "EUR" }).format(invoiceTotal)}`,
      link: `/dashboard/invoices`,
    });

    // Emit kernel event
    try {
      await fetch(`${supabaseUrl}/functions/v1/kernel-ingest-event`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${supabaseServiceKey}`,
        },
        body: JSON.stringify({
          workspace_id,
          type: "B2B.RENEWAL_INVOICE_CREATED",
          entity_kind: "invoice",
          entity_id: newInvoice.id,
          actor_type: "user",
          actor_id: userId,
          source_module: "renewals",
          schema_version: 1,
          occurred_at: now,
          payload: {
            contract_id,
            invoice_number: invoiceNumber,
            total: invoiceTotal,
            currency: contract.currency || "EUR",
            client_name: clientName,
          },
        }),
      });
    } catch (kernelErr) {
      console.warn("[GENERATE-RENEWAL-INVOICE] Kernel event failed:", kernelErr);
    }

    console.log(`[GENERATE-RENEWAL-INVOICE] Invoice ${invoiceNumber} created for contract ${contract_id}`);

    return new Response(JSON.stringify({
      success: true,
      invoice_id: newInvoice.id,
      invoice_number: invoiceNumber,
      total: invoiceTotal,
      currency: contract.currency || "EUR",
      next_renewal_date: nextDate,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: any) {
    console.error("[GENERATE-RENEWAL-INVOICE] Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
