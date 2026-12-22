// Reconciliação on-demand: lê o estado real das subscrições no Stripe e atualiza os contratos de renovação.
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { z } from "npm:zod@3.23.8";
import { resolveStripeCustomer } from "../_shared/stripeCustomerResolver.ts";
import { resolveStripeKey, syncStripeContract } from "../_shared/stripeRenewalSync.ts";
import { buildContractFromSubscription, IMPORTABLE_SUBSCRIPTION_STATUSES } from "../_shared/stripeSubscriptionImport.ts";

// Limites por execução, para a função não exceder o tempo disponível; o resto fica para a sincronização seguinte.
const IMPORT_LIMIT = 40;
const IMPORT_SCAN_LIMIT = 2000;
const TIME_BUDGET_MS = 90_000;
const PARALLEL = 4;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const Body = z.object({
  workspace_id: z.string().uuid(),
  contract_id: z.string().uuid().optional(),
  contract_ids: z.array(z.string().uuid()).max(500).optional(),
  stripe_subscription_id: z.string().regex(/^sub_[A-Za-z0-9]+$/).max(100).optional(),
});

Deno.serve(async (req) => {
  const deadline = Date.now() + TIME_BUDGET_MS;
  const timeLeft = () => Date.now() < deadline;
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const db = createClient(url, serviceKey, { auth: { persistSession: false } });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Não autorizado" }, 401);
    const token = authHeader.slice(7);
    const isService = token === serviceKey;
    let actorId: string | null = null;
    let superAdmin = false;

    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const { workspace_id, contract_id, contract_ids, stripe_subscription_id } = parsed.data;

    if (!isService) {
      const { data: u, error } = await db.auth.getUser(token);
      if (error || !u?.user) return json({ error: "Não autorizado" }, 401);
      actorId = u.user.id;
      const { data: m } = await db.from("workspace_members").select("id")
        .eq("workspace_id", workspace_id).eq("user_id", u.user.id).maybeSingle();
      const { data: sa } = await db.rpc("is_super_admin", { _user_id: u.user.id });
      superAdmin = !!sa;
      if (!m && !sa) return json({ error: "Sem acesso a este workspace" }, 403);
    }

    const { key: stripeKey, own: ownKey } = await resolveStripeKey(db, workspace_id, Deno.env.get("STRIPE_SECRET_KEY"));
    if (!stripeKey) return json({ success: false, error: "Stripe não configurado neste workspace" });
    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });

    // Ligação manual de uma subscrição existente
    if (contract_id && stripe_subscription_id) {
      const sub = await stripe.subscriptions.retrieve(stripe_subscription_id).catch(() => null);
      if (!sub) return json({ success: false, error: "Subscrição não encontrada no Stripe" });
      const { error } = await db.from("renewal_contracts")
        .update({ stripe_subscription_id, stripe_customer_id: String(sub.customer), billing_type: "stripe" })
        .eq("id", contract_id).eq("workspace_id", workspace_id);
      if (error) {
        return json({ success: false, error: error.code === "23505" ? "Esta subscrição já está ligada a outro contrato" : error.message });
      }
    }

    // 1.º os contratos já ligados, começando pelos que estão há mais tempo por sincronizar. Assim, se o tempo
    // acabar, a sincronização seguinte continua onde esta ficou.
    const results: any[] = [];
    const pending: string[] = [];
    const syncMany = async (ids: string[]) => {
      const queue = [...ids];
      await Promise.all(Array.from({ length: PARALLEL }, async () => {
        for (let id = queue.shift(); id; id = queue.shift()) {
          if (!timeLeft()) { pending.push(id); continue; }
          try {
            results.push(await syncStripeContract({ db, stripe, workspaceId: workspace_id, contractId: id, actorId }));
          } catch (e: any) {
            console.error("[SYNC-STRIPE-RENEWALS]", id, e?.message);
            const missing = e?.code === "resource_missing";
            results.push({ contract_id: id, ok: false, error: missing ? "Subscrição não encontrada na conta Stripe deste workspace" : e?.message || "Erro" });
          }
        }
      }));
    };
    {
      let q = db.from("renewal_contracts").select("id, stripe_state")
        .eq("workspace_id", workspace_id).not("stripe_subscription_id", "is", null);
      if (contract_id) q = q.eq("id", contract_id);
      else if (contract_ids?.length) q = q.in("id", contract_ids);
      const { data: contracts, error: cErr } = await q;
      if (cErr) return json({ success: false, error: cErr.message });
      const last = (c: any) => c.stripe_state?.last_sync_at ?? "";
      await syncMany((contracts || []).sort((a: any, b: any) => last(a).localeCompare(last(b))).map((c: any) => c.id));
    }

    // Auto-descoberta: contratos sem subscrição → procurar no Stripe por email dos contactos / nome
    const linked: string[] = [];
    const notLinked: { contract_id: string; reason: string }[] = [];
    const usedSubs = new Set<string>();
    // Procurar clientes por email só na conta Stripe do próprio workspace. Com a chave da plataforma, um
    // contrato podia ficar ligado à subscrição de um cliente de outra conta.
    const canSearch = ownKey || superAdmin;
    {
      let uq = db.from("renewal_contracts")
        .select("id, company_id, contact_id, company:companies(name)")
        .eq("workspace_id", workspace_id).is("stripe_subscription_id", null);
      if (contract_id) uq = uq.eq("id", contract_id);
      else if (contract_ids?.length) uq = uq.in("id", contract_ids);
      const { data: unlinked } = await uq.limit(200);
      const { data: used } = await db.from("renewal_contracts").select("stripe_subscription_id")
        .eq("workspace_id", workspace_id).not("stripe_subscription_id", "is", null);
      (used || []).forEach((r: any) => usedSubs.add(r.stripe_subscription_id));
      for (const c of (unlinked || []) as any[]) {
        if (!canSearch) { notLinked.push({ contract_id: c.id, reason: "sem_chave_propria" }); continue; }
        if (!timeLeft()) { notLinked.push({ contract_id: c.id, reason: "sem_tempo" }); continue; }
        try {
          const emails = new Set<string>();
          const ids = [c.contact_id].filter(Boolean);
          if (ids.length) {
            const { data } = await db.from("contacts").select("email").in("id", ids);
            (data || []).forEach((r: any) => r.email && emails.add(r.email.trim().toLowerCase()));
          }
          if (c.company_id) {
            const { data } = await db.from("contacts").select("email")
              .eq("workspace_id", workspace_id).eq("company_id", c.company_id).is("deleted_at", null).limit(10);
            (data || []).forEach((r: any) => r.email && emails.add(r.email.trim().toLowerCase()));
          }
          const candidates: any[] = [];
          for (const e of emails) {
            const cs = await stripe.customers.list({ email: e, limit: 5 });
            candidates.push(...cs.data);
          }
          const name = c.company?.name?.trim();
          if (!candidates.length && name && name.length >= 5) {
            const cs = await stripe.customers.search({ query: `name:'${name.replace(/'/g, "")}'`, limit: 5 });
            const exact = cs.data.filter((x) => (x.name || "").trim().toLowerCase() === name.toLowerCase());
            candidates.push(...exact);
          }
          const subs: any[] = [];
          for (const cu of candidates) {
            const s = await stripe.subscriptions.list({ customer: cu.id, status: "all", limit: 10 });
            subs.push(...s.data.filter((x) => ["active", "trialing", "past_due", "paused"].includes(x.status) && !usedSubs.has(x.id)));
          }
          // Só liga quando há correspondência inequívoca
          if (subs.length === 1) {
            const s = subs[0];
            const { error } = await db.from("renewal_contracts")
              .update({ stripe_subscription_id: s.id, stripe_customer_id: String(s.customer), billing_type: "stripe" })
              .eq("id", c.id).eq("workspace_id", workspace_id);
            if (error) throw new Error(error.message);
            usedSubs.add(s.id);
            linked.push(c.id);
          } else {
            notLinked.push({ contract_id: c.id, reason: !emails.size && !candidates.length ? "sem_email" : !candidates.length ? "sem_cliente_stripe" : subs.length ? "varias_subscricoes" : "sem_subscricao_ativa" });
          }
        } catch (e: any) {
          console.error("[SYNC-STRIPE-RENEWALS] auto-link", c.id, e?.message);
          notLinked.push({ contract_id: c.id, reason: "erro" });
        }
      }
    }

    // Novos subscritores: subscrições que existem no Stripe e ainda não têm contrato no FastCRM.
    // Só na sincronização geral (sem contratos selecionados), só com utilizador autenticado (autor das fichas)
    // e só quando o workspace tem a sua própria chave Stripe — nunca com a chave da plataforma.
    const imported: string[] = [];
    const importSkipped: { stripe_subscription_id: string; reason: string }[] = [];
    let importPending = 0;
    let contactsCreated = 0;
    let companiesCreated = 0;
    let importState: "done" | "sem_chave_propria" | "sem_utilizador" | "nao_aplicavel" | "erro" = "nao_aplicavel";
    if (!contract_id && !contract_ids?.length) {
      if (!ownKey) importState = "sem_chave_propria";
      else if (!actorId) importState = "sem_utilizador";
      else {
        importState = "done";
        try {
          const productNames: Record<string, string> = {};
          let scanned = 0;
          for await (const sub of stripe.subscriptions.list({ status: "all", limit: 100, expand: ["data.customer", "data.customer.tax_ids"] }) as any) {
            if (++scanned > IMPORT_SCAN_LIMIT) break;
            if (!IMPORTABLE_SUBSCRIPTION_STATUSES.includes(sub.status) || usedSubs.has(sub.id)) continue;
            if (imported.length >= IMPORT_LIMIT || !timeLeft()) { importPending++; continue; }
            try {
              const cu: any = typeof sub.customer === "string" ? await stripe.customers.retrieve(sub.customer, { expand: ["tax_ids"] }) : sub.customer;
              if (!cu || cu.deleted) { importSkipped.push({ stripe_subscription_id: sub.id, reason: "cliente_removido" }); continue; }

              // Proteção contra execuções em simultâneo: confirmar que continua sem contrato
              const { data: already } = await db.from("renewal_contracts").select("id")
                .eq("workspace_id", workspace_id).eq("stripe_subscription_id", sub.id).limit(1);
              if (already?.length) { usedSubs.add(sub.id); continue; }

              // Procura a pessoa/empresa no CRM (email → telefone → NIF) e só cria o que não existir
              const party = await resolveStripeCustomer(db, {
                workspaceId: workspace_id,
                createdBy: actorId,
                newSubscriber: true,
                customer: { name: cu.name, email: cu.email, phone: cu.phone, tax_id: cu.tax_ids?.data?.[0]?.value },
              });
              if (!party.contactId && !party.companyId) {
                importSkipped.push({ stripe_subscription_id: sub.id, reason: "sem_email" });
                continue;
              }
              if (party.created) contactsCreated++;
              if (party.companyCreated) companiesCreated++;

              // Se a ficha já tem um contrato por ligar ao Stripe, não cria outro: fica para ligação manual
              const ors = [party.contactId && `contact_id.eq.${party.contactId}`, party.companyId && `company_id.eq.${party.companyId}`].filter(Boolean).join(",");
              const { data: pendingContracts } = await db.from("renewal_contracts").select("id")
                .eq("workspace_id", workspace_id).is("stripe_subscription_id", null).neq("status", "cancelled").or(ors).limit(1);
              if (pendingContracts?.length) {
                importSkipped.push({ stripe_subscription_id: sub.id, reason: "contrato_por_ligar" });
                continue;
              }

              for (const line of sub.items?.data ?? []) {
                const pid = typeof line.price?.product === "string" ? line.price.product : null;
                if (pid && !(pid in productNames)) {
                  const p: any = await stripe.products.retrieve(pid).catch(() => null);
                  productNames[pid] = p?.name || "";
                }
              }
              const built = buildContractFromSubscription(sub, productNames);
              const { data: newContract, error: insErr } = await db.from("renewal_contracts").insert({
                ...built.contract,
                workspace_id,
                contact_id: party.contactId,
                company_id: party.companyId,
                owner_user_id: actorId,
              }).select("id").maybeSingle();
              if (insErr || !newContract) throw new Error(insErr?.message || "contrato não criado");
              usedSubs.add(sub.id);
              if (built.items.length) {
                const { error: itErr } = await db.from("renewal_items")
                  .insert(built.items.map((it) => ({ ...it, contract_id: newContract.id, workspace_id })));
                if (itErr) console.error("[SYNC-STRIPE-RENEWALS] import items", sub.id, itErr.message);
              }
              await db.from("renewal_events").insert({
                contract_id: newContract.id, workspace_id, event_type: "created",
                payload_json: { source: "stripe_import", stripe_subscription_id: sub.id, stripe_customer_id: cu.id },
              });
              imported.push(newContract.id);
            } catch (e: any) {
              console.error("[SYNC-STRIPE-RENEWALS] import", sub.id, e?.message);
              importSkipped.push({ stripe_subscription_id: sub.id, reason: "erro" });
            }
          }
        } catch (e: any) {
          console.error("[SYNC-STRIPE-RENEWALS] import list", e?.message);
          importState = "erro";
        }
      }
    }

    // Os que acabaram de ser ligados ou importados
    await syncMany([...linked, ...imported]);

    for (const r of results) r.auto_linked = linked.includes(r.contract_id);
    for (const r of results) r.imported = imported.includes(r.contract_id);
    return json({
      success: true, synced: results.filter(r => r.ok).length, failed: results.filter(r => !r.ok).length,
      incomplete: results.filter(r => r.ok && r.warnings.length).length, partial: pending.length > 0, pending: pending.length,
      auto_linked: linked.length, not_linked: notLinked,
      imported: imported.length, import_skipped: importSkipped, import_pending: importPending, import_state: importState,
      contacts_created: contactsCreated, companies_created: companiesCreated,
      results,
    });
  } catch (e: any) {
    console.error("[SYNC-STRIPE-RENEWALS] fatal", e?.message);
    return json({ success: false, error: "internal_error" });
  }
});
