import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { fetchGoogleBusy, overlapsBusy, type BusyInterval } from "../_shared/googleBusy.ts";
import { existingLeadIdFromPhoneConflict, findExistingLead } from "../_shared/leadLookup.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ── Video meeting helpers (reused from create-video-meeting) ──

async function refreshZoomToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string
): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
  const credentials = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch("https://zoom.us/oauth/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`,
  });
  if (!res.ok) throw new Error(`Zoom token refresh failed: ${await res.text()}`);
  return res.json();
}

async function refreshGoogleToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string
): Promise<{ access_token: string; expires_in: number }> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    }).toString(),
  });
  if (!res.ok) throw new Error(`Google token refresh failed: ${await res.text()}`);
  return res.json();
}

async function getValidZoomToken(config: any, adminClient: any): Promise<string> {
  const now = new Date();
  const expiresAt = config.zoom_token_expires_at ? new Date(config.zoom_token_expires_at) : null;
  if (config.zoom_access_token && expiresAt && expiresAt.getTime() - 300000 > now.getTime()) {
    return config.zoom_access_token;
  }
  if (!config.zoom_refresh_token) throw new Error("Zoom não está conectado.");
  const tokenData = await refreshZoomToken(config.zoom_refresh_token, config.zoom_client_id, config.zoom_client_secret_encrypted);
  const newExpiresAt = new Date(Date.now() + (tokenData.expires_in || 3600) * 1000).toISOString();
  await adminClient.from("workspace_video_config").update({
    zoom_access_token: tokenData.access_token,
    zoom_refresh_token: tokenData.refresh_token || config.zoom_refresh_token,
    zoom_token_expires_at: newExpiresAt,
    updated_at: new Date().toISOString(),
  }).eq("id", config.id);
  return tokenData.access_token;
}

async function getValidGoogleToken(config: any, adminClient: any): Promise<string> {
  const now = new Date();
  const expiresAt = config.google_token_expires_at ? new Date(config.google_token_expires_at) : null;
  if (config.google_access_token && expiresAt && expiresAt.getTime() - 300000 > now.getTime()) {
    return config.google_access_token;
  }
  if (!config.google_refresh_token) throw new Error("Google Meet não está conectado.");
  const platformClientId = Deno.env.get("GOOGLE_OAUTH_CLIENT_ID");
  const platformClientSecret = Deno.env.get("GOOGLE_OAUTH_CLIENT_SECRET");
  if (!platformClientId || !platformClientSecret) throw new Error("Credenciais OAuth do Google não configuradas");
  const tokenData = await refreshGoogleToken(config.google_refresh_token, platformClientId, platformClientSecret);
  const newExpiresAt = new Date(Date.now() + (tokenData.expires_in || 3600) * 1000).toISOString();
  await adminClient.from("workspace_video_config").update({
    google_access_token: tokenData.access_token,
    google_token_expires_at: newExpiresAt,
    updated_at: new Date().toISOString(),
  }).eq("id", config.id);
  return tokenData.access_token;
}

async function createZoomMeeting(accessToken: string, topic: string, startTime: string, duration: number) {
  const res = await fetch("https://api.zoom.us/v2/users/me/meetings", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      topic, type: 2, start_time: startTime, duration, timezone: "UTC",
      settings: { join_before_host: true, waiting_room: false, auto_recording: "none" },
    }),
  });
  if (!res.ok) throw new Error(`Zoom create meeting failed: ${await res.text()}`);
  return res.json();
}

async function createGoogleMeetEvent(accessToken: string, calendarEmail: string, summary: string, startTime: string, endTime: string) {
  const calendarId = calendarEmail || "primary";
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?conferenceDataVersion=1`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        summary,
        start: { dateTime: startTime, timeZone: "UTC" },
        end: { dateTime: endTime, timeZone: "UTC" },
        conferenceData: {
          createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } },
        },
      }),
    }
  );
  if (!res.ok) throw new Error(`Google Calendar create event failed: ${await res.text()}`);
  const event = await res.json();
  const meetLink = event.hangoutLink || event.conferenceData?.entryPoints?.find((e: any) => e.entryPointType === "video")?.uri;
  return { meetLink: meetLink || null, eventId: event.id };
}

async function autoCreateVideoMeeting(
  supabase: any,
  page: any,
  eventId: string,
  startTime: string,
  endTime: string,
  title: string
): Promise<string | null> {
  const provider = page.meeting_provider;
  if (!provider || provider === "none" || provider === "manual") return null;

  try {
    const { data: videoConfig } = await supabase
      .from("workspace_video_config")
      .select("*")
      .eq("workspace_id", page.workspace_id)
      .maybeSingle();

    if (!videoConfig) {
      console.log("[BOOKING] No video config found for workspace");
      return null;
    }

    let meetingUrl: string | null = null;

    if (provider === "zoom" && videoConfig.zoom_enabled) {
      const accessToken = await getValidZoomToken(videoConfig, supabase);
      const durationMin = Math.round((new Date(endTime).getTime() - new Date(startTime).getTime()) / 60000);
      const meeting = await createZoomMeeting(accessToken, title, startTime, durationMin);
      meetingUrl = meeting.join_url;
    } else if (provider === "google_meet" && videoConfig.google_meet_enabled) {
      const accessToken = await getValidGoogleToken(videoConfig, supabase);
      const result = await createGoogleMeetEvent(
        accessToken,
        videoConfig.google_calendar_email || "primary",
        title,
        startTime,
        endTime
      );
      meetingUrl = result.meetLink;
    }

    if (meetingUrl) {
      await supabase
        .from("calendar_events")
        .update({ meeting_url: meetingUrl })
        .eq("id", eventId);
      console.log(`[BOOKING] Video meeting created: ${provider} -> ${meetingUrl}`);
    }

    return meetingUrl;
  } catch (err) {
    console.error("[BOOKING] Video meeting creation failed (non-blocking):", err);
    return null;
  }
}

// ── Main handler ──

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { action } = body;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    if (action === "busy") {
      return await handleBusy(supabase, body, corsHeaders);
    } else if (action === "save_lead") {
      return await handleSaveLead(supabase, body, corsHeaders);
    } else if (action === "confirm_booking") {
      return await handleConfirmBooking(supabase, body, corsHeaders);
    } else {
      return await handleConfirmBooking(supabase, body, corsHeaders);
    }
  } catch (err) {
    console.error("Public booking error:", err);
    return new Response(JSON.stringify({ error: "Erro interno" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

/**
 * Períodos ocupados no Google Calendar do anfitrião, lidos em direto (sem depender de a
 * sincronização ter corrido). Calendários Google consultados: os ligados aos calendários da página
 * (`google_calendar_sync`); se nenhum estiver ligado, o calendário da conta Google do workspace
 * (a mesma onde as marcações com Google Meet são criadas). `checked: false` quando o workspace não
 * tem Google ligado ou o Google não respondeu: a página continua a funcionar com os eventos do FastCRM.
 */
async function googleBusyForPage(
  supabase: any,
  page: any,
  timeMinIso: string,
  timeMaxIso: string,
): Promise<{ busy: BusyInterval[]; checked: boolean }> {
  try {
    const { data: videoConfig } = await supabase
      .from("workspace_video_config")
      .select("*")
      .eq("workspace_id", page.workspace_id)
      .maybeSingle();
    if (!videoConfig?.google_refresh_token) return { busy: [], checked: false };

    const calendarIds: string[] = [page.calendar_id];
    const hostIds: string[] = Array.isArray(page.host_user_ids) ? page.host_user_ids : [];
    if (hostIds.length > 0) {
      const { data: hostCalendars } = await supabase
        .from("calendars")
        .select("id")
        .eq("workspace_id", page.workspace_id)
        .in("created_by", hostIds);
      for (const c of hostCalendars ?? []) if (!calendarIds.includes(c.id)) calendarIds.push(c.id);
    }

    const { data: links } = await supabase
      .from("google_calendar_sync")
      .select("google_calendar_id")
      .eq("workspace_id", page.workspace_id)
      .eq("is_active", true)
      .in("calendar_id", calendarIds);
    let googleIds: string[] = [...new Set<string>((links ?? []).map((l: any) => l.google_calendar_id as string).filter(Boolean))];
    if (googleIds.length === 0) googleIds = [videoConfig.google_calendar_email || "primary"];

    const accessToken = await getValidGoogleToken(videoConfig, supabase);
    const results = await Promise.all(
      googleIds.slice(0, 10).map((id) => fetchGoogleBusy(accessToken, id, timeMinIso, timeMaxIso)),
    );
    return { busy: results.flat(), checked: true };
  } catch (err) {
    console.error("[public-booking] google busy check failed:", err instanceof Error ? err.message : err);
    return { busy: [], checked: false };
  }
}

/** Períodos ocupados no Google para o dia pedido (com um dia de margem para qualquer fuso). Só horas, sem títulos. */
async function handleBusy(supabase: any, body: any, headers: Record<string, string>) {
  const { booking_page_id, date } = body;
  if (!booking_page_id || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return new Response(JSON.stringify({ error: "Campos obrigatórios em falta" }), {
      status: 400, headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  const { data: page } = await supabase
    .from("booking_pages")
    .select("id, workspace_id, calendar_id, host_user_ids")
    .eq("id", booking_page_id)
    .eq("is_active", true)
    .maybeSingle();
  if (!page) {
    return new Response(JSON.stringify({ error: "Link de agendamento inativo ou não encontrado" }), {
      status: 404, headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime())) {
    return new Response(JSON.stringify({ error: "Data inválida" }), {
      status: 400, headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  const timeMin = new Date(day.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const timeMax = new Date(day.getTime() + 48 * 60 * 60 * 1000).toISOString();
  const { busy, checked } = await googleBusyForPage(supabase, page, timeMin, timeMax);
  return new Response(JSON.stringify({ busy, google_checked: checked }), {
    status: 200, headers: { ...headers, "Content-Type": "application/json" },
  });
}

/** Fuso horário válido para formatar datas; Lisboa quando o da página falta ou não existe. */
function safeTimeZone(tz: unknown): string {
  if (typeof tz === "string" && tz) {
    try {
      new Intl.DateTimeFormat("pt-PT", { timeZone: tz });
      return tz;
    } catch (_e) {
      // fuso desconhecido
    }
  }
  return "Europe/Lisbon";
}

async function handleSaveLead(supabase: any, body: any, headers: Record<string, string>) {
  const { booking_page_id, guest_name, guest_email, guest_phone, guest_message, custom_field_values } = body;

  if (!booking_page_id || !guest_name || !guest_email) {
    return new Response(JSON.stringify({ error: "Nome e email são obrigatórios" }), {
      status: 400, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(guest_email)) {
    return new Response(JSON.stringify({ error: "Email inválido" }), {
      status: 400, headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  if (guest_name.length > 100 || guest_email.length > 255) {
    return new Response(JSON.stringify({ error: "Dados demasiado longos" }), {
      status: 400, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  const { data: page, error: pageErr } = await supabase
    .from("booking_pages")
    .select("id, workspace_id, is_active")
    .eq("id", booking_page_id)
    .eq("is_active", true)
    .single();

  if (pageErr || !page) {
    return new Response(JSON.stringify({ error: "Link de agendamento não encontrado" }), {
      status: 404, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  const { data: lead, error: leadErr } = await supabase
    .from("booking_leads")
    .insert({
      booking_page_id,
      workspace_id: page.workspace_id,
      guest_name: guest_name.trim().slice(0, 100),
      guest_email: guest_email.trim().slice(0, 255),
      guest_phone: guest_phone?.trim().slice(0, 30) || null,
      guest_message: guest_message?.trim().slice(0, 1000) || null,
      custom_field_values: custom_field_values || null,
      status: "partial",
    })
    .select("id")
    .single();

  if (leadErr) {
    console.error("Lead creation failed:", leadErr);
    return new Response(JSON.stringify({ error: "Erro ao guardar dados" }), {
      status: 500, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  const trimmedEmail = guest_email.trim().toLowerCase();
  let existingMatch: { type: string; name: string; id: string } | null = null;

  // Lead existente por email ou por telefone em qualquer formato (segue leads fundidas).
  const found = await findExistingLead(supabase, page.workspace_id, { email: trimmedEmail, phone: guest_phone });
  if (found.error) console.warn("[BOOKING] lead lookup failed:", found.error);
  let existingLead: { id: string; name: string } | null = found.lead;
  if (!existingLead) {
    const { data } = await supabase
      .from("leads")
      .select("id, name")
      .eq("workspace_id", page.workspace_id)
      .ilike("email", trimmedEmail)
      .limit(1)
      .maybeSingle();
    existingLead = data ?? null;
  }

  if (existingLead) {
    existingMatch = { type: "lead", name: existingLead.name, id: existingLead.id };
  } else {
    const { data: existingContact } = await supabase
      .from("contacts")
      .select("id, name")
      .eq("workspace_id", page.workspace_id)
      .is("deleted_at", null)
      .ilike("email", trimmedEmail)
      .limit(1)
      .maybeSingle();

    if (existingContact) {
      existingMatch = { type: "contact", name: existingContact.name, id: existingContact.id };
    }
  }

  if (!existingMatch) {
    const { data: member } = await supabase
      .from("workspace_members")
      .select("user_id")
      .eq("workspace_id", page.workspace_id)
      .limit(1)
      .single();

    const { data: newLead, error: newLeadErr } = await supabase
      .from("leads")
      .insert({
        workspace_id: page.workspace_id,
        name: guest_name.trim().slice(0, 100),
        email: trimmedEmail,
        phone: guest_phone?.trim().slice(0, 30) || null,
        source: "public_booking",
        status: "new",
        created_by: member?.user_id || null,
        notes: guest_message?.trim().slice(0, 1000) || null,
        tags: ["booking"],
      })
      .select("id, name")
      .single();

    if (newLeadErr) {
      if (newLeadErr.code === "23505" || newLeadErr.message?.includes("unique")) {
        // Telefone já pertence a uma lead ativa (regra da base de dados) ou email repetido.
        const phoneOwnerId = existingLeadIdFromPhoneConflict(newLeadErr);
        let dupLead: { id: string; name: string } | null = null;
        if (phoneOwnerId) {
          const { data } = await supabase.from("leads").select("id, name").eq("id", phoneOwnerId).maybeSingle();
          dupLead = data ?? null;
        }
        if (!dupLead) {
          const { data } = await supabase
            .from("leads")
            .select("id, name")
            .eq("workspace_id", page.workspace_id)
            .ilike("email", trimmedEmail)
            .limit(1)
            .maybeSingle();
          dupLead = data ?? null;
        }
        if (dupLead) {
          existingMatch = { type: "lead", name: dupLead.name, id: dupLead.id };
        }
      } else {
        console.error("CRM lead creation failed (non-blocking):", newLeadErr);
      }
    } else if (newLead) {
      existingMatch = { type: "lead", name: newLead.name, id: newLead.id };
      console.log(`[BOOKING] New CRM lead created: ${newLead.id}`);
    }
  }

  if (existingMatch) {
    await supabase
      .from("booking_leads")
      .update({
        metadata: {
          crm_record_type: existingMatch.type,
          crm_record_id: existingMatch.id,
          crm_record_name: existingMatch.name,
        },
      })
      .eq("id", lead.id);
  }

  return new Response(
    // A ligação à ficha CRM fica apenas no servidor; nunca revelar a identidade
    // de quem já tem este telefone/email a um visitante sem sessão.
    JSON.stringify({ success: true, lead_id: lead.id }),
    { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
  );
}

async function handleConfirmBooking(supabase: any, body: any, headers: Record<string, string>) {
  const { booking_page_id, lead_id, date, start_time, start_iso, guest_name, guest_email, guest_phone } = body;

  if (!booking_page_id || !date || !start_time || !guest_name || !guest_email) {
    return new Response(JSON.stringify({ error: "Campos obrigatórios em falta" }), {
      status: 400, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(guest_email)) {
    return new Response(JSON.stringify({ error: "Email inválido" }), {
      status: 400, headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  if (guest_name.length > 100 || guest_email.length > 255) {
    return new Response(JSON.stringify({ error: "Dados demasiado longos" }), {
      status: 400, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  const { data: page, error: pageErr } = await supabase
    .from("booking_pages")
    .select("*")
    .eq("id", booking_page_id)
    .eq("is_active", true)
    .single();

  if (pageErr || !page) {
    return new Response(JSON.stringify({ error: "Link de agendamento inativo ou não encontrado" }), {
      status: 404, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  // O instante exato escolhido no ecrã do cliente (`start_iso`) evita ler a hora como UTC, que
  // desviava a marcação uma hora no horário de verão. Clientes antigos em cache enviam só data e hora.
  const fallbackStart = new Date(`${date}T${start_time}:00`);
  const isoStart = typeof start_iso === "string" ? new Date(start_iso) : null;
  const isoUsable = !!isoStart && !Number.isNaN(isoStart.getTime()) &&
    Math.abs(isoStart.getTime() - fallbackStart.getTime()) <= 15 * 60 * 60 * 1000;
  const startDate = isoUsable ? isoStart! : fallbackStart;
  if (Number.isNaN(startDate.getTime())) {
    return new Response(JSON.stringify({ error: "Data ou hora inválida" }), {
      status: 400, headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  const endDate = new Date(startDate.getTime() + page.duration_minutes * 60 * 1000);

  const { data: conflicts } = await supabase
    .from("calendar_events")
    .select("id")
    .eq("calendar_id", page.calendar_id)
    .lt("start_time", endDate.toISOString())
    .gt("end_time", startDate.toISOString());

  if (conflicts && conflicts.length > 0) {
    return new Response(JSON.stringify({ error: "Este horário já não está disponível" }), {
      status: 409, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  // O Google Calendar do anfitrião também tem de estar livre (lido em direto).
  const googleBusy = await googleBusyForPage(supabase, page, startDate.toISOString(), endDate.toISOString());
  if (overlapsBusy(googleBusy.busy, startDate.toISOString(), endDate.toISOString())) {
    return new Response(JSON.stringify({ error: "Este horário já não está disponível" }), {
      status: 409, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  const { data: member } = await supabase
    .from("workspace_members")
    .select("user_id")
    .eq("workspace_id", page.workspace_id)
    .limit(1)
    .single();

  const eventTitle = `${page.title} — ${guest_name}`;

  // Resolve CRM lead/contact from booking_lead metadata or by email
  let crmLeadId: string | null = null;
  let crmContactId: string | null = null;

  if (lead_id) {
    const { data: bookingLead } = await supabase
      .from("booking_leads")
      .select("metadata")
      .eq("id", lead_id)
      .single();

    if (bookingLead?.metadata?.crm_record_type === "lead") {
      crmLeadId = bookingLead.metadata.crm_record_id || null;
    } else if (bookingLead?.metadata?.crm_record_type === "contact") {
      crmContactId = bookingLead.metadata.crm_record_id || null;
    }
  }

  // Fallback: search by email if not resolved from booking_lead
  if (!crmLeadId && !crmContactId && guest_email) {
    const trimmedEmail = guest_email.trim().toLowerCase();
    const found = await findExistingLead(supabase, page.workspace_id, { email: trimmedEmail, phone: guest_phone });
    let existingLead: { id: string } | null = found.lead;
    if (!existingLead) {
      const { data } = await supabase
        .from("leads")
        .select("id")
        .eq("workspace_id", page.workspace_id)
        .ilike("email", trimmedEmail)
        .limit(1)
        .maybeSingle();
      existingLead = data ?? null;
    }

    if (existingLead) {
      crmLeadId = existingLead.id;
    } else {
      const { data: existingContact } = await supabase
        .from("contacts")
        .select("id")
        .eq("workspace_id", page.workspace_id)
        .is("deleted_at", null)
        .ilike("email", trimmedEmail)
        .limit(1)
        .maybeSingle();

      if (existingContact) {
        crmContactId = existingContact.id;
      }
    }
  }

  const { data: event, error: eventErr } = await supabase
    .from("calendar_events")
    .insert({
      calendar_id: page.calendar_id,
      workspace_id: page.workspace_id,
      created_by: member?.user_id || "00000000-0000-0000-0000-000000000000",
      title: eventTitle,
      description: `Agendamento público\nNome: ${guest_name}\nEmail: ${guest_email}${guest_phone ? `\nTelefone: ${guest_phone}` : ""}`,
      start_time: startDate.toISOString(),
      end_time: endDate.toISOString(),
      status: "confirmed",
      lead_id: crmLeadId,
      contact_id: crmContactId,
      appointment_type: "online_meeting",
      duration_minutes: page.duration_minutes,
      timezone: page.timezone || "Europe/Lisbon",
      reminder_settings: {
        requested: ["reminder_24h", "reminder_2h", "reminder_15m"],
        send_confirmation: !!guest_phone,
      },
      source: "public_booking",
      metadata: {
        booking_page_id: page.id,
        guest_name,
        guest_email,
        guest_phone: guest_phone || null,
        source: "public_booking",
      },
    })
    .select()
    .single();

  if (eventErr) {
    console.error("Event creation failed:", eventErr);
    return new Response(JSON.stringify({ error: "Erro ao criar agendamento" }), {
      status: 500, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  // Auto-create video meeting if provider configured
  const meetingUrl = await autoCreateVideoMeeting(
    supabase,
    page,
    event.id,
    startDate.toISOString(),
    endDate.toISOString(),
    eventTitle
  );

  if (lead_id) {
    await supabase
      .from("booking_leads")
      .update({ status: "booked", event_id: event.id })
      .eq("id", lead_id);
  }

  // Resolve telefone para WhatsApp (guest_phone ou contacto associado)
  let toPhone: string | null = (guest_phone || "").toString().trim() || null;
  if (!toPhone && crmContactId) {
    const { data: c } = await supabase
      .from("contacts")
      .select("phone, mobile_phone")
      .eq("id", crmContactId)
      .maybeSingle();
    toPhone = (c?.phone as string) || (c?.mobile_phone as string) || null;
  }

  // Lembretes e confirmação WhatsApp: ficam em fila e saem pela sessão do anfitrião (dono do
  // calendário da página) quando tem o FastCRM aberto — `AppointmentReminderDispatcher`. Daqui não
  // se envia nada: `whatsapp-pro-send` exige a sessão de um membro e as guardas do envio manual.
  if (toPhone) {
    const { data: ownerCal } = await supabase
      .from("calendars")
      .select("created_by")
      .eq("id", page.calendar_id)
      .maybeSingle();
    const reminderOwner: string | null = (ownerCal?.created_by as string) || member?.user_id || null;
    const tz = safeTimeZone(page.timezone);

    const offsets: Array<{ type: string; min: number }> = [
      { type: "reminder_24h", min: 24 * 60 },
      { type: "reminder_2h", min: 2 * 60 },
      { type: "reminder_15m", min: 15 },
    ];
    const base = {
      workspace_id: page.workspace_id,
      appointment_id: event.id,
      contact_id: crmContactId,
      channel: "whatsapp",
      to_phone: toPhone,
      status: "scheduled",
      created_by: reminderOwner,
    };
    const reminders: Record<string, unknown>[] = [];
    if (startDate.getTime() > Date.now()) {
      const confirmText =
        `Olá ${guest_name}. O seu agendamento «${page.title}» está confirmado para ` +
        `${startDate.toLocaleDateString("pt-PT", { day: "2-digit", month: "long", year: "numeric", timeZone: tz })} às ` +
        `${startDate.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", timeZone: tz })}.` +
        (meetingUrl ? `\nLink da reunião: ${meetingUrl}` : "");
      reminders.push({
        ...base,
        reminder_type: "confirmation",
        message_content: confirmText,
        due_at: new Date().toISOString(),
      });
    }
    for (const o of offsets) {
      const due = new Date(startDate.getTime() - o.min * 60 * 1000);
      if (due.getTime() <= Date.now()) continue;
      reminders.push({
        ...base,
        reminder_type: o.type,
        message_content: buildBookingReminderMessage(o.type, eventTitle, startDate, meetingUrl, tz),
        due_at: due.toISOString(),
      });
    }
    if (reminders.length > 0) {
      const { error: remErr } = await supabase
        .from("whatsapp_scheduled_reminders")
        .insert(reminders);
      if (remErr) console.error("[public-booking] reminders insert failed", remErr);
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      event_id: event.id,
      date,
      start_time,
      duration_minutes: page.duration_minutes,
      meeting_url: meetingUrl || null,
      whatsapp_scheduled: !!toPhone,
    }),
    { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
  );
}

function buildBookingReminderMessage(
  type: string,
  title: string,
  start: Date,
  meetingUrl: string | null,
  timeZone: string,
) {
  // A hora é a da página de marcação (Lisboa por omissão), não a do servidor (UTC).
  const date = start.toLocaleDateString("pt-PT", { day: "2-digit", month: "long", timeZone });
  const time = start.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", timeZone });
  const link = meetingUrl ? `\nLink: ${meetingUrl}` : "";
  switch (type) {
    case "reminder_24h":
      return `Olá! Lembramos que tem o agendamento "${title}" amanhã, ${date} às ${time}.${link}\nSe precisar de reagendar, responda a esta mensagem.`;
    case "reminder_2h":
      return `Faltam cerca de 2 horas para "${title}" às ${time}.${link}`;
    case "reminder_15m":
      return `Em 15 minutos começamos "${title}".${link}`;
    default:
      return `Lembrete: ${title} — ${date} às ${time}.${link}`;
  }
}
