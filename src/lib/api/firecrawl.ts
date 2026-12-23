import { supabase } from '@/integrations/supabase/client';
import { safeRandomId } from '@/lib/browser/safeBrowser';

type FirecrawlResponse<T = any> = {
  success: boolean;
  error?: string | undefined;
  data?: T | undefined;
};

type ScrapeOptions = {
  formats?: (
    | 'markdown' | 'html' | 'rawHtml' | 'links' | 'screenshot' | 'branding' | 'summary'
    | { type: 'json'; schema?: object | undefined; prompt?: string | undefined }
  )[] | undefined;
  onlyMainContent?: boolean | undefined;
  waitFor?: number | undefined;
  location?: { country?: string | undefined; languages?: string[] | undefined } | undefined;
};

type SearchOptions = {
  limit?: number | undefined;
  lang?: string | undefined;
  country?: string | undefined;
  tbs?: string | undefined;
  scrapeOptions?: { formats?: ('markdown' | 'html')[] | undefined } | undefined;
};

type MapOptions = {
  search?: string | undefined;
  limit?: number | undefined;
  includeSubdomains?: boolean | undefined;
};

type CrawlOptions = {
  limit?: number | undefined;
  maxDepth?: number | undefined;
  includePaths?: string[] | undefined;
  excludePaths?: string[] | undefined;
};

export const firecrawlApi = {
  async scrape(url: string, options?: ScrapeOptions): Promise<FirecrawlResponse> {
    const { data, error } = await supabase.functions.invoke('firecrawl-scrape', {
      body: { url, options },
    });
    if (error) return { success: false, error: error.message };
    return data;
  },

  /** Prospecting searches are authorized and charged by the edge function. */
  async searchProspects(
    query: string,
    workspaceId: string,
    options?: SearchOptions,
    requestId: string = safeRandomId(),
  ): Promise<FirecrawlResponse> {
    if (!workspaceId) return { success: false, error: 'Selecione um espaço de trabalho.' };
    const { data, error } = await supabase.functions.invoke('firecrawl-search', {
      body: {
        query,
        options,
        workspace_id: workspaceId,
        purpose: 'prospecting',
        request_id: requestId,
      },
    });
    if (error) return { success: false, error: error.message };
    return data;
  },

  async map(url: string, options?: MapOptions): Promise<FirecrawlResponse> {
    const { data, error } = await supabase.functions.invoke('firecrawl-map', {
      body: { url, options },
    });
    if (error) return { success: false, error: error.message };
    return data;
  },

  async crawl(url: string, options?: CrawlOptions): Promise<FirecrawlResponse> {
    const { data, error } = await supabase.functions.invoke('firecrawl-crawl', {
      body: { url, options },
    });
    if (error) return { success: false, error: error.message };
    return data;
  },
};
