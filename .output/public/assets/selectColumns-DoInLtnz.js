var e=`
  id, workspace_id, name, email, phone, source, status, tags,
  icp_fit_score, icp_summary, icp_reasons, icp_score_status, call_worthy,
  created_at, updated_at, last_contact_at,
  ai_temperature, lead_score, ai_next_action, ai_next_action_type,
  ai_insight, ai_lead_type, estimated_value, conversion_probability,
  ai_analyzed_at, assigned_to, automation_active, company_name,
  address, address_number, address_floor, city, county, parish, region,
  postal_code, country, tax_id,
  website, business_category, cae_description, capital_social,
  legal_nature, external_email, external_username, linkedin_url,
  facebook_url, instagram_url, twitter_url, fax, company_status,
  services, cae_codes, lead_type, avatar_url, notes,
  instagram_followers_count, instagram_following_count, instagram_posts_count,
  instagram_bio, instagram_external_url, instagram_category, instagram_is_verified,
  instagram_is_business, instagram_enriched_at, inferred_type, inferred_profession,
  inferred_specialty, inferred_workplace, confidence_score, lead_score_explanation,
  lead_score_factors, prospecting_profile_id, industry, number_of_employees,
   annual_revenue, contact_person, contact_person_role, founding_date,
   about, activity_description, racius_url, external_instagram_id,
   external_whatsapp_id, icp_fit_score, engagement_score, pare_score, created_by,
   youtube_url, tiktok_url, pinterest_url, whatsapp_url,
   is_blocked, block_reason, archived_at, archive_reason
`,t=`
  id, workspace_id, entity_type, entity_id, activity_type,
  title, description, metadata, created_at, performed_by,
  updated_at, company_id, contact_id, lead_id, opportunity_id,
  conversation_id, automation_rule_id
`,n=`
  id, workspace_id, change_type, entity_kind, entity_id,
  old_value, new_value, created_at
`,r=`
  id, workspace_id, metric_key, metric_value, snapshot_date
`,i=`
  id, workspace_id, subject, description, type, priority, status,
  client_user_id, company_id, assigned_to, tags, source,
  satisfaction_rating, satisfaction_comment,
  created_at, updated_at, resolved_at, closed_at
`,a=`
  id, value, status, probability, updated_at, created_at, expected_close_date, stage_id, workspace_id
`,o=`
  id, name, email, client_status, last_contact_at, created_at, updated_at, workspace_id, total_revenue
`,s=`
  id, product_id, contact_id, company_id, workspace_id, status,
  purchased_quantity, consumed_quantity, acquisition_date, expiry_date,
  total_value, quantity, unit_price
`,c=`
  id, product_id, contact_id, company_id, workspace_id, status,
  purchased_quantity, consumed_quantity, acquisition_date, expiry_date,
  total_value, quantity, unit_price,
  products(id, name, consumption_model)
`,l=`
  id, name, sku, category, price, workspace_id, consumption_model
`;export{s as a,l as c,o as i,r as l,n,c as o,i as r,a as s,t,e as u};