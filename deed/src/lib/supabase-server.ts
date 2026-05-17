import { createServerComponentClient, createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'

export const supabaseServer = () => createServerComponentClient({ cookies })

export const supabaseRoute = () => createRouteHandlerClient({ cookies })