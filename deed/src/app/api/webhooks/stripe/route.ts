import { NextRequest, NextResponse } from 'next/server'
import { supabaseRoute } from '@/lib/supabase-server'

// Paddle-style webhook handler (generic payment webhook)
// This handler processes subscription and payment events
export async function POST(req: NextRequest) {
  try {
    const supabase = supabaseRoute()
    const body = await req.text()
    const signature = req.headers.get('authorization') || req.headers.get('x-paddle-signature')
    
    // In production, verify the webhook signature here
    // For Paddle: verify using the Paddle notification verification
    // For Stripe: verify using stripe.webhooks.constructEvent
    
    const event = JSON.parse(body)
    
    // Handle different event types
    switch (event.type || event.event) {
      case 'subscription_created':
      case 'subscription_updated':
      case 'subscription_active': {
        // Extract subscription data from Paddle or Stripe format
        const subscriptionData = event.data || event.response || {}
        const userEmail = subscriptionData.email || subscriptionData.customer?.email
        
        // Find user by email
        const { data: user } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', userEmail)
          .single()
        
        if (user) {
          // Update subscription status
          const planTier = subscriptionData.plan?.name?.toLowerCase().includes('agency') ? 'agency' :
                          subscriptionData.plan?.name?.toLowerCase().includes('pro') ? 'pro' : 'free'
          
          await supabase
            .from('subscriptions')
            .upsert({
              user_id: user.id,
              stripe_subscription_id: subscriptionData.id || subscriptionData.subscription_id,
              stripe_price_id: subscriptionData.plan?.id || subscriptionData.plan_id,
              plan: planTier,
              status: 'active',
              current_period_start: subscriptionData.started_at || subscriptionData.current_period_start,
              current_period_end: subscriptionData.next_bill_date || subscriptionData.current_period_end,
              updated_at: new Date().toISOString()
            }, { onConflict: 'user_id' })
          
          // Update profile plan and limits
          await supabase
            .from('profiles')
            .update({
              plan: planTier,
              scans_limit: planTier === 'free' ? 10 : 999999
            })
            .eq('id', user.id)
        }
        break
      }
      
      case 'subscription_cancelled':
      case 'subscription_past_due': {
        const subscriptionData = event.data || event.response || {}
        const userEmail = subscriptionData.email
        
        const { data: user } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', userEmail)
          .single()
        
        if (user) {
          await supabase
            .from('subscriptions')
            .update({
              status: event.type === 'subscription_cancelled' ? 'canceled' : 'past_due',
              cancel_at_period_end: true,
              updated_at: new Date().toISOString()
            })
            .eq('user_id', user.id)
          
          // Downgrade to free after cancellation
          await supabase
            .from('profiles')
            .update({
              plan: 'free',
              scans_limit: 10
            })
            .eq('id', user.id)
        }
        break
      }
      
      case 'payment_succeeded':
      case 'payment_completed': {
        const paymentData = event.data || event.response || {}
        const userEmail = paymentData.email || paymentData.customer?.email
        const amount = paymentData.amount || paymentData.price?.amount
        
        const { data: user } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', userEmail)
          .single()
        
        if (user && amount) {
          // Create invoice record
          await supabase
            .from('invoices')
            .insert({
              user_id: user.id,
              stripe_invoice_id: paymentData.id,
              amount_paid: amount,
              currency: paymentData.currency_code || paymentData.currency || 'usd',
              status: 'paid',
              invoice_pdf_url: paymentData.invoice_url,
              hosted_invoice_url: paymentData.invoice_url,
              period_start: paymentData.billed_at,
              period_end: paymentData.next_bill_date
            })
        }
        break
      }
      
      case 'payment_failed':
      case 'payment_past_due': {
        const paymentData = event.data || event.response || {}
        const userEmail = paymentData.email
        
        const { data: user } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', userEmail)
          .single()
        
        if (user) {
          await supabase
            .from('subscriptions')
            .update({
              status: 'past_due',
              updated_at: new Date().toISOString()
            })
            .eq('user_id', user.id)
        }
        break
      }
      
      case 'customer.subscription.deleted': {
        // Stripe-specific event
        const subscriptionData = event.data?.object || {}
        const customerId = subscriptionData.customer
        
        const { data: user } = await supabase
          .from('profiles')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .single()
        
        if (user) {
          await supabase
            .from('subscriptions')
            .update({
              status: 'canceled',
              cancel_at_period_end: false,
              updated_at: new Date().toISOString()
            })
            .eq('user_id', user.id)
          
          await supabase
            .from('profiles')
            .update({
              plan: 'free',
              scans_limit: 10
            })
            .eq('id', user.id)
        }
        break
      }
      
      case 'customer.subscription.updated': {
        const subscriptionData = event.data?.object || {}
        const customerId = subscriptionData.customer
        
        const { data: user } = await supabase
          .from('profiles')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .single()
        
        if (user) {
          const planTier = subscriptionData.items?.data?.[0]?.plan?.nickname?.toLowerCase().includes('agency') ? 'agency' :
                          subscriptionData.items?.data?.[0]?.plan?.nickname?.toLowerCase().includes('pro') ? 'pro' : 'free'
          
          await supabase
            .from('subscriptions')
            .update({
              stripe_subscription_id: subscriptionData.id,
              stripe_price_id: subscriptionData.items?.data?.[0]?.plan?.id,
              plan: planTier,
              status: subscriptionData.status,
              current_period_start: subscriptionData.current_period_start ? new Date(subscriptionData.current_period_start * 1000).toISOString() : null,
              current_period_end: subscriptionData.current_period_end ? new Date(subscriptionData.current_period_end * 1000).toISOString() : null,
              cancel_at_period_end: subscriptionData.cancel_at_period_end || false,
              updated_at: new Date().toISOString()
            })
            .eq('user_id', user.id)
          
          await supabase
            .from('profiles')
            .update({
              plan: planTier,
              scans_limit: planTier === 'free' ? 10 : 999999
            })
            .eq('id', user.id)
        }
        break
      }
      
      case 'invoice.payment_succeeded': {
        const invoiceData = event.data?.object || {}
        const customerId = invoiceData.customer
        
        const { data: user } = await supabase
          .from('profiles')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .single()
        
        if (user) {
          await supabase
            .from('invoices')
            .insert({
              user_id: user.id,
              stripe_invoice_id: invoiceData.id,
              amount_paid: invoiceData.amount_paid || 0,
              currency: invoiceData.currency,
              status: 'paid',
              invoice_pdf_url: invoiceData.invoice_pdf,
              hosted_invoice_url: invoiceData.hosted_invoice_url,
              period_start: invoiceData.period_start ? new Date(invoiceData.period_start * 1000).toISOString() : null,
              period_end: invoiceData.period_end ? new Date(invoiceData.period_end * 1000).toISOString() : null
            })
        }
        break
      }
      
      default:
        console.log('Unhandled webhook event type:', event.type || event.event)
    }
    
    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}