// Re-export browser client for client components
export { supabaseBrowser } from './supabase-browser'

// Re-export server clients for server components and route handlers
export { supabaseServer, supabaseRoute } from './supabase-server'

// Service-role admin (server only, bypasses RLS)
import { createClient } from '@supabase/supabase-js'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!
export const supabaseAdmin = createClient(url, service, {
  auth: { autoRefreshToken: false, persistSession: false }
})