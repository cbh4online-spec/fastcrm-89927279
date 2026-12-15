# Product catalogue reads

- The Products listing uses `useProductCatalog` → SECURITY INVOKER `product_catalog_read` for bounded pages, full totals, facets and smart filters; `catalogRead.ts` loads full rows only for an explicit export/select-all. Keep every key under `['products', workspaceId]`, retain image-relation fallback and selected products across pages, and never derive catalogue counters from page rows, because the Ajax catalogue exceeds the API row cap.
- The legacy `useProducts` full-list consumers outside this listing remain unchanged; do not silently cap exports or replace cross-page bulk targets with the current page.
- Catalogue aggregates materialize only scalar fields; full product rows and image URLs are hydrated after pagination. Background refreshes keep loaded rows visible, and summaries start after the first page, so catalogue updates cannot blank the list or compete with its initial read.
