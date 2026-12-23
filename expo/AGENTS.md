# Phone app rules

- The phone app (iPhone/Android) lives in `expo/` and shares the FastCRM accounts and database: it reads and writes data only through operations declared under `src/routes/api/public/mobile.*.ts` (queries in `src/lib/mobile-crm.server.ts`, acting as the signed-in user so RLS applies) and called via the generated `expo/lib/api.gen.ts`, never `supabase.from()` in phone code; screens get the session only from `expo/lib/session.ts`, and CRM rules (task due state, «Nova» leads) are computed on the server with the same modules the web uses, so phone and web never disagree.
