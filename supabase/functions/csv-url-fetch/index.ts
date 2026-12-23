import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import Papa from 'npm:papaparse@5.5.3'
import { requireAuth, securityLog, getClientIP } from "../_shared/security.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // ── Auth guard ──
    const auth = await requireAuth(req);
    securityLog({ event: "auth_success", functionName: "csv-url-fetch", userId: auth.userId, ip: getClientIP(req) });

    const { url, delimiter, encoding, max_rows } = await req.json()
    if (!url) throw new Error('url is required')

    const maxRows = max_rows ?? 500

    // Download CSV from URL with timeout
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60000)

    let response: Response
    try {
      response = await fetch(url, { signal: controller.signal })
    } finally {
      clearTimeout(timeout)
    }

    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.status} ${response.statusText}`)
    }

    // Read as bytes and decode with proper encoding
    const bytes = new Uint8Array(await response.arrayBuffer())
    const enc = encoding || 'utf-8'
    let text: string
    try {
      text = new TextDecoder(enc).decode(bytes)
    } catch {
      // Fallback to utf-8
      text = new TextDecoder('utf-8').decode(bytes)
    }

    // Auto-detect delimiter if not provided
    let delim = delimiter
    if (!delim) {
      const firstLine = text.split(/[\r\n]/, 1)[0]
      const counts: Record<string, number> = { ';': 0, ',': 0, '\t': 0, '|': 0 }
      for (const ch of firstLine) {
        if (ch in counts) counts[ch]++
      }
      let best = ';'
      let max = 0
      for (const [d, c] of Object.entries(counts)) {
        if (c > max) { max = c; best = d }
      }
      delim = max > 0 ? best : ';'
    }

    // Parse quoted fields before limiting rows. JSON arrays contain CSV delimiters.
    const headers: string[] = []
    const rows: string[][] = []
    let totalRows = 0
    Papa.parse(text, {
      delimiter: delim,
      skipEmptyLines: 'greedy',
      transform: (value: string) => value.trim(),
      step: ({ data }: { data: string[] }) => {
        if (!headers.length) {
          headers.push(...data)
          return
        }
        if (totalRows++ < maxRows) rows.push(data)
      },
    })

    return new Response(
      JSON.stringify({
        success: true,
        headers,
        rows,
        total_rows: totalRows,
        delimiter: delim,
        encoding: enc,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: (error as Error).message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
