import { createClient } from '@supabase/supabase-js';

// This client uses the service_role key and bypasses RLS.
// NEVER import this file into a page or component — server-side (pages/api) only.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);