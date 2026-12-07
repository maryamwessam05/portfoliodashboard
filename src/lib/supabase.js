import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  console.warn('Supabase env vars are missing. Copy .env from portfolio-site into this folder.')
}

export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing-key')

export const BUCKET = 'portfolio_media'

export const LIVE_SITE_URL = import.meta.env.VITE_LIVE_SITE_URL || 'https://www.maryamwessam.com'
