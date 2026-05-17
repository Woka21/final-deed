import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  let event: any
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (e: any) {
    return NextResponse.json({ error: `Webhook error: ${e.message}` }, { status: 400 })
  }

  // Idempotency check
  const { data: existing } = await supabaseAdmin.from('stripe_events').select('id').eq('stripe_event_id', event.id).maybeSingle()
  if (existing) return NextResponse.json({ received: true })

  await supabaseAdmin.from('stripe_events').insert({ stripe_event_id: event.id, event_type: event.type, payload: event })

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object
        const uid = session.metadata?.supabase_uid
        const plan = session.metadata?.plan
        if (!uid) break
        await supabaseAdmin.from('profiles').update({
          plan, stripe_subscription_id: session.subscription,
          subscription_status: 'active', scan_limit: 999999,
        }).eq('id', uid)
        break
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object
        const { data: profile } = await supabaseAdmin.from('profiles').select('id').eq('stripe_subscription_id', sub.id).maybeSingle()
        if (!profile) break
        const active = sub.status === 'active' || sub.status === 'trialing'
        await supabaseAdmin.from('profiles').update({
          subscription_status: sub.status,
          subscription_period_end: new Date(sub.current_period_end * 1000).toISOString(),
          scan_limit: active ? 999999 : 10,
          plan: active ? (sub.metadata?.plan || 'pro') : 'free',
        }).eq('id', profile.id)
        break
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object
        const { data: profile } = await supabaseAdmin.from('profiles').select('id').eq('stripe_subscription_id', sub.id).maybeSingle()
        if (!profile) break
        await supabaseAdmin.from('profiles').update({ plan: 'free', subscription_status: 'cancelled', scan_limit: 10, stripe_subscription_id: null }).eq('id', profile.id)
        break
      }

      case 'invoice.payment_succeeded': {
        const inv = event.data.object
        const { data: profile } = await supabaseAdmin.from('profiles').select('id').eq('stripe_customer_id', inv.customer).maybeSingle()
        if (!profile) break
        const num = `DEED-${new Date().getFullYear()}-${String(inv.number || Math.floor(Math.random()*9999)).padStart(3,'0')}`
        await supabaseAdmin.from('invoices').upsert({
          user_id: profile.id, stripe_invoice_id: inv.id,
          invoice_number: num, amount_cents: inv.amount_paid,
          status: 'paid', invoice_pdf_url: inv.invoice_pdf,
        }, { onConflict: 'stripe_invoice_id' })
        break
      }

      case 'invoice.payment_failed': {
        const inv = event.data.object
        const { data: profile } = await supabaseAdmin.from('profiles').select('id').eq('stripe_customer_id', inv.customer).maybeSingle()
        if (profile) await supabaseAdmin.from('profiles').update({ subscription_status: 'past_due' }).eq('id', profile.id)
        break
      }
    }

    await supabaseAdmin.from('stripe_events').update({ processed: true }).eq('stripe_event_id', event.id)
  } catch (e) {
    console.error('Webhook handler error:', e)
  }

  return NextResponse.json({ received: true })
}
