import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type WardrobeItem = {
  id: string
  name: string
  category: string
  colors: string[]
  formality: string[]
  season: string[]
  image_path: string | null
  image_url: string | null
  user_id: string
  created_at: string
}

export type DayPlan = {
  id: string
  day_key: string
  item_ids: string[]
  is_remote: boolean
  is_office: boolean
  has_meeting: boolean
  note: string | null
  user_id: string
}
