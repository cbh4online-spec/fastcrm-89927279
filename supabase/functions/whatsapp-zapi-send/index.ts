// whatsapp-zapi-send
// Send messages (text, media, buttons) via Z-API and persist outbound to inbox.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { corsHeaders } from '../_shared/cors.ts';
import { zapiCall, safeJson, type ZapiCredentials } from '../_shared/zapi.ts';
import { verifyWorkerRequest } from '../_shared/sdr-engine/workerAuth.ts';
import { consumeWorkerDispatch, parseSdrBinding } from '../_shared/sdr-engine/transportGuard.ts';
import { fileExtension, isWorkspaceAttachmentPath } from '../_shared/whatsappAttachments.ts';
import { REPLY_SEND_MESSAGES, parseReplyTarget, replyBelongsToTarget } from '../_shared/whatsappReplyTarget.ts';
import { reportProviderRefusal, reserveSend, sendMayProceed, sendRefusalBody, settleSend } from '../_shared/whatsappSendControl.ts';
import { GROUP_SEND_MESSAGES, checkGroupAvailability, parseLiveGroupResponse, groupLookupKeys, resolveSendTarget } from '../_shared/whatsappGroupSend.ts';

interface ButtonOption {
  id?: string;
  label: string;
  type?: 'CALL' | 'URL' | 'REPLY';
  phone?: string;
  url?: string;
}

interface SendBody {
  workspaceId: string;
  // Destination: one of phone | groupId | conversationId
  phone?: string;
  groupId?: string;
  conversationId?: string;
  // Content
  message?: string;
  // Optional media
  media?: {
    type: 'image' | 'audio' | 'video' | 'document';
    url: string;
    caption?: string;
    fileName?: string;
    ptt?: boolean; // Push-to-talk (audio only)
    /** Anexo no bucket privado inbox-media: o histórico guarda o caminho, nunca o endereço assinado. */
    storagePath?: string;
    mimeType?: string;
    size?: number;
  };
  // Optional buttons (interactive)
  buttons?: ButtonOption[];
  buttonHeader?: string;
  buttonFooter?: string;
  /** Atraso de digitação (segundos, 1-15) suportado pelo Z-API. */
  delayMessage?: number;
  /** messageId da Z-API da mensagem a citar (resposta). Só texto. */
  replyToMessageId?: string | null;
  /** Origem do envio (etiqueta para o registo por número): sequência, caixa de entrada, agendada… */
  origin?: string | null;
}

function jsonRes(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return jsonRes({ error: 'Unauthorized' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const rawBody = await req.text();
    const worker = await verifyWorkerRequest((h) => req.headers.get(h), rawBody, {
      enabled: Deno.env.get('SDR_AUTONOMOUS_SEND_ENABLED'),
      secret: Deno.env.get('SDR_WORKER_SECRET'),
    });
    if (!worker.ok && worker.present) return jsonRes({ error: 'worker_unauthorized', reason: worker.reason }, 401);

    let userId: string | null = null;
    if (!worker.ok) {
      const supabase = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: userData, error: userErr } = await supabase.auth.getUser();
      if (userErr || !userData?.user) {
        console.error('[zapi-send] auth failed', userErr?.message);
        return jsonRes({ error: 'Unauthorized', details: userErr?.message }, 401);
      }
      userId = userData.user.id;
    }

    const body = JSON.parse(rawBody) as SendBody;
    const { workspaceId, phone, groupId, conversationId, message, media, buttons, buttonHeader, buttonFooter } = body;

    if (!workspaceId) return jsonRes({ error: 'workspaceId required' }, 400);
    if (!phone && !groupId && !conversationId) {
      return jsonRes({ error: 'phone, groupId, or conversationId required' }, 400);
    }
    if (!message && !media) return jsonRes({ error: 'message or media required' }, 400);

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    if (media?.storagePath && !isWorkspaceAttachmentPath(workspaceId, media.storagePath)) {
      return jsonRes({ error: 'attachment_not_in_workspace' }, 403);
    }

    if (worker.ok) {
      if (worker.workspaceId !== workspaceId || groupId || !phone || media || buttons?.length) {
        return jsonRes({ error: 'worker_payload_not_allowed' }, 403);
      }
      // Recibo único por despacho neste transporte: um pedido assinado repetido é recusado.
      const consumed = await consumeWorkerDispatch(admin, {
        workspaceId, binding: parseSdrBinding((body as any).sdr), stage: 'whatsapp-zapi-send', channel: 'whatsapp', recipient: phone,
      });
      if (!consumed.ok) return jsonRes({ error: 'worker_dispatch_rejected', reason: (consumed as { reason: string }).reason }, 409);
    } else {
      // Verify workspace membership (with super_admin bypass)
      const { data: membership } = await admin
        .from('workspace_members')
        .select('id')
        .eq('workspace_id', workspaceId)
        .eq('user_id', userId)
        .maybeSingle();
      if (!membership) {
        const { data: profile } = await admin
          .from('profiles')
          .select('id')
          .eq('user_id', userId)
          .maybeSingle();
        let isSuperAdmin = false;
        if (profile?.id) {
          const { data: roles } = await admin
            .from('user_roles')
            .select('role')
            .eq('user_id', profile.id);
          isSuperAdmin = (roles ?? []).some((r: { role: string }) => r.role === 'super_admin');
        }
        if (!isSuperAdmin) return jsonRes({ error: 'Not a member of this workspace' }, 403);
      }
    }

    // Conversa indicada tem de pertencer ao workspace (evita escrita cruzada na Inbox).
    if (conversationId) {
      const { data: ownConv } = await admin.from('conversations').select('id')
        .eq('id', conversationId).eq('workspace_id', workspaceId).maybeSingle();
      if (!ownConv) return jsonRes({ error: 'conversation_not_in_workspace' }, 403);
    }


    // Fetch active connection
    const { data: conn } = await admin
      .from('whatsapp_zapi_connections')
      .select('instance_id, instance_token, client_token, status, phone_number')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (!conn || conn.status !== 'connected') {
      return jsonRes({ error: 'WhatsApp Z-API não está conectado' }, 400);
    }

    const creds: ZapiCredentials = {
      instanceId: conn.instance_id,
      instanceToken: conn.instance_token,
      clientToken: conn.client_token,
    };

    // Resolve destination: grupo e contacto nunca se misturam (regras em _shared/whatsappGroupSend.ts).
    let convData: { external_thread_id: string | null; channel_metadata: Record<string, unknown> | null } | null = null;
    if (conversationId) {
      const { data: conv } = await admin
        .from('conversations')
        .select('external_thread_id, channel_metadata')
        .eq('id', conversationId)
        .eq('workspace_id', workspaceId)
        .maybeSingle();
      convData = conv ?? null;
    }

    const target = resolveSendTarget({ phone, groupId, conversation: convData });
    if (!target.ok) {
      if (target.code === 'NO_DESTINATION') return jsonRes({ error: 'Destino não pôde ser resolvido', code: 'NO_DESTINATION' }, 400);
      return jsonRes({ error: GROUP_SEND_MESSAGES[target.code], code: target.code }, 400);
    }
    const targetPhone = target.kind === 'phone' ? target.phone : '';
    const targetGroupId = target.kind === 'group' ? target.groupId : '';

    // Resposta (citação): só texto, e a mensagem citada tem de estar na conversa deste destino.
    const reply = parseReplyTarget(body.replyToMessageId);
    if (!reply.ok) return jsonRes({ error: REPLY_SEND_MESSAGES.INVALID_REPLY_TARGET, code: 'INVALID_REPLY_TARGET' }, 400);
    if (reply.messageId) {
      if (worker.ok || media || buttons?.length) {
        return jsonRes({ error: REPLY_SEND_MESSAGES.REPLY_TEXT_ONLY, code: 'REPLY_TEXT_ONLY' }, 400);
      }
      const { data: quotedRows, error: quotedErr } = await admin
        .from('messages')
        .select('conversation_id')
        .eq('workspace_id', workspaceId)
        .eq('external_message_id', reply.messageId)
        .limit(1);
      if (quotedErr) return jsonRes({ error: REPLY_SEND_MESSAGES.REPLY_CHECK_FAILED, code: 'REPLY_CHECK_FAILED' }, 200);
      const quotedConvId = Array.isArray(quotedRows) ? quotedRows[0]?.conversation_id ?? null : null;
      let quotedConv: { id: string; channel: string | null; external_thread_id: string | null } | null = null;
      if (quotedConvId) {
        const { data: qc } = await admin
          .from('conversations')
          .select('id, channel, external_thread_id')
          .eq('id', quotedConvId)
          .eq('workspace_id', workspaceId)
          .maybeSingle();
        quotedConv = qc ?? null;
      }
      const sameConversation = replyBelongsToTarget(quotedConv, {
        conversationId,
        groupKeys: targetGroupId ? groupLookupKeys(targetGroupId) : [],
        phone: targetPhone,
      });
      if (!sameConversation) {
        return jsonRes({ error: REPLY_SEND_MESSAGES.REPLY_MESSAGE_NOT_FOUND, code: 'REPLY_MESSAGE_NOT_FOUND' }, 400);
      }
    }

    // Grupo: tem de estar disponível na instância Z-API deste workspace (leitura, nunca publica nada).
    if (targetGroupId) {
      const availability = await checkGroupAvailability(targetGroupId, {
        findKnownGroup: async (keys) => {
          const { data: rows } = await admin
            .from('whatsapp_zapi_groups')
            .select('group_id, status, is_admin, admin_only_message')
            .eq('workspace_id', workspaceId)
            .in('group_id', keys)
            .order('last_synced_at', { ascending: false, nullsFirst: false })
            .limit(1);
          return Array.isArray(rows) && rows[0] ? rows[0] : null;
        },
        fetchLiveGroup: async (id) => {
          try {
            const res = await zapiCall(creds, `/light-group-metadata/${encodeURIComponent(id)}`, { method: 'GET' });
            return parseLiveGroupResponse(res.status, await safeJson(res), id);
          } catch {
            return null;
          }
        },
        instancePhone: conn.phone_number,
        fetchInstanceIdentity: async () => {
          try {
            const res = await zapiCall(creds, '/device', { method: 'GET' });
            const device = await safeJson(res);
            return res.ok && device && !device.error ? { phone: device.phone, lid: device.lid } : null;
          } catch {
            return null;
          }
        },
      });
      if (!availability.ok) {
        console.warn(`[zapi-send] ws=${workspaceId} group_refused code=${availability.code}`);
        const status = availability.code === 'GROUP_CHECK_FAILED' ? 200 : 403;
        return jsonRes({ error: GROUP_SEND_MESSAGES[availability.code], code: availability.code }, status);
      }
    }

    // Build Z-API request
    const isGroup = !!targetGroupId;
    const destPayload: Record<string, unknown> = isGroup
      ? { phone: targetGroupId } // Z-API treats group id same field
      : { phone: targetPhone };

    let zapiPath = '';
    let zapiBody: Record<string, unknown> = { ...destPayload };
    let messagePreview = message || '';

    if (buttons && buttons.length > 0 && !media) {
      const actionButtons = buttons.filter((b) => b.type === 'URL' || b.type === 'CALL');
      zapiPath = actionButtons.length > 0 ? '/send-button-actions' : '/send-button-list';
      zapiBody = actionButtons.length > 0
        ? {
            ...destPayload,
            message: message || buttonHeader || '',
            title: buttonHeader || '',
            footer: buttonFooter || '',
            buttonActions: actionButtons.slice(0, 2).map((b, i) => ({
              id: b.id || `btn_${i}`,
              type: b.type,
              label: b.label,
              ...(b.type === 'URL' ? { url: b.url } : { phone: b.phone }),
            })),
          }
        : {
            ...destPayload,
            message: message || '',
            title: buttonHeader || '',
            footer: buttonFooter || '',
            buttonList: {
              buttons: buttons.slice(0, 3).map((b, i) => ({ id: b.id || `btn_${i}`, label: b.label })),
            },
          };
      messagePreview = `${message || ''} [${buttons.map((b) => b.label).join(' | ')}]`;
    } else if (media) {
      switch (media.type) {
        case 'image':
          zapiPath = '/send-image';
          zapiBody = { ...destPayload, image: media.url, caption: media.caption || '' };
          messagePreview = media.caption || '[Imagem]';
          break;
        case 'audio':
          zapiPath = '/send-audio';
          zapiBody = {
            ...destPayload,
            audio: media.url,
            // PTT: viewOnce=false, waveform=true, async=true → Z-API entrega como nota de voz
            ...(media.ptt
              ? { viewOnce: false, waveform: true, async: true }
              : {}),
          };
          messagePreview = media.ptt ? '[Nota de voz]' : '[Áudio]';
          break;
        case 'video':
          zapiPath = '/send-video';
          zapiBody = { ...destPayload, video: media.url, caption: media.caption || '' };
          messagePreview = media.caption || '[Vídeo]';
          break;
        case 'document': {
          // A Z-API exige a extensão no caminho (/send-document/{ext}).
          const ext = fileExtension(media.fileName) || 'pdf';
          zapiPath = '/send-document/' + ext;
          zapiBody = {
            ...destPayload,
            document: media.url,
            fileName: media.fileName || 'file',
            ...(media.caption ? { caption: media.caption } : {}),
          };
          messagePreview = media.caption || `[Documento: ${media.fileName || 'file'}]`;
          break;
        }
        default:
          return jsonRes({ error: 'Tipo de mídia não suportado' }, 400);
      }
    } else {
      // Text
      zapiPath = '/send-text';
      zapiBody = { ...destPayload, message, ...(reply.messageId ? { messageId: reply.messageId } : {}) };
    }

    // Atraso de digitação opcional (aplicável a texto e media)
    const delaySeconds = Number((body as SendBody).delayMessage);
    if (Number.isFinite(delaySeconds) && delaySeconds >= 1 && delaySeconds <= 15) {
      zapiBody.delayMessage = Math.round(delaySeconds);
    }

    // Sem número completo, endereços, tokens nem conteúdo nos registos.
    console.log(`[zapi-send] ws=${workspaceId} dest=${isGroup ? 'group' : 'phone'} type=${buttons ? 'buttons' : media?.type || 'text'}${reply.messageId ? ' reply=1' : ''}`);

    // Controlo por número: sem reserva aceite nada segue para a Z-API (pausa, limites, intervalo, oposição).
    const decision = await reserveSend(admin, {
      workspaceId, target: isGroup ? targetGroupId : targetPhone, isGroup,
      origin: worker.ok ? 'sdr_worker' : body.origin ?? 'direct',
    });
    if (!sendMayProceed(decision)) {
      console.warn(`[zapi-send] ws=${workspaceId} send_control=${decision.state} kind=${decision.kind ?? '-'}`);
      return jsonRes({ ...sendRefusalBody(decision) }, 200);
    }

    const res = await zapiCall(creds, zapiPath, {
      method: 'POST',
      body: JSON.stringify(zapiBody),
    });
    const zapiResp = await safeJson(res);
    // Sem resposta da Z-API (exceção acima) a reserva fica por fechar e continua a contar.
    await settleSend(admin, decision, res.ok ? 'sent' : 'failed', res.ok ? undefined : `http_${res.status}`);
    if (!res.ok) await reportProviderRefusal(admin, workspaceId, res.status, zapiResp);

    if (!res.ok) {
      console.error('[zapi-send] Z-API error', res.status, typeof zapiResp?.error === 'string' ? zapiResp.error.slice(0, 120) : '');
      return jsonRes({
        error: 'Falha ao enviar via Z-API',
        code: 'PROVIDER_ERROR',
        details: zapiResp?.error || zapiResp?.message || `HTTP ${res.status}`,
      }, 200); // 200 to avoid client crash, surface error in body
    }

    const externalMessageId =
      zapiResp?.id || zapiResp?.messageId || zapiResp?.zaapId || null;

    // Persist outbound to inbox
    const now = new Date().toISOString();
    const channelKey = targetGroupId || targetPhone;

    // Find or create conversation
    let convId = conversationId || null;
    if (!convId) {
      const { data: existingRows } = await admin
        .from('conversations')
        .select('id')
        .eq('workspace_id', workspaceId)
        .eq('channel', 'whatsapp')
        .in('external_thread_id', isGroup ? groupLookupKeys(targetGroupId) : [channelKey])
        .order('last_message_at', { ascending: false, nullsFirst: false })
        .limit(1);
      const existingConv = Array.isArray(existingRows) ? existingRows[0] : null;

      if (existingConv) {
        convId = existingConv.id;
      } else {
        const { data: newConv, error: convErr } = await admin
          .from('conversations')
          .insert({
            workspace_id: workspaceId,
            channel: 'whatsapp',
            external_thread_id: channelKey,
            status: 'open',
            unread_count: 0,
            last_message_at: now,
            last_message_preview: messagePreview.substring(0, 100),
            last_message_direction: 'outbound',
            channel_metadata: {
              source: 'zapi',
              ...(isGroup
                ? { is_group: true, group_id: targetGroupId }
                : { phone: targetPhone }),
            },
          })
          .select('id')
          .single();
        if (convErr) {
          console.error('[zapi-send] CONV_CREATE_FAILED', convErr.message);
        } else {
          convId = newConv.id;
        }
      }
    }

    if (convId) {
      const attachments = media
        ? media.storagePath
          ? [{
              type: media.type, name: media.fileName, mime: media.mimeType, size: media.size,
              storage_path: media.storagePath, status: 'sent',
              ...(media.caption ? { caption: media.caption } : {}),
            }]
          : [{ type: media.type, url: media.url, name: media.fileName, caption: media.caption, ptt: media.ptt || false }]
        : [];

      await admin.from('messages').insert({
        workspace_id: workspaceId,
        conversation_id: convId,
        direction: 'outbound',
        content: messagePreview,
        attachments,
        sender_id: userId,
        metadata: worker.ok ? { source: 'sdr_worker' } : reply.messageId ? { reply_to_message_id: reply.messageId } : undefined,
        sent_at: now,
        external_message_id: externalMessageId,
      });

      await admin
        .from('conversations')
        .update({
          last_message_at: now,
          last_message_preview: messagePreview.substring(0, 100),
          last_message_direction: 'outbound',
          updated_at: now,
        })
        .eq('id', convId);
    }

    await admin
      .from('whatsapp_zapi_connections')
      .update({ last_sync_at: now, last_seen_at: now })
      .eq('workspace_id', workspaceId);

    return jsonRes({
      success: true,
      conversationId: convId,
      externalMessageId,
    });
  } catch (err) {
    console.error('[zapi-send] internal error', err);
    return jsonRes({ error: 'internal_error', details: String(err) }, 200);
  }
});
