# Supabase Setup

1. Create a new project at [Supabase](https://supabase.com).
2. Go to **Settings > API** to find your `Project URL`, `anon public` key, and `service_role` secret.
3. Paste these into your `.env` file as `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
4. Go to the **SQL Editor** in your Supabase dashboard.
5. Execute the SQL files from the `sql/` directory in this exact order:
   - `01-schema.sql`
   - `02-functions.sql`
   - `03-policies.sql`
   - `04-seed.sql` (Optional, run after `/setup` to add dummy data)
6. Go to **Authentication > Providers** and configure Email/Password. Disable "Confirm email" for testing if desired.
7. Go to **Storage** and create buckets: `store-assets`, `product-images`, `avatars`, `vendor-documents`. Set them to Public.
