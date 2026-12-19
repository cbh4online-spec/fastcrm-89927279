import { logAIUsage } from '../_shared/ai-instrumentation.ts';
import { createClient } from "@supabase/supabase-js";
import { recoverLeadFromPhoneConflict } from "../_shared/leadLookup.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ScoringRule {
  id: string;
  fieldId: string;
  condition: string;
  value?: string | number;
  scoreChange: number;
  temperatureEffect?: string;
}

interface FormField {
  id: string;
  label: string;
  type: string;
  enrichmentSource?: string;
}

function isCorporateEmail(email: string): boolean {
  if (!email) return false;
  const genericDomains = [
    'gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 
    'live.com', 'icloud.com', 'mail.com', 'protonmail.com',
    'sapo.pt', 'iol.pt', 'clix.pt'
  ];
  const domain = email.split('@')[1]?.toLowerCase();
  return domain ? !genericDomains.includes(domain) : false;
}

function calculateScore(data: Record<string, unknown>, rules: ScoringRule[], baseScore: number): { score: number; temperature: string } {
  let score = baseScore;
  let temperatureBoosts = 0;

  for (const rule of rules) {
    const fieldValue = data[rule.fieldId];
    let matches = false;

    switch (rule.condition) {
      case 'equals':
        matches = String(fieldValue).toLowerCase() === String(rule.value).toLowerCase();
        break;
      case 'contains':
        matches = String(fieldValue).toLowerCase().includes(String(rule.value).toLowerCase());
        break;
      case 'greater_than':
        matches = Number(fieldValue) > Number(rule.value);
        break;
      case 'less_than':
        matches = Number(fieldValue) < Number(rule.value);
        break;
      case 'is_corporate_email':
        matches = isCorporateEmail(String(fieldValue));
        break;
    }

    if (matches) {
      score += rule.scoreChange;
      if (rule.temperatureEffect === 'increase') temperatureBoosts++;
      if (rule.temperatureEffect === 'decrease') temperatureBoosts--;
    }
  }

  score = Math.max(0, Math.min(100, score));

  let temperature = 'cold';
  if (score >= 70 || temperatureBoosts >= 2) {
    temperature = 'hot';
  } else if (score >= 40 || temperatureBoosts >= 1) {
    temperature = 'warm';
  }

  return { score, temperature };
}

async function enrichFromEmail(email: string): Promise<Record<string, unknown>> {
  if (!email) return {};
  
  const domain = email.split('@')[1];
  if (!domain) return {};

  const isCorporate = isCorporateEmail(email);
  
  return {
    contact: {
      type: isCorporate ? 'corporate' : 'generic',
    },
    company: isCorporate ? {
      domain,
      name: domain.split('.')[0].charAt(0).toUpperCase() + domain.split('.')[0].slice(1),
    } : undefined,
  };
}

async function generateAISummary(data: Record<string, unknown>, score: number, temperature: string, workspaceId: string): Promise<{ summary: string; nextAction: string }> {
  try {
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-lite',
        messages: [
          { 
            role: 'system', 
            content: `Analisa esta submissão de formulário e gera um resumo conciso em português.
Responde APENAS com JSON: {"summary": "1-2 frases sobre o lead", "nextAction": "ação recomendada"}` 
          },
          { 
            role: 'user', 
            content: `Dados: ${JSON.stringify(data)}\nScore: ${score}\nTemperatura: ${temperature}` 
          }
        ],
      }),
    });

    if (!response.ok) {
      throw new Error('AI request failed');
    }

    const aiData = await response.json();
    // Log AI usage (fire-and-forget)
    try {
      logAIUsage({
        workspace_id: workspaceId,
        feature: "process-form-submission",
        model: "google/gemini-2.5-flash-lite",
        tokens_input: aiData?.usage?.prompt_tokens ?? 0,
        tokens_output: aiData?.usage?.completion_tokens ?? 0,
      });
    } catch (_e) { /* logging never blocks */ }

    const content = aiData.choices?.[0]?.message?.content;
    
    if (content) {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    }
  } catch (error) {
    console.warn('[FORMS] AI_SUMMARY_FAILED:', (error as Error).message);
  }

  const tempText = temperature === 'hot' ? 'alta intenção' : temperature === 'warm' ? 'interesse moderado' : 'interesse inicial';
  return {
    summary: `Lead com ${tempText} (score: ${score}).`,
    nextAction: temperature === 'hot' ? 'Contactar em menos de 15 minutos.' : 'Agendar follow-up.',
  };
}

async function emitKernelEventServerSide(params: Record<string, unknown>) {
  try {
    const resp = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/kernel-ingest-event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify(params),
    });
    if (!resp.ok) {
      console.warn('[FORMS] KERNEL_EVENT_EMIT_FAILED:', await resp.text());
    }
  } catch (e) {
    console.warn('[FORMS] KERNEL_EVENT_EMIT_FAILED:', (e as Error).message);
  }
}

// --- Rate limiting (IP + form combo, 10 submissions per form per IP per hour) ---
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX = 10;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT_MAX;
}

// --- Input sanitisation helpers ---
function sanitizeString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeFormData(raw: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  const MAX_FIELDS = 50;
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (count >= MAX_FIELDS) break;
    const key = sanitizeString(k, 100);
    if (!key) continue;
    if (typeof v === 'string') {
      clean[key] = sanitizeString(v, 2000);
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      clean[key] = v;
    } else if (Array.isArray(v)) {
      clean[key] = v.slice(0, 20).map(i => typeof i === 'string' ? sanitizeString(i, 500) : i);
    } else {
      clean[key] = v; // pass-through for nested objects (e.g. file refs)
    }
    count++;
  }
  return clean;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Basic payload size guard (512 KB)
    const body = await req.text();
    if (body.length > 512 * 1024) {
      return new Response(
        JSON.stringify({ error: 'Payload too large' }),
        { status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const parsed = JSON.parse(body);
    const formId = sanitizeString(parsed.formId, 36);
    const workspaceId = sanitizeString(parsed.workspaceId, 36);
    const rawData = parsed.data;

    console.log(`[FORMS] Processing submission for form: ${formId}`);

    // Validate required fields & UUID format
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!formId || !rawData || !workspaceId || !uuidRe.test(formId) || !uuidRe.test(workspaceId)) {
      return new Response(
        JSON.stringify({ error: 'Missing or invalid required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Rate limit by IP + formId
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rlKey = `${clientIp}:${formId}`;
    if (isRateLimited(rlKey)) {
      console.warn(`[FORMS] RATE_LIMITED: ${rlKey}`);
      return new Response(
        JSON.stringify({ error: 'Too many submissions. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': '3600' } }
      );
    }

    // Sanitize user-supplied data
    const data = sanitizeFormData(rawData);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Fetch form configuration
    const { data: form, error: formError } = await supabase
      .from('forms')
      .select('*')
      .eq('id', formId)
      .single();

    if (formError || !form) {
      throw new Error('Form not found');
    }

    const schema = form.schema as { fields?: FormField[] };
    const scoringRules = (form.scoring_rules || []) as ScoringRule[];
    const automationConfig = form.automation_config as Record<string, unknown> || {};

    // Enrich data
    let enrichedData: Record<string, unknown> = {};
    const fields = schema.fields || [];
    
    for (const field of fields) {
      if (field.enrichmentSource === 'email' && data[field.id]) {
        const emailEnrichment = await enrichFromEmail(String(data[field.id]));
        enrichedData = { ...enrichedData, ...emailEnrichment };
      }
    }

    // Calculate score
    const baseScore = 20;
    const { score, temperature } = calculateScore(data, scoringRules, baseScore);
    console.log(`[FORMS] Score: ${score}, Temperature: ${temperature}`);

    // Generate AI summary
    const { summary, nextAction } = await generateAISummary(data, score, temperature, workspaceId);

    // Create submission record
    const { data: submission, error: submissionError } = await supabase
      .from('form_submissions')
      .insert({
        form_id: formId,
        workspace_id: workspaceId,
        raw_data: data,
        enriched_data: enrichedData,
        score,
        temperature,
        ai_summary: summary,
        ai_next_action: nextAction,
        processing_status: 'processing',
      })
      .select()
      .single();

    if (submissionError) {
      throw submissionError;
    }

    // Execute automations
    let leadId = null;
    let publicLeadId = null;
    let contactId = null;
    let companyId = null;
    let opportunityId = null;

    // Create lead if configured
    if (automationConfig.createLead) {
      const enrichedCompany = enrichedData.company as { name?: string } | undefined;
      const { data: createdLead, error: leadError } = await supabase
        .from('leads')
        .insert({
          workspace_id: workspaceId,
          name: data.name || data.nome || 'Novo Lead',
          email: data.email,
          phone: data.phone || data.telefone,
          company: data.company || data.empresa || enrichedCompany?.name,
          source: 'form',
          ai_temperature: temperature,
          lead_score: score,
          ai_insight: summary,
          ai_next_action: nextAction,
          created_by: form.created_by,
        })
        .select()
        .single();

      const lead = createdLead ?? await recoverLeadFromPhoneConflict(supabase, workspaceId, leadError);
      if (leadError && !lead) throw new Error("Não foi possível criar ou associar a lead do formulário.");
      if (lead) {
        leadId = lead.id;
        // A ficha existente é ligada internamente, não identificada ao visitante.
        publicLeadId = createdLead ? lead.id : null;
        console.log(`[FORMS] Lead created: ${leadId}`);
        // Emit LEAD.CREATED_FROM_FORM kernel event server-side
        emitKernelEventServerSide({
          workspace_id: workspaceId,
          type: 'LEAD.CREATED_FROM_FORM',
          entity_kind: 'lead',
          entity_id: leadId,
          actor_type: 'system',
          source_module: 'core-forms',
          payload: { formId, submissionId: submission.id, score, temperature, name: lead.name },
        });
      }
    }

    // Create contact if configured
    if (automationConfig.createContact) {
      const { data: contact } = await supabase
        .from('contacts')
        .insert({
          workspace_id: workspaceId,
          name: data.name || data.nome || 'Novo Contacto',
          email: data.email,
          phone: data.phone || data.telefone,
          company: data.company || data.empresa,
          source: 'form',
          ai_temperature: temperature,
          contact_score: score,
          ai_insight: summary,
          created_by: form.created_by,
        })
        .select()
        .single();

      if (contact) {
        contactId = contact.id;
        console.log(`[FORMS] Contact created: ${contactId}`);
      }
    }

    // Create opportunity if configured and score is high enough
    if (automationConfig.createOpportunity && score >= 50) {
      const { data: opportunity } = await supabase
        .from('opportunities')
        .insert({
          workspace_id: workspaceId,
          title: `Oportunidade - ${data.name || data.nome || 'Formulário'}`,
          lead_id: leadId,
          contact_id: contactId,
          value: data.budget || data.orcamento || 0,
          stage: 'new',
          source: 'form',
          created_by: form.created_by,
        })
        .select()
        .single();

      if (opportunity) {
        opportunityId = opportunity.id;
        console.log(`[FORMS] Opportunity created: ${opportunityId}`);
      }
    }

    // Update submission with created entities
    await supabase
      .from('form_submissions')
      .update({
        lead_id: leadId,
        contact_id: contactId,
        company_id: companyId,
        opportunity_id: opportunityId,
        processing_status: 'completed',
      })
      .eq('id', submission.id);

    // Update form submission count
    await supabase
      .from('forms')
      .update({ submission_count: (form.submission_count || 0) + 1 })
      .eq('id', formId);

    console.log(`[FORMS] Submission ${submission.id} processed successfully`);

    return new Response(
      JSON.stringify({
        success: true,
        submission: {
          id: submission.id,
          score,
          temperature,
          summary,
          nextAction,
          leadId: publicLeadId,
          contactId,
          opportunityId,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.warn(`[FORMS] SUBMISSION_FAILED: ${(error as Error).message}`);
    const message = error instanceof Error ? error.message : 'Failed to process submission';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
