// whatsapp-zapi-webhook
// Receives all events from Z-API instance (messages, status changes, etc.)
// Public endpoint (no JWT) — secured via workspace_id query param + instance_id match.

import { createClient } from '@supabase/supabase-js';
import { communityGroupKey, syncConnectionCommunities } from '../_shared/zapiCommunities.ts';
import { corsHeaders } from '../_shared/cors.ts';
import { validateWebhook, logSecurityEvent, getRemoteIp } from '../_shared/hmac.ts';
import { extractGroupIdFromPayload, normalizeParticipantId } from '../_shared/whatsappGroups.ts';
import { phoneOptOutVariants } from '../_shared/phoneVariants.ts';
import { resolveZapiTargetWorkspace } from '../_shared/zapiSharedInstanceRouting.ts';
import { parseZapiChatIdentity, zapiContactName } from '../_shared/zapiChatIdentity.ts';
import { resolveZapiInstancePhone } from '../_shared/zapiInstancePhone.ts';
import { extractZapiContent, zapiContentPayload, zapiDatabaseType, ZAPI_CONTENT_VERSION } from '../_shared/zapiMessageContent.ts';
import { existingLeadIdFromPhoneConflict, findExistingContact, findExistingLead, resolveInboundWhatsAppParty, whatsappDigitsToPhone } from '../_shared/leadLookup.ts';


function jsonRes(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function normalizePhone(raw: string): string {
  return (raw || '').replace(/\D/g, '');
}

/** Devolve a string apenas quando o campo é uma string não vazia. */
function str(v: unknown): string {
  return typeof v === 'string' && v.length > 0 ? v : '';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const t0 = Date.now();
  try {
    const url = new URL(req.url);
    const workspaceId = url.searchParams.get('ws');

    if (!workspaceId) return jsonRes({ ok: true, ignored: 'no_ws' });

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    // Read raw body once for HMAC validation + JSON parsing
    const rawBody = await req.text();
    const payload = (() => { try { return JSON.parse(rawBody); } catch { return {}; } })() as Record<string, unknown>;
    const eventType: string = (payload?.type ?? payload?.event ?? '').toString();
    console.log(`[zapi-webhook] ws=${workspaceId} type=${eventType}`);

    const { data: conn } = await admin
      .from('whatsapp_zapi_connections')
      .select('id, instance_id, status, webhook_secret, phone_number')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (!conn) {
      console.warn(`[zapi-webhook] No Z-API connection for workspace ${workspaceId}`);
      await logSecurityEvent(admin, {
        workspace_id: workspaceId, provider: 'zapi', function_name: 'whatsapp-zapi-webhook',
        validation_mode: 'shared_secret', outcome: 'skipped', reason: 'no_connection',
        remote_ip: getRemoteIp(req), duration_ms: Date.now() - t0, payload_size: rawBody.length,
      });
      return jsonRes({ ok: true, ignored: true });
    }

    // Centralized secret validation (fail-closed if secret configured)
    const incomingSecret = url.searchParams.get('secret') || req.headers.get('x-webhook-secret');
    const v = await validateWebhook({
      mode: 'shared_secret', rawBody, secret: conn.webhook_secret,
      signatureHeader: incomingSecret, provider: 'zapi',
      functionName: 'whatsapp-zapi-webhook', workspaceId, instanceId: conn.id,
      remoteIp: getRemoteIp(req), optional: true, // se webhook_secret null → skipped
    });
    await logSecurityEvent(admin, {
      workspace_id: workspaceId, provider: 'zapi', instance_id: conn.id,
      function_name: 'whatsapp-zapi-webhook', validation_mode: 'shared_secret',
      outcome: v.outcome, reason: v.reason, remote_ip: getRemoteIp(req),
      signature_header: incomingSecret, duration_ms: Date.now() - t0, payload_size: rawBody.length,
    });
    if (!v.ok) {
      console.warn(`[zapi-webhook] secret_check_failed ws=${workspaceId} reason=${v.reason}`);
      return jsonRes({ ok: true, ignored: 'invalid_secret' });
    }

    const now = new Date().toISOString();
    const updates: Record<string, unknown> = { last_seen_at: now };

    // ---- Connection lifecycle ----
    if (eventType === 'ConnectedCallback' || payload?.connected === true) {
      updates.status = 'connected';
      updates.connected_at = now;
      updates.qr_code = null;
      updates.phone_number = resolveZapiInstancePhone(
        { phone: payload?.phone, id: payload?.connectedPhone }, conn.phone_number, conn.instance_id,
      );
      await admin.from('whatsapp_zapi_connections').update(updates).eq('workspace_id', workspaceId);
      return jsonRes({ ok: true, processed: 'connected' });
    }

    if (eventType === 'DisconnectedCallback') {
      updates.status = 'disconnected';
      updates.disconnected_at = now;
      await admin.from('whatsapp_zapi_connections').update(updates).eq('workspace_id', workspaceId);
      return jsonRes({ ok: true, processed: 'disconnected' });
    }

    if (eventType === 'MessageStatusCallback' || eventType === 'MessageStatus') {
      // Z-API status: SENT | RECEIVED | READ | PLAYED | DELIVERED
      const rawStatus = String(payload?.status ?? '').toUpperCase();
      const ids: string[] = Array.isArray(payload?.ids)
        ? payload.ids.map((x: unknown) => String(x))
        : payload?.id || payload?.messageId
          ? [String(payload.id ?? payload.messageId)]
          : [];

      console.log(`[zapi-webhook] status=${rawStatus} ids=${ids.join(',')}`);

      if (ids.length > 0) {
        const msgUpdate: Record<string, unknown> = {};
        if (rawStatus === 'DELIVERED' || rawStatus === 'RECEIVED') {
          msgUpdate.delivered_at = now;
        } else if (rawStatus === 'READ' || rawStatus === 'PLAYED') {
          msgUpdate.read_at = now;
          msgUpdate.delivered_at = now; // read implies delivered
        }
        if (Object.keys(msgUpdate).length > 0) {
          // Instância Z-API partilhada: a mensagem pode ter sido enviada de outro workspace
          // com a mesma instância, por isso o estado aplica-se a todos os que a partilham.
          let statusWorkspaceIds: string[] = [workspaceId];
          if (conn.instance_id) {
            const { data: sharing } = await admin
              .from('whatsapp_zapi_connections')
              .select('workspace_id')
              .eq('instance_id', conn.instance_id);
            const ids2 = (sharing ?? []).map((r: { workspace_id: string }) => r.workspace_id).filter(Boolean);
            if (ids2.length > 0) statusWorkspaceIds = Array.from(new Set([workspaceId, ...ids2]));
          }
          const { error: upErr } = await admin
            .from('messages')
            .update(msgUpdate)
            .in('workspace_id', statusWorkspaceIds)
            .in('external_message_id', ids);
          if (upErr) {
            console.warn(`[zapi-webhook] status update failed: ${upErr.message}`);
          }
        }
      }

      await admin.from('whatsapp_zapi_connections').update(updates).eq('workspace_id', workspaceId);
      return jsonRes({ ok: true, processed: 'status', applied: ids.length });
    }

    // ---- Inbound / outbound messages ----
    const isMessage = eventType === 'ReceivedCallback' || payload?.messageId || payload?.text || payload?.image || payload?.audio || payload?.video || payload?.document;

    if (!isMessage) {
      await admin.from('whatsapp_zapi_connections').update(updates).eq('workspace_id', workspaceId);
      return jsonRes({ ok: true, ignored: 'unhandled_event', type: eventType });
    }

    const fromMe = payload?.fromMe === true;
    const direction: 'inbound' | 'outbound' = fromMe ? 'outbound' : 'inbound';
    let externalMessageId: string | null =
      typeof payload?.messageId === 'string' && payload.messageId
        ? payload.messageId
        : typeof payload?.id === 'string' && payload.id
        ? payload.id
        : null;

    // Reactions/votes can reuse the referenced ID; keep each event, dedupe retries.
    if (externalMessageId && (payload.reaction || payload.pollVote)) {
      const eventKind = payload.reaction ? 'reaction' : 'pollVote';
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(zapiContentPayload(payload))));
      const hash = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
      externalMessageId = `${externalMessageId}:${eventKind}:${hash}`;
    }

    // Identificação canónica: só é grupo quando há um JID de grupo (`@g.us`
    // ou `<criador>-<timestamp>`). Nunca inferir grupo a partir de um telefone.
    const groupId: string | null = extractGroupIdFromPayload(payload);
    const isGroup: boolean = !!groupId;
    const participantIdent = isGroup
      ? normalizeParticipantId(
          payload?.participantPhone || payload?.participantLid || payload?.senderPhone || payload?.participant || '',
        )
      : null;
    // 1:1: o contacto pode vir pelo número real ou só pelo LID (`...@lid`),
    // por exemplo numa resposta enviada a partir do telemóvel. Um LID nunca é
    // usado como número de telefone.
    const chatIdent = isGroup ? null : parseZapiChatIdentity(payload);
    const senderPhoneRaw: string = isGroup ? (participantIdent?.normalizedPhone ?? '') : (chatIdent?.phone ?? '');
    const senderPhone = normalizePhone(senderPhoneRaw.replace('@c.us', ''));
    const chatLid: string | null = chatIdent?.lid ?? null;

    const channelKey = isGroup ? (groupId ?? '') : (senderPhone || chatLid || '');
    if (!channelKey) {
      console.warn(`[zapi-webhook] no channelKey ws=${workspaceId} missing_chat_identity=true`);
      return jsonRes({ ok: true, ignored: 'no_channel_key' });
    }

    // Instância partilhada por vários workspaces: conversas 1:1 vão para o
    // workspace que escreveu (outbound) por último a este número. Grupos com
    // regra explícita vão para o workspace escolhido; sem regra, ficam no URL.
    const routing = await resolveZapiTargetWorkspace(admin, {
      defaultConnection: { id: conn.id, workspace_id: workspaceId, instance_id: conn.instance_id ?? null },
      isGroup,
      groupId: isGroup ? groupId : null,
      phoneDigits: isGroup ? '' : senderPhone,
      chatLid: isGroup ? null : chatLid,
    });
    const targetWorkspaceId = routing.workspaceId;
    const targetConn = routing.connection;
    if (routing.rerouted) {
      console.log(`[zapi-webhook] ROUTED shared_instance url_ws=${workspaceId} target_ws=${targetWorkspaceId}`);
    }

    // Idempotency (em todos os workspaces que partilham a instância, para que
    // o eco fromMe de uma mensagem enviada pelo CRM noutro workspace não duplique)
    if (externalMessageId) {
      const { data: existingRows } = await admin
        .from('messages')
        .select('id, conversation_id, workspace_id, content, metadata, attachments, message_type, media_url, media_mime_type')
        .in('workspace_id', routing.sharingWorkspaceIds)
        .eq('external_message_id', externalMessageId)
        .limit(1);
      const existing = Array.isArray(existingRows) ? existingRows[0] : null;
      if (existing && (payload.isEdit === true || payload.notification === 'REVOKE')) {
        const { data: owner } = await admin.from('conversations').select('external_thread_id').eq('id', existing.conversation_id).eq('workspace_id', existing.workspace_id).limit(1);
        if (owner?.[0]?.external_thread_id !== channelKey) return jsonRes({ ok: true, ignored: 'event_chat_mismatch' });
        const decoded = extractZapiContent(payload);
        const next = {
          content: decoded.content, attachments: decoded.attachments, message_type: zapiDatabaseType(decoded.messageType),
          media_url: decoded.mediaUrl, media_mime_type: decoded.mimeType,
          metadata: { ...(existing.metadata ?? {}), zapi_content_payload: zapiContentPayload(payload), zapi_content_type: decoded.messageType,
            zapi_content_version: ZAPI_CONTENT_VERSION, zapi_details: decoded.details, zapi_previous_content: existing.content },
        };
        if (existing.content === next.content && JSON.stringify(existing.metadata?.zapi_content_payload) === JSON.stringify(next.metadata.zapi_content_payload)) return jsonRes({ok:true, duplicate:true});
        const { error } = await admin.from('messages').update(next).eq('id', existing.id).eq('workspace_id', existing.workspace_id);
        if (error) return jsonRes({ok:false, internal_error:'message_event_update_failed'});
        const { error: auditError } = await admin.from('activity_logs').insert({workspace_id:existing.workspace_id, table_name:'messages',record_id:existing.id,action:'UPDATE',old_data:existing,new_data:{...next,event:payload.isEdit ? 'edit' : 'revoke'},changed_fields:['content','metadata','attachments'],module:'whatsapp'});
        if (auditError) return jsonRes({ok:false, internal_error:'message_event_audit_failed'});
        return jsonRes({ok:true, processed:payload.isEdit ? 'edit' : 'revoke'});
      }
      if (existing) {
        console.log(`[zapi-webhook] DUPLICATE message=${externalMessageId}`);
        return jsonRes({ ok: true, duplicate: true });
      }
    }

    let extracted = extractZapiContent(payload);
    const referenceId = extracted.details.reference_message_id;
    let referenceText: string | null = null;
    if (typeof referenceId === 'string' && referenceId) {
      const { data: references } = await admin.from('messages').select('content, conversation:conversations(external_thread_id)')
        .eq('workspace_id', targetWorkspaceId).eq('external_message_id', referenceId).limit(1);
      const reference = references?.[0];
      if (reference && (reference.conversation as unknown as { external_thread_id?: string })?.external_thread_id === channelKey) {
        referenceText = reference.content;
        extracted = extractZapiContent(payload, referenceText ?? undefined);
      }
    }
    const senderName: string = isGroup
      ? (str(payload?.senderName) || str(payload?.notifyName) || senderPhone || channelKey)
      : (zapiContactName(payload, fromMe) || senderPhone || channelKey);
    const messageTimestamp = payload?.momment
      ? new Date(Number(payload.momment)).toISOString()
      : payload?.messageTimestamp
      ? new Date(Number(payload.messageTimestamp) * 1000).toISOString()
      : now;

    // Find or create lead (only for DMs from unknown numbers, never for groups)
    let leadId: string | null = null;
    let contactId: string | null = null;
    if (!isGroup && direction === 'inbound' && senderPhone) {
      // Contacto com este telefone (em qualquer formato): a conversa liga-se ao
      // contacto e não se cria lead; se também existir lead, fica ligada na mesma.
      const foundContact = await findExistingContact(admin, targetWorkspaceId, whatsappDigitsToPhone(senderPhone));
      if (foundContact.error) console.warn(`[zapi-webhook] contact lookup failed: ${foundContact.error}`);
      // Telefone normalizado: encontra a lead mesmo que o número esteja gravado
      // com espaços, sem indicativo ou com 00 (e segue leads fundidas até à principal).
      const found = await findExistingLead(admin, targetWorkspaceId, { phone: whatsappDigitsToPhone(senderPhone) });
      if (found.error) console.warn(`[zapi-webhook] lead lookup failed: ${found.error}`);
      let existingLead: { id: string } | null = found.lead;
      if (!existingLead) {
        const { data } = await admin
          .from('leads')
          .select('id')
          .eq('workspace_id', targetWorkspaceId)
          .or(`phone.eq.${senderPhone},phone.eq.+${senderPhone}`)
          .limit(1)
          .maybeSingle();
        existingLead = data ?? null;
      }

      const party = resolveInboundWhatsAppParty(foundContact.contact, existingLead);
      contactId = party.contactId;
      if (!party.createLead) {
        leadId = party.leadId;
        if (contactId) console.log(`[zapi-webhook] CONTACT_MATCHED ws=${targetWorkspaceId} lead_linked=${leadId ? 'yes' : 'no'}`);
      } else {
        const { data: newLead, error: leadErr } = await admin
          .from('leads')
          .insert({
            workspace_id: targetWorkspaceId,
            name: senderName || senderPhone,
            phone: senderPhone,
            source: 'whatsapp',
            status: 'new',
          })
          .select('id')
          .single();
        if (!leadErr) {
          leadId = newLead.id;
          console.log(`[zapi-webhook] LEAD_CREATED id=${leadId} phone=${senderPhone}`);
        } else {
          // A base de dados recusou por o telefone já pertencer a uma lead ativa: usa essa.
          leadId = existingLeadIdFromPhoneConflict(leadErr);
        }
      }
    }

    // Paragem da cadência de prospeção: qualquer resposta real do contacto
    // cancela os follow-ups ainda por enviar (nunca falha o webhook).
    if (!isGroup && direction === 'inbound' && senderPhone) {
      try {
        const variants = phoneOptOutVariants(senderPhone);
        const orParts = [
          ...(leadId ? [`converted_lead_id.eq.${leadId}`] : []),
          ...variants.map((v) => `extracted_phone.eq.${v}`),
        ];
        if (orParts.length) {
          const { data: profs } = await admin
            .from('professional_prospecting_profiles')
            .select('id')
            .eq('workspace_id', targetWorkspaceId)
            .or(orParts.join(','))
            .limit(20);
          const ids = (profs ?? []).map((p: { id: string }) => p.id);
          if (ids.length) {
            const { data: stopped } = await admin
              .from('prospecting_outreach_queue')
              .update({ status: 'cancelled' })
              .eq('workspace_id', targetWorkspaceId)
              .in('profile_id', ids)
              .in('status', ['scheduled', 'ready'])
              .select('id');
            if (stopped?.length) {
              console.log(`[zapi-webhook] CADENCE_STOPPED ws=${targetWorkspaceId} cancelled=${stopped.length}`);
            }
          }
        }
      } catch (e) {
        console.warn(`[zapi-webhook] cadence stop failed: ${(e as Error).message}`);
      }
    }

    // Find or create conversation (DM: aceita 'dígitos' e '+dígitos'; com
    // duplicados usa a conversa com atividade mais recente em vez de falhar).
    // Mensagens só com LID vão para a conversa que já tem esse LID; quando
    // chega o número e o LID juntos, uma conversa antiga só com o LID é
    // juntada à conversa do número.
    type ConvRow = { id: string; unread_count: number | null; channel_metadata: Record<string, unknown> | null; external_thread_id: string | null; contact_id: string | null };
    const findConv = async (apply: (q: any) => any): Promise<ConvRow | null> => {
      const { data } = await apply(
        admin
          .from('conversations')
          .select('id, unread_count, channel_metadata, external_thread_id, contact_id')
          .eq('workspace_id', targetWorkspaceId)
          .eq('channel', 'whatsapp'),
      )
        .order('last_message_at', { ascending: false, nullsFirst: false })
        .limit(1);
      return Array.isArray(data) && data[0] ? (data[0] as ConvRow) : null;
    };

    let existingConv: ConvRow | null = null;
    if (isGroup) {
      existingConv = await findConv((q) => q.in('external_thread_id', [channelKey]));
    } else {
      if (senderPhone) {
        existingConv = await findConv((q) => q.in('external_thread_id', [senderPhone, `+${senderPhone}`]));
      }
      if (chatLid && !existingConv) {
        existingConv =
          (await findConv((q) => q.eq('channel_metadata->>chat_lid', chatLid).is('channel_metadata->>merged_into', null))) ??
          (await findConv((q) => q.eq('external_thread_id', chatLid).is('channel_metadata->>merged_into', null)));
        if (existingConv && senderPhone && existingConv.external_thread_id === chatLid) {
          // Conversa criada só com o LID: passa a ter o número real.
          const meta = { ...(existingConv.channel_metadata ?? {}), phone: senderPhone, chat_lid: chatLid, ...(senderName && direction === 'inbound' ? { push_name: senderName } : {}) };
          await admin.from('conversations').update({ external_thread_id: senderPhone, channel_metadata: meta }).eq('id', existingConv.id);
          existingConv.external_thread_id = senderPhone;
          existingConv.channel_metadata = meta;
          console.log(`[zapi-webhook] LID_CONV_PROMOTED ws=${targetWorkspaceId}`);
        }
      }
      if (chatLid && existingConv && existingConv.channel_metadata?.chat_lid !== chatLid) {
        const meta = { ...(existingConv.channel_metadata ?? {}), chat_lid: chatLid };
        await admin.from('conversations').update({ channel_metadata: meta }).eq('id', existingConv.id);
        existingConv.channel_metadata = meta;
      }
    }

    let conversationId: string;

    if (existingConv) {
      conversationId = existingConv.id;
      const updatePayload: Record<string, unknown> = {
        last_message_at: messageTimestamp,
        last_message_preview: extracted.content.substring(0, 100),
        last_message_direction: direction,
        updated_at: now,
      };
      if (direction === 'inbound') {
        updatePayload.unread_count = (existingConv.unread_count || 0) + 1;
        updatePayload.status = 'open';
      }
      if (leadId) updatePayload.lead_id = leadId;
      // Nunca troca um contacto já associado à conversa (pode ter sido escolhido à mão).
      if (contactId && !existingConv.contact_id) updatePayload.contact_id = contactId;

      await admin.from('conversations').update(updatePayload).eq('id', conversationId);
    } else {
      const channelMetadata: Record<string, unknown> = {
        source: 'zapi',
        ...(isGroup
          ? { is_group: true, group_id: groupId, group_name: payload?.chatName || senderName }
          : { phone: senderPhone || null, push_name: senderName, ...(chatLid ? { chat_lid: chatLid } : {}) }),
      };

      const { data: newConv, error: convErr } = await admin
        .from('conversations')
        .insert({
          workspace_id: targetWorkspaceId,
          channel: 'whatsapp',
          external_thread_id: channelKey,
          lead_id: leadId,
          ...(contactId ? { contact_id: contactId } : {}),
          status: 'open',
          unread_count: direction === 'inbound' ? 1 : 0,
          last_message_at: messageTimestamp,
          last_message_preview: extracted.content.substring(0, 100),
          last_message_direction: direction,
          channel_metadata: channelMetadata,
        })
        .select('id')
        .single();
      if (convErr) {
        console.error('[zapi-webhook] CONV_CREATE_FAILED', convErr.message);
        return jsonRes({ ok: true, error: 'conv_create_failed' });
      }
      conversationId = newConv.id;
    }

    // Conversas antigas só com o LID (por exemplo respostas enviadas do
    // telemóvel antes de se conhecer o número), em qualquer workspace que
    // partilhe a instância: as mensagens passam para esta conversa.
    if (!isGroup && chatLid && senderPhone) {
      try {
        const { data: ghosts } = await admin
          .from('conversations')
          .select('id, channel_metadata, unread_count')
          .in('workspace_id', routing.sharingWorkspaceIds)
          .eq('channel', 'whatsapp')
          .eq('external_thread_id', chatLid)
          .neq('id', conversationId)
          .is('channel_metadata->>merged_into', null);
        for (const g of (ghosts ?? []) as { id: string; channel_metadata: Record<string, unknown> | null; unread_count: number | null }[]) {
          const { error: mvErr } = await admin
            .from('messages')
            .update({ conversation_id: conversationId, workspace_id: targetWorkspaceId })
            .eq('conversation_id', g.id);
          if (mvErr) {
            console.warn(`[zapi-webhook] LID merge failed: ${mvErr.message}`);
            continue;
          }
          // A conversa antiga liberta a chave (índice único por workspace +
          // external_thread_id) e as mensagens por ler passam para o destino.
          await admin
            .from('conversations')
            .update({
              status: 'archived',
              unread_count: 0,
              external_thread_id: `merged:${chatLid}:${g.id}`,
              channel_metadata: { ...(g.channel_metadata ?? {}), merged_into: conversationId },
            })
            .eq('id', g.id);
          const carried = g.unread_count ?? 0;
          if (carried > 0) {
            const { data: dest } = await admin.from('conversations').select('unread_count').eq('id', conversationId).maybeSingle();
            await admin
              .from('conversations')
              .update({ unread_count: ((dest?.unread_count as number | null) ?? 0) + carried, status: 'open' })
              .eq('id', conversationId);
          }
          console.log(`[zapi-webhook] LID_CONV_MERGED ws=${targetWorkspaceId}`);
        }
      } catch (e) {
        console.warn(`[zapi-webhook] LID merge error: ${(e as Error).message}`);
      }
    }

    // Insert message
    const attachments = extracted.attachments;

    const messageMetadata: Record<string, unknown> = {
      source: 'zapi',
      zapi_content_payload: zapiContentPayload(payload),
      zapi_content_version: ZAPI_CONTENT_VERSION,
      zapi_content_type: extracted.messageType,
      zapi_details: extracted.details,
      zapi_reference_text: referenceText,
      ...(isGroup
        ? {
            is_group: true,
            group_id: groupId,
            participant_id_raw: participantIdent?.participantIdRaw ?? null,
            participant_phone: senderPhone || null,
            participant_lid: participantIdent?.lid ?? null,
            participant_name: senderName,
          }
        : {}),

    };

    const { error: msgErr } = await admin.from('messages').insert({
      workspace_id: targetWorkspaceId,
      conversation_id: conversationId,
      direction,
      content: extracted.content,
      message_type: zapiDatabaseType(extracted.messageType),
      media_url: extracted.mediaUrl,
      media_mime_type: extracted.mimeType,
      attachments,
      sender_id: null, // external sender
      sent_at: messageTimestamp,
      external_message_id: externalMessageId,
      metadata: messageMetadata,
    });

    if (msgErr) {
      console.warn('[zapi-webhook] MSG_INSERT failed:', msgErr.message);
      return jsonRes({ ok: false, internal_error: 'message_insert_failed' });
    }

    // ---- Comunidade do grupo (só leitura na Z-API, em segundo plano) ----
    if (isGroup && groupId) {
      const gKey = communityGroupKey(groupId);
      if (gKey) {
        const { data: known } = await admin.from('whatsapp_community_groups').select('id')
          .eq('workspace_id', targetWorkspaceId).eq('group_key', gKey).limit(1);
        if (!known?.length) {
          const job = syncConnectionCommunities(admin, conn.id, { checkGroupKey: gKey })
            .catch((e) => console.warn(`[zapi-webhook] community lookup: ${(e as Error).message}`));
          // deno-lint-ignore no-explicit-any
          const er = (globalThis as any).EdgeRuntime;
          if (er?.waitUntil) er.waitUntil(job);
        }
      }
    }

    // ---- Actividade de grupo (nunca cria leads/contactos) ----
    if (isGroup && groupId) {
      try {
        const { data: groupRow } = await admin
          .from('whatsapp_zapi_groups')
          .select('id')
          .eq('workspace_id', targetWorkspaceId)
          .eq('group_id', groupId)
          .maybeSingle();

        if (groupRow?.id) {
          await admin
            .from('whatsapp_zapi_groups')
            .update({ last_message_at: messageTimestamp, updated_at: now })
            .eq('id', groupRow.id);

          if (participantIdent?.participantIdRaw) {
            const { data: partRow } = await admin
              .from('whatsapp_zapi_group_participants')
              .select('id, messages_count')
              .eq('whatsapp_group_id', groupRow.id)
              .eq('participant_id_raw', participantIdent.participantIdRaw)
              .maybeSingle();

            if (partRow?.id) {
              await admin
                .from('whatsapp_zapi_group_participants')
                .update({
                  last_message_at: messageTimestamp,
                  last_seen_in_group_at: messageTimestamp,
                  messages_count: (partRow.messages_count ?? 0) + 1,
                  display_name: senderName || undefined,
                  updated_at: now,
                })
                .eq('id', partRow.id);
            } else {
              await admin.from('whatsapp_zapi_group_participants').insert({
                workspace_id: targetWorkspaceId,
                whatsapp_group_id: groupRow.id,
                group_id: groupId,
                participant_id_raw: participantIdent.participantIdRaw,
                normalized_phone: participantIdent.normalizedPhone,
                lid: participantIdent.lid,
                display_name: senderName || null,
                membership_status: 'ACTIVE',
                messages_count: 1,
                last_message_at: messageTimestamp,
                last_seen_in_group_at: messageTimestamp,
              });
            }
          }
        }
      } catch (gErr) {
        console.warn('[zapi-webhook] group activity update failed', (gErr as Error).message);
      }
    }



    // Update connection sync
    const syncUpdate: Record<string, unknown> = { last_seen_at: now, last_sync_at: now };
    if (direction === 'inbound') {
      syncUpdate.last_inbound_message_at = messageTimestamp;
    } else {
      syncUpdate.last_outbound_message_at = messageTimestamp;
    }
    await admin.from('whatsapp_zapi_connections').update(syncUpdate).eq('id', targetConn.id);
    if (routing.rerouted) {
      // O webhook chegou pela ligação do URL: manter o last_seen_at dela.
      await admin.from('whatsapp_zapi_connections').update({ last_seen_at: now }).eq('id', conn.id);
    }

    console.log(`[zapi-webhook] MSG_INSERTED conv=${conversationId} dir=${direction} type=${extracted.messageType} group=${isGroup}`);

    // Log estruturado do webhook
    try {
      await admin.rpc('log_whatsapp_webhook', {
        p_workspace_id: targetWorkspaceId,
        p_connection_id: targetConn.id,
        p_instance_id: targetConn.instance_id ?? conn.instance_id,
        p_event_type: eventType || 'ReceivedCallback',
        p_payload: { direction, message_type: extracted.messageType, conversation_id: conversationId, is_group: isGroup },
        p_processed: true,
        p_error: null,
        p_processing_ms: null,
      });
    } catch (logErr) {
      console.warn('[zapi-webhook] log failed', (logErr as Error).message);
    }

    // Disparar análise IA (fire-and-forget) apenas para inbound em DM, se a connection tiver auto-analyze ativo
    if (direction === 'inbound' && !isGroup) {
      try {
        const { data: connFlags } = await admin
          .from('whatsapp_zapi_connections')
          .select('ai_auto_analyze')
          .eq('id', targetConn.id)
          .maybeSingle();
        if (connFlags?.ai_auto_analyze !== false) {
          const baseFnUrl = Deno.env.get('SUPABASE_URL')!.replace('.supabase.co', '.functions.supabase.co');
          // Não esperamos pela resposta — fire & forget
          fetch(`${baseFnUrl}/whatsapp-conversation-ai-analyze`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-internal-call': '1',
              Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!}`,
            },
            body: JSON.stringify({ conversationId, trigger_type: 'new_message' }),
          }).catch((e) => console.warn('[zapi-webhook] ai-analyze fire-and-forget failed', e?.message));
        }
      } catch (aiErr) {
        console.warn('[zapi-webhook] ai-analyze trigger failed', (aiErr as Error).message);
      }
    }

    return jsonRes({ ok: true, processed: 'message', conversationId, direction });
  } catch (err) {
    console.error('[zapi-webhook] Internal error:', err);
    return jsonRes({ ok: true, error: 'internal_error' });
  }
});
