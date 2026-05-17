import { NextRequest, NextResponse } from 'next/server'
import { supabaseRoute } from '@/lib/supabase-server'
import { stripe, PLANS } from '@/lib/stripe'

export async function GET(req: NextRequest) {
  const supabase = supabaseRoute()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
  const { data: invoices } = await supabase.from('invoices').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(10)

  return NextResponse.json({ profile, invoices: invoices || [] })
}

export async function POST(req: NextRequest) {
  try {
    const supabase = supabaseRoute()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { action, plan } = await req.json()
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()

    if (action === 'create_checkout') {
      const planData = PLANS[plan as keyof typeof PLANS]
      if (!planData?.priceId) return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })

      let customerId = profile?.stripe_customer_id
      if (!customerId) {
        const customer = await stripe.customers.create({ email: session.user.email!, metadata: { supabase_uid: session.user.id } })
        customerId = customer.id
        await supabase.from('profiles').update({ stripe_customer_id: customerId }).eq('id', session.user.id)
      }

      const checkoutSession = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [{ price: planData.priceId, quantity: 1 }],
        mode: 'subscription',
        success_url: `${process.env.NEXT_PUBLIC_APP_URL}/subscription?success=true`,
        cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/subscription?cancelled=true`,
        metadata: { supabase_uid: session.user.id, plan },
      })
      return NextResponse.json({ checkout_url: checkoutSession.url })
    }

    if (action === 'create_portal') {
      if (!profile?.stripe_customer_id) return NextResponse.json({ error: 'No billing account' }, { status: 400 })
      const portalSession = await stripe.billingPortal.sessions.create({
        customer: profile.stripe_customer_id,
        return_url: `${process.env.NEXT_PUBLIC_APP_URL}/subscription`,
      })
      return NextResponse.json({ portal_url: portalSession.url })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (e: any) {
    console.error('Subscription error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
