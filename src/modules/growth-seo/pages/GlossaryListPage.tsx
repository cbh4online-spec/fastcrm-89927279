import { normalizeSearchTerm } from "@/lib/search/normalize";
import { useEffect, useState } from 'react';
import { Link } from '@/lib/router-compat';
import { SEOPublicLayout } from '../components/layout/SEOPublicLayout';
import { SEOHead } from '../components/seo/SEOHead';
import { Breadcrumbs } from '../components/seo/Breadcrumbs';
import { EntityFilters } from '../components/shared/EntityFilters';
import { Pagination } from '../components/shared/Pagination';
import { CTASection } from '../components/pages/shared/CTASection';
import { useSEOEntitiesList } from '../hooks/useSEOEntity';
import { useTracking } from '../hooks/useTracking';
import { PageSkeleton } from '../components/shared/PageSkeleton';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowRight, Loader2 } from 'lucide-react';
import { getPublicBaseUrl } from '@/utils/getPublicDomain';

const ITEMS_PER_PAGE = 24;
const SEARCH_LIMIT = 1000;

// Group terms by first letter
function groupByLetter(entities: Array<{ title: string; slug: string; tldr?: string | null | undefined; meta_description?: string | null | undefined }>) {
  return entities.reduce((acc, entity) => {
    const letter = entity.title.charAt(0).toUpperCase();
    if (!acc[letter]) {
      acc[letter] = [];
    }
    acc[letter].push(entity);
    return acc;
  }, {} as Record<string, typeof entities>);
}

export default function GlossaryListPage() {
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const { trackPageView } = useTracking();

  const isSearching = searchQuery.length > 0;

  // When searching, load all terms; otherwise paginate normally
  const { data, isLoading } = useSEOEntitiesList('glossary', {
    limit: isSearching ? SEARCH_LIMIT : ITEMS_PER_PAGE,
    offset: isSearching ? 0 : (page - 1) * ITEMS_PER_PAGE,
  });

  useEffect(() => {
    trackPageView({
      page_type: 'glossary',
      intent: 'informational',
    });
  }, []);

  // Reset to page 1 when searching
  useEffect(() => {
    if (isSearching) setPage(1);
  }, [searchQuery]);

  const totalPages = isSearching ? 1 : (data?.total ? Math.ceil(data.total / ITEMS_PER_PAGE) : 1);

  // Filter and group entities
  const filteredEntities = data?.entities?.filter(entity =>
    entity.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(searchQuery)) ||
    entity.tldr?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(searchQuery)) ||
    entity.meta_description?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(searchQuery))
  ) || [];
  const groupedEntities = groupByLetter(filteredEntities);
  const letters = Object.keys(groupedEntities).sort();

  if (isLoading && !data) {
    return (
      <SEOPublicLayout>
        <PageSkeleton variant="list" />
      </SEOPublicLayout>
    );
  }

  return (
    <SEOPublicLayout>
      <SEOHead
        title="Glossário de CRM - Termos e Definições"
        description="Descubra o significado de termos de CRM, vendas e marketing. Guia completo de A a Z com explicações claras e exemplos práticos."
        canonicalUrl={`${getPublicBaseUrl()}/glossary`}
      />
      
      <div className="container py-8">
        <Breadcrumbs
          items={[
            { name: 'Início', url: '/' },
            { name: 'Glossário', url: '/glossary' },
          ]}
        />

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Glossário de CRM</h1>
          <p className="text-muted-foreground text-lg">
            Termos e definições essenciais para dominar CRM, vendas e marketing.
          </p>
        </div>

        <EntityFilters
          onSearch={setSearchQuery}
          showIntentFilter={false}
          placeholder="Pesquisar termos..."
        />

        {/* Loading indicator for page transitions */}
        {isLoading && data && (
          <div className="flex items-center justify-center gap-2 py-4 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">A carregar...</span>
          </div>
        )}

        {/* Alphabet Navigation */}
        {letters.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            {letters.map(letter => (
              <a
                key={letter}
                href={`#letter-${letter}`}
                className="w-8 h-8 rounded-xs bg-muted hover:bg-primary hover:text-primary-foreground flex items-center justify-center text-sm font-medium transition-colors"
              >
                {letter}
              </a>
            ))}
          </div>
        )}

        {/* Terms by Letter */}
        <div className="space-y-8">
          {letters.map(letter => (
            <section key={letter} id={`letter-${letter}`} className="scroll-mt-24">
              <h2 className="text-2xl font-bold mb-4 border-b pb-2">{letter}</h2>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {groupedEntities[letter]!.map(entity => (
                  <Card key={entity.slug} className="group hover:shadow-xs transition-shadow">
                    <CardContent className="p-4">
                      <Link
                        to={`/glossary/${entity.slug}`}
                        className="block"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium group-hover:text-primary transition-colors">
                            {entity.title}
                          </span>
                          <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                        </div>
                        {(entity.tldr || entity.meta_description) && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {entity.tldr || entity.meta_description}
                          </p>
                        )}
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>

        {filteredEntities.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Nenhum termo encontrado.</p>
          </div>
        )}

        {!isSearching && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        )}

        <div className="mt-16">
          <CTASection variant="footer" pageType="glossary" />
        </div>
      </div>
    </SEOPublicLayout>
  );
}
