CREATE OR REPLACE FUNCTION public.product_catalog_read(
  p_workspace_id uuid, p_filters jsonb DEFAULT '{}'::jsonb,
  p_mode text DEFAULT 'page', p_offset integer DEFAULT 0, p_limit integer DEFAULT 25,
  p_can_view_cost boolean DEFAULT true
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $$
DECLARE result jsonb; where_sql text; order_sql text; total_count bigint; page_items jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT (p_workspace_id IN (SELECT public.get_user_workspace_ids()) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Sem acesso ao catálogo deste workspace' USING ERRCODE = '42501';
  END IF;
  IF p_mode IS NULL OR p_offset IS NULL OR p_limit IS NULL OR p_filters IS NULL OR p_can_view_cost IS NULL
    OR p_mode NOT IN ('page', 'ids', 'summary', 'facets') OR p_offset < 0 OR p_limit < 1 OR p_limit > 500
    OR jsonb_typeof(p_filters) <> 'object' OR octet_length(p_filters::text)>8192 THEN
    RAISE EXCEPTION 'Pedido de catálogo inválido' USING ERRCODE = '22023';
  END IF;
  IF p_filters ? 'searchWords' THEN
    IF jsonb_typeof(p_filters->'searchWords') <> 'array' THEN
      RAISE EXCEPTION 'Pesquisa de catálogo inválida' USING ERRCODE = '22023';
    END IF;
    IF jsonb_array_length(p_filters->'searchWords')>8 OR EXISTS (SELECT 1 FROM jsonb_array_elements_text(p_filters->'searchWords') w WHERE length(w)>128) THEN
      RAISE EXCEPTION 'Pesquisa de catálogo demasiado longa' USING ERRCODE = '22023';
    END IF;
  END IF;
  IF p_mode = 'facets' THEN
    RETURN jsonb_build_object(
      'categories', COALESCE((SELECT jsonb_agg(category ORDER BY category) FROM (SELECT DISTINCT category FROM public.products WHERE workspace_id=p_workspace_id AND NULLIF(category,'') IS NOT NULL) c), '[]'::jsonb),
      'tags', COALESCE((SELECT jsonb_agg(tag ORDER BY tag) FROM (SELECT DISTINCT tag FROM public.product_tags WHERE workspace_id=p_workspace_id) t), '[]'::jsonb)
    );
  END IF;
  -- Default listings use the existing ordered index, not a whole-catalogue join.
  IF p_mode IN ('page','ids') AND COALESCE(p_filters->>'smart','')=''
    AND NOT p_filters ? 'tag' AND COALESCE(p_filters->>'quick','all') <> 'no_image' THEN
    where_sql := ' WHERE p.workspace_id=$1';
    IF COALESCE(p_filters->>'status','all')<>'all' THEN where_sql:=where_sql||' AND p.status=$2->>''status'''; END IF;
    IF COALESCE(p_filters->>'productType','all')<>'all' THEN where_sql:=where_sql||' AND p.product_type=$2->>''productType'''; END IF;
    IF COALESCE(p_filters->>'category','all')<>'all' THEN where_sql:=where_sql||' AND p.category=$2->>''category'''; END IF;
    IF COALESCE(p_filters->>'billingType','all')<>'all' THEN where_sql:=where_sql||' AND p.billing_type=$2->>''billingType'''; END IF;
    IF p_filters ? 'storePublished' THEN where_sql:=where_sql||' AND p.store_published=($2->>''storePublished'')::boolean'; END IF;
    IF jsonb_array_length(COALESCE(p_filters->'searchWords','[]'::jsonb))>0 THEN
      where_sql:=where_sql||' AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text($2->''searchWords'') w WHERE strpos(lower(public.unaccent(concat_ws('' '',p.name,p.sku,p.category))),w)=0)';
    END IF;
    where_sql:=where_sql||CASE COALESCE(p_filters->>'quick','all')
      WHEN 'active' THEN ' AND p.status<>''archived'''
      WHEN 'archived' THEN ' AND p.status=''archived'''
      WHEN 'store' THEN ' AND COALESCE(p.store_published,false)'
      WHEN 'no_stock' THEN ' AND p.total_units IS NOT NULL AND p.total_units<=0'
      WHEN 'low_stock' THEN ' AND p.total_units>0 AND p.total_units<5'
      WHEN 'no_price' THEN ' AND COALESCE(p.base_price,0)<=0' ELSE '' END;
    order_sql:=CASE p_filters->>'sortBy' WHEN 'name' THEN 'p.name' WHEN 'base_price' THEN 'p.base_price' ELSE 'p.updated_at' END
      || CASE WHEN p_filters->>'sortDirection'='asc' THEN ' ASC' ELSE ' DESC' END || ',p.id ASC';
    EXECUTE 'SELECT count(*) FROM public.products p'||where_sql INTO total_count USING p_workspace_id,p_filters;
    IF p_mode='ids' THEN
      EXECUTE 'SELECT COALESCE(jsonb_agg(jsonb_build_object(''id'',page.id)),''[]''::jsonb) FROM (SELECT p.id FROM public.products p'||where_sql||' ORDER BY '||order_sql||' LIMIT $3 OFFSET $4) page'
        INTO page_items USING p_workspace_id,p_filters,p_limit,p_offset;
    ELSE
      EXECUTE 'SELECT COALESCE(jsonb_agg(to_jsonb(page)||jsonb_build_object(''product_images'',COALESCE((SELECT jsonb_agg(jsonb_build_object(''url'',pi.url)) FROM public.product_images pi WHERE pi.workspace_id=$1 AND pi.product_id=page.id),''[]''::jsonb))),''[]''::jsonb) FROM (SELECT p.* FROM public.products p'||where_sql||' ORDER BY '||order_sql||' LIMIT $3 OFFSET $4) page'
        INTO page_items USING p_workspace_id,p_filters,p_limit,p_offset;
    END IF;
    RETURN jsonb_build_object('total',total_count,'items',page_items);
  END IF;
  WITH image_ids AS MATERIALIZED (
    SELECT DISTINCT product_id FROM public.product_images WHERE workspace_id=p_workspace_id
  ), research_ids AS MATERIALIZED (
    SELECT DISTINCT product_id FROM public.product_market_research WHERE workspace_id=p_workspace_id AND research_date >= now()-interval '30 days'
  ), base AS NOT MATERIALIZED (
    SELECT p.id, p.name, p.sku, p.category, p.status, p.updated_at,
      p.product_type, p.billing_type, p.store_published, p.total_units,
      p.base_price, p.direct_cost, p.ai_commerce_gate_blocked,
      CASE WHEN COALESCE(p.short_description,'')='' THEN '' ELSE 'present' END AS short_description,
      CASE WHEN COALESCE(p.commercial_description,'')='' THEN '' ELSE 'present' END AS commercial_description,
      COALESCE(cardinality(p.images),0)>0 OR i.product_id IS NOT NULL AS has_image,
      r.product_id IS NOT NULL AS has_research,
      CASE WHEN p.tax_included AND COALESCE(p.tax_rate_estimate_pct,23)>0
        THEN COALESCE(p.base_price,0)/(1+COALESCE(p.tax_rate_estimate_pct,23)/100) ELSE COALESCE(p.base_price,0) END AS net_price
    FROM public.products p
    LEFT JOIN image_ids i ON i.product_id=p.id
    LEFT JOIN research_ids r ON r.product_id=p.id
    WHERE p.workspace_id=p_workspace_id
      AND (COALESCE(p_filters->>'status','all')='all' OR p.status=p_filters->>'status')
      AND (COALESCE(p_filters->>'productType','all')='all' OR p.product_type=p_filters->>'productType')
      AND (COALESCE(p_filters->>'category','all')='all' OR p.category=p_filters->>'category')
      AND (COALESCE(p_filters->>'billingType','all')='all' OR p.billing_type=p_filters->>'billingType')
      AND (NOT p_filters ? 'storePublished' OR p.store_published=(p_filters->>'storePublished')::boolean)
      AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements_text(COALESCE(p_filters->'searchWords','[]'::jsonb)) w
        WHERE strpos(lower(public.unaccent(concat_ws(' ',p.name,p.sku,p.category))),w)=0
      )
  ), annotated AS MATERIALIZED (
    SELECT b.*, CASE WHEN net_price<>0 AND COALESCE(direct_cost,0)>0 THEN (net_price-direct_cost)/net_price*100 END AS margin_pct,
      COALESCE(base_price,0)<=0 OR NOT has_image OR NULLIF(btrim(sku),'') IS NULL OR COALESCE(ai_commerce_gate_blocked,false)
      OR (p_can_view_cost AND (COALESCE(direct_cost,0)<=0 OR (net_price>0 AND direct_cost>net_price)))
      OR (NULLIF(btrim(sku),'') IS NOT NULL AND NOT has_research) AS pending_update
    FROM base b
  ), filtered AS MATERIALIZED (
    SELECT a.* FROM annotated a WHERE
      CASE COALESCE(p_filters->>'smart','')
        WHEN 'smart_recent' THEN updated_at >= now()-interval '7 days'
        WHEN 'smart_high_price' THEN COALESCE(base_price,0)>100
        WHEN 'smart_low_price' THEN COALESCE(base_price,0)<50
        WHEN 'smart_invalid_sku' THEN sku IS NOT NULL AND (sku ~ '<[^>]+>' OR btrim(sku) ~ '^\d+[\s.,]*[a-zA-Zµ°]{1,5}$' OR cardinality(regexp_split_to_array(sku,'\s+'))>3 OR sku ~* '^(Impermeável|Ethernet|Iluminação|Compatible|Resolução|BaseT)')
        WHEN 'smart_no_price' THEN COALESCE(base_price,0)=0
        WHEN 'smart_no_cost' THEN COALESCE(direct_cost,0)=0
        WHEN 'smart_negative_margin' THEN net_price>0 AND direct_cost>net_price
        WHEN 'smart_low_margin' THEN margin_pct>0 AND margin_pct<15
        WHEN 'smart_pending_update' THEN pending_update
        WHEN 'smart_no_image' THEN NOT has_image
        WHEN 'smart_no_sku' THEN NULLIF(btrim(sku),'') IS NULL
        WHEN 'smart_no_category' THEN NULLIF(btrim(category),'') IS NULL
        WHEN 'smart_no_description' THEN COALESCE(short_description,'')='' AND COALESCE(commercial_description,'')=''
        ELSE true END
      AND (NOT p_filters ? 'tag' OR EXISTS (SELECT 1 FROM public.product_tags t WHERE t.workspace_id=p_workspace_id AND t.product_id=a.id AND t.tag=p_filters->>'tag'))
      AND CASE COALESCE(p_filters->>'quick','all')
        WHEN 'active' THEN status<>'archived'
        WHEN 'archived' THEN status='archived'
        WHEN 'store' THEN COALESCE(store_published,false)
        WHEN 'no_stock' THEN total_units IS NOT NULL AND total_units<=0
        WHEN 'low_stock' THEN total_units>0 AND total_units<5
        WHEN 'no_image' THEN NOT has_image
        WHEN 'no_price' THEN COALESCE(base_price,0)<=0
        ELSE true END
  ), page AS (
    SELECT * FROM filtered ORDER BY
      CASE WHEN p_filters->>'sortBy'='name' AND p_filters->>'sortDirection'='asc' THEN name END ASC,
      CASE WHEN p_filters->>'sortBy'='name' AND COALESCE(p_filters->>'sortDirection','desc')='desc' THEN name END DESC,
      CASE WHEN p_filters->>'sortBy'='base_price' AND p_filters->>'sortDirection'='asc' THEN base_price END ASC,
      CASE WHEN p_filters->>'sortBy'='base_price' AND COALESCE(p_filters->>'sortDirection','desc')='desc' THEN base_price END DESC,
      CASE WHEN COALESCE(p_filters->>'sortBy','updated_at') NOT IN ('name','base_price') AND p_filters->>'sortDirection'='asc' THEN updated_at END ASC,
      CASE WHEN COALESCE(p_filters->>'sortBy','updated_at') NOT IN ('name','base_price') AND COALESCE(p_filters->>'sortDirection','desc')='desc' THEN updated_at END DESC,
      id ASC LIMIT p_limit OFFSET p_offset
  )
  SELECT CASE WHEN p_mode='summary' THEN jsonb_build_object(
    'indicators', (SELECT jsonb_build_object('total',count(*),'noPrice',count(*) FILTER (WHERE COALESCE(base_price,0)=0),'noCost',count(*) FILTER (WHERE COALESCE(direct_cost,0)=0),
      'negativeMargin',count(*) FILTER (WHERE direct_cost>base_price),'lowMargin',count(*) FILTER (WHERE base_price>0 AND direct_cost<>0 AND (base_price-direct_cost)/base_price*100>0 AND (base_price-direct_cost)/base_price*100<15),
      'noImage',count(*) FILTER (WHERE NOT has_image),'pendingUpdate',count(*) FILTER (WHERE pending_update)) FROM annotated),
    'stats', (SELECT jsonb_build_object('total',count(*),'totalValue',COALESCE(sum(base_price),0),
      'avgMargin',COALESCE((sum(base_price) FILTER (WHERE base_price>0 AND direct_cost<>0)-sum(direct_cost) FILTER (WHERE base_price>0 AND direct_cost<>0))/NULLIF(sum(base_price) FILTER (WHERE base_price>0 AND direct_cost<>0),0)*100,0),
      'withPrice',count(*) FILTER (WHERE base_price>0),'withCostCount',count(*) FILTER (WHERE direct_cost>0),'withImage',count(*) FILTER (WHERE has_image),'withCategory',count(*) FILTER (WHERE NULLIF(btrim(category),'') IS NOT NULL),
      'healthScore',COALESCE(round((count(*) FILTER (WHERE base_price>0)*25.0+count(*) FILTER (WHERE direct_cost>0)*25.0+count(*) FILTER (WHERE has_image)*20.0+count(*) FILTER (WHERE NULLIF(btrim(category),'') IS NOT NULL)*15.0+count(*) FILTER (WHERE NULLIF(btrim(sku),'') IS NOT NULL)*15.0)/NULLIF(count(*),0)),0),
      'byCategory',COALESCE((SELECT jsonb_agg(c) FROM (SELECT COALESCE(NULLIF(btrim(category),''),'Sem categoria') AS name,count(*) AS value FROM annotated GROUP BY 1 ORDER BY count(*) DESC,1 LIMIT 8) c),'[]'::jsonb),
      'topMargin',COALESCE((SELECT jsonb_agg(m) FROM (SELECT CASE WHEN length(name)>25 THEN left(name,25)||'…' ELSE name END AS name,round((base_price-direct_cost)/base_price*100) AS margin FROM annotated WHERE base_price>0 AND direct_cost<>0 ORDER BY margin DESC,id LIMIT 10) m),'[]'::jsonb)) FROM annotated)
  ) ELSE jsonb_build_object('total',(SELECT count(*) FROM filtered),'items',COALESCE((SELECT jsonb_agg(
    CASE WHEN p_mode='ids' THEN jsonb_build_object('id',page.id)
    ELSE (SELECT to_jsonb(full_product) FROM public.products full_product WHERE full_product.workspace_id=p_workspace_id AND full_product.id=page.id) || jsonb_build_object('product_images',COALESCE((SELECT jsonb_agg(jsonb_build_object('url',pi.url)) FROM public.product_images pi WHERE pi.workspace_id=p_workspace_id AND pi.product_id=page.id),'[]'::jsonb)) END
  ) FROM page),'[]'::jsonb)) END INTO result;
  RETURN result;
END $$;

