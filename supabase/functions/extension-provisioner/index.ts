import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-workspace-id",
};

interface ManifestObjectDef {
  type: string;
  label: string;
  icon: string;
  color: string;
  description: string;
}

interface ManifestFieldDef {
  object_type: string;
  key: string;
  type: string;
  label: string;
}

interface ManifestViewDef {
  object_type: string;
  name: string;
  filter: Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Service client for admin operations on core_object_types
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = user.id;

    const workspaceId = req.headers.get("X-Workspace-Id");
    if (!workspaceId) {
      return new Response(JSON.stringify({ error: "Missing X-Workspace-Id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify workspace membership (use serviceClient to bypass RLS).
    // NOTE: use limit(1) — duplicated member rows would make maybeSingle() error out
    // and be indistinguishable from "no membership".
    const { data: memberRows, error: memberError } = await serviceClient
      .from("workspace_members")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("user_id", userId)
      .limit(1);

    if (memberError) {
      console.error("[provisioner] membership lookup failed:", memberError);
    }
    const isMember = (memberRows?.length ?? 0) > 0;

    // Super admin: user_roles.user_id guarda o id do perfil (não o do login), por isso
    // usa-se a mesma função das políticas RLS em vez de ler a tabela diretamente.
    const { data: superAdminFlag } = await serviceClient.rpc("is_super_admin", { _user_id: userId });
    const isSuperAdmin = superAdminFlag === true;

    // Super admin bypass (app-level role + workspace owner fallback)
    let isElevated = false;
    if (!isMember) {
      isElevated = isSuperAdmin;

      if (!isElevated) {
        const { data: ownedRows } = await serviceClient
          .from("workspaces")
          .select("id")
          .eq("id", workspaceId)
          .eq("owner_id", userId)
          .limit(1);
        isElevated = (ownedRows?.length ?? 0) > 0;
      }
    }

    if (!isMember && !isElevated) {
      console.warn("[provisioner] access denied", { userId, workspaceId });
      return new Response(JSON.stringify({ error: "Not a workspace member" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Quem não é membro (super admin / dono) já foi autorizado acima; as políticas RLS
    // não o deixariam escrever com o cliente do utilizador.
    const writer = isMember ? supabase : serviceClient;

    const { action, module_slug: rawModuleSlug } = await req.json();
    const module_slug = typeof rawModuleSlug === "string" ? rawModuleSlug.trim().toLowerCase() : "";

    if (!action || !module_slug) {
      return new Response(JSON.stringify({ error: "Missing action or module_slug" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch module with manifest (service client avoids false negatives from RLS)
    const { data: module, error: moduleError } = await serviceClient
      .from("marketplace_modules")
      .select("id, slug, name, manifest_json")
      .eq("slug", module_slug)
      .in("status", ["active", "published"])
      .maybeSingle();

    if (moduleError) {
      console.error("[provisioner] marketplace_modules lookup failed:", moduleError);
      return new Response(JSON.stringify({ error: "Marketplace lookup failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!module) {
      return new Response(JSON.stringify({ error: "Module not found", code: "module_not_found", module_slug }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const manifest = (module.manifest_json as Record<string, unknown>) || {};
    const featureFlags = (manifest.feature_flags as string[]) || [];
    const manifestObjects = (manifest.objects as ManifestObjectDef[]) || [];
    const manifestFields = (manifest.fields as ManifestFieldDef[]) || [];
    const manifestViews = (manifest.views as ManifestViewDef[]) || [];

    if (action === "enable") {
      // --- Módulos pagos: 7 dias de teste, depois pagamento (super admins ativam diretamente) ---

      const { data: requiresPayment, error: payErr } = await serviceClient.rpc("module_requires_payment", {
        p_module: module.id,
        p_workspace: workspaceId,
      });
      if (payErr) {
        console.error("[provisioner] module_requires_payment failed:", payErr);
        return new Response(JSON.stringify({ error: "Não foi possível verificar o preço do módulo" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // --- Upsert workspace_modules ---
      const { data: existing } = await serviceClient
        .from("workspace_modules")
        .select("id, status, stripe_sub_id, pricing_model, trial_started_at, trial_ends_at")
        .eq("workspace_id", workspaceId)
        .eq("module_id", module.id)
        .maybeSingle();

      let trialEndsAt: string | null = null;

      if (requiresPayment === true && !isSuperAdmin) {
        const trialRunning = existing?.status === "trial"
          && !!existing.trial_ends_at
          && Date.parse(existing.trial_ends_at) > Date.now();
        if (existing?.status === "active" || trialRunning) {
          return new Response(
            JSON.stringify({ success: true, message: "Already enabled", manifest }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        if (existing?.trial_started_at) {
          return new Response(
            JSON.stringify({
              success: false,
              code: "payment_required",
              module_id: module.id,
              error: "O teste de 7 dias deste módulo já terminou. Conclua o pagamento para o continuar a usar.",
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const startedAt = new Date();
        trialEndsAt = new Date(startedAt.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
        const { error: trialErr } = await serviceClient.from("workspace_modules").upsert({
          workspace_id: workspaceId,
          module_id: module.id,
          status: "trial",
          subscribed_by: userId,
          trial_started_at: startedAt.toISOString(),
          trial_ends_at: trialEndsAt,
          trial_uses_consumed: 0,
          cancel_at_period_end: false,
          current_period_start: startedAt.toISOString(),
        }, { onConflict: "workspace_id,module_id" });
        if (trialErr) {
          console.error("[provisioner] trial start failed:", trialErr);
          return new Response(JSON.stringify({ error: "Não foi possível iniciar o teste do módulo" }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      } else if (existing) {
        if (existing.status === "active" || existing.status === "trial") {
          return new Response(
            JSON.stringify({ success: true, message: "Already enabled", manifest }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        await writer
          .from("workspace_modules")
          .update({
            status: "active",
            cancel_at_period_end: false,
            current_period_start: new Date().toISOString(),
          })
          .eq("id", existing.id);
      } else {
        await writer.from("workspace_modules").insert({
          workspace_id: workspaceId,
          module_id: module.id,
          status: "active",
          subscribed_by: userId,
          current_period_start: new Date().toISOString(),
        });
      }

      // --- Enable feature flags ---
      for (const flag of featureFlags) {
        const { data: existingFlag } = await writer
          .from("workspace_feature_flags")
          .select("id")
          .eq("workspace_id", workspaceId)
          .eq("flag_key", flag)
          .maybeSingle();

        if (existingFlag) {
          await writer
            .from("workspace_feature_flags")
            .update({ enabled: true })
            .eq("id", existingFlag.id);
        } else {
          await writer.from("workspace_feature_flags").insert({
            workspace_id: workspaceId,
            flag_key: flag,
            enabled: true,
          });
        }
      }

      // --- Provision manifest objects into core_object_types ---
      for (const obj of manifestObjects) {
        const { data: existingObj, error: objQueryErr } = await serviceClient
          .from("core_object_types")
          .select("id")
          .eq("workspace_id", workspaceId)
          .eq("slug", obj.type)
          .maybeSingle();

        if (objQueryErr) {
          console.error(`[provisioner] Error querying core_object_types for slug=${obj.type}:`, objQueryErr);
          continue;
        }

        if (existingObj) {
          const { error: objUpdateErr } = await serviceClient
            .from("core_object_types")
            .update({ is_active: true, source_module: module_slug })
            .eq("id", existingObj.id);
          if (objUpdateErr) console.error(`[provisioner] Error updating core_object_types id=${existingObj.id}:`, objUpdateErr);
        } else {
          const { error: objInsertErr } = await serviceClient.from("core_object_types").insert({
            workspace_id: workspaceId,
            slug: obj.type,
            name: obj.label,
            icon: obj.icon,
            color: obj.color,
            description: obj.description,
            source_module: module_slug,
            is_active: true,
          });
          if (objInsertErr) console.error(`[provisioner] Error inserting core_object_types slug=${obj.type}:`, objInsertErr);
        }
      }

      // --- Provision manifest fields into core_object_fields ---
      for (const field of manifestFields) {
        const { data: objType, error: objLookupErr } = await serviceClient
          .from("core_object_types")
          .select("id")
          .eq("workspace_id", workspaceId)
          .eq("slug", field.object_type)
          .maybeSingle();

        if (objLookupErr) {
          console.error(`[provisioner] Error looking up object type slug=${field.object_type}:`, objLookupErr);
          continue;
        }

        if (objType) {
          const { data: existingField, error: fieldQueryErr } = await serviceClient
            .from("core_object_fields")
            .select("id")
            .eq("object_id", objType.id)
            .eq("slug", field.key)
            .maybeSingle();

          if (fieldQueryErr) {
            console.error(`[provisioner] Error querying core_object_fields slug=${field.key}:`, fieldQueryErr);
            continue;
          }

          if (!existingField) {
            const { error: fieldInsertErr } = await serviceClient.from("core_object_fields").insert({
              object_id: objType.id,
              slug: field.key,
              field_type: field.type,
              name: field.label,
              workspace_id: workspaceId,
            });
            if (fieldInsertErr) console.error(`[provisioner] Error inserting core_object_fields slug=${field.key}:`, fieldInsertErr);
          }
        }
      }

      // --- Provision manifest views into core_object_views ---
      for (const view of manifestViews) {
        const { data: objType, error: objLookupErr } = await serviceClient
          .from("core_object_types")
          .select("id")
          .eq("workspace_id", workspaceId)
          .eq("slug", view.object_type)
          .maybeSingle();

        if (objLookupErr) {
          console.error(`[provisioner] Error looking up object type for view slug=${view.object_type}:`, objLookupErr);
          continue;
        }

        if (objType) {
          const { data: existingView, error: viewQueryErr } = await serviceClient
            .from("core_object_views")
            .select("id")
            .eq("object_id", objType.id)
            .eq("name", view.name)
            .maybeSingle();

          if (viewQueryErr) {
            console.error(`[provisioner] Error querying core_object_views name=${view.name}:`, viewQueryErr);
            continue;
          }

          if (!existingView) {
            const { error: viewInsertErr } = await serviceClient.from("core_object_views").insert({
              object_id: objType.id,
              name: view.name,
              filters: view.filter,
              workspace_id: workspaceId,
            });
            if (viewInsertErr) console.error(`[provisioner] Error inserting core_object_views name=${view.name}:`, viewInsertErr);
          }
        }
      }

      // --- Audit log ---
      await writer.from("extension_audit_logs").insert({
        workspace_id: workspaceId,
        extension_key: module_slug,
        action: "enable",
        user_id: userId,
        metadata: { module_id: module.id, module_name: module.name, ...(trialEndsAt ? { trial_ends_at: trialEndsAt } : {}) },
      });

      return new Response(
        JSON.stringify(trialEndsAt
          ? { success: true, action: "trial_started", trial_ends_at: trialEndsAt, trial_days: 7, manifest }
          : { success: true, action: "enabled", manifest }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } else if (action === "disable") {
      // --- Set workspace_modules to canceled ---
      await writer
        .from("workspace_modules")
        .update({ status: "canceled", cancel_at_period_end: true })
        .eq("workspace_id", workspaceId)
        .eq("module_id", module.id);

      // --- Disable feature flags ---
      for (const flag of featureFlags) {
        await writer
          .from("workspace_feature_flags")
          .update({ enabled: false })
          .eq("workspace_id", workspaceId)
          .eq("flag_key", flag);
      }

      // --- Soft-disable extension objects (preserve data) ---
      if (manifestObjects.length > 0) {
        const objectSlugs = manifestObjects.map((o) => o.type);
        const { error: disableErr } = await serviceClient
          .from("core_object_types")
          .update({ is_active: false })
          .eq("workspace_id", workspaceId)
          .eq("source_module", module_slug)
          .in("slug", objectSlugs);
        if (disableErr) console.error(`[provisioner] Error disabling objects:`, disableErr);
      }

      // --- Audit log ---
      await writer.from("extension_audit_logs").insert({
        workspace_id: workspaceId,
        extension_key: module_slug,
        action: "disable",
        user_id: userId,
        metadata: { module_id: module.id, module_name: module.name },
      });

      return new Response(
        JSON.stringify({ success: true, action: "disabled" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } else {
      return new Response(
        JSON.stringify({ error: "Invalid action. Must be 'enable' or 'disable'." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  } catch (err) {
    console.error("Extension provisioner error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
