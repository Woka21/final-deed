import { NextRequest, NextResponse } from 'next/server'
import { supabaseRoute } from '@/lib/supabase-server'
import { generateListing, enhanceProse } from '@/lib/ai'

export async function POST(req: NextRequest) {
  try {
    const supabase = supabaseRoute()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { address, price, sqft, bedrooms, bathrooms, features, usp, enhance } = body

    // Validate required fields
    if (!address || !price || !sqft || !bedrooms || !bathrooms) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get user's voice profile if available
    const { data: voiceProfile } = await supabase
      .from('voice_profiles')
      .select('*')
      .eq('user_id', session.user.id)
      .maybeSingle()

    // Generate listing
    const result = await generateListing({
      address,
      price,
      sqft,
      bedrooms,
      bathrooms,
      features: features || '',
      usp: usp || '',
      voiceProfile: voiceProfile || undefined
    })

    let listingText = result.listing_text

    // Optionally enhance the prose
    if (enhance) {
      const enhanced = await enhanceProse(listingText)
      listingText = enhanced.enhanced_text
    }

    // Save to database as a listing
    const { data: listingRecord } = await supabase
      .from('listings')
      .insert({
        user_id: session.user.id,
        address: address,
        price: price,
        sqft: sqft,
        bedrooms: bedrooms,
        bathrooms: bathrooms,
        key_features: features || '',
        usp: usp || '',
        generated_copy: listingText,
        is_finalized: false
      })
      .select()
      .single()

    // Also create a passed audit record
    const { data: auditRecord } = await supabase
      .from('audits')
      .insert({
        user_id: session.user.id,
        listing_id: listingRecord?.id,
        address: address,
        original_text: listingText,
        suggested_text: listingText,
        status: 'passed',
        risk_score: 0,
        processing_ms: 0
      })
      .select()
      .single()

    return NextResponse.json({
      listing_text: listingText,
      ai_model_used: result.ai_model_used,
      audit_id: auditRecord?.id,
      listing_id: listingRecord?.id
    })
  } catch (e: any) {
    console.error('Generate error:', e)
    return NextResponse.json({ error: e.message || 'Generation failed' }, { status: 500 })
  }
}