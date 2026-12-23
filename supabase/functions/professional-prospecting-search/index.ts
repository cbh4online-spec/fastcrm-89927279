
import { firecrawlFetch } from "../_shared/firecrawlV2Compat.ts";
import {
  beginSearch, getSearchContext, prospectingCorsHeaders, searchJson,
  settleSearch, type SearchContext,
} from "../_shared/prospectingSearchGuard.ts";

interface Profile {
  profileUrl: string;
  profileName: string;
  profileBio: string | null;
  source: string;
  sourceTitle: string;
  platform: "instagram" | "facebook";
}

// PT to EN profession translations for bilingual search
const professionTranslations: Record<string, string[]> = {
  "fisioterapeuta": ["physiotherapist", "physio", "physical therapist", "physical therapy"],
  "dentista": ["dentist", "dental clinic"],
  "médico dentista": ["dentist", "dental surgeon"],
  "medico dentista": ["dentist", "dental surgeon"],
  "cabeleireiro": ["hairdresser", "hair stylist", "barber"],
  "cabeleireira": ["hairdresser", "hair stylist"],
  "esteticista": ["esthetician", "beauty therapist", "skincare"],
  "nutricionista": ["nutritionist", "dietitian", "nutrition"],
  "psicólogo": ["psychologist", "therapist", "psychology"],
  "psicologo": ["psychologist", "therapist", "psychology"],
  "personal trainer": ["personal trainer", "fitness coach", "gym trainer"],
  "massagista": ["massage therapist", "masseuse"],
  "fotógrafo": ["photographer", "photography"],
  "fotografo": ["photographer", "photography"],
  "advogado": ["lawyer", "attorney"],
  "arquiteto": ["architect"],
  "maquilhador": ["makeup artist", "MUA"],
  "maquilhadora": ["makeup artist", "MUA"],
  "médico": ["doctor", "physician"],
  "medico": ["doctor", "physician"],
  "enfermeiro": ["nurse", "nursing"],
  "enfermeira": ["nurse", "nursing"],
  "osteopata": ["osteopath", "osteopathy"],
  "podologista": ["podiatrist", "podology"],
  "terapeuta da fala": ["speech therapist", "speech therapy"],
  "veterinário": ["veterinarian", "vet"],
  "veterinario": ["veterinarian", "vet"],
  "contabilista": ["accountant", "accounting"],
  "designer": ["designer", "design"],
  "coach": ["coach", "coaching", "life coach"],
};

// Get English translations for a profession
function getEnglishTranslations(profession: string): string[] {
  const lower = profession.toLowerCase();
  for (const [key, translations] of Object.entries(professionTranslations)) {
    if (lower.includes(key) || key.includes(lower)) {
      return translations;
    }
  }
  return [];
}

// Generate Instagram search queries
function generateInstagramQueries(profession: string, location: string | null, keywords: string | null): string[] {
  const queries: string[] = [];
  const professionLower = profession.toLowerCase();
  
  // Map common professions to variations and related terms
  const professionVariations: Record<string, string[]> = {
    "médico dentista": ["dentista", "odontologista", "médico dentista", "cirurgião dentista", "dental"],
    "medico dentista": ["dentista", "odontologista", "médico dentista", "cirurgião dentista", "dental"],
    "dentista": ["dentista", "odontologista", "médico dentista", "cirurgião dentista"],
    "cabeleireiro": ["cabeleireiro", "cabeleireira", "hairstylist", "hair stylist", "cabelo"],
    "cabeleireira": ["cabeleireira", "cabeleireiro", "hairstylist", "hair stylist", "cabelo"],
    "esteticista": ["esteticista", "estética", "beauty", "beleza", "skin care"],
    "médico": ["médico", "dr.", "dra.", "doctor", "medicina"],
    "advogado": ["advogado", "advogada", "lawyer", "jurídico", "direito"],
    "arquiteto": ["arquiteto", "arquiteta", "architect", "arquitetura"],
    "personal trainer": ["personal trainer", "personal", "fitness", "gym", "treino"],
    "nutricionista": ["nutricionista", "nutrição", "nutri", "nutrition"],
    "psicólogo": ["psicólogo", "psicóloga", "psicologo", "psicologa", "psicologia", "terapeuta"],
    "fisioterapeuta": ["fisioterapeuta", "fisioterapia", "physio", "reabilitação"],
    "massagista": ["massagista", "massagem", "massage", "spa", "terapeuta"],
    "maquilhador": ["maquilhador", "maquilhadora", "makeup artist", "maquilhagem", "makeup"],
    "fotógrafo": ["fotógrafo", "fotógrafa", "photographer", "fotografia", "photo"],
  };

  // Get variations for the profession
  let variations = [profession];
  for (const [key, vals] of Object.entries(professionVariations)) {
    if (professionLower.includes(key) || key.includes(professionLower)) {
      variations = [...new Set([...variations, ...vals])];
      break;
    }
  }

  const englishTerms = getEnglishTranslations(profession);
  const locationStr = location || "";
  const hasLocation = !!locationStr;
  const locationParts = hasLocation ? [locationStr, "Portugal"] : ["Portugal"];
  
  // Strategy 1: Direct Instagram site search with profession (PT)
  for (const variant of variations.slice(0, 3)) {
    queries.push(`site:instagram.com "${variant}" ${locationParts.join(" ")}`);
  }
  
  // Strategy 2: Search for professionals with Instagram mentions (PT)
  queries.push(`"${profession}" instagram ${locationParts.join(" ")}`);
  
  // Strategy 3: Search with keywords if provided
  if (keywords) {
    queries.push(`site:instagram.com "${profession}" ${keywords} ${locationStr}`);
    queries.push(`"${profession}" "${keywords}" instagram ${locationStr}`);
  }
  
  // Strategy 4: Bio-style searches
  for (const variant of variations.slice(0, 2)) {
    queries.push(`site:instagram.com "${variant}" "📍" ${locationStr || "Portugal"}`);
    queries.push(`site:instagram.com "${variant}" clínica ${locationStr || ""}`);
  }

  // Strategy 5: Directory/listing searches (PT)
  queries.push(`melhores ${profession} instagram ${locationStr || "Portugal"}`);
  queries.push(`"${profession}" perfil instagram ${locationStr || ""}`);
  
  // Strategy 6: Hashtag searches
  const hashtagBase = professionLower.replace(/\s+/g, "");
  queries.push(`site:instagram.com #${hashtagBase} ${locationStr || ""}`);
  
  // Strategy 7: English queries for international results (no country restriction)
  if (englishTerms.length > 0) {
    queries.push(`site:instagram.com "${englishTerms[0]}" ${locationStr || ""}`);
    if (englishTerms.length > 1) {
      queries.push(`site:instagram.com "${englishTerms[1]}" instagram`);
    }
    // English hashtag
    const enHashtag = englishTerms[0].replace(/\s+/g, "").toLowerCase();
    queries.push(`site:instagram.com #${enHashtag}`);
  }

  // Strategy 8: Without "Portugal" for broader results
  if (!hasLocation) {
    queries.push(`site:instagram.com "${profession}"`);
  }

  // Return unique queries (max 10)
  return [...new Set(queries)].slice(0, 10);
}

// Generate Facebook search queries
function generateFacebookQueries(profession: string, location: string | null, keywords: string | null): string[] {
  const queries: string[] = [];
  const locationStr = location || "Portugal";
  const englishTerms = getEnglishTranslations(profession);
  
  // Facebook business pages (PT)
  queries.push(`site:facebook.com "${profession}" ${locationStr}`);
  queries.push(`site:facebook.com/pages "${profession}" ${locationStr}`);
  queries.push(`site:facebook.com "${profession}" clínica ${locationStr}`);
  queries.push(`site:facebook.com "${profession}" consultório ${locationStr}`);
  
  // With keywords if available
  if (keywords) {
    queries.push(`site:facebook.com "${profession}" ${keywords} ${locationStr}`);
  }
  
  // Professional services
  queries.push(`site:facebook.com "dr." "${profession}" ${locationStr}`);
  queries.push(`site:facebook.com "dra." "${profession}" ${locationStr}`);
  
  // English queries for international reach
  if (englishTerms.length > 0) {
    queries.push(`site:facebook.com "${englishTerms[0]}" ${location || ""}`);
    if (englishTerms.length > 1) {
      queries.push(`site:facebook.com "${englishTerms[1]}"`);
    }
  }
  
  return [...new Set(queries)].slice(0, 6);
}

// Extract Instagram profiles from search results
function extractInstagramProfiles(results: any[], seenUrls: Set<string>): Profile[] {
  const profiles: Profile[] = [];
  const skipUsernames = new Set(["p", "reel", "reels", "stories", "explore", "accounts", "direct", "tv", "about", "legal", "help", "privacy", "safety", "instagram"]);

  for (const result of results) {
    const url = result.url || "";
    const title = result.title || "";
    const description = result.description || "";
    const markdown = result.markdown || "";
    
    // Strategy 1: Direct Instagram profile URLs
    const directMatch = url.match(/instagram\.com\/([a-zA-Z0-9._]{1,30})\/?(?:\?|$)/);
    if (directMatch) {
      const username = directMatch[1].toLowerCase();
      if (!skipUsernames.has(username)) {
        const profileUrl = `https://www.instagram.com/${username}`;
        if (!seenUrls.has(profileUrl)) {
          seenUrls.add(profileUrl);
          profiles.push({
            profileUrl,
            profileName: username,
            profileBio: description || null,
            source: url,
            sourceTitle: title,
            platform: "instagram"
          });
        }
      }
    }
    
    // Strategy 2: Extract from content/markdown
    const content = `${markdown} ${description} ${title}`;
    const contentMatches = content.matchAll(/(?:instagram\.com\/|@)([a-zA-Z0-9._]{3,30})(?:\s|$|[,\.\!\?\)])/g);
    
    for (const match of contentMatches) {
      const username = match[1].toLowerCase();
      if (!skipUsernames.has(username) && !username.startsWith("p/") && !username.startsWith("reel")) {
        const profileUrl = `https://www.instagram.com/${username}`;
        if (!seenUrls.has(profileUrl)) {
          seenUrls.add(profileUrl);
          profiles.push({
            profileUrl,
            profileName: username,
            profileBio: null,
            source: url,
            sourceTitle: title,
            platform: "instagram"
          });
        }
      }
    }
  }

  return profiles;
}

// Clean Facebook page title by removing common suffixes
function cleanFacebookTitle(title: string): string {
  if (!title) return "";
  return title
    .replace(/\s*[-|–]\s*(Facebook|Página inicial|Homepage|Home|Page|Posts|Fotos|Photos|About|Sobre|Publicações|Vídeos|Videos).*$/i, "")
    .replace(/\s*[-|–]\s*होम पेज.*$/i, "") // Hindi suffix
    .replace(/\s*\|\s*Facebook$/i, "")
    .replace(/\s*-\s*Home$/i, "")
    .replace(/\s*·\s*Facebook$/i, "")
    .trim();
}

// Extract Facebook profiles from search results
function extractFacebookProfiles(results: any[], seenUrls: Set<string>): Profile[] {
  const profiles: Profile[] = [];
  const skipPaths = new Set([
    "groups", "events", "marketplace", "gaming", "watch", "help", "policies", 
    "login", "register", "recover", "privacy", "terms", "settings", "notifications",
    "messages", "friends", "photos", "videos", "about", "community", "ads", "business"
  ]);

  for (const result of results) {
    const url = result.url || "";
    const title = result.title || "";
    const description = result.description || "";
    
    // Match Facebook page URLs: facebook.com/PageName or facebook.com/pages/category/PageName
    // Also match profile URLs: facebook.com/profile.php?id=123
    
    // Strategy 1: Direct page URLs
    const pageMatch = url.match(/facebook\.com\/([a-zA-Z0-9._-]+)\/?(?:\?|$)/);
    if (pageMatch) {
      const pageName = pageMatch[1];
      if (!skipPaths.has(pageName.toLowerCase()) && !pageName.startsWith("pages")) {
        const profileUrl = `https://www.facebook.com/${pageName}`;
        if (!seenUrls.has(profileUrl)) {
          seenUrls.add(profileUrl);
          
          // Determine the display name - use title if pageName is numeric ID
          let displayName: string;
          const isNumericId = /^\d+$/.test(pageName);
          
          if (isNumericId && title) {
            // Use cleaned title for numeric IDs
            displayName = cleanFacebookTitle(title);
          } else {
            // Use page name from URL, formatting it nicely
            displayName = pageName.replace(/[.-]/g, " ");
          }
          
          profiles.push({
            profileUrl,
            profileName: displayName || pageName,
            profileBio: description || null,
            source: url,
            sourceTitle: title,
            platform: "facebook"
          });
        }
      }
    }
    
    // Strategy 2: Pages directory URLs
    const pagesMatch = url.match(/facebook\.com\/pages\/[^\/]+\/([a-zA-Z0-9._-]+)/);
    if (pagesMatch) {
      const pageName = pagesMatch[1];
      const profileUrl = `https://www.facebook.com/${pageName}`;
      if (!seenUrls.has(profileUrl)) {
        seenUrls.add(profileUrl);
        
        // For /pages/ URLs, prefer the title as name (usually has real page name)
        const isNumericId = /^\d+$/.test(pageName);
        const displayName = (isNumericId && title) 
          ? cleanFacebookTitle(title) 
          : pageName.replace(/-/g, " ");
        
        profiles.push({
          profileUrl,
          profileName: displayName || pageName,
          profileBio: description || null,
          source: url,
          sourceTitle: title,
          platform: "facebook"
        });
      }
    }
  }

  return profiles;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: prospectingCorsHeaders });
  }

  if (req.method !== "POST") {
    return searchJson({ success: false, error: "Método não permitido" }, 405);
  }

  let context: SearchContext | undefined;
  let operationId: string | undefined;
  let settled = false;
  let searchId: string | undefined;

  try {
    const { profession, location, keywords, workspaceId, userId, platforms = ["instagram"], request_id } = await req.json();

    if (typeof profession !== "string" || !profession.trim() || profession.length > 100 ||
        (location != null && (typeof location !== "string" || location.length > 100)) ||
        (keywords != null && (typeof keywords !== "string" || keywords.length > 200)) ||
        !Array.isArray(platforms) || platforms.length < 1 || platforms.length > 2 ||
        platforms.some((p) => p !== "instagram" && p !== "facebook")) {
      return searchJson({ success: false, error: "Parâmetros de pesquisa inválidos" }, 400);
    }

    const auth = await getSearchContext(req, workspaceId);
    if (auth.error) return auth.error;
    context = auth.context!;
    if (userId && userId !== context.userId) return searchJson({ success: false, error: "Utilizador inválido" }, 403);

    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    if (!FIRECRAWL_API_KEY) {
      return searchJson({ success: false, error: "Firecrawl não configurado" }, 503);
    }

    const started = await beginSearch(context, "prospecting_professional_search", request_id);
    if (started.error) return started.error;
    if (started.reservation?.status === "completed") return searchJson(started.reservation.response);
    operationId = started.reservation?.operation_id;
    if (!operationId) return searchJson({ success: false, error: "Reserva de créditos inválida" }, 503);
    const supabase = context.adminClient;

    // Create search record with platforms
    const { data: search, error: searchError } = await supabase
      .from("professional_prospecting_searches")
      .insert({
        workspace_id: workspaceId,
        created_by: context.userId,
        profession: profession.trim(),
        location,
        keywords: keywords ? keywords.split(",").map((k: string) => k.trim()) : null,
        search_type: "web",
        status: "processing",
        platforms: platforms
      })
      .select()
      .single();

    if (searchError) {
      console.error("[PROSPECTING] SEARCH_RECORD_FAILED", searchError);
      return searchJson({ success: false, error: "Não foi possível iniciar a pesquisa" }, 503);
    }
    searchId = search.id;

    // Generate search queries per platform
    const allQueries: Array<{query: string, platform: "instagram" | "facebook"}> = [];
    
    if (platforms.includes("instagram")) {
      generateInstagramQueries(profession, location, keywords)
        .forEach(q => allQueries.push({query: q, platform: "instagram"}));
    }
    
    if (platforms.includes("facebook")) {
      generateFacebookQueries(profession, location, keywords)
        .forEach(q => allQueries.push({query: q, platform: "facebook"}));
    }

    const allProfiles: Profile[] = [];
    const seenUrls = new Set<string>();
    let totalResults = 0;
    let successfulQueries = 0;
    let queriesExecuted = 0;
    const queriesToRun = allQueries.slice(0, 12);

    // Bound provider work per paid search and execute at most three in parallel.
    const batchSize = 3;
    for (let i = 0; i < queriesToRun.length && allProfiles.length < 50; i += batchSize) {
      const batch = queriesToRun.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async ({query, platform}) => {
        try {
          queriesExecuted += 1;
          
          // Determine if this is an English/international query
          const isEnglishQuery = getEnglishTranslations(profession).some(t => query.toLowerCase().includes(t.toLowerCase()));
          const searchLang = isEnglishQuery ? "en" : "pt";
          const searchCountry = isEnglishQuery ? undefined : "PT";
          
          const searchBody: any = {
            query,
            limit: 15,
            lang: searchLang,
            scrapeOptions: {
              formats: ["markdown"]
            }
          };
          if (searchCountry) searchBody.country = searchCountry;
          
          const response = await firecrawlFetch("/search", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(searchBody),
          });

          if (!response.ok) {
            console.error(`Query failed: ${query}`, response.status);
            return { results: [], platform };
          }

          const data = await response.json();
          if (data.success === false || !Array.isArray(data.data)) return { results: [], platform };
          successfulQueries += 1;
          return { results: data.data, platform };
        } catch (err) {
          console.error(`Query error: ${query}`, err);
          return { results: [], platform };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      
      for (const {results, platform} of batchResults) {
        totalResults += results.length;
        
        // Extract profiles based on platform
        if (platform === "instagram") {
          const newProfiles = extractInstagramProfiles(results, seenUrls);
          allProfiles.push(...newProfiles);
        } else if (platform === "facebook") {
          const newProfiles = extractFacebookProfiles(results, seenUrls);
          allProfiles.push(...newProfiles);
        }
        
        if (allProfiles.length >= 50) break;
      }
    }

    if (successfulQueries === 0) {
      return searchJson({ success: false, error: "Pesquisa externa indisponível" }, 502);
    }

    console.log(`Total search results: ${totalResults}, Profiles extracted: ${allProfiles.length}`);

    // Limit to 50 profiles
    const candidateProfiles = allProfiles.slice(0, 50);

    // Filter out profiles already existing in this workspace (converted, rejected, or analyzed)
    const { data: existingProfiles, error: existingError } = await supabase
      .from("professional_prospecting_profiles")
      .select("profile_url, status")
      .eq("workspace_id", workspaceId)
      .in("status", ["converted", "rejected", "analyzed"]);
    if (existingError) throw existingError;

    const existingUrls = new Set(
      (existingProfiles || []).map((p: any) => p.profile_url)
    );

    const finalProfiles = candidateProfiles.filter((p: Profile) => !existingUrls.has(p.profileUrl));
    const filteredCount = candidateProfiles.length - finalProfiles.length;

    console.log(`[PROSPECTING] Search completed: id=${search.id}, results=${finalProfiles.length}, filtered=${filteredCount}`);

    // Update search record with results count
    const { error: updateError } = await supabase
      .from("professional_prospecting_searches")
      .update({ 
        status: "completed", 
        results_count: finalProfiles.length,
        completed_at: new Date().toISOString()
      })
      .eq("id", search.id);
    if (updateError) throw updateError;

    const result = {
        success: true,
        searchId: search.id,
        profiles: finalProfiles,
        count: finalProfiles.length,
        filteredCount,
        queriesExecuted,
        platforms,
        usage: {
          searches: started.reservation?.usage,
          limit: started.reservation?.limit,
        }
      };
    settled = await settleSearch(context, operationId, true, result);
    if (!settled) return searchJson({ success: false, error: "Não foi possível confirmar a pesquisa" }, 503);
    return searchJson(result);

  } catch (error) {
    console.error("[PROSPECTING] SEARCH_FAILED", error);
    return searchJson({ success: false, error: "Não foi possível concluir a pesquisa" }, 500);
  } finally {
    if (context && operationId && !settled) {
      if (searchId) {
        await context.adminClient.from("professional_prospecting_searches")
          .update({ status: "failed", error_message: "Pesquisa não concluída", completed_at: new Date().toISOString() })
          .eq("id", searchId).eq("workspace_id", context.workspaceId);
      }
      await settleSearch(context, operationId, false);
    }
  }
});
