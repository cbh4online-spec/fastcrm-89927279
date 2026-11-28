# Edge function rules

- WAScript: token server-only; labels/notes/raw samples only via `wascript-manage` actions (member + audit); `wascript-webhook` never triggers bots (no loops).
- Z-API voice: only human click-to-call via `whatsapp-zapi-call` (ephemeral `/call-token` server-side, opt-out/consent + limits in `_shared/zapiCallRules.ts`, start/end logged in `activity_logs`); automated `send-call` audio is never exposed, because robocalls get numbers banned.
- Meta Lead Ads: any workspace's lead forms enter the CRM only via `_shared/metaLeadAds` (`meta_lead_pages`/`meta_lead_forms`, service-role only; managers act through `meta-lead-ads-manage`, page tokens never returned) and the idempotent `meta_lead_ads_ingest` RPC; the ENSI form keeps its own flow and is excluded there, because the Meta app has a single webhook URL that `ensi-meta-leads` receives and forwards.
