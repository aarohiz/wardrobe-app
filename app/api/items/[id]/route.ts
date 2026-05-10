import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params

  // Fetch item to get image_path before deleting
  const { data: item } = await supabase
    .from('items')
    .select('image_path')
    .eq('id', id)
    .single()

  // Remove image from storage if present
  if (item?.image_path) {
    await supabase.storage.from('wardrobe').remove([item.image_path])
  }

  const { error } = await supabase.from('items').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ success: true })
}
