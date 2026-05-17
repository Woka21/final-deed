import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-02-24.acacia',
  typescript: true,
})

export const PLANS = {
  free:   { name: 'Free',   scanLimit: 10,         price: 0,    priceId: null },
  pro:    { name: 'Pro',    scanLimit: Infinity,   price: 2900, priceId: process.env.STRIPE_PRO_PRICE_ID! },
  agency: { name: 'Agency', scanLimit: Infinity,   price: 0,    priceId: process.env.STRIPE_AGENCY_PRICE_ID! },
} as const

export type Plan = keyof typeof PLANS
