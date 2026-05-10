import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

const USER_ID = 'default' // Replace with session user when adding auth

export async function GET() {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('user_id', USER_ID)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { name, category, colors, formality, season, image_path, image_url } = body

  if (!name || !category) {
    return NextResponse.json({ error: 'name and category are required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('items')
    .insert({
      name,
      category,
      colors: colors || [],
      formality: formality || [],
      season: season || [],
      image_path: image_path || null,
      image_url: image_url || null,
      user_id: USER_ID,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
