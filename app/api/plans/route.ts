import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

const USER_ID = 'default'

export async function GET() {
  const { data, error } = await supabase
    .from('plans')
    .select('*')
    .eq('user_id', USER_ID)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Return as a map keyed by day_key for easy frontend lookup
  const map: Record<string, unknown> = {}
  for (const plan of data ?? []) {
    map[plan.day_key] = plan
  }
  return NextResponse.json(map)
}

export async function PUT(req: NextRequest) {
  const body = await req.json()
  const { day_key, item_ids, is_remote, is_office, has_meeting, note } = body

  if (!day_key) {
    return NextResponse.json({ error: 'day_key is required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('plans')
    .upsert(
      {
        day_key,
        item_ids: item_ids || [],
        is_remote: is_remote ?? false,
        is_office: is_office ?? false,
        has_meeting: has_meeting ?? false,
        note: note || null,
        user_id: USER_ID,
      },
      { onConflict: 'day_key,user_id' }
    )
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
